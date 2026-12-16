import { NextResponse } from "next/server";
import { getUser, invalidateUserSessionCache } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { cancelRazorpaySubscription } from "@/lib/razorpay";

export async function POST() {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const activeSubscription = await prisma.userSubscription.findFirst({
      where: {
        userId: user.id,
        status: "active",
      },
      orderBy: { createdAt: "desc" },
    });

    if (!activeSubscription || activeSubscription.cancelAtPeriodEnd) {
      return NextResponse.json(
        { error: "No active subscription found to cancel." },
        { status: 400 }
      );
    }

    const rawPlan = (activeSubscription.planType || user.tier || "").toLowerCase().trim();
    const isBasic = rawPlan === "basic" || rawPlan === "free" || user.tier === "basic";
    const isPremium = !isBasic && (rawPlan === "premium" || rawPlan === "yearly" || user.tier === "premium");
    const now = new Date();

    if (isBasic) {
      // Basic users revert immediately upon cancellation
      const updated = await prisma.userSubscription.update({
        where: { id: activeSubscription.id },
        data: {
          status: "cancelled",
          cancelAtPeriodEnd: false,
          cancelledAt: now,
          currentPeriodEnd: now,
        },
      });

      invalidateUserSessionCache(user.id);

      return NextResponse.json({
        success: true,
        status: "cancelled",
        cancelAtPeriodEnd: false,
        currentPeriodEnd: now.toISOString(),
        message: "Basic plan cancelled and reverted immediately.",
        subscription: {
          id: updated.id,
          planType: updated.planType,
          status: updated.status,
          cancelAtPeriodEnd: updated.cancelAtPeriodEnd,
          cancelledAt: updated.cancelledAt?.toISOString(),
          currentPeriodEnd: updated.currentPeriodEnd?.toISOString(),
        },
      });
    }

    // Pro or Premium subscriptions
    if (activeSubscription.stripeCustomerId?.startsWith("sub_")) {
      await cancelRazorpaySubscription(activeSubscription.stripeCustomerId, true);
    }
    const durationDays = isPremium ? 365 : 30;
    const periodEnd = activeSubscription.currentPeriodEnd && new Date(activeSubscription.currentPeriodEnd) > now
      ? new Date(activeSubscription.currentPeriodEnd)
      : new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000);

    const updated = await prisma.userSubscription.update({
      where: { id: activeSubscription.id },
      data: {
        cancelAtPeriodEnd: true,
        cancelledAt: now,
        currentPeriodEnd: periodEnd,
      },
    });

    invalidateUserSessionCache(user.id);

    return NextResponse.json({
      success: true,
      status: "active",
      cancelAtPeriodEnd: true,
      currentPeriodEnd: periodEnd.toISOString(),
      message: isPremium
        ? "Premium subscription cancelled. Access remains active until the end of your paid billing year."
        : "Pro subscription cancelled. Access remains active until the end of your paid billing month.",
      subscription: {
        id: updated.id,
        planType: updated.planType,
        status: updated.status,
        cancelAtPeriodEnd: updated.cancelAtPeriodEnd,
        cancelledAt: updated.cancelledAt?.toISOString(),
        currentPeriodEnd: updated.currentPeriodEnd?.toISOString(),
      },
    });
  } catch (error: any) {
    console.error("Cancel subscription error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to cancel subscription" },
      { status: 500 }
    );
  }
}
