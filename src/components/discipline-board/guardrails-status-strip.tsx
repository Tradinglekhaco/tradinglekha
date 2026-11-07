"use client";

import React from "react";
import { ShieldCheck, ShieldAlert, AlertTriangle, Clock, CheckCircle2 } from "lucide-react";

interface GuardrailsStatusStripProps {
  todayTradesCount?: number;
  maxDailyTrades?: number;
  lastTradeMinutesAgo?: number;
  lastTradePnl?: number;
  revengeTradeDetected?: boolean;
  onInspectBreach?: () => void;
}

export function GuardrailsStatusStrip({
  todayTradesCount = 2,
  maxDailyTrades = 3,
  revengeTradeDetected = false,
}: GuardrailsStatusStripProps) {
  const isTradeLimitBreached = todayTradesCount > maxDailyTrades;
  const isAtLimit = todayTradesCount === maxDailyTrades;
  const hasAlert = isTradeLimitBreached || revengeTradeDetected;

  const statusCardClasses = hasAlert
    ? "bg-[#2b1418] border-[#4d2027] text-[#f87171]"
    : isAtLimit
    ? "bg-[#291e0f] border-[#4a3518] text-[#fbbf24]"
    : "bg-[#141514] border-[#262926] text-[#A1A1AA]";

  const iconContainerClasses = hasAlert
    ? "bg-[#3b1219] text-[#f87171] border-[#4d2027]"
    : isAtLimit
    ? "bg-[#382613] text-[#fbbf24] border-[#4a3518]"
    : "bg-[#13261a] text-[#4ade80] border-[#1e3f2b]";

  return (
    <div
      className={`rounded-xl border p-4 transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-xs ${statusCardClasses}`}
    >
      {/* Left: Overall Status Pill & Label */}
      <div className="flex items-center gap-3 min-w-0">
        <div
          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${iconContainerClasses}`}
        >
          {hasAlert ? (
            <ShieldAlert size={14} strokeWidth={1.75} />
          ) : isAtLimit ? (
            <AlertTriangle size={14} strokeWidth={1.75} />
          ) : (
            <ShieldCheck size={14} strokeWidth={1.75} />
          )}
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-bold text-[#F4F4F2] text-xs">
              {hasAlert
                ? "Active Risk Guardrail Alert"
                : isAtLimit
                ? "Daily Trade Cap Reached"
                : "Active Session Guardrails Normal"}
            </span>
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#191A19] border border-[#262926] text-[#F4F4F2] font-semibold">
              Live Protection
            </span>
          </div>
          <p className="text-[11px] text-[#A1A1AA] truncate mt-0.5">
            {hasAlert
              ? "A rule limit was exceeded. Take a 15-minute mental reset before executing again."
              : isAtLimit
              ? "You have used all 3 planned trades for today. Step away to protect realized gains."
              : "All 3 risk boundaries respected. Zero compulsive overtrading detected today."}
          </p>
        </div>
      </div>

      {/* Right: Key Telemetry Status Pills */}
      <div className="flex items-center gap-2.5 flex-wrap shrink-0">
        {/* Trade Cap Pill */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#191A19] border border-[#262926] text-[#F4F4F2] text-xs font-mono">
          <span className="text-[#A1A1AA]">Trades Today:</span>
          <span
            className={`font-bold ${
              isTradeLimitBreached
                ? "text-[#f87171]"
                : isAtLimit
                ? "text-[#fbbf24]"
                : "text-[#F4F4F2]"
            }`}
          >
            {todayTradesCount} / {maxDailyTrades} max
          </span>
        </div>

        {/* Revenge Tilt Detector Pill */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#191A19] border border-[#262926] text-[#F4F4F2] text-xs font-mono">
          <Clock size={12} strokeWidth={1.75} className="text-[#A1A1AA]" />
          <span className="text-[#A1A1AA]">Revenge Risk:</span>
          <span
            className={`font-bold ${
              revengeTradeDetected ? "text-[#f87171]" : "text-[#4ade80]"
            }`}
          >
            {revengeTradeDetected ? "Rapid Re-entry" : "0 detected"}
          </span>
        </div>

        {/* Stop-Loss Integrity Pill */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#191A19] border border-[#262926] text-[#F4F4F2] text-xs font-mono">
          <CheckCircle2 size={12} strokeWidth={1.75} className="text-[#4ade80]" />
          <span className="text-[#A1A1AA]">Stop Loss:</span>
          <span className="font-bold text-[#F4F4F2]">100% defined</span>
        </div>
      </div>
    </div>
  );
}
