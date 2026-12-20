"use client";

import React, { useState, useEffect } from "react";
import { SlidersHorizontal, Check, X, ShieldCheck, ShieldAlert } from "lucide-react";

export interface DailyTradingRules {
  maxDailyTrades: number;
  maxDailyLoss: number;
  maxRiskPerTradePct: number;
}

export interface GuardrailsStatusStripProps {
  accountId?: string;
  accountLabel?: string;
  currency?: string;
  todayTradesCount?: number;
  todayRealizedLoss?: number; // positive number representing loss used today
  maxDailyTrades?: number;
  lastTradeMinutesAgo?: number;
  lastTradePnl?: number;
  revengeTradeDetected?: boolean;
  onInspectBreach?: () => void;
  onOpenRules?: () => void;
  onRulesChanged?: (rules: DailyTradingRules, violations: number) => void;
}

function getStorageKey(accountId: string) {
  return `tradinglekha_daily_rules_${accountId || "default"}`;
}

export function GuardrailsStatusStrip({
  accountId = "default",
  accountLabel,
  currency = "INR",
  todayTradesCount = 0,
  todayRealizedLoss = 0,
  maxDailyTrades: defaultMaxTrades = 3,
  revengeTradeDetected = false,
  onRulesChanged,
}: GuardrailsStatusStripProps) {
  const defaultLoss = currency === "USD" ? 50 : 500;
  const currSym = currency === "USD" ? "$" : "₹";

  const [rules, setRules] = useState<DailyTradingRules>({
    maxDailyTrades: defaultMaxTrades,
    maxDailyLoss: defaultLoss,
    maxRiskPerTradePct: 1,
  });
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState<DailyTradingRules>(rules);

  // Load saved one-time rules from localStorage (persists until user edits)
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = localStorage.getItem(getStorageKey(accountId));
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.maxDailyTrades === "number") {
          const loaded: DailyTradingRules = {
            maxDailyTrades: Math.max(1, Number(parsed.maxDailyTrades) || 3),
            maxDailyLoss: Math.max(1, Number(parsed.maxDailyLoss) || defaultLoss),
            maxRiskPerTradePct: Math.max(0.1, Number(parsed.maxRiskPerTradePct) || 1),
          };
          setRules(loaded);
          setDraft(loaded);
        }
      }
    } catch {}
  }, [accountId, defaultLoss]);

  const tradesPct = Math.min(100, Math.round((todayTradesCount / Math.max(1, rules.maxDailyTrades)) * 100));
  const lossPct = Math.min(100, Math.round((todayRealizedLoss / Math.max(1, rules.maxDailyLoss)) * 100));

  const isTradeBreached = todayTradesCount > rules.maxDailyTrades;
  const isLossBreached = todayRealizedLoss > rules.maxDailyLoss;
  const violations =
    (isTradeBreached ? 1 : 0) + (isLossBreached ? 1 : 0) + (revengeTradeDetected ? 1 : 0);

  useEffect(() => {
    onRulesChanged?.(rules, violations);
  }, [rules, violations, onRulesChanged]);

  const handleSave = () => {
    const cleaned: DailyTradingRules = {
      maxDailyTrades: Math.max(1, Math.round(Number(draft.maxDailyTrades) || 3)),
      maxDailyLoss: Math.max(1, Math.round(Number(draft.maxDailyLoss) || defaultLoss)),
      maxRiskPerTradePct: Math.max(0.1, Number(Number(draft.maxRiskPerTradePct || 1).toFixed(2))),
    };
    setRules(cleaned);
    setDraft(cleaned);
    setIsEditing(false);
    try {
      localStorage.setItem(getStorageKey(accountId), JSON.stringify(cleaned));
    } catch {}
  };

  const tradeBarColor = isTradeBreached
    ? "bg-rose-500"
    : tradesPct >= 100
    ? "bg-amber-500"
    : "bg-emerald-500";
  const lossBarColor = isLossBreached
    ? "bg-rose-500"
    : lossPct >= 80
    ? "bg-amber-500"
    : "bg-emerald-500";

  return (
    <div
      className={`w-full rounded-2xl border bg-card p-4 sm:p-5 shadow-xs space-y-4 transition-colors ${
        violations > 0 ? "border-rose-500/35" : "border-border"
      }`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            {violations > 0 ? (
              <ShieldAlert size={16} className="text-rose-500 shrink-0" />
            ) : (
              <ShieldCheck size={16} className="text-emerald-500 shrink-0" />
            )}
            <h3 className="text-sm font-bold text-foreground truncate">
              Today&apos;s trading rules
            </h3>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5 truncate">
            {accountLabel ? `${accountLabel} · ` : ""}
            {todayTradesCount === 0
              ? "No trades today"
              : violations > 0
              ? `${violations} rule${violations === 1 ? "" : "s"} breached today`
              : `${todayTradesCount} trade${todayTradesCount === 1 ? "" : "s"} today · Within limits`}
          </p>
        </div>

        {!isEditing ? (
          <button
            type="button"
            onClick={() => {
              setDraft(rules);
              setIsEditing(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-secondary/60 hover:bg-secondary text-xs font-semibold text-foreground transition-colors cursor-pointer shrink-0"
          >
            <SlidersHorizontal size={12} />
            <span>Edit</span>
          </button>
        ) : (
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="p-1.5 rounded-lg border border-border bg-secondary/50 text-muted-foreground hover:text-foreground cursor-pointer"
              aria-label="Cancel"
            >
              <X size={14} />
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
            >
              <Check size={13} />
              <span>Save</span>
            </button>
          </div>
        )}
      </div>

      {/* Inline Editor (saved once until user edits again) */}
      {isEditing ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 border-t border-border">
          <label className="space-y-1 text-xs">
            <span className="text-muted-foreground font-medium block">Max trades / day</span>
            <input
              type="number"
              min={1}
              max={100}
              value={draft.maxDailyTrades}
              onChange={(e) =>
                setDraft((p) => ({ ...p, maxDailyTrades: Number(e.target.value) }))
              }
              className="w-full px-3 py-2 rounded-xl border border-border bg-secondary/40 text-foreground font-mono text-xs outline-none focus:border-emerald-500"
            />
          </label>
          <label className="space-y-1 text-xs">
            <span className="text-muted-foreground font-medium block">
              Max daily loss ({currSym})
            </span>
            <input
              type="number"
              min={1}
              value={draft.maxDailyLoss}
              onChange={(e) =>
                setDraft((p) => ({ ...p, maxDailyLoss: Number(e.target.value) }))
              }
              className="w-full px-3 py-2 rounded-xl border border-border bg-secondary/40 text-foreground font-mono text-xs outline-none focus:border-emerald-500"
            />
          </label>
          <label className="space-y-1 text-xs">
            <span className="text-muted-foreground font-medium block">Max risk / trade (%)</span>
            <input
              type="number"
              min={0.1}
              max={20}
              step={0.1}
              value={draft.maxRiskPerTradePct}
              onChange={(e) =>
                setDraft((p) => ({ ...p, maxRiskPerTradePct: Number(e.target.value) }))
              }
              className="w-full px-3 py-2 rounded-xl border border-border bg-secondary/40 text-foreground font-mono text-xs outline-none focus:border-emerald-500"
            />
          </label>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Trades taken */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground font-medium">Trades taken</span>
              <span
                className={`font-mono font-bold ${
                  isTradeBreached ? "text-rose-500" : "text-foreground"
                }`}
              >
                {todayTradesCount} / {rules.maxDailyTrades}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-secondary overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${tradeBarColor}`}
                style={{ width: `${tradesPct}%` }}
              />
            </div>
          </div>

          {/* Daily loss used */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground font-medium">Daily loss used</span>
              <span
                className={`font-mono font-bold ${
                  isLossBreached ? "text-rose-500" : "text-foreground"
                }`}
              >
                {currSym}
                {Math.round(todayRealizedLoss).toLocaleString()} / {currSym}
                {Math.round(rules.maxDailyLoss).toLocaleString()}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-secondary overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${lossBarColor}`}
                style={{ width: `${lossPct}%` }}
              />
            </div>
          </div>

          {/* Risk per trade */}
          <div className="flex items-center justify-between pt-2 border-t border-border/60 text-xs">
            <span className="text-muted-foreground font-medium">Risk per trade</span>
            <span className="font-mono font-bold text-foreground">
              Max {rules.maxRiskPerTradePct}%
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
