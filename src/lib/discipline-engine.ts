export interface DisciplinePillarResult {
  key: string;
  label: string;
  weight: number;
  earned: number;
  score: number;
  desc: string;
  color: string;
  hasData?: boolean;
}

export interface DisciplineEngineResult {
  disciplineScore: number;
  strategyPoints: number;
  strategyScore: number;
  riskPoints: number;
  riskScore: number;
  stopLossPoints: number;
  stopLossScore: number;
  noOvertradingPoints: number;
  noOvertradingScore: number;
  psychologyPoints: number;
  psychologyScore: number;
  rawPsychologyPoints: number;
  rawPsychologyScore: number;
  journalPoints: number;
  journalScore: number;
  rawJournalPoints: number;
  rawJournalScore: number;
  rulesScore: number;
  consistencyScore: number;
  improvementScore: number;
  uniqueDays: number;
  isEligible: boolean;
  daysSinceLastTrade: number;
  decayFactor: number;
  rawDisciplineScore: number;
  pillars: DisciplinePillarResult[];
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

export interface DataConfidenceResult {
  confidenceScore: number;
  confidenceWeight: number;
  dataConfidence: "established" | "provisional";
  rankingScore: number;
}

/**
 * Harmonic-mean data confidence formulation:
 *   T = min(1, totalTrades / targetTrades)
 *   D = min(1, activeDays / targetDays)
 *   confidenceWeight = (2 * T * D) / (T + D)
 *
 * Prevents 1-day CSV dumps / trade spamming (high T, low D -> low confidence)
 * without double-penalizing low-discipline users who have sufficient activity.
 */
export function calculateDataConfidence(
  trades: any[],
  engine: Pick<DisciplineEngineResult, "disciplineScore" | "uniqueDays" | "pillars">,
  period: "daily" | "weekly" | "monthly" | "yearly" | "allTime"
): DataConfidenceResult {
  const isLongHorizon = period === "yearly" || period === "allTime";
  const targetTrades = period === "weekly" ? 8 : isLongHorizon ? 30 : 15;
  const targetDays = period === "weekly" ? 3 : isLongHorizon ? 15 : 8;

  const tradeFactor = Math.min(1, trades.length / targetTrades);
  const dayFactor = Math.min(1, engine.uniqueDays / targetDays);

  const confidenceWeight =
    tradeFactor + dayFactor > 0
      ? Math.max(0, Math.min(1, (2 * tradeFactor * dayFactor) / (tradeFactor + dayFactor)))
      : 0;
  const confidenceScore = Math.round(confidenceWeight * 100);
  const dataConfidence: "established" | "provisional" =
    confidenceScore >= 65 ? "established" : "provisional";
  const rankingScore = round1(65 * (1 - confidenceWeight) + engine.disciplineScore * confidenceWeight);

  return {
    confidenceScore,
    confidenceWeight: round1(confidenceWeight),
    dataConfidence,
    rankingScore,
  };
}

/**
 * Shared 6-pillar float discipline score engine (1 decimal place, max 100.0):
 * 01. Daily Checklist (20)
 * 02. Risk Management (25)
 * 03. Trading Rules (20)
 * 04. Journaling Consistency (15)
 * 05. Trade Review (10)
 * 06. Commitment Tracking (10)
 */
export function calculateDisciplineEngine(trades: any[], rules: any[] = []): DisciplineEngineResult {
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
      rawPsychologyPoints: 0,
      rawPsychologyScore: 0,
      journalPoints: 0,
      journalScore: 0,
      rawJournalPoints: 0,
      rawJournalScore: 0,
      rulesScore: 0,
      consistencyScore: 0,
      improvementScore: 0,
      uniqueDays: 0,
      isEligible: false,
      daysSinceLastTrade: 0,
      decayFactor: 1,
      rawDisciplineScore: 0,
      pillars: [
        { key: "strategy", label: "Daily Checklist", weight: 20, earned: 0, score: 0, desc: "Market analysis, entry conditions, risk calculated, stop loss planned & trading plan ready.", color: "#10b981", hasData: false },
        { key: "risk", label: "Risk Management", weight: 25, earned: 0, score: 0, desc: "Per-trade risk limit, daily loss limit, planned stop loss & position sizing.", color: "#06b6d4", hasData: false },
        { key: "noOvertrading", label: "Trading Rules", weight: 20, earned: 0, score: 0, desc: "Max trade limit followed, valid playbook setups & unplanned trades avoided.", color: "#8b5cf6", hasData: false },
        { key: "journaling", label: "Journaling Consistency", weight: 15, earned: 0, score: 0, desc: "Journal maintained on trading days with complete required trade details.", color: "#84cc16", hasData: false },
        { key: "stopLoss", label: "Trade Review", weight: 10, earned: 0, score: 0, desc: "Entry & exit reasons reviewed with mistakes or lessons identified.", color: "#f59e0b", hasData: false },
        { key: "psychology", label: "Commitment Tracking", weight: 10, earned: 0, score: 0, desc: "Predefined commitments, daily habits & weekly goals followed.", color: "#f43f5e", hasData: false },
      ],
    };
  }

  const tradesByDay: Record<string, any[]> = {};
  trades.forEach((t) => {
    const rawDate = t.openedAt || t.closedAt || t.createdAt;
    if (!rawDate) return;
    const d = new Date(rawDate);
    if (isNaN(d.getTime())) return;
    const dStr = d.toISOString().split("T")[0];
    if (!tradesByDay[dStr]) tradesByDay[dStr] = [];
    tradesByDay[dStr].push(t);
  });
  const tradingDays = Object.keys(tradesByDay);
  const uniqueDays = tradingDays.length;
  const isEligible = totalTrades >= 1;

  // 01. Daily Checklist (20 pts)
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

    riskChecksTotal++;
    if (pnl < 0) {
      if (risk > 0 && Math.abs(pnl) <= risk * 1.15) riskChecksPassed++;
    } else if (risk > 0) {
      riskChecksPassed++;
    }

    riskChecksTotal++;
    if (hasStop) riskChecksPassed++;

    if (sizes.length > 3) {
      riskChecksTotal++;
      if (sizeConsistent) riskChecksPassed++;
    }
  });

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
  let ruleChecksPassed = 0;
  let ruleChecksTotal = 0;
  tradingDays.forEach((d) => {
    ruleChecksTotal++;
    if (tradesByDay[d].length <= 3) ruleChecksPassed++;
  });
  trades.forEach((t) => {
    ruleChecksTotal++;
    if (t.setupId || t.setupLegacy || t.strategyId || t.strategy?.name) ruleChecksPassed++;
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
  let journaledDays = 0;
  let completeDetailTrades = 0;
  tradingDays.forEach((d) => {
    const hasJournaledTrade = tradesByDay[d].some(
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
  const disciplineScore = Math.max(
    0,
    Math.min(100, round1(rawDisciplineScore * decayFactor))
  );

  // Track whether the user actually engaged with each feature (to separate "No data" from 0%)
  const hasChecklistData = checklistPassed > 0;
  const hasRiskData = trades.some(
    (t) =>
      Number(t.riskAmount || 0) > 0 ||
      (t.stopLoss !== null && t.stopLoss !== undefined && Number(t.stopLoss) > 0) ||
      t.hasStop === true
  );
  const hasRulesData =
    rules.length > 0 ||
    trades.some(
      (t) =>
        Boolean(t.setupId || t.setupLegacy || t.strategyId || t.strategy?.name) ||
        (t.followedPlan !== null && t.followedPlan !== undefined) ||
        (Array.isArray(t.brokenRuleIds) && t.brokenRuleIds.length > 0)
    );
  const hasJournalingData =
    journaledDays > 0 ||
    trades.some((t) => typeof t.emotion === "string" && t.emotion.trim().length > 0);
  const hasReviewData = reviewScoreSum > 0;
  const hasCommitmentData =
    rules.length > 0 ||
    trades.some((t) => typeof t.emotion === "string" && t.emotion.trim().length > 0);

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
    rawPsychologyPoints,
    rawPsychologyScore: rawPsychRate,
    journalPoints,
    journalScore: journalRate,
    rawJournalPoints,
    rawJournalScore: rawJournalRate,
    rulesScore: noOvertradingRate,
    consistencyScore: journalRate,
    improvementScore: stopLossRate,
    uniqueDays,
    isEligible,
    daysSinceLastTrade,
    decayFactor,
    rawDisciplineScore,
    pillars: [
      { key: "strategy", label: "Daily Checklist", weight: 20, earned: strategyPoints, score: strategyRate, desc: "Market analysis, entry conditions, risk calculated, stop loss planned & trading plan ready.", color: "#10b981", hasData: hasChecklistData },
      { key: "risk", label: "Risk Management", weight: 25, earned: riskPoints, score: riskRate, desc: "Per-trade risk limit, daily loss limit, planned stop loss & position sizing.", color: "#06b6d4", hasData: hasRiskData },
      { key: "noOvertrading", label: "Trading Rules", weight: 20, earned: noOvertradingPoints, score: noOvertradingRate, desc: "Max trade limit followed, valid playbook setups & unplanned trades avoided.", color: "#8b5cf6", hasData: hasRulesData },
      { key: "journaling", label: "Journaling Consistency", weight: 15, earned: journalPoints, score: journalRate, desc: "Journal maintained on trading days with complete required trade details.", color: "#84cc16", hasData: hasJournalingData },
      { key: "stopLoss", label: "Trade Review", weight: 10, earned: stopLossPoints, score: stopLossRate, desc: "Entry & exit reasons reviewed with mistakes or lessons identified.", color: "#f59e0b", hasData: hasReviewData },
      { key: "psychology", label: "Commitment Tracking", weight: 10, earned: psychologyPoints, score: psychRate, desc: "Predefined commitments, daily habits & weekly goals followed.", color: "#f43f5e", hasData: hasCommitmentData },
    ],
  };
}
