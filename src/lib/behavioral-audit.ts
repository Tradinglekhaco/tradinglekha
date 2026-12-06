/**
 * Shared Behavioral Discipline & Habit Audit Engine
 *
 * Rigorously audits every trade for execution discipline, rule breaches,
 * emotional leaks, and plan compliance.
 *
 * Automated detection covers:
 * 1. Revenge Trading (rapid re-entry after loss, sizing escalation)
 * 2. Position Sizing Outliers & Martingale Tilt (spiking size >= 1.8x median)
 * 3. Overtrading & Session Fatigue (excessive frequency, 4th+ trade decay)
 * 4. Missing Stop Loss / Unprotected Entries
 * 5. Moved Stop Loss / Overstayed Invalidation
 * 6. Asymmetric Holding Time (holding losers longer than winners)
 *
 * Synchronized across Dashboard, Analytics, and Journal.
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
  psychology?: any;
}

export interface DetailedBehavioralAnomaly {
  tradeId: string;
  symbol: string;
  time?: string;
  side?: string;
  category: "revenge" | "overtrading" | "oversize" | "no_stop" | "moved_stop" | "deviation" | "fomo" | "asymmetric_hold";
  badge: string;
  reason: string;
  cost: number;
  details?: string;
}

export interface BehavioralHabitMetrics {
  revengeCount: number;
  revengeCost: number;
  overtradingDaysCount: number;
  overtradingCost: number;
  oversizeCount: number;
  oversizeCost: number;
  noStopCount: number;
  noStopCost: number;
  movedStopCount: number;
  movedStopCost: number;
  totalLeakCost: number;
  cleanTradesCount: number;
  cleanTradesGain: number;
  holdTimeRatio: number; // avg loser hold / avg winner hold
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
  metrics: BehavioralHabitMetrics;
}

export function analyzeBehavioralHabits(
  trades: TradeForAudit[],
  displayCurrency: string = "USD",
  usdToInrRate: number = 95.0,
  scope: "all" | "last5" | "last10" | "last20" | "last30" | "7d" | "30d" = "all"
): BehavioralAuditResult {
  const sym = displayCurrency === "INR" ? "₹" : "$";

  if (!Array.isArray(trades) || trades.length === 0) {
    return {
      type: "neutral",
      badge: "No Trades",
      headline: "No trades logged in this period",
      description: "Log or import trades to analyze execution discipline and detect behavioral leaks.",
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
      metrics: {
        revengeCount: 0,
        revengeCost: 0,
        overtradingDaysCount: 0,
        overtradingCost: 0,
        oversizeCount: 0,
        oversizeCost: 0,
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
      },
    };
  }

  // Chronological sort
  const allSorted = [...trades].sort((a, b) => {
    const tA = new Date(a.entryTime || a.openedAt || a.createdAt || 0).getTime();
    const tB = new Date(b.entryTime || b.openedAt || b.createdAt || 0).getTime();
    return tA - tB;
  });

  // Scope filter if requested
  let targetTrades = allSorted;
  if (scope === "last5") {
    targetTrades = allSorted.slice(-5);
  } else if (scope === "last10") {
    targetTrades = allSorted.slice(-10);
  } else if (scope === "last20") {
    targetTrades = allSorted.slice(-20);
  } else if (scope === "last30") {
    targetTrades = allSorted.slice(-30);
  } else if (scope === "7d") {
    const cutoff = Date.now() - 7 * 86400000;
    targetTrades = allSorted.filter((t) => {
      const time = new Date(t.entryTime || t.openedAt || t.createdAt || 0).getTime();
      return time >= cutoff;
    });
    if (targetTrades.length === 0) targetTrades = allSorted.slice(-10);
  } else if (scope === "30d") {
    const cutoff = Date.now() - 30 * 86400000;
    targetTrades = allSorted.filter((t) => {
      const time = new Date(t.entryTime || t.openedAt || t.createdAt || 0).getTime();
      return time >= cutoff;
    });
    if (targetTrades.length === 0) targetTrades = allSorted.slice(-10);
  }

  const leaks: Record<string, { count: number; totalCost: number; tradeIds: string[] }> = {};
  const edges: Record<string, { count: number; totalGain: number; tradeIds: string[] }> = {};
  const anomalies: { tradeId: string; symbol: string; reason: string; cost: number }[] = [];
  const detailedAnomalies: DetailedBehavioralAnomaly[] = [];

  const addLeak = (key: string, name: string, tradeId: string, cost: number) => {
    if (!leaks[name]) leaks[name] = { count: 0, totalCost: 0, tradeIds: [] };
    leaks[name].count += 1;
    if (cost > 0) leaks[name].totalCost += cost;
    if (!leaks[name].tradeIds.includes(tradeId)) leaks[name].tradeIds.push(tradeId);
  };

  const addEdge = (key: string, name: string, tradeId: string, gain: number) => {
    if (!edges[name]) edges[name] = { count: 0, totalGain: 0, tradeIds: [] };
    edges[name].count += 1;
    if (gain > 0) edges[name].totalGain += gain;
    if (!edges[name].tradeIds.includes(tradeId)) edges[name].tradeIds.push(tradeId);
  };

  let followedPlanCount = 0;
  let deviatedCount = 0;
  let unspecifiedCount = 0;

  // Calculate median size from all trades
  const sizes = allSorted
    .map((t) => Number(t.size ?? t.quantity ?? t.amount ?? 0))
    .filter((s) => s > 0)
    .sort((a, b) => a - b);
  const medianSize = sizes.length > 0 ? sizes[Math.floor(sizes.length / 2)] : 1;

  // Track hold times
  let totalWinHold = 0;
  let winHoldCount = 0;
  let totalLossHold = 0;
  let lossHoldCount = 0;

  let revengeCount = 0;
  let revengeCost = 0;
  let oversizeCount = 0;
  let oversizeCost = 0;
  let noStopCount = 0;
  let noStopCost = 0;
  let movedStopCount = 0;
  let movedStopCost = 0;
  let cleanTradesCount = 0;
  let cleanTradesGain = 0;

  // Track trades per calendar day
  const tradesByDay: Record<string, TradeForAudit[]> = {};

  for (let i = 0; i < targetTrades.length; i++) {
    const t = targetTrades[i];
    const rawPnl = Number(t.netPnl !== undefined && t.netPnl !== null ? t.netPnl : (t.realizedPnl ?? t.pnl ?? 0));
    const cost = rawPnl < 0 ? Math.abs(rawPnl) : 0;
    const gain = rawPnl > 0 ? rawPnl : 0;
    const symbol = t.symbol || "Trade";
    const tradeId = t.id;
    const side = (t.side || "BUY").toUpperCase();

    // Time calculations
    const entryDate = new Date(t.entryTime || t.openedAt || t.createdAt || 0);
    const entryTime = entryDate.getTime();
    const exitDate = new Date(t.exitTime || t.closedAt || 0);
    const exitTime = exitDate.getTime();

    // Hold minutes calculation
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

    // Daily grouping
    const dayStr = entryTime > 0 ? entryDate.toISOString().split("T")[0] : "unknown";
    if (dayStr !== "1970-01-01" && dayStr !== "unknown") {
      if (!tradesByDay[dayStr]) tradesByDay[dayStr] = [];
      tradesByDay[dayStr].push(t);
    }

    // Look for preceding trade (even across the boundary of allSorted)
    const globalIdx = allSorted.findIndex((x) => x.id === t.id);
    const prevTrade = globalIdx > 0 ? allSorted[globalIdx - 1] : (i > 0 ? targetTrades[i - 1] : null);
    const prevPnl = prevTrade ? Number(prevTrade.netPnl ?? prevTrade.realizedPnl ?? prevTrade.pnl ?? 0) : 0;
    const prevExitTime = prevTrade ? new Date(prevTrade.exitTime || prevTrade.closedAt || prevTrade.entryTime || 0).getTime() : 0;
    const timeSincePrevMin = prevExitTime > 0 && entryTime >= prevExitTime ? (entryTime - prevExitTime) / 60000 : 999;

    let tradeHadAnomaly = false;

    // 1. Explicit user-marked plan deviation or broken rules
    if (
      t.followedPlan === false ||
      (Array.isArray(t.brokenRuleIds) && t.brokenRuleIds.length > 0) ||
      (Array.isArray(t.mistakes) && t.mistakes.length > 0) ||
      (t.psychology && t.psychology.followedPlan === false)
    ) {
      deviatedCount++;
      tradeHadAnomaly = true;
      addLeak("deviation", "Plan Deviation / Rule Breach", tradeId, cost);
      anomalies.push({
        tradeId,
        symbol,
        reason: "Explicit rule breach or plan deviation logged",
        cost,
      });
      detailedAnomalies.push({
        tradeId,
        symbol,
        side,
        time: entryDate.toLocaleDateString(),
        category: "deviation",
        badge: "Rule Deviation",
        reason: "Deviated from planned playbook rules",
        cost,
        details: Array.isArray(t.mistakes) && t.mistakes.length > 0 ? t.mistakes.join(", ") : "Discipline rule broken",
      });
    } else if (t.followedPlan === true || (t.psychology && t.psychology.followedPlan === true)) {
      followedPlanCount++;
      addEdge("plan", "Followed Trading Plan", tradeId, gain);
    } else {
      unspecifiedCount++;
    }

    // 2. Automated Revenge Trading Detection
    // Criteria: Entered <= 30 mins after a losing trade
    if (prevTrade && prevPnl < 0 && timeSincePrevMin <= 30 && timeSincePrevMin >= 0) {
      tradeHadAnomaly = true;
      revengeCount++;
      revengeCost += cost;
      addLeak("revenge", "Revenge Trading Entry", tradeId, cost);

      const thisSize = Number(t.size ?? t.quantity ?? t.amount ?? 0);
      const prevSize = Number(prevTrade.size ?? prevTrade.quantity ?? prevTrade.amount ?? 0);
      const sizeMultiplier = prevSize > 0 && thisSize > 0 ? (thisSize / prevSize).toFixed(1) : "1.0";
      const sizeMsg = Number(sizeMultiplier) >= 1.2 ? ` with ${sizeMultiplier}x size jump` : "";

      const reasonMsg = `Revenge entry: opened ${Math.round(timeSincePrevMin)}m after losing ${sym}${Math.abs(Math.round(prevPnl)).toLocaleString()}${sizeMsg}`;
      anomalies.push({
        tradeId,
        symbol,
        reason: reasonMsg,
        cost,
      });
      detailedAnomalies.push({
        tradeId,
        symbol,
        side,
        time: entryDate.toLocaleDateString(),
        category: "revenge",
        badge: "Revenge Entry",
        reason: reasonMsg,
        cost,
        details: `Quick turnaround (<${Math.round(timeSincePrevMin)}m) after loss on ${prevTrade.symbol || "previous trade"}`,
      });
    }

    // 3. Automated Sizing Outlier / Position Sizing Spikes
    const tradeSize = Number(t.size ?? t.quantity ?? t.amount ?? 0);
    if (sizes.length >= 4 && tradeSize >= medianSize * 1.8) {
      tradeHadAnomaly = true;
      oversizeCount++;
      oversizeCost += cost;
      const ratio = (tradeSize / medianSize).toFixed(1);
      const reasonMsg = `Position size (${tradeSize}) was ${ratio}x higher than median size (${medianSize})`;
      addLeak("oversize", "Oversized Position / Tilt", tradeId, cost);
      anomalies.push({
        tradeId,
        symbol,
        reason: reasonMsg,
        cost,
      });
      detailedAnomalies.push({
        tradeId,
        symbol,
        side,
        time: entryDate.toLocaleDateString(),
        category: "oversize",
        badge: "Sizing Spike",
        reason: reasonMsg,
        cost,
        details: `Lot size surged to ${tradeSize} units (normal baseline: ${medianSize} units)`,
      });
    }

    // 4. Missing Stop Loss Anomaly
    const stopLossVal = Number(t.stopLoss || 0);
    const hasExplicitStop = stopLossVal > 0 || (t as any).hasStop === true;
    if (!hasExplicitStop) {
      // Flag as leak if lost, or as discipline infraction
      tradeHadAnomaly = true;
      noStopCount++;
      noStopCost += cost;
      addLeak("no_stop", "Missing Stop Loss", tradeId, cost);
      anomalies.push({
        tradeId,
        symbol,
        reason: "Executed without predefined protective stop loss",
        cost,
      });
      detailedAnomalies.push({
        tradeId,
        symbol,
        side,
        time: entryDate.toLocaleDateString(),
        category: "no_stop",
        badge: "No Stop Loss",
        reason: "Order placed without initial protective stop loss",
        cost,
        details: "Exposed account to uncapped market risk without pre-set stop order",
      });
    }

    // 5. Moved Stop Loss / Uncontrolled Risk
    const riskAmt = Number(t.riskAmount || 0);
    if (riskAmt > 0 && cost > riskAmt * 1.3) {
      tradeHadAnomaly = true;
      movedStopCount++;
      movedStopCost += cost;
      addLeak("moved_stop", "Moved Stop Loss / Overstayed Loss", tradeId, cost);
      const reasonMsg = `Realized loss (${sym}${cost.toFixed(2)}) exceeded planned risk (${sym}${riskAmt.toFixed(2)})`;
      anomalies.push({
        tradeId,
        symbol,
        reason: reasonMsg,
        cost,
      });
      detailedAnomalies.push({
        tradeId,
        symbol,
        side,
        time: entryDate.toLocaleDateString(),
        category: "moved_stop",
        badge: "Moved Stop",
        reason: reasonMsg,
        cost,
        details: "Widened or canceled stop-loss during adverse excursion",
      });
    }

    if (!tradeHadAnomaly) {
      cleanTradesCount++;
      if (gain > 0) cleanTradesGain += gain;
    }
  }

  // 6. Overtrading Check across calendar days
  let overtradingDaysCount = 0;
  let overtradingCost = 0;
  for (const [day, dayTrades] of Object.entries(tradesByDay)) {
    if (dayTrades.length >= 4) {
      // Check 4th+ trade decay
      const firstThree = dayTrades.slice(0, 3);
      const fourthAndBeyond = dayTrades.slice(3);

      const beyondLossTrades = fourthAndBeyond.filter((t) => Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0) < 0);
      const beyondNetLoss = fourthAndBeyond.reduce((acc, t) => acc + Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0), 0);

      if (dayTrades.length >= 5 || beyondNetLoss < 0) {
        overtradingDaysCount++;
        const dayCost = beyondNetLoss < 0 ? Math.abs(beyondNetLoss) : 0;
        overtradingCost += dayCost;

        const lastTrade = dayTrades[dayTrades.length - 1];
        addLeak("overtrading", "Overtrading Session", lastTrade.id, dayCost);
        const reasonMsg = `Overtrading: ${dayTrades.length} trades executed on ${day}${beyondNetLoss < 0 ? ` (${sym}${Math.abs(Math.round(beyondNetLoss)).toLocaleString()} leak on late trades)` : ""}`;
        anomalies.push({
          tradeId: lastTrade.id,
          symbol: lastTrade.symbol || "Session",
          reason: reasonMsg,
          cost: dayCost,
        });
        detailedAnomalies.push({
          tradeId: lastTrade.id,
          symbol: lastTrade.symbol || "Multiple",
          time: day,
          category: "overtrading",
          badge: "Overtrading",
          reason: reasonMsg,
          cost: dayCost,
          details: `Session fatigue: trade count reached ${dayTrades.length}. Win rate decayed on late trades.`,
        });
      }
    }
  }

  // Asymmetric Hold Time Ratio
  const avgWinHold = winHoldCount > 0 ? Math.round(totalWinHold / winHoldCount) : 0;
  const avgLossHold = lossHoldCount > 0 ? Math.round(totalLossHold / lossHoldCount) : 0;
  const holdTimeRatio = avgWinHold > 0 ? Number((avgLossHold / avgWinHold).toFixed(1)) : 1;

  if (holdTimeRatio >= 2.2 && avgLossHold >= 15) {
    const reasonMsg = `Holding losers ${holdTimeRatio}x longer than winners (Avg loss hold: ${avgLossHold}m vs win: ${avgWinHold}m)`;
    detailedAnomalies.push({
      tradeId: "hold-asymmetry",
      symbol: "Portfolio",
      category: "asymmetric_hold",
      badge: "Holding Losers",
      reason: reasonMsg,
      cost: 0,
      details: "Disposition effect: holding onto losing trades hoping for breakeven while cutting winners early.",
    });
  }

  // Positive Strengths / Disciplines
  const strengths: string[] = [];
  if (revengeCount === 0 && targetTrades.length >= 3) {
    strengths.push("Zero revenge trading detected: excellent emotional control after losses.");
  }
  if (noStopCount === 0 && targetTrades.length >= 3) {
    strengths.push("100% stop loss protection: every position entered with a protective stop.");
  }
  if (oversizeCount === 0 && targetTrades.length >= 4) {
    strengths.push("Consistent position sizing: disciplined lot allocation without sizing spikes.");
  }
  if (overtradingDaysCount === 0 && targetTrades.length >= 4) {
    strengths.push("Pacing discipline: kept daily execution frequency within sustainable thresholds.");
  }
  if (cleanTradesCount >= 5) {
    strengths.push(`${cleanTradesCount} clean trades executed with zero detected behavioral leaks.`);
  }

  const totalAnalyzed = targetTrades.length;
  const totalLeakCost = revengeCost + oversizeCost + noStopCost + movedStopCost + overtradingCost;

  // Plan compliance rate: heavily rewards clean trades, penalizes automated leaks
  const leakPenalty = detailedAnomalies.length * 12;
  const planComplianceRate = Math.max(0, Math.min(100, Math.round(100 - (leakPenalty / Math.max(1, totalAnalyzed)) * 10)));

  // Generate Recency-Prioritized Headline for Dashboard
  // Examine the last 5-10 trades for any recent anomaly!
  const recentSorted = [...detailedAnomalies].reverse(); // newest first
  const mostRecentLeak = recentSorted.find((a) => a.cost > 0 || a.category === "revenge" || a.category === "no_stop" || a.category === "oversize");

  let headline = "";
  let badge = "Disciplined";
  let type: "leak" | "edge" | "neutral" = "edge";

  if (mostRecentLeak) {
    type = "leak";
    badge = mostRecentLeak.badge;
    if (mostRecentLeak.category === "revenge") {
      headline = `Revenge trading detected: Entry on ${mostRecentLeak.symbol}${mostRecentLeak.cost > 0 ? ` (-${sym}${Math.round(mostRecentLeak.cost).toLocaleString()})` : ""}`;
    } else if (mostRecentLeak.category === "no_stop") {
      headline = `${noStopCount} trade${noStopCount > 1 ? "s" : ""} executed without stop loss (${sym}${Math.round(noStopCost).toLocaleString()} leak)`;
    } else if (mostRecentLeak.category === "oversize") {
      headline = `Position sizing spike detected on ${mostRecentLeak.symbol}${mostRecentLeak.cost > 0 ? ` (-${sym}${Math.round(mostRecentLeak.cost).toLocaleString()})` : ""}`;
    } else if (mostRecentLeak.category === "overtrading") {
      headline = `Overtrading alert: ${mostRecentLeak.reason}`;
    } else {
      headline = `${mostRecentLeak.reason}${mostRecentLeak.cost > 0 ? ` (-${sym}${Math.round(mostRecentLeak.cost).toLocaleString()})` : ""}`;
    }
  } else if (totalAnalyzed > 0) {
    type = "edge";
    badge = "Disciplined";
    headline = `${totalAnalyzed} trades audited • Strict discipline with 0 revenge trades or sizing leaks`;
  }

  const metrics: BehavioralHabitMetrics = {
    revengeCount,
    revengeCost,
    overtradingDaysCount,
    overtradingCost,
    oversizeCount,
    oversizeCost,
    noStopCount,
    noStopCost,
    movedStopCount,
    movedStopCost,
    totalLeakCost,
    cleanTradesCount,
    cleanTradesGain,
    holdTimeRatio,
    avgWinnerHoldMinutes: avgWinHold,
    avgLoserHoldMinutes: avgLossHold,
  };

  return {
    type,
    badge,
    headline,
    description: detailedAnomalies.length > 0
      ? `Audit identified ${detailedAnomalies.length} execution leak${detailedAnomalies.length > 1 ? "s" : ""} across your trading sessions.`
      : "All audited executions honoured risk guidelines with zero detected behavioral leaks.",
    primaryTradeId: mostRecentLeak?.tradeId || targetTrades[targetTrades.length - 1]?.id,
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
    metrics,
  };
}

