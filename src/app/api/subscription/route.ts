import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const subscription = await prisma.userSubscription.findFirst({
      where: {
        userId: user.id,
        status: "active",
      },
      orderBy: { createdAt: "desc" },
    });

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
