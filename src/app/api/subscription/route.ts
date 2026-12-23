import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUser, invalidateUserSessionCache } from "@/lib/auth";
import { getRazorpayKeys } from "@/lib/razorpay";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let subscription = await prisma.userSubscription.findFirst({
      where: {
        userId: user.id,
        status: "active",
      },
      orderBy: { createdAt: "desc" },
    });

    // Self-heal delayed/missed Razorpay Autopay webhooks when user returns from Google Pay / UPI app
    if (subscription && !subscription.stripeCustomerId?.startsWith("sub_")) {
      const { keyId, keySecret, isConfigured } = getRazorpayKeys();
      if (isConfigured && !keyId.includes("placeholder")) {
        const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
        const pendingSubTx = await prisma.paymentTransaction.findFirst({
          where: {
            userId: user.id,
            orderId: { startsWith: "sub_" },
            status: { in: ["created", "captured"] },
            createdAt: { gte: since },
          },
          orderBy: { createdAt: "desc" },
          select: { id: true, orderId: true, paymentId: true },
        });

        if (pendingSubTx?.orderId && !pendingSubTx.orderId.startsWith("sub_sandbox_")) {
          try {
            const basicAuth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 5000);
            const rzpRes = await fetch(
              `https://api.razorpay.com/v1/subscriptions/${encodeURIComponent(pendingSubTx.orderId)}`,
              {
                headers: { Authorization: `Basic ${basicAuth}` },
                cache: "no-store",
                signal: controller.signal,
              }
            ).finally(() => clearTimeout(timeout));

            if (rzpRes.ok) {
              const subData = await rzpRes.json().catch(() => null);
              const subStatus = String(subData?.status || "").toLowerCase();
              if (
                subStatus === "authenticated" ||
                subStatus === "active" ||
                subStatus === "completed"
              ) {
                subscription = await prisma.userSubscription.update({
                  where: { id: subscription.id },
                  data: {
                    stripeCustomerId: pendingSubTx.orderId,
                    cancelAtPeriodEnd: false,
                    cancelledAt: null,
                  },
                });
                await prisma.paymentTransaction
                  .updateMany({
                    where: { id: pendingSubTx.id },
                    data: {
                      status: "captured",
                      paymentId: pendingSubTx.paymentId || pendingSubTx.orderId,
                      subscriptionId: subscription.id,
                    },
                  })
                  .catch(() => {});
                invalidateUserSessionCache(user.id);
              }
            }
          } catch (err) {
            console.warn("Autopay status sync from Razorpay failed:", err);
          }
        }
      }
    }

    const isExpired = subscription?.currentPeriodEnd
      ? new Date(subscription.currentPeriodEnd) < new Date()
      : false;
    const isYearlyCycle =
      subscription?.currentPeriodEnd &&
      subscription.createdAt &&
      new Date(subscription.currentPeriodEnd).getTime() - new Date(subscription.createdAt).getTime() >
        60 * 24 * 60 * 60 * 1000;
    const autopayActive =
      Boolean(subscription?.stripeCustomerId?.startsWith("sub_")) &&
      subscription?.status === "active" &&
      !subscription?.cancelAtPeriodEnd &&
      !isExpired;
    const autopayCancelled =
      Boolean(subscription) &&
      !isExpired &&
      (Boolean(subscription?.cancelAtPeriodEnd) ||
        subscription?.status === "cancelled" ||
        subscription?.status === "past_due" ||
        subscription?.status === "paused");

    return NextResponse.json(
      {
        success: true,
        tier: user.tier,
        isPro: user.isPro,
        isPremium: user.isPremium,
        subscription: subscription
          ? {
              id: subscription.id,
              planType: subscription.planType,
              billingCycle: isYearlyCycle ? "yearly" : "monthly",
              autopayActive,
              autopayCancelled,
              status: isExpired ? "expired" : subscription.status,
              startsAt: subscription.createdAt,
              expiresAt: subscription.currentPeriodEnd,
              cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
              isExpired,
            }
          : null,
      },
      {
        headers: {
          "Cache-Control": "private, no-store, no-cache, must-revalidate",
          Pragma: "no-cache",
          Vary: "Cookie",
        },
      }
    );
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
