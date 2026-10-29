import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { getUser } from "@/lib/auth";

const prisma = new PrismaClient();

let cachedUsdToInr = 95.0;
let lastRateFetchTime = 0;
const RATE_CACHE_TTL_MS = 15 * 60 * 1000;

export async function POST(req: Request) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const period = body.period || "sample"; // "sample" | "monthly" | "weekly" | "daily"
    const range = body.range || "10"; // Default: Last 10 trades for sample mode
    const requestedCurrency = (body.currency || user.defaultCurrency || "USD").toUpperCase();
    const day = body.day; // e.g. "2026-10-22"
    const month = body.month; // e.g. "2026-10"

    const now = Date.now();
    if (now - lastRateFetchTime > RATE_CACHE_TTL_MS) {
      try {
        const rateRes = await fetch("https://open.er-api.com/v6/latest/USD", { next: { revalidate: 300 } });
        if (rateRes.ok) {
          const rateData = await rateRes.json();
          if (typeof rateData?.rates?.INR === "number") {
            cachedUsdToInr = Number(rateData.rates.INR.toFixed(2));
            lastRateFetchTime = now;
          }
        }
      } catch {}
    }
    const USD_TO_INR = cachedUsdToInr;

    const convertCurrency = (val: number, fromCurr: string = "USD", toCurr: string = "USD") => {
      const from = (fromCurr || "USD").toUpperCase();
      const to = (toCurr || "USD").toUpperCase();
      if (from === to) return val;
      if (from === "USD" && to === "INR") return val * USD_TO_INR;
      if (from === "INR" && to === "USD") return val / USD_TO_INR;
      return val;
    };

    // 1. Fetch user rules for checklist correlation
    const userRules = await prisma.disciplineRule.findMany({
      where: { userId: user.id },
      select: { id: true, text: true },
    });
    const ruleMap = new Map(userRules.map((r) => [r.id, r.text]));

    // 2. Build where filter based on period
    const whereClause: any = {
      userId: user.id,
      status: "CLOSED",
    };

    let takeLimit: number | undefined = undefined;

    if (period === "daily") {
      const targetDate = day ? new Date(day) : new Date();
      const startOfDay = new Date(targetDate);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(targetDate);
      endOfDay.setHours(23, 59, 59, 999);
      whereClause.openedAt = { gte: startOfDay, lte: endOfDay };
    } else if (period === "weekly") {
      const currentDate = new Date();
      const startOfWeek = new Date(currentDate.getTime() - 7 * 24 * 60 * 60 * 1000);
      whereClause.openedAt = { gte: startOfWeek };
    } else if (period === "monthly") {
      const targetDate = month ? new Date(month + "-01") : new Date();
      const startOfMonth = new Date(targetDate.getFullYear(), targetDate.getMonth(), 1);
      const endOfMonth = new Date(targetDate.getFullYear(), targetDate.getMonth() + 1, 0, 23, 59, 59, 999);
      whereClause.openedAt = { gte: startOfMonth, lte: endOfMonth };
    } else {
      // Sample mode
      if (range === "10") takeLimit = 10;
      else if (range === "25") takeLimit = 25;
      else if (range === "50") takeLimit = 50;
    }

    // 3. Fetch user trades
    const rawTrades = await prisma.trade.findMany({
      where: whereClause,
      include: {
        setup: true,
      },
      orderBy: {
        openedAt: "desc",
      },
      take: takeLimit,
    });

    if (rawTrades.length === 0) {
      return NextResponse.json({
        hasData: false,
        period,
        range,
        message: "No closed trades recorded for this selected time window. Log trades to activate behavioral diagnostics.",
      });
    }

    // 4. Map trades with normalized currency
    const trades = rawTrades.map((t) => {
      const origCurr = (t.currency || "USD").toUpperCase();
      const rawPnl = Number(t.realizedPnl || 0);
      const convertedPnl = convertCurrency(rawPnl, origCurr, requestedCurrency);
      return {
        ...t,
        originalCurrency: origCurr,
        originalPnl: rawPnl,
        convertedPnl,
      };
    });

    // 5. Core Math & Aggregations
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

    // Grouping by day
    const dayGroups: Record<string, typeof trades> = {};

    trades.forEach((trade) => {
      const pnl = trade.convertedPnl;
      totalPnl += pnl;

      const dateStr = new Date(trade.closedAt || trade.openedAt).toISOString().split("T")[0];
      if (!dayGroups[dateStr]) dayGroups[dateStr] = [];
      dayGroups[dateStr].push(trade);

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

        if (!symbolLosses[trade.symbol]) {
          symbolLosses[trade.symbol] = { count: 0, lossPnl: 0 };
        }
        symbolLosses[trade.symbol].count++;
        symbolLosses[trade.symbol].lossPnl += Math.abs(pnl);
      }

      if (trade.followedPlan === false) {
        brokePlanCount++;
        if (pnl < 0) brokePlanLossPnl += Math.abs(pnl);
      } else {
        followedPlanCount++;
        if (pnl < 0) followedPlanLossCount++;
      }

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

      const emotion = trade.emotion || "Neutral";
      if (!emotionStats[emotion]) {
        emotionStats[emotion] = { count: 0, pnl: 0, wins: 0, losses: 0 };
      }
      emotionStats[emotion].count++;
      emotionStats[emotion].pnl += pnl;
      if (pnl > 0) emotionStats[emotion].wins++;
      else if (pnl < 0) emotionStats[emotion].losses++;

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

    const currSym = requestedCurrency === "USD" ? "$" : "₹";

    // 6. "WHAT THE AI FOUND" - Pattern & Anomaly Detection
    const findings: Array<{
      category: "LOSS_CAUSE" | "DISCIPLINE" | "EMOTION" | "EDGE";
      title: string;
      observation: string;
      impact: string;
      prescription: string;
      severity: "critical" | "warning" | "positive";
    }> = [];

    const sortedBrokenRules = Object.values(brokenRulesFrequency).sort((a, b) => b.count - a.count);
    const sortedSetupLosses = Object.entries(setupStats).sort((a, b) => b[1].losses - a[1].losses);

    if (brokePlanCount >= 1 && brokePlanLossPnl > 0) {
      findings.push({
        category: "DISCIPLINE",
        title: "Discipline Erosion & Rule Breaches",
        observation: `In ${brokePlanCount} of your ${trades.length} trades during this period, predefined rules were bypassed.`,
        impact: `-${currSym}${brokePlanLossPnl.toFixed(2)} in unforced losses directly caused by deviations.`,
        prescription: "Re-engage mandatory pre-trade rule verification before order transmission.",
        severity: "critical",
      });
    }

    if (sortedBrokenRules.length > 0 && sortedBrokenRules[0].count >= 2) {
      const topBroken = sortedBrokenRules[0];
      findings.push({
        category: "LOSS_CAUSE",
        title: `Repeated Rule Violation: "${topBroken.text}"`,
        observation: `The rule "${topBroken.text}" was broken ${topBroken.count} times, directly generating losses.`,
        impact: `-${currSym}${topBroken.lossPnl.toFixed(2)} drained by this single recurring mistake.`,
        prescription: `Make "${topBroken.text}" a non-negotiable hard stop in your execution routine.`,
        severity: "critical",
      });
    }

    if (followedPlanLossCount >= 2 && sortedSetupLosses.length > 0 && sortedSetupLosses[0][1].losses >= 2) {
      const [failingSetup, sData] = sortedSetupLosses[0];
      if (sData.pnl < 0) {
        findings.push({
          category: "LOSS_CAUSE",
          title: `Setup Compression: ${failingSetup}`,
          observation: `You followed your plan on these trades, but '${failingSetup}' produced ${sData.losses} losses out of ${sData.count} attempts.`,
          impact: `Net return of -${currSym}${Math.abs(sData.pnl).toFixed(2)}. Execution was disciplined, but the setup is out of sync with current market regime.`,
          prescription: `Temporarily pause trading '${failingSetup}' or require higher confirmation timeframes before entry.`,
          severity: "warning",
        });
      }
    }

    if (avgHoldLoss > avgHoldWin * 1.4 && avgHoldLoss > 15) {
      findings.push({
        category: "DISCIPLINE",
        title: "Asymmetric Hold Duration (Reluctance to Take Loss)",
        observation: `Losing trades are held for an average of ${avgHoldLoss}m, while winners are closed in ${avgHoldWin}m.`,
        impact: "Holding underwater positions hoping for breakeven while cutting winners prematurely.",
        prescription: "Set bracket orders at entry and avoid manual intervention on losing trades.",
        severity: "warning",
      });
    }

    const emotionEntries = Object.entries(emotionStats).filter(([name]) => name !== "Neutral" && name !== "Unspecified");
    emotionEntries.sort((a, b) => b[1].pnl - a[1].pnl);
    if (emotionEntries.length > 0) {
      const worstEmotion = emotionEntries[emotionEntries.length - 1];
      const bestEmotion = emotionEntries[0];

      if (worstEmotion[1].pnl < 0 && worstEmotion[1].losses >= 1) {
        findings.push({
          category: "EMOTION",
          title: `Psychological Drag: ${worstEmotion[0]}`,
          observation: `Trades executed under '${worstEmotion[0]}' psychology produced ${worstEmotion[1].losses} losses with a win rate of ${Math.round((worstEmotion[1].wins / worstEmotion[1].count) * 100)}%.`,
          impact: `-${currSym}${Math.abs(worstEmotion[1].pnl).toFixed(2)} generated under this state of mind.`,
          prescription: `Institute a mandatory 30-minute terminal disconnect whenever '${worstEmotion[0]}' is identified.`,
          severity: "warning",
        });
      }

      if (bestEmotion[1].pnl > 0 && bestEmotion[1].wins >= 1) {
        findings.push({
          category: "EDGE",
          title: `Optimal Mindset: ${bestEmotion[0]}`,
          observation: `Trades taken in '${bestEmotion[0]}' mindset delivered +${currSym}${bestEmotion[1].pnl.toFixed(2)} across ${bestEmotion[1].count} executions.`,
          impact: `${Math.round((bestEmotion[1].wins / bestEmotion[1].count) * 100)}% win rate achieved in this state.`,
          prescription: "Only engage size when operating in this baseline psychological state.",
          severity: "positive",
        });
      }
    }

    const positiveSetups = Object.entries(setupStats).filter(([_, d]) => d.pnl > 0);
    positiveSetups.sort((a, b) => b[1].pnl - a[1].pnl);
    if (positiveSetups.length > 0) {
      const [edgeSetup, sData] = positiveSetups[0];
      findings.push({
        category: "EDGE",
        title: `Primary Edge Driver: ${edgeSetup}`,
        observation: `${edgeSetup} delivered ${sData.wins} wins out of ${sData.count} trades in this period.`,
        impact: `+${currSym}${sData.pnl.toFixed(2)} generated with a ${Math.round((sData.wins / sData.count) * 100)}% win rate.`,
        prescription: "Focus sizing and attention on setups that demonstrate consistent positive expectancy.",
        severity: "positive",
      });
    }

    // 7. Per-Day Breakdown
    const dailyBreakdown = Object.entries(dayGroups)
      .map(([dateKey, dayTrades]) => {
        const dPnl = dayTrades.reduce((acc, t) => acc + t.convertedPnl, 0);
        const dWins = dayTrades.filter((t) => t.convertedPnl > 0).length;
        const dLosses = dayTrades.filter((t) => t.convertedPnl < 0).length;
        const dFollowed = dayTrades.filter((t) => t.followedPlan !== false).length;
        const dWinRate = dayTrades.length > 0 ? Math.round((dWins / dayTrades.length) * 100) : 0;
        const dAdherence = dayTrades.length > 0 ? Math.round((dFollowed / dayTrades.length) * 100) : 100;

        let verdict = "Disciplined session. Good rule compliance.";
        if (dAdherence < 70) {
          verdict = "Discipline alert: Multiple plan bypasses during this session.";
        } else if (dPnl > 0 && dWinRate >= 70) {
          verdict = "High-conviction green session. Let winners run.";
        } else if (dPnl < 0 && dAdherence === 100) {
          verdict = "Disciplined red day. Rules respected despite negative variance.";
        }

        const dateObj = new Date(dateKey);
        const displayDate = dateObj.toLocaleDateString("en-US", {
          weekday: "short",
          month: "short",
          day: "numeric",
        });

        return {
          date: dateKey,
          displayDate,
          totalPnl: Number(dPnl.toFixed(2)),
          tradeCount: dayTrades.length,
          wins: dWins,
          losses: dLosses,
          winRate: dWinRate,
          planAdherenceRate: dAdherence,
          verdict,
          tradeIds: dayTrades.map((t) => t.id),
        };
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    // 8. Enriched Trade-by-Trade Timeline with Anomalies
    const analyzedTrades = trades.map((t) => {
      const pnlVal = t.convertedPnl;
      const isWin = pnlVal > 0;
      const followed = t.followedPlan !== false;

      let verdict = "Clean Execution";
      let anomaly: string | null = null;

      if (!followed && !isWin) {
        verdict = "Rule Deviation Loss";
        anomaly = "Plan Breach: Order executed bypassing entry checklist";
      } else if (!followed && isWin) {
        verdict = "Undisciplined Win";
        anomaly = "Lucky Deviation: Profit generated despite rule breach (reinforces bad habits)";
      } else if (followed && !isWin) {
        verdict = "Disciplined Loss";
        if (t.holdMinutes && avgHoldWin > 0 && t.holdMinutes > avgHoldWin * 2) {
          anomaly = `Hold Time Anomaly: Held losing trade ${t.holdMinutes}m (vs ${avgHoldWin}m avg win)`;
        }
      } else if (followed && isWin) {
        verdict = "Edge Execution";
      }

      if (t.emotion === "FOMO" || t.emotion === "Angry/Revenge" || t.emotion === "Revenge") {
        anomaly = `State Tilt: Executed under '${t.emotion}' emotional pressure`;
      }

      return {
        id: t.id,
        symbol: t.symbol,
        side: t.side,
        realizedPnl: Number(pnlVal.toFixed(2)),
        originalPnl: t.originalPnl,
        currency: requestedCurrency,
        openedAt: t.openedAt,
        closedAt: t.closedAt,
        emotion: t.emotion || "Neutral",
        setup: t.setup?.name || t.setupLegacy || "Discretionary",
        followedPlan: followed,
        holdMinutes: t.holdMinutes || null,
        verdict,
        anomaly,
        entryReason: t.entryReason,
        notes: t.lessonLearned || t.exitReason || t.entryReason || undefined,
      };
    });

    // 9. Overall Performance Assessment & Diagnosis
    let verdictHeadline = "Disciplined Execution Baseline";
    let verdictSummary = "You are maintaining high process adherence across selected trades.";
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
      period,
      range,
      currency: requestedCurrency,
      analyzedTradesCount: trades.length,
      metrics: {
        totalPnl: Number(totalPnl.toFixed(2)),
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
      dailyBreakdown,
      analyzedTrades,
      analyzedAt: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error("AI Coach Engine error:", error);
    return NextResponse.json({ error: "Failed to evaluate trade range: " + error.message }, { status: 500 });
  }
}
