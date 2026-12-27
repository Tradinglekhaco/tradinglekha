import { calculateDisciplineEngine } from "../discipline-engine.ts";

export type LeaderboardPeriodType = "weekly" | "monthly" | "yearly";

export type RuleStatus = "PASS" | "FAIL" | "MISSING" | "NOT_APPLICABLE";

export type ConfidenceLabel = "Limited" | "Moderate" | "Established";

export const UNLOCK_THRESHOLDS: Record<
  LeaderboardPeriodType,
  { activeDays: number; closedTrades: number }
> = {
  weekly: { activeDays: 3, closedTrades: 3 },
  monthly: { activeDays: 5, closedTrades: 7 },
  yearly: { activeDays: 15, closedTrades: 15 },
};

export const HISTORICAL_WEIGHT_K: Record<LeaderboardPeriodType, number> = {
  weekly: 3,
  monthly: 5,
  yearly: 15,
};

export const LOOKBACK_DAYS: Record<LeaderboardPeriodType, number> = {
  weekly: 90,
  monthly: 90,
  yearly: 365,
};

export const NEUTRAL_PRIOR = 75;
export const SCORE_VERSION = 2;

export interface UtcPeriodBounds {
  periodType: LeaderboardPeriodType;
  periodKey: string;
  start: Date;
  end: Date;
}

export function getUtcPeriodBounds(
  periodType: LeaderboardPeriodType,
  refDate: Date = new Date(),
  yearOverride?: number
): UtcPeriodBounds {
  if (periodType === "weekly") {
    const d = new Date(
      Date.UTC(refDate.getUTCFullYear(), refDate.getUTCMonth(), refDate.getUTCDate())
    );
    const day = d.getUTCDay();
    const diffToMonday = (day === 0 ? -6 : 1) - day;
    const start = new Date(d);
    start.setUTCDate(d.getUTCDate() + diffToMonday);
    start.setUTCHours(0, 0, 0, 0);

    const end = new Date(start);
    end.setUTCDate(start.getUTCDate() + 6);
    end.setUTCHours(23, 59, 59, 999);

    return {
      periodType,
      periodKey: start.toISOString().split("T")[0],
      start,
      end,
    };
  }

  if (periodType === "monthly") {
    const y = refDate.getUTCFullYear();
    const m = refDate.getUTCMonth();
    const start = new Date(Date.UTC(y, m, 1, 0, 0, 0, 0));
    const end = new Date(Date.UTC(y, m + 1, 0, 23, 59, 59, 999));
    return {
      periodType,
      periodKey: `${y}-${String(m + 1).padStart(2, "0")}`,
      start,
      end,
    };
  }

  const targetYear = yearOverride ?? refDate.getUTCFullYear();
  const start = new Date(Date.UTC(targetYear, 0, 1, 0, 0, 0, 0));
  const end = new Date(Date.UTC(targetYear, 11, 31, 23, 59, 59, 999));
  return {
    periodType: "yearly",
    periodKey: String(targetYear),
    start,
    end,
  };
}

export function getActualCloseDate(trade: any): Date | null {
  if (String(trade?.status || "").toUpperCase() !== "CLOSED") return null;
  const raw = trade.closedAt || trade.exitTime;
  if (!raw) return null;
  const d = new Date(raw);
  if (isNaN(d.getTime())) return null;
  return d;
}

export function toUtcDateKey(date: Date): string {
  return date.toISOString().split("T")[0];
}

export interface LogicalTradeGroupResult {
  logicalTrades: any[];
  duplicateIdsRemoved: number;
  likelyDuplicateCount: number;
  impossibleTimestampCount: number;
}

/**
 * Validates closed trades, deduplicates by (accountId, sourceTradeId/brokerTradeId),
 * flags likely duplicates by fingerprint when ID is missing, and groups split fills
 * sharing a position/order ID into one logical closed trade.
 */
export function deduplicateAndGroupTrades(
  trades: any[],
  now: Date = new Date()
): LogicalTradeGroupResult {
  const seenSourceKeys = new Set<string>();
  const seenFingerprints = new Set<string>();
  const orderGroups = new Map<string, any[]>();
  const ungrouped: any[] = [];

  let duplicateIdsRemoved = 0;
  let likelyDuplicateCount = 0;
  let impossibleTimestampCount = 0;

  const maxFutureMs = now.getTime() + 5 * 60 * 1000;

  for (const t of trades) {
    const closeDate = getActualCloseDate(t);
    if (!closeDate) continue;

    // Impossible timestamp check: future close or close before open
    if (closeDate.getTime() > maxFutureMs) {
      impossibleTimestampCount++;
      continue;
    }
    const openRaw = t.entryTime || t.openedAt;
    if (openRaw) {
      const openDate = new Date(openRaw);
      if (!isNaN(openDate.getTime()) && closeDate.getTime() < openDate.getTime()) {
        impossibleTimestampCount++;
        continue;
      }
    }

    const accKey = t.accountId || "default";
    const extId = t.sourceTradeId || t.brokerTradeId;
    if (extId) {
      const sourceKey = `${accKey}::${String(extId).trim()}`;
      if (seenSourceKeys.has(sourceKey)) {
        duplicateIdsRemoved++;
        continue;
      }
      seenSourceKeys.add(sourceKey);
    } else {
      const fp = [
        accKey,
        String(t.symbol || "").toUpperCase().trim(),
        closeDate.toISOString(),
        String(t.side || "").toUpperCase().trim(),
        Number(t.size || 0).toFixed(6),
        Number(t.entryPrice || 0).toFixed(6),
      ].join("|");
      if (seenFingerprints.has(fp)) {
        likelyDuplicateCount++;
      }
      seenFingerprints.add(fp);
    }

    const meta =
      t.tradeMetadata && typeof t.tradeMetadata === "object" ? t.tradeMetadata : {};
    const groupId = meta.positionId || meta.orderId || meta.logicalTradeId;
    if (groupId) {
      const gk = `${accKey}::${String(t.symbol || "").toUpperCase()}::${String(groupId)}`;
      const arr = orderGroups.get(gk) || [];
      arr.push(t);
      orderGroups.set(gk, arr);
    } else {
      ungrouped.push(t);
    }
  }

  const logicalTrades: any[] = [...ungrouped];
  for (const fills of orderGroups.values()) {
    if (fills.length === 1) {
      logicalTrades.push(fills[0]);
      continue;
    }
    // Merge split fills into a single logical closed trade using the latest close timestamp
    const sorted = [...fills].sort((a, b) => {
      const ca = getActualCloseDate(a)?.getTime() || 0;
      const cb = getActualCloseDate(b)?.getTime() || 0;
      return ca - cb;
    });
    const last = sorted[sorted.length - 1];
    const totalPnl = sorted.reduce(
      (s, f) => s + Number(f.realizedPnl ?? f.pnl ?? 0) - Number(f.fees ?? 0),
      0
    );
    logicalTrades.push({
      ...last,
      realizedPnl: totalPnl,
      fees: 0,
      followedPlan: sorted.every((f) => f.followedPlan !== false)
        ? sorted.some((f) => f.followedPlan === true)
          ? true
          : null
        : false,
      brokenRuleIds: Array.from(
        new Set(sorted.flatMap((f) => (Array.isArray(f.brokenRuleIds) ? f.brokenRuleIds : [])))
      ),
    });
  }

  return {
    logicalTrades,
    duplicateIdsRemoved,
    likelyDuplicateCount,
    impossibleTimestampCount,
  };
}

export interface RuleEval {
  rule: string;
  status: RuleStatus;
  earned: number;
  total: number;
}

export function evaluateTradeRules(trade: any, hasUserRules: boolean): RuleEval[] {
  const results: RuleEval[] = [];

  // 1. Checklist (followedPlan)
  if (trade.followedPlan === true) {
    results.push({ rule: "checklist", status: "PASS", earned: 1, total: 1 });
  } else if (trade.followedPlan === false) {
    results.push({ rule: "checklist", status: "FAIL", earned: 0, total: 1 });
  } else {
    results.push({ rule: "checklist", status: "MISSING", earned: 0, total: 1 });
  }

  // 2. Risk limit (stop loss + per-trade risk adherence)
  const risk = Number(trade.riskAmount || 0);
  const hasStop =
    (trade.stopLoss !== null &&
      trade.stopLoss !== undefined &&
      Number(trade.stopLoss) > 0) ||
    trade.hasStop === true;
  const netPnl = Number(trade.realizedPnl ?? trade.pnl ?? 0);

  if (!hasStop && risk <= 0) {
    results.push({ rule: "riskLimit", status: "MISSING", earned: 0, total: 1 });
  } else {
    const withinRisk =
      netPnl >= 0 || (risk > 0 && Math.abs(netPnl) <= risk * 1.15);
    if (hasStop && (risk <= 0 || withinRisk)) {
      results.push({ rule: "riskLimit", status: "PASS", earned: 1, total: 1 });
    } else {
      results.push({ rule: "riskLimit", status: "FAIL", earned: 0, total: 1 });
    }
  }

  // 3. Planned setup
  const hasSetup = Boolean(
    trade.setupId || trade.setupLegacy || trade.strategyId || trade.strategy?.name
  );
  results.push({
    rule: "plannedSetup",
    status: hasSetup ? "PASS" : "MISSING",
    earned: hasSetup ? 1 : 0,
    total: 1,
  });

  // 4. Execution rules
  const broken = Array.isArray(trade.brokenRuleIds) ? trade.brokenRuleIds : [];
  if (broken.length > 0) {
    results.push({ rule: "executionRules", status: "FAIL", earned: 0, total: 1 });
  } else if (trade.followedPlan === true) {
    results.push({ rule: "executionRules", status: "PASS", earned: 1, total: 1 });
  } else if (trade.followedPlan === false) {
    results.push({ rule: "executionRules", status: "FAIL", earned: 0, total: 1 });
  } else if (!hasUserRules) {
    results.push({
      rule: "executionRules",
      status: "NOT_APPLICABLE",
      earned: 0,
      total: 0,
    });
  } else {
    results.push({ rule: "executionRules", status: "MISSING", earned: 0, total: 1 });
  }

  // 5. Post-trade review
  const hasEntry =
    typeof trade.entryReason === "string" && trade.entryReason.trim().length > 2;
  const hasExit =
    typeof trade.exitReason === "string" && trade.exitReason.trim().length > 2;
  const hasLesson =
    (typeof trade.lessonLearned === "string" &&
      trade.lessonLearned.trim().length > 2) ||
    (Array.isArray(trade.mistakes) && trade.mistakes.length > 0);

  if (!hasEntry && !hasExit && !hasLesson) {
    results.push({ rule: "review", status: "MISSING", earned: 0, total: 1 });
  } else if (hasEntry && hasExit && hasLesson) {
    results.push({ rule: "review", status: "PASS", earned: 1, total: 1 });
  } else {
    results.push({ rule: "review", status: "FAIL", earned: 0, total: 1 });
  }

  return results;
}

export interface DayPillarScore {
  key: string;
  label: string;
  weight: number;
  earned: number;
  score: number;
  desc: string;
  color: string;
  hasData: boolean;
}

export interface DayScoreResult {
  dateKey: string;
  assessable: boolean;
  dailyScore: number | null; // 0..100 or null if Pending
  tradeCount: number;
  hasMissingRequired: boolean;
  evidenceCoverage: number; // % of applicable rules that are PASS or FAIL (not MISSING)
  rawPillars?: DayPillarScore[];
}

export function scoreUtcDay(
  dateKey: string,
  dayTrades: any[],
  accountsById: Map<string, { maxDailyDrawdown?: number | null }>,
  hasUserRules: boolean
): DayScoreResult {
  if (dayTrades.length === 0) {
    return {
      dateKey,
      assessable: false,
      dailyScore: null,
      tradeCount: 0,
      hasMissingRequired: false,
      evidenceCoverage: 0,
    };
  }

  let tradeEarnedSum = 0;
  let tradeTotalSum = 0;
  let evidenceProvided = 0;
  let applicableCount = 0;
  let hasMissingRequired = false;

  for (const trade of dayTrades) {
    const evals = evaluateTradeRules(trade, hasUserRules);
    let tEarned = 0;
    let tTotal = 0;
    for (const ev of evals) {
      if (ev.status === "NOT_APPLICABLE") continue;
      applicableCount++;
      tTotal += ev.total;
      tEarned += ev.earned;
      if (ev.status === "PASS" || ev.status === "FAIL") {
        evidenceProvided++;
      } else if (ev.status === "MISSING") {
        hasMissingRequired = true;
      }
    }
    if (tTotal > 0) {
      tradeEarnedSum += tEarned;
      tradeTotalSum += tTotal;
    }
    if (typeof trade.emotion === "string" && trade.emotion.trim().length > 0) {
      evidenceProvided++;
    }
  }

  // Average trade-level rules within the day first (so 50 trades don't outweigh day-level rules)
  const avgTradeEarned = tradeTotalSum > 0 ? tradeEarnedSum / dayTrades.length : 0;
  const avgTradeTotal = tradeTotalSum > 0 ? tradeTotalSum / dayTrades.length : 0;

  // Day-level rule: daily loss limit (counted once per day if configured on any account used)
  let dayRuleEarned = 0;
  let dayRuleTotal = 0;
  let maxDailyDrawdown = 0;
  let dayNetPnl = 0;
  const seenAccounts = new Set<string>();

  for (const t of dayTrades) {
    dayNetPnl += Number(t.realizedPnl ?? t.pnl ?? 0) - Number(t.fees ?? 0);
    if (t.accountId && !seenAccounts.has(t.accountId)) {
      seenAccounts.add(t.accountId);
      const acc = accountsById.get(t.accountId);
      if (acc && Number(acc.maxDailyDrawdown || 0) > 0) {
        maxDailyDrawdown += Number(acc.maxDailyDrawdown);
      }
    }
  }

  if (maxDailyDrawdown > 0) {
    dayRuleTotal = 1;
    applicableCount++;
    evidenceProvided++;
    if (dayNetPnl >= -maxDailyDrawdown) {
      dayRuleEarned = 1;
    }
  }

  // If zero evidence was provided at all on this day (all applicable rules are MISSING), day is Pending
  if (evidenceProvided === 0) {
    return {
      dateKey,
      assessable: false,
      dailyScore: null,
      tradeCount: dayTrades.length,
      hasMissingRequired: true,
      evidenceCoverage: 0,
    };
  }

  const engineResult = calculateDisciplineEngine(dayTrades);
  const dailyScore = engineResult.rawDisciplineScore;
  const rawPillars: DayPillarScore[] = engineResult.pillars.map((p) => {
    if (p.key === "journaling") {
      return {
        ...p,
        earned: engineResult.rawJournalPoints,
        score: engineResult.rawJournalScore,
        hasData: Boolean(p.hasData),
      };
    }
    if (p.key === "psychology") {
      return {
        ...p,
        earned: engineResult.rawPsychologyPoints,
        score: engineResult.rawPsychologyScore,
        hasData: Boolean(p.hasData),
      };
    }
    return { ...p, hasData: Boolean(p.hasData) };
  });
  const evidenceCoverage =
    applicableCount > 0 ? (evidenceProvided / applicableCount) * 100 : 0;

  return {
    dateKey,
    assessable: dailyScore !== null,
    dailyScore,
    tradeCount: dayTrades.length,
    hasMissingRequired,
    evidenceCoverage,
    rawPillars,
  };
}

export function computeHistoricalScore(
  dailyScoresByDate: Map<string, number>,
  periodStartUtc: Date,
  periodType: LeaderboardPeriodType
): number {
  const k = HISTORICAL_WEIGHT_K[periodType];
  const lookbackDays = LOOKBACK_DAYS[periodType];

  const windowEndMs = periodStartUtc.getTime();
  const windowStartMs = windowEndMs - lookbackDays * 86400000;

  const historicalScores: number[] = [];
  for (const [dateKey, score] of dailyScoresByDate.entries()) {
    const ms = new Date(`${dateKey}T00:00:00.000Z`).getTime();
    if (!isNaN(ms) && ms >= windowStartMs && ms < windowEndMs) {
      historicalScores.push(score);
    }
  }

  if (historicalScores.length === 0) {
    return NEUTRAL_PRIOR;
  }

  const sum = historicalScores.reduce((a, b) => a + b, 0);
  if (historicalScores.length < k) {
    return (sum + (k - historicalScores.length) * NEUTRAL_PRIOR) / k;
  }
  return sum / historicalScores.length;
}

export function computeRankScore(
  dScore: number,
  assessableDays: number,
  hScore: number,
  kWeight: number
): number | null {
  if (assessableDays <= 0) return null;
  return (dScore * assessableDays + hScore * kWeight) / (assessableDays + kWeight);
}

export function getConfidenceLabel(
  periodType: LeaderboardPeriodType,
  assessableDays: number
): ConfidenceLabel {
  if (periodType === "weekly") {
    if (assessableDays <= 1) return "Limited";
    if (assessableDays === 2) return "Moderate";
    return "Established";
  }
  if (periodType === "monthly") {
    if (assessableDays <= 2) return "Limited";
    if (assessableDays <= 4) return "Moderate";
    return "Established";
  }
  if (assessableDays <= 4) return "Limited";
  if (assessableDays <= 14) return "Moderate";
  return "Established";
}

export function assignCompetitionRanks<T extends { rScore: number | null }>(
  items: T[]
): Array<T & { rank: number | null }> {
  const rankable = items
    .filter((i) => i.rScore !== null && !isNaN(i.rScore))
    .sort((a, b) => (b.rScore as number) - (a.rScore as number));

  let currentRank = 1;
  return rankable.map((item, idx) => {
    if (idx > 0) {
      const prev = rankable[idx - 1];
      if (Math.abs((item.rScore as number) - (prev.rScore as number)) >= 1e-9) {
        currentRank = idx + 1;
      }
    }
    return { ...item, rank: currentRank };
  });
}

export function evaluateLifetimeUnlocks(
  logicalTrades: any[]
): Record<
  LeaderboardPeriodType,
  { unlocked: boolean; activeDays: number; closedTrades: number }
> {
  const distinctDays = new Set<string>();
  for (const t of logicalTrades) {
    const closeDate = getActualCloseDate(t);
    if (closeDate) {
      distinctDays.add(toUtcDateKey(closeDate));
    }
  }
  const activeDays = distinctDays.size;
  const closedTrades = logicalTrades.length;

  return {
    weekly: {
      unlocked:
        activeDays >= UNLOCK_THRESHOLDS.weekly.activeDays &&
        closedTrades >= UNLOCK_THRESHOLDS.weekly.closedTrades,
      activeDays,
      closedTrades,
    },
    monthly: {
      unlocked:
        activeDays >= UNLOCK_THRESHOLDS.monthly.activeDays &&
        closedTrades >= UNLOCK_THRESHOLDS.monthly.closedTrades,
      activeDays,
      closedTrades,
    },
    yearly: {
      unlocked:
        activeDays >= UNLOCK_THRESHOLDS.yearly.activeDays &&
        closedTrades >= UNLOCK_THRESHOLDS.yearly.closedTrades,
      activeDays,
      closedTrades,
    },
  };
}
