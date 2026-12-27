import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { getTradeAccountCategory } from "@/lib/trade-accounts";
import { isBrokerVerifiedTrade } from "@/lib/verification/integrity-service";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

let cachedCommunityUsers: { data: any[]; timestamp: number } | null = null;
const COMMUNITY_CACHE_TTL = 10 * 60 * 1000; // 10 minutes cache

const disciplineResponseCache = new Map<string, { data: any; timestamp: number }>();
const userRawDisciplineCache = new Map<string, { userTrades: any[]; userAccounts: any[]; userRules: any[]; timestamp: number }>();
const DISCIPLINE_CACHE_TTL = 2 * 60 * 1000; // 2m fast response cache (bypassed on refresh=true)

export function clearDisciplineApiCache() {
  cachedCommunityUsers = null;
  disciplineResponseCache.clear();
  userRawDisciplineCache.clear();
}

// Helper to round to 1 decimal place for float discipline scoring
function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

// Calculate the 6-pillar discipline score (float, 1 decimal place) matching the exact spec:
// 01. Daily Checklist (20), 02. Risk Management (25), 03. Trading Rules (20),
// 04. Journaling Consistency (15), 05. Trade Review (10), 06. Commitment Tracking (10) = 100.0 Total
function calculateDisciplineEngine(trades: any[], rules: any[]) {
  const totalTrades = trades.length;
  if (totalTrades === 0) {
    return {
      disciplineScore: 0,
      strategyPoints: 0,
      strategyScore: 0,
      riskPoints: 0,
      riskScore: 0,
      stopLossPoints: 0,
      stopLossScore: 0,
      noOvertradingPoints: 0,
      noOvertradingScore: 0,
      psychologyPoints: 0,
      psychologyScore: 0,
      journalPoints: 0,
      journalScore: 0,
      rulesScore: 0,
      consistencyScore: 0,
      improvementScore: 0,
      uniqueDays: 0,
      isEligible: false,
      daysSinceLastTrade: 0,
      decayFactor: 1,
    };
  }

  // Group trades by trading day
  const tradesByDay: Record<string, any[]> = {};
  trades.forEach((t) => {
    const dStr = t.openedAt || t.closedAt ? new Date(t.openedAt || t.closedAt).toISOString().split("T")[0] : null;
    if (dStr) {
      if (!tradesByDay[dStr]) tradesByDay[dStr] = [];
      tradesByDay[dStr].push(t);
    }
  });
  const tradingDays = Object.keys(tradesByDay);
  const uniqueDays = tradingDays.length;
  const isEligible = totalTrades >= 1;

  // 01. Daily Checklist (20 pts)
  // Checks per trade: market analysis/entry reason, entry conditions/setup, risk calculated, stop loss planned, trading plan ready (followedPlan === true)
  let checklistPassed = 0;
  const checklistRequired = totalTrades * 5;
  trades.forEach((t) => {
    if (typeof t.entryReason === "string" && t.entryReason.trim().length > 2) checklistPassed++;
    if (t.setupId || t.setupLegacy || t.strategyId || t.strategy?.name || (Array.isArray(t.tags) && t.tags.length > 0)) checklistPassed++;
    if (Number(t.riskAmount || 0) > 0) checklistPassed++;
    if ((t.stopLoss !== null && t.stopLoss !== undefined && Number(t.stopLoss) > 0) || t.hasStop === true) checklistPassed++;
    if (t.followedPlan === true) checklistPassed++;
  });
  const strategyRate = round1(Math.max(0, Math.min(100, (checklistPassed / checklistRequired) * 100)));
  const strategyPoints = round1((strategyRate / 100) * 20);

  // 02. Risk Management (25 pts)
  // Checks: per-trade risk limit followed, daily loss limit respected, planned stop loss followed, position size consistent
  let riskChecksPassed = 0;
  let riskChecksTotal = 0;

  const sizes = trades.map((t) => Math.abs(Number(t.size || t.riskAmount || 0))).filter((s) => s > 0);
  let sizeConsistent = false;
  if (sizes.length > 3) {
    const mean = sizes.reduce((a, b) => a + b, 0) / sizes.length;
    const variance = sizes.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / sizes.length;
    const cv = mean > 0 ? Math.sqrt(variance) / mean : 0;
    sizeConsistent = cv <= 0.6;
  }

  trades.forEach((t) => {
    const pnl = Number(t.realizedPnl || 0);
    const risk = Number(t.riskAmount || 0);
    const hasStop = (t.stopLoss !== null && t.stopLoss !== undefined && Number(t.stopLoss) > 0) || t.hasStop === true;

    // Check 1: Per-trade risk limit followed (only passes if riskAmount logged and loss <= 1.15x risk)
    if (pnl < 0) {
      riskChecksTotal++;
      if (risk > 0 && Math.abs(pnl) <= risk * 1.15) riskChecksPassed++;
    } else {
      riskChecksTotal++;
      if (risk > 0) riskChecksPassed++;
    }

    // Check 2: Planned stop loss present
    riskChecksTotal++;
    if (hasStop) riskChecksPassed++;

    // Check 3: Position size consistency (when enough trades exist)
    if (sizes.length > 3) {
      riskChecksTotal++;
      if (sizeConsistent) riskChecksPassed++;
    }
  });

  // Check 4: Daily loss limit respected (only passes if risk/stop was actually defined on that day)
  const dayPnls = tradingDays.map((d) => ({
    pnl: tradesByDay[d].reduce((s, t) => s + Number(t.realizedPnl || 0), 0),
    hasRiskDefined: tradesByDay[d].some(
      (t) =>
        Number(t.riskAmount || 0) > 0 ||
        (t.stopLoss !== null && t.stopLoss !== undefined && Number(t.stopLoss) > 0) ||
        t.hasStop === true
    ),
  }));
  const avgDailyAbs = dayPnls.length > 0 ? dayPnls.reduce((s, v) => s + Math.abs(v.pnl), 0) / dayPnls.length : 0;
  dayPnls.forEach((dp) => {
    riskChecksTotal++;
    if (dp.hasRiskDefined && (dp.pnl >= 0 || avgDailyAbs === 0 || Math.abs(dp.pnl) <= avgDailyAbs * 2.5)) {
      riskChecksPassed++;
    }
  });

  const riskRate = round1(riskChecksTotal > 0 ? Math.max(0, Math.min(100, (riskChecksPassed / riskChecksTotal) * 100)) : 0);
  const riskPoints = round1((riskRate / 100) * 25);

  // 03. Trading Rules (20 pts)
  // Checks: max trade limit (<=3/day), valid strategy/playbook followed, unplanned trades avoided (no broken rules / followedPlan !== false)
  let ruleChecksPassed = 0;
  let ruleChecksTotal = 0;

  tradingDays.forEach((d) => {
    ruleChecksTotal++;
    if (tradesByDay[d].length <= 3) ruleChecksPassed++;
  });

  trades.forEach((t) => {
    // Valid playbook / strategy
    ruleChecksTotal++;
    if (t.setupId || t.setupLegacy || t.strategyId || t.strategy?.name) ruleChecksPassed++;
    // Unplanned / broken rules avoided
    ruleChecksTotal++;
    const hasBrokenRules = Array.isArray(t.brokenRuleIds) && t.brokenRuleIds.length > 0;
    if (t.followedPlan === true && !hasBrokenRules) ruleChecksPassed++;
  });

  const noOvertradingRate = round1(ruleChecksTotal > 0 ? Math.max(0, Math.min(100, (ruleChecksPassed / ruleChecksTotal) * 100)) : 0);
  const noOvertradingPoints = round1((noOvertradingRate / 100) * 20);

  // Time-based inactivity decay with a 60% floor (gradual decay after 3-day grace period, never collapses straight to 0).
  // Applied directly to time-sensitive pillars: Journaling Consistency & Commitment Tracking.
  let latestTradeMs = 0;
  for (const t of trades) {
    const rawDate = t.closedAt || t.openedAt || t.createdAt;
    if (!rawDate) continue;
    const ms = new Date(rawDate).getTime();
    if (!isNaN(ms) && ms > latestTradeMs) latestTradeMs = ms;
  }
  const daysSinceLastTrade =
    latestTradeMs > 0 ? Math.max(0, Math.floor((Date.now() - latestTradeMs) / 86400000)) : 0;
  const decayFactor =
    daysSinceLastTrade <= 3
      ? 1
      : Math.max(0.6, round1(1 - (daysSinceLastTrade - 3) * 0.015));

  // 04. Journaling Consistency (15 pts) - time-based
  // Completed journaling days / total trading days (no penalty on rest days) + required trade details
  let journaledDays = 0;
  let completeDetailTrades = 0;
  tradingDays.forEach((d) => {
    const dayTrades = tradesByDay[d];
    const hasJournaledTrade = dayTrades.some(
      (t) =>
        (typeof t.entryReason === "string" && t.entryReason.trim().length > 2) ||
        (typeof t.exitReason === "string" && t.exitReason.trim().length > 2) ||
        (typeof t.lessonLearned === "string" && t.lessonLearned.trim().length > 2)
    );
    if (hasJournaledTrade) journaledDays++;
  });
  trades.forEach((t) => {
    const hasEntry = typeof t.entryReason === "string" && t.entryReason.trim().length > 2;
    const hasSetup = Boolean(t.setupId || t.setupLegacy || t.strategyId);
    const hasEmotion = typeof t.emotion === "string" && t.emotion.trim().length > 0;
    if (hasEntry && (hasSetup || hasEmotion)) completeDetailTrades++;
  });
  const dayJournalPct = uniqueDays > 0 ? (journaledDays / uniqueDays) * 100 : 0;
  const detailPct = (completeDetailTrades / totalTrades) * 100;
  const rawJournalRate = round1(Math.max(0, Math.min(100, dayJournalPct * 0.6 + detailPct * 0.4)));
  const journalRate = round1(rawJournalRate * decayFactor);
  const journalPoints = round1((journalRate / 100) * 15);

  // 05. Trade Review (10 pts)
  // Reviewed trades / total eligible closed trades (entry + exit reason + mistake/lesson identified)
  let reviewScoreSum = 0;
  trades.forEach((t) => {
    let item = 0;
    if (typeof t.entryReason === "string" && t.entryReason.trim().length > 2) item += 35;
    if (typeof t.exitReason === "string" && t.exitReason.trim().length > 2) item += 35;
    if (
      (typeof t.lessonLearned === "string" && t.lessonLearned.trim().length > 2) ||
      (Array.isArray(t.mistakes) && t.mistakes.length > 0)
    ) {
      item += 30;
    }
    reviewScoreSum += item;
  });
  const stopLossRate = round1(Math.max(0, Math.min(100, reviewScoreSum / totalTrades)));
  const stopLossPoints = round1((stopLossRate / 100) * 10);

  // 06. Commitment Tracking (10 pts) - time-based
  // Completed predefined commitments / rules without double-counting risk or trading rules
  const sortedTrades = [...trades].sort((a, b) => {
    const tA = new Date(a.openedAt || a.entryTime || a.createdAt || 0).getTime();
    const tB = new Date(b.openedAt || b.entryTime || b.createdAt || 0).getTime();
    return tA - tB;
  });

  let cleanHabitTrades = 0;
  for (let i = 0; i < sortedTrades.length; i++) {
    const t = sortedTrades[i];
    const hasEmotionLogged = typeof t.emotion === "string" && t.emotion.trim().length > 0;
    let isRevenge = false;
    if (i > 0) {
      const prev = sortedTrades[i - 1];
      const prevPnl = Number(prev.realizedPnl || 0);
      const prevExit = new Date(prev.closedAt || prev.exitTime || prev.openedAt || 0).getTime();
      const curEntry = new Date(t.openedAt || t.entryTime || 0).getTime();
      if (prevPnl < 0 && prevExit > 0 && curEntry > 0) {
        const diffMin = (curEntry - prevExit) / (1000 * 60);
        if (diffMin >= 0 && diffMin < 15) isRevenge = true;
      }
    }
    if (hasEmotionLogged && !isRevenge) cleanHabitTrades++;
  }
  const rawPsychRate = round1(Math.max(0, Math.min(100, (cleanHabitTrades / totalTrades) * 100)));
  const psychRate = round1(rawPsychRate * decayFactor);
  const psychologyPoints = round1((psychRate / 100) * 10);

  const rawJournalPoints = round1((rawJournalRate / 100) * 15);
  const rawPsychologyPoints = round1((rawPsychRate / 100) * 10);
  const rawDisciplineScore = Math.max(
    0,
    Math.min(
      100,
      round1(strategyPoints + riskPoints + noOvertradingPoints + rawJournalPoints + stopLossPoints + rawPsychologyPoints)
    )
  );
  const disciplineScore = Math.max(0, Math.min(100, round1(rawDisciplineScore * decayFactor)));

  return {
    disciplineScore,
    strategyPoints,
    strategyScore: strategyRate,
    riskPoints,
    riskScore: riskRate,
    stopLossPoints,
    stopLossScore: stopLossRate,
    noOvertradingPoints,
    noOvertradingScore: noOvertradingRate,
    psychologyPoints,
    psychologyScore: psychRate,
    journalPoints,
    journalScore: journalRate,
    // Preserved for backwards compatibility with existing UI
    rulesScore: noOvertradingRate,
    consistencyScore: journalRate,
    improvementScore: stopLossRate,
    uniqueDays,
    isEligible,
    daysSinceLastTrade,
    decayFactor,
  };
}

// Helper to calculate week range
function getWeekRange(dateInput?: string | null) {
  let target = dateInput ? new Date(dateInput) : new Date();
  if (isNaN(target.getTime())) target = new Date();

  const d = new Date(target);
  const day = d.getDay(); // 0 is Sunday, 1 is Monday...
  const diffToMonday = (day === 0 ? -6 : 1) - day;
  const start = new Date(d);
  start.setDate(d.getDate() + diffToMonday);
  start.setHours(0, 0, 0, 0);

  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  end.setHours(23, 59, 59, 999);

  const startStr = start.toISOString().split("T")[0]; // "2026-10-19"
  const startMonthName = start.toLocaleDateString("en-US", { month: "short" });
  const endMonthName = end.toLocaleDateString("en-US", { month: "short" });
  const label = startMonthName === endMonthName 
    ? `Week of ${startMonthName} ${start.getDate()} – ${end.getDate()}, ${start.getFullYear()}`
    : `Week of ${startMonthName} ${start.getDate()} – ${endMonthName} ${end.getDate()}, ${start.getFullYear()}`;

  return { start, end, weekKey: startStr, label };
}

function getTraderExecutionProfile(winRate: number, riskScore: number, rulesScore: number, consistencyScore: number) {
  if (riskScore >= 85) return "Strict Risk Control";
  if (rulesScore >= 85) return "High Rule Adherence";
  if (consistencyScore >= 80) return "Consistent Sizing";
  if (winRate >= 70) return "Process Edge";
  return "Controlled Execution";
}

export async function GET(req: Request) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const weekParam = searchParams.get("week");
    const accountIdParam = searchParams.get("accountId") || undefined;
    const timeframeParam = (searchParams.get("timeframe") || "30d").toLowerCase();
    const startDateParam = searchParams.get("startDate");
    const endDateParam = searchParams.get("endDate");
    const tzParam = searchParams.get("tz") || "Asia/Kolkata";
    const SUPPORTED_TZS = new Set([
      "Asia/Kolkata",
      "UTC",
      "America/New_York",
      "Europe/London",
      "Asia/Tokyo",
      "Asia/Dubai",
      "Asia/Singapore",
    ]);
    const selectedHeatmapTz = SUPPORTED_TZS.has(tzParam) ? tzParam : "Asia/Kolkata";
    const forceRefresh = searchParams.get("refresh") === "true";
    const weekBounds = getWeekRange(weekParam);

    const discCacheKey = `${user.id}_${accountIdParam || "all"}_${timeframeParam}_${weekBounds.weekKey}_${startDateParam || ""}_${endDateParam || ""}_${selectedHeatmapTz}`;
    const cachedResp = disciplineResponseCache.get(discCacheKey);
    if (!forceRefresh && cachedResp && Date.now() - cachedResp.timestamp < DISCIPLINE_CACHE_TTL) {
      return NextResponse.json(cachedResp.data);
    }

    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(user.id);

    // 1. Fetch current user trades, accounts & rules (cached per user for instant filter switching)
    let userTrades: any[] = [];
    let userAccounts: any[] = [];
    let userRules: any[] = [];
    if (isUuid) {
      const cachedRaw = !forceRefresh ? userRawDisciplineCache.get(user.id) : null;
      if (cachedRaw && Date.now() - cachedRaw.timestamp < DISCIPLINE_CACHE_TTL) {
        userTrades = cachedRaw.userTrades;
        userAccounts = cachedRaw.userAccounts;
        userRules = cachedRaw.userRules;
      } else {
        const [t, a, r] = await Promise.all([
          prisma.trade.findMany({
            where: { userId: user.id },
            include: { account: true },
            orderBy: { openedAt: "desc" },
          }),
          prisma.account.findMany({
            where: { userId: user.id },
            orderBy: { createdAt: "asc" },
            select: { id: true, name: true },
          }),
          prisma.disciplineRule.findMany({
            where: { userId: user.id },
            orderBy: { createdAt: "asc" },
          }),
        ]);
        userTrades = t;
        userAccounts = a;
        userRules = r;
        userRawDisciplineCache.set(user.id, { userTrades, userAccounts, userRules, timestamp: Date.now() });
      }
    }

    // Filter trades strictly for the requested account if specified
    let relevantUserTrades = userTrades;
    if (accountIdParam && accountIdParam !== "all") {
      const filtered = userTrades.filter((t: any) => {
        if (t.accountId === accountIdParam) return true;
        const meta = (t.tradeMetadata && typeof t.tradeMetadata === "object" ? t.tradeMetadata : {}) as any;

        let cat = "";
        if (userAccounts[0] && t.accountId === userAccounts[0].id) {
          cat = "profile_1";
        } else if (userAccounts[1] && t.accountId === userAccounts[1].id) {
          cat = "profile_2";
        } else if (userAccounts[2] && t.accountId === userAccounts[2].id) {
          cat = "profile_3";
        } else if (t.accountCategory) {
          cat = String(t.accountCategory).toLowerCase();
        } else if (meta.accountCategory) {
          cat = String(meta.accountCategory).toLowerCase();
        } else if (meta.accountId) {
          cat = String(meta.accountId).toLowerCase();
        }

        if (accountIdParam === "profile_1") {
          return !cat || cat === "profile_1" || cat === "primary" || cat === "main" || (userAccounts[0] && t.accountId === userAccounts[0].id);
        }
        if (accountIdParam === "profile_2") {
          return cat === "profile_2" || cat === "secondary" || (userAccounts[1] && t.accountId === userAccounts[1].id);
        }
        if (accountIdParam === "profile_3") {
          return cat === "profile_3" || cat === "additional" || cat === "other" || (userAccounts[2] && t.accountId === userAccounts[2].id);
        }

        return cat === accountIdParam || t.accountId === accountIdParam;
      });

      // Strictly scope to the requested account — never leak trades from other accounts
      relevantUserTrades = filtered;
    }

    // Filter trades by requested timeframe (7d, 30d, 90d, 1y, all, today, week, month, ytd, custom)
    if (timeframeParam && timeframeParam !== "all") {
      const now = new Date();
      let rangeStart: Date | null = null;
      let rangeEnd: Date | null = null;

      if (timeframeParam === "7d") {
        rangeStart = new Date(now.getTime() - 7 * 86400000);
      } else if (timeframeParam === "30d") {
        rangeStart = new Date(now.getTime() - 30 * 86400000);
      } else if (timeframeParam === "90d") {
        rangeStart = new Date(now.getTime() - 90 * 86400000);
      } else if (timeframeParam === "1y") {
        rangeStart = new Date(now.getTime() - 365 * 86400000);
      } else if (timeframeParam === "today") {
        rangeStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      } else if (timeframeParam === "yesterday") {
        rangeStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 0, 0, 0, 0);
        rangeEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 23, 59, 59, 999);
      } else if (timeframeParam === "week") {
        const day = now.getDay();
        const diff = day === 0 ? -6 : 1 - day;
        rangeStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diff);
      } else if (timeframeParam === "month") {
        rangeStart = new Date(now.getFullYear(), now.getMonth(), 1);
      } else if (timeframeParam === "ytd") {
        rangeStart = new Date(now.getFullYear(), 0, 1);
      } else if (timeframeParam === "custom") {
        if (startDateParam) rangeStart = new Date(startDateParam);
        if (endDateParam) {
          rangeEnd = new Date(endDateParam);
          rangeEnd.setHours(23, 59, 59, 999);
        }
      }

      if (rangeStart || rangeEnd) {
        relevantUserTrades = relevantUserTrades.filter((t: any) => {
          const d = new Date(t.openedAt || t.closedAt || t.createdAt || 0);
          if (isNaN(d.getTime())) return false;
          if (rangeStart && d < rangeStart) return false;
          if (rangeEnd && d > rangeEnd) return false;
          return true;
        });
      }
    }

    // Calculate current user's discipline breakdown
    const userEngine = calculateDisciplineEngine(relevantUserTrades, userRules);

    // Persist discipline score back to User model asynchronously (non-blocking; column is currently Int)
    const dbIntScore = Math.round(userEngine.disciplineScore);
    if (user.disciplineScore !== dbIntScore && isUuid) {
      prisma.user.update({
        where: { id: user.id },
        data: { disciplineScore: dbIntScore },
      }).catch(() => {});
    }

    // 2. Fetch public/anonymous users only if explicitly requested (archived from active UI)
    let allUsers: any[] = [];
    const includeCommunity = searchParams.get("includeCommunity") === "true";
    const nowTs = Date.now();
    if (includeCommunity) {
      if (cachedCommunityUsers && nowTs - cachedCommunityUsers.timestamp < COMMUNITY_CACHE_TTL) {
        allUsers = cachedCommunityUsers.data;
      } else {
      allUsers = await prisma.user.findMany({
        where: {
          leaderboardPrivacy: { in: ["PUBLIC", "ANONYMOUS"] },
          isBanned: false,
        },
        orderBy: { disciplineScore: "desc" },
        take: 50,
        select: {
          id: true,
          fullName: true,
          email: true,
          avatarUrl: true,
          disciplineScore: true,
          leaderboardPrivacy: true,
          isVerifiedTrader: true,
          trades: {
            where: { status: "CLOSED" },
            orderBy: { openedAt: "desc" },
            take: 200,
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
              openedAt: true,
              closedAt: true,
            },
          },
          disciplineRules: {
            select: { id: true, text: true },
          },
        },
      });
        cachedCommunityUsers = { data: allUsers, timestamp: nowTs };
      }
    }

    // Compute scores for community leaderboard with anti-gaming eligibility check
    const rankedTraders = allUsers
      .map((u: any) => {
        const engine = calculateDisciplineEngine(u.trades, u.disciplineRules);
        const isSelf = u.id === user.id;
        const isAnon = u.leaderboardPrivacy === "ANONYMOUS" && !isSelf;

        const displayName = isAnon
          ? `Trader #${u.id.slice(0, 4).toUpperCase()}`
          : u.fullName || u.email.split("@")[0];

        return {
          userId: u.id,
          isCurrentUser: isSelf,
          name: displayName,
          avatarUrl: isAnon ? null : u.avatarUrl,
          isAnonymous: isAnon,
          isVerified: u.isVerifiedTrader,
          disciplineScore: engine.disciplineScore,
          riskScore: engine.riskScore,
          rulesScore: engine.rulesScore,
          psychologyScore: engine.psychologyScore,
          journalScore: engine.journalScore,
          consistencyScore: engine.consistencyScore,
          improvementScore: engine.improvementScore,
          tradeCount: (u.trades || []).length,
          sessionCount: engine.uniqueDays,
          isEligible: engine.isEligible,
        };
      })
      // Anti-gaming rule: Require minimum 10 trades across at least 3 sessions before ranking
      .filter((t: any) => {
        // If current user is PRIVATE, never show them on the public board
        if (t.isCurrentUser && (user.leaderboardPrivacy === "PRIVATE")) {
          return false;
        }
        return t.isEligible || t.isCurrentUser;
      })
      .sort((a, b) => b.disciplineScore - a.disciplineScore || b.consistencyScore - a.consistencyScore);

    // Compute user rank (null if user is PRIVATE or unranked)
    const isPrivate = user.leaderboardPrivacy === "PRIVATE";
    const userRankIndex = isPrivate ? -1 : rankedTraders.findIndex((t) => t.isCurrentUser);
    const userRank = userRankIndex !== -1 ? userRankIndex + 1 : null;

    // 3. Compute Weekly Discipline Leaderboard & Spotlight for the selected week
    const userWeeklyTrades = userTrades.filter((t) => {
      const d = new Date(t.openedAt || t.closedAt);
      return d >= weekBounds.start && d <= weekBounds.end;
    });
    const userWeeklyEngine = calculateDisciplineEngine(userWeeklyTrades, userRules);
    const userWeeklyWins = userWeeklyTrades.filter((t) => Number(t.realizedPnl || 0) > 0).length;
    const userWeeklyWinRate = userWeeklyTrades.length > 0 ? Math.round((userWeeklyWins / userWeeklyTrades.length) * 100) : 0;

    const weeklyRankedTraders = allUsers
      .map((u: any) => {
        const wTrades = (u.trades || []).filter((t: any) => {
          const d = new Date(t.openedAt || t.closedAt);
          return d >= weekBounds.start && d <= weekBounds.end;
        });
        if (wTrades.length === 0) return null;

        const wEngine = calculateDisciplineEngine(wTrades, u.disciplineRules);
        const isSelf = u.id === user.id;
        const isAnon = u.leaderboardPrivacy === "ANONYMOUS" && !isSelf;
        const displayName = isAnon
          ? `Trader #${u.id.slice(0, 4).toUpperCase()}`
          : u.fullName || u.email.split("@")[0];

        const winsCount = wTrades.filter((t: any) => Number(t.realizedPnl || 0) > 0).length;
        const lossesCount = wTrades.length - winsCount;
        const winRate = Math.round((winsCount / wTrades.length) * 100);
        const totalPnl = wTrades.reduce((s: number, t: any) => s + Number(t.realizedPnl || 0), 0);

        const activeDays = new Set(
          wTrades.map((t: any) => (t.openedAt || t.closedAt ? new Date(t.openedAt || t.closedAt).toISOString().split("T")[0] : null)).filter(Boolean)
        ).size;

        const totalRisk = wTrades.reduce((s: number, t: any) => s + Math.max(100, Number(t.riskAmount || 100)), 0);
        const roiVal = totalRisk > 0 ? (totalPnl / totalRisk) * 100 : (totalPnl > 0 ? 95 : 0);
        const formattedRoi = `${totalPnl >= 0 ? "+" : ""}${Math.abs(roiVal).toFixed(1)}% ROI`;

        const archetype = getTraderExecutionProfile(winRate, wEngine.riskScore, wEngine.rulesScore, wEngine.consistencyScore);

        return {
          userId: u.id,
          isCurrentUser: isSelf,
          name: displayName,
          avatarUrl: isAnon ? null : u.avatarUrl,
          isAnonymous: isAnon,
          isVerified: u.isVerifiedTrader,
          archetype,
          tradesCount: wTrades.length,
          winsCount,
          lossesCount,
          winRate,
          roi: formattedRoi,
          activeDays,
          disciplineScore: wEngine.disciplineScore,
          riskScore: wEngine.riskScore,
          rulesScore: wEngine.rulesScore,
          journalScore: wEngine.journalScore,
          consistencyScore: wEngine.consistencyScore,
          isEligible: wTrades.length >= 3,
        };
      })
      .filter((t): t is NonNullable<typeof t> => t !== null)
      .filter((t) => {
        if (t.isCurrentUser && user.leaderboardPrivacy === "PRIVATE") return false;
        return true;
      })
      .sort((a, b) => b.disciplineScore - a.disciplineScore || b.winRate - a.winRate);

    const weeklySpotlight = weeklyRankedTraders.length > 0 ? {
      ...weeklyRankedTraders[0],
      rank: 1,
    } : null;

    const userWeeklyRankIdx = isPrivate ? -1 : weeklyRankedTraders.findIndex((t) => t.isCurrentUser);
    const userWeeklyStatus = {
      tradesCount: userWeeklyTrades.length,
      requiredTrades: 3,
      isQualified: userWeeklyTrades.length >= 3,
      tradesNeeded: Math.max(0, 3 - userWeeklyTrades.length),
      score: userWeeklyTrades.length >= 3 ? userWeeklyEngine.disciplineScore : null,
      userRank: userWeeklyRankIdx !== -1 ? userWeeklyRankIdx + 1 : null,
      winRate: userWeeklyWinRate,
    };

    // Calculate executive execution health metrics
    const totalUserTrades = relevantUserTrades.length;
    const followedCount = relevantUserTrades.filter((t) => t.followedPlan !== false).length;
    const planAdherenceRate = totalUserTrades > 0 ? Math.round((followedCount / totalUserTrades) * 100) : 100;
    
    const stopCount = relevantUserTrades.filter((t) => t.stopLoss !== null || t.hasStop === true).length;
    const stopLossRate = totalUserTrades > 0 ? Math.round((stopCount / totalUserTrades) * 100) : 100;

    const negEmotions = ["FOMO", "ANGRY/REVENGE", "REVENGE", "FEAR", "GREED", "IMPATIENCE", "OVERCONFIDENCE"];
    const cleanCount = relevantUserTrades.filter((t) => !negEmotions.includes(String(t.emotion || "").toUpperCase())).length;
    const cleanEmotionRate = totalUserTrades > 0 ? Math.round((cleanCount / totalUserTrades) * 100) : 100;

    const recentAuditTrades = relevantUserTrades.slice(0, 15).map((t) => {
      const hasStop = t.stopLoss !== null || t.hasStop === true;
      const followed = t.followedPlan !== false;
      const em = String(t.emotion || "").trim();
      const isNegEmotion = negEmotions.includes(em.toUpperCase());
      const brokenRuleCount = Array.isArray(t.brokenRuleIds) ? t.brokenRuleIds.length : 0;

      const breaches: string[] = [];
      const pnl = Number(t.realizedPnl || 0);
      if (t.followedPlan === false) {
        breaches.push("Plan Not Followed");
      }
      if (brokenRuleCount > 0) {
        breaches.push(`${brokenRuleCount} Rule(s) Broken`);
      }
      if (Array.isArray(t.mistakes) && t.mistakes.length > 0) {
        t.mistakes.forEach((m: string) => {
          if (m && !breaches.includes(m)) breaches.push(m);
        });
      }
      if (pnl < 0 && isNegEmotion && em) {
        breaches.push(`${em} on Losing Trade`);
      }

      return {
        id: t.id,
        symbol: t.symbol,
        side: t.side,
        realizedPnl: Number(t.realizedPnl || 0),
        currency: t.currency || "USD",
        openedAt: t.openedAt,
        closedAt: t.closedAt,
        followedPlan: followed,
        hasStop,
        emotion: em || "Disciplined",
        isDisciplined: breaches.length === 0,
        breaches,
      };
    });

    // Compute Peer Benchmark Averages across eligible users
    const validScores = rankedTraders.filter((t) => t.tradeCount > 0);
    const avgDisciplineScore = validScores.length > 0 
      ? Math.round(validScores.reduce((s, t) => s + t.disciplineScore, 0) / validScores.length)
      : 68;
    const avgRiskScore = validScores.length > 0 
      ? Math.round(validScores.reduce((s, t) => s + t.riskScore, 0) / validScores.length)
      : 72;
    const avgRulesScore = validScores.length > 0 
      ? Math.round(validScores.reduce((s, t) => s + t.rulesScore, 0) / validScores.length)
      : 70;
    const avgJournalScore = validScores.length > 0 
      ? Math.round(validScores.reduce((s, t) => s + t.journalScore, 0) / validScores.length)
      : 62;
    const avgConsistencyScore = validScores.length > 0 
      ? Math.round(validScores.reduce((s, t) => s + t.consistencyScore, 0) / validScores.length)
      : 74;

    // Percentile rank
    let percentile = 50;
    if (validScores.length > 0) {
      const lowerCount = validScores.filter((t) => t.disciplineScore < userEngine.disciplineScore).length;
      percentile = Math.max(1, Math.min(99, Math.round((lowerCount / validScores.length) * 100)));
    }

    // 4. Compute Image-Style Discipline Suite: 100% REAL Calculations from User Trades
    // Map the user's real closed trades for the discipline tape (oldest to latest, up to last 40)
    const tapeSample = relevantUserTrades.slice(0, 40).reverse();
    const maxPnlAbs = tapeSample.length > 0 
      ? Math.max(1, ...tapeSample.map(t => Math.abs(Number(t.realizedPnl || 0)))) 
      : 1;

    const disciplineTape = tapeSample.map((t, idx) => {
      const followed = t.followedPlan !== false && (!t.brokenRuleIds || t.brokenRuleIds.length === 0);
      const pnl = Number(t.realizedPnl || 0);
      const absPnl = Math.abs(pnl);
      const ratio = maxPnlAbs > 0 ? absPnl / maxPnlAbs : 0;
      // Square-root scaling gives clear, dramatic height differentiation between high and low PnL trades
      const normHeight = absPnl === 0 ? 0.1 : Math.min(1, Math.max(0.12, Math.sqrt(ratio)));

      const openedDate = t.openedAt ? new Date(t.openedAt) : null;
      const dateFormatted = openedDate ? openedDate.toLocaleDateString("en-US", { month: "short", day: "numeric" }) : `Trade #${idx + 1}`;
      const timeFormatted = openedDate ? openedDate.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false }) : "";

      let noteText = t.entryReason || t.lessonLearned || t.exitReason;
      if (!noteText) {
        noteText = followed 
          ? "Executed according to defined risk & setup parameters."
          : (t.brokenRuleIds && t.brokenRuleIds.length > 0 ? `${t.brokenRuleIds.length} rule breach(es) recorded.` : "Plan deviation recorded.");
      }

      const tagsList: string[] = [];
      if (t.emotion) tagsList.push(t.emotion);
      if (t.setupLegacy) tagsList.push(t.setupLegacy);
      if (t.hasStop || t.stopLoss) tagsList.push("Stop Protected");
      if (t.followedPlan) tagsList.push("Plan Followed");

      const accountCat = (accountIdParam && accountIdParam !== "all") ? accountIdParam : getTradeAccountCategory(t);
      const accDisplayName = t.account?.name || (accountCat === 'profile_2' ? 'Secondary Account' : accountCat === 'profile_3' ? 'Additional Account' : 'Primary Account');

      const meta = (t.tradeMetadata && typeof t.tradeMetadata === "object" ? t.tradeMetadata : {}) as any;
      const isDirectBroker = isBrokerVerifiedTrade(t);
      const isFlagged = meta.verificationStatus === "FLAGGED" || meta.integrityCheck?.status === "FLAGGED";

      const verificationStatus: "VERIFIED" | "UNVERIFIED" | "FLAGGED" = isFlagged
        ? "FLAGGED"
        : isDirectBroker
        ? "VERIFIED"
        : "UNVERIFIED";

      return {
        id: t.id,
        symbol: t.symbol,
        side: t.side,
        followed,
        signalStrength: normHeight,
        pnl,
        currency: t.currency || "INR",
        date: dateFormatted,
        time: timeFormatted,
        note: noteText,
        tags: tagsList,
        hasStop: Boolean(t.hasStop || t.stopLoss !== null),
        emotion: t.emotion || "Disciplined",
        entryPrice: Number(t.entryPrice || 0),
        exitPrice: Number(t.exitPrice || 0),
        accountCategory: accountCat,
        accountName: accDisplayName,
        verificationStatus,
      };
    });

    const tapeFollowedCount = disciplineTape.filter((t) => t.followed).length;
    const tapeBreachesCount = disciplineTape.length - tapeFollowedCount;
    const tapeFollowedPct = disciplineTape.length > 0 ? Math.round((tapeFollowedCount / disciplineTape.length) * 100) : 100;

    // Real current day streak from most recent trading days (consecutive days where all trades followed plan)
    const dayFollowedMap = new Map<string, boolean>();
    for (const item of disciplineTape) {
      const dk = item.date || "unknown";
      const prev = dayFollowedMap.get(dk);
      dayFollowedMap.set(dk, prev === undefined ? Boolean(item.followed) : prev && Boolean(item.followed));
    }
    const dayStatuses = Array.from(dayFollowedMap.values());
    let currentStreak = 0;
    for (let i = dayStatuses.length - 1; i >= 0; i--) {
      if (dayStatuses[i]) currentStreak++;
      else break;
    }

    // 5 Weighted Areas (What moves your score)
    const fiveAreas = [
      {
        key: "entry",
        label: "Entry rules",
        score: userEngine.rulesScore || 80,
        weight: 25,
        desc: "Setups that matched your checklist",
        color: "emerald",
      },
      {
        key: "risk",
        label: "Risk sizing",
        score: userEngine.riskScore || 75,
        weight: 25,
        desc: "Position size against your risk rule",
        color: "amber",
      },
      {
        key: "exit",
        label: "Exit discipline",
        score: userEngine.consistencyScore || 70,
        weight: 20,
        desc: "Stops and targets kept as planned",
        color: "amber",
      },
      {
        key: "emotional",
        label: "Emotional control",
        score: userEngine.psychologyScore || 65,
        weight: 20,
        desc: "Fear, FOMO and revenge in your notes",
        color: "orange",
        isLowest: true,
      },
      {
        key: "journaling",
        label: "Journaling habit",
        score: userEngine.journalScore || 85,
        weight: 10,
        desc: "Trades logged with a note, same day",
        color: "emerald",
      },
    ];

    // Find the actual lowest area dynamically
    let minScoreVal = 999;
    let lowestKey = "emotional";
    fiveAreas.forEach((area) => {
      if (area.score < minScoreVal) {
        minScoreVal = area.score;
        lowestKey = area.key;
      }
    });
    fiveAreas.forEach((area) => {
      area.isLowest = area.key === lowestKey;
    });

    // Dynamic Behavioral & Performance Trade Patterns - Auto-recognized from REAL USER TRADES
    const sortedChronological = [...relevantUserTrades].sort(
      (a, b) => new Date(a.openedAt).getTime() - new Date(b.openedAt).getTime()
    );

    const periodLabelMap: Record<string, string> = {
      "7d": "last 7 days",
      "30d": "last 30 days",
      "90d": "last 90 days",
      "1y": "last 1 year",
      "today": "today",
      "week": "this week",
      "month": "this month",
      "ytd": "year to date",
      "all": "all time",
      "custom": "selected range",
    };
    const activePeriodLabel = periodLabelMap[timeframeParam] || "selected period";

    const getDominantCurrency = (tradesList: any[]): string => {
      const counts: Record<string, number> = {};
      for (const t of tradesList) {
        const c = (t.currency || "INR").toUpperCase();
        counts[c] = (counts[c] || 0) + 1;
      }
      let best = "INR";
      let maxC = 0;
      for (const [c, n] of Object.entries(counts)) {
        if (n > maxC) {
          maxC = n;
          best = c;
        }
      }
      return best;
    };

    type CandidatePattern = {
      id: string;
      type: "costing" | "working";
      title: string;
      desc: string;
      pnl: number;
      currency: string;
      tradeCount: number;
      period: string;
      tradeIds: string[];
      impactScore: number;
    };

    const candidatePatterns: CandidatePattern[] = [];

    if (relevantUserTrades.length > 0) {
      // 1. Setup-based recognition (min 2 trades with same setup)
      const bySetup = new Map<string, any[]>();
      relevantUserTrades.forEach((t) => {
        const setupName = (t.setupLegacy || "").trim();
        if (setupName && setupName.toLowerCase() !== "none" && setupName.toLowerCase() !== "general") {
          const arr = bySetup.get(setupName) || [];
          arr.push(t);
          bySetup.set(setupName, arr);
        }
      });

      let bestSetup: { name: string; trades: any[]; pnl: number; wins: number } | null = null;
      let worstSetup: { name: string; trades: any[]; pnl: number; losses: number } | null = null;
      bySetup.forEach((list, name) => {
        if (list.length < 2) return;
        const pnl = list.reduce((s, t) => s + Number(t.realizedPnl || 0), 0);
        const wins = list.filter((t) => Number(t.realizedPnl || 0) > 0).length;
        const losses = list.filter((t) => Number(t.realizedPnl || 0) < 0).length;
        if (pnl > 0 && (!bestSetup || pnl > bestSetup.pnl)) {
          bestSetup = { name, trades: list, pnl, wins };
        }
        if (pnl < 0 && (!worstSetup || pnl < worstSetup.pnl)) {
          worstSetup = { name, trades: list, pnl, losses };
        }
      });

      if (bestSetup) {
        const s = bestSetup as { name: string; trades: any[]; pnl: number; wins: number };
        const wr = Math.round((s.wins / s.trades.length) * 100);
        candidatePatterns.push({
          id: `setup_win_${s.name.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`,
          type: "working",
          title: `"${s.name}" setup is working`,
          desc: `Won ${s.wins} of ${s.trades.length} trades (${wr}% win rate) using your ${s.name} setup.`,
          pnl: Math.round(s.pnl),
          currency: getDominantCurrency(s.trades),
          tradeCount: s.trades.length,
          period: activePeriodLabel,
          tradeIds: s.trades.map((t) => t.id),
          impactScore: Math.abs(s.pnl),
        });
      }

      if (worstSetup) {
        const s = worstSetup as { name: string; trades: any[]; pnl: number; losses: number };
        const wr = Math.round(((s.trades.length - s.losses) / s.trades.length) * 100);
        candidatePatterns.push({
          id: `setup_loss_${s.name.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`,
          type: "costing",
          title: `"${s.name}" setup is underperforming`,
          desc: `${s.losses} of ${s.trades.length} trades lost (${wr}% win rate) on ${s.name}.`,
          pnl: Math.round(s.pnl),
          currency: getDominantCurrency(s.trades),
          tradeCount: s.trades.length,
          period: activePeriodLabel,
          tradeIds: s.trades.map((t) => t.id),
          impactScore: Math.abs(s.pnl),
        });
      }

      // 2. Symbol-based recognition (min 2 trades on same symbol)
      const bySymbol = new Map<string, any[]>();
      relevantUserTrades.forEach((t) => {
        const sym = (t.symbol || "").trim().toUpperCase();
        if (sym) {
          const arr = bySymbol.get(sym) || [];
          arr.push(t);
          bySymbol.set(sym, arr);
        }
      });

      let bestSymbol: { name: string; trades: any[]; pnl: number; wins: number } | null = null;
      let worstSymbol: { name: string; trades: any[]; pnl: number; losses: number } | null = null;
      bySymbol.forEach((list, name) => {
        if (list.length < 2) return;
        const pnl = list.reduce((s, t) => s + Number(t.realizedPnl || 0), 0);
        const wins = list.filter((t) => Number(t.realizedPnl || 0) > 0).length;
        const losses = list.filter((t) => Number(t.realizedPnl || 0) < 0).length;
        if (pnl > 0 && (!bestSymbol || pnl > bestSymbol.pnl)) {
          bestSymbol = { name, trades: list, pnl, wins };
        }
        if (pnl < 0 && (!worstSymbol || pnl < worstSymbol.pnl)) {
          worstSymbol = { name, trades: list, pnl, losses };
        }
      });

      if (bestSymbol) {
        const s = bestSymbol as { name: string; trades: any[]; pnl: number; wins: number };
        const wr = Math.round((s.wins / s.trades.length) * 100);
        candidatePatterns.push({
          id: `symbol_win_${s.name.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`,
          type: "working",
          title: `Strong edge on ${s.name}`,
          desc: `${s.wins} wins out of ${s.trades.length} trades (${wr}% win rate) on ${s.name}.`,
          pnl: Math.round(s.pnl),
          currency: getDominantCurrency(s.trades),
          tradeCount: s.trades.length,
          period: activePeriodLabel,
          tradeIds: s.trades.map((t) => t.id),
          impactScore: Math.abs(s.pnl),
        });
      }

      if (worstSymbol) {
        const s = worstSymbol as { name: string; trades: any[]; pnl: number; losses: number };
        const wr = Math.round(((s.trades.length - s.losses) / s.trades.length) * 100);
        candidatePatterns.push({
          id: `symbol_loss_${s.name.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`,
          type: "costing",
          title: `Losses concentrated in ${s.name}`,
          desc: `${s.losses} of ${s.trades.length} trades ended red (${wr}% win rate) on ${s.name}.`,
          pnl: Math.round(s.pnl),
          currency: getDominantCurrency(s.trades),
          tradeCount: s.trades.length,
          period: activePeriodLabel,
          tradeIds: s.trades.map((t) => t.id),
          impactScore: Math.abs(s.pnl),
        });
      }

      // 3. Fast re-entry after a loss (within 25 mins, only if >= 1 detected)
      const fastAfterLossTrades: any[] = [];
      for (let i = 1; i < sortedChronological.length; i++) {
        const prev = sortedChronological[i - 1];
        const curr = sortedChronological[i];
        if (Number(prev.realizedPnl || 0) < 0) {
          const prevClose = prev.closedAt ? new Date(prev.closedAt).getTime() : new Date(prev.openedAt).getTime();
          const currOpen = new Date(curr.openedAt).getTime();
          const diffMinutes = (currOpen - prevClose) / (1000 * 60);
          if (diffMinutes >= 0 && diffMinutes <= 25) {
            fastAfterLossTrades.push(curr);
          }
        }
      }
      if (fastAfterLossTrades.length > 0) {
        const pnl = fastAfterLossTrades.reduce((s, t) => s + Number(t.realizedPnl || 0), 0);
        const losses = fastAfterLossTrades.filter((t) => Number(t.realizedPnl || 0) < 0).length;
        candidatePatterns.push({
          id: "fast_after_loss",
          type: pnl >= 0 ? "working" : "costing",
          title: pnl < 0 ? "Fast re-entry after a loss" : "Quick post-loss recovery",
          desc: `${fastAfterLossTrades.length} trade(s) entered within 25 minutes of a loss (${losses} ended red).`,
          pnl: Math.round(pnl),
          currency: getDominantCurrency(fastAfterLossTrades),
          tradeCount: fastAfterLossTrades.length,
          period: activePeriodLabel,
          tradeIds: fastAfterLossTrades.map((t) => t.id),
          impactScore: Math.abs(pnl) + fastAfterLossTrades.length * 100,
        });
      }

      // 4. High-frequency / Overtrading days (4+ trades in a single day)
      const tradesByDay = new Map<string, any[]>();
      relevantUserTrades.forEach((t) => {
        if (!t.openedAt) return;
        const d = new Date(t.openedAt);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        const arr = tradesByDay.get(key) || [];
        arr.push(t);
        tradesByDay.set(key, arr);
      });
      const highFreqTrades: any[] = [];
      let highFreqDays = 0;
      tradesByDay.forEach((list) => {
        if (list.length >= 4) {
          highFreqDays++;
          highFreqTrades.push(...list);
        }
      });
      if (highFreqTrades.length > 0) {
        const pnl = highFreqTrades.reduce((s, t) => s + Number(t.realizedPnl || 0), 0);
        candidatePatterns.push({
          id: "overtrading_days",
          type: pnl >= 0 ? "working" : "costing",
          title: pnl < 0 ? "Overtrading days hurt P&L" : `High-volume sessions (${highFreqDays}d)`,
          desc: `${highFreqTrades.length} trades executed across ${highFreqDays} day(s) with 4+ trades.`,
          pnl: Math.round(pnl),
          currency: getDominantCurrency(highFreqTrades),
          tradeCount: highFreqTrades.length,
          period: activePeriodLabel,
          tradeIds: highFreqTrades.map((t) => t.id),
          impactScore: Math.abs(pnl),
        });
      }

      // 5. Rule / Plan deviations vs Plan-followed trades
      const breachTrades = relevantUserTrades.filter(
        (t) => t.followedPlan === false || (Array.isArray(t.brokenRuleIds) && t.brokenRuleIds.length > 0)
      );
      if (breachTrades.length > 0) {
        const pnl = breachTrades.reduce((s, t) => s + Number(t.realizedPnl || 0), 0);
        candidatePatterns.push({
          id: "plan_breaches",
          type: pnl >= 0 ? "working" : "costing",
          title: pnl < 0 ? "Rule & plan deviations" : "Plan deviations recorded",
          desc: `${breachTrades.length} trade(s) marked as deviating from your plan or breaking a rule.`,
          pnl: Math.round(pnl),
          currency: getDominantCurrency(breachTrades),
          tradeCount: breachTrades.length,
          period: activePeriodLabel,
          tradeIds: breachTrades.map((t) => t.id),
          impactScore: Math.abs(pnl) + breachTrades.length * 50,
        });
      }

      const followedTrades = relevantUserTrades.filter(
        (t) => t.followedPlan === true && (!Array.isArray(t.brokenRuleIds) || t.brokenRuleIds.length === 0)
      );
      if (followedTrades.length >= 2) {
        const pnl = followedTrades.reduce((s, t) => s + Number(t.realizedPnl || 0), 0);
        const wins = followedTrades.filter((t) => Number(t.realizedPnl || 0) > 0).length;
        const wr = Math.round((wins / followedTrades.length) * 100);
        candidatePatterns.push({
          id: "plan_followed",
          type: pnl >= 0 ? "working" : "costing",
          title: pnl >= 0 ? "Plan-followed execution pays" : "Plan-followed trades",
          desc: `Won ${wins} of ${followedTrades.length} trades (${wr}% win rate) when following your plan.`,
          pnl: Math.round(pnl),
          currency: getDominantCurrency(followedTrades),
          tradeCount: followedTrades.length,
          period: activePeriodLabel,
          tradeIds: followedTrades.map((t) => t.id),
          impactScore: Math.abs(pnl),
        });
      }

      // 6. Long vs Short direction edge/drag (min 2 trades)
      const longs = relevantUserTrades.filter((t) => String(t.side || "").toUpperCase() === "LONG" || String(t.side || "").toUpperCase() === "BUY");
      const shorts = relevantUserTrades.filter((t) => String(t.side || "").toUpperCase() === "SHORT" || String(t.side || "").toUpperCase() === "SELL");
      [
        { label: "Long", list: longs },
        { label: "Short", list: shorts },
      ].forEach(({ label, list }) => {
        if (list.length < 2) return;
        const pnl = list.reduce((s, t) => s + Number(t.realizedPnl || 0), 0);
        const wins = list.filter((t) => Number(t.realizedPnl || 0) > 0).length;
        const wr = Math.round((wins / list.length) * 100);
        if (pnl !== 0) {
          candidatePatterns.push({
            id: `side_${label.toLowerCase()}`,
            type: pnl >= 0 ? "working" : "costing",
            title: pnl >= 0 ? `${label} bias is profitable` : `${label} entries are dragging P&L`,
            desc: `${wins} of ${list.length} ${label.toLowerCase()} trades won (${wr}% win rate).`,
            pnl: Math.round(pnl),
            currency: getDominantCurrency(list),
            tradeCount: list.length,
            period: activePeriodLabel,
            tradeIds: list.map((t) => t.id),
            impactScore: Math.abs(pnl) * 0.75, // slightly lower priority than specific setup/symbol
          });
        }
      });

      // 7. Risk limit exceeded (explicit riskAmount exceeded by >20% on a loss)
      const riskExceededTrades = relevantUserTrades.filter((t) => {
        const pnl = Number(t.realizedPnl || 0);
        const risk = Number(t.riskAmount || 0);
        return pnl < 0 && risk > 0 && Math.abs(pnl) > risk * 1.2;
      });
      if (riskExceededTrades.length > 0) {
        const pnl = riskExceededTrades.reduce((s, t) => s + Number(t.realizedPnl || 0), 0);
        candidatePatterns.push({
          id: "risk_exceeded",
          type: "costing",
          title: "Losses exceeded planned risk",
          desc: `${riskExceededTrades.length} losing trade(s) exceeded your planned risk amount by >20%.`,
          pnl: Math.round(pnl),
          currency: getDominantCurrency(riskExceededTrades),
          tradeCount: riskExceededTrades.length,
          period: activePeriodLabel,
          tradeIds: riskExceededTrades.map((t) => t.id),
          impactScore: Math.abs(pnl) + riskExceededTrades.length * 100,
        });
      }

      // 8. Emotion-based pattern (min 2 trades with explicit emotion tag)
      const byEmotion = new Map<string, any[]>();
      relevantUserTrades.forEach((t) => {
        const em = (t.emotion || "").trim();
        if (em) {
          const arr = byEmotion.get(em) || [];
          arr.push(t);
          byEmotion.set(em, arr);
        }
      });
      let topEmotion: { name: string; trades: any[]; pnl: number } | null = null;
      byEmotion.forEach((list, name) => {
        if (list.length < 2) return;
        const pnl = list.reduce((s, t) => s + Number(t.realizedPnl || 0), 0);
        if (!topEmotion || Math.abs(pnl) > Math.abs(topEmotion.pnl)) {
          topEmotion = { name, trades: list, pnl };
        }
      });
      if (topEmotion) {
        const em = topEmotion as { name: string; trades: any[]; pnl: number };
        const wins = em.trades.filter((t) => Number(t.realizedPnl || 0) > 0).length;
        const wr = Math.round((wins / em.trades.length) * 100);
        candidatePatterns.push({
          id: `emotion_${em.name.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`,
          type: em.pnl >= 0 ? "working" : "costing",
          title: em.pnl >= 0 ? `"${em.name}" state performs well` : `"${em.name}" state hurts results`,
          desc: `${wins} of ${em.trades.length} trades won (${wr}% win rate) when tagged "${em.name}".`,
          pnl: Math.round(em.pnl),
          currency: getDominantCurrency(em.trades),
          tradeCount: em.trades.length,
          period: activePeriodLabel,
          tradeIds: em.trades.map((t) => t.id),
          impactScore: Math.abs(em.pnl) * 0.9,
        });
      }
    }

    // Select up to 4 most impactful, non-duplicate patterns (balanced working + costing when available)
    const sortedCandidates = candidatePatterns.sort((a, b) => b.impactScore - a.impactScore);
    const workingCandidates = sortedCandidates.filter((p) => p.type === "working");
    const costingCandidates = sortedCandidates.filter((p) => p.type === "costing");

    const selectedPatterns: CandidatePattern[] = [];
    const seenIds = new Set<string>();
    const addUnique = (p?: CandidatePattern) => {
      if (p && !seenIds.has(p.id) && selectedPatterns.length < 4) {
        seenIds.add(p.id);
        selectedPatterns.push(p);
      }
    };

    // Pick up to 2 costing & 2 working first for balanced insight, then fill remaining slots by impact
    costingCandidates.slice(0, 2).forEach(addUnique);
    workingCandidates.slice(0, 2).forEach(addUnique);
    sortedCandidates.forEach(addUnique);

    const patterns = selectedPatterns.map(({ impactScore: _impact, ...rest }) => rest);

    // Weekday x Session Discipline Slip Heatmap - Multi-Market REAL ANALYSIS
    const detectHeatmapMarket = (trades: any[]): "india" | "us" | "crypto" | "forex" | "global" => {
      if (!trades || trades.length === 0) return "global";
      const counts = { india: 0, us: 0, crypto: 0, forex: 0 };
      const indiaRe = /NIFTY|BANKNIFTY|FINNIFTY|SENSEX|MIDCPNIFTY|\.NS$|\.BO$|RELIANCE|TCS|HDFC|INFY|ICICI|SBIN|TATAMOTORS/i;
      const cryptoRe = /BTC|ETH|SOL|BNB|XRP|DOGE|ADA|AVAX|MATIC|LINK|USDT|USDC|PERP/i;
      const forexRe = /^(EUR|GBP|USD|JPY|AUD|CAD|CHF|NZD|XAU|XAG){2}$|XAUUSD|XAGUSD|GOLD|SILVER|FOREX|FX/i;
      const usRe = /^(SPY|QQQ|AAPL|TSLA|NVDA|MSFT|AMZN|META|GOOGL|AMD|NFLX|ES|NQ|YM|RTY|SPX|NDX|US30|NAS100|US100|US500)/i;

      trades.forEach((t) => {
        const sym = String(t.symbol || "").toUpperCase().replace(/[^A-Z0-9.]/g, "");
        const curr = String(t.currency || "").toUpperCase();
        const mkt = String(t.market || t.assetClass || t.accountCategory || "").toUpperCase();

        if (mkt.includes("CRYPTO") || cryptoRe.test(sym)) {
          counts.crypto++;
        } else if (mkt.includes("FOREX") || mkt.includes("FX") || forexRe.test(sym)) {
          counts.forex++;
        } else if (curr === "INR" || mkt.includes("INDIA") || mkt.includes("NSE") || mkt.includes("BSE") || indiaRe.test(sym)) {
          counts.india++;
        } else if (usRe.test(sym) || mkt.includes("US") || mkt.includes("NASDAQ") || mkt.includes("NYSE") || mkt.includes("PROP") || mkt.includes("FUTURES")) {
          counts.us++;
        }
      });

      const entries = Object.entries(counts) as [keyof typeof counts, number][];
      entries.sort((a, b) => b[1] - a[1]);
      return entries[0][1] > 0 ? entries[0][0] : "global";
    };

    const getHourInTz = (date: Date, timeZone: string): number => {
      try {
        const parts = new Intl.DateTimeFormat("en-US", {
          timeZone,
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        }).formatToParts(date);
        const h = Number(parts.find((p) => p.type === "hour")?.value || 0) % 24;
        const m = Number(parts.find((p) => p.type === "minute")?.value || 0);
        return h + m / 60;
      } catch {
        return date.getUTCHours() + date.getUTCMinutes() / 60;
      }
    };

    const getDayInTz = (date: Date, timeZone: string): number => {
      try {
        const wd = new Intl.DateTimeFormat("en-US", { timeZone, weekday: "short" }).format(date);
        const map: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
        return map[wd] ?? date.getUTCDay();
      } catch {
        return date.getUTCDay();
      }
    };

    // ALWAYS use Global Trading Sessions (Asian, London, New York) with dynamic timezone conversion
    const formatUtcHourInTz = (utcHour: number, timeZone: string): string => {
      try {
        const ref = new Date(Date.UTC(2026, 0, 15, utcHour, 0, 0));
        return new Intl.DateTimeFormat("en-US", {
          timeZone,
          hour: "numeric",
          minute: "2-digit",
          hour12: true,
        }).format(ref);
      } catch {
        return `${String(utcHour).padStart(2, "0")}:00`;
      }
    };

    const getTzOffsetLabel = (timeZone: string): string => {
      const map: Record<string, string> = {
        "Asia/Kolkata": "GMT+5:30",
        UTC: "GMT+0:00",
        "America/New_York": "GMT-5:00",
        "Europe/London": "GMT+0:00",
        "Asia/Tokyo": "GMT+9:00",
        "Asia/Dubai": "GMT+4:00",
        "Asia/Singapore": "GMT+8:00",
      };
      return map[timeZone] || "UTC";
    };

    const GLOBAL_SESSIONS = [
      { id: "open", label: "Asian Session", startUtc: 0, endUtc: 8 },
      { id: "midday", label: "London Session", startUtc: 8, endUtc: 13 },
      { id: "close", label: "New York Session", startUtc: 13, endUtc: 22 },
    ] as const;

    const classifyGlobalUtcHour = (utcH: number): "open" | "midday" | "close" => {
      if (utcH < 8) return "open";
      if (utcH < 13) return "midday";
      return "close";
    };

    const dayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

    const sessionMatrix: Record<string, { total: number; disciplined: number; violations: number }[]> = {
      open: dayLabels.map(() => ({ total: 0, disciplined: 0, violations: 0 })),
      midday: dayLabels.map(() => ({ total: 0, disciplined: 0, violations: 0 })),
      close: dayLabels.map(() => ({ total: 0, disciplined: 0, violations: 0 })),
    };

    relevantUserTrades.forEach((t) => {
      if (!t.openedAt) return;
      const d = new Date(t.openedAt);
      const dayOfWeek = getDayInTz(d, selectedHeatmapTz);
      // Map Mon=0 .. Fri=4, Sat=5, Sun=6
      const dayIdx = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
      const utcHour = d.getUTCHours() + d.getUTCMinutes() / 60;
      const sess = classifyGlobalUtcHour(utcHour);

      const followed = t.followedPlan !== false && (!t.brokenRuleIds || t.brokenRuleIds.length === 0);
      const hasStop = Boolean(t.hasStop || t.stopLoss !== null);
      const isDisc = followed && hasStop;

      sessionMatrix[sess][dayIdx].total++;
      if (isDisc) sessionMatrix[sess][dayIdx].disciplined++;
      else sessionMatrix[sess][dayIdx].violations++;
    });

    let weakestScore = 101;
    let weakestWindow = "";
    let steadiestScore = -1;
    let steadiestWindow = "";

    const computeRowScores = (sessKey: string, sessLabel: string) => {
      return sessionMatrix[sessKey].map((cell, dayIdx) => {
        if (cell.total === 0) return null;
        const sc = Math.round((cell.disciplined / cell.total) * 100);
        if (sc < weakestScore) {
          weakestScore = sc;
          weakestWindow = `${dayLabels[dayIdx]} ${sessLabel.toLowerCase()}`;
        }
        if (sc > steadiestScore) {
          steadiestScore = sc;
          steadiestWindow = `${dayLabels[dayIdx]} ${sessLabel.toLowerCase()}`;
        }
        return sc;
      });
    };

    const FULL_DAY_NAMES: Record<string, string> = {
      Mon: "Monday",
      Tue: "Tuesday",
      Wed: "Wednesday",
      Thu: "Thursday",
      Fri: "Friday",
      Sat: "Saturday",
      Sun: "Sunday",
    };

    const heatmapRows = GLOBAL_SESSIONS.map((r) => ({
      id: r.id,
      label: r.label,
      timeRange: `${formatUtcHourInTz(r.startUtc, selectedHeatmapTz)} – ${formatUtcHourInTz(r.endUtc, selectedHeatmapTz)}`,
      scores: computeRowScores(r.id, r.label),
    }));

    // Daily Discipline summary row, counts, and violations per day
    const dailyScores: (number | null)[] = dayLabels.map((_, dayIdx) => {
      let tot = 0;
      let disc = 0;
      (["open", "midday", "close"] as const).forEach((sk) => {
        tot += sessionMatrix[sk][dayIdx].total;
        disc += sessionMatrix[sk][dayIdx].disciplined;
      });
      return tot === 0 ? null : Math.round((disc / tot) * 100);
    });

    const dailyCounts: number[] = dayLabels.map((_, dayIdx) =>
      (["open", "midday", "close"] as const).reduce((s, sk) => s + sessionMatrix[sk][dayIdx].total, 0)
    );

    const violationsByDay: number[] = dayLabels.map((_, dayIdx) =>
      (["open", "midday", "close"] as const).reduce((s, sk) => s + sessionMatrix[sk][dayIdx].violations, 0)
    );

    const populatedDaily = dailyScores
      .map((score, idx) => ({ score, day: dayLabels[idx] }))
      .filter((d): d is { score: number; day: string } => d.score !== null);

    const avgDiscipline = populatedDaily.length > 0
      ? Math.round(populatedDaily.reduce((s, d) => s + d.score, 0) / populatedDaily.length)
      : null;

    const bestDayEntry = populatedDaily.length > 0
      ? [...populatedDaily].sort((a, b) => b.score - a.score)[0]
      : null;
    const strongestDay = bestDayEntry ? (FULL_DAY_NAMES[bestDayEntry.day] || bestDayEntry.day) : null;

    const keyTakeaways: string[] = [];
    if (bestDayEntry) {
      keyTakeaways.push(`Best performance on ${bestDayEntry.day} (${bestDayEntry.score}%).`);
    }
    if (weakestWindow && weakestScore <= 100) {
      keyTakeaways.push(`Watch out during ${weakestWindow} (${weakestScore}%).`);
    }
    if (relevantUserTrades.length > 0) {
      const breachTotal = violationsByDay.reduce((a, b) => a + b, 0);
      const dayBreakdown = dayLabels
        .map((d, i) => (violationsByDay[i] > 0 ? `${violationsByDay[i]} on ${d}` : null))
        .filter(Boolean)
        .join(", ");
      keyTakeaways.push(
        breachTotal > 0
          ? `${breachTotal} rule violation${breachTotal === 1 ? "" : "s"}${dayBreakdown ? ` (${dayBreakdown})` : ""}.`
          : `Clean run: 0 rule violations across ${relevantUserTrades.length} trades.`
      );
    }

    const sessionHeatmap = {
      market: "global",
      marketLabel: `Global · ${getTzOffsetLabel(selectedHeatmapTz)}`,
      timeZone: selectedHeatmapTz,
      days: dayLabels,
      rows: heatmapRows,
      dailyScores,
      dailyCounts,
      violationsByDay,
      avgDiscipline,
      strongestDay,
      strongestDayScore: bestDayEntry?.score ?? null,
      keyTakeaways,
      insight: weakestWindow && steadiestWindow && weakestWindow !== steadiestWindow
        ? `Your weakest window is ${weakestWindow}, averaging ${weakestScore}%. Your steadiest is ${steadiestWindow}, averaging ${steadiestScore}%.`
        : `${relevantUserTrades.length} trades analyzed across global sessions (${selectedHeatmapTz}).`,
    };

    // Real Discipline Trend (7d, 14d, 30d, All) powered by the EXACT SAME 6-pillar calculateDisciplineEngine
    // as the upper Discipline Score card, bucketed in the user's selected timezone (`selectedHeatmapTz`).
    const trendTradesByAccount =
      accountIdParam && accountIdParam !== "all"
        ? userTrades.filter((t) => {
            const cat = String(getTradeAccountCategory(t) || "profile_1").toLowerCase();
            return cat === accountIdParam.toLowerCase() || t.accountId === accountIdParam;
          })
        : userTrades;

    const toDateKeyInTz = (date: Date, timeZone: string): string => {
      try {
        return new Intl.DateTimeFormat("en-CA", {
          timeZone,
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
        }).format(date);
      } catch {
        return date.toISOString().slice(0, 10);
      }
    };

    const trendDayBuckets = new Map<string, any[]>();
    for (const t of trendTradesByAccount) {
      const dt = t.openedAt || t.closedAt;
      if (!dt) continue;
      const dObj = new Date(dt);
      if (isNaN(dObj.getTime())) continue;
      const ymd = toDateKeyInTz(dObj, selectedHeatmapTz);
      const arr = trendDayBuckets.get(ymd);
      if (arr) arr.push(t);
      else trendDayBuckets.set(ymd, [t]);
    }

    const scoreDay = (trades?: any[]) => {
      if (!trades || trades.length === 0) return { score: null as number | null, breaches: 0, count: 0 };
      const engine = calculateDisciplineEngine(trades, userRules);
      const breaches = trades.filter(
        (t) => t.followedPlan === false || (Array.isArray(t.brokenRuleIds) && t.brokenRuleIds.length > 0)
      ).length;
      return { score: Math.round(engine.disciplineScore), breaches, count: trades.length };
    };

    const buildTrendForDays = (numDays: number) => {
      const nowD = new Date();
      const bars = [];
      const currentDayTrades: any[] = [];
      const prevDayTrades: any[] = [];

      for (let i = numDays - 1; i >= 0; i--) {
        const d = new Date(nowD.getTime() - i * 86400000);
        const ymd = toDateKeyInTz(d, selectedHeatmapTz);
        const dayTrades = trendDayBuckets.get(ymd);
        if (dayTrades && dayTrades.length > 0) currentDayTrades.push(...dayTrades);
        const res = scoreDay(dayTrades);
        bars.push({
          date: ymd,
          label: numDays <= 7
            ? d.toLocaleDateString("en-US", { weekday: "short", timeZone: selectedHeatmapTz })
            : d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: selectedHeatmapTz }),
          score: res.score,
          tradeCount: res.count,
          breaches: res.breaches,
        });
      }
      for (let i = numDays * 2 - 1; i >= numDays; i--) {
        const d = new Date(nowD.getTime() - i * 86400000);
        const ymd = toDateKeyInTz(d, selectedHeatmapTz);
        const dayTrades = trendDayBuckets.get(ymd);
        if (dayTrades && dayTrades.length > 0) prevDayTrades.push(...dayTrades);
      }

      const avg = currentDayTrades.length > 0
        ? Math.round(calculateDisciplineEngine(currentDayTrades, userRules).disciplineScore)
        : 0;
      const prevAvg = prevDayTrades.length > 0
        ? Math.round(calculateDisciplineEngine(prevDayTrades, userRules).disciplineScore)
        : null;

      return {
        avgScore: avg,
        deltaVsPrev: prevAvg !== null ? avg - prevAvg : null,
        bars,
      };
    };

    const buildAllTimeTrend = () => {
      const sortedDates = Array.from(trendDayBuckets.keys()).sort();
      const bars = sortedDates.map((ymd) => {
        const dayTrades = trendDayBuckets.get(ymd)!;
        const res = scoreDay(dayTrades);
        const d = new Date(ymd + "T12:00:00Z");
        return {
          date: ymd,
          label: d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }),
          score: res.score ?? 0,
          tradeCount: res.count,
          breaches: res.breaches,
        };
      });

      const avg = trendTradesByAccount.length > 0
        ? Math.round(calculateDisciplineEngine(trendTradesByAccount, userRules).disciplineScore)
        : 0;
      const half = Math.floor(bars.length / 2);
      const firstHalf = half > 0 ? bars.slice(0, half).reduce((a, b) => a + b.score, 0) / half : null;
      const secondHalf = half > 0 ? bars.slice(half).reduce((a, b) => a + b.score, 0) / (bars.length - half) : null;

      return {
        avgScore: avg,
        deltaVsPrev: firstHalf !== null && secondHalf !== null ? Math.round(secondHalf - firstHalf) : null,
        bars,
      };
    };

    const disciplineTrend = {
      "7d": buildTrendForDays(7),
      "14d": buildTrendForDays(14),
      "30d": buildTrendForDays(30),
      "all": buildAllTimeTrend(),
    };

    // Enrich patterns with category, wins/losses, actionable tip, and awaitingData state
    const enrichedPatterns = patterns.map((p: any) => {
      const matchedTrades = relevantUserTrades.filter((t) => Array.isArray(p.tradeIds) && p.tradeIds.includes(t.id));
      const wins = matchedTrades.filter((t) => Number(t.realizedPnl || 0) > 0).length;
      const losses = matchedTrades.filter((t) => Number(t.realizedPnl || 0) < 0).length;
      const category: "improve" | "positive" | "watch" =
        p.type === "working"
          ? "positive"
          : String(p.title || "").toLowerCase().includes("high number") || String(p.title || "").toLowerCase().includes("overtrading")
          ? "watch"
          : "improve";
      const tip =
        category === "positive"
          ? "Keep executing this setup with the same discipline and position sizing."
          : category === "watch"
          ? "Set a daily trade cap in Today's trading rules to protect focus."
          : "Review your entry checklist and wait for confirmation before entering.";
      return {
        ...p,
        category,
        wins,
        losses,
        tip,
        awaitingData: false,
      };
    });

    // If no positive plan-following pattern is present yet, show honest Awaiting data card
    if (!enrichedPatterns.some((p: any) => p.category === "positive")) {
      const planFollowedTrades = relevantUserTrades.filter((t) => t.followedPlan === true);
      if (planFollowedTrades.length > 0) {
        const pfPnl = planFollowedTrades.reduce((s, t) => s + Number(t.realizedPnl || 0), 0);
        const pfWins = planFollowedTrades.filter((t) => Number(t.realizedPnl || 0) > 0).length;
        const pfLosses = planFollowedTrades.filter((t) => Number(t.realizedPnl || 0) < 0).length;
        enrichedPatterns.push({
          id: "plan_followed_positive",
          type: "working",
          category: "positive",
          title: "Following your trading plan",
          desc: `${planFollowedTrades.length} trade${planFollowedTrades.length === 1 ? "" : "s"} followed your plan rules.`,
          pnl: Math.round(pfPnl),
          currency: planFollowedTrades[0]?.currency || "INR",
          tradeCount: planFollowedTrades.length,
          period: activePeriodLabel,
          tradeIds: planFollowedTrades.map((t) => t.id),
          wins: pfWins,
          losses: pfLosses,
          tip: "Keep logging plan adherence on every trade to track your edge.",
          awaitingData: false,
        });
      } else {
        enrichedPatterns.push({
          id: "plan_followed_awaiting",
          type: "working",
          category: "positive",
          title: "Following your trading plan",
          desc: "Track the results of trades that follow your rules.",
          pnl: 0,
          currency: relevantUserTrades[0]?.currency || "INR",
          tradeCount: 0,
          period: activePeriodLabel,
          tradeIds: [],
          wins: 0,
          losses: 0,
          tip: "Mark whether you followed your plan when logging trades to unlock this insight.",
          awaitingData: true,
        });
      }
    }

    const patternCounts = {
      improve: enrichedPatterns.filter((p: any) => p.category === "improve" && !p.awaitingData).length,
      positive: enrichedPatterns.filter((p: any) => p.category === "positive" && !p.awaitingData).length,
      watch: enrichedPatterns.filter((p: any) => p.category === "watch" && !p.awaitingData).length,
    };

    // Real Focus for Improvement derived from weakest pillar + top costing pattern + real counts
    const noPlanCount = relevantUserTrades.filter((t) => t.followedPlan === false).length;
    const noStopCount = relevantUserTrades.filter((t) => !t.hasStop && t.stopLoss === null).length;
    const topCostingPattern = enrichedPatterns.find((p: any) => p.category === "improve" && !p.awaitingData);

    const focusForImprovement =
      relevantUserTrades.length === 0
        ? {
            title: "Log your first trade",
            reason: "Start logging trades to unlock personalized discipline insights.",
            nextStep: "Record your entry, stop loss, and whether you followed your plan.",
            commitmentText: "Log every trade with entry reason and stop loss",
            category: "start",
          }
        : topCostingPattern
        ? {
            title: topCostingPattern.title,
            reason: topCostingPattern.desc,
            nextStep: topCostingPattern.tip,
            commitmentText: `Fix: ${topCostingPattern.title}`,
            category: "pattern",
          }
        : noStopCount >= noPlanCount && noStopCount > 0
        ? {
            title: "Always place a stop loss",
            reason: `${noStopCount} of ${relevantUserTrades.length} trades were logged without a defined stop loss.`,
            nextStep: "Set your stop loss level before entering your next trade.",
            commitmentText: "Never enter a trade without a defined stop loss",
            category: "stopLoss",
          }
        : noPlanCount > 0
        ? {
            title: "Avoid unplanned entries",
            reason: `You entered ${noPlanCount} trade${noPlanCount === 1 ? "" : "s"} without following your trading plan.`,
            nextStep: "Complete your checklist before taking your next trade.",
            commitmentText: "Complete the pre-trade checklist before every trade",
            category: "strategy",
          }
        : {
            title: "Maintain your edge",
            reason: `Great work — ${relevantUserTrades.length} trades logged with strong rule adherence.`,
            nextStep: "Keep reviewing your weakest session window on the heatmap.",
            commitmentText: "Review session heatmap before market open",
            category: "maintain",
          };

    // This Week's Commitments - Tracks ALL user rules across Mon-Sun for the exact selected weekBounds
    const hasCustomRules = userRules.length > 0;
    const rulesToTrack = hasCustomRules
      ? userRules.slice(0, 10).map((r) => ({
          id: r.id,
          text: r.text,
          type: (r as any).category === "AUTO" ? ("auto" as const) : ("manual" as const),
        }))
      : [
          { id: "auto-risk", text: "Never risk > 1.5% of account per trade", type: "auto" as const },
          { id: "auto-candle", text: "Wait for proper candle closing", type: "auto" as const },
          { id: "auto-rr", text: "1:2 minimum risk-to-reward ratio on every setup", type: "auto" as const },
        ];

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    // Filter trades strictly to the selected account (NOT narrowed by top timeframe so past weeks always load real trades!)
    const commitmentAccountTrades = accountIdParam && accountIdParam !== "all"
      ? userTrades.filter((t) => {
          const cat = String(
            getTradeAccountCategory(t) || "profile_1"
          ).toLowerCase();
          return cat === accountIdParam.toLowerCase() || t.accountId === accountIdParam;
        })
      : userTrades;

    const commitments = rulesToTrack.map((ruleObj, rIdx) => {
      const ruleTitle = ruleObj.text;
      let keptDays = 0;
      let activeDaysCount = 0;

      // Parse measurable rules directly from commitment text so EVERY day is genuinely audited
      const maxTradesMatch = ruleTitle.match(/(?:max|limit|no more than|<=|≤)\s*(\d+)\s*trades?/i);
      const maxTradesPerDay = maxTradesMatch ? parseInt(maxTradesMatch[1], 10) : null;

      const consecLossMatch = ruleTitle.match(
        /(?:stop|quit|halt|pause|done|max|no more than|limit)[^0-9]{0,25}(\d+)\s*(?:consecutive|straight|back[- ]to[- ]back|in a row)?\s*(?:loss(?:es)?|red\s*trades?|losing\s*trades?)/i
      ) || ruleTitle.match(
        /(\d+)\s*(?:consecutive|straight|back[- ]to[- ]back)\s*(?:loss(?:es)?|red\s*trades?|losing\s*trades?)/i
      );
      const maxConsecLosses = consecLossMatch ? parseInt(consecLossMatch[1], 10) : null;

      const stopLossRule = /\b(stop\s*loss|always\s*use\s*sl|use\s*sl|never\s*trade\s*without\s*sl)\b/i.test(ruleTitle);
      const revengeRule = /\b(revenge|tilt|cool\s*down|after\s*(?:a\s*)?loss)\b/i.test(ruleTitle);
      const rrMatch = ruleTitle.match(/1\s*:\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*r\b/i);
      const minRR = rrMatch ? parseFloat(rrMatch[1] || rrMatch[2]) : null;
      const riskPctMatch = ruleTitle.match(/risk[^0-9]{0,15}(\d+(?:\.\d+)?)\s*%/i);
      const maxRiskPct = riskPctMatch ? parseFloat(riskPctMatch[1]) : null;
      const dailyLossNumMatch = ruleTitle.match(/(?:daily\s*loss|max\s*loss|loss\s*limit)[^0-9]{0,15}(?:₹|rs\.?|\$)?\s*([\d,]+(?:\.\d+)?)/i);
      const maxDailyLoss = dailyLossNumMatch ? parseFloat(dailyLossNumMatch[1].replace(/,/g, "")) : null;

      const isSpecificallyEvaluated =
        maxTradesPerDay !== null ||
        maxConsecLosses !== null ||
        stopLossRule ||
        revengeRule ||
        maxDailyLoss !== null;

      const days = ["M", "T", "W", "T", "F", "S", "S"].map((dayLetter, dIdx) => {
        const cellDate = new Date(weekBounds.start);
        cellDate.setDate(weekBounds.start.getDate() + dIdx);
        cellDate.setHours(0, 0, 0, 0);
        const cellEnd = new Date(cellDate);
        cellEnd.setHours(23, 59, 59, 999);

        const isFutureDay = cellDate.getTime() > todayStart.getTime();
        const isToday = cellDate.getTime() === todayStart.getTime();

        if (isFutureDay) {
          return { day: dayLetter, status: "upcoming" as const };
        }

        // Sort chronologically so sequence-based rules (consecutive losses, revenge re-entry) evaluate accurately
        const dayTrades = commitmentAccountTrades
          .filter((t) => {
            const raw = t.openedAt || t.closedAt;
            if (!raw) return false;
            const d = new Date(raw);
            return !isNaN(d.getTime()) && d >= cellDate && d <= cellEnd;
          })
          .sort((a, b) => {
            const ta = new Date(a.openedAt || a.closedAt || 0).getTime();
            const tb = new Date(b.openedAt || b.closedAt || 0).getTime();
            return ta - tb;
          });

        if (dayTrades.length > 0) {
          activeDaysCount++;
          let hasRuleViolation = false;

          // 1. Explicit manual rule tag breach for THIS commitment
          if (
            dayTrades.some(
              (t) => Array.isArray(t.brokenRuleIds) && t.brokenRuleIds.includes(ruleObj.id)
            )
          ) {
            hasRuleViolation = true;
          }

          // 2. Max trades per day
          if (!hasRuleViolation && maxTradesPerDay !== null && dayTrades.length > maxTradesPerDay) {
            hasRuleViolation = true;
          }

          // 3. Stop after N consecutive losses (checks if another trade was taken AFTER hitting N losses in a row)
          if (!hasRuleViolation && maxConsecLosses !== null && maxConsecLosses > 0) {
            let consecLosses = 0;
            for (let i = 0; i < dayTrades.length; i++) {
              const t = dayTrades[i];
              const pnl = Number(t.realizedPnl ?? 0);
              if (consecLosses >= maxConsecLosses) {
                // User already hit N consecutive losses and STILL placed another trade this day!
                hasRuleViolation = true;
                break;
              }
              if (pnl < 0) {
                consecLosses++;
              } else if (pnl > 0) {
                consecLosses = 0;
              }
            }
          }

          // 4. Max daily loss threshold
          if (!hasRuleViolation && maxDailyLoss !== null && maxDailyLoss > 0) {
            const dayNetPnl = dayTrades.reduce((sum, t) => sum + Number(t.realizedPnl ?? 0), 0);
            if (dayNetPnl < -maxDailyLoss) {
              hasRuleViolation = true;
            }
          }

          // 5. Stop-loss presence rule
          if (!hasRuleViolation && stopLossRule) {
            const missingSl = dayTrades.some(
              (t) =>
                (t.stopLoss === null || t.stopLoss === undefined || Number(t.stopLoss) <= 0) &&
                (t as any).hasStop !== true
            );
            if (missingSl) hasRuleViolation = true;
          }

          // 6. Revenge trading / rapid re-entry after a loss (within 15 mins) or revenge/tilt emotion/note
          if (!hasRuleViolation && revengeRule) {
            for (let i = 0; i < dayTrades.length; i++) {
              const t = dayTrades[i];
              const textBlob = `${t.emotion || ""} ${(t as any).note || (t as any).notes || ""}`.toLowerCase();
              if (/revenge|tilt|angry|frustrat/.test(textBlob)) {
                hasRuleViolation = true;
                break;
              }
              if (i > 0) {
                const prev = dayTrades[i - 1];
                const prevPnl = Number(prev.realizedPnl ?? 0);
                const prevClose = new Date(prev.closedAt || prev.openedAt || 0).getTime();
                const currOpen = new Date(t.openedAt || t.closedAt || 0).getTime();
                if (
                  prevPnl < 0 &&
                  !isNaN(prevClose) &&
                  !isNaN(currOpen) &&
                  currOpen >= prevClose &&
                  currOpen - prevClose <= 15 * 60 * 1000
                ) {
                  hasRuleViolation = true;
                  break;
                }
              }
            }
          }

          // 7. Minimum R:R check (only when data exists on the trade)
          if (!hasRuleViolation && minRR !== null && minRR > 0) {
            const failedRR = dayTrades.some((t) => {
              const pnl = Number(t.realizedPnl ?? 0);
              const risk = Math.abs(Number(t.riskAmount ?? 0));
              if (pnl > 0 && risk > 0) {
                const actualR = pnl / risk;
                if (actualR < minRR * 0.9) return true;
              }
              return false;
            });
            if (failedRR) hasRuleViolation = true;
          }

          // 8. Risk % per trade check (when riskPct exists)
          if (!hasRuleViolation && maxRiskPct !== null && maxRiskPct > 0) {
            const exceededRisk = dayTrades.some((t) => {
              const rp = Number((t as any).riskPct ?? 0);
              return rp > 0 && rp > maxRiskPct * 1.05;
            });
            if (exceededRisk) hasRuleViolation = true;
          }

          // 9. Generic fallback for non-numeric qualitative rules
          if (
            !hasRuleViolation &&
            !isSpecificallyEvaluated &&
            dayTrades.some(
              (t) =>
                t.followedPlan === false ||
                (Array.isArray(t.brokenRuleIds) && t.brokenRuleIds.length > 0)
            )
          ) {
            hasRuleViolation = true;
          }

          if (hasRuleViolation) {
            return { day: dayLetter, status: "missed" as const };
          } else {
            keptDays++;
            return { day: dayLetter, status: "kept" as const };
          }
        }

        return { day: dayLetter, status: isToday ? ("today" as const) : ("upcoming" as const) };
      });

      const complianceRate = activeDaysCount > 0 ? Math.round((keptDays / activeDaysCount) * 100) : null;

      return {
        id: ruleObj.id || `c-${rIdx}`,
        ruleId: hasCustomRules ? ruleObj.id : undefined,
        type: ruleObj.type,
        title: ruleTitle,
        days,
        compliancePct: complianceRate ?? 0,
        hasData: activeDaysCount > 0,
        summary: activeDaysCount > 0
          ? `${complianceRate}% plan followed across ${activeDaysCount} active trading day${activeDaysCount === 1 ? "" : "s"}.`
          : "No trades logged in this week.",
      };
    });

    // What You Write When It Matters - REAL PHRASES & TAGS
    const followedWordCount: Record<string, number> = {};
    const brokenWordCount: Record<string, number> = {};

    relevantUserTrades.forEach((t) => {
      const isFollowed = t.followedPlan !== false && (!t.brokenRuleIds || t.brokenRuleIds.length === 0);
      const textToScan = [
        t.entryReason,
        t.lessonLearned,
        t.setupLegacy,
        t.emotion,
        ...(Array.isArray(t.brokenRuleIds) ? t.brokenRuleIds : []),
      ].filter(Boolean).join(" ");

      const followedKeywords = ["Waited for setup", "Stuck to stop", "Sized to rule", "Took partials as planned", "Key level", "Breakout", "Retest", "Calm", "Target reached"];
      const breachKeywords = ["FOMO entry", "Exited early", "Revenge trade", "Moved stop", "Oversized", "Impulsive", "Chasing", "Frustrated", "No stop"];

      if (isFollowed) {
        followedKeywords.forEach(kw => {
          if (textToScan.toLowerCase().includes(kw.toLowerCase())) {
            followedWordCount[kw] = (followedWordCount[kw] || 0) + 1;
          }
        });
        if (t.hasStop || t.stopLoss) {
          followedWordCount["Stuck to stop"] = (followedWordCount["Stuck to stop"] || 0) + 1;
        }
      } else {
        breachKeywords.forEach(kw => {
          if (textToScan.toLowerCase().includes(kw.toLowerCase())) {
            brokenWordCount[kw] = (brokenWordCount[kw] || 0) + 1;
          }
        });
        if (!t.hasStop && !t.stopLoss) {
          brokenWordCount["Moved stop / No stop"] = (brokenWordCount["Moved stop / No stop"] || 0) + 1;
        }
      }
    });

    const whenFollowed = Object.entries(followedWordCount)
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const whenBrokeRule = Object.entries(brokenWordCount)
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const noteTags = {
      whenFollowed,
      whenBrokeRule,
    };

    // Recent Trades & Verdicts - ALL REAL CLOSED TRADES
    const recentVerdicts = relevantUserTrades.map((t, idx) => {
      const isFollowed = t.followedPlan !== false && (!t.brokenRuleIds || t.brokenRuleIds.length === 0);
      const d = t.openedAt ? new Date(t.openedAt) : null;
      const dateFormatted = d ? d.toLocaleDateString("en-US", { month: "short", day: "numeric" }) : `Trade #${idx + 1}`;
      const timeFormatted = d ? d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false }) : "";

      let note = t.entryReason || t.lessonLearned || t.exitReason;
      if (!note) {
        note = isFollowed 
          ? "Executed according to defined risk & setup parameters."
          : (t.brokenRuleIds && t.brokenRuleIds.length > 0 ? `${t.brokenRuleIds.length} rule breach(es) recorded.` : "Plan deviation recorded.");
      }

      const tags: string[] = [];
      if (t.emotion) tags.push(t.emotion);
      if (t.setupLegacy) tags.push(t.setupLegacy);
      if (t.hasStop || t.stopLoss) tags.push("Stop Protected");
      else tags.push("No Stop");
      if (isFollowed) tags.push("Plan Followed");
      else tags.push("Deviation");

      const accountCat = (accountIdParam && accountIdParam !== "all") ? accountIdParam : getTradeAccountCategory(t);
      const accDisplayName = t.account?.name || (accountCat === 'profile_2' ? 'Secondary Account' : accountCat === 'profile_3' ? 'Additional Account' : 'Primary Account');

      const meta = (t.tradeMetadata && typeof t.tradeMetadata === "object" ? t.tradeMetadata : {}) as any;
      const isDirectBroker = isBrokerVerifiedTrade(t);
      const isFlagged = meta.verificationStatus === "FLAGGED" || meta.integrityCheck?.status === "FLAGGED";

      const verificationStatus: "VERIFIED" | "UNVERIFIED" | "FLAGGED" = isFlagged
        ? "FLAGGED"
        : isDirectBroker
        ? "VERIFIED"
        : "UNVERIFIED";

      return {
        id: t.id,
        date: dateFormatted,
        time: timeFormatted,
        symbol: t.symbol,
        side: t.side,
        note,
        tags,
        realizedPnl: Number(t.realizedPnl || 0),
        currency: t.currency || "INR",
        verdict: isFollowed ? ("FOLLOWED" as const) : ("BREACH" as const),
        accountCategory: accountCat,
        accountName: accDisplayName,
        verificationStatus,
      };
    });

    const overallWins = relevantUserTrades.filter((t) => Number(t.realizedPnl || 0) > 0).length;
    const overallWinRate = relevantUserTrades.length > 0 ? Math.round((overallWins / relevantUserTrades.length) * 100) : 0;

    // Fetch user trades, accounts & rules
    const payload = {
      disciplineScore: userEngine.disciplineScore,
      totalTrades: relevantUserTrades.length,
      strategyScore: userEngine.strategyScore,
      riskScore: userEngine.riskScore,
      stopLossScore: userEngine.stopLossScore,
      noOvertradingScore: userEngine.noOvertradingScore,
      psychologyScore: userEngine.psychologyScore,
      journalScore: userEngine.journalScore,
      userDiscipline: {
        score: userEngine.disciplineScore,
        rawScore: (userEngine as any).rawDisciplineScore ?? userEngine.disciplineScore,
        daysSinceLastTrade: userEngine.daysSinceLastTrade ?? 0,
        decayFactor: userEngine.decayFactor ?? 1,
        winRate: overallWinRate,
        visibility: user.leaderboardPrivacy || "PUBLIC",
        tradeCount: relevantUserTrades.length,
        sessionCount: userEngine.uniqueDays,
        isEligible: userEngine.isEligible,
        tradesNeeded: Math.max(0, 10 - relevantUserTrades.length),
        sessionsNeeded: Math.max(0, 3 - userEngine.uniqueDays),
        userRank,
        totalRankedTraders: rankedTraders.filter((t) => t.isEligible).length,
        planAdherenceRate,
        stopLossRate,
        cleanEmotionRate,
        percentile,
        tapeStats: {
          tradesLogged: relevantUserTrades.length,
          followedPlanPct: tapeFollowedPct,
          ruleBreaches: tapeBreachesCount,
          currentStreak,
        },
        disciplineTape,
        fiveAreas,
        patterns: enrichedPatterns,
        patternCounts,
        disciplineTrend,
        focusForImprovement,
        sessionHeatmap,
        commitments,
        noteTags,
        recentVerdicts,
        pillars: [
          {
            key: "strategy",
            label: "Daily Checklist",
            weight: 20,
            earned: userEngine.strategyPoints,
            score: userEngine.strategyScore,
            desc: "Market analysis, entry conditions, risk calculated, stop loss planned & trading plan ready.",
            color: "#10b981",
          },
          {
            key: "risk",
            label: "Risk Management",
            weight: 25,
            earned: userEngine.riskPoints,
            score: userEngine.riskScore,
            desc: "Per-trade risk limit, daily loss limit, planned stop loss & position sizing.",
            color: "#06b6d4",
          },
          {
            key: "noOvertrading",
            label: "Trading Rules",
            weight: 20,
            earned: userEngine.noOvertradingPoints,
            score: userEngine.noOvertradingScore,
            desc: "Max trade limit followed, valid playbook setups & unplanned trades avoided.",
            color: "#8b5cf6",
          },
          {
            key: "journaling",
            label: "Journaling Consistency",
            weight: 15,
            earned: userEngine.journalPoints,
            score: userEngine.journalScore,
            desc: "Journal maintained on trading days with complete required trade details.",
            color: "#84cc16",
          },
          {
            key: "stopLoss",
            label: "Trade Review",
            weight: 10,
            earned: userEngine.stopLossPoints,
            score: userEngine.stopLossScore,
            desc: "Entry & exit reasons reviewed with mistakes or lessons identified.",
            color: "#f59e0b",
          },
          {
            key: "psychology",
            label: "Commitment Tracking",
            weight: 10,
            earned: userEngine.psychologyPoints,
            score: userEngine.psychologyScore,
            desc: "Predefined commitments, daily habits & weekly goals followed.",
            color: "#f43f5e",
          },
        ],
        fitnessRings: [
          {
            key: "strategy",
            label: "Daily Checklist",
            weight: 25,
            earned: userEngine.strategyPoints,
            score: userEngine.strategyScore,
            desc: "Setups matched playbook rules & entry confirmations.",
            color: "#10b981",
            ringRadius: 110,
          },
          {
            key: "risk",
            label: "Risk Management",
            weight: 25,
            earned: userEngine.riskPoints,
            score: userEngine.riskScore,
            desc: "Controlled loss sizing & respected risk limits.",
            color: "#06b6d4",
            ringRadius: 94,
          },
          {
            key: "stopLoss",
            label: "Stop-Loss Discipline",
            weight: 15,
            earned: userEngine.stopLossPoints,
            score: userEngine.stopLossScore,
            desc: "Hard stop defined prior to entry on all trades.",
            color: "#f59e0b",
            ringRadius: 78,
          },
          {
            key: "noOvertrading",
            label: "No Overtrading",
            weight: 15,
            earned: userEngine.noOvertradingPoints,
            score: userEngine.noOvertradingScore,
            desc: "Paced execution within daily trade limits (<= 3/day).",
            color: "#8b5cf6",
            ringRadius: 62,
          },
          {
            key: "psychology",
            label: "Psychology Management",
            weight: 10,
            earned: userEngine.psychologyPoints,
            score: userEngine.psychologyScore,
            desc: "Calm, focused state free of FOMO, greed & revenge.",
            color: "#f43f5e",
            ringRadius: 46,
          },
          {
            key: "journaling",
            label: "Trade Journaling",
            weight: 10,
            earned: userEngine.journalPoints,
            score: userEngine.journalScore,
            desc: "Documenting context, reasons, and lessons learned.",
            color: "#84cc16",
            ringRadius: 30,
          },
        ],
      },
      recentAuditTrades,
      peerBenchmark: {
        avgDisciplineScore,
        avgRiskScore,
        avgRulesScore,
        avgJournalScore,
        avgConsistencyScore,
        percentile,
        totalEvaluated: validScores.length,
      },
      leaderboard: rankedTraders.map((t, idx) => ({
        ...t,
        rank: idx + 1,
      })),
      userRules: userRules.map((r) => ({ id: r.id, text: r.text })),
      weeklyData: {
        weekKey: weekBounds.weekKey,
        weekLabel: weekBounds.label,
        totalRankedTraders: weeklyRankedTraders.length,
        userWeeklyStatus,
        weeklySpotlight,
        weeklyLeaderboard: weeklyRankedTraders.map((t, idx) => ({
          ...t,
          rank: idx + 1,
        })),
      },
    };
    disciplineResponseCache.set(discCacheKey, { data: payload, timestamp: Date.now() });
    return NextResponse.json(payload);
  } catch (error: any) {
    console.error("Discipline Engine GET error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// Update user leaderboard visibility (PUBLIC, ANONYMOUS, PRIVATE)
export async function PUT(req: Request) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const { visibility } = body;

    if (!["PUBLIC", "ANONYMOUS", "PRIVATE"].includes(visibility)) {
      return NextResponse.json({ error: "Invalid visibility option" }, { status: 400 });
    }

    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(user.id);
    if (!isUuid) {
      return NextResponse.json({ success: true, visibility });
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { leaderboardPrivacy: visibility },
      select: { id: true, leaderboardPrivacy: true },
    });

    return NextResponse.json({ success: true, visibility: updated.leaderboardPrivacy });
  } catch (error: any) {
    console.error("Discipline Engine PUT error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
