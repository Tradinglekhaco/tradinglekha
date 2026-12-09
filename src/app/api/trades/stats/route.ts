import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

let cachedUsdToInr = 95.00;
let lastRateFetchTime = 0;
const RATE_CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes

export async function GET(req: Request) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const requestedCurrency = searchParams.get("currency");
    const targetCurrency = (requestedCurrency || user.defaultCurrency || "USD").toUpperCase();
    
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

    // Fetch user trades with dates across all currencies so we can convert accurately
    const trades = await prisma.trade.findMany({
      where: {
        userId: user.id,
        status: "CLOSED",
      },
      select: {
        realizedPnl: true,
        currency: true,
        openedAt: true,
        closedAt: true,
        symbol: true,
        side: true,
        timeframe: true,
        setupId: true,
        setup: {
          select: { name: true }
        },
        holdMinutes: true,
        emotion: true,
        followedPlan: true,
        mistakes: true,
      },
      orderBy: {
        openedAt: "asc",
      },
    });

    const totalTrades = trades.length;
    let totalWins = 0;
    let totalLosses = 0;
    let totalBreakeven = 0;
    let grossProfit = 0;
    let grossLoss = 0;

    let peakEquity = 0;
    let currentEquity = 0;
    let maxDrawdown = 0;
    let maxDrawdownDate: Date | null = null;
    let maxDrawdownPeak = 0;

    // Behavioral analysis aggregators
    const emotionStats: Record<string, { count: number; pnl: number; wins: number }> = {};
    const setupStats: Record<string, { count: number; pnl: number; wins: number }> = {};
    const symbolStats: Record<string, { count: number; pnl: number; wins: number }> = {};
    let followedPlanWins = 0;
    let followedPlanCount = 0;
    let brokePlanPnl = 0;
    let brokePlanCount = 0;

    trades.forEach((trade) => {
      const rawPnl = Number(trade.realizedPnl || 0);
      const pnl = convertCurrency(rawPnl, trade.currency || "USD", targetCurrency);
      currentEquity += pnl;

      if (currentEquity > peakEquity) {
        peakEquity = currentEquity;
      }
      const drawdown = peakEquity - currentEquity;
      if (drawdown > maxDrawdown) {
        maxDrawdown = drawdown;
        maxDrawdownDate = trade.closedAt || trade.openedAt;
        maxDrawdownPeak = peakEquity;
      }

      if (pnl > 0) {
        totalWins++;
        grossProfit += pnl;
      } else if (pnl < 0) {
        totalLosses++;
        grossLoss += Math.abs(pnl);
      } else {
        totalBreakeven++;
      }

      // Emotion correlation
      if (trade.emotion) {
        if (!emotionStats[trade.emotion]) {
          emotionStats[trade.emotion] = { count: 0, pnl: 0, wins: 0 };
        }
        emotionStats[trade.emotion].count++;
        emotionStats[trade.emotion].pnl += pnl;
        if (pnl > 0) emotionStats[trade.emotion].wins++;
      }

      // Setup correlation
      const setupName = trade.setup?.name || "Uncategorized";
      if (!setupStats[setupName]) {
        setupStats[setupName] = { count: 0, pnl: 0, wins: 0 };
      }
      setupStats[setupName].count++;
      setupStats[setupName].pnl += pnl;
      if (pnl > 0) setupStats[setupName].wins++;

      // Symbol correlation
      if (!symbolStats[trade.symbol]) {
        symbolStats[trade.symbol] = { count: 0, pnl: 0, wins: 0 };
      }
      symbolStats[trade.symbol].count++;
      symbolStats[trade.symbol].pnl += pnl;
      if (pnl > 0) symbolStats[trade.symbol].wins++;

      // Plan discipline
      if (trade.followedPlan === true) {
        followedPlanCount++;
        if (pnl > 0) followedPlanWins++;
      } else if (trade.followedPlan === false) {
        brokePlanCount++;
        brokePlanPnl += pnl;
      }
    });

    const winRate = totalTrades > 0 ? (totalWins / totalTrades) * 100 : 0;
    const profitFactor = grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? 99.99 : 0;
    const avgWin = totalWins > 0 ? grossProfit / totalWins : 0;
    const avgLoss = totalLosses > 0 ? grossLoss / totalLosses : 0;
    const riskRewardRatio = avgLoss > 0 ? avgWin / avgLoss : 0;

    // Behavioral insights & leaks detection
    const insights: Array<{ type: "leak" | "strength" | "tip"; title: string; desc: string }> = [];

    if (brokePlanCount > 0 && brokePlanPnl < 0) {
      insights.push({
        type: "leak",
        title: "Discipline Slippage Cost",
        desc: `Deviating from your trade plan cost you $${Math.abs(brokePlanPnl).toFixed(2)} across ${brokePlanCount} trade${brokePlanCount > 1 ? "s" : ""}. Zero deviations would increase your net equity by that amount.`,
      });
    }

    // Identify best & worst emotions
    const emotionEntries = Object.entries(emotionStats);
    if (emotionEntries.length > 0) {
      emotionEntries.sort((a, b) => b[1].pnl - a[1].pnl);
      const [bestEmotion, bestData] = emotionEntries[0];
      const [worstEmotion, worstData] = emotionEntries[emotionEntries.length - 1];

      if (bestData.pnl > 0) {
        insights.push({
          type: "strength",
          title: `Peak State: ${bestEmotion}`,
          desc: `Trades entered with '${bestEmotion}' psychology yield your highest returns (+$${bestData.pnl.toFixed(2)} across ${bestData.count} trades).`,
        });
      }
      if (worstData.pnl < 0 && worstEmotion !== bestEmotion) {
        insights.push({
          type: "leak",
          title: `Emotional Trigger: ${worstEmotion}`,
          desc: `Trading while feeling '${worstEmotion}' accounts for -$${Math.abs(worstData.pnl).toFixed(2)} in losses. Consider a mandatory 30-minute lockout when this emotion arises.`,
        });
      }
    }

    // Top setup
    const setupEntries = Object.entries(setupStats).filter(([name]) => name !== "Uncategorized");
    if (setupEntries.length > 0) {
      setupEntries.sort((a, b) => b[1].pnl - a[1].pnl);
      const [topSetup, topSetupData] = setupEntries[0];
      if (topSetupData.pnl > 0) {
        insights.push({
          type: "strength",
          title: `High Edge Setup: ${topSetup}`,
          desc: `Your '${topSetup}' setup has a ${((topSetupData.wins / topSetupData.count) * 100).toFixed(1)}% win rate with +$${topSetupData.pnl.toFixed(2)} profit. Consider sizing up on A+ setups.`,
        });
      }
    }

    return NextResponse.json({
      currency: targetCurrency,
      isPro: user.isPro,
      userName: user.fullName ? user.fullName.split(" ")[0] : (user.email ? user.email.split("@")[0] : "Trader"),
      totalTrades,
      totalWins,
      totalLosses,
      totalBreakeven,
      winRate: Number(winRate.toFixed(2)),
      profitFactor: Number(profitFactor.toFixed(2)),
      grossProfit,
      grossLoss,
      netProfit: grossProfit - grossLoss,
      avgWin: Number(avgWin.toFixed(2)),
      avgLoss: Number(avgLoss.toFixed(2)),
      riskRewardRatio: Number(riskRewardRatio.toFixed(2)),
      maxDrawdown: Number(maxDrawdown.toFixed(2)),
      maxDrawdownDate: maxDrawdownDate ? new Date(maxDrawdownDate).toISOString() : null,
      maxDrawdownPeak: Number(maxDrawdownPeak.toFixed(2)),
      exchangeRate: USD_TO_INR,
      insights,
      emotionStats,
      setupStats,
      symbolStats,
    }, {
      headers: {
        "Cache-Control": "private, no-store, no-cache, must-revalidate",
        Pragma: "no-cache",
        Vary: "Cookie",
      },
    });
  } catch (error: any) {
    console.error("Fetch Stats Error:", error);
    return NextResponse.json({ error: "Failed to fetch statistics" }, { status: 500 });
  }
}
