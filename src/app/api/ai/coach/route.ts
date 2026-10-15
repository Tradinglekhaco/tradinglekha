import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { getUser } from "@/lib/auth";

const prisma = new PrismaClient();

export async function POST(req: Request) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const range = body.range || "10"; // Default: Last 10 trades

    let takeLimit: number | undefined = undefined;
    if (range === "10") takeLimit = 10;
    else if (range === "25") takeLimit = 25;
    else if (range === "50") takeLimit = 50;

    // 1. Fetch user rules for checklist correlation
    const userRules = await prisma.disciplineRule.findMany({
      where: { userId: user.id },
      select: { id: true, text: true },
    });
    const ruleMap = new Map(userRules.map((r) => [r.id, r.text]));

    // 2. Fetch user trades in descending order
    const trades = await prisma.trade.findMany({
      where: {
        userId: user.id,
        status: "CLOSED",
      },
      include: {
        setup: true,
      },
      orderBy: {
        openedAt: "desc",
      },
      take: takeLimit,
    });

    if (trades.length === 0) {
      return NextResponse.json({
        hasData: false,
        message: "No closed trades recorded yet. Log trades to activate behavioral diagnostics.",
      });
    }

    // 3. Core Math & Aggregations across this specific range
    let totalPnl = 0;
    let winCount = 0;
    let lossCount = 0;
    let grossWin = 0;
    let grossLoss = 0;

    let brokePlanCount = 0;
    let brokePlanLossPnl = 0;
    let followedPlanCount = 0;
    let followedPlanLossCount = 0;

    let totalHoldWinMinutes = 0;
    let totalHoldLossMinutes = 0;
    let winHoldTradesCount = 0;
    let lossHoldTradesCount = 0;

    const emotionStats: Record<string, { count: number; pnl: number; wins: number; losses: number }> = {};
    const setupStats: Record<string, { count: number; pnl: number; wins: number; losses: number }> = {};
    const symbolLosses: Record<string, { count: number; lossPnl: number }> = {};
    const brokenRulesFrequency: Record<string, { count: number; text: string; lossPnl: number }> = {};

    trades.forEach((trade) => {
      const pnl = Number(trade.realizedPnl || 0);
      totalPnl += pnl;

      if (pnl > 0) {
        winCount++;
        grossWin += pnl;
        if (trade.holdMinutes) {
          totalHoldWinMinutes += trade.holdMinutes;
          winHoldTradesCount++;
        }
      } else if (pnl < 0) {
        lossCount++;
        grossLoss += Math.abs(pnl);
        if (trade.holdMinutes) {
          totalHoldLossMinutes += trade.holdMinutes;
          lossHoldTradesCount++;
        }

        // Track loss symbols
        if (!symbolLosses[trade.symbol]) {
          symbolLosses[trade.symbol] = { count: 0, lossPnl: 0 };
        }
        symbolLosses[trade.symbol].count++;
        symbolLosses[trade.symbol].lossPnl += Math.abs(pnl);
      }

      // Plan discipline tracking
      if (trade.followedPlan === false) {
        brokePlanCount++;
        if (pnl < 0) brokePlanLossPnl += Math.abs(pnl);
      } else {
        followedPlanCount++;
        if (pnl < 0) followedPlanLossCount++;
      }

      // Broken rules analysis
      if (Array.isArray(trade.brokenRuleIds) && trade.brokenRuleIds.length > 0) {
        trade.brokenRuleIds.forEach((ruleId: string) => {
          const ruleText = ruleMap.get(ruleId) || "Custom Rule";
          if (!brokenRulesFrequency[ruleId]) {
            brokenRulesFrequency[ruleId] = { count: 0, text: ruleText, lossPnl: 0 };
          }
          brokenRulesFrequency[ruleId].count++;
          if (pnl < 0) brokenRulesFrequency[ruleId].lossPnl += Math.abs(pnl);
        });
      }

      // Emotion tracking
      const emotion = trade.emotion || "Unspecified";
      if (!emotionStats[emotion]) {
        emotionStats[emotion] = { count: 0, pnl: 0, wins: 0, losses: 0 };
      }
      emotionStats[emotion].count++;
      emotionStats[emotion].pnl += pnl;
      if (pnl > 0) emotionStats[emotion].wins++;
      else if (pnl < 0) emotionStats[emotion].losses++;

      // Setup tracking
      const setupName = trade.setup?.name || trade.setupLegacy || "Discretionary";
      if (!setupStats[setupName]) {
        setupStats[setupName] = { count: 0, pnl: 0, wins: 0, losses: 0 };
      }
      setupStats[setupName].count++;
      setupStats[setupName].pnl += pnl;
      if (pnl > 0) setupStats[setupName].wins++;
      else if (pnl < 0) setupStats[setupName].losses++;
    });

    const winRate = Number(((winCount / trades.length) * 100).toFixed(1));
    const profitFactor = grossLoss > 0 ? Number((grossWin / grossLoss).toFixed(2)) : grossWin > 0 ? 9.99 : 0;
    const avgWin = winCount > 0 ? Number((grossWin / winCount).toFixed(2)) : 0;
    const avgLoss = lossCount > 0 ? Number((grossLoss / lossCount).toFixed(2)) : 0;
    const planAdherenceRate = Number(((followedPlanCount / trades.length) * 100).toFixed(1));

    const avgHoldWin = winHoldTradesCount > 0 ? Math.round(totalHoldWinMinutes / winHoldTradesCount) : 0;
    const avgHoldLoss = lossHoldTradesCount > 0 ? Math.round(totalHoldLossMinutes / lossHoldTradesCount) : 0;

    // 4. "WHAT THE AI FOUND IN THESE TRADES" - Root Cause & Pattern Detection
    const findings: Array<{
      category: "LOSS_CAUSE" | "DISCIPLINE" | "EMOTION" | "EDGE";
      title: string;
      observation: string;
      impact: string;
      prescription: string;
      severity: "critical" | "warning" | "positive";
    }> = [];

    // Check 1: Constant losses due to the same reason (Setup, Symbol, or Rule)
    const sortedSymbolLosses = Object.entries(symbolLosses).sort((a, b) => b[1].count - a[1].count);
    const sortedSetupLosses = Object.entries(setupStats).sort((a, b) => b[1].losses - a[1].losses);
    const sortedBrokenRules = Object.values(brokenRulesFrequency).sort((a, b) => b.count - a.count);

    if (brokePlanCount >= 2 && brokePlanLossPnl > 0) {
      findings.push({
        category: "DISCIPLINE",
        title: "Discipline Erosion in Recent Sample",
        observation: `In ${brokePlanCount} of your last ${trades.length} trades, your pre-defined trading rules were bypassed.`,
        impact: `-$${brokePlanLossPnl.toFixed(2)} in unforced losses directly caused by deviations.`,
        prescription: "Re-engage mandatory pre-trade rule verification before order transmission.",
        severity: "critical",
      });
    }

    if (sortedBrokenRules.length > 0 && sortedBrokenRules[0].count >= 2) {
      const topBroken = sortedBrokenRules[0];
      findings.push({
        category: "LOSS_CAUSE",
        title: `Repeated Rule Violation: "${topBroken.text}"`,
        observation: `The rule "${topBroken.text}" was broken ${topBroken.count} times in this sample, directly generating losses.`,
        impact: `-$${topBroken.lossPnl.toFixed(2)} drained by this single recurring mistake.`,
        prescription: `Make "${topBroken.text}" a non-negotiable hard stop in your execution routine.`,
        severity: "critical",
      });
    }

    // Check 2: User following all rules, but repeatedly losing on a setup or asset
    if (followedPlanLossCount >= 2 && sortedSetupLosses.length > 0 && sortedSetupLosses[0][1].losses >= 2) {
      const [failingSetup, sData] = sortedSetupLosses[0];
      if (sData.pnl < 0) {
        findings.push({
          category: "LOSS_CAUSE",
          title: `Setup Edge Compression: ${failingSetup}`,
          observation: `You followed your plan on these trades, but '${failingSetup}' produced ${sData.losses} losses out of ${sData.count} attempts.`,
          impact: `Net return of -$${Math.abs(sData.pnl).toFixed(2)}. Execution was disciplined, but the edge is not paying in current market conditions.`,
          prescription: `Temporarily pause trading '${failingSetup}' or require higher confirmation timeframes before entry.`,
          severity: "warning",
        });
      }
    } else if (sortedSymbolLosses.length > 0 && sortedSymbolLosses[0][1].count >= 3) {
      const [problemSymbol, pData] = sortedSymbolLosses[0];
      findings.push({
        category: "LOSS_CAUSE",
        title: `Repeated Drawdown Clustered on ${problemSymbol}`,
        observation: `${pData.count} of your recent losses occurred on ${problemSymbol}.`,
        impact: `Accounted for -$${pData.lossPnl.toFixed(2)} of recent drawdown.`,
        prescription: `Check if volatility or spread on ${problemSymbol} is causing premature stop-outs.`,
        severity: "warning",
      });
    }

    // Check 3: Holding losers longer than winners (Disparity leak)
    if (avgHoldLoss > avgHoldWin * 1.4 && avgHoldLoss > 15) {
      findings.push({
        category: "DISCIPLINE",
        title: "Asymmetric Hold Duration (Reluctance to Take Loss)",
        observation: `Losing trades are held for an average of ${avgHoldLoss}m, while winners are closed in ${avgHoldWin}m.`,
        impact: "Indicates waiting for breakeven on underwater positions while taking profits too quickly.",
        prescription: "Set bracket orders at entry and avoid manual trade intervention while underwater.",
        severity: "warning",
      });
    }

    // Check 4: Emotion correlation
    const emotionEntries = Object.entries(emotionStats).filter(([name]) => name !== "Unspecified");
    emotionEntries.sort((a, b) => b[1].pnl - a[1].pnl);
    if (emotionEntries.length > 0) {
      const worstEmotion = emotionEntries[emotionEntries.length - 1];
      const bestEmotion = emotionEntries[0];

      if (worstEmotion[1].pnl < 0 && worstEmotion[1].losses >= 2) {
        findings.push({
          category: "EMOTION",
          title: `State Attribution: ${worstEmotion[0]}`,
          observation: `Trades tagged with '${worstEmotion[0]}' psychology resulted in ${worstEmotion[1].losses} losses with a win rate of ${Math.round((worstEmotion[1].wins / worstEmotion[1].count) * 100)}%.`,
          impact: `-$${Math.abs(worstEmotion[1].pnl).toFixed(2)} generated under this mindset.`,
          prescription: `Institute a mandatory 30-minute terminal disconnect whenever '${worstEmotion[0]}' is identified.`,
          severity: "warning",
        });
      }

      if (bestEmotion[1].pnl > 0 && bestEmotion[1].wins >= 2) {
        findings.push({
          category: "EDGE",
          title: `Optimal Mindset: ${bestEmotion[0]}`,
          observation: `Trades taken in '${bestEmotion[0]}' state delivered +$${bestEmotion[1].pnl.toFixed(2)} across ${bestEmotion[1].count} executions.`,
          impact: `${Math.round((bestEmotion[1].wins / bestEmotion[1].count) * 100)}% win rate achieved.`,
          prescription: "Only engage size when operating in this baseline psychological state.",
          severity: "positive",
        });
      }
    }

    // Check 5: Positive edge setup in this sample
    const positiveSetups = Object.entries(setupStats).filter(([_, d]) => d.pnl > 0);
    positiveSetups.sort((a, b) => b[1].pnl - a[1].pnl);
    if (positiveSetups.length > 0) {
      const [edgeSetup, sData] = positiveSetups[0];
      findings.push({
        category: "EDGE",
        title: `Primary Edge Driver: ${edgeSetup}`,
        observation: `${edgeSetup} delivered ${sData.wins} wins out of ${sData.count} trades in this sample.`,
        impact: `+$${sData.pnl.toFixed(2)} generated with a ${Math.round((sData.wins / sData.count) * 100)}% win rate.`,
        prescription: "Focus sizing and attention on setups that demonstrate consistent positive expectancy.",
        severity: "positive",
      });
    }

    // 5. Build Individual Trade Item Timeline for Inspection
    const analyzedTrades = trades.map((t) => {
      const pnlVal = Number(t.realizedPnl || 0);
      const isWin = pnlVal > 0;
      const followed = t.followedPlan !== false;

      let verdict = "Clean Execution";
      if (!followed && !isWin) verdict = "Rule Deviation Loss";
      else if (!followed && isWin) verdict = "Undisciplined Win";
      else if (followed && !isWin) verdict = "Disciplined Loss";
      else if (followed && isWin) verdict = "Edge Execution";

      return {
        id: t.id,
        symbol: t.symbol,
        side: t.side,
        realizedPnl: pnlVal,
        openedAt: t.openedAt,
        emotion: t.emotion || "Neutral",
        setup: t.setup?.name || t.setupLegacy || "Discretionary",
        followedPlan: followed,
        holdMinutes: t.holdMinutes || null,
        verdict,
      };
    });

    // 6. Overall Performance Assessment & Diagnosis
    let verdictHeadline = "Disciplined Execution";
    let verdictSummary = "You are maintaining high process adherence across recent trades.";
    let grade = "A";

    if (brokePlanCount >= trades.length * 0.4) {
      grade = "C+";
      verdictHeadline = "Discipline Leak Trigger";
      verdictSummary = "Frequent deviations from your plan are the primary obstacle to compounding capital.";
    } else if (profitFactor < 1.0 && followedPlanCount >= trades.length * 0.7) {
      grade = "B";
      verdictHeadline = "Disciplined with Edge Compression";
      verdictSummary = "Process adherence is solid, but setup selection is experiencing drawdown in current market conditions.";
    } else if (profitFactor >= 1.8 && planAdherenceRate >= 80) {
      grade = "A+";
      verdictHeadline = "Elite Institutional Execution";
      verdictSummary = "Execution, risk control, and psychological restraint are operating at peak expectancy.";
    }

    return NextResponse.json({
      hasData: true,
      range,
      analyzedTradesCount: trades.length,
      metrics: {
        totalPnl,
        winRate,
        profitFactor,
        avgWin,
        avgLoss,
        planAdherenceRate,
        avgHoldWin,
        avgHoldLoss,
      },
      verdict: {
        grade,
        headline: verdictHeadline,
        summary: verdictSummary,
      },
      findings,
      emotionBreakdown: emotionStats,
      setupBreakdown: setupStats,
      analyzedTrades,
      analyzedAt: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error("AI Coach Engine error:", error);
    return NextResponse.json({ error: "Failed to evaluate trade range: " + error.message }, { status: 500 });
  }
}
