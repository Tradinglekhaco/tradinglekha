import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createRazorpayOrder, getRazorpayKeys } from "@/lib/razorpay";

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
    const billingCycle = rawPlan === "premium" || body.billingCycle === "yearly" ? "yearly" : "monthly";

    // Server-enforced pricing (tamper-proof):
    // Pro Monthly = INR 199 (19900 paise)
    // Premium Yearly = INR 1,499 (149900 paise)
    // Flat pricing: all taxes included, no coupons active for now
    const tier = billingCycle === "yearly" || rawPlan === "premium" ? "premium" : "pro";
    const amountInInr = tier === "premium" ? 1499 : 199;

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
