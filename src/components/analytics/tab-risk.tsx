"use client";

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ShieldAlert,
  ShieldCheck,
  TrendingDown,
  Crosshair,
  AlertTriangle,
  HelpCircle,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
} from "recharts";
import { TradeDetailModal } from "@/components/trade-detail-modal";
import { HeadingTooltip } from "@/components/lightswind/tooltip";
import { formatCompactCurrencyBySystem } from "@/lib/utils";

interface TabRiskProps {
  trades: any[];
  currencySymbol: string;
  hidePnl: boolean;
  formatMoney: (val: number) => string;
}

export function TabRisk({
  trades,
  currencySymbol,
  hidePnl,
  formatMoney,
}: TabRiskProps) {
  const currencyCode = currencySymbol === "₹" ? "INR" : "USD";
  const displayMoney = (val: number) => (hidePnl ? "••••••" : formatMoney(val));
  const displayUnsignedMoney = (val: number) => {
    if (hidePnl) return "••••••";
    const abs = Math.abs(val);
    const threshold = currencyCode === "INR" ? 100000 : 1000000;
    if (abs >= threshold) {
      return formatCompactCurrencyBySystem(abs, currencyCode);
    }
    return formatMoney(abs).replace(/^\+/, "");
  };
  const displayAxisMoney = (val: number) =>
    hidePnl
      ? "••••"
      : formatCompactCurrencyBySystem(val, currencyCode, { compactFromThousand: true });
  const displayCardMoney = (val: number) => {
    if (hidePnl) return "••••••";
    const threshold = currencyCode === "INR" ? 100000 : 1000000;
    return Math.abs(val) >= threshold
      ? formatCompactCurrencyBySystem(val, currencyCode, { showPlus: true })
      : formatMoney(val);
  };
  const [inspectedTrade, setInspectedTrade] = useState<any | null>(null);

  // 1. R-Multiple & Actual Risk:Reward Breakdown calculated strictly from real risk data
  const rSummary = useMemo(() => {
    const empty = {
      hasData: false,
      hasRiskData: false,
      count: 0,
      riskTradeCount: 0,
      avgRisk: 0,
      totalRisked: 0,
      totalNetPnl: 0,
      avgNetR: 0,
      avgWinR: 0,
      avgLoseR: 0,
      avgWinPnl: 0,
      avgLosePnl: 0,
      recentItems: [] as {
        symbol: string;
        pnl: number;
        riskAmt: number | null;
        signedR: number | null;
        trade: any;
      }[],
    };

    if (!trades || trades.length === 0) return empty;

    const resolveRealRisk = (t: any): number | null => {
      const explicitRisk = Number(t.riskAmount ?? 0);
      if (Number.isFinite(explicitRisk) && explicitRisk > 0) return explicitRisk;

      const isBin =
        t.tradeMode === "BINARY" ||
        t.assetClass === "Binary" ||
        Boolean(t.tradeMetadata?.payoutPercent);
      if (isBin) {
        const stake = Number(
          t.tradeMetadata?.stake ?? t.tradeMetadata?.amount ?? t.stake ?? 0
        );
        if (Number.isFinite(stake) && stake > 0) return stake;
      }

      const ep = Number(t.entryPrice ?? 0);
      const sl = Number(t.stopLoss ?? 0);
      if (Number.isFinite(ep) && Number.isFinite(sl) && ep > 0 && sl > 0 && ep !== sl) {
        const sz = Math.abs(Number(t.size ?? 1)) || 1;
        const mult = Math.abs(Number(t.multiplier ?? 1)) || 1;
        const slRisk = Math.abs(ep - sl) * sz * mult;
        if (Number.isFinite(slRisk) && slRisk > 0) return slRisk;
      }

      return null;
    };

    let totalRisked = 0;
    let totalNetPnl = 0;
    let totalSignedR = 0;
    let riskTradeCount = 0;
    let winCount = 0;
    let winRSum = 0;
    let winPnlSum = 0;
    let loseCount = 0;
    let loseRSum = 0;
    let losePnlSum = 0;

    const items = trades.map((t) => {
      const pnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);
      const riskAmt = resolveRealRisk(t);

      if (riskAmt !== null && riskAmt > 0) {
        const signedR = pnl / riskAmt;
        const absR = Math.abs(signedR);

        riskTradeCount++;
        totalRisked += riskAmt;
        totalNetPnl += pnl;
        totalSignedR += signedR;

        if (pnl > 0) {
          winCount++;
          winRSum += absR;
          winPnlSum += pnl;
        } else if (pnl < 0) {
          loseCount++;
          loseRSum += absR;
          losePnlSum += pnl;
        }

        return {
          symbol: t.symbol || "TRADE",
          pnl,
          riskAmt,
          signedR,
          trade: t,
        };
      }

      return {
        symbol: t.symbol || "TRADE",
        pnl,
        riskAmt: null,
        signedR: null,
        trade: t,
      };
    });

    const riskItems = items.filter((item) => item.riskAmt !== null);
    const recentPool = riskItems.length > 0 ? riskItems : items;

    return {
      hasData: true,
      hasRiskData: riskTradeCount > 0,
      count: items.length,
      riskTradeCount,
      avgRisk: riskTradeCount > 0 ? totalRisked / riskTradeCount : 0,
      totalRisked,
      totalNetPnl,
      avgNetR: riskTradeCount > 0 ? totalSignedR / riskTradeCount : 0,
      avgWinR: winCount > 0 ? winRSum / winCount : 0,
      avgLoseR: loseCount > 0 ? loseRSum / loseCount : 0,
      avgWinPnl: winCount > 0 ? winPnlSum / winCount : 0,
      avgLosePnl: loseCount > 0 ? losePnlSum / loseCount : 0,
      recentItems: recentPool.slice(-5).reverse(),
    };
  }, [trades]);

  // 2. Underwater Equity Drawdown
  const drawdownData = useMemo(() => {
    if (!trades || trades.length === 0) {
      return { deepest: 0, deepestTrade: null, data: [] };
    }

    const sorted = [...trades].sort((a, b) => {
      const dA = new Date(a.entryTime || a.openedAt || a.createdAt || 0).getTime();
      const dB = new Date(b.entryTime || b.openedAt || b.createdAt || 0).getTime();
      return dA - dB;
    });

    let runningEquity = 0;
    let peakEquity = 0;
    let deepestDrawdown = 0;
    let deepestTrade: any = sorted[0];

    const data = sorted.map((t, idx) => {
      const pnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);
      runningEquity += pnl;
      if (runningEquity > peakEquity) {
        peakEquity = runningEquity;
      }
      const dd = runningEquity - peakEquity; // <= 0
      if (dd < deepestDrawdown) {
        deepestDrawdown = dd;
        deepestTrade = t;
      }
      return {
        tradeIndex: idx + 1,
        drawdown: Math.round(dd),
        trade: t,
      };
    });

    return { deepest: deepestDrawdown, deepestTrade, data };
  }, [trades]);

  // 3. Planned vs Realized Execution & Gross vs Net Fee Impact
  const executionAudit = useMemo(() => {
    if (!trades || trades.length === 0) {
      return {
        hasData: false,
        plannedCount: 0,
        avgPlannedRr: 0,
        avgRealizedR: 0,
        targetCapturePct: 0,
        hitPlanCount: 0,
        totalGrossPnl: 0,
        totalFees: 0,
        totalNetPnl: 0,
        feeDragPct: 0,
      };
    }

    let plannedCount = 0;
    let plannedRrSum = 0;
    let realizedRSum = 0;
    let totalPlannedReward = 0;
    let totalPlannedNet = 0;
    let hitPlanCount = 0;

    let totalGrossPnl = 0;
    let totalFees = 0;
    let totalNetPnl = 0;

    trades.forEach((t) => {
      const net = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);
      const fee = Math.abs(Number(t.fees ?? t.commission ?? 0)) || 0;
      const explicitGross = Number(t.tradeMetadata?.grossPnl ?? t.grossPnl);
      const gross = Number.isFinite(explicitGross) ? explicitGross : net + fee;

      totalNetPnl += net;
      totalFees += fee;
      totalGrossPnl += gross;

      const sz = Math.abs(Number(t.size ?? 1)) || 1;
      const mult = Math.abs(Number(t.multiplier ?? 1)) || 1;
      const ep = Number(t.entryPrice ?? 0);
      const sl = Number(t.stopLoss ?? 0);
      const tp = Number(t.target ?? 0);
      const isShort = String(t.side || "LONG").toUpperCase() === "SHORT";

      const riskAmt =
        Number(t.riskAmount ?? 0) > 0
          ? Number(t.riskAmount)
          : ep > 0 && sl > 0 && (isShort ? sl - ep : ep - sl) > 0
          ? (isShort ? sl - ep : ep - sl) * sz * mult
          : 0;

      const plannedRew =
        Number(t.tradeMetadata?.plannedReward ?? 0) > 0
          ? Number(t.tradeMetadata.plannedReward)
          : ep > 0 && tp > 0 && (isShort ? ep - tp : tp - ep) > 0
          ? (isShort ? ep - tp : tp - ep) * sz * mult
          : 0;

      const plannedRr =
        Number(t.plannedRr ?? 0) > 0
          ? Number(t.plannedRr)
          : riskAmt > 0 && plannedRew > 0
          ? plannedRew / riskAmt
          : 0;

      if (plannedRr > 0 && riskAmt > 0) {
        const realizedR = net / riskAmt;
        plannedCount++;
        plannedRrSum += plannedRr;
        realizedRSum += realizedR;
        if (plannedRew > 0) {
          totalPlannedReward += plannedRew;
          totalPlannedNet += net;
        }
        if (realizedR >= plannedRr) hitPlanCount++;
      }
    });

    const avgPlannedRr = plannedCount > 0 ? plannedRrSum / plannedCount : 0;
    const avgRealizedR = plannedCount > 0 ? realizedRSum / plannedCount : 0;
    const targetCapturePct =
      totalPlannedReward > 0
        ? Math.round((totalPlannedNet / totalPlannedReward) * 100)
        : avgPlannedRr > 0
        ? Math.round((avgRealizedR / avgPlannedRr) * 100)
        : 0;
    const feeDragPct =
      totalGrossPnl > 0 ? Number(((totalFees / totalGrossPnl) * 100).toFixed(1)) : 0;

    return {
      hasData: true,
      plannedCount,
      avgPlannedRr,
      avgRealizedR,
      targetCapturePct,
      hitPlanCount,
      totalGrossPnl,
      totalFees,
      totalNetPnl,
      feeDragPct,
    };
  }, [trades]);

  return (
    <div className="space-y-6 relative">

      <div className="text-center sm:text-left">
        <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
          How much you put on the line.
        </span>
      </div>

      {/* Main Grid: Heat vs Best Run & Equity Drawdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Plain-English R-Multiple Breakdown (Numbers, No Graph) */}
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <HeadingTooltip tip="Actual Risk : Reward and R-Multiple compare your real Net P&L against the real Risk Amount or Stop Loss on each trade." side="bottom">
                  <h3 className="text-base font-bold text-foreground">Actual Risk : Reward &amp; R-Multiple</h3>
                </HeadingTooltip>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Real numbers from your logged Risk Amount or Stop Loss — no estimated defaults.
                </p>
              </div>
              {rSummary.hasRiskData && (
                <div className="flex items-center gap-1.5 shrink-0">
                  {rSummary.avgWinR > 0 && (
                    <div className="px-2.5 py-1 rounded-xl font-mono text-xs font-black border bg-primary/10 text-primary border-primary/25">
                      Avg Win 1:{rSummary.avgWinR.toFixed(2)}
                    </div>
                  )}
                  <div
                    className={`px-3 py-1 rounded-xl font-mono text-sm font-black border ${
                      rSummary.avgNetR >= 0
                        ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25"
                        : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25"
                    }`}
                  >
                    {rSummary.avgNetR >= 0 ? `+${rSummary.avgNetR.toFixed(2)}R` : `${rSummary.avgNetR.toFixed(2)}R`}
                  </div>
                </div>
              )}
            </div>

            {!rSummary.hasData ? (
              <div className="py-12 text-center text-xs text-muted-foreground">
                No trades logged yet
              </div>
            ) : !rSummary.hasRiskData ? (
              <div className="py-10 px-4 rounded-xl border border-dashed border-border bg-secondary/20 text-center space-y-1.5">
                <p className="text-xs font-semibold text-foreground">No Risk Amount or Stop Loss logged yet</p>
                <p className="text-[11px] text-muted-foreground max-w-sm mx-auto">
                  Add a Risk Amount (or Stop Loss) when logging or importing trades to see your real Risk : Reward and R-Multiple here.
                </p>
              </div>
            ) : (
              <>
                {/* Plain-language summary box */}
                <div className="rounded-xl border border-border/70 bg-secondary/35 p-3.5 text-xs sm:text-sm leading-relaxed text-foreground">
                  Across <span className="font-bold">{rSummary.riskTradeCount}</span>{rSummary.riskTradeCount < rSummary.count ? ` of ${rSummary.count}` : ""} trades with risk logged, you risked{" "}
                  <span className="font-mono font-bold" title={displayMoney(rSummary.totalRisked)}>
                    {displayUnsignedMoney(rSummary.totalRisked)}
                  </span>{" "}
                  and came out with{" "}
                  <span
                    className={`font-mono font-bold ${
                      rSummary.totalNetPnl >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                    }`}
                    title={displayMoney(rSummary.totalNetPnl)}
                  >
                    {displayCardMoney(rSummary.totalNetPnl)}
                  </span>{" "}
                  net — an average return of{" "}
                  <span className="font-mono font-bold">
                    {rSummary.avgNetR >= 0 ? `+${rSummary.avgNetR.toFixed(2)}R` : `${rSummary.avgNetR.toFixed(2)}R`}
                  </span>.
                </div>

                {/* 3 Distinct Numeric Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="rounded-xl border border-border bg-background/60 p-3 space-y-1">
                    <span className="text-[11px] font-semibold text-muted-foreground block">
                      Typical Stake (1R)
                    </span>
                    <span
                      className="text-sm sm:text-base font-black font-mono text-foreground block break-words leading-tight"
                      title={displayMoney(rSummary.avgRisk)}
                    >
                      {displayUnsignedMoney(rSummary.avgRisk)}
                    </span>
                    <span className="text-[11px] text-muted-foreground block leading-snug">
                      Put on the line per trade
                    </span>
                  </div>

                  <div className="rounded-xl border border-border bg-background/60 p-3 space-y-1">
                    <span className="text-[11px] font-semibold text-muted-foreground block">
                      When You Win
                    </span>
                    <span
                      className="text-sm sm:text-base font-black font-mono text-emerald-600 dark:text-emerald-400 block break-words leading-tight"
                      title={displayMoney(rSummary.avgWinPnl)}
                    >
                      {displayCardMoney(rSummary.avgWinPnl)} ({rSummary.avgWinR.toFixed(1)}R)
                    </span>
                    <span className="text-[11px] text-muted-foreground block leading-snug">
                      Avg payout on winners
                    </span>
                  </div>

                  <div className="rounded-xl border border-border bg-background/60 p-3 space-y-1">
                    <span className="text-[11px] font-semibold text-muted-foreground block">
                      When You Lose
                    </span>
                    <span
                      className="text-sm sm:text-base font-black font-mono text-rose-600 dark:text-rose-400 block break-words leading-tight"
                      title={displayMoney(rSummary.avgLosePnl)}
                    >
                      {displayCardMoney(rSummary.avgLosePnl)} (-{rSummary.avgLoseR.toFixed(1)}R)
                    </span>
                    <span className="text-[11px] text-muted-foreground block leading-snug">
                      Avg hit on stopped trades
                    </span>
                  </div>
                </div>

                {/* Recent Trades Plain Breakdown */}
                <div className="space-y-1.5">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block">
                    Recent Trades (Click to Inspect)
                  </span>
                  <div className="divide-y divide-border/60 rounded-xl border border-border/70 bg-background/40 overflow-hidden">
                    {rSummary.recentItems.map((item, idx) => {
                      const isWin = item.pnl > 0;
                      const isLoss = item.pnl < 0;
                      return (
                        <button
                          key={`${item.symbol}-${idx}`}
                          type="button"
                          onClick={() => setInspectedTrade(item.trade)}
                          className="w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-2 hover:bg-secondary/50 transition-colors cursor-pointer"
                        >
                          <div className="min-w-0 whitespace-normal break-words leading-snug text-muted-foreground">
                            <span className="font-bold text-foreground mr-1.5">{item.symbol}</span>
                            {item.riskAmt === null ? (
                              <span>
                                No risk logged → Net{" "}
                                <span className={isWin ? "text-emerald-600 dark:text-emerald-400 font-semibold" : isLoss ? "text-rose-600 dark:text-rose-400 font-semibold" : ""}>
                                  {displayCardMoney(item.pnl)}
                                </span>
                              </span>
                            ) : isWin ? (
                              <span>
                                Risked {displayUnsignedMoney(item.riskAmt)} → Got back{" "}
                                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                                  {displayCardMoney(item.pnl)}
                                </span>
                              </span>
                            ) : isLoss ? (
                              <span>
                                Put {displayUnsignedMoney(item.riskAmt)} at risk → Lost{" "}
                                <span className="text-rose-600 dark:text-rose-400 font-semibold">
                                  {displayCardMoney(item.pnl)}
                                </span>
                              </span>
                            ) : (
                              <span>
                                Risked {displayUnsignedMoney(item.riskAmt)} → Scratched at {displayCardMoney(item.pnl)}
                              </span>
                            )}
                          </div>
                          <span
                            className={`font-mono font-bold shrink-0 ${
                              item.signedR === null
                                ? "text-muted-foreground"
                                : isWin
                                ? "text-emerald-600 dark:text-emerald-400"
                                : isLoss
                                ? "text-rose-600 dark:text-rose-400"
                                : "text-muted-foreground"
                            }`}
                          >
                            {item.signedR === null
                              ? "—"
                              : item.signedR > 0
                              ? `1:${item.signedR.toFixed(2)} (+${item.signedR.toFixed(2)}R)`
                              : `${item.signedR.toFixed(2)}R`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>

          <p className="text-xs text-muted-foreground pt-3 border-t border-border/40 leading-relaxed">
            1R equals your logged Risk Amount (or Stop Loss risk) on a trade. Only trades with real risk logged are included — no estimated defaults.
          </p>
        </div>

        {/* Right: Equity Drawdown Area Chart */}
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs flex flex-col gap-3">
          <div>
            <HeadingTooltip tip="Measures how far your account equity fell below its highest peak before recovering." side="bottom">
              <h3 className="text-base font-bold text-foreground">Equity Drawdown</h3>
            </HeadingTooltip>
            <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
              How far below your best P&L you were, day by day. The line at the top means a new high.
            </p>
          </div>

          {/* Drawdown Area Chart */}
          <div className="w-full flex flex-col gap-2">
            <div className="h-[260px] sm:h-[310px] w-full">
              {drawdownData.data.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-muted-foreground">
                  No drawdown recorded
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={drawdownData.data}
                    margin={{ top: 14, right: 20, left: 4, bottom: 8 }}
                  >
                    <defs>
                      <linearGradient id="ddMonochromeGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#9ca3af" stopOpacity={0.25} />
                        <stop offset="100%" stopColor="#6b7280" stopOpacity={0.45} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="currentColor"
                      className="text-border/40"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="tradeIndex"
                      height={24}
                      padding={{ left: 6, right: 10 }}
                      tickMargin={6}
                      tick={{ fontSize: 10, fill: "currentColor" }}
                      className="text-muted-foreground"
                      axisLine={{ stroke: "currentColor", strokeOpacity: 0.2 }}
                      tickLine={false}
                      interval="preserveStartEnd"
                      minTickGap={24}
                      tickFormatter={(v) => `#${v}`}
                    />
                    <YAxis
                      domain={["dataMin", 0]}
                      width={Math.max(
                        64,
                        Math.min(96, displayAxisMoney(drawdownData.deepest).length * 8 + 18)
                      )}
                      padding={{ top: 8, bottom: 10 }}
                      tickMargin={6}
                      tick={{ fontSize: 11, fill: "currentColor" }}
                      className="text-muted-foreground"
                      axisLine={{ stroke: "currentColor", strokeOpacity: 0.2 }}
                      tickLine={false}
                      tickFormatter={(v) => displayAxisMoney(Number(v))}
                    />
                    <ReferenceLine
                      y={0}
                      stroke="currentColor"
                      strokeWidth={1.5}
                      className="text-foreground/80"
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const d = payload[0].payload;
                        return (
                          <div
                            className="bg-popover border border-border p-2.5 rounded-xl text-xs font-mono shadow-md cursor-pointer hover:border-foreground/30 transition-colors"
                            onClick={() => {
                              if (d.trade) setInspectedTrade(d.trade);
                            }}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-muted-foreground font-sans">
                                Trade #{d.tradeIndex} ({d.trade?.symbol || "TRADE"})
                              </p>
                              <span className="text-[10px] text-muted-foreground">Click to inspect</span>
                            </div>
                            <p className="text-rose-500 font-bold">Drawdown: {displayMoney(d.drawdown)}</p>
                          </div>
                        );
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="drawdown"
                      stroke="#4b5563"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#ddMonochromeGrad)"
                      className="cursor-pointer"
                      dot={(props: any) => {
                        const { cx, cy, index } = props;
                        if (typeof cx !== "number" || typeof cy !== "number") return null;
                        const minDd = Math.min(...drawdownData.data.map((pt) => pt.drawdown));
                        const deepestIdx = drawdownData.data.findIndex((pt) => pt.drawdown === minDd);
                        if (index !== deepestIdx || minDd >= 0) return null;
                        return (
                          <g key={`deepest-dot-${index}`}>
                            <circle cx={cx} cy={cy} r={6} fill="#f43f5e" opacity={0.35}>
                              <animate attributeName="r" values="4;12;4" dur="1.8s" repeatCount="indefinite" />
                              <animate attributeName="opacity" values="0.65;0;0.65" dur="1.8s" repeatCount="indefinite" />
                            </circle>
                            <circle cx={cx} cy={cy} r={4} fill="#f43f5e" stroke="hsl(var(--card))" strokeWidth={1.75} />
                          </g>
                        );
                      }}
                      activeDot={{
                        r: 5,
                        fill: "#4b5563",
                        onClick: (_, event: any) => {
                          const payload = event?.payload;
                          if (payload?.trade) setInspectedTrade(payload.trade);
                        },
                      }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* Deepest point dot & callout with clean bottom margin */}
            {drawdownData.data.length > 0 && (
              <div className="text-center pt-2 pb-1">
                <button
                  type="button"
                  onClick={() => {
                    if (drawdownData.deepestTrade) setInspectedTrade(drawdownData.deepestTrade);
                  }}
                  className="inline-flex items-center gap-2 group cursor-pointer focus:outline-hidden"
                  title={
                    drawdownData.deepestTrade
                      ? `Deepest drawdown on ${drawdownData.deepestTrade.symbol}. Click to inspect trade.`
                      : undefined
                  }
                >
                  <span className="relative flex h-2.5 w-2.5 shrink-0">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-500 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500" />
                  </span>
                  <span
                    className="text-sm sm:text-base font-bold font-sans tracking-tight text-foreground group-hover:text-rose-500 transition-colors"
                    title={displayMoney(drawdownData.deepest)}
                  >
                    Deepest {displayCardMoney(drawdownData.deepest)}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Row 2: Planned vs Realized Execution & Gross vs Net Fee Impact */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <HeadingTooltip tip="Compares your Planned R:R from Stop Loss & Take Profit against your actual Realized R-Multiple." side="bottom">
                <h3 className="text-base font-bold text-foreground">Planned vs Realized Execution</h3>
              </HeadingTooltip>
              <p className="text-xs text-muted-foreground mt-0.5">
                How closely your exits capture your planned reward targets.
              </p>
            </div>
            {executionAudit.plannedCount > 0 && (
              <span className="px-2.5 py-1 rounded-xl font-mono text-xs font-black border bg-primary/10 text-primary border-primary/25 shrink-0">
                {executionAudit.targetCapturePct}% Capture
              </span>
            )}
          </div>

          {executionAudit.plannedCount === 0 ? (
            <div className="py-8 px-4 rounded-xl border border-dashed border-border bg-secondary/20 text-center text-xs text-muted-foreground">
              Add Stop Loss &amp; Take Profit (or Planned Reward) when logging trades to track Target Capture.
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-border bg-background/60 p-3 space-y-1">
                <span className="text-[11px] font-semibold text-muted-foreground block">Avg Planned R:R</span>
                <span className="text-sm sm:text-base font-black font-mono text-foreground block">
                  1 : {executionAudit.avgPlannedRr.toFixed(2)}
                </span>
                <span className="text-[11px] text-muted-foreground block">Across {executionAudit.plannedCount} trades</span>
              </div>
              <div className="rounded-xl border border-border bg-background/60 p-3 space-y-1">
                <span className="text-[11px] font-semibold text-muted-foreground block">Avg Realized R</span>
                <span className={`text-sm sm:text-base font-black font-mono block ${executionAudit.avgRealizedR >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
                  {executionAudit.avgRealizedR >= 0 ? `+${executionAudit.avgRealizedR.toFixed(2)}R` : `${executionAudit.avgRealizedR.toFixed(2)}R`}
                </span>
                <span className="text-[11px] text-muted-foreground block">Actual outcome</span>
              </div>
              <div className="rounded-xl border border-border bg-background/60 p-3 space-y-1">
                <span className="text-[11px] font-semibold text-muted-foreground block">Full Targets Hit</span>
                <span className="text-sm sm:text-base font-black font-mono text-foreground block">
                  {executionAudit.hitPlanCount} / {executionAudit.plannedCount}
                </span>
                <span className="text-[11px] text-muted-foreground block">Reached planned R:R</span>
              </div>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <HeadingTooltip tip="Shows your Gross P&L before brokerage/commissions vs your actual Net P&L after fees." side="bottom">
                <h3 className="text-base font-bold text-foreground">Gross vs Net P&amp;L (Fee Drag)</h3>
              </HeadingTooltip>
              <p className="text-xs text-muted-foreground mt-0.5">
                Brokerage &amp; commission impact on your trading edge.
              </p>
            </div>
            {executionAudit.hasData && executionAudit.totalFees > 0 && (
              <span className="px-2.5 py-1 rounded-xl font-mono text-xs font-black border bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25 shrink-0">
                {executionAudit.feeDragPct}% Fee Drag
              </span>
            )}
          </div>

          {!executionAudit.hasData ? (
            <div className="py-8 text-center text-xs text-muted-foreground">No trades logged yet</div>
          ) : (
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-border bg-background/60 p-3 space-y-1">
                <span className="text-[11px] font-semibold text-muted-foreground block">Gross P&amp;L</span>
                <span className={`text-sm sm:text-base font-black font-mono block ${executionAudit.totalGrossPnl >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
                  {displayCardMoney(executionAudit.totalGrossPnl)}
                </span>
                <span className="text-[11px] text-muted-foreground block">Before fees</span>
              </div>
              <div className="rounded-xl border border-border bg-background/60 p-3 space-y-1">
                <span className="text-[11px] font-semibold text-muted-foreground block">Total Fees</span>
                <span className="text-sm sm:text-base font-black font-mono text-amber-600 dark:text-amber-400 block">
                  {displayUnsignedMoney(executionAudit.totalFees)}
                </span>
                <span className="text-[11px] text-muted-foreground block">Brokerage &amp; charges</span>
              </div>
              <div className="rounded-xl border border-border bg-background/60 p-3 space-y-1">
                <span className="text-[11px] font-semibold text-muted-foreground block">Net P&amp;L</span>
                <span className={`text-sm sm:text-base font-black font-mono block ${executionAudit.totalNetPnl >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
                  {displayCardMoney(executionAudit.totalNetPnl)}
                </span>
                <span className="text-[11px] text-muted-foreground block">After fees</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Trade Detail Modal */}
      <TradeDetailModal
        trade={inspectedTrade}
        onClose={() => setInspectedTrade(null)}
        currencySymbol={currencySymbol}
      />
    </div>
  );
}
