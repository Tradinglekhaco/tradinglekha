import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { calculateDisciplineEngine } from "@/lib/discipline-engine";

// In-memory cache for fast response
const apiCache = new Map<string, { data: any; timestamp: number }>();
const CACHE_TTL_MS = 60 * 1000;

export function clearLeaderboardApiCache() {
  apiCache.clear();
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

function getRangeForPeriod(period: string, weekParam?: string | null) {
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
  return { start: new Date(2020, 0, 1), end: new Date(2100, 0, 1), weekKey: "allTime" };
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
    const period = (searchParams.get("period") || "monthly") as "daily" | "weekly" | "monthly" | "allTime";
    const mode = (searchParams.get("mode") || "community").toLowerCase();
    const weekParam = searchParams.get("week");
    const category = searchParams.get("category") || "unified";
    const forceRefresh = searchParams.get("refresh") === "true";

    const currentUser = await getUser();
    const currentUserId = currentUser?.id || "anon";

    const range = getRangeForPeriod(period, weekParam);
    const cacheKey = `${mode}_${period}_${range.weekKey}_${category}_${currentUserId}`;
    const cached = apiCache.get(cacheKey);
    if (!forceRefresh && cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
      return NextResponse.json(cached.data);
    }

    // Verified Ranking is locked ("Coming soon") until broker sync launches
    if (mode === "verified") {
      const payload = {
        mode: "verified",
        comingSoon: true,
        period,
        category,
        entries: [],
        currentUser: null,
        sponsor: null,
        lastUpdated: new Date().toISOString(),
      };
      return NextResponse.json(payload);
    }

    // Community Ranking eligibility thresholds (from spec)
    const minTrades = period === "weekly" ? 5 : 10;
    const minActiveDays = period === "weekly" ? 3 : 5;

    const users = await prisma.user.findMany({
      where: {
        isBanned: false,
        leaderboardPrivacy: { in: ["PUBLIC", "ANONYMOUS"] },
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
            fees: true,
            currency: true,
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
            account: {
              select: { id: true, balance: true, currency: true },
            },
          },
          orderBy: { openedAt: "desc" },
          take: 500,
        },
      },
      take: 150,
    });

    const evaluated = users.map((u) => {
      const isSelf = currentUser?.id === u.id;
      const isAnon = u.leaderboardPrivacy === "ANONYMOUS" && !isSelf;
      const tier = resolveTier(u);
      const engine = calculateDisciplineEngine(u.trades, u.disciplineRules);
      const perf = computePerfStats(u.trades);
      const isEligible = perf.totalTrades >= minTrades && engine.uniqueDays >= minActiveDays && engine.disciplineScore > 0;

      const displayName = isAnon
        ? `Trader #${u.id.slice(0, 4).toUpperCase()}`
        : u.fullName || u.email.split("@")[0];

      return {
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
        consistencyScore: engine.journalScore,
        activeDays: engine.uniqueDays,
        totalTrades: perf.totalTrades,
        winningTrades: perf.winningTrades,
        winRate: perf.winRate,
        profitFactor: perf.profitFactor,
        returnPercent: perf.returnPercent,
        totalProfitUsd: 0,
        totalProfitInr: 0,
        isVerified: false,
        verificationBadge: "UNVERIFIED" as const,
        accountsIncluded: [],
        bio: isAnon ? "Anonymous community trader on TradingLekha." : u.bio || "Disciplined community trader on TradingLekha.",
        leaderboardPrivacy: u.leaderboardPrivacy || "PUBLIC",
        isEligible,
        tradesNeeded: Math.max(0, minTrades - perf.totalTrades),
        daysNeeded: Math.max(0, minActiveDays - engine.uniqueDays),
        breakdown: engine.pillars,
        isCurrentUser: isSelf,
      };
    });

    const eligibleEntries = evaluated
      .filter((e) => e.isEligible)
      .sort((a, b) => b.disciplineScore - a.disciplineScore || b.activeDays - a.activeDays || b.winRate - a.winRate)
      .map((e, idx) => ({ ...e, rank: idx + 1 }));

    // Current user standing (always included even if private or not yet eligible)
    let userStanding: any = null;
    if (currentUser) {
      const existing = eligibleEntries.find((e) => e.userId === currentUser.id);
      if (existing) {
        userStanding = existing;
      } else {
        const evalSelf = evaluated.find((e) => e.userId === currentUser.id);
        if (evalSelf) {
          userStanding = { ...evalSelf, rank: "—" };
        } else {
          // User is PRIVATE: fetch their personal stats only for their own card
          const [selfTrades, selfRules] = await Promise.all([
            prisma.trade.findMany({
              where: {
                userId: currentUser.id,
                status: "CLOSED",
                ...(period !== "allTime" ? { openedAt: { gte: range.start, lte: range.end } } : {}),
              },
              select: {
                id: true,
                realizedPnl: true,
                fees: true,
                currency: true,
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
                account: { select: { id: true, balance: true, currency: true } },
              },
              orderBy: { openedAt: "desc" },
              take: 500,
            }),
            prisma.disciplineRule.findMany({
              where: { userId: currentUser.id },
              select: { id: true, text: true },
            }),
          ]);
          const engine = calculateDisciplineEngine(selfTrades, selfRules);
          const perf = computePerfStats(selfTrades);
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
            consistencyScore: engine.journalScore,
            activeDays: engine.uniqueDays,
            totalTrades: perf.totalTrades,
            winningTrades: perf.winningTrades,
            winRate: perf.winRate,
            profitFactor: perf.profitFactor,
            returnPercent: perf.returnPercent,
            totalProfitUsd: 0,
            totalProfitInr: 0,
            isVerified: false,
            verificationBadge: "UNVERIFIED" as const,
            accountsIncluded: [],
            bio: currentUser.bio || "Disciplined trader on TradingLekha.",
            leaderboardPrivacy: currentUser.leaderboardPrivacy || "PRIVATE",
            isEligible: false,
            tradesNeeded: Math.max(0, minTrades - perf.totalTrades),
            daysNeeded: Math.max(0, minActiveDays - engine.uniqueDays),
            breakdown: engine.pillars,
            isCurrentUser: true,
          };
        }
      }
    }

    const sponsorConfig = await prisma.sponsorConfig.findFirst({
      where: {
        isActive: true,
        category: { in: [category, "unified"] },
      },
    });

    const responsePayload = {
      mode: "community",
      period,
      weekKey: range.weekKey,
      category,
      eligibility: { minTrades, minActiveDays },
      entries: eligibleEntries,
      currentUser: userStanding,
      sponsor: sponsorConfig || null,
      lastUpdated: new Date().toISOString(),
    };

    apiCache.set(cacheKey, { data: responsePayload, timestamp: Date.now() });
    return NextResponse.json(responsePayload);
  } catch (error: any) {
    console.error("Leaderboard API error:", error);
    return NextResponse.json({ error: error.message || "Failed to load leaderboard" }, { status: 500 });
  }
}
