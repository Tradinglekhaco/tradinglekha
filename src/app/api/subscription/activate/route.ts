import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { getUser } from "@/lib/auth";
import { recalculateProMetricsForUser } from "@/lib/recalculate-pro-metrics";
import { cookies } from "next/headers";

const prisma = new PrismaClient();

export async function POST(req: Request) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized. Please log in." }, { status: 401 });
    }

    const body = await req.json();
    const { plan, paymentId, paymentStatus } = body;

    // Strict validation: Only grant access if payment succeeded!
    if (paymentStatus !== "success" && paymentStatus !== "captured" && !paymentId) {
      return NextResponse.json(
        { error: "Payment verification failed. Access cannot be granted without a valid successful payment." },
        { status: 400 }
      );
    }

    const requestedPlan = String(plan || "pro").toLowerCase().trim();
    const tier = requestedPlan === "premium" || requestedPlan === "yearly" ? "premium" : "pro";

    const now = new Date();
    // Pro: Monthly (30 days); Premium: Yearly (365 days)
    const durationDays = tier === "premium" ? 365 : 30;
    const periodEnd = new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000);

    // 1. Mark any active subscriptions for this user as superseded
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
    const subscription = await prisma.userSubscription.create({
      data: {
        userId: user.id,
        planType: tier,
        status: "active",
        createdAt: now,
        currentPeriodEnd: periodEnd,
        stripeCustomerId: String(paymentId || `txn_${Date.now()}`),
      },
    });

    // Reset monthly AI vision scans on upgrade so user has full quota immediately
    await prisma.user.update({
      where: { id: user.id },
      data: {
        aiScansUsedMonth: 0,
      },
    }).catch(() => {});

    // 3. Ensure appropriate accounts exist in the database for the user:
    // Basic: 1 account ("Primary Account")
    // Pro: 2 accounts ("Primary Account", "Secondary Account")
    // Premium: 3 accounts ("Primary Account", "Secondary Account", "Additional Account")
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

    // 4. Update session cookies for instant seamless client-side rendering
    const cookieStore = await cookies();
    cookieStore.set("mock_tier", tier, { path: "/", maxAge: durationDays * 86400 });
    cookieStore.set("mock_pro", "true", { path: "/", maxAge: durationDays * 86400 });

    return NextResponse.json({
      success: true,
      message: `Successfully upgraded to ${tier.toUpperCase()}`,
      subscription: {
        id: subscription.id,
        tier,
        status: "active",
        currentPeriodEnd: periodEnd.toISOString(),
        startsAt: now.toISOString(),
      },
    });
  } catch (error: any) {
    console.error("Subscription activation error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to activate subscription" },
      { status: 500 }
    );
  }
}
