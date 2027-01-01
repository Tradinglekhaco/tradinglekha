import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { extractUserCountry } from "@/lib/countries";
import { calculateDisciplineEngine } from "@/lib/discipline-engine";
import {
  assignCompetitionRanks,
  computeHistoricalScore,
  computeRankScore,
  deduplicateAndGroupTrades,
  evaluateLifetimeUnlocks,
  getActualCloseDate,
  getConfidenceLabel,
  getUtcPeriodBounds,
  HISTORICAL_WEIGHT_K,
  LeaderboardPeriodType,
  LOOKBACK_DAYS,
  scoreUtcDay,
  toUtcDateKey,
  UNLOCK_THRESHOLDS,
} from "@/lib/leaderboard/discipline-scorer";

const communityPoolCache = new Map<
  string,
  { allRankedEntries: any[]; evaluatedById: Map<string, any>; sponsor: any; timestamp: number }
>();
const poolInFlight = new Map<
  string,
  Promise<{ allRankedEntries: any[]; evaluatedById: Map<string, any>; sponsor: any; timestamp: number }>
>();
let rawUsersCache: { users: any[]; sponsor: any; timestamp: number } | null = null;
let rawUsersInFlight: Promise<{ users: any[]; sponsor: any; timestamp: number }> | null = null;
const CACHE_TTL_MS = 5 * 60 * 1000;

export function clearLeaderboardApiCache() {
  communityPoolCache.clear();
  poolInFlight.clear();
  rawUsersCache = null;
  rawUsersInFlight = null;
}

const LEADERBOARD_START_YEAR = 2026;

function normalizePeriodParam(
  rawPeriod: string | null,
  weekParam?: string | null,
  yearParam?: string | null
) {
  const p = (rawPeriod || "weekly").toLowerCase();
  const now = new Date();

  if (p === "lastweek" || p === "previousweek") {
    const prevRef = weekParam ? new Date(weekParam) : new Date(now.getTime() - 7 * 86400000);
    const safeRef = isNaN(prevRef.getTime()) ? new Date(now.getTime() - 7 * 86400000) : prevRef;
    return {
      uiPeriod: "lastWeek" as const,
      periodType: "weekly" as LeaderboardPeriodType,
      bounds: getUtcPeriodBounds("weekly", safeRef),
    };
  }

  if (p === "monthly") {
    return {
      uiPeriod: "monthly" as const,
      periodType: "monthly" as LeaderboardPeriodType,
      bounds: getUtcPeriodBounds("monthly", now),
    };
  }

  if (p === "yearly") {
    const currentYear = Math.max(LEADERBOARD_START_YEAR, now.getUTCFullYear());
    const parsedYear = parseInt(yearParam || String(currentYear), 10);
    const targetYear =
      !isNaN(parsedYear) && parsedYear >= LEADERBOARD_START_YEAR && parsedYear <= currentYear
        ? parsedYear
        : currentYear;
    return {
      uiPeriod: "yearly" as const,
      periodType: "yearly" as LeaderboardPeriodType,
      bounds: getUtcPeriodBounds("yearly", now, targetYear),
    };
  }

  const ref = weekParam ? new Date(weekParam) : now;
  const safeRef = isNaN(ref.getTime()) ? now : ref;
  return {
    uiPeriod: "weekly" as const,
    periodType: "weekly" as LeaderboardPeriodType,
    bounds: getUtcPeriodBounds("weekly", safeRef),
  };
}

function resolveTier(user: any): "basic" | "pro" | "premium" {
  const activeSub = user?.subscriptions?.[0];
  const rawPlan = String(activeSub?.planType || "").toLowerCase().trim();
  if (rawPlan === "premium" || rawPlan === "yearly") return "premium";
  if (rawPlan === "pro" || rawPlan === "monthly") return "pro";
  return "basic";
}

function evaluateUserForPeriod(
  u: any,
  periodType: LeaderboardPeriodType,
  bounds: { start: Date; end: Date; periodKey: string },
  isSelf: boolean
) {
  const privacy = u.leaderboardPrivacy === "PUBLIC" || u.leaderboardPrivacy === "ANONYMOUS"
    ? u.leaderboardPrivacy
    : "PRIVATE";
  const isAnon = privacy === "ANONYMOUS" && !isSelf;

  const { logicalTrades } = deduplicateAndGroupTrades(u.trades || []);
  const lifetimeUnlocks = evaluateLifetimeUnlocks(logicalTrades);
  const existingUnlock = (u.leaderboardUnlocks || []).find(
    (ul: any) => ul.periodType === periodType
  );
  const isUnlocked = Boolean(existingUnlock) || lifetimeUnlocks[periodType].unlocked;

  const accountsById = new Map<string, { maxDailyDrawdown?: number | null }>(
    (u.accounts || []).map((a: any) => [
      a.id,
      { maxDailyDrawdown: a.maxDailyDrawdown ? Number(a.maxDailyDrawdown) : null },
    ])
  );
  const hasUserRules = (u.disciplineRules || []).length > 0;

  const tradesByUtcDate = new Map<string, any[]>();
  for (const t of logicalTrades) {
    const closeDate = getActualCloseDate(t);
    if (!closeDate) continue;
    const key = toUtcDateKey(closeDate);
    const arr = tradesByUtcDate.get(key) || [];
    arr.push(t);
    tradesByUtcDate.set(key, arr);
  }

  const dailyScoreMap = new Map<string, number>();
  const periodDayResults: ReturnType<typeof scoreUtcDay>[] = [];
  let periodTrades = 0;
  let periodActiveDays = 0;

  const startMs = bounds.start.getTime();
  const endMs = bounds.end.getTime();
  const lookbackStartMs = startMs - LOOKBACK_DAYS[periodType] * 86400000;

  for (const [dateKey, dayTrades] of tradesByUtcDate.entries()) {
    const dayMs = new Date(`${dateKey}T00:00:00.000Z`).getTime();
    if (isNaN(dayMs) || dayMs < lookbackStartMs || dayMs > endMs) {
      continue;
    }
    const dayRes = scoreUtcDay(dateKey, dayTrades, accountsById, hasUserRules);
    if (dayRes.assessable && dayRes.dailyScore !== null) {
      dailyScoreMap.set(dateKey, dayRes.dailyScore);
    }
    if (dayMs >= startMs && dayMs <= endMs) {
      periodActiveDays++;
      periodTrades += dayTrades.length;
      periodDayResults.push(dayRes);
    }
  }

  const assessableDaysList = periodDayResults.filter(
    (d) => d.assessable && d.dailyScore !== null
  );
  const assessableScores = assessableDaysList.map((d) => d.dailyScore as number);
  const assessableDays = assessableScores.length;

  const basePillars = calculateDisciplineEngine([], u.disciplineRules || []).pillars;
  const breakdown = basePillars.map((bp, idx) => {
    if (assessableDays === 0) {
      return { ...bp, hasData: false };
    }
    let earnedSum = 0;
    let anyHasData = false;
    for (const dayRes of assessableDaysList) {
      const dp = dayRes.rawPillars?.[idx];
      if (dp) {
        earnedSum += dp.earned;
        if (dp.hasData) anyHasData = true;
      }
    }
    const avgEarned = Number((earnedSum / assessableDays).toFixed(2));
    const avgScore = bp.weight > 0 ? Number(((avgEarned / bp.weight) * 100).toFixed(2)) : 0;
    return {
      key: bp.key,
      label: bp.label,
      weight: bp.weight,
      earned: avgEarned,
      score: avgScore,
      desc: bp.desc,
      color: bp.color,
      hasData: anyHasData,
    };
  });
  const hasMissingReview = periodDayResults.some((d) => d.hasMissingRequired);
  const avgCoverage =
    periodDayResults.length > 0
      ? periodDayResults.reduce((s, d) => s + d.evidenceCoverage, 0) /
        periodDayResults.length
      : 0;

  const dScore =
    assessableDays > 0
      ? assessableScores.reduce((s, v) => s + v, 0) / assessableDays
      : 0;
  const hScore = computeHistoricalScore(dailyScoreMap, bounds.start, periodType);
  const kWeight = HISTORICAL_WEIGHT_K[periodType];
  const canRank = isUnlocked && assessableDays > 0;
  const rScore = canRank ? computeRankScore(dScore, assessableDays, hScore, kWeight) : null;
  const confidenceLabel = getConfidenceLabel(periodType, assessableDays);

  const isHeld = (u.flaggedLeaderboardSubmissions || []).some(
    (f: any) => f.period === periodType && f.status === "PENDING"
  );

  let standingState: "PRIVATE" | "LOCKED" | "UNLOCKED_INACTIVE" | "MISSING_REVIEW" | "HOLD" | "RANKED";
  if (privacy === "PRIVATE") {
    standingState = "PRIVATE";
  } else if (isHeld) {
    standingState = "HOLD";
  } else if (!isUnlocked) {
    standingState = "LOCKED";
  } else if (periodTrades === 0) {
    standingState = "UNLOCKED_INACTIVE";
  } else if (assessableDays === 0) {
    standingState = "MISSING_REVIEW";
  } else {
    standingState = "RANKED";
  }

  const displayName = isAnon
    ? `Trader #${u.id.slice(0, 4).toUpperCase()}`
    : u.fullName || u.username || "Disciplined Trader";
  const countryInfo = isAnon ? null : extractUserCountry(u);
  const threshold = UNLOCK_THRESHOLDS[periodType];

  // Public payload strictly omits P&L, win rate, profit factor, email, notes, screenshots, broker IDs
  return {
    id: u.id,
    userId: u.id,
    username: isAnon ? null : u.username || null,
    rank: null as number | null,
    name: displayName,
    countryCode: countryInfo?.code || null,
    countryName: countryInfo?.name || null,
    avatarUrl: isAnon
      ? `https://api.dicebear.com/7.x/notionists/svg?seed=${encodeURIComponent(u.id)}&backgroundColor=e2e8f0`
      : u.avatarUrl ||
        `https://api.dicebear.com/7.x/notionists/svg?seed=${encodeURIComponent(displayName)}&backgroundColor=e2e8f0`,
    tier: resolveTier(u),
    disciplineScore: Number(dScore.toFixed(2)),
    rScore,
    rankingScore: rScore !== null ? Number(rScore.toFixed(2)) : null,
    hScore: Number(hScore.toFixed(2)),
    kWeight,
    evidenceCoverage: Number(avgCoverage.toFixed(1)),
    confidenceLabel,
    activeDays: periodActiveDays,
    assessableDays,
    totalTrades: periodTrades,
    lifetimeActiveDays: lifetimeUnlocks[periodType].activeDays,
    lifetimeClosedTrades: lifetimeUnlocks[periodType].closedTrades,
    requiredDays: threshold.activeDays,
    requiredTrades: threshold.closedTrades,
    isUnlocked,
    hasExistingUnlock: Boolean(existingUnlock),
    hasMissingReview,
    standingState,
    leaderboardPrivacy: privacy,
    verificationStatus: isHeld ? "HOLD" : "SELF_REPORTED",
    isEligible: standingState === "RANKED",
    bio: isAnon ? "Anonymous community trader on TradingLekha." : u.bio || "Disciplined community trader on TradingLekha.",
    breakdown,
    isCurrentUser: isSelf,
  };
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const mode = (searchParams.get("mode") || "community").toLowerCase();
    const category = searchParams.get("category") || "unified";
    const forceRefresh = searchParams.get("refresh") === "true";

    const { uiPeriod, periodType, bounds } = normalizePeriodParam(
      searchParams.get("period"),
      searchParams.get("week"),
      searchParams.get("year")
    );

    if (mode === "verified") {
      return NextResponse.json({
        mode: "verified",
        comingSoon: true,
        period: uiPeriod,
        periodType,
        category,
        entries: [],
        currentUser: null,
        sponsor: null,
        lastUpdated: new Date().toISOString(),
      });
    }

    const currentUser = await getUser();
    const poolKey = `v2_bd_${periodType}_${bounds.periodKey}_${category}`;
    const lookbackStart = new Date(
      bounds.start.getTime() - LOOKBACK_DAYS[periodType] * 86400000
    );

    const buildPool = async () => {
      let users: any[];
      let sponsorConfig: any;

      if (!forceRefresh && rawUsersCache && Date.now() - rawUsersCache.timestamp < CACHE_TTL_MS) {
        users = rawUsersCache.users;
        sponsorConfig = rawUsersCache.sponsor;
      } else {
        if (forceRefresh || !rawUsersInFlight) {
          rawUsersInFlight = Promise.all([
            prisma.user.findMany({
              where: {
                isBanned: false,
                leaderboardPrivacy: { in: ["PUBLIC", "ANONYMOUS"] },
                trades: { some: { status: "CLOSED" } },
              },
              select: {
                id: true,
                username: true,
                fullName: true,
                avatarUrl: true,
                publicProfileConfig: true,
                bio: true,
                leaderboardPrivacy: true,
                subscriptions: {
                  where: { status: "active" },
                  orderBy: { createdAt: "desc" },
                  select: { planType: true },
                  take: 1,
                },
                accounts: {
                  select: { id: true, maxDailyDrawdown: true },
                },
                disciplineRules: {
                  select: { id: true },
                },
                leaderboardUnlocks: {
                  select: { periodType: true, unlockedAt: true },
                },
                flaggedLeaderboardSubmissions: {
                  where: { status: "PENDING" },
                  select: { period: true, status: true },
                },
                trades: {
                  where: {
                    status: "CLOSED",
                  },
                  select: {
                    id: true,
                    status: true,
                    accountId: true,
                    symbol: true,
                    side: true,
                    size: true,
                    entryPrice: true,
                    realizedPnl: true,
                    pnl: true,
                    fees: true,
                    followedPlan: true,
                    brokenRuleIds: true,
                    stopLoss: true,
                    hasStop: true,
                    riskAmount: true,
                    entryReason: true,
                    exitReason: true,
                    lessonLearned: true,
                    mistakes: true,
                    emotion: true,
                    setupId: true,
                    setupLegacy: true,
                    strategyId: true,
                    sourceTradeId: true,
                    brokerTradeId: true,
                    tradeMetadata: true,
                    openedAt: true,
                    entryTime: true,
                    closedAt: true,
                    exitTime: true,
                  },
                  orderBy: { closedAt: "desc" },
                  take: 1000,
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
          ])
            .then(([fetchedUsers, fetchedSponsor]) => {
              const res = { users: fetchedUsers, sponsor: fetchedSponsor, timestamp: Date.now() };
              rawUsersCache = res;
              return res;
            })
            .finally(() => {
              rawUsersInFlight = null;
            });
        }
        const raw = await rawUsersInFlight;
        users = raw.users;
        sponsorConfig = raw.sponsor;
      }

      const evaluatedById = new Map<string, any>();
      const evaluated = users.map((u) => {
        const row = evaluateUserForPeriod(u, periodType, bounds, false);
        evaluatedById.set(u.id, row);
        return row;
      });

      // Persist newly unlocked periods asynchronously (only when not already persisted)
      for (const row of evaluated) {
        if (row.isUnlocked && !row.hasExistingUnlock) {
          prisma.leaderboardUnlock
            .upsert({
              where: { userId_periodType: { userId: row.userId, periodType } },
              update: {
                lifetimeActiveDays: row.lifetimeActiveDays,
                lifetimeClosedTrades: row.lifetimeClosedTrades,
              },
              create: {
                userId: row.userId,
                periodType,
                lifetimeActiveDays: row.lifetimeActiveDays,
                lifetimeClosedTrades: row.lifetimeClosedTrades,
              },
            })
            .catch(() => {});
        }
      }

      const rankable = evaluated.filter((e) => e.standingState === "RANKED");
      const allRankedEntries = assignCompetitionRanks(rankable);

      // Clean internal lookback fields before caching
      const sanitizedRanked = allRankedEntries.map(({ rScore: _r, hasExistingUnlock: _heu, ...rest }) => rest);

      const builtPool = {
        allRankedEntries: sanitizedRanked,
        evaluatedById,
        sponsor: sponsorConfig || null,
        timestamp: Date.now(),
      };
      communityPoolCache.set(poolKey, builtPool);
      return builtPool;
    };

    let pool = communityPoolCache.get(poolKey);
    if (forceRefresh || !pool) {
      let inFlight = !forceRefresh ? poolInFlight.get(poolKey) : undefined;
      if (!inFlight) {
        inFlight = buildPool().finally(() => {
          poolInFlight.delete(poolKey);
        });
        poolInFlight.set(poolKey, inFlight);
      }
      pool = await inFlight;
    } else if (Date.now() - pool.timestamp >= CACHE_TTL_MS && !poolInFlight.has(poolKey)) {
      // Stale-while-revalidate: return cached pool immediately and refresh in background
      const bg = buildPool().finally(() => {
        poolInFlight.delete(poolKey);
      });
      poolInFlight.set(poolKey, bg);
      bg.catch(() => {});
    }

    const { allRankedEntries, evaluatedById, sponsor } = pool;

    const eligibleEntries = allRankedEntries
      .slice(0, 99)
      .map((e) => (currentUser?.id === e.userId ? { ...e, isCurrentUser: true } : e));

    let userStanding: any = null;
    if (currentUser) {
      const rankedSelf = allRankedEntries.find((e) => e.userId === currentUser.id);
      if (rankedSelf) {
        userStanding = { ...rankedSelf, isCurrentUser: true };
      } else if (evaluatedById.has(currentUser.id)) {
        const cachedSelf = evaluatedById.get(currentUser.id);
        const { rScore: _r, hasExistingUnlock: _heu, ...rest } = cachedSelf;
        userStanding = { ...rest, isCurrentUser: true };
      } else {
        // Re-evaluate current user directly (supports PRIVATE or 0-trade users)
        const selfRecord = await prisma.user.findUnique({
          where: { id: currentUser.id },
          select: {
            id: true,
            username: true,
            fullName: true,
            avatarUrl: true,
            publicProfileConfig: true,
            bio: true,
            leaderboardPrivacy: true,
            subscriptions: {
              where: { status: "active" },
              orderBy: { createdAt: "desc" },
              select: { planType: true },
              take: 1,
            },
            accounts: { select: { id: true, maxDailyDrawdown: true } },
            disciplineRules: { select: { id: true } },
            leaderboardUnlocks: { select: { periodType: true, unlockedAt: true } },
            flaggedLeaderboardSubmissions: {
              where: { status: "PENDING" },
              select: { period: true, status: true },
            },
            trades: {
              where: { status: "CLOSED" },
              select: {
                id: true,
                status: true,
                accountId: true,
                symbol: true,
                side: true,
                size: true,
                entryPrice: true,
                realizedPnl: true,
                pnl: true,
                fees: true,
                followedPlan: true,
                brokenRuleIds: true,
                stopLoss: true,
                hasStop: true,
                riskAmount: true,
                entryReason: true,
                exitReason: true,
                lessonLearned: true,
                mistakes: true,
                emotion: true,
                setupId: true,
                setupLegacy: true,
                strategyId: true,
                sourceTradeId: true,
                brokerTradeId: true,
                tradeMetadata: true,
                openedAt: true,
                entryTime: true,
                closedAt: true,
                exitTime: true,
              },
              orderBy: { closedAt: "desc" },
              take: 1000,
            },
          },
        });
        if (selfRecord) {
          const selfEval = evaluateUserForPeriod(selfRecord, periodType, bounds, true);
          const { rScore: _r, ...rest } = selfEval;
          userStanding = rest;
        } else {
          const fallbackEval = evaluatedById.get(currentUser.id);
          if (fallbackEval) {
            const { rScore: _r, ...rest } = fallbackEval;
            userStanding = { ...rest, isCurrentUser: true };
          }
        }
      }
    }

    const currentYear = Math.max(LEADERBOARD_START_YEAR, new Date().getUTCFullYear());
    const availableYears: number[] = [];
    for (let y = currentYear; y >= LEADERBOARD_START_YEAR; y--) {
      availableYears.push(y);
    }

    const threshold = UNLOCK_THRESHOLDS[periodType];
    return NextResponse.json({
      mode: "community",
      period: uiPeriod,
      periodType,
      weekKey: bounds.periodKey,
      periodBoundary: {
        timezone: "UTC",
        start: bounds.start.toISOString(),
        end: bounds.end.toISOString(),
        lookbackStart: lookbackStart.toISOString(),
      },
      availableYears,
      category,
      eligibility: {
        minTrades: threshold.closedTrades,
        minActiveDays: threshold.activeDays,
        kWeight: HISTORICAL_WEIGHT_K[periodType],
      },
      entries: eligibleEntries,
      currentUser: userStanding,
      sponsor,
      lastUpdated: new Date(pool.timestamp).toISOString(),
    });
  } catch (error: any) {
    console.error("Leaderboard API error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to load leaderboard" },
      { status: 500 }
    );
  }
}
