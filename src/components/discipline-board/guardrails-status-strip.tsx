"use client";

import React from "react";
import { ShieldCheck, ShieldAlert, AlertTriangle, Clock } from "lucide-react";

export interface GuardrailsStatusStripProps {
  todayTradesCount?: number;
  maxDailyTrades?: number;
  lastTradeMinutesAgo?: number;
  lastTradePnl?: number;
  revengeTradeDetected?: boolean;
  onInspectBreach?: () => void;
  onOpenRules?: () => void;
}

export function GuardrailsStatusStrip({
  todayTradesCount = 2,
  maxDailyTrades = 3,
  revengeTradeDetected = false,
  onOpenRules,
}: GuardrailsStatusStripProps) {
  const isTradeLimitBreached = todayTradesCount > maxDailyTrades;
  const isAtLimit = todayTradesCount === maxDailyTrades;
  const hasAlert = isTradeLimitBreached || revengeTradeDetected;

  const statusCardClasses = hasAlert
    ? "border-rose-500/30 bg-card"
    : isAtLimit
    ? "border-amber-500/30 bg-card"
    : "border-border bg-card";

  const iconContainerClasses = hasAlert
    ? "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20"
    : isAtLimit
    ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
    : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20";

  return (
    <div
      className={`w-full max-w-full overflow-hidden rounded-2xl border p-3.5 sm:p-4.5 transition-all flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 sm:gap-4 text-xs shadow-xs min-w-0 ${statusCardClasses}`}
    >
      {/* Left: Overall Status Pill & Label */}
      <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1 max-w-full w-full">
        <div
          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border mt-0.5 sm:mt-0 ${iconContainerClasses}`}
        >
          {hasAlert ? (
            <ShieldAlert size={16} strokeWidth={1.75} />
          ) : isAtLimit ? (
            <AlertTriangle size={16} strokeWidth={1.75} />
          ) : (
            <ShieldCheck size={16} strokeWidth={1.75} />
          )}
        </div>

        <div className="min-w-0 flex-1 max-w-full overflow-hidden">
          <div className="flex items-center gap-2 flex-wrap min-w-0">
            <span className="font-bold text-foreground text-xs sm:text-sm tracking-tight truncate max-w-full">
              {hasAlert
                ? "Active Risk Guardrail Alert"
                : isAtLimit
                ? "Daily Trade Cap Reached"
                : "Active Session Guardrails Normal"}
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-secondary border border-border text-muted-foreground font-semibold shrink-0">
              Live Protection
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5 break-words whitespace-normal leading-relaxed max-w-full">
            {hasAlert
              ? "A rule limit was exceeded. Take a 15-minute mental reset before executing again."
              : isAtLimit
              ? "You have used all 3 planned trades for today. Step away to protect realized gains."
              : "All risk boundaries respected. Zero compulsive overtrading detected today."}
          </p>
        </div>
      </div>

      {/* Right: Key Telemetry Status Pills */}
      <div className="flex items-center gap-2 flex-wrap shrink-0 w-full lg:w-auto max-w-full min-w-0">
        {/* Trade Cap Pill */}
        <div className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 py-1.5 rounded-xl bg-secondary/60 border border-border text-foreground text-xs font-mono shadow-2xs">
          <span className="text-muted-foreground text-[11px]">Trades Today:</span>
          <span
            className={`font-bold ${
              isTradeLimitBreached
                ? "text-rose-600 dark:text-rose-400"
                : isAtLimit
                ? "text-amber-600 dark:text-amber-400"
                : "text-foreground"
            }`}
          >
            {todayTradesCount} / {maxDailyTrades} max
          </span>
        </div>

        {/* Revenge Tilt Detector Pill */}
        <div className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 py-1.5 rounded-xl bg-secondary/60 border border-border text-foreground text-xs font-mono shadow-2xs">
          <Clock size={12} strokeWidth={1.75} className="text-muted-foreground" />
          <span className="text-muted-foreground text-[11px]">Revenge Risk:</span>
          <span
            className={`font-bold ${
              revengeTradeDetected ? "text-rose-600 dark:text-rose-400" : "text-emerald-600 dark:text-emerald-400"
            }`}
          >
            {revengeTradeDetected ? "Rapid Re-entry" : "0 detected"}
          </span>
        </div>

        {/* Stop-Loss Integrity Pill */}
        <div className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 py-1.5 rounded-xl bg-secondary/60 border border-border text-foreground text-xs font-mono shadow-2xs">
          <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
          <span className="text-muted-foreground text-[11px]">Stop Loss:</span>
          <span className="font-bold text-foreground">100% defined</span>
        </div>

        {/* Optional Action Trigger */}
        {onOpenRules && (
          <button
            type="button"
            onClick={onOpenRules}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-secondary/80 border border-border text-xs font-mono text-muted-foreground hover:text-foreground transition-all cursor-pointer shadow-2xs active:scale-95"
          >
            Rules
          </button>
        )}
      </div>
    </div>
  );
}
