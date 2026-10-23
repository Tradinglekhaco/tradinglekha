import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { getUser } from "@/lib/auth";
import { fetchLiveMarketCandles } from "@/lib/replay/candle-provider";

const prisma = new PrismaClient();

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const { searchParams } = new URL(req.url);
    const candlesBefore = parseInt(searchParams.get("candlesBefore") || "20", 10);
    const candlesAfter = parseInt(searchParams.get("candlesAfter") || "20", 10);

    // Support demo preview trades for testing
    if (id.startsWith("demo-trade-")) {
      const isBtc = id.includes("btc");
      const isNifty = id.includes("nifty");

      const demoTrade = {
        id,
        symbol: isBtc ? "BTCUSDT" : isNifty ? "NIFTY24OCT" : "RELIANCE",
        side: isBtc ? "SHORT" : "LONG",
        timeframe: isBtc ? "15m" : "5m",
        currency: isBtc ? "USD" : "INR",
        entryPrice: isBtc ? 68500 : isNifty ? 24800 : 2950,
        exitPrice: isBtc ? 67300 : isNifty ? 24700 : 3010,
        stopLoss: isBtc ? 69200 : isNifty ? 24750 : 2920,
        target: isBtc ? 66500 : isNifty ? 24950 : 3050,
        realizedPnl: isBtc ? 480.5 : isNifty ? -1200.0 : 2450.0,
        rMultiple: isBtc ? 1.71 : isNifty ? -1.0 : 2.0,
        holdMinutes: isBtc ? 90 : isNifty ? 45 : 60,
        assetClass: isBtc ? "Crypto" : isNifty ? "F&O" : "Equity",
        entryTime: new Date(Date.now() - 3600 * 1000 * 24).toISOString(),
        exitTime: new Date(Date.now() - 3600 * 1000 * 23).toISOString(),
        entryReason: "Clear 15-minute consolidation breakout with high volume.",
        exitReason: "Hit key Fibonacci resistance level; trailed stop triggered.",
        lessonLearned: "Patience paid off waiting for the 5-minute candle to close above the pivot.",
        emotion: "Disciplined",
        followedPlan: true,
      };

      const replayData = await fetchLiveMarketCandles(demoTrade, {
        candlesBefore: isNaN(candlesBefore) ? 20 : candlesBefore,
        candlesAfter: isNaN(candlesAfter) ? 20 : candlesAfter,
      });

      return NextResponse.json({
        success: true,
        data: {
          ...replayData,
          tradeDetails: {
            entryReason: demoTrade.entryReason,
            exitReason: demoTrade.exitReason,
            lessonLearned: demoTrade.lessonLearned,
            emotion: demoTrade.emotion,
            followedPlan: demoTrade.followedPlan,
            brokenRuleIds: [],
            strategyName: "Breakout Scalp",
            setupName: "Bull Flag Breakout",
            tags: ["Breakout", "High Volume"],
            mistakes: [],
            screenshotUrl: null,
          },
        },
      });
    }

    const trade = await prisma.trade.findUnique({
      where: { id },
      include: {
        strategy: true,
        setup: true,
        tradeTags: {
          include: { tag: true },
        },
        tradeMistakes: {
          include: { mistake: true },
        },
      },
    });

    if (!trade || trade.userId !== user.id) {
      return NextResponse.json({ error: "Trade not found" }, { status: 404 });
    }

    const replayData = await fetchLiveMarketCandles(trade, {
      candlesBefore: isNaN(candlesBefore) ? 20 : candlesBefore,
      candlesAfter: isNaN(candlesAfter) ? 20 : candlesAfter,
    });

    return NextResponse.json({
      success: true,
      data: {
        ...replayData,
        tradeDetails: {
          entryReason: trade.entryReason,
          exitReason: trade.exitReason,
          lessonLearned: trade.lessonLearned,
          emotion: trade.emotion,
          followedPlan: trade.followedPlan,
          brokenRuleIds: trade.brokenRuleIds,
          strategyName: trade.strategy?.name || null,
          setupName: trade.setup?.name || trade.setupLegacy || null,
          tags: trade.tradeTags.map((t) => t.tag.name),
          mistakes: trade.tradeMistakes.map((m) => m.mistake.name),
          screenshotUrl: trade.screenshotUrl,
        },
      },
    });
  } catch (error: any) {
    console.error("Error generating trade replay:", error);
    return NextResponse.json(
      { error: "Failed to generate trade replay data", details: error?.message },
      { status: 500 }
    );
  }
}
