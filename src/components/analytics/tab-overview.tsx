"use client";

import React, { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { formatSmartCompactPnl, formatCompactCurrencyBySystem } from "@/lib/utils";
import { HeadingTooltip } from "@/components/lightswind/tooltip";
import {
  TrendingUp,
  TrendingDown,
  Layers,
  ArrowUpRight,
  ArrowDownRight,
  CheckCircle2,
  XCircle,
  HelpCircle,
  ShieldCheck,
  Target,
  Crosshair,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from "recharts";
import { TradeDetailModal } from "@/components/trade-detail-modal";
import { AnimatedCounter } from "@/components/ui/animated-counter";

interface TabOverviewProps {
  trades: any[];
  currencySymbol: string;
  hidePnl: boolean;
  formatMoney: (val: number) => string;
}

export function TabOverview({
  trades,
  currencySymbol,
  hidePnl,
  formatMoney,
}: TabOverviewProps) {
  // Safe display for money respecting hidePnl (formatMoney already includes +/- sign)
  const activeCurrencyCode = currencySymbol === "₹" ? "INR" : "USD";
  const displayMoney = (val: number) => (hidePnl ? "••••••" : formatMoney(val));
  const formatCompactCardPnl = (val: number, compactThreshold = 10000) =>
    formatSmartCompactPnl(val, activeCurrencyCode, Math.abs(val) >= compactThreshold);
  const [inspectedTrade, setInspectedTrade] = useState<any | null>(null);

  // Compute Overview Metrics
  const stats = useMemo(() => {
    let grossProfit = 0;
    let grossLoss = 0;
    let netPnl = 0;
    let grossPnl = 0;
    let winCount = 0;
    let lossCount = 0;
    let bestTrade: number | null = null;
    let bestTradeObj: any = null;
    let worstTrade: number | null = null;
    let worstTradeObj: any = null;
    let totalRiskReward = 0;
    let rrCount = 0;

    trades.forEach((t) => {
      const pnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);
      const tradeGross = Number(
        t.grossPnl ?? pnl + Number(t.fees ?? t.brokerage ?? 0)
      );
      netPnl += pnl;
      grossPnl += tradeGross;

      if (pnl > 0) {
        winCount++;
        grossProfit += pnl;
        if (bestTrade === null || pnl > bestTrade) {
          bestTrade = pnl;
          bestTradeObj = t;
        }
      } else if (pnl < 0) {
        lossCount++;
        grossLoss += Math.abs(pnl);
        if (worstTrade === null || pnl < worstTrade) {
          worstTrade = pnl;
          worstTradeObj = t;
        }
      }

      const rr = Number(t.riskReward ?? t.rMultiple ?? 0);
      if (rr > 0) {
        totalRiskReward += rr;
        rrCount++;
      }
    });

    const totalTrades = trades.length;
    const decidedTrades = winCount + lossCount;
    const winRate = decidedTrades > 0 ? (winCount / decidedTrades) * 100 : 0;
    const profitFactor =
      grossLoss === 0
        ? grossProfit > 0
          ? 99.99
          : 0
        : grossProfit / grossLoss;
    const avgWin = winCount > 0 ? grossProfit / winCount : 0;
    const avgLoss = lossCount > 0 ? grossLoss / lossCount : 0;
    const payoffRatio = avgLoss > 0 ? avgWin / avgLoss : 0;

    return {
      netPnl,
      grossPnl,
      grossProfit,
      grossLoss,
      totalTrades,
      winCount,
      lossCount,
      winRate,
      profitFactor,
      payoffRatio,
      bestTrade: bestTrade ?? 0,
      bestTradeObj,
      worstTrade: worstTrade ?? 0,
      worstTradeObj,
    };
  }, [trades]);

  // Chronological Cumulative Equity Curve
  const cumulativeData = useMemo(() => {
    if (trades.length === 0) return [];

    const sorted = [...trades].sort((a, b) => {
      const dA = new Date(a.entryTime || a.openedAt || a.createdAt || 0).getTime();
      const dB = new Date(b.entryTime || b.openedAt || b.createdAt || 0).getTime();
      return dA - dB;
    });

    let running = 0;
    const currentYear = new Date().getFullYear();
    return sorted.map((t, idx) => {
      const pnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);
      running += pnl;
      const rawExecDate = t.entryTime || t.openedAt || t.closedAt || t.exitTime;
      const rawDate = rawExecDate || t.createdAt;
      const d = rawDate ? new Date(rawDate) : null;
      const isValidDate = d && !isNaN(d.getTime());
      const label = isValidDate
        ? d.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            ...(d.getFullYear() !== currentYear ? { year: "numeric" } : {}),
          })
        : "No date";
      const timeLabel = isValidDate
        ? d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false })
        : "";
      return {
        tradeIndex: idx + 1,
        dateLabel: rawExecDate ? label : `${label} (logged)`,
        timeLabel,
        symbol: t.symbol || "TRADE",
        tradePnl: pnl,
        cumulativePnl: running,
        trade: t,
      };
    });
  }, [trades]);

  // 6-Axis Performance Radar Data & Composite Score ("Spider Web" Graph)
  const radarMetrics = useMemo(() => {
    if (trades.length === 0) {
      return {
        radarData: [
          { metric: "Win %", value: 0, rawText: "0%" },
          { metric: "Profit Factor", value: 0, rawText: "0.00" },
          { metric: "Avg Win/Loss", value: 0, rawText: "0.00" },
          { metric: "Recovery", value: 0, rawText: "0.00" },
          { metric: "DD Control", value: 100, rawText: "100%" },
          { metric: "Consistency", value: 0, rawText: "0%" },
        ],
        compositeScore: 0,
        rating: "No Data",
        avgWin: 0,
        avgLoss: 0,
        winLossRatio: 0,
        maxDD: 0,
      };
    }

    const wrScore = Math.min(100, Math.max(0, Math.round(stats.winRate)));
    const pfScore = Math.min(100, Math.max(0, Math.round((stats.profitFactor / 2.5) * 100)));

    const winTrades = trades.filter((t) => Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0) > 0);
    const lossTrades = trades.filter((t) => Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0) < 0);
    const avgWin = winTrades.length > 0 ? stats.grossProfit / winTrades.length : 0;
    const avgLoss = lossTrades.length > 0 ? stats.grossLoss / lossTrades.length : 0;
    const winLossRatio = avgLoss > 0 ? avgWin / avgLoss : avgWin > 0 ? 3.0 : 1.0;
    const winLossScore = Math.min(100, Math.max(0, Math.round((winLossRatio / 2.5) * 100)));

    // Calculate maximum drawdown from chronological trades
    const sorted = [...trades].sort((a, b) => {
      const dA = new Date(a.entryTime || a.openedAt || a.createdAt || 0).getTime();
      const dB = new Date(b.entryTime || b.openedAt || b.createdAt || 0).getTime();
      return dA - dB;
    });

    let running = 0;
    let peak = 0;
    let maxDD = 0;
    sorted.forEach((t) => {
      const pnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);
      running += pnl;
      if (running > peak) peak = running;
      const dd = peak - running;
      if (dd > maxDD) maxDD = dd;
    });

    const recoveryFactor = maxDD > 0 ? stats.netPnl / maxDD : stats.netPnl > 0 ? 5.0 : 0;
    const recoveryScore = Math.min(100, Math.max(0, Math.round((Math.max(0, recoveryFactor) / 3.0) * 100)));

    const ddContainment =
      maxDD > 0 && (stats.grossProfit + maxDD) > 0
        ? Math.max(0, Math.min(100, Math.round((1 - maxDD / (stats.grossProfit + maxDD)) * 100)))
        : stats.netPnl >= 0 ? 85 : 35;

    // Rule adherence / discipline consistency score
    const compliantCount = trades.filter((t) => t.followedPlan !== false).length;
    const planAdherence = trades.length > 0 ? (compliantCount / trades.length) * 100 : 0;
    const consistencyScore = Math.min(100, Math.max(0, Math.round(planAdherence || (stats.winRate * 0.7 + 20))));

    const isAllWins = stats.winCount > 0 && stats.lossCount === 0;
    const isAllLosses = stats.winCount === 0 && stats.lossCount > 0;
    const radarData = [
      { metric: "Win %", value: wrScore, rawText: `${stats.winRate.toFixed(1)}%` },
      { metric: "Profit Factor", value: pfScore, rawText: isAllWins ? "∞" : isAllLosses ? "0.00" : stats.profitFactor.toFixed(2) },
      { metric: "Avg Win/Loss", value: winLossScore, rawText: isAllWins ? "All Wins" : isAllLosses ? "All Losses" : `${winLossRatio.toFixed(2)}x` },
      { metric: "Recovery", value: recoveryScore, rawText: `${Math.max(0, recoveryFactor).toFixed(2)}` },
      { metric: "DD Control", value: ddContainment, rawText: `${ddContainment}%` },
      { metric: "Consistency", value: consistencyScore, rawText: `${consistencyScore}%` },
    ];

    const compositeScore = Math.round(
      (wrScore + pfScore + winLossScore + recoveryScore + ddContainment + consistencyScore) / 6
    );

    let rating = "Disciplined Edge";
    if (compositeScore >= 80) rating = "Elite Execution";
    else if (compositeScore < 50) rating = "High Leak Risk";
    else if (compositeScore < 65) rating = "Vulnerable to Tilt";

    return {
      radarData,
      compositeScore,
      rating,
      avgWin,
      avgLoss,
      winLossRatio,
      maxDD,
    };
  }, [trades, stats]);

  // Setups ranking: Pay most vs Cost most
  const setupRanking = useMemo(() => {
    const map = new Map<string, { pnl: number; trades: number; wins: number }>();
    trades.forEach((t) => {
      const name =
        t.setup?.name ||
        t.setupLegacy ||
        t.strategy?.name ||
        t.strategyId ||
        t.symbol ||
        "General Setup";
      const pnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);
      const existing = map.get(name) || { pnl: 0, trades: 0, wins: 0 };
      map.set(name, {
        pnl: existing.pnl + pnl,
        trades: existing.trades + 1,
        wins: existing.wins + (pnl > 0 ? 1 : 0),
      });
    });

    const list = Array.from(map.entries()).map(([name, s]) => ({
      name,
      pnl: s.pnl,
      trades: s.trades,
      winRate: Math.round((s.wins / s.trades) * 100),
      avgPnl: s.pnl / s.trades,
    }));

    const payMost = [...list].sort((a, b) => b.pnl - a.pnl).slice(0, 5);
    const costMost = [...list].sort((a, b) => a.pnl - b.pnl).slice(0, 5);

    return { payMost, costMost };
  }, [trades]);

  const [setupTab, setSetupTab] = useState<"pay" | "cost">("pay");

  return (
    <div className="space-y-6">
      {/* 1. Top Summary Strip (6 Uniformly Aligned Cards) */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
        {/* Total P&L (Net + Gross) */}
        <div className="p-4 rounded-2xl bg-card border border-border shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider block truncate">
              Net P&amp;L
            </span>
            <span className="text-[10px] font-mono text-muted-foreground shrink-0">
              <AnimatedCounter value={stats.totalTrades} />t
            </span>
          </div>
          <div
            className={`text-base sm:text-xl font-bold tracking-tight font-mono truncate my-1 ${
              stats.netPnl >= 0 ? "text-emerald-500" : "text-rose-500"
            }`}
            title={hidePnl ? undefined : formatMoney(stats.netPnl)}
          >
            {hidePnl ? (
              "••••••"
            ) : Math.abs(stats.netPnl) >= 10000 ? (
              formatCompactCardPnl(stats.netPnl)
            ) : (
              <AnimatedCounter
                value={Math.abs(stats.netPnl)}
                prefix={`${stats.netPnl >= 0 ? "+" : "-"}${currencySymbol}`}
                decimals={2}
                currency={activeCurrencyCode}
              />
            )}
          </div>
          <div className="flex items-center justify-between gap-1.5 text-[10px] truncate">
            <span className="text-muted-foreground font-medium uppercase tracking-wider shrink-0">
              Gross
            </span>
            <span
              className={`font-mono font-semibold truncate ${
                stats.grossPnl >= 0 ? "text-emerald-500/90" : "text-rose-500/90"
              }`}
              title={hidePnl ? undefined : formatMoney(stats.grossPnl)}
            >
              {hidePnl ? "••••••" : formatCompactCardPnl(stats.grossPnl, 1000)}
            </span>
          </div>
        </div>

        {/* Win Rate (Aligned Header with Mini Circular Ring) */}
        <div className="p-4 rounded-2xl bg-card border border-border shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider block">
              Win Rate
            </span>
            <div className="relative w-6 h-6 shrink-0">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                <circle
                  cx="18"
                  cy="18"
                  r="14"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="4"
                  className="text-muted/30"
                />
                <circle
                  cx="18"
                  cy="18"
                  r="14"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="4"
                  strokeDasharray="88"
                  strokeDashoffset={88 - (88 * stats.winRate) / 100}
                  strokeLinecap="round"
                  className="text-foreground transition-all duration-700"
                />
              </svg>
            </div>
          </div>
          <div className="text-base sm:text-xl font-bold tracking-tight font-mono text-foreground truncate my-1">
            <AnimatedCounter value={Math.round(stats.winRate)} suffix="%" />
          </div>
          <span className="text-[10px] text-muted-foreground truncate">
            {stats.winCount}W • {stats.lossCount}L
          </span>
        </div>

        {/* Avg Win vs Loss (formerly Payoff Ratio) */}
        <div className="p-4 rounded-2xl bg-card border border-border shadow-xs flex flex-col justify-between">
          <HeadingTooltip tip="How much larger your average winning trade is compared to your average losing trade." side="bottom">
            <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider block">
              Avg Win vs Loss
            </span>
          </HeadingTooltip>
          <div className="text-base sm:text-xl font-bold tracking-tight font-mono text-foreground truncate my-1">
            {stats.totalTrades === 0 ? (
              "—"
            ) : stats.winCount === 0 && stats.lossCount > 0 ? (
              <span className="text-rose-500">All Losses</span>
            ) : stats.lossCount > 0 ? (
              <>
                <AnimatedCounter value={stats.payoffRatio} decimals={2} suffix="x" />
              </>
            ) : stats.winCount > 0 ? (
              <span className="text-emerald-500">All Wins</span>
            ) : (
              "—"
            )}
          </div>
          <span className="text-[10px] text-muted-foreground truncate">
            {stats.totalTrades === 0
              ? "Log trades to calculate"
              : stats.winCount === 0 && stats.lossCount > 0
              ? "All loss trades"
              : stats.lossCount > 0
              ? `Avg win is ${stats.payoffRatio.toFixed(2)}× avg loss`
              : stats.winCount > 0
              ? "All win trades"
              : "No closed P&L yet"}
          </span>
        </div>

        {/* Profit Factor */}
        <div className="p-4 rounded-2xl bg-card border border-border shadow-xs flex flex-col justify-between">
          <HeadingTooltip tip="Total gross profits divided by total gross losses. Above 1.5 indicates a healthy edge." side="bottom">
            <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider block">
              Profit Factor
            </span>
          </HeadingTooltip>
          <div className="text-base sm:text-xl font-bold tracking-tight font-mono text-foreground truncate my-1">
            {stats.totalTrades === 0 ? (
              "—"
            ) : (stats.winCount === 0 && stats.lossCount > 0) || (stats.grossProfit === 0 && stats.grossLoss > 0) ? (
              <span className="text-rose-500">0.00</span>
            ) : stats.grossLoss === 0 && stats.grossProfit > 0 ? (
              <span className="text-emerald-500">∞</span>
            ) : (
              <AnimatedCounter value={stats.profitFactor} decimals={2} />
            )}
          </div>
          <span className="text-[10px] text-muted-foreground truncate">
            {stats.totalTrades === 0 ? "Log trades to calculate" : "Total profit / total loss"}
          </span>
        </div>

        {/* Best Trade (Auto-shrinking text, single sign, clickable to inspect) */}
        <div
          onClick={() => {
            if (stats.bestTradeObj) setInspectedTrade(stats.bestTradeObj);
          }}
          className={`p-4 rounded-2xl bg-card border border-border shadow-xs flex flex-col justify-between transition-all ${
            stats.bestTradeObj ? "hover:border-emerald-500/50 hover:shadow-sm cursor-pointer group" : ""
          }`}
          title={stats.bestTradeObj ? `Best trade: ${stats.bestTradeObj.symbol}. Click to inspect.` : undefined}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider block">
              Best Trade
            </span>
            {stats.bestTradeObj && (
              <span className="text-[9px] font-semibold text-emerald-500 opacity-0 group-hover:opacity-100 transition-opacity">
                View ↗
              </span>
            )}
          </div>
          <div
            className="text-base sm:text-xl font-bold tracking-tight font-mono text-emerald-500 truncate my-1"
            title={hidePnl || stats.totalTrades === 0 ? undefined : formatMoney(stats.bestTrade)}
          >
            {hidePnl ? (
              "••••••"
            ) : stats.totalTrades === 0 ? (
              "—"
            ) : Math.abs(stats.bestTrade) >= 10000 ? (
              formatCompactCardPnl(stats.bestTrade)
            ) : (
              <AnimatedCounter
                value={Math.abs(stats.bestTrade)}
                prefix={`${stats.bestTrade >= 0 ? "+" : "-"}${currencySymbol}`}
                decimals={2}
                currency={activeCurrencyCode}
              />
            )}
          </div>
          <span className="text-[10px] text-muted-foreground truncate">
            {stats.bestTradeObj ? `${stats.bestTradeObj.symbol || "Trade"} (click to view)` : "Peak single gain"}
          </span>
        </div>

        {/* Worst Trade (Auto-shrinking text, single sign, clickable to inspect) */}
        <div
          onClick={() => {
            if (stats.worstTradeObj) setInspectedTrade(stats.worstTradeObj);
          }}
          className={`p-4 rounded-2xl bg-card border border-border shadow-xs flex flex-col justify-between transition-all ${
            stats.worstTradeObj ? "hover:border-rose-500/50 hover:shadow-sm cursor-pointer group" : ""
          }`}
          title={stats.worstTradeObj ? `Worst trade: ${stats.worstTradeObj.symbol}. Click to inspect.` : undefined}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider block">
              Worst Trade
            </span>
            {stats.worstTradeObj && (
              <span className="text-[9px] font-semibold text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity">
                View ↗
              </span>
            )}
          </div>
          <div
            className="text-base sm:text-xl font-bold tracking-tight font-mono text-rose-500 truncate my-1"
            title={hidePnl ? undefined : formatMoney(stats.worstTrade)}
          >
            {hidePnl ? (
              "••••••"
            ) : Math.abs(stats.worstTrade) >= 10000 ? (
              formatCompactCardPnl(stats.worstTrade)
            ) : (
              <AnimatedCounter
                value={Math.abs(stats.worstTrade)}
                prefix={`${stats.worstTrade < 0 ? "-" : "+"}${currencySymbol}`}
                decimals={2}
                currency={activeCurrencyCode}
              />
            )}
          </div>
          <span className="text-[10px] text-muted-foreground truncate">
            {stats.worstTradeObj ? `${stats.worstTradeObj.symbol || "Trade"} (click to view)` : "Max single loss"}
          </span>
        </div>
      </div>

      {/* 2. Middle Row: Cumulative P&L Curve & 6-Axis Execution Radar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Cumulative P&L Graph (7 cols) */}
        <div className="lg:col-span-7 rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <HeadingTooltip tip="Running total of your realized P&L across every closed trade in the selected timeframe." side="bottom">
                <h3 className="text-sm font-bold text-foreground">Cumulative P&L</h3>
              </HeadingTooltip>
              <p className="text-xs text-muted-foreground">
                Account equity trajectory over trades in this view
              </p>
            </div>
            <div className="text-right">
              <span
                className={`text-base font-bold font-mono ${
                  stats.netPnl >= 0 ? "text-emerald-500" : "text-rose-500"
                }`}
              >
                {displayMoney(stats.netPnl)}
              </span>
            </div>
          </div>

          <div className="h-64 sm:h-72 w-full">
            {cumulativeData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={cumulativeData}
                  margin={{ top: 10, right: 10, left: -15, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="pnlGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="currentColor" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="currentColor" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="tradeIndex"
                    stroke="#888888"
                    fontSize={11}
                    tickLine={false}
                    axisLine={{ stroke: "rgba(150,150,150,0.2)" }}
                  />
                  <YAxis
                    stroke="#888888"
                    fontSize={11}
                    tickLine={false}
                    width={60}
                    axisLine={{ stroke: "rgba(150,150,150,0.2)" }}
                    tickFormatter={(val) =>
                      hidePnl
                        ? "•••"
                        : formatCompactCurrencyBySystem(Number(val), activeCurrencyCode, {
                            compactFromThousand: true,
                          })
                    }
                  />
                  <ReferenceLine y={0} stroke="rgba(150,150,150,0.3)" strokeDasharray="3 3" />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload || !payload.length) return null;
                      const d = payload[0].payload;
                      return (
                        <div className="bg-popover text-popover-foreground border border-border p-2.5 rounded-xl shadow-lg text-xs font-mono space-y-1">
                          <p className="text-muted-foreground font-sans font-medium">
                            Trade #{d.tradeIndex} • {d.dateLabel}{d.timeLabel ? ` ${d.timeLabel}` : ""}
                          </p>
                          <p className="font-bold text-foreground font-sans">{d.symbol}</p>
                          <div className="flex items-center justify-between gap-4 pt-1 border-t border-border/40">
                            <span className="text-muted-foreground">Trade P&L:</span>
                            <span
                              className={`font-bold ${
                                d.tradePnl >= 0 ? "text-emerald-500" : "text-rose-500"
                              }`}
                            >
                              {displayMoney(d.tradePnl)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-4">
                            <span className="text-muted-foreground">Cumulative:</span>
                            <span
                              className={`font-bold ${
                                d.cumulativePnl >= 0 ? "text-emerald-500" : "text-rose-500"
                              }`}
                            >
                              {displayMoney(d.cumulativePnl)}
                            </span>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="cumulativePnl"
                    stroke="currentColor"
                    strokeWidth={2.2}
                    fillOpacity={1}
                    fill="url(#pnlGrad)"
                    className="text-foreground"
                    dot={(props: any) => {
                      const { cx, cy, index } = props;
                      if (typeof cx !== "number" || typeof cy !== "number" || cumulativeData.length === 0) return null;
                      if (index !== cumulativeData.length - 1) return null;
                      const lastPnl = cumulativeData[cumulativeData.length - 1]?.cumulativePnl ?? 0;
                      const dotColor = lastPnl >= 0 ? "#10b981" : "#f43f5e";
                      return (
                        <g key={`overview-last-${index}`}>
                          <circle cx={cx} cy={cy} r={6} fill={dotColor} opacity={0.35}>
                            <animate attributeName="r" values="4;12;4" dur="1.8s" repeatCount="indefinite" />
                            <animate attributeName="opacity" values="0.65;0;0.65" dur="1.8s" repeatCount="indefinite" />
                          </circle>
                          <circle cx={cx} cy={cy} r={4} fill={dotColor} stroke="hsl(var(--card))" strokeWidth={1.75} />
                        </g>
                      );
                    }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-muted-foreground">
                No trades recorded for this window
              </div>
            )}
          </div>
        </div>

        {/* 6-Axis Performance Radar ("Spider Web" Graph) replacing P&L Calendar (5 cols) */}
        <div className="lg:col-span-5 rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div>
              <HeadingTooltip tip="6-axis radar measuring Win Rate, Profit Factor, Avg Win/Loss, Consistency, Risk Control, and Discipline." side="bottom">
                <h3 className="text-sm font-bold text-foreground">Execution Radar</h3>
              </HeadingTooltip>
              <p className="text-xs text-muted-foreground">
                6-axis multi-factor discipline &amp; edge telemetry
              </p>
            </div>
            <div className="text-right">
              <span className="text-[10px] uppercase font-bold text-muted-foreground font-mono block">
                Composite Score
              </span>
              <div className="flex items-center justify-end gap-1.5 mt-0.5">
                <span className="text-base font-extrabold font-mono text-foreground">
                  {radarMetrics.compositeScore}/100
                </span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  radarMetrics.compositeScore >= 75
                    ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20"
                    : radarMetrics.compositeScore >= 55
                    ? "bg-primary/10 text-primary border border-primary/20"
                    : "bg-rose-500/10 text-rose-500 border border-rose-500/20"
                }`}>
                  {radarMetrics.rating}
                </span>
              </div>
            </div>
          </div>

          {/* Radar Chart Visual */}
          <div className="h-56 sm:h-60 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarMetrics.radarData} margin={{ top: 10, right: 20, bottom: 10, left: 20 }}>
                <PolarGrid stroke="rgba(150, 150, 150, 0.2)" />
                <PolarAngleAxis
                  dataKey="metric"
                  tick={{ fill: "#888888", fontSize: 10, fontWeight: 600 }}
                />
                <PolarRadiusAxis
                  angle={30}
                  domain={[0, 100]}
                  stroke="transparent"
                  tick={false}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0].payload;
                    return (
                      <div className="bg-popover border border-border px-2.5 py-1.5 rounded-xl text-xs font-mono shadow-md">
                        <span className="text-muted-foreground">{d.metric}: </span>
                        <span className="font-bold text-foreground">{d.rawText}</span>
                        <span className="text-[10px] text-muted-foreground ml-1">({d.value}/100)</span>
                      </div>
                    );
                  }}
                />
                <Radar
                  name="Edge"
                  dataKey="value"
                  stroke="currentColor"
                  strokeWidth={2}
                  fill="currentColor"
                  fillOpacity={0.25}
                  className="text-foreground"
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          {/* Key Metric Strip underneath Spider Web */}
          <div className="grid grid-cols-4 gap-1.5 sm:gap-2 pt-3 border-t border-border/50 text-center font-mono">
            <div className="min-w-0">
              <span className="text-[9px] uppercase tracking-wider text-muted-foreground block font-sans">
                Max DD
              </span>
              <span className="text-[11px] sm:text-xs font-bold text-rose-500 whitespace-nowrap block truncate" title={displayMoney(-radarMetrics.maxDD)}>
                {hidePnl ? "••••••" : formatSmartCompactPnl(-radarMetrics.maxDD, currencySymbol === "₹" ? "INR" : "USD", true)}
              </span>
            </div>
            <div className="min-w-0">
              <span className="text-[9px] uppercase tracking-wider text-muted-foreground block font-sans">
                Avg Win
              </span>
              <span className="text-[11px] sm:text-xs font-bold text-emerald-500 whitespace-nowrap block truncate" title={displayMoney(radarMetrics.avgWin)}>
                {hidePnl ? "••••••" : formatSmartCompactPnl(radarMetrics.avgWin, currencySymbol === "₹" ? "INR" : "USD", true)}
              </span>
            </div>
            <div className="min-w-0">
              <span className="text-[9px] uppercase tracking-wider text-muted-foreground block font-sans">
                Avg Loss
              </span>
              <span className="text-[11px] sm:text-xs font-bold text-rose-500 whitespace-nowrap block truncate" title={displayMoney(-radarMetrics.avgLoss)}>
                {hidePnl ? "••••••" : formatSmartCompactPnl(-radarMetrics.avgLoss, currencySymbol === "₹" ? "INR" : "USD", true)}
              </span>
            </div>
            <div className="min-w-0">
              <span className="text-[9px] uppercase tracking-wider text-muted-foreground block font-sans">
                Win/Loss
              </span>
              <span className={`text-[11px] sm:text-xs font-bold whitespace-nowrap block ${
                stats.winCount > 0 && stats.lossCount === 0
                  ? "text-emerald-500"
                  : stats.winCount === 0 && stats.lossCount > 0
                  ? "text-rose-500"
                  : "text-foreground"
              }`}>
                {stats.totalTrades === 0
                  ? "—"
                  : stats.winCount > 0 && stats.lossCount === 0
                  ? "All Wins"
                  : stats.winCount === 0 && stats.lossCount > 0
                  ? "All Losses"
                  : `${radarMetrics.winLossRatio.toFixed(2)}x`}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Bottom Row: Setup Profitability Rankings with Magnetic Switcher */}
      <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <HeadingTooltip tip="Ranks your Playbook setups from highest net profit to biggest drawdown so you can double down on your edge." side="bottom">
              <h3 className="text-sm font-bold text-foreground">Setups That Pay vs Cost</h3>
            </HeadingTooltip>
            <p className="text-xs text-muted-foreground">
              Ranked setup performance derived directly from your execution records
            </p>
          </div>
          {/* Magnetic Tab Switcher */}
          <div className="flex items-center gap-1 bg-secondary/80 p-1 rounded-xl border border-border self-start">
            <button
              type="button"
              onClick={() => setSetupTab("pay")}
              className={`relative px-3.5 py-1 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                setupTab === "pay"
                  ? "text-foreground font-bold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {setupTab === "pay" && (
                <motion.div
                  layoutId="setupRankingTab"
                  className="absolute inset-0 bg-card rounded-lg shadow-xs border border-border/60"
                  transition={{ type: "spring", stiffness: 450, damping: 35 }}
                />
              )}
              <span className="relative z-10">Pay Most</span>
            </button>
            <button
              type="button"
              onClick={() => setSetupTab("cost")}
              className={`relative px-3.5 py-1 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                setupTab === "cost"
                  ? "text-foreground font-bold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {setupTab === "cost" && (
                <motion.div
                  layoutId="setupRankingTab"
                  className="absolute inset-0 bg-card rounded-lg shadow-xs border border-border/60"
                  transition={{ type: "spring", stiffness: 450, damping: 35 }}
                />
              )}
              <span className="relative z-10">Cost Most</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {(setupTab === "pay" ? setupRanking.payMost : setupRanking.costMost).map((s) => (
            <div
              key={s.name}
              className="p-3.5 rounded-2xl bg-secondary/30 border border-border/60 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <span className="text-xs font-bold text-foreground truncate block">
                  {s.name}
                </span>
                <span className="text-[11px] text-muted-foreground">
                  {s.trades} trades • {s.winRate}% win rate
                </span>
              </div>
              <div className="text-right shrink-0">
                <span
                  className={`text-sm font-bold font-mono block ${
                    s.pnl >= 0 ? "text-emerald-500" : "text-rose-500"
                  }`}
                >
                  {displayMoney(s.pnl)}
                </span>
                <span className="text-[10px] text-muted-foreground font-mono">
                  avg {displayMoney(s.avgPnl)}
                </span>
              </div>
            </div>
          ))}
          {(setupTab === "pay" ? setupRanking.payMost : setupRanking.costMost).length === 0 && (
            <div className="col-span-2 text-center py-6 text-xs text-muted-foreground">
              No setup data available for this range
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
