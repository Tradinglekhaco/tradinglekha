import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyWebhookSignature } from "@/lib/razorpay";
import { invalidateUserSessionCache } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get("x-razorpay-signature") || "";
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

    if (webhookSecret) {
      if (!signature || !verifyWebhookSignature(rawBody, signature, webhookSecret)) {
        return NextResponse.json({ error: "Invalid webhook signature" }, { status: 400 });
      }
    }

    const event = JSON.parse(rawBody);
    const eventType = event.event;
    const payload = event.payload;

    if (eventType === "payment.captured") {
      const payment = payload?.payment?.entity;
      const orderId = payment?.order_id;
      const paymentId = payment?.id;

      if (orderId) {
        const existingTx = await prisma.paymentTransaction.findUnique({
          where: { orderId },
          select: {
            id: true,
            userId: true,
            status: true,
            subscriptionId: true,
            plan: true,
            billingCycle: true,
          },
        });

        // Idempotency guard: never double-process an already captured & provisioned order
        if (existingTx?.status === "captured" && existingTx.subscriptionId) {
          return NextResponse.json({ status: "ok", deduplicated: true });
        }

        const now = new Date();
        const refundEligibleUntil = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

        if (existingTx?.userId && !existingTx.subscriptionId) {
          const rawPlan = String(existingTx.plan || "pro").toLowerCase().trim();
          const tier = rawPlan === "premium" || rawPlan === "yearly" ? "premium" : "pro";
          const isYearly =
            tier === "premium" ||
            String(existingTx.billingCycle || "").toLowerCase() === "yearly";
          const durationDays = isYearly ? 365 : 30;
          const periodEnd = new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000);

          await prisma.$transaction(async (tx) => {
            await tx.userSubscription.updateMany({
              where: { userId: existingTx.userId, status: "active" },
              data: { status: "superseded" },
            });
            const subscription = await tx.userSubscription.create({
              data: {
                userId: existingTx.userId,
                planType: tier,
                status: "active",
                createdAt: now,
                currentPeriodEnd: periodEnd,
                stripeCustomerId: String(paymentId || orderId),
              },
            });
            await tx.paymentTransaction.updateMany({
              where: { orderId, status: { not: "captured" } },
              data: {
                paymentId,
                status: "captured",
                subscriptionId: subscription.id,
                refundEligibleUntil,
              },
            });
          });
          invalidateUserSessionCache(existingTx.userId);
        } else {
          await prisma.paymentTransaction.updateMany({
            where: { orderId, status: { not: "captured" } },
            data: {
              paymentId,
              status: "captured",
              refundEligibleUntil,
            },
          });
        }
      }
    } else if (eventType === "payment.failed") {
      const payment = payload?.payment?.entity;
      const orderId = payment?.order_id;
      const paymentId = payment?.id;
      if (orderId) {
        await prisma.paymentTransaction
          .updateMany({
            where: { orderId, status: { not: "captured" } },
            data: {
              status: "failed",
              ...(paymentId ? { paymentId } : {}),
            },
          })
          .catch(() => {});
      }
    } else if (eventType === "refund.processed") {
      const refund = payload?.refund?.entity;
      const paymentId = refund?.payment_id;
      const refundId = refund?.id;

      if (paymentId) {
        await prisma.paymentTransaction
          .updateMany({
            where: { paymentId, status: { not: "refunded" } },
            data: { status: "refunded" },
          })
          .catch(() => {});

        if (refundId) {
          await prisma.refundRequest
            .updateMany({
              where: { razorpayRefundId: refundId, status: { not: "processed" } },
              data: {
                status: "processed",
                processedAt: new Date(),
              },
            })
            .catch(() => {});
        }
      }
    }

    return NextResponse.json({ status: "ok" });
  } catch (error: any) {
    console.error("Razorpay webhook handler error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
