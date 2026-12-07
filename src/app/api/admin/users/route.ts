import { NextRequest, NextResponse } from "next/server";
import { getOpsActor } from "@/lib/admin-auth";
import { invalidateUserSessionCache } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const actor = await getOpsActor();
    if (!actor) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (actor.role !== "admin") {
      return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search")?.trim() || "";
    const tier = searchParams.get("tier")?.trim().toLowerCase() || "all";
    const status = searchParams.get("status")?.trim().toLowerCase() || "all";
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "20", 10) || 20));
    const skip = (page - 1) * limit;

    const where: any = {};

    if (search) {
      where.OR = [
        { fullName: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
      ];
    }

    if (status === "banned" || status === "suspended") {
      where.isBanned = true;
    } else if (status === "active") {
      where.isBanned = false;
    } else if (status === "verified") {
      where.isVerifiedTrader = true;
    } else if (status === "unverified") {
      where.isVerifiedTrader = false;
    }

    if (tier !== "all") {
      if (tier === "pro") {
        where.subscriptions = {
          some: {
            status: "active",
            planType: { in: ["pro", "monthly"] },
          },
        };
      } else if (tier === "premium") {
        where.subscriptions = {
          some: {
            status: "active",
            planType: { in: ["premium", "yearly"] },
          },
        };
      } else if (tier === "basic" || tier === "free") {
        where.subscriptions = {
          none: {
            status: "active",
            planType: { in: ["pro", "premium", "monthly", "yearly"] },
          },
        };
      }
    }

    const [total, dbUsers] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        select: {
          id: true,
          fullName: true,
          email: true,
          role: true,
          disciplineScore: true,
          defaultCurrency: true,
          isVerifiedTrader: true,
          isBanned: true,
          banReason: true,
          createdAt: true,
          subscriptions: {
            where: { status: "active" },
            orderBy: { createdAt: "desc" },
            select: { planType: true },
            take: 1,
          },
          _count: {
            select: { trades: true },
          },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
    ]);

    const formattedUsers = dbUsers.map((u) => {
      const activeSub = u.subscriptions?.[0];
      const rawPlan = (activeSub?.planType || "").toLowerCase().trim();
      const userTier: "basic" | "pro" | "premium" =
        rawPlan === "premium" || rawPlan === "yearly"
          ? "premium"
          : rawPlan === "pro" || rawPlan === "monthly"
          ? "pro"
          : "basic";

      return {
        id: u.id,
        name: u.fullName || u.email.split("@")[0] || "Trader",
        email: u.email,
        role: u.role || "trader",
        tier: userTier,
        isVerifiedTrader: Boolean(u.isVerifiedTrader),
        isBanned: Boolean(u.isBanned),
        banReason: u.banReason || null,
        totalTrades: (u as any)._count?.trades ?? (Array.isArray((u as any).trades) ? (u as any).trades.length : 0),
        disciplineScore: u.disciplineScore ?? 50,
        currency: u.defaultCurrency || "USD",
        createdAt: u.createdAt instanceof Date ? u.createdAt.toISOString() : (u.createdAt ? new Date(u.createdAt).toISOString() : new Date().toISOString()),
      };
    });

    return NextResponse.json({
      success: true,
      users: formattedUsers,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (err: any) {
    console.error("Admin Users GET Error:", err);
    return NextResponse.json({ error: "Failed to fetch users", details: err?.message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const actor = await getOpsActor();
    if (!actor) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (actor.role !== "admin") {
      return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
    }

    const body = await req.json();
    const targetUserId = String(body.userId || "").trim();
    const rawTier = String(body.tier || "").toLowerCase().trim();
    const rawCycle = String(body.cycle || "").toLowerCase().trim();
    const customDays = Number(body.durationDays || 0);

    if (!targetUserId) {
      return NextResponse.json({ error: "Missing userId" }, { status: 400 });
    }

    if (rawTier === "free" || rawTier === "basic" || rawTier === "essential") {
      await prisma.userSubscription.updateMany({
        where: { userId: targetUserId, status: "active" },
        data: { status: "cancelled", cancelledAt: new Date() },
      });
      invalidateUserSessionCache(targetUserId);
      return NextResponse.json({ success: true, tier: "basic" });
    }

    const normalizedTier =
      rawTier === "pro_monthly" || rawTier === "pro_yearly" || rawTier === "monthly"
        ? "pro"
        : rawTier === "premium_monthly" || rawTier === "premium_yearly" || rawTier === "yearly"
        ? "premium"
        : rawTier;

    if (normalizedTier === "pro" || normalizedTier === "premium") {
      const effectiveCycle =
        rawCycle === "yearly" || rawTier.endsWith("_yearly")
          ? "yearly"
          : rawCycle === "monthly" || rawTier.endsWith("_monthly")
          ? "monthly"
          : normalizedTier === "premium"
          ? "yearly"
          : "monthly";

      const days =
        Number.isFinite(customDays) && customDays > 0
          ? Math.round(customDays)
          : effectiveCycle === "yearly"
          ? 365
          : 30;

      const periodEnd = new Date();
      periodEnd.setDate(periodEnd.getDate() + days);

      await prisma.userSubscription.updateMany({
        where: { userId: targetUserId, status: "active" },
        data: { status: "cancelled", cancelledAt: new Date() },
      });

      await prisma.userSubscription.create({
        data: {
          userId: targetUserId,
          planType: normalizedTier,
          status: "active",
          currentPeriodEnd: periodEnd,
        },
      });
      invalidateUserSessionCache(targetUserId);
      return NextResponse.json({
        success: true,
        tier: normalizedTier,
        cycle: effectiveCycle,
        currentPeriodEnd: periodEnd.toISOString(),
      });
    }

    return NextResponse.json({ error: "Invalid tier" }, { status: 400 });
  } catch (err: any) {
    console.error("Admin Users PATCH Error:", err);
    return NextResponse.json({ error: err?.message || "Failed to update user" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const actor = await getOpsActor();
    if (!actor) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (actor.role !== "admin") {
      return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
    }

    const idFromQuery = req.nextUrl.searchParams.get("id");
    let targetUserId = idFromQuery?.trim() || "";
    if (!targetUserId) {
      const body = await req.json().catch(() => ({}));
      targetUserId = String(body?.userId || "").trim();
    }

    if (!targetUserId) {
      return NextResponse.json({ error: "Missing user id" }, { status: 400 });
    }

    if (targetUserId === actor.id) {
      return NextResponse.json(
        { error: "You cannot delete your own admin account." },
        { status: 400 }
      );
    }

    await prisma.user.delete({
      where: { id: targetUserId },
    });

    return NextResponse.json({ success: true, deletedUserId: targetUserId });
  } catch (err: any) {
    console.error("Admin Users DELETE Error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to delete user account" },
      { status: 500 }
    );
  }
}
