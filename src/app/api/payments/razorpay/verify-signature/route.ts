import { NextResponse } from "next/server";
import { getUser, invalidateUserSessionCache } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  verifyRazorpayPaymentSignature,
  verifyRazorpaySubscriptionSignature,
} from "@/lib/razorpay";
import { recordPromoCodeUsage, syncPartnerReferralPlan } from "@/lib/promo-codes";
import { recalculateProMetricsForUser } from "@/lib/recalculate-pro-metrics";
import { cookies } from "next/headers";

export async function POST(req: Request) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized. Please log in." },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const {
      razorpay_order_id,
      razorpay_subscription_id,
      razorpay_payment_id,
      razorpay_signature,
      plan,
      billingCycle,
      activateAutopayOnly,
      promoCode,
      discountInr,
    } = body;

    const trackingOrderId = razorpay_subscription_id || razorpay_order_id;
    if (!trackingOrderId || !razorpay_payment_id || !razorpay_signature) {
      return NextResponse.json(
        { error: "Missing required Razorpay payment credentials." },
        { status: 400 }
      );
    }

    // Cryptographic HMAC SHA256 verification (supports both Order & Subscription Autopay)
    const isValid = razorpay_subscription_id
      ? verifyRazorpaySubscriptionSignature({
          subscriptionId: razorpay_subscription_id,
          paymentId: razorpay_payment_id,
          signature: razorpay_signature,
        })
      : verifyRazorpayPaymentSignature({
          orderId: razorpay_order_id,
          paymentId: razorpay_payment_id,
          signature: razorpay_signature,
        });

    if (!isValid) {
      // Mark transaction as failed if it exists
      await prisma.paymentTransaction.updateMany({
        where: { orderId: trackingOrderId },
        data: { status: "failed" },
      }).catch(() => {});

      return NextResponse.json(
        { error: "Invalid payment signature. Verification failed." },
        { status: 400 }
      );
    }

    // Identify plan & duration
    const requestedPlan = String(plan || "pro").toLowerCase().trim();
    const tier = requestedPlan === "premium" || requestedPlan === "yearly" ? "premium" : "pro";
    const isYearly =
      tier === "premium" || String(billingCycle || "").toLowerCase() === "yearly";
    const durationDays = isYearly ? 365 : 30;
    const now = new Date();
    const periodEnd = new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000);
    // 7-day refund eligibility window
    const refundEligibleUntil = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    let subscription: any = null;

    if (activateAutopayOnly && razorpay_subscription_id) {
      const existingActive = await prisma.userSubscription.findFirst({
        where: { userId: user.id, status: "active" },
        orderBy: { createdAt: "desc" },
      });
      if (existingActive) {
        subscription = await prisma.userSubscription.update({
          where: { id: existingActive.id },
          data: {
            stripeCustomerId: String(razorpay_subscription_id),
            cancelAtPeriodEnd: false,
            cancelledAt: null,
          },
        });
      }
    }

    if (!subscription) {
      // 1. Mark existing active subscriptions as superseded
      await prisma.userSubscription.updateMany({
        where: {
          userId: user.id,
          status: "active",
        },
        data: {
          status: "superseded",
        },
      });

      // 2. Insert new active subscription in database
      subscription = await prisma.userSubscription.create({
        data: {
          userId: user.id,
          planType: tier,
          status: "active",
          createdAt: now,
          currentPeriodEnd: periodEnd,
          stripeCustomerId: String(razorpay_subscription_id || razorpay_payment_id),
        },
      });
    }

    // 3. Update PaymentTransaction record with captured state and 7-day refund window
    await prisma.paymentTransaction.updateMany({
      where: { orderId: trackingOrderId },
      data: {
        paymentId: razorpay_payment_id,
        signature: razorpay_signature,
        status: "captured",
        subscriptionId: subscription.id,
        refundEligibleUntil,
      },
    });

    // 4. Record promo code usage & partner commission if a promo code was applied
    if (promoCode && typeof promoCode === "string" && promoCode.trim()) {
      const tx = await prisma.paymentTransaction.findFirst({
        where: { orderId: trackingOrderId },
        select: { amount: true },
      });
      await recordPromoCodeUsage({
        code: promoCode,
        userId: user.id,
        email: user.email || "",
        plan: tier,
        amountPaidInr: tx?.amount ? Number(tx.amount) : 0,
        discountInr: Number(discountInr) || 0,
      }).catch(() => {});
    }

    await syncPartnerReferralPlan({
      userId: user.id,
      email: user.email,
      planType: tier,
    }).catch(() => {});

    // 4. Reset monthly AI vision scans quota on upgrade
    await prisma.user.update({
      where: { id: user.id },
      data: { aiScansUsedMonth: 0 },
    }).catch(() => {});

    // 5. Ensure isolated account profile slots are provisioned:
    // Pro: 2 slots ("Primary Account", "Secondary Account")
    // Premium: 3 slots ("Primary Account", "Secondary Account", "Additional Account")
    const existingAccounts = await prisma.account.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "asc" },
    });

    const maxAllowedSlots = tier === "premium" ? 3 : 2;

    if (existingAccounts.length === 0) {
      await prisma.account.create({
        data: {
          userId: user.id,
          name: "Primary Account",
          currency: user.defaultCurrency || "INR",
        },
      });
    }

    if (maxAllowedSlots >= 2 && existingAccounts.length < 2) {
      await prisma.account.create({
        data: {
          userId: user.id,
          name: "Secondary Account",
          currency: user.defaultCurrency || "USD",
        },
      });
    }

    if (maxAllowedSlots >= 3 && existingAccounts.length < 3) {
      await prisma.account.create({
        data: {
          userId: user.id,
          name: "Additional Account",
          currency: user.defaultCurrency || "USD",
        },
      });
    }

    await recalculateProMetricsForUser(user.id).catch(() => {});

    // 6. Invalidate server RAM user session cache
    invalidateUserSessionCache(user.id);

    // 7. Update cookies for instant client-side rendering
    const cookieStore = await cookies();
    cookieStore.set("mock_tier", tier, { path: "/", maxAge: durationDays * 86400 });
    cookieStore.set("mock_pro", "true", { path: "/", maxAge: durationDays * 86400 });

    return NextResponse.json({
      success: true,
      message: `Payment verified. Upgraded to ${tier.toUpperCase()}`,
      subscription: {
        id: subscription.id,
        tier,
        status: "active",
        currentPeriodEnd: periodEnd.toISOString(),
        refundEligibleUntil: refundEligibleUntil.toISOString(),
      },
      paymentId: razorpay_payment_id,
      orderId: trackingOrderId,
      subscriptionId: razorpay_subscription_id || undefined,
    });
  } catch (error: any) {
    console.error("Payment verification error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to verify payment" },
      { status: 500 }
    );
  }
}
