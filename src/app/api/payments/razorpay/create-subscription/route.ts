import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  createRazorpayPlan,
  createRazorpaySubscription,
  getRazorpayKeys,
} from "@/lib/razorpay";
import { computePromoDiscountInr, validatePromoCode } from "@/lib/promo-codes";
import { DEFAULT_PRICING_CONFIG } from "@/lib/pricing-defaults";

export async function POST(req: Request) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized. Please log in before proceeding." },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const activateAutopayOnly = Boolean(body.activateAutopayOnly);
    const rawPlan = String(body.plan || "pro").toLowerCase().trim();
    if (rawPlan === "premium" && !activateAutopayOnly) {
      return NextResponse.json(
        { error: "Premium plan is coming soon and cannot be purchased yet." },
        { status: 400 }
      );
    }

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
          status: true,
          cancelAtPeriodEnd: true,
          createdAt: true,
          currentPeriodEnd: true,
          stripeCustomerId: true,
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
      activeSub.currentPeriodEnd.getTime() - activeSub.createdAt.getTime() >
        60 * 24 * 60 * 60 * 1000
        ? "yearly"
        : "monthly";
    const currentCycle = String(latestPaidTx?.billingCycle || inferredCycle).toLowerCase();

    const billingCycle: "monthly" | "yearly" = activateAutopayOnly
      ? currentCycle === "yearly"
        ? "yearly"
        : "monthly"
      : body.billingCycle === "yearly"
      ? "yearly"
      : "monthly";

    if (activateAutopayOnly) {
      if (!activeSub || (currentTier !== "pro" && currentTier !== "premium")) {
        return NextResponse.json(
          { error: "No active Pro subscription found to enable Autopay on." },
          { status: 400 }
        );
      }
      if (activeSub.stripeCustomerId?.startsWith("sub_")) {
        return NextResponse.json(
          { error: "Autopay is already active on your current plan." },
          { status: 400 }
        );
      }
    } else {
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
    }

    const tier = currentTier === "premium" ? "premium" : "pro";
    const requestedCurrency =
      String(body.currency || "INR").toUpperCase() === "USD" ? "USD" : "INR";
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

    if (!activateAutopayOnly && body.promoCode && String(body.promoCode).trim()) {
      const check = await validatePromoCode(body.promoCode, {
        plan: tier,
        cycle: billingCycle,
      });
      if (!check.valid || !check.promo) {
        return NextResponse.json(
          { error: check.error || "Invalid promo code." },
          { status: 400 }
        );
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

    const subCurrency = requestedCurrency;
    const subAmountMajor = subCurrency === "USD" ? amountInUsd : amountInInr;
    const subAmountMinor =
      subCurrency === "USD" ? Math.round(amountInUsd * 100) : amountInInr * 100;

    // Use pre-configured env plan IDs when available and no promo discount is applied
    const envPlanId =
      !appliedPromoCode && subCurrency === "INR"
        ? billingCycle === "yearly"
          ? process.env.RAZORPAY_PLAN_PRO_YEARLY
          : process.env.RAZORPAY_PLAN_PRO_MONTHLY
        : undefined;

    const planId = envPlanId
      ? envPlanId
      : (
          await createRazorpayPlan({
            period: billingCycle,
            interval: 1,
            amountPaise: subAmountMinor,
            currency: subCurrency,
            name: `Tradinglekha Pro ${billingCycle === "yearly" ? "Yearly" : "Monthly"}`,
          })
        ).id;

    // When activating Autopay for an already-paid period, start recurring charges at currentPeriodEnd
    const startAtUnix =
      activateAutopayOnly &&
      activeSub?.currentPeriodEnd &&
      activeSub.currentPeriodEnd.getTime() > now.getTime() + 5 * 60 * 1000
        ? Math.floor(activeSub.currentPeriodEnd.getTime() / 1000)
        : undefined;

    const subscription = await createRazorpaySubscription({
      planId,
      totalCount: billingCycle === "yearly" ? 10 : 120,
      startAt: startAtUnix,
      notes: {
        userId: user.id,
        userEmail: user.email || "",
        plan: tier,
        billingCycle,
        currency: subCurrency,
        activateAutopayOnly: activateAutopayOnly ? "true" : "false",
        promoCode: appliedPromoCode || "",
        discountPercent: String(discountPercent),
        discountInr: String(discountInr),
      },
    });

    await prisma.paymentTransaction.create({
      data: {
        userId: user.id,
        orderId: subscription.id,
        amount: subAmountMajor,
        currency: subCurrency,
        plan: tier,
        billingCycle,
        status: "created",
      },
    });

    const { keyId, isConfigured } = getRazorpayKeys();

    return NextResponse.json({
      success: true,
      subscriptionId: subscription.id,
      amount: subAmountMinor,
      currency: subCurrency,
      plan: tier,
      billingCycle,
      activateAutopayOnly,
      razorpayKeyId: keyId,
      isConfigured,
      user: {
        name: user.fullName || "Trader",
        email: user.email || "",
        phone: user.phoneNumber || "",
      },
    });
  } catch (error: any) {
    console.error("Error creating Razorpay subscription:", error);
    return NextResponse.json(
      { error: error.message || "Failed to initialize Razorpay Autopay subscription" },
      { status: 500 }
    );
  }
}
