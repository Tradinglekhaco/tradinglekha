import { getUser } from "@/lib/auth";
import { PrismaClient } from "@prisma/client";
import { redirect } from "next/navigation";
import { TradeReplayWorkspace } from "@/components/replay/trade-replay-workspace";
import { ReplayComingSoonLock } from "@/components/replay/replay-coming-soon-lock";

const prisma = new PrismaClient();

export const metadata = {
  title: "Trade Replay | TradingLekha",
  description: "Bar-by-bar Trade Replay powered by TradingView chart engine.",
};

export default async function TradeReplayPage({
  searchParams,
}: {
  searchParams?: Promise<{ tradeId?: string }>;
}) {
  const user = await getUser();
  if (!user) redirect("/auth/login");

  const resolvedSearchParams = searchParams ? await searchParams : {};
  const requestedTradeId = resolvedSearchParams.tradeId;

  const rawTrades = await prisma.trade.findMany({
    where: { userId: user.id },
    orderBy: { openedAt: "desc" },
    select: {
      id: true,
      symbol: true,
      side: true,
      openedAt: true,
      realizedPnl: true,
      assetClass: true,
      timeframe: true,
      entryPrice: true,
      exitPrice: true,
    },
    take: 50,
  });

  // If the user has trades, serialize them. If not, supply demo trade so the client can immediately test
  let formattedTrades = rawTrades.map((t) => ({
    id: t.id,
    symbol: t.symbol,
    side: t.side,
    openedAt: t.openedAt.toISOString(),
    realizedPnl: t.realizedPnl ? Number(t.realizedPnl) : 0,
    assetClass: t.assetClass,
    timeframe: t.timeframe || "5m",
  }));

  // Demo trade fallback for new/empty accounts
  if (formattedTrades.length === 0) {
    formattedTrades = [
      {
        id: "demo-trade-reliance",
        symbol: "RELIANCE",
        side: "LONG",
        openedAt: new Date(Date.now() - 3600 * 1000 * 24).toISOString(),
        realizedPnl: 2450.0,
        assetClass: "Equity",
        timeframe: "5m",
      },
      {
        id: "demo-trade-btc",
        symbol: "BTCUSDT",
        side: "SHORT",
        openedAt: new Date(Date.now() - 3600 * 1000 * 48).toISOString(),
        realizedPnl: 480.5,
        assetClass: "Crypto",
        timeframe: "15m",
      },
      {
        id: "demo-trade-nifty",
        symbol: "NIFTY24OCT",
        side: "LONG",
        openedAt: new Date(Date.now() - 3600 * 1000 * 72).toISOString(),
        realizedPnl: -1200.0,
        assetClass: "F&O",
        timeframe: "5m",
      },
    ];
  }

  return (
    <div className="w-full flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Trade Replay
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Step through past trades bar-by-bar using the TradingView chart engine.
          </p>
        </div>
      </div>

      <ReplayComingSoonLock userEmail={user?.email || ""}>
        <TradeReplayWorkspace
          initialTrades={formattedTrades}
          defaultTradeId={requestedTradeId || formattedTrades[0]?.id}
        />
      </ReplayComingSoonLock>
    </div>
  );
}
