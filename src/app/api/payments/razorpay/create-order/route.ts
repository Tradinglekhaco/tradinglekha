import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createRazorpayOrder, getRazorpayKeys } from "@/lib/razorpay";
import { validatePromoCode } from "@/lib/promo-codes";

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

    // Server-enforced pricing (tamper-proof):
    // Pro Monthly = INR 299, Pro Yearly = INR 2,499
    const tier = "pro";
    const baseAmountInr = billingCycle === "yearly" ? 2499 : 299;

    let appliedPromoCode: string | null = null;
    let discountPercent = 0;
    let discountInr = 0;

    if (body.promoCode && String(body.promoCode).trim()) {
      const check = await validatePromoCode(body.promoCode);
      if (!check.valid || !check.promo) {
        return NextResponse.json({ error: check.error || "Invalid promo code." }, { status: 400 });
      }
      appliedPromoCode = check.promo.code;
      discountPercent = check.promo.discountPercent;
      discountInr = Math.round((baseAmountInr * discountPercent) / 100);
    }

    const amountInInr = Math.max(1, baseAmountInr - discountInr);
    const amountInPaise = amountInInr * 100;

    const receipt = `rcpt_${tier}_${user.id.substring(0, 8)}_${Date.now()}`;

    // Create Razorpay order via REST API / SDK with fallback
    const order = await createRazorpayOrder({
      amount: amountInPaise,
      currency: "INR",
      receipt,
      notes: {
        userId: user.id,
        userEmail: user.email || "",
        plan: tier,
        billingCycle,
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
        amount: amountInInr,
        currency: "INR",
        plan: tier,
        billingCycle,
        status: "created",
      },
    });

    const { keyId, isConfigured } = getRazorpayKeys();

    return NextResponse.json({
      success: true,
      orderId: order.id,
      amount: amountInPaise,
      currency: "INR",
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
