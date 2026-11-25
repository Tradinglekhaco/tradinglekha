'use client';

import React, { useState, useMemo } from "react";
import { Trophy, AlertTriangle, CheckCircle2, SlidersHorizontal } from "lucide-react";

interface PropFirmTrackerProps {
  trades: any[];
  currencySymbol: string;
  hidePnl: boolean;
  formatMoney: (val: number) => string;
}

export function PropFirmTracker({
  trades,
  currencySymbol,
  hidePnl,
  formatMoney,
}: PropFirmTrackerProps) {
  const [accountSize, setAccountSize] = useState(100000);
  const [profitTargetPct, setProfitTargetPct] = useState(8);
  const [dailyLossPct, setDailyLossPct] = useState(4);
  const [maxDrawdownPct, setMaxDrawdownPct] = useState(8);
  const [isEditing, setIsEditing] = useState(false);

  const metrics = useMemo(() => {
    let totalPnl = 0;
    let peak = 0;
    let maxDd = 0;
    let todayPnl = 0;
    const todayStr = new Date().toISOString().slice(0, 10);

    const sorted = [...(trades || [])].sort((a, b) => {
      const da = new Date(a.closedAt || a.openedAt || a.entryTime || a.createdAt || 0).getTime();
      const db = new Date(b.closedAt || b.openedAt || b.entryTime || b.createdAt || 0).getTime();
      return da - db;
    });

    sorted.forEach((t) => {
      const p = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);
      totalPnl += p;
      if (totalPnl > peak) peak = totalPnl;
      const dd = peak - totalPnl;
      if (dd > maxDd) maxDd = dd;

      const d = new Date(t.closedAt || t.openedAt || t.entryTime || t.createdAt || 0);
      if (!isNaN(d.getTime()) && d.toISOString().slice(0, 10) === todayStr) {
        todayPnl += p;
      }
    });

    const targetAmt = (accountSize * profitTargetPct) / 100;
    const dailyLimitAmt = (accountSize * dailyLossPct) / 100;
    const maxDdLimitAmt = (accountSize * maxDrawdownPct) / 100;

    const targetProgress = targetAmt > 0 ? Math.max(0, Math.min(100, Math.round((totalPnl / targetAmt) * 100))) : 0;
    const dailyLossUsed = todayPnl < 0 ? Math.abs(todayPnl) : 0;
    const dailyDdProgress = dailyLimitAmt > 0 ? Math.min(100, Math.round((dailyLossUsed / dailyLimitAmt) * 100)) : 0;
    const maxDdProgress = maxDdLimitAmt > 0 ? Math.min(100, Math.round((maxDd / maxDdLimitAmt) * 100)) : 0;

    const status =
      dailyLossUsed >= dailyLimitAmt || maxDd >= maxDdLimitAmt
        ? "Limit Breached"
        : totalPnl >= targetAmt
        ? "Target Passed"
        : dailyDdProgress >= 75 || maxDdProgress >= 75
        ? "At Risk"
        : "On Track";

    return {
      totalPnl,
      targetAmt,
      targetProgress,
      dailyLossUsed,
      dailyLimitAmt,
      dailyDdProgress,
      maxDd,
      maxDdLimitAmt,
      maxDdProgress,
      status,
    };
  }, [trades, accountSize, profitTargetPct, dailyLossPct, maxDrawdownPct]);

  const displayMoney = (val: number) => (hidePnl ? "••••••" : formatMoney(val));

  return (
    <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Trophy size={16} className="text-emerald-500" />
            <h3 className="text-base font-bold text-foreground">Prop Firm Challenge Tracker</h3>
            <span
              className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                metrics.status === "Target Passed"
                  ? "bg-emerald-500/15 text-emerald-500 border-emerald-500/30"
                  : metrics.status === "Limit Breached"
                  ? "bg-rose-500/15 text-rose-500 border-rose-500/30"
                  : metrics.status === "At Risk"
                  ? "bg-amber-500/15 text-amber-500 border-amber-500/30"
                  : "bg-blue-500/15 text-blue-500 border-blue-500/30"
              }`}
            >
              {metrics.status}
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Track profit target, daily drawdown, and overall max drawdown against your funded challenge rules.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsEditing((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-secondary/50 hover:bg-secondary text-xs font-semibold text-foreground cursor-pointer self-start sm:self-auto"
        >
          <SlidersHorizontal size={13} />
          {isEditing ? "Done" : "Configure Rules"}
        </button>
      </div>

      {isEditing && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-secondary/30 border border-border/60 text-xs">
          <div>
            <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
              Account Size ({currencySymbol})
            </label>
            <input
              type="number"
              value={accountSize}
              onChange={(e) => setAccountSize(Math.max(1000, Number(e.target.value) || 1000))}
              className="w-full h-8 px-2.5 rounded-lg border border-border bg-background font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
              Profit Target (%)
            </label>
            <input
              type="number"
              value={profitTargetPct}
              onChange={(e) => setProfitTargetPct(Math.max(1, Number(e.target.value) || 1))}
              className="w-full h-8 px-2.5 rounded-lg border border-border bg-background font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
              Daily Loss Limit (%)
            </label>
            <input
              type="number"
              value={dailyLossPct}
              onChange={(e) => setDailyLossPct(Math.max(1, Number(e.target.value) || 1))}
              className="w-full h-8 px-2.5 rounded-lg border border-border bg-background font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
              Max Drawdown (%)
            </label>
            <input
              type="number"
              value={maxDrawdownPct}
              onChange={(e) => setMaxDrawdownPct(Math.max(1, Number(e.target.value) || 1))}
              className="w-full h-8 px-2.5 rounded-lg border border-border bg-background font-mono"
            />
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Profit Target Progress */}
        <div className="p-4 rounded-xl bg-secondary/30 border border-border/60 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-foreground">Profit Target ({profitTargetPct}%)</span>
            <span className="font-mono font-bold text-emerald-500">{metrics.targetProgress}%</span>
          </div>
          <div className="h-2.5 rounded-full bg-secondary overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-500"
              style={{ width: `${metrics.targetProgress}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] font-mono text-muted-foreground">
            <span>{displayMoney(metrics.totalPnl)}</span>
            <span>Goal: {displayMoney(metrics.targetAmt)}</span>
          </div>
        </div>

        {/* Daily Drawdown */}
        <div className="p-4 rounded-xl bg-secondary/30 border border-border/60 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-foreground">Daily Drawdown ({dailyLossPct}%)</span>
            <span className={`font-mono font-bold ${metrics.dailyDdProgress >= 75 ? "text-rose-500" : "text-foreground"}`}>
              {metrics.dailyDdProgress}% used
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-secondary overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                metrics.dailyDdProgress >= 75 ? "bg-rose-500" : "bg-amber-500"
              }`}
              style={{ width: `${metrics.dailyDdProgress}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] font-mono text-muted-foreground">
            <span>Today: {displayMoney(-metrics.dailyLossUsed)}</span>
            <span>Max: {displayMoney(-metrics.dailyLimitAmt)}</span>
          </div>
        </div>

        {/* Max Overall Drawdown */}
        <div className="p-4 rounded-xl bg-secondary/30 border border-border/60 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-foreground">Max Drawdown ({maxDrawdownPct}%)</span>
            <span className={`font-mono font-bold ${metrics.maxDdProgress >= 75 ? "text-rose-500" : "text-foreground"}`}>
              {metrics.maxDdProgress}% used
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-secondary overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                metrics.maxDdProgress >= 75 ? "bg-rose-500" : "bg-blue-500"
              }`}
              style={{ width: `${metrics.maxDdProgress}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] font-mono text-muted-foreground">
            <span>Peak DD: {displayMoney(-metrics.maxDd)}</span>
            <span>Limit: {displayMoney(-metrics.maxDdLimitAmt)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
