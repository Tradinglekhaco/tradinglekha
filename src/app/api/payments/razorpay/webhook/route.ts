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
    } else if (
      eventType === "subscription.authenticated" ||
      eventType === "subscription.activated" ||
      eventType === "subscription.charged" ||
      eventType === "subscription.resumed"
    ) {
      const sub = payload?.subscription?.entity;
      const payment = payload?.payment?.entity;
      const rzpSubId = sub?.id ? String(sub.id) : "";

      if (rzpSubId) {
        const isAutopayOnly = String(sub?.notes?.activateAutopayOnly || "") === "true";
        let existingSub = await prisma.userSubscription.findFirst({
          where: { stripeCustomerId: rzpSubId },
          orderBy: { createdAt: "desc" },
        });
        const userId = String(sub?.notes?.userId || existingSub?.userId || "").trim();

        // When activating Autopay on an already-paid plan, attach the mandate to the active subscription
        if (!existingSub && isAutopayOnly && userId) {
          existingSub = await prisma.userSubscription.findFirst({
            where: { userId, status: "active" },
            orderBy: { createdAt: "desc" },
          });
        }

        if (userId) {
          const now = new Date();
          const rawPlan = String(sub?.notes?.plan || existingSub?.planType || "pro")
            .toLowerCase()
            .trim();
          const tier = rawPlan === "premium" ? "premium" : "pro";
          const isYearly =
            tier === "premium" ||
            String(sub?.notes?.billingCycle || "").toLowerCase() === "yearly";
          const fallbackEnd = new Date(
            now.getTime() + (isYearly ? 365 : 30) * 24 * 60 * 60 * 1000
          );
          const periodEnd = sub?.current_end
            ? new Date(Number(sub.current_end) * 1000)
            : existingSub?.currentPeriodEnd || fallbackEnd;

          await prisma.$transaction(async (tx) => {
            await tx.userSubscription.updateMany({
              where: {
                userId,
                status: "active",
                ...(existingSub ? { NOT: { id: existingSub.id } } : { NOT: { stripeCustomerId: rzpSubId } }),
              },
              data: { status: "superseded" },
            });

            let subRecordId = existingSub?.id;
            if (existingSub) {
              await tx.userSubscription.update({
                where: { id: existingSub.id },
                data: {
                  planType: tier,
                  status: "active",
                  stripeCustomerId: rzpSubId,
                  currentPeriodEnd: isAutopayOnly && existingSub.currentPeriodEnd ? existingSub.currentPeriodEnd : periodEnd,
                  cancelAtPeriodEnd: false,
                  cancelledAt: null,
                },
              });
            } else {
              const created = await tx.userSubscription.create({
                data: {
                  userId,
                  planType: tier,
                  status: "active",
                  createdAt: now,
                  currentPeriodEnd: periodEnd,
                  stripeCustomerId: rzpSubId,
                },
              });
              subRecordId = created.id;
            }

            if (eventType === "subscription.charged" && payment?.id) {
              const paymentId = String(payment.id);
              const orderId = String(payment.order_id || `sub_chg_${paymentId}`);
              const amountPaise = Number(payment.amount || 0);
              const refundEligibleUntil = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

              const existingCharge = await tx.paymentTransaction.findFirst({
                where: { OR: [{ paymentId }, { orderId }] },
                select: { id: true },
              });
              if (!existingCharge) {
                await tx.paymentTransaction.create({
                  data: {
                    userId,
                    subscriptionId: subRecordId,
                    orderId,
                    paymentId,
                    plan: tier,
                    billingCycle: isYearly ? "yearly" : "monthly",
                    amount: amountPaise / 100,
                    currency: String(payment.currency || "INR"),
                    status: "captured",
                    refundEligibleUntil,
                  },
                });
              }
            }
          });

          invalidateUserSessionCache(userId);
        }
      }
    } else if (
      eventType === "subscription.cancelled" ||
      eventType === "subscription.completed" ||
      eventType === "subscription.halted" ||
      eventType === "subscription.paused"
    ) {
      const sub = payload?.subscription?.entity;
      const rzpSubId = sub?.id ? String(sub.id) : "";
      if (rzpSubId) {
        const existingSub = await prisma.userSubscription.findFirst({
          where: { stripeCustomerId: rzpSubId },
          orderBy: { createdAt: "desc" },
        });
        if (existingSub) {
          const now = new Date();
          const hasRemainingPeriod =
            existingSub.currentPeriodEnd && existingSub.currentPeriodEnd > now;

          const nextStatus =
            eventType === "subscription.halted"
              ? "past_due"
              : eventType === "subscription.paused"
              ? "paused"
              : eventType === "subscription.completed"
              ? "expired"
              : hasRemainingPeriod
              ? "active"
              : "cancelled";

          await prisma.userSubscription.update({
            where: { id: existingSub.id },
            data: {
              status: nextStatus,
              ...(eventType === "subscription.cancelled" || eventType === "subscription.completed"
                ? { cancelAtPeriodEnd: true, cancelledAt: now }
                : {}),
            },
          });
          invalidateUserSessionCache(existingSub.userId);
        }
      }
    }

    return NextResponse.json({ status: "ok" });
  } catch (error: any) {
    console.error("Razorpay webhook handler error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
