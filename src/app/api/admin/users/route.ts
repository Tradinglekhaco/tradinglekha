import { NextRequest, NextResponse } from "next/server";
import { getOpsActor } from "@/lib/admin-auth";
import { invalidateUserSessionCache } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { extractUserCountry } from "@/lib/countries";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store, no-cache, must-revalidate",
  Pragma: "no-cache",
  Vary: "Cookie",
};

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
    const role = searchParams.get("role")?.trim().toLowerCase() || "all";
    const countryFilter = searchParams.get("country")?.trim().toUpperCase() || "ALL";
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "20", 10) || 20));
    const skip = (page - 1) * limit;

    const where: any = {};

    if (role === "admin") {
      where.role = "admin";
    } else if (role === "trader" || role === "user") {
      where.role = { not: "admin" };
    }

    const orderedUsers = await prisma.user.findMany({
      select: { id: true, publicProfileConfig: true },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    });
    const memberSequenceMap = new Map<string, number>();
    let totalIndia = 0;
    let totalInternational = 0;
    let totalUnspecified = 0;
    const countryCountsMap = new Map<string, { code: string; name: string; flag: string; count: number }>();
    const matchingCountryIds: string[] = [];

    orderedUsers.forEach((u, idx) => {
      memberSequenceMap.set(u.id, idx + 1);
      const c = extractUserCountry(u);
      if (!c) {
        totalUnspecified += 1;
      } else {
        if (c.code === "IN") totalIndia += 1;
        else totalInternational += 1;
        const existing = countryCountsMap.get(c.code);
        if (existing) {
          existing.count += 1;
        } else {
          countryCountsMap.set(c.code, { code: c.code, name: c.name, flag: c.flag, count: 1 });
        }
      }

      if (countryFilter === "IN") {
        if (c?.code === "IN") matchingCountryIds.push(u.id);
      } else if (countryFilter === "INTERNATIONAL") {
        if (c && c.code !== "IN") matchingCountryIds.push(u.id);
      } else if (countryFilter === "UNSPECIFIED") {
        if (!c) matchingCountryIds.push(u.id);
      } else if (countryFilter !== "ALL") {
        if (c?.code === countryFilter) matchingCountryIds.push(u.id);
      }
    });

    if (countryFilter !== "ALL") {
      where.id = { in: matchingCountryIds };
    }

    if (search) {
      const tlMatch = search.match(/^(?:tl-?)?0*(\d+)$/i);
      const isExplicitTl = /^tl/i.test(search) || /^\d{4,6}$/.test(search);
      const matchedSeq = tlMatch && isExplicitTl ? parseInt(tlMatch[1], 10) : NaN;
      const matchedUserId =
        Number.isFinite(matchedSeq) && matchedSeq >= 1 && matchedSeq <= orderedUsers.length
          ? orderedUsers[matchedSeq - 1]?.id
          : null;

      where.OR = [
        { fullName: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
        ...(matchedUserId ? [{ id: matchedUserId }] : []),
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

    const [total, totalAllUsers, totalAdmins, activeProSubs, totalPremium, dbUsers] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.count(),
      prisma.user.count({ where: { role: "admin" } }),
      prisma.userSubscription.findMany({
        where: { status: "active", planType: { in: ["pro", "monthly"] } },
        select: { userId: true, planType: true, currentPeriodEnd: true, createdAt: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.user.count({
        where: {
          subscriptions: {
            some: { status: "active", planType: { in: ["premium", "yearly"] } },
          },
        },
      }),
      prisma.user.findMany({
        where,
        select: {
          id: true,
          fullName: true,
          email: true,
          publicProfileConfig: true,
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
            select: { planType: true, currentPeriodEnd: true, createdAt: true },
            take: 1,
          },
          trades: {
            select: {
              followedPlan: true,
              stopLoss: true,
              riskAmount: true,
              realizedPnl: true,
              emotion: true,
              entryReason: true,
              exitReason: true,
              lessonLearned: true,
              setupId: true,
              setupLegacy: true,
              size: true,
            },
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

    const seenProUserIds = new Set<string>();
    let totalProMonthly = 0;
    let totalProYearly = 0;
    for (const sub of activeProSubs) {
      if (seenProUserIds.has(sub.userId)) continue;
      seenProUserIds.add(sub.userId);
      const isYearly =
        sub.currentPeriodEnd &&
        sub.createdAt &&
        sub.currentPeriodEnd.getTime() - sub.createdAt.getTime() > 60 * 24 * 60 * 60 * 1000;
      if (isYearly) totalProYearly++;
      else totalProMonthly++;
    }
    const totalPro = totalProMonthly + totalProYearly;

    const formattedUsers = dbUsers.map((u) => {
      const activeSub = u.subscriptions?.[0];
      const rawPlan = (activeSub?.planType || "").toLowerCase().trim();
      const userTier: "basic" | "pro" | "premium" =
        rawPlan === "premium" || rawPlan === "yearly"
          ? "premium"
          : rawPlan === "pro" || rawPlan === "monthly"
          ? "pro"
          : "basic";

      let billingCycle: "monthly" | "yearly" | null = null;
      if (userTier === "premium") {
        billingCycle = "yearly";
      } else if (userTier === "pro" && activeSub) {
        if (rawPlan === "yearly") {
          billingCycle = "yearly";
        } else if (
          activeSub.currentPeriodEnd &&
          activeSub.createdAt &&
          activeSub.currentPeriodEnd.getTime() - activeSub.createdAt.getTime() >
            60 * 24 * 60 * 60 * 1000
        ) {
          billingCycle = "yearly";
        } else {
          billingCycle = "monthly";
        }
      }

      const userTrades = Array.isArray((u as any).trades) ? (u as any).trades : [];
      let computedDisciplineScore = 0;
      if (userTrades.length > 0) {
        const n = userTrades.length;
        const planOk = userTrades.filter((t: any) => t.followedPlan !== false).length;
        const slOk = userTrades.filter((t: any) => t.stopLoss != null && Number(t.stopLoss) > 0).length;
        const riskOk = userTrades.filter((t: any) => t.riskAmount != null && Number(t.riskAmount) > 0).length;
        const cleanEmo = userTrades.filter((t: any) => {
          const emo = String(t.emotion || "").toUpperCase();
          return !["FOMO", "REVENGE", "GREED", "FEAR", "TILT", "ANXIOUS"].includes(emo);
        }).length;
        let journalSum = 0;
        for (const t of userTrades) {
          let s = 0;
          if (t.entryReason && String(t.entryReason).trim().length > 5) s += 35;
          if ((t.exitReason && String(t.exitReason).trim().length > 5) || (t.lessonLearned && String(t.lessonLearned).trim().length > 5)) s += 35;
          if (t.setupId || t.setupLegacy) s += 15;
          if (t.emotion) s += 15;
          journalSum += s;
        }
        const strategyPts = Math.round((planOk / n) * 25);
        const riskPts = Math.round(((riskOk > 0 ? riskOk : planOk) / n) * 25);
        const slPts = Math.round((slOk / n) * 15);
        const overtradePts = 15;
        const psychPts = Math.round((cleanEmo / n) * 10);
        const journalPts = Math.round((journalSum / (n * 100)) * 10);
        computedDisciplineScore = Math.max(
          0,
          Math.min(100, strategyPts + riskPts + slPts + overtradePts + psychPts + journalPts)
        );
      }

      const memberSequence = memberSequenceMap.get(u.id) ?? null;
      const memberNumber =
        memberSequence !== null ? `TL-${String(memberSequence).padStart(6, "0")}` : null;

      const countryInfo = extractUserCountry(u);

      return {
        id: u.id,
        memberSequence,
        memberNumber,
        name: u.fullName || u.email.split("@")[0] || "Trader",
        email: u.email,
        countryCode: countryInfo?.code || null,
        countryName: countryInfo?.name || null,
        countryFlag: countryInfo?.flag || null,
        role: u.role || "trader",
        tier: userTier,
        billingCycle,
        isVerifiedTrader: Boolean(u.isVerifiedTrader),
        isBanned: Boolean(u.isBanned),
        banReason: u.banReason || null,
        totalTrades: (u as any)._count?.trades ?? userTrades.length,
        disciplineScore: computedDisciplineScore,
        currency: u.defaultCurrency || "USD",
        createdAt: u.createdAt instanceof Date ? u.createdAt.toISOString() : (u.createdAt ? new Date(u.createdAt).toISOString() : new Date().toISOString()),
      };
    });

    return NextResponse.json(
      {
        success: true,
        users: formattedUsers,
        summary: {
          totalUsers: totalAllUsers,
          totalTraders: Math.max(0, totalAllUsers - totalAdmins),
          totalEssential: Math.max(0, totalAllUsers - totalPro - totalPremium),
          totalProMonthly,
          totalProYearly,
          totalPremium,
          totalIndia,
          totalInternational,
          totalUnspecified,
          countries: Array.from(countryCountsMap.values()).sort((a, b) => b.count - a.count),
        },
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      },
      { headers: NO_STORE_HEADERS }
    );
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

      const now = new Date();
      const periodEnd = new Date(now);
      periodEnd.setDate(periodEnd.getDate() + days);

      await prisma.userSubscription.updateMany({
        where: { userId: targetUserId, status: "active" },
        data: { status: "cancelled", cancelledAt: now },
      });
      await prisma.userSubscription.create({
        data: {
          userId: targetUserId,
          planType: normalizedTier,
          status: "active",
          createdAt: now,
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
