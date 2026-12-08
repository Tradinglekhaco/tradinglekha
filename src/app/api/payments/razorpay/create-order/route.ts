import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createRazorpayOrder, getRazorpayKeys } from "@/lib/razorpay";
import { computePromoDiscountInr, validatePromoCode } from "@/lib/promo-codes";
import { DEFAULT_PRICING_CONFIG } from "@/lib/pricing-defaults";

export async function POST(req: Request) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized. Please log in before proceeding to checkout." },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const rawPlan = String(body.plan || "pro").toLowerCase().trim();
    if (rawPlan === "premium") {
      return NextResponse.json(
        { error: "Premium plan is coming soon and cannot be purchased yet." },
        { status: 400 }
      );
    }
    const billingCycle = body.billingCycle === "yearly" ? "yearly" : "monthly";

    // Guardrail: Prevent duplicate same-plan purchases, downgrades (Pro Yearly -> Pro Monthly),
    // or any checkout when already on Premium.
    const now = new Date();
    const [activeSub, latestPaidTx] = await Promise.all([
      prisma.userSubscription.findFirst({
        where: {
          userId: user.id,
          status: "active",
          OR: [{ currentPeriodEnd: null }, { currentPeriodEnd: { gt: now } }],
        },
        select: {
          id: true,
          planType: true,
          createdAt: true,
          currentPeriodEnd: true,
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.paymentTransaction.findFirst({
        where: {
          userId: user.id,
          status: { in: ["paid", "captured"] },
        },
        select: {
          billingCycle: true,
        },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    const currentTier = String(user.tier || activeSub?.planType || "").toLowerCase();
    const inferredCycle =
      activeSub?.currentPeriodEnd &&
      activeSub.currentPeriodEnd.getTime() - activeSub.createdAt.getTime() > 60 * 24 * 60 * 60 * 1000
        ? "yearly"
        : "monthly";
    const currentCycle = String(latestPaidTx?.billingCycle || inferredCycle).toLowerCase();

    if (currentTier === "premium") {
      return NextResponse.json(
        { error: "You are already on the Premium plan." },
        { status: 400 }
      );
    }

    if (currentTier === "pro" && activeSub) {
      if (currentCycle === "yearly" && billingCycle === "monthly") {
        return NextResponse.json(
          { error: "Pro Yearly users cannot purchase the Pro Monthly plan." },
          { status: 400 }
        );
      }
      if (currentCycle === billingCycle) {
        return NextResponse.json(
          { error: "You can do the payment after your plan expires." },
          { status: 400 }
        );
      }
    }

    // Server-enforced pricing (tamper-proof):
    // Pro Monthly = INR 299 / USD 3.49, Pro Yearly = INR 2,499 / USD 26.99
    const tier = "pro";
    const requestedCurrency = String(body.currency || "INR").toUpperCase() === "USD" ? "USD" : "INR";
    const baseAmountInr =
      billingCycle === "yearly"
        ? DEFAULT_PRICING_CONFIG.proYearly.inrAmount
        : DEFAULT_PRICING_CONFIG.proMonthly.inrAmount;
    const baseAmountUsd =
      billingCycle === "yearly"
        ? DEFAULT_PRICING_CONFIG.proYearly.usdAmount
        : DEFAULT_PRICING_CONFIG.proMonthly.usdAmount;

    let appliedPromoCode: string | null = null;
    let discountPercent = 0;
    let discountInr = 0;

    if (body.promoCode && String(body.promoCode).trim()) {
      const check = await validatePromoCode(body.promoCode, {
        plan: tier,
        cycle: billingCycle,
      });
      if (!check.valid || !check.promo) {
        return NextResponse.json({ error: check.error || "Invalid promo code." }, { status: 400 });
      }
      appliedPromoCode = check.promo.code;
      discountPercent = check.promo.discountPercent;
      discountInr = computePromoDiscountInr(check.promo, baseAmountInr);
    }

    const amountInInr = Math.max(1, baseAmountInr - discountInr);
    const discountUsd =
      discountInr > 0 && baseAmountInr > 0
        ? Number(((discountInr / baseAmountInr) * baseAmountUsd).toFixed(2))
        : 0;
    const amountInUsd = Math.max(0.5, Number((baseAmountUsd - discountUsd).toFixed(2)));

    const orderCurrency = requestedCurrency;
    const orderAmountMajor = orderCurrency === "USD" ? amountInUsd : amountInInr;
    const orderAmountMinor =
      orderCurrency === "USD" ? Math.round(amountInUsd * 100) : amountInInr * 100;

    const receipt = `rcpt_${tier}_${user.id.substring(0, 8)}_${Date.now()}`;

    // Create Razorpay order via REST API / SDK with fallback
    const order = await createRazorpayOrder({
      amount: orderAmountMinor,
      currency: orderCurrency,
      receipt,
      notes: {
        userId: user.id,
        userEmail: user.email || "",
        plan: tier,
        billingCycle,
        currency: orderCurrency,
        promoCode: appliedPromoCode || "",
        discountPercent: String(discountPercent),
        discountInr: String(discountInr),
      },
    });

    // Record initial transaction in database
    await prisma.paymentTransaction.create({
      data: {
        userId: user.id,
        orderId: order.id,
        amount: orderAmountMajor,
        currency: orderCurrency,
        plan: tier,
        billingCycle,
        status: "created",
      },
    });

    const { keyId, isConfigured } = getRazorpayKeys();

    return NextResponse.json({
      success: true,
      orderId: order.id,
      amount: orderAmountMinor,
      currency: orderCurrency,
      plan: tier,
      billingCycle,
      razorpayKeyId: keyId,
      isConfigured,
      user: {
        name: user.fullName || "Trader",
        email: user.email || "",
        phone: user.phoneNumber || "",
      },
    });
  } catch (error: any) {
    console.error("Error creating Razorpay order:", error);
    return NextResponse.json(
      { error: error.message || "Failed to create payment order" },
      { status: 500 }
    );
  }
}
