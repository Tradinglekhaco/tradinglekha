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
    const orderId = String(body.orderId || "").trim();
    const requestedPlan = String(body.plan || "pro").toLowerCase().trim();
    const promoCode = body.promoCode ? String(body.promoCode).trim() : undefined;
    const discountInr = Number(body.discountInr || 0);

    if (!orderId) {
      return NextResponse.json({ error: "Missing orderId" }, { status: 400 });
    }

    // 1. Check local PaymentTransaction first
    const existingTx = await prisma.paymentTransaction.findUnique({
      where: { orderId },
      select: {
        userId: true,
        status: true,
        paymentId: true,
        plan: true,
      },
    });

    if (existingTx && existingTx.userId !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (existingTx?.status === "captured") {
      return NextResponse.json({
        status: "captured",
        paymentId: existingTx.paymentId || orderId,
        orderId,
        plan: existingTx.plan || requestedPlan,
      });
    }

    // 2. Query Razorpay Orders -> Payments API if configured
    const { keyId, keySecret, isConfigured } = getRazorpayKeys();
    if (isConfigured && !keyId.includes("placeholder")) {
      try {
        const basicAuth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 5000);
        const rzpRes = await fetch(
          `https://api.razorpay.com/v1/orders/${encodeURIComponent(orderId)}/payments`,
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
              where: { orderId },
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
              orderId,
              plan: tier,
            });
          }

          const failedPayment = items.find((p) => p.status === "failed");
          if (failedPayment) {
            await prisma.paymentTransaction
              .updateMany({
                where: { orderId, status: { not: "captured" } },
                data: { status: "failed", paymentId: String(failedPayment.id) },
              })
              .catch(() => {});
            return NextResponse.json({
              status: "failed",
              orderId,
              reason:
                failedPayment.error_description ||
                "Your payment could not be completed.",
            });
          }
        }
      } catch (err) {
        console.warn("Razorpay order-status check failed:", err);
      }
    }

    // Not paid / dismissed before completion
    await prisma.paymentTransaction
      .updateMany({
        where: { orderId, status: "created" },
        data: { status: "failed" },
      })
      .catch(() => {});

    return NextResponse.json({
      status: "failed",
      orderId,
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
