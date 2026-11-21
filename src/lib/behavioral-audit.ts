/**
 * Shared Behavioral Discipline & Habit Audit Engine
 *
 * Rigorously audits every trade for execution discipline, rule breaches,
 * emotional leaks, and plan compliance.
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
  target?: number | string | null;
  riskAmount?: number | string | null;
  size?: number | string | null;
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
}

export function analyzeBehavioralHabits(
  trades: TradeForAudit[],
  displayCurrency: string = "USD",
  usdToInrRate: number = 95.0
): BehavioralAuditResult {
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
    };
  }

  const leaks: Record<string, { count: number; totalCost: number; tradeIds: string[] }> = {};
  const edges: Record<string, { count: number; totalGain: number; tradeIds: string[] }> = {};
  const anomalies: { tradeId: string; symbol: string; reason: string; cost: number }[] = [];

  const sym = displayCurrency === "INR" ? "₹" : "$";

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

  // Sort chronologically for sequence-based checks (revenge trading, overtrading)
  const sorted = [...trades].sort((a, b) => {
    const tA = new Date(a.entryTime || a.openedAt || a.createdAt || 0).getTime();
    const tB = new Date(b.entryTime || b.openedAt || b.createdAt || 0).getTime();
    return tA - tB;
  });

  // Calculate median size for sizing anomaly detection
  const sizes = sorted
    .map((t) => Number(t.size || 0))
    .filter((s) => s > 0)
    .sort((a, b) => a - b);
  const medianSize = sizes.length > 0 ? sizes[Math.floor(sizes.length / 2)] : 1;

  for (let i = 0; i < sorted.length; i++) {
    const t = sorted[i];
    const rawPnl = Number(t.netPnl !== undefined && t.netPnl !== null ? t.netPnl : (t.realizedPnl ?? t.pnl ?? 0));
    const cost = rawPnl < 0 ? Math.abs(rawPnl) : 0;
    const gain = rawPnl > 0 ? rawPnl : 0;
    const symbol = t.symbol || "Trade";
    const tradeId = t.id;

    const entryTime = new Date(t.entryTime || t.openedAt || t.createdAt || 0).getTime();
    const prevTrade = i > 0 ? sorted[i - 1] : null;
    const prevPnl = prevTrade ? Number(prevTrade.netPnl ?? prevTrade.realizedPnl ?? prevTrade.pnl ?? 0) : 0;
    const prevTime = prevTrade ? new Date(prevTrade.exitTime || prevTrade.closedAt || prevTrade.entryTime || 0).getTime() : 0;
    const timeSincePrevMin = prevTime > 0 && entryTime > prevTime ? (entryTime - prevTime) / 60000 : 999;

    let hasDetectedAnomaly = false;

    // 1. Explicit user-marked plan deviation or broken rules
    if (
      t.followedPlan === false ||
      (Array.isArray(t.brokenRuleIds) && t.brokenRuleIds.length > 0) ||
      (Array.isArray(t.mistakes) && t.mistakes.length > 0) ||
      (t.psychology && t.psychology.followedPlan === false)
    ) {
      deviatedCount++;
      hasDetectedAnomaly = true;
      addLeak("deviation", "Plan Deviation / Rule Breach", tradeId, cost);
      anomalies.push({
        tradeId,
        symbol,
        reason: "Explicit rule breach or plan deviation logged",
        cost,
      });
    } else if (t.followedPlan === true || (t.psychology && t.psychology.followedPlan === true)) {
      followedPlanCount++;
      addEdge("plan", "Followed Trading Plan", tradeId, gain);
    } else {
      unspecifiedCount++;
    }

    // 2. Missing Stop Loss Anomaly
    const stopLossVal = Number(t.stopLoss || 0);
    const hasExplicitStop = stopLossVal > 0 || (t as any).hasStop === true;
    if (!hasExplicitStop && cost > 0) {
      hasDetectedAnomaly = true;
      addLeak("no_stop", "Missing Stop Loss", tradeId, cost);
      anomalies.push({
        tradeId,
        symbol,
        reason: "Executed without predefined protective stop loss",
        cost,
      });
    }

    // 3. Revenge Trading Anomaly
    // Entered within 30 minutes of a losing trade or rapid churning (>= 3 trades in 30m)
    let rapidTradesIn30m = 0;
    for (let j = 0; j <= i; j++) {
      const pastTime = new Date(sorted[j].entryTime || sorted[j].openedAt || sorted[j].createdAt || 0).getTime();
      if (entryTime - pastTime >= 0 && entryTime - pastTime <= 30 * 60000) {
        rapidTradesIn30m++;
      }
    }

    if (prevPnl < 0 && timeSincePrevMin <= 30) {
      hasDetectedAnomaly = true;
      addLeak("revenge", "Revenge Trading Entry", tradeId, cost);
      anomalies.push({
        tradeId,
        symbol,
        reason: `Revenge entry: opened ${Math.round(timeSincePrevMin)}m after a loss`,
        cost,
      });
    } else if (rapidTradesIn30m >= 3 && cost > 0) {
      hasDetectedAnomaly = true;
      addLeak("rapid_fire", "Rapid Execution / Chasing Tilt", tradeId, cost);
      anomalies.push({
        tradeId,
        symbol,
        reason: `Rapid trading tilt: ${rapidTradesIn30m} trades opened within 30 minutes`,
        cost,
      });
    }

    // 4. Position Sizing Outlier / Oversizing
    const tradeSize = Number(t.size || 0);
    if (sizes.length >= 5 && tradeSize >= medianSize * 2.5 && cost > 0) {
      hasDetectedAnomaly = true;
      addLeak("oversize", "Oversized Position / Tilt", tradeId, cost);
      anomalies.push({
        tradeId,
        symbol,
        reason: `Position size (${tradeSize}) was 2.5x larger than median (${medianSize})`,
        cost,
      });
    }

    // 5. Moved Stop Loss / Uncontrolled Risk
    const riskAmt = Number(t.riskAmount || 0);
    if (riskAmt > 0 && cost > riskAmt * 1.3) {
      hasDetectedAnomaly = true;
      addLeak("moved_stop", "Moved Stop Loss / Overstayed Loss", tradeId, cost);
      anomalies.push({
        tradeId,
        symbol,
        reason: `Realized loss (${sym}${cost.toFixed(2)}) exceeded planned risk (${sym}${riskAmt.toFixed(2)})`,
        cost,
      });
    }

    // 6. Keywords in mistakes / tags / psychology / emotion
    const combinedNotes = [
      ...(Array.isArray(t.mistakes) ? t.mistakes : []),
      t.emotion || "",
      t.entryReason || "",
      t.lessonLearned || "",
      t.psychology?.behavioralTag || "",
      t.psychology?.negativeTag || "",
    ]
      .join(" ")
      .toLowerCase();

    if (combinedNotes.includes("fomo")) {
      addLeak("fomo", "FOMO Impulse Entry", tradeId, cost);
    }
    if (combinedNotes.includes("chased") || combinedNotes.includes("chasing")) {
      addLeak("chasing", "Chased Price Momentum", tradeId, cost);
    }
    if (combinedNotes.includes("patient") || combinedNotes.includes("a+ setup") || combinedNotes.includes("let winner run")) {
      addEdge("patience", "Disciplined Patience", tradeId, gain);
    }
  }

  // 7. Daily Trade Frequency Check (Overtrading Session: >= 6 trades in a single calendar day with losses)
  const tradesByDay: Record<string, TradeForAudit[]> = {};
  for (const t of sorted) {
    const dStr = new Date(t.entryTime || t.openedAt || t.createdAt || 0).toISOString().split("T")[0];
    if (dStr && dStr !== "1970-01-01") {
      if (!tradesByDay[dStr]) tradesByDay[dStr] = [];
      tradesByDay[dStr].push(t);
    }
  }

  for (const [day, dayTrades] of Object.entries(tradesByDay)) {
    if (dayTrades.length >= 6) {
      const dayLossTrades = dayTrades.filter(t => Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0) < 0);
      const dayLoss = dayLossTrades.reduce((acc, t) => acc + Math.abs(Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0)), 0);
      if (dayLossTrades.length >= 3) {
        const lastTrade = dayTrades[dayTrades.length - 1];
        addLeak("overtrading", "Overtrading Session", lastTrade.id, dayLoss);
        anomalies.push({
          tradeId: lastTrade.id,
          symbol: lastTrade.symbol || "Session",
          reason: `Overtrading: ${dayTrades.length} trades executed in a single day (${dayLossTrades.length} losses)`,
          cost: dayLoss,
        });
      }
    }
  }

  const totalAnalyzed = trades.length;
  // Plan compliance rate: strictly evaluated on trades with definitive compliance, penalizing detected anomalies
  const evaluatedTrades = followedPlanCount + deviatedCount;
  const planComplianceRate =
    evaluatedTrades > 0
      ? Math.round((followedPlanCount / (followedPlanCount + deviatedCount + anomalies.length * 0.5)) * 100)
      : Math.max(0, 100 - Math.min(100, anomalies.length * 15));

  // Determine Primary Banner & Type
  if (anomalies.length > 0) {
    const mostRecentAnomaly = anomalies[anomalies.length - 1];
    const topLeakKey = Object.keys(leaks).sort((a, b) => leaks[b].totalCost - leaks[a].totalCost)[0];
    const topLeak = topLeakKey ? leaks[topLeakKey] : null;

    let headline = "";
    if (topLeak && topLeak.count >= 2) {
      if (topLeakKey === "Missing Stop Loss") {
        headline = `${topLeak.count} trades executed without stop loss (${sym}${Math.round(topLeak.totalCost).toLocaleString()} loss)`;
      } else {
        headline = `${topLeak.count} trades with ${topLeakKey.toLowerCase()} (${sym}${Math.round(topLeak.totalCost).toLocaleString()} leak)`;
      }
    } else {
      headline = `${mostRecentAnomaly.reason} on ${mostRecentAnomaly.symbol}${
        mostRecentAnomaly.cost > 0 ? ` (-${sym}${mostRecentAnomaly.cost.toFixed(2)})` : ""
      }`;
    }

    return {
      type: "leak",
      badge: "Anomaly Detected",
      headline,
      description: `Audit identified ${anomalies.length} rule violation${
        anomalies.length > 1 ? "s" : ""
      } across recent trades. Address these leaks to protect your equity curve.`,
      primaryTradeId: mostRecentAnomaly.tradeId,
      totalAnalyzed,
      planComplianceRate: Math.max(0, Math.min(100, planComplianceRate)),
      followedPlanCount,
      deviatedCount,
      unspecifiedCount,
      leakCounts: leaks,
      edgeCounts: edges,
      anomalies,
    };
  }

  if (followedPlanCount > 0) {
    const totalGains = Object.values(edges).reduce((acc, e) => acc + e.totalGain, 0);
    const headline = `${followedPlanCount} executions maintained strict plan compliance with 0 rule breaches${
      totalGains > 0 ? ` (+${sym}${Math.round(totalGains).toLocaleString()})` : ""
    }`;

    return {
      type: "edge",
      badge: "Disciplined",
      headline,
      description: `100% execution discipline maintained across all audited trades with zero detected leaks.`,
      primaryTradeId: trades[trades.length - 1]?.id,
      totalAnalyzed,
      planComplianceRate: Math.min(100, Math.max(85, planComplianceRate)),
      followedPlanCount,
      deviatedCount,
      unspecifiedCount,
      leakCounts: leaks,
      edgeCounts: edges,
      anomalies,
    };
  }

  // Trades logged, but no explicit plan followed or anomalies found - Clean execution
  return {
    type: "edge",
    badge: "Disciplined",
    headline: `${totalAnalyzed} trades logged • 100% stop loss discipline with 0 leaks detected`,
    description: "All audited trades honoured risk guidelines with zero missing stop losses or revenge trading.",
    primaryTradeId: trades[trades.length - 1]?.id,
    totalAnalyzed,
    planComplianceRate: 100,
    followedPlanCount,
    deviatedCount,
    unspecifiedCount,
    leakCounts: leaks,
    edgeCounts: edges,
    anomalies,
  };
}
