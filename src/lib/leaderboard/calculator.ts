import { prisma } from "@/lib/prisma";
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
  SCORE_VERSION,
  scoreUtcDay,
  toUtcDateKey,
  UNLOCK_THRESHOLDS,
} from "./discipline-scorer";

export interface UserDisciplineSnapshotInput {
  userId: string;
  periodType: LeaderboardPeriodType;
  periodKey: string;
  periodStart: Date;
  periodEnd: Date;
  unlockedAt: Date | null;
  validTradeCount: number;
  activeDays: number;
  assessableDays: number;
  rawScore: number;
  dScore: number;
  hScore: number;
  kWeight: number;
  rScore: number | null;
  evidenceCoverage: number;
  confidenceLabel: string;
  hasMissingReview: boolean;
  visibility: string;
  verificationStatus: string;
}

/**
 * Evaluates a single user's lifetime unlocks and period discipline snapshot
 * using the Discipline Leaderboard v2.0 specification.
 */
export async function computeUserDisciplineSnapshot(
  userId: string,
  periodType: LeaderboardPeriodType,
  refDate: Date = new Date(),
  yearOverride?: number
): Promise<UserDisciplineSnapshotInput | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      isBanned: true,
      isVerifiedTrader: true,
      leaderboardPrivacy: true,
      accounts: {
        select: { id: true, maxDailyDrawdown: true },
      },
      disciplineRules: {
        select: { id: true },
      },
      leaderboardUnlocks: {
        select: { periodType: true, unlockedAt: true },
      },
    },
  });

  if (!user || user.isBanned) return null;

  const bounds = getUtcPeriodBounds(periodType, refDate, yearOverride);
  const visibility =
    user.leaderboardPrivacy === "PUBLIC" || user.leaderboardPrivacy === "ANONYMOUS"
      ? user.leaderboardPrivacy
      : "PRIVATE";

  // Fetch all closed trades for lifetime unlock + 365-day lookback + current period
  const rawTrades = await prisma.trade.findMany({
    where: {
      userId,
      status: "CLOSED",
    },
    select: {
      id: true,
      accountId: true,
      symbol: true,
      side: true,
      size: true,
      entryPrice: true,
      realizedPnl: true,
      pnl: true,
      fees: true,
      stopLoss: true,
      hasStop: true,
      riskAmount: true,
      followedPlan: true,
      brokenRuleIds: true,
      entryReason: true,
      exitReason: true,
      lessonLearned: true,
      mistakes: true,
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
    orderBy: { closedAt: "asc" },
  });

  const { logicalTrades, likelyDuplicateCount, impossibleTimestampCount } =
    deduplicateAndGroupTrades(rawTrades);

  // Flag suspicious patterns for admin review (never auto-accuse)
  if (likelyDuplicateCount > 0 || impossibleTimestampCount > 0) {
    const reasons: string[] = [];
    if (likelyDuplicateCount > 0) reasons.push(`${likelyDuplicateCount} likely duplicate trade(s)`);
    if (impossibleTimestampCount > 0) reasons.push(`${impossibleTimestampCount} impossible timestamp(s)`);
    const existingFlag = await prisma.leaderboardFlaggedUser.findFirst({
      where: { userId, period: periodType, status: "PENDING" },
    });
    if (!existingFlag) {
      await prisma.leaderboardFlaggedUser.create({
        data: {
          userId,
          period: periodType,
          reason: `Auto-flagged for review: ${reasons.join(", ")}`,
          status: "PENDING",
        },
      });
    }
  }

  // 1. Evaluate & persist one-time lifetime unlocks per period
  const lifetimeUnlocks = evaluateLifetimeUnlocks(logicalTrades);
  const existingUnlockMap = new Map<string, Date>(
    user.leaderboardUnlocks.map((u) => [u.periodType, u.unlockedAt])
  );

  for (const pt of ["weekly", "monthly", "yearly"] as LeaderboardPeriodType[]) {
    const evalUnlock = lifetimeUnlocks[pt];
    if (evalUnlock.unlocked && !existingUnlockMap.has(pt)) {
      const saved = await prisma.leaderboardUnlock.upsert({
        where: { userId_periodType: { userId, periodType: pt } },
        update: {
          lifetimeActiveDays: evalUnlock.activeDays,
          lifetimeClosedTrades: evalUnlock.closedTrades,
        },
        create: {
          userId,
          periodType: pt,
          lifetimeActiveDays: evalUnlock.activeDays,
          lifetimeClosedTrades: evalUnlock.closedTrades,
        },
      });
      existingUnlockMap.set(pt, saved.unlockedAt);
    }
  }

  const unlockedAt = existingUnlockMap.get(periodType) || null;

  // 2. Group all logical trades by UTC close date
  const tradesByUtcDate = new Map<string, any[]>();
  for (const t of logicalTrades) {
    const closeDate = getActualCloseDate(t);
    if (!closeDate) continue;
    const key = toUtcDateKey(closeDate);
    const arr = tradesByUtcDate.get(key) || [];
    arr.push(t);
    tradesByUtcDate.set(key, arr);
  }

  const accountsById = new Map<string, { maxDailyDrawdown?: number | null }>(
    user.accounts.map((a) => [
      a.id,
      { maxDailyDrawdown: a.maxDailyDrawdown ? Number(a.maxDailyDrawdown) : null },
    ])
  );
  const hasUserRules = user.disciplineRules.length > 0;

  // 3. Score every UTC day (both historical lookback and current period)
  const dailyScoreMap = new Map<string, number>();
  const periodDayResults: ReturnType<typeof scoreUtcDay>[] = [];
  let periodTradeCount = 0;
  let periodActiveDays = 0;

  const startMs = bounds.start.getTime();
  const endMs = bounds.end.getTime();

  for (const [dateKey, dayTrades] of tradesByUtcDate.entries()) {
    const dayRes = scoreUtcDay(dateKey, dayTrades, accountsById, hasUserRules);
    if (dayRes.assessable && dayRes.dailyScore !== null) {
      dailyScoreMap.set(dateKey, dayRes.dailyScore);
    }
    const dayMs = new Date(`${dateKey}T00:00:00.000Z`).getTime();
    if (dayMs >= startMs && dayMs <= endMs) {
      periodActiveDays++;
      periodTradeCount += dayTrades.length;
      periodDayResults.push(dayRes);
    }
  }

  const assessableDayScores = periodDayResults
    .filter((d) => d.assessable && d.dailyScore !== null)
    .map((d) => d.dailyScore as number);
  const assessableDays = assessableDayScores.length;
  const hasMissingReview = periodDayResults.some((d) => d.hasMissingRequired);
  const avgCoverage =
    periodDayResults.length > 0
      ? periodDayResults.reduce((s, d) => s + d.evidenceCoverage, 0) /
        periodDayResults.length
      : 0;

  // D = equal-weight average of assessable daily scores
  const dScore =
    assessableDays > 0
      ? assessableDayScores.reduce((s, v) => s + v, 0) / assessableDays
      : 0;

  // H = historical score before periodStart (frozen at periodStart)
  const hScore = computeHistoricalScore(dailyScoreMap, bounds.start, periodType);
  const kWeight = HISTORICAL_WEIGHT_K[periodType];

  // R = (D * n + H * k) / (n + k) — only computed if unlocked & >= 1 assessable day & no unresolved missing review
  const canRank = Boolean(unlockedAt) && assessableDays > 0 && !hasMissingReview;
  const rScore = canRank ? computeRankScore(dScore, assessableDays, hScore, kWeight) : null;
  const confidenceLabel = getConfidenceLabel(periodType, assessableDays);

  // Check if user has an active moderation HOLD
  const activeHold = await prisma.leaderboardFlaggedUser.findFirst({
    where: { userId, period: periodType, status: "PENDING" },
  });
  const verificationStatus = activeHold
    ? "HOLD"
    : user.isVerifiedTrader
    ? "VERIFIED"
    : "SELF_REPORTED";

  return {
    userId,
    periodType,
    periodKey: bounds.periodKey,
    periodStart: bounds.start,
    periodEnd: bounds.end,
    unlockedAt,
    validTradeCount: periodTradeCount,
    activeDays: periodActiveDays,
    assessableDays,
    rawScore: dScore,
    dScore,
    hScore,
    kWeight,
    rScore,
    evidenceCoverage: avgCoverage,
    confidenceLabel,
    hasMissingReview,
    visibility,
    verificationStatus,
  };
}

/**
 * Recomputes and persists DisciplineLeaderboardSnapshot for all users for a given period,
 * assigning standard competition ranks (1, 1, 3) without profit/volume tie-breakers.
 */
export async function recomputeLeaderboardForPeriod(
  periodType: LeaderboardPeriodType,
  refDate: Date = new Date(),
  yearOverride?: number
) {
  const bounds = getUtcPeriodBounds(periodType, refDate, yearOverride);

  // All non-banned users across ALL plans (Essential, Pro, Premium) are eligible!
  const users = await prisma.user.findMany({
    where: { isBanned: false },
    select: { id: true },
  });

  const snapshots = (
    await Promise.all(
      users.map(async (u) => {
        try {
          return await computeUserDisciplineSnapshot(u.id, periodType, refDate, yearOverride);
        } catch (err) {
          console.error(`Error computing discipline snapshot for ${u.id}:`, err);
          return null;
        }
      })
    )
  ).filter((s): s is UserDisciplineSnapshotInput => s !== null);

  // Only rank PUBLIC/ANONYMOUS users who are unlocked, not on HOLD, have no missing review, and have rScore != null
  const rankable = snapshots.filter(
    (s) =>
      s.visibility !== "PRIVATE" &&
      s.verificationStatus !== "HOLD" &&
      s.rScore !== null &&
      !s.hasMissingReview
  );
  const ranked = assignCompetitionRanks(rankable);
  const rankByUserId = new Map<string, number | null>(
    ranked.map((r) => [r.userId, r.rank])
  );

  for (const snap of snapshots) {
    const existing = await prisma.disciplineLeaderboardSnapshot.findUnique({
      where: {
        userId_periodType_periodKey: {
          userId: snap.userId,
          periodType: snap.periodType,
          periodKey: snap.periodKey,
        },
      },
      select: { isFrozen: true, scoreVersion: true },
    });

    // Respect frozen snapshots unless opt-out (visibility -> PRIVATE)
    if (existing?.isFrozen && snap.visibility !== "PRIVATE") {
      continue;
    }

    const assignedRank = rankByUserId.get(snap.userId) ?? null;

    await prisma.disciplineLeaderboardSnapshot.upsert({
      where: {
        userId_periodType_periodKey: {
          userId: snap.userId,
          periodType: snap.periodType,
          periodKey: snap.periodKey,
        },
      },
      update: {
        unlockedAt: snap.unlockedAt,
        validTradeCount: snap.validTradeCount,
        activeDays: snap.activeDays,
        assessableDays: snap.assessableDays,
        rawScore: snap.rawScore,
        dScore: snap.dScore,
        hScore: snap.hScore,
        kWeight: snap.kWeight,
        rScore: snap.rScore ?? 0,
        rank: assignedRank,
        evidenceCoverage: snap.evidenceCoverage,
        confidenceLabel: snap.confidenceLabel,
        hasMissingReview: snap.hasMissingReview,
        visibility: snap.visibility,
        verificationStatus: snap.verificationStatus,
        snapshotAt: new Date(),
      },
      create: {
        userId: snap.userId,
        periodType: snap.periodType,
        periodKey: snap.periodKey,
        periodStart: bounds.start,
        periodEnd: bounds.end,
        unlockedAt: snap.unlockedAt,
        validTradeCount: snap.validTradeCount,
        activeDays: snap.activeDays,
        assessableDays: snap.assessableDays,
        rawScore: snap.rawScore,
        dScore: snap.dScore,
        hScore: snap.hScore,
        kWeight: snap.kWeight,
        rScore: snap.rScore ?? 0,
        rank: assignedRank,
        evidenceCoverage: snap.evidenceCoverage,
        confidenceLabel: snap.confidenceLabel,
        hasMissingReview: snap.hasMissingReview,
        scoreVersion: SCORE_VERSION,
        visibility: snap.visibility,
        verificationStatus: snap.verificationStatus,
      },
    });
  }

  return ranked;
}

/**
 * Idempotent per-user recomputation triggered on trade create/edit/delete/import/review.
 * Respects frozen closed periods (only live periods recalculate automatically).
 */
export async function recomputeUserLeaderboard(userId: string): Promise<void> {
  const periods: LeaderboardPeriodType[] = ["weekly", "monthly", "yearly"];
  const now = new Date();

  for (const periodType of periods) {
    try {
      const snap = await computeUserDisciplineSnapshot(userId, periodType, now);
      if (!snap) continue;

      const existing = await prisma.disciplineLeaderboardSnapshot.findUnique({
        where: {
          userId_periodType_periodKey: {
            userId,
            periodType: snap.periodType,
            periodKey: snap.periodKey,
          },
        },
        select: { isFrozen: true },
      });

      if (existing?.isFrozen) continue;

      await prisma.disciplineLeaderboardSnapshot.upsert({
        where: {
          userId_periodType_periodKey: {
            userId,
            periodType: snap.periodType,
            periodKey: snap.periodKey,
          },
        },
        update: {
          unlockedAt: snap.unlockedAt,
          validTradeCount: snap.validTradeCount,
          activeDays: snap.activeDays,
          assessableDays: snap.assessableDays,
          rawScore: snap.rawScore,
          dScore: snap.dScore,
          hScore: snap.hScore,
          kWeight: snap.kWeight,
          rScore: snap.rScore ?? 0,
          evidenceCoverage: snap.evidenceCoverage,
          confidenceLabel: snap.confidenceLabel,
          hasMissingReview: snap.hasMissingReview,
          visibility: snap.visibility,
          verificationStatus: snap.verificationStatus,
          snapshotAt: new Date(),
        },
        create: {
          userId,
          periodType: snap.periodType,
          periodKey: snap.periodKey,
          periodStart: snap.periodStart,
          periodEnd: snap.periodEnd,
          unlockedAt: snap.unlockedAt,
          validTradeCount: snap.validTradeCount,
          activeDays: snap.activeDays,
          assessableDays: snap.assessableDays,
          rawScore: snap.rawScore,
          dScore: snap.dScore,
          hScore: snap.hScore,
          kWeight: snap.kWeight,
          rScore: snap.rScore ?? 0,
          rank: null,
          evidenceCoverage: snap.evidenceCoverage,
          confidenceLabel: snap.confidenceLabel,
          hasMissingReview: snap.hasMissingReview,
          scoreVersion: SCORE_VERSION,
          visibility: snap.visibility,
          verificationStatus: snap.verificationStatus,
        },
      });
    } catch (err) {
      console.error(`Failed to recompute discipline snapshot for ${userId} (${periodType}):`, err);
    }
  }
}

export { UNLOCK_THRESHOLDS };
