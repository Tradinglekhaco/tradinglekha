import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { calculateDisciplineEngine, calculateDataConfidence } from "@/lib/discipline-engine";

// Shared community rankings pool cache (keyed ONLY by period+week, NOT userId -> <5ms hits for all users!)
const communityPoolCache = new Map<
  string,
  { allRankedEntries: any[]; evaluatedById: Map<string, any>; sponsor: any; timestamp: number }
>();
const CACHE_TTL_MS = 2 * 60 * 1000;

export function clearLeaderboardApiCache() {
  communityPoolCache.clear();
}

function getWeekBounds(weekInput?: string | null) {
  let target = weekInput ? new Date(weekInput) : new Date();
  if (isNaN(target.getTime())) target = new Date();
  const d = new Date(target);
  const day = d.getDay();
  const diffToMonday = (day === 0 ? -6 : 1) - day;
  const start = new Date(d);
  start.setDate(d.getDate() + diffToMonday);
  start.setHours(0, 0, 0, 0);

  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  end.setHours(23, 59, 59, 999);

  return { start, end, weekKey: start.toISOString().split("T")[0] };
}

const LEADERBOARD_START_YEAR = 2026;

function getRangeForPeriod(period: string, weekParam?: string | null, yearParam?: string | null) {
  const now = new Date();
  if (period === "weekly") {
    return getWeekBounds(weekParam);
  }
  if (period === "daily") {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    return { start, end, weekKey: start.toISOString().split("T")[0] };
  }
  if (period === "monthly") {
    const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
    return { start, end, weekKey: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}` };
  }
  if (period === "yearly") {
    const currentYear = Math.max(LEADERBOARD_START_YEAR, now.getFullYear());
    const parsedYear = parseInt(yearParam || String(currentYear), 10);
    const targetYear =
      !isNaN(parsedYear) && parsedYear >= LEADERBOARD_START_YEAR && parsedYear <= currentYear
        ? parsedYear
        : currentYear;
    const start = new Date(targetYear, 0, 1, 0, 0, 0, 0);
    const end = new Date(targetYear, 11, 31, 23, 59, 59, 999);
    return { start, end, weekKey: String(targetYear) };
  }
  return { start: new Date(LEADERBOARD_START_YEAR, 0, 1), end: new Date(2100, 0, 1), weekKey: "allTime" };
}

function resolveTier(user: any): "basic" | "pro" | "premium" {
  const activeSub = user?.subscriptions?.[0];
  const rawPlan = String(activeSub?.planType || "").toLowerCase().trim();
  if (rawPlan === "premium" || rawPlan === "yearly") return "premium";
  if (rawPlan === "pro" || rawPlan === "monthly") return "pro";
  if (user?.tier === "premium") return "premium";
  if (user?.tier === "pro" || user?.isPro) return "pro";
  return "basic";
}

function computePerfStats(trades: any[]) {
  const totalTrades = trades.length;
  if (totalTrades === 0) {
    return {
      totalTrades: 0,
      winningTrades: 0,
      winRate: 0,
      profitFactor: null as number | null,
      returnPercent: 0,
      totalProfitUsd: 0,
      totalProfitInr: 0,
    };
  }
  let winningTrades = 0;
  let grossProfitUsd = 0;
  let grossLossUsd = 0;
  let netPnlUsd = 0;
  let netPnlInr = 0;
  const accMap = new Map<string, { balance: number; currency: string }>();

  trades.forEach((t) => {
    const rawPnl = Number(t.realizedPnl ?? t.pnl ?? 0);
    const fees = Number(t.fees ?? 0);
    const netPnl = rawPnl - fees;
    const isUsd = String(t.currency || "USD").toUpperCase() === "USD";
    const pnlUsd = isUsd ? netPnl : netPnl / 95.0;
    const pnlInr = isUsd ? netPnl * 95.0 : netPnl;
    netPnlUsd += pnlUsd;
    netPnlInr += pnlInr;
    if (netPnl > 0) {
      winningTrades++;
      grossProfitUsd += pnlUsd;
    } else if (netPnl < 0) {
      grossLossUsd += Math.abs(pnlUsd);
    }
    if (t.account?.id) {
      accMap.set(t.account.id, {
        balance: Number(t.account.balance || 0),
        currency: String(t.account.currency || "USD"),
      });
    }
  });

  let initialCapitalUsd = 0;
  if (accMap.size > 0) {
    accMap.forEach((a) => {
      const isAccUsd = a.currency.toUpperCase() === "USD";
      const bal = a.balance > 0 ? (isAccUsd ? a.balance : a.balance / 95.0) : 1000;
      initialCapitalUsd += bal;
    });
  } else {
    initialCapitalUsd = 1000;
  }

  return {
    totalTrades,
    winningTrades,
    winRate: parseFloat(((winningTrades / totalTrades) * 100).toFixed(1)),
    profitFactor: grossLossUsd > 0 ? parseFloat((grossProfitUsd / grossLossUsd).toFixed(2)) : grossProfitUsd > 0 ? 99.99 : null,
    returnPercent: initialCapitalUsd > 0 ? parseFloat(((netPnlUsd / initialCapitalUsd) * 100).toFixed(2)) : 0,
    totalProfitUsd: parseFloat(netPnlUsd.toFixed(2)),
    totalProfitInr: parseFloat(netPnlInr.toFixed(2)),
  };
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const period = (searchParams.get("period") || "monthly") as "daily" | "weekly" | "monthly" | "yearly" | "allTime";
    const mode = (searchParams.get("mode") || "community").toLowerCase();
    const weekParam = searchParams.get("week");
    const yearParam = searchParams.get("year");
    const category = searchParams.get("category") || "unified";
    const forceRefresh = searchParams.get("refresh") === "true";

    const currentUser = await getUser();
    const range = getRangeForPeriod(period, weekParam, yearParam);
    const poolKey = `${period}_${range.weekKey}_${category}`;

    // Verified Ranking is locked ("Coming soon") until broker sync launches
    if (mode === "verified") {
      return NextResponse.json({
        mode: "verified",
        comingSoon: true,
        period,
        category,
        entries: [],
        currentUser: null,
        sponsor: null,
        lastUpdated: new Date().toISOString(),
      });
    }

    // Community Ranking eligibility thresholds:
    // Weekly: 5 trades & 3 active days (one-time unlock since signup unless trades are deleted)
    // Monthly: 10 trades & 5 active days
    // Yearly / All time: 30 trades & 15 active days
    const isLongHorizon = period === "yearly" || period === "allTime";
    const minTrades = period === "weekly" ? 5 : isLongHorizon ? 30 : 10;
    const minActiveDays = period === "weekly" ? 3 : isLongHorizon ? 15 : 5;

    let pool = communityPoolCache.get(poolKey);
    if (forceRefresh || !pool || Date.now() - pool.timestamp >= CACHE_TTL_MS) {
      const [users, sponsorConfig] = await Promise.all([
        prisma.user.findMany({
          where: {
            isBanned: false,
            leaderboardPrivacy: { in: ["PUBLIC", "ANONYMOUS"] },
            trades: {
              some: {
                status: "CLOSED",
                ...(period !== "allTime" ? { openedAt: { gte: range.start, lte: range.end } } : {}),
              },
            },
          },
          select: {
            id: true,
            username: true,
            fullName: true,
            email: true,
            avatarUrl: true,
            bio: true,
            leaderboardPrivacy: true,
            isVerifiedTrader: true,
            subscriptions: {
              where: { status: "active" },
              orderBy: { createdAt: "desc" },
              select: { planType: true },
              take: 1,
            },
            disciplineRules: {
              select: { id: true, text: true },
            },
            trades: {
              where: {
                status: "CLOSED",
                ...(period !== "allTime" ? { openedAt: { gte: range.start, lte: range.end } } : {}),
              },
              select: {
                id: true,
                realizedPnl: true,
                followedPlan: true,
                brokenRuleIds: true,
                stopLoss: true,
                hasStop: true,
                riskAmount: true,
                size: true,
                emotion: true,
                entryReason: true,
                exitReason: true,
                lessonLearned: true,
                setupId: true,
                setupLegacy: true,
                strategyId: true,
                openedAt: true,
                closedAt: true,
              },
              orderBy: { openedAt: "desc" },
              take: 250,
            },
          },
          take: 1000,
        }),
        prisma.sponsorConfig.findFirst({
          where: {
            isActive: true,
            category: { in: [category, "unified"] },
          },
        }),
      ]);

      // For weekly period, eligibility (5 trades & 3 active days) is a one-time lifetime unlock
      // since signup (re-evaluated live so deleting trades below threshold revokes eligibility).
      const lifetimeStatsByUser = new Map<string, { trades: number; days: number }>();
      if (period === "weekly" && users.length > 0) {
        const lifetimeTrades = await prisma.trade.findMany({
          where: {
            userId: { in: users.map((u) => u.id) },
            status: "CLOSED",
          },
          select: {
            userId: true,
            openedAt: true,
            closedAt: true,
            createdAt: true,
          },
        });
        const daySets = new Map<string, Set<string>>();
        const counts = new Map<string, number>();
        for (const t of lifetimeTrades) {
          counts.set(t.userId, (counts.get(t.userId) || 0) + 1);
          const rawDate = t.openedAt || t.closedAt || t.createdAt;
          if (rawDate) {
            const d = new Date(rawDate);
            if (!isNaN(d.getTime())) {
              let set = daySets.get(t.userId);
              if (!set) {
                set = new Set<string>();
                daySets.set(t.userId, set);
              }
              set.add(d.toISOString().split("T")[0]);
            }
          }
        }
        for (const u of users) {
          lifetimeStatsByUser.set(u.id, {
            trades: counts.get(u.id) || 0,
            days: daySets.get(u.id)?.size || 0,
          });
        }
      }

      const evaluatedById = new Map<string, any>();
      const evaluated = users.map((u) => {
        const isAnon = u.leaderboardPrivacy === "ANONYMOUS";
        const tier = resolveTier(u);
        const engine = calculateDisciplineEngine(u.trades, u.disciplineRules);
        const totalTrades = u.trades.length;
        const lifetime = lifetimeStatsByUser.get(u.id);
        const eligibilityTrades = period === "weekly" ? (lifetime?.trades ?? totalTrades) : totalTrades;
        const eligibilityDays = period === "weekly" ? (lifetime?.days ?? engine.uniqueDays) : engine.uniqueDays;
        const isEligible = eligibilityTrades >= minTrades && eligibilityDays >= minActiveDays && engine.disciplineScore > 0;
        const { confidenceScore, dataConfidence, rankingScore } = calculateDataConfidence(
          u.trades,
          engine,
          period
        );
        const displayName = isAnon
          ? `Trader #${u.id.slice(0, 4).toUpperCase()}`
          : u.fullName || u.email.split("@")[0];

        const row = {
          id: u.id,
          userId: u.id,
          username: isAnon ? null : u.username || null,
          rank: "—" as number | string,
          name: displayName,
          avatarUrl: isAnon
            ? `https://api.dicebear.com/7.x/notionists/svg?seed=${encodeURIComponent(u.id)}&backgroundColor=e2e8f0`
            : u.avatarUrl || `https://api.dicebear.com/7.x/notionists/svg?seed=${encodeURIComponent(displayName)}&backgroundColor=e2e8f0`,
          tier,
          disciplineScore: engine.disciplineScore,
          rankingScore,
          confidenceScore,
          dataConfidence,
          daysSinceLastTrade: engine.daysSinceLastTrade,
          consistencyScore: engine.journalScore,
          activeDays: engine.uniqueDays,
          totalTrades,
          eligibilityTrades,
          eligibilityDays,
          winningTrades: 0,
          winRate: 0,
          profitFactor: null,
          returnPercent: 0,
          totalProfitUsd: 0,
          totalProfitInr: 0,
          isVerified: false,
          verificationBadge: "UNVERIFIED" as const,
          accountsIncluded: [],
          bio: isAnon ? "Anonymous community trader on TradingLekha." : u.bio || "Disciplined community trader on TradingLekha.",
          leaderboardPrivacy: u.leaderboardPrivacy || "PUBLIC",
          isEligible,
          tradesNeeded: Math.max(0, minTrades - eligibilityTrades),
          daysNeeded: Math.max(0, minActiveDays - eligibilityDays),
          breakdown: engine.pillars,
          isCurrentUser: false,
        };
        evaluatedById.set(u.id, row);
        return row;
      });

      const allRankedEntries = evaluated
        .filter((e) => e.isEligible)
        .sort((a, b) => {
          const aEst = a.dataConfidence === "established" ? 1 : 0;
          const bEst = b.dataConfidence === "established" ? 1 : 0;
          if (aEst !== bEst) return bEst - aEst;
          return (
            (b.rankingScore ?? b.disciplineScore) - (a.rankingScore ?? a.disciplineScore) ||
            b.disciplineScore - a.disciplineScore ||
            (b.confidenceScore ?? 0) - (a.confidenceScore ?? 0) ||
            b.activeDays - a.activeDays ||
            b.totalTrades - a.totalTrades
          );
        })
        .map((e, idx) => ({ ...e, rank: idx + 1 }));

      pool = { allRankedEntries, evaluatedById, sponsor: sponsorConfig || null, timestamp: Date.now() };
      communityPoolCache.set(poolKey, pool);
    }

    const { allRankedEntries, evaluatedById, sponsor } = pool;

    // Public leaderboard listing is capped at Top 99; ranks 100+ appear on the user's own card
    const eligibleEntries = allRankedEntries
      .slice(0, 99)
      .map((e) => (currentUser?.id === e.userId ? { ...e, isCurrentUser: true } : e));

    // Current user standing (always included with true rank even if #100+, private, or unranked)
    let userStanding: any = null;
    if (currentUser) {
      const existing = allRankedEntries.find((e) => e.userId === currentUser.id);
      if (existing) {
        userStanding = { ...existing, isCurrentUser: true };
      } else {
        const evalSelf = evaluatedById.get(currentUser.id);
        if (evalSelf) {
          userStanding = { ...evalSelf, rank: "—", isCurrentUser: true };
        } else {
          // User is PRIVATE: fetch their personal stats only for their own card
          const [selfTrades, selfRules, selfLifetimeTrades] = await Promise.all([
            prisma.trade.findMany({
              where: {
                userId: currentUser.id,
                status: "CLOSED",
                ...(period !== "allTime" ? { openedAt: { gte: range.start, lte: range.end } } : {}),
              },
              select: {
                id: true,
                realizedPnl: true,
                followedPlan: true,
                brokenRuleIds: true,
                stopLoss: true,
                hasStop: true,
                riskAmount: true,
                size: true,
                emotion: true,
                entryReason: true,
                exitReason: true,
                lessonLearned: true,
                setupId: true,
                setupLegacy: true,
                strategyId: true,
                openedAt: true,
                closedAt: true,
              },
              orderBy: { openedAt: "desc" },
              take: 250,
            }),
            prisma.disciplineRule.findMany({
              where: { userId: currentUser.id },
              select: { id: true, text: true },
            }),
            period === "weekly"
              ? prisma.trade.findMany({
                  where: { userId: currentUser.id, status: "CLOSED" },
                  select: { openedAt: true, closedAt: true, createdAt: true },
                })
              : Promise.resolve(null),
          ]);
          const engine = calculateDisciplineEngine(selfTrades, selfRules);
          const selfDaySet = new Set<string>();
          if (selfLifetimeTrades) {
            for (const t of selfLifetimeTrades) {
              const rawDate = t.openedAt || t.closedAt || t.createdAt;
              if (rawDate) {
                const d = new Date(rawDate);
                if (!isNaN(d.getTime())) selfDaySet.add(d.toISOString().split("T")[0]);
              }
            }
          }
          const selfEligTrades = selfLifetimeTrades ? selfLifetimeTrades.length : selfTrades.length;
          const selfEligDays = selfLifetimeTrades ? selfDaySet.size : engine.uniqueDays;
          const {
            confidenceScore: selfConfidenceScore,
            dataConfidence: selfDataConfidence,
            rankingScore: selfRankingScore,
          } = calculateDataConfidence(selfTrades, engine, period);
          const displayName = currentUser.fullName || currentUser.email.split("@")[0];
          userStanding = {
            id: currentUser.id,
            userId: currentUser.id,
            username: (currentUser as any).username || null,
            rank: "—",
            name: displayName,
            avatarUrl: currentUser.avatarUrl || `https://api.dicebear.com/7.x/notionists/svg?seed=${encodeURIComponent(displayName)}&backgroundColor=d1fae5`,
            tier: resolveTier(currentUser),
            disciplineScore: engine.disciplineScore,
            rankingScore: selfRankingScore,
            confidenceScore: selfConfidenceScore,
            dataConfidence: selfDataConfidence,
            daysSinceLastTrade: engine.daysSinceLastTrade,
            consistencyScore: engine.journalScore,
            activeDays: engine.uniqueDays,
            totalTrades: selfTrades.length,
            eligibilityTrades: selfEligTrades,
            eligibilityDays: selfEligDays,
            winningTrades: 0,
            winRate: 0,
            profitFactor: null,
            returnPercent: 0,
            totalProfitUsd: 0,
            totalProfitInr: 0,
            isVerified: false,
            verificationBadge: "UNVERIFIED" as const,
            accountsIncluded: [],
            bio: currentUser.bio || "Disciplined trader on TradingLekha.",
            leaderboardPrivacy: currentUser.leaderboardPrivacy || "PRIVATE",
            isEligible: false,
            tradesNeeded: Math.max(0, minTrades - selfEligTrades),
            daysNeeded: Math.max(0, minActiveDays - selfEligDays),
            breakdown: engine.pillars,
            isCurrentUser: true,
          };
        }
      }
    }

    const currentYear = Math.max(LEADERBOARD_START_YEAR, new Date().getFullYear());
    const availableYears: number[] = [];
    for (let y = currentYear; y >= LEADERBOARD_START_YEAR; y--) {
      availableYears.push(y);
    }

    const responsePayload = {
      mode: "community",
      period,
      weekKey: range.weekKey,
      availableYears,
      category,
      eligibility: { minTrades, minActiveDays },
      entries: eligibleEntries,
      currentUser: userStanding,
      sponsor,
      lastUpdated: new Date(pool.timestamp).toISOString(),
    };

    return NextResponse.json(responsePayload);
  } catch (error: any) {
    console.error("Leaderboard API error:", error);
    return NextResponse.json({ error: error.message || "Failed to load leaderboard" }, { status: 500 });
  }
}
