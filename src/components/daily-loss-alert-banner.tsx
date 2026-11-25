'use client';

import React, { useState, useEffect, useCallback } from "react";
import { ShieldAlert, OctagonAlert, SlidersHorizontal, X } from "lucide-react";
import { getStoredTrades } from "@/lib/client-cache";

export function DailyLossAlertBanner({ userId }: { userId?: string }) {
  const [todayPnl, setTodayPnl] = useState<number>(0);
  const [dailyLimit, setDailyLimit] = useState<number>(5000);
  const [currency, setCurrency] = useState<"INR" | "USD">("INR");
  const [isEditingLimit, setIsEditingLimit] = useState(false);
  const [draftLimit, setDraftLimit] = useState("5000");
  const [dismissedDate, setDismissedDate] = useState<string | null>(null);

  const storageKey = userId ? `tradinglekha_daily_loss_limit_${userId}` : "tradinglekha_daily_loss_limit";

  const recompute = useCallback(() => {
    if (typeof window === "undefined") return;
    try {
      const savedLimit = localStorage.getItem(storageKey);
      if (savedLimit && !isNaN(Number(savedLimit)) && Number(savedLimit) > 0) {
        setDailyLimit(Number(savedLimit));
        setDraftLimit(savedLimit);
      }

      const activeCurr = (localStorage.getItem("tradinglekha_currency") || "INR").toUpperCase();
      setCurrency(activeCurr === "USD" ? "USD" : "INR");

      const trades = getStoredTrades(userId) || [];
      const todayStr = new Date().toISOString().slice(0, 10);

      let sum = 0;
      trades.forEach((t: any) => {
        const d = new Date(t.closedAt || t.openedAt || t.entryTime || t.createdAt || 0);
        if (!isNaN(d.getTime()) && d.toISOString().slice(0, 10) === todayStr) {
          sum += Number(t.realizedPnl ?? t.netPnl ?? t.pnl ?? 0);
        }
      });
      setTodayPnl(sum);
    } catch {}
  }, [storageKey, userId]);

  useEffect(() => {
    recompute();
    window.addEventListener("tradeSaved", recompute);
    window.addEventListener("tradesBatchLogged", recompute);
    window.addEventListener("tradeDeleted", recompute);
    window.addEventListener("tradesSynced", recompute);
    return () => {
      window.removeEventListener("tradeSaved", recompute);
      window.removeEventListener("tradesBatchLogged", recompute);
      window.removeEventListener("tradeDeleted", recompute);
      window.removeEventListener("tradesSynced", recompute);
    };
  }, [recompute]);

  const todayStr = new Date().toISOString().slice(0, 10);
  if (dismissedDate === todayStr) return null;

  const lossAbs = todayPnl < 0 ? Math.abs(todayPnl) : 0;
  const pctUsed = dailyLimit > 0 ? Math.min(100, Math.round((lossAbs / dailyLimit) * 100)) : 0;
  const isBreached = lossAbs >= dailyLimit;
  const isWarning = !isBreached && lossAbs >= dailyLimit * 0.8;

  if (!isBreached && !isWarning) return null;

  const sym = currency === "USD" ? "$" : "₹";

  const saveLimit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(draftLimit);
    if (!isNaN(val) && val > 0) {
      setDailyLimit(val);
      try {
        localStorage.setItem(storageKey, String(val));
      } catch {}
    }
    setIsEditingLimit(false);
  };

  return (
    <div
      className={`w-full border-b px-4 md:px-8 py-3 flex flex-wrap items-center justify-between gap-3 text-xs ${
        isBreached
          ? "bg-rose-500/12 border-rose-500/30 text-rose-600 dark:text-rose-300"
          : "bg-amber-500/12 border-amber-500/30 text-amber-700 dark:text-amber-300"
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        {isBreached ? (
          <OctagonAlert size={18} className="text-rose-500 shrink-0 animate-pulse" />
        ) : (
          <ShieldAlert size={18} className="text-amber-500 shrink-0" />
        )}
        <div className="space-y-0.5">
          <div className="font-bold">
            {isBreached
              ? `Daily Loss Limit Reached (-${sym}${lossAbs.toLocaleString("en-IN")} / -${sym}${dailyLimit.toLocaleString("en-IN")}) — Stop Trading for Today`
              : `Approaching Daily Loss Limit (${pctUsed}% used: -${sym}${lossAbs.toLocaleString("en-IN")} of -${sym}${dailyLimit.toLocaleString("en-IN")})`}
          </div>
          <div className="w-48 sm:w-64 h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
            <div
              className={`h-full rounded-full ${isBreached ? "bg-rose-500" : "bg-amber-500"}`}
              style={{ width: `${pctUsed}%` }}
            />
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {isEditingLimit ? (
          <form onSubmit={saveLimit} className="flex items-center gap-1.5">
            <input
              type="number"
              min={1}
              value={draftLimit}
              onChange={(e) => setDraftLimit(e.target.value)}
              className="w-24 h-7 px-2 rounded-lg border border-border bg-background text-foreground text-xs font-mono"
            />
            <button
              type="submit"
              className="px-2.5 py-1 rounded-lg bg-foreground text-background text-[11px] font-bold cursor-pointer"
            >
              Save
            </button>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setIsEditingLimit(true)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-background/70 border border-border text-foreground text-[11px] font-semibold hover:bg-background cursor-pointer"
          >
            <SlidersHorizontal size={12} />
            Set Limit
          </button>
        )}
        <button
          type="button"
          onClick={() => setDismissedDate(todayStr)}
          className="p-1 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
          aria-label="Dismiss alert"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}
