/**
 * Shared Behavioral Discipline & Habit Audit Engine
 *
 * Audits trades purely from execution data (no AI, no stop-loss assumptions)
 * across 7 practical behavioral habits:
 * 1. Revenge Trading (re-entering right after a loss on the same day)
 * 2. Overtrading (excessive daily trade frequency)
 * 3. Martingale (increasing position size / risk right after a loss)
 * 4. FOMO Trading (chasing rapid consecutive entries or tagged FOMO)
 * 5.Impulse Trading (unplanned / impulsive entries or tagged impulse)
 * 6. Emotional Trading (reactive/tilt emotions logged on trades)
 * 7. Overconfidence (oversizing immediately after a winning streak)
 *
 * Produces qualitative, number-free coaching sentences (never showing P&L amounts
 * on leaks so profitable bad habits are never reinforced) plus appreciation
 * highlights for clean habits.
 */

export interface TradeForAudit {
  id: string;
  symbol?: string;
  side?: string;
  realizedPnl?: number | string | null;
  pnl?: number | string | null;
  netPnl?: number | string | null;
  currency?: string;
  originalCurrency?: string;
  stopLoss?: number | string | null;
  hasStop?: boolean;
  target?: number | string | null;
  riskAmount?: number | string | null;
  size?: number | string | null;
  quantity?: number | string | null;
  amount?: number | string | null;
  entryPrice?: number | string | null;
  exitPrice?: number | string | null;
  entryTime?: string | Date | null;
  exitTime?: string | Date | null;
  openedAt?: string | Date | null;
  closedAt?: string | Date | null;
  createdAt?: string | Date | null;
  holdMinutes?: number | null;
  followedPlan?: boolean | null;
  brokenRuleIds?: string[] | null;
  mistakes?: string[] | null;
  emotion?: string | null;
  entryReason?: string | null;
  lessonLearned?: string | null;
  setup?: any;
  setupLegacy?: string | null;
  psychology?: any;
}

export type AuditHabitCategory =
  | "revenge"
  | "overtrading"
  | "martingale"
  | "fomo"
  | "impulse"
  | "emotional"
  | "overconfidence";

export interface DetailedBehavioralAnomaly {
  tradeId: string;
  symbol: string;
  time?: string;
  side?: string;
  category: AuditHabitCategory;
  badge: string;
  reason: string;
  cost: number;
  details?: string;
}

export interface BehavioralSlide {
  type: "leak" | "edge";
  habit: string;
  headline: string;
}

export interface BehavioralHabitMetrics {
  revengeCount: number;
  revengeCost: number;
  overtradingDaysCount: number;
  overtradingCost: number;
  oversizeCount: number;
  oversizeCost: number;
  martingaleCount: number;
  fomoCount: number;
  impulseCount: number;
  emotionalCount: number;
  overconfidenceCount: number;
  noStopCount: number;
  noStopCost: number;
  movedStopCount: number;
  movedStopCost: number;
  totalLeakCost: number;
  cleanTradesCount: number;
  cleanTradesGain: number;
  holdTimeRatio: number;
  avgWinnerHoldMinutes: number;
  avgLoserHoldMinutes: number;
}

export interface BehavioralAuditResult {
  type: "leak" | "edge" | "neutral";
  badge: string;
  headline: string;
  description: string;
  primaryTradeId?: string;
  totalAnalyzed: number;
  planComplianceRate: number;
  followedPlanCount: number;
  deviatedCount: number;
  unspecifiedCount: number;
  leakCounts: Record<string, { count: number; totalCost: number; tradeIds: string[] }>;
  edgeCounts: Record<string, { count: number; totalGain: number; tradeIds: string[] }>;
  anomalies: { tradeId: string; symbol: string; reason: string; cost: number }[];
  detailedAnomalies: DetailedBehavioralAnomaly[];
  recentMistakes: DetailedBehavioralAnomaly[];
  strengths: string[];
  slides: BehavioralSlide[];
  metrics: BehavioralHabitMetrics;
}

const REACTIVE_EMOTIONS = [
  "angry",
  "anger",
  "frustrated",
  "anxious",
  "anxiety",
  "tilted",
  "tilt",
  "scared",
  "fear",
  "greedy",
  "greed",
  "revenge",
  "stressed",
  "impatient",
  "panic",
  "sad",
  "upset",
];

function getTradeTimestamp(t: TradeForAudit): number {
  const raw = t.entryTime || t.openedAt || t.createdAt;
  if (!raw) return 0;
  const ts = new Date(raw).getTime();
  return Number.isFinite(ts) ? ts : 0;
}

function getTradeExitTimestamp(t: TradeForAudit): number {
  const raw = t.exitTime || t.closedAt || t.entryTime || t.openedAt || t.createdAt;
  if (!raw) return 0;
  const ts = new Date(raw).getTime();
  return Number.isFinite(ts) ? ts : 0;
}

function getTradeSize(t: TradeForAudit): number {
  return Math.abs(Number(t.size ?? t.quantity ?? t.amount ?? t.riskAmount ?? 0));
}

function getTradeTagText(t: TradeForAudit): string {
  const parts: string[] = [];
  if (Array.isArray(t.mistakes)) parts.push(...t.mistakes);
  if (t.emotion) parts.push(String(t.emotion));
  if (t.entryReason) parts.push(String(t.entryReason));
  if (t.lessonLearned) parts.push(String(t.lessonLearned));
  if (t.psychology?.emotion) parts.push(String(t.psychology.emotion));
  return parts.join(" ").toLowerCase();
}

export function analyzeBehavioralHabits(
  trades: TradeForAudit[],
  _displayCurrency: string = "USD",
  _usdToInrRate: number = 95.0,
  scope: "all" | "last5" | "last10" | "last20" | "last30" | "5d" | "7d" | "30d" = "all"
): BehavioralAuditResult {
  const emptyMetrics: BehavioralHabitMetrics = {
    revengeCount: 0,
    revengeCost: 0,
    overtradingDaysCount: 0,
    overtradingCost: 0,
    oversizeCount: 0,
    oversizeCost: 0,
    martingaleCount: 0,
    fomoCount: 0,
    impulseCount: 0,
    emotionalCount: 0,
    overconfidenceCount: 0,
    noStopCount: 0,
    noStopCost: 0,
    movedStopCount: 0,
    movedStopCost: 0,
    totalLeakCost: 0,
    cleanTradesCount: 0,
    cleanTradesGain: 0,
    holdTimeRatio: 1,
    avgWinnerHoldMinutes: 0,
    avgLoserHoldMinutes: 0,
  };

  if (!Array.isArray(trades) || trades.length === 0) {
    return {
      type: "neutral",
      badge: "No Trades",
      headline: "Log trades from the past 5 days to unlock your behavioral audit.",
      description: "Your 7-habit behavioral audit activates automatically once trades are logged.",
      totalAnalyzed: 0,
      planComplianceRate: 0,
      followedPlanCount: 0,
      deviatedCount: 0,
      unspecifiedCount: 0,
      leakCounts: {},
      edgeCounts: {},
      anomalies: [],
      detailedAnomalies: [],
      recentMistakes: [],
      strengths: [],
      slides: [
        {
          type: "edge",
          habit: "Ready",
          headline: "Log trades from the past 5 days to unlock your live behavioral audit.",
        },
      ],
      metrics: emptyMetrics,
    };
  }

  const allSorted = [...trades].sort(
    (a, b) => getTradeTimestamp(a) - getTradeTimestamp(b)
  );

  let targetTrades = allSorted;
  if (scope === "5d") {
    const cutoff = Date.now() - 5 * 86400000;
    targetTrades = allSorted.filter((t) => getTradeTimestamp(t) >= cutoff);
    if (targetTrades.length === 0) {
      return {
        type: "neutral",
        badge: "Past 5 Days",
        headline: "No trades logged in the past 5 days — stay patient and wait for A+ setups.",
        description: "Dashboard audit focuses strictly on your past 5 days of trading.",
        totalAnalyzed: 0,
        planComplianceRate: 100,
        followedPlanCount: 0,
        deviatedCount: 0,
        unspecifiedCount: 0,
        leakCounts: {},
        edgeCounts: {},
        anomalies: [],
        detailedAnomalies: [],
        recentMistakes: [],
        strengths: ["Zero impulsive entries over the past 5 days."],
        slides: [
          {
            type: "edge",
            habit: "Past 5 Days",
            headline: "No trades in the past 5 days — great patience waiting for clean setups.",
          },
        ],
        metrics: emptyMetrics,
      };
    }
  } else if (scope === "last5") {
    targetTrades = allSorted.slice(-5);
  } else if (scope === "last10") {
    targetTrades = allSorted.slice(-10);
  } else if (scope === "last20") {
    targetTrades = allSorted.slice(-20);
  } else if (scope === "last30") {
    targetTrades = allSorted.slice(-30);
  } else if (scope === "7d") {
    const cutoff = Date.now() - 7 * 86400000;
    targetTrades = allSorted.filter((t) => getTradeTimestamp(t) >= cutoff);
    if (targetTrades.length === 0) targetTrades = allSorted.slice(-10);
  } else if (scope === "30d") {
    const cutoff = Date.now() - 30 * 86400000;
    targetTrades = allSorted.filter((t) => getTradeTimestamp(t) >= cutoff);
    if (targetTrades.length === 0) targetTrades = allSorted.slice(-10);
  }

  const leaks: Record<string, { count: number; totalCost: number; tradeIds: string[] }> = {};
  const edges: Record<string, { count: number; totalGain: number; tradeIds: string[] }> = {};
  const anomalies: { tradeId: string; symbol: string; reason: string; cost: number }[] = [];
  const detailedAnomalies: DetailedBehavioralAnomaly[] = [];

  const addLeak = (name: string, tradeId: string) => {
    if (!leaks[name]) leaks[name] = { count: 0, totalCost: 0, tradeIds: [] };
    leaks[name].count += 1;
    if (!leaks[name].tradeIds.includes(tradeId)) leaks[name].tradeIds.push(tradeId);
  };

  const addEdge = (name: string, tradeId: string) => {
    if (!edges[name]) edges[name] = { count: 0, totalGain: 0, tradeIds: [] };
    edges[name].count += 1;
    if (!edges[name].tradeIds.includes(tradeId)) edges[name].tradeIds.push(tradeId);
  };

  let followedPlanCount = 0;
  let deviatedCount = 0;
  let unspecifiedCount = 0;

  let totalWinHold = 0;
  let winHoldCount = 0;
  let totalLossHold = 0;
  let lossHoldCount = 0;

  let revengeCount = 0;
  let martingaleCount = 0;
  let fomoCount = 0;
  let impulseCount = 0;
  let emotionalCount = 0;
  let overconfidenceCount = 0;
  let cleanTradesCount = 0;

  const tradesByDay: Record<string, TradeForAudit[]> = {};
  let winStreak = 0;

  for (let i = 0; i < targetTrades.length; i++) {
    const t = targetTrades[i];
    const rawPnl = Number(
      t.netPnl !== undefined && t.netPnl !== null
        ? t.netPnl
        : (t.realizedPnl ?? t.pnl ?? 0)
    );
    const symbol = t.symbol || "Trade";
    const tradeId = t.id;
    const side = (t.side || "BUY").toUpperCase();
    const entryTime = getTradeTimestamp(t);
    const entryDate = new Date(entryTime || Date.now());
    const exitTime = getTradeExitTimestamp(t);

    let holdMin = t.holdMinutes ?? null;
    if (holdMin === null && exitTime > entryTime && entryTime > 0) {
      holdMin = Math.round((exitTime - entryTime) / 60000);
    }
    if (holdMin !== null && holdMin > 0) {
      if (rawPnl > 0) {
        totalWinHold += holdMin;
        winHoldCount++;
      } else if (rawPnl < 0) {
        totalLossHold += holdMin;
        lossHoldCount++;
      }
    }

    const dayStr = entryTime > 0 ? entryDate.toISOString().split("T")[0] : "unknown";
    if (dayStr !== "1970-01-01" && dayStr !== "unknown") {
      if (!tradesByDay[dayStr]) tradesByDay[dayStr] = [];
      tradesByDay[dayStr].push(t);
    }

    const globalIdx = allSorted.findIndex((x) => x.id === t.id);
    const prevTrade =
      globalIdx > 0 ? allSorted[globalIdx - 1] : i > 0 ? targetTrades[i - 1] : null;
    const prevPnl = prevTrade
      ? Number(prevTrade.netPnl ?? prevTrade.realizedPnl ?? prevTrade.pnl ?? 0)
      : 0;
    const prevEntryTime = prevTrade ? getTradeTimestamp(prevTrade) : 0;
    const prevExitTime = prevTrade ? getTradeExitTimestamp(prevTrade) : 0;
    const prevDayStr =
      prevEntryTime > 0 ? new Date(prevEntryTime).toISOString().split("T")[0] : "";
    const isSameDayAsPrev = Boolean(dayStr !== "unknown" && prevDayStr === dayStr);
    const timeSincePrevMin =
      prevExitTime > 0 && entryTime >= prevExitTime
        ? (entryTime - prevExitTime) / 60000
        : 999;

    const thisSize = getTradeSize(t);
    const prevSize = prevTrade ? getTradeSize(prevTrade) : 0;
    const tagText = getTradeTagText(t);

    let tradeHadAnomaly = false;

    if (t.followedPlan === true || t.psychology?.followedPlan === true) {
      followedPlanCount++;
      addEdge("Followed Trading Plan", tradeId);
    } else if (t.followedPlan === false || t.psychology?.followedPlan === false) {
      deviatedCount++;
    } else {
      unspecifiedCount++;
    }

    // 1. Revenge Trading: same-day trade right after a losing trade (<= 30 mins) or tagged revenge
    const isRevenge =
      (prevTrade &&
        isSameDayAsPrev &&
        prevPnl < 0 &&
        timeSincePrevMin <= 30 &&
        timeSincePrevMin >= 0) ||
      tagText.includes("revenge");
    if (isRevenge) {
      tradeHadAnomaly = true;
      revengeCount++;
      addLeak("Revenge Trading", tradeId);
      const reasonMsg = `You re-entered ${symbol} right after taking a loss. Give yourself a cool-down period before placing the next order.`;
      anomalies.push({ tradeId, symbol, reason: reasonMsg, cost: 0 });
      detailedAnomalies.push({
        tradeId,
        symbol,
        side,
        time: entryDate.toLocaleDateString(),
        category: "revenge",
        badge: "Revenge Trading",
        reason: reasonMsg,
        cost: 0,
        details: "Re-entered immediately on the same day after taking a loss.",
      });
    }

    // 2. Martingale: increasing position size / risk >= 1.35x right after a loss
    const isMartingale =
      (prevTrade &&
        prevPnl < 0 &&
        prevSize > 0 &&
        thisSize >= prevSize * 1.35) ||
      tagText.includes("martingale");
    if (isMartingale) {
      tradeHadAnomaly = true;
      martingaleCount++;
      addLeak("Martingale", tradeId);
      const reasonMsg = `You increased your position size on ${symbol} right after a loss. Increasing risk to recover losses puts your capital at serious risk.`;
      anomalies.push({ tradeId, symbol, reason: reasonMsg, cost: 0 });
      detailedAnomalies.push({
        tradeId,
        symbol,
        side,
        time: entryDate.toLocaleDateString(),
        category: "martingale",
        badge: "Martingale",
        reason: reasonMsg,
        cost: 0,
        details: "Increased stake immediately following a losing trade.",
      });
    }

    // 3. FOMO Trading: tagged FOMO/chasing or rapid re-entry <= 5m on same symbol
    const isFomo =
      tagText.includes("fomo") ||
      tagText.includes("chasing") ||
      (prevTrade &&
        isSameDayAsPrev &&
        prevTrade.symbol === t.symbol &&
        timeSincePrevMin <= 5 &&
        timeSincePrevMin >= 0);
    if (isFomo) {
      tradeHadAnomaly = true;
      fomoCount++;
      addLeak("FOMO Trading", tradeId);
      const reasonMsg = `You jumped into ${symbol} too quickly. Wait for your setup to confirm before entering.`;
      anomalies.push({ tradeId, symbol, reason: reasonMsg, cost: 0 });
      detailedAnomalies.push({
        tradeId,
        symbol,
        side,
        time: entryDate.toLocaleDateString(),
        category: "fomo",
        badge: "FOMO Trading",
        reason: reasonMsg,
        cost: 0,
        details: "Entered in a rush without letting the setup settle.",
      });
    }

    // 4. Impulse Trading: explicit plan deviation or tagged impulsive
    const isImpulse =
      t.followedPlan === false ||
      t.psychology?.followedPlan === false ||
      tagText.includes("impuls");
    if (isImpulse) {
      tradeHadAnomaly = true;
      impulseCount++;
      addLeak("Impulse Trading", tradeId);
      const reasonMsg = `Your trade on ${symbol} went outside your planned rules. Stick to your checklist before entering.`;
      anomalies.push({ tradeId, symbol, reason: reasonMsg, cost: 0 });
      detailedAnomalies.push({
        tradeId,
        symbol,
        side,
        time: entryDate.toLocaleDateString(),
        category: "impulse",
        badge: "Impulse Trading",
        reason: reasonMsg,
        cost: 0,
        details: "Executed without following your setup plan.",
      });
    }

    // 5. Emotional Trading: reactive/negative emotions logged
    const hasReactiveEmotion = REACTIVE_EMOTIONS.some((kw) =>
      tagText.includes(kw)
    );
    if (hasReactiveEmotion) {
      tradeHadAnomaly = true;
      emotionalCount++;
      addLeak("Emotional Trading", tradeId);
      const reasonMsg = `Your ${symbol} trade was taken in an emotional state. Step away and reset before your next trade.`;
      anomalies.push({ tradeId, symbol, reason: reasonMsg, cost: 0 });
      detailedAnomalies.push({
        tradeId,
        symbol,
        side,
        time: entryDate.toLocaleDateString(),
        category: "emotional",
        badge: "Emotional Trading",
        reason: reasonMsg,
        cost: 0,
        details: "Trade logged under an emotional or tilted state.",
      });
    }

    // 6. Overconfidence: sizing up >= 1.5x right after >= 2 consecutive wins or tagged overconfident
    const isOverconfident =
      (winStreak >= 2 &&
        prevSize > 0 &&
        thisSize >= prevSize * 1.5) ||
      tagText.includes("overconfiden") ||
      tagText.includes("euphoric");
    if (isOverconfident) {
      tradeHadAnomaly = true;
      overconfidenceCount++;
      addLeak("Overconfidence", tradeId);
      const reasonMsg = `You sized up aggressively on ${symbol} after recent wins. Keep your standard position size even during winning streaks.`;
      anomalies.push({ tradeId, symbol, reason: reasonMsg, cost: 0 });
      detailedAnomalies.push({
        tradeId,
        symbol,
        side,
        time: entryDate.toLocaleDateString(),
        category: "overconfidence",
        badge: "Overconfidence",
        reason: reasonMsg,
        cost: 0,
        details: "Increased risk aggressively after a winning streak.",
      });
    }

    if (rawPnl > 0) winStreak++;
    else if (rawPnl < 0) winStreak = 0;

    if (!tradeHadAnomaly) {
      cleanTradesCount++;
    }
  }

  // 7. Overtrading: >= 5 trades on a single calendar day
  let overtradingDaysCount = 0;
  for (const [day, dayTrades] of Object.entries(tradesByDay)) {
    if (dayTrades.length >= 5) {
      overtradingDaysCount++;
      const lastTrade = dayTrades[dayTrades.length - 1];
      addLeak("Overtrading", lastTrade.id);
      const reasonMsg = `You placed too many trades on ${day}. High trade frequency drains your focus and hurts execution.`;
      anomalies.push({
        tradeId: lastTrade.id,
        symbol: lastTrade.symbol || "Session",
        reason: reasonMsg,
        cost: 0,
      });
      detailedAnomalies.push({
        tradeId: lastTrade.id,
        symbol: lastTrade.symbol || "Session",
        time: day,
        category: "overtrading",
        badge: "Overtrading",
        reason: reasonMsg,
        cost: 0,
        details: "Excessive daily trade frequency can drain focus and discipline.",
      });
    }
  }

  const avgWinHold =
    winHoldCount > 0 ? Math.round(totalWinHold / winHoldCount) : 0;
  const avgLossHold =
    lossHoldCount > 0 ? Math.round(totalLossHold / lossHoldCount) : 0;
  const holdTimeRatio =
    avgWinHold > 0 ? Number((avgLossHold / avgWinHold).toFixed(1)) : 1;

  // Build ordered slider items: BAD habits FIRST, then GOOD appreciation highlights
  const slides: BehavioralSlide[] = [];
  const strengths: string[] = [];

  if (revengeCount > 0) {
    slides.push({
      type: "leak",
      habit: "Revenge Trading",
      headline: "Revenge trading showed up in your recent trades. Pause after a loss before entering again.",
    });
  } else {
    const msg = "You stayed composed after losses and avoided revenge trading.";
    strengths.push(msg);
    slides.push({ type: "edge", habit: "No Revenge Trading", headline: msg });
  }

  if (overtradingDaysCount > 0) {
    slides.push({
      type: "leak",
      habit: "Overtrading",
      headline: "You took too many trades in recent sessions. Pacing your daily entries will protect your capital.",
    });
  } else {
    const msg = "Your daily trade pacing is controlled and disciplined.";
    strengths.push(msg);
    slides.push({ type: "edge", habit: "Controlled Pacing", headline: msg });
  }

  if (martingaleCount > 0) {
    slides.push({
      type: "leak",
      habit: "Martingale",
      headline: "You increased your trade size right after a loss. Keep your position size fixed when recovering from a drawdown.",
    });
  } else {
    const msg = "You kept your risk steady instead of doubling down after losses.";
    strengths.push(msg);
    slides.push({ type: "edge", habit: "Steady Sizing", headline: msg });
  }

  if (fomoCount > 0) {
    slides.push({
      type: "leak",
      habit: "FOMO Trading",
      headline: "You chased a few entries without waiting for confirmation. Let the setup come to you.",
    });
  } else {
    const msg = "You showed good patience by waiting for clean setups instead of chasing.";
    strengths.push(msg);
    slides.push({ type: "edge", habit: "Patient Entries", headline: msg });
  }

  if (impulseCount > 0) {
    slides.push({
      type: "leak",
      habit: "Impulse Trading",
      headline: "Several trades were taken outside your plan. Review your checklist before placing any order.",
    });
  } else {
    const msg = "Your recent trades stayed aligned with your trading plan.";
    strengths.push(msg);
    slides.push({ type: "edge", habit: "Planned Execution", headline: msg });
  }

  if (emotionalCount > 0) {
    slides.push({
      type: "leak",
      habit: "Emotional Trading",
      headline: "Emotional trades showed up in your log. Take a break whenever frustration starts affecting your decisions.",
    });
  } else {
    const msg = "You kept a calm mindset with no emotional or tilt-driven trades.";
    strengths.push(msg);
    slides.push({ type: "edge", habit: "Emotional Control", headline: msg });
  }

  if (overconfidenceCount > 0) {
    slides.push({
      type: "leak",
      habit: "Overconfidence",
      headline: "You increased your risk too aggressively after winning streaks. Stick to your normal size even when things are going well.",
    });
  } else {
    const msg = "You kept your position sizing grounded even after winning trades.";
    strengths.push(msg);
    slides.push({ type: "edge", habit: "Grounded Sizing", headline: msg });
  }

  // Ensure a celebratory overall appreciation slide when user did great
  const hasAnyLeak = slides.some((s) => s.type === "leak");
  if (!hasAnyLeak) {
    slides.unshift({
      type: "edge",
      habit: "Great Discipline",
      headline: "Your execution over the past 5 days has been disciplined and consistent across every category.",
    });
  }

  const totalAnalyzed = targetTrades.length;
  const leakPenalty = detailedAnomalies.length * 12;
  const planComplianceRate = Math.max(
    0,
    Math.min(100, Math.round(100 - (leakPenalty / Math.max(1, totalAnalyzed)) * 10))
  );

  const recentSorted = [...detailedAnomalies].reverse();
  const primarySlide = slides[0];

  const metrics: BehavioralHabitMetrics = {
    revengeCount,
    revengeCost: 0,
    overtradingDaysCount,
    overtradingCost: 0,
    oversizeCount: martingaleCount + overconfidenceCount,
    oversizeCost: 0,
    martingaleCount,
    fomoCount,
    impulseCount,
    emotionalCount,
    overconfidenceCount,
    noStopCount: 0,
    noStopCost: 0,
    movedStopCount: 0,
    movedStopCost: 0,
    totalLeakCost: 0,
    cleanTradesCount,
    cleanTradesGain: 0,
    holdTimeRatio,
    avgWinnerHoldMinutes: avgWinHold,
    avgLoserHoldMinutes: avgLossHold,
  };

  return {
    type: hasAnyLeak ? "leak" : "edge",
    badge: primarySlide.habit,
    headline: primarySlide.headline,
    description: hasAnyLeak
      ? "Review flagged habits below — focusing on eliminating one habit at a time compounds fast."
      : "Awesome discipline — you stayed clear of all 7 behavioral traps.",
    primaryTradeId: recentSorted[0]?.tradeId || targetTrades[targetTrades.length - 1]?.id,
    totalAnalyzed,
    planComplianceRate,
    followedPlanCount,
    deviatedCount,
    unspecifiedCount,
    leakCounts: leaks,
    edgeCounts: edges,
    anomalies,
    detailedAnomalies,
    recentMistakes: recentSorted.slice(0, 10),
    strengths,
    slides,
    metrics,
  };
}
