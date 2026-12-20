import { NextResponse } from "next/server";
import { getUser, invalidateUserSessionCache } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getRazorpayKeys } from "@/lib/razorpay";
import { recordPromoCodeUsage, syncPartnerReferralPlan } from "@/lib/promo-codes";

export async function POST(req: Request) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const rawOrderId = String(body.orderId || "").trim();
    const rawSubscriptionId = String(body.subscriptionId || "").trim();
    const trackingId = rawSubscriptionId || rawOrderId;
    const isSubscription = trackingId.startsWith("sub_");
    const requestedPlan = String(body.plan || "pro").toLowerCase().trim();
    const promoCode = body.promoCode ? String(body.promoCode).trim() : undefined;
    const discountInr = Number(body.discountInr || 0);

    if (!trackingId) {
      return NextResponse.json({ error: "Missing orderId or subscriptionId" }, { status: 400 });
    }

    // 1. Check local PaymentTransaction first
    const existingTx = await prisma.paymentTransaction.findUnique({
      where: { orderId: trackingId },
      select: {
        userId: true,
        status: true,
        paymentId: true,
        plan: true,
        billingCycle: true,
        subscriptionId: true,
      },
    });

    if (existingTx && existingTx.userId !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (existingTx?.status === "captured") {
      return NextResponse.json({
        status: "captured",
        paymentId: existingTx.paymentId || trackingId,
        orderId: trackingId,
        plan: existingTx.plan || requestedPlan,
      });
    }

    // 1b. Check if webhook already activated a UserSubscription for this Razorpay subscription ID
    if (isSubscription) {
      const existingSub = await prisma.userSubscription.findFirst({
        where: {
          userId: user.id,
          stripeCustomerId: trackingId,
          status: "active",
        },
        select: { id: true, planType: true },
        orderBy: { createdAt: "desc" },
      });
      if (existingSub) {
        return NextResponse.json({
          status: "captured",
          paymentId: existingTx?.paymentId || trackingId,
          orderId: trackingId,
          plan: existingSub.planType || existingTx?.plan || requestedPlan,
        });
      }
    }

    // 2. Query Razorpay API if configured (supports both Subscriptions & Orders)
    const { keyId, keySecret, isConfigured } = getRazorpayKeys();
    if (isConfigured && !keyId.includes("placeholder")) {
      try {
        const basicAuth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 5000);

        if (isSubscription) {
          const rzpRes = await fetch(
            `https://api.razorpay.com/v1/subscriptions/${encodeURIComponent(trackingId)}`,
            {
              headers: { Authorization: `Basic ${basicAuth}` },
              cache: "no-store",
              signal: controller.signal,
            }
          );
          clearTimeout(timeout);

          if (rzpRes.ok) {
            const subData = await rzpRes.json().catch(() => null);
            const subStatus = String(subData?.status || "").toLowerCase();

            if (
              subStatus === "authenticated" ||
              subStatus === "active" ||
              subStatus === "completed"
            ) {
              const tier =
                requestedPlan === "premium" || requestedPlan === "yearly" ? "premium" : "pro";
              const isYearly =
                tier === "premium" ||
                String(existingTx?.billingCycle || subData?.notes?.billingCycle || "").toLowerCase() ===
                  "yearly";
              const durationDays = isYearly ? 365 : 30;
              const now = new Date();
              const periodEnd = subData?.current_end
                ? new Date(Number(subData.current_end) * 1000)
                : new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000);
              const refundEligibleUntil = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

              let subscription = await prisma.userSubscription.findFirst({
                where: { userId: user.id, stripeCustomerId: trackingId, status: "active" },
              });
              if (!subscription) {
                await prisma.userSubscription.updateMany({
                  where: { userId: user.id, status: "active" },
                  data: { status: "superseded" },
                });
                subscription = await prisma.userSubscription.create({
                  data: {
                    userId: user.id,
                    planType: tier,
                    status: "active",
                    createdAt: now,
                    currentPeriodEnd: periodEnd,
                    stripeCustomerId: trackingId,
                  },
                });
              }

              await prisma.paymentTransaction.updateMany({
                where: { orderId: trackingId },
                data: {
                  paymentId: existingTx?.paymentId || trackingId,
                  status: "captured",
                  subscriptionId: subscription.id,
                  refundEligibleUntil,
                },
              });

              if (promoCode) {
                await recordPromoCodeUsage({
                  code: promoCode,
                  userId: user.id,
                  email: user.email || "",
                  plan: tier,
                  amountPaidInr: 0,
                  discountInr,
                }).catch(() => {});
              }

              await syncPartnerReferralPlan({
                userId: user.id,
                email: user.email,
                planType: tier,
              }).catch(() => {});

              invalidateUserSessionCache(user.id);

              return NextResponse.json({
                status: "captured",
                paymentId: existingTx?.paymentId || trackingId,
                orderId: trackingId,
                plan: tier,
              });
            }

            if (subStatus === "cancelled" || subStatus === "expired" || subStatus === "halted") {
              await prisma.paymentTransaction
                .updateMany({
                  where: { orderId: trackingId, status: { not: "captured" } },
                  data: { status: "failed" },
                })
                .catch(() => {});
              return NextResponse.json({
                status: "failed",
                orderId: trackingId,
                reason: "Subscription payment was cancelled or could not be completed.",
              });
            }
          }
        } else {
          const rzpRes = await fetch(
            `https://api.razorpay.com/v1/orders/${encodeURIComponent(trackingId)}/payments`,
            {
              headers: { Authorization: `Basic ${basicAuth}` },
              cache: "no-store",
              signal: controller.signal,
            }
          );
          clearTimeout(timeout);

          if (rzpRes.ok) {
            const data = await rzpRes.json().catch(() => null);
            const items: any[] = Array.isArray(data?.items) ? data.items : [];
            const capturedPayment = items.find(
              (p) => p.status === "captured" || p.status === "authorized"
            );

            if (capturedPayment) {
              const tier =
                requestedPlan === "premium" || requestedPlan === "yearly" ? "premium" : "pro";
              const durationDays = tier === "premium" ? 365 : 30;
              const now = new Date();
              const periodEnd = new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000);
              const refundEligibleUntil = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

              await prisma.userSubscription.updateMany({
                where: { userId: user.id, status: "active" },
                data: { status: "superseded" },
              });

              const subscription = await prisma.userSubscription.create({
                data: {
                  userId: user.id,
                  planType: tier,
                  status: "active",
                  createdAt: now,
                  currentPeriodEnd: periodEnd,
                  stripeCustomerId: String(capturedPayment.id),
                },
              });

              await prisma.paymentTransaction.updateMany({
                where: { orderId: trackingId },
                data: {
                  paymentId: String(capturedPayment.id),
                  status: "captured",
                  subscriptionId: subscription.id,
                  refundEligibleUntil,
                },
              });

              if (promoCode) {
                await recordPromoCodeUsage({
                  code: promoCode,
                  userId: user.id,
                  email: user.email || "",
                  plan: tier,
                  amountPaidInr: Math.round(Number(capturedPayment.amount || 0) / 100),
                  discountInr,
                }).catch(() => {});
              }

              await syncPartnerReferralPlan({
                userId: user.id,
                email: user.email,
                planType: tier,
              }).catch(() => {});

              invalidateUserSessionCache(user.id);

              return NextResponse.json({
                status: "captured",
                paymentId: String(capturedPayment.id),
                orderId: trackingId,
                plan: tier,
              });
            }

            const failedPayment = items.find((p) => p.status === "failed");
            if (failedPayment) {
              await prisma.paymentTransaction
                .updateMany({
                  where: { orderId: trackingId, status: { not: "captured" } },
                  data: { status: "failed", paymentId: String(failedPayment.id) },
                })
                .catch(() => {});
              return NextResponse.json({
                status: "failed",
                orderId: trackingId,
                reason:
                  failedPayment.error_description ||
                  "Your payment could not be completed.",
              });
            }
          }
        }
      } catch (err) {
        console.warn("Razorpay order-status check failed:", err);
      }
    }

    // Not paid / dismissed before completion
    await prisma.paymentTransaction
      .updateMany({
        where: { orderId: trackingId, status: "created" },
        data: { status: "failed" },
      })
      .catch(() => {});

    return NextResponse.json({
      status: "failed",
      orderId: trackingId,
      reason: "Payment was cancelled or not completed before closing checkout.",
    });
  } catch (error: any) {
    console.error("Order status check error:", error);
    return NextResponse.json(
      { status: "failed", reason: error?.message || "Could not verify payment status." },
      { status: 500 }
    );
  }
}
