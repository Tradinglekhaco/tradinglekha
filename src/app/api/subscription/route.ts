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
