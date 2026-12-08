"use client";

import React, { useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  ExternalLink,
  TrendingUp,
  TrendingDown,
  Clock,
  ShieldCheck,
  ShieldAlert,
  Brain,
  Calendar,
  Layers,
  Target,
  ArrowRight,
  Copy,
  Check,
} from "lucide-react";
import Link from "next/link";
import { formatNumberSystem, formatCompactNumber } from "@/lib/utils";
import { getTradeAccountCategory, getAccountName } from "@/lib/trade-accounts";

export interface TradeDetailModalProps {
  trade: any | null;
  onClose: () => void;
  currencySymbol?: string;
}

export function TradeDetailModal({
  trade,
  onClose,
  currencySymbol = "₹",
}: TradeDetailModalProps) {
  const [copiedId, setCopiedId] = useState(false);

  if (!trade || typeof document === "undefined") return null;

  const rawPnl = Number(trade.netPnl ?? trade.realizedPnl ?? trade.pnl ?? 0);
  const totalFees = Math.max(0, Number(trade.fees ?? trade.brokerage ?? 0));
  const otherCharges = Math.max(
    0,
    Number(
      trade.otherCharges ??
        trade.tradeMetadata?.otherCharges ??
        trade.tradeMetadata?.charges ??
        trade.tradeMetadata?.taxes ??
        0
    )
  );
  const brokerageFee =
    trade.brokerage !== undefined && trade.brokerage !== null
      ? Math.max(0, Number(trade.brokerage))
      : Math.max(0, totalFees - otherCharges);
  const explicitGross = trade.tradeMetadata?.grossPnl ?? trade.grossPnl;
  const grossPnl =
    explicitGross !== undefined &&
    explicitGross !== null &&
    Number.isFinite(Number(explicitGross))
      ? Number(explicitGross)
      : Number((rawPnl + totalFees).toFixed(2));
  const amountLocale = currencySymbol === "$" ? "en-US" : "en-IN";
  const formatSignedMoney = (val: number) =>
    `${val >= 0 ? "+" : "-"}${currencySymbol}${Math.abs(val).toLocaleString(amountLocale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  const formatPlainMoney = (val: number) =>
    `${currencySymbol}${Math.abs(val).toLocaleString(amountLocale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  const isWin = rawPnl > 0;
  const isLoss = rawPnl < 0;
  const side = String(trade.side || "BUY").toUpperCase();
  const isLong = side === "BUY" || side === "LONG";

  const openedDate = trade.openedAt || trade.entryTime || trade.createdAt;
  const closedDate = trade.closedAt || trade.exitTime;
  const formattedDate = openedDate
    ? new Date(openedDate).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "—";
  const formattedTime = openedDate
    ? new Date(openedDate).toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      })
    : "";

  let holdMinutes = Number(trade.holdMinutes ?? 0);
  if (!holdMinutes && openedDate && closedDate) {
    const diff = new Date(closedDate).getTime() - new Date(openedDate).getTime();
    if (diff > 0) holdMinutes = Math.round(diff / 60000);
  }

  const formatHoldDuration = (mins: number) => {
    if (!mins || mins <= 0) return "—";
    if (mins < 60) return `${mins}m`;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  };

  const accountCat = trade.accountCategory || getTradeAccountCategory(trade);
  const accountName = trade.accountName || trade.account?.name || getAccountName(accountCat);

  const followedPlan = trade.followedPlan !== false;
  const setupName =
    trade.setup?.name ||
    trade.setupLegacy ||
    trade.strategy?.name ||
    trade.strategyId ||
    trade.playbook?.name ||
    "—";

  const noteText =
    trade.note ||
    trade.entryReason ||
    trade.lessonLearned ||
    trade.exitReason ||
    "No execution notes recorded for this trade.";

  const handleCopyId = () => {
    if (!trade.id) return;
    navigator.clipboard.writeText(trade.id);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  return createPortal(
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-5 overflow-y-auto animate-in fade-in duration-150"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 40, scale: 0.98 }}
          transition={{ duration: 0.22, ease: "easeOut" }}
          className="bg-card border border-border rounded-t-3xl rounded-b-none sm:rounded-3xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl flex flex-col sm:my-auto"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Mobile Bottom-Sheet Drag Handle */}
          <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
            <div className="w-10 h-1 rounded-full bg-border" />
          </div>
          {/* Header */}
          <div className="p-5 sm:p-6 border-b border-border/70 flex items-start justify-between gap-4 bg-secondary/20">
            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xl sm:text-2xl font-black tracking-tight text-foreground">
                  {trade.symbol || "TRADE"}
                </span>
                <span
                  className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border ${
                    isLong
                      ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                      : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30"
                  }`}
                >
                  {isLong ? "LONG / BUY" : "SHORT / SELL"}
                </span>
                <span className="text-[10px] font-mono text-muted-foreground px-2 py-0.5 rounded-md bg-secondary border border-border">
                  {accountName}
                </span>
              </div>

              <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono">
                <span>{formattedDate}</span>
                {formattedTime && <span>• {formattedTime}</span>}
                {trade.id && (
                  <button
                    onClick={handleCopyId}
                    className="inline-flex items-center gap-1 hover:text-foreground transition-colors ml-1 cursor-pointer"
                    title="Copy trade ID"
                  >
                    <span>#{String(trade.id).slice(0, 8)}</span>
                    {copiedId ? <Check size={11} className="text-emerald-500" /> : <Copy size={11} />}
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div className="text-right">
                <span className="text-[10px] uppercase font-mono text-muted-foreground block">
                  Net Realized P&L
                </span>
                <span
                  className={`text-lg sm:text-xl font-black font-mono tracking-tight ${
                    isWin ? "text-emerald-500" : isLoss ? "text-rose-500" : "text-muted-foreground"
                  }`}
                >
                  {rawPnl >= 0 ? "+" : "-"}
                  {currencySymbol}
                  {formatNumberSystem(Math.abs(rawPnl), currencySymbol === "$" ? "USD" : "INR")}
                </span>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 rounded-xl hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="p-5 sm:p-6 space-y-4 max-h-[75vh] overflow-y-auto no-scrollbar">
            {/* Quick Metrics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="p-3 rounded-2xl bg-secondary/40 border border-border/60">
                <span className="text-[10px] uppercase font-mono text-muted-foreground block">Entry Price</span>
                <span className="text-xs sm:text-sm font-bold font-mono text-foreground truncate block">
                  {trade.entryPrice ? `${currencySymbol}${trade.entryPrice}` : "—"}
                </span>
              </div>
              <div className="p-3 rounded-2xl bg-secondary/40 border border-border/60">
                <span className="text-[10px] uppercase font-mono text-muted-foreground block">Exit Price</span>
                <span className="text-xs sm:text-sm font-bold font-mono text-foreground truncate block">
                  {trade.exitPrice ? `${currencySymbol}${trade.exitPrice}` : "—"}
                </span>
              </div>
              <div className="p-3 rounded-2xl bg-secondary/40 border border-border/60">
                <span className="text-[10px] uppercase font-mono text-muted-foreground block">Size / Qty</span>
                <span className="text-xs sm:text-sm font-bold font-mono text-foreground truncate block">
                  {trade.size || trade.quantity || 1}
                </span>
              </div>
              <div className="p-3 rounded-2xl bg-secondary/40 border border-border/60">
                <span className="text-[10px] uppercase font-mono text-muted-foreground block">Hold Time</span>
                <span className="text-xs sm:text-sm font-bold font-mono text-foreground truncate block">
                  {formatHoldDuration(holdMinutes)}
                </span>
              </div>
            </div>

            {/* P&L Breakdown */}
            <div className="p-4 rounded-2xl bg-secondary/20 border border-border/70 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Gross P&amp;L</span>
                <span
                  className={`font-mono font-semibold ${
                    grossPnl > 0
                      ? "text-emerald-500"
                      : grossPnl < 0
                      ? "text-rose-500"
                      : "text-foreground"
                  }`}
                >
                  {formatSignedMoney(grossPnl)}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Brokerage / Commission</span>
                <span className="font-mono font-medium text-foreground">
                  {formatPlainMoney(brokerageFee)}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs pb-2.5 border-b border-border/60">
                <span className="text-muted-foreground">Other Charges</span>
                <span className="font-mono font-medium text-foreground">
                  {formatPlainMoney(otherCharges)}
                </span>
              </div>

              <div className="flex items-center justify-between pt-0.5">
                <span className="text-sm font-bold text-foreground">Net P&amp;L</span>
                <span
                  className={`text-base font-black font-mono tracking-tight ${
                    isWin ? "text-emerald-500" : isLoss ? "text-rose-500" : "text-foreground"
                  }`}
                >
                  {formatSignedMoney(rawPnl)}
                </span>
              </div>
            </div>

            {/* Risk & Setup Details */}
            <div className="p-4 rounded-2xl bg-secondary/20 border border-border/70 space-y-2.5">
              <div className="flex items-center justify-between text-xs pb-2 border-b border-border/50">
                <span className="text-muted-foreground">Setup / Strategy</span>
                <span className="font-semibold text-foreground">{setupName}</span>
              </div>

              <div className="flex items-center justify-between text-xs pb-2 border-b border-border/50">
                <span className="text-muted-foreground">Stop Loss &amp; Risk</span>
                <span className="font-mono font-medium text-foreground">
                  {trade.stopLoss ? `${currencySymbol}${trade.stopLoss}` : "No Stop Defined"}
                  {trade.riskAmount ? ` (Risk: ${currencySymbol}${trade.riskAmount})` : ""}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs pb-2 border-b border-border/50">
                <span className="text-muted-foreground">Discipline Verdict</span>
                <span
                  className={`inline-flex items-center gap-1 font-semibold ${
                    followedPlan ? "text-emerald-500" : "text-rose-500"
                  }`}
                >
                  {followedPlan ? (
                    <>
                      <ShieldCheck size={13} /> Plan Followed
                    </>
                  ) : (
                    <>
                      <ShieldAlert size={13} /> Rule Breach
                    </>
                  )}
                </span>
              </div>

              {trade.emotion && (
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Recorded Emotion</span>
                  <span className="px-2 py-0.5 rounded-md bg-secondary border border-border font-medium text-foreground">
                    {trade.emotion}
                  </span>
                </div>
              )}
            </div>

            {/* Trade Note / Commentary */}
            <div className="p-4 rounded-2xl border border-border/70 bg-card space-y-1.5">
              <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground block">
                Trade Thesis &amp; Notes
              </span>
              <p className="text-xs text-foreground/90 leading-relaxed italic">
                &ldquo;{noteText}&rdquo;
              </p>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="p-4 sm:p-5 border-t border-border/70 bg-secondary/10 flex items-center justify-between gap-3">
            <span className="text-[11px] text-muted-foreground">
              Asset: {trade.assetClass || "Equity"}
            </span>

            <div className="flex items-center gap-2">
              <button
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-secondary hover:bg-secondary/80 text-foreground transition-colors cursor-pointer"
              >
                Close
              </button>
              {trade.id && (
                <Link
                  href={`/dashboard/journal?trade=${trade.id}&tradeId=${trade.id}&account=${accountCat || "profile_1"}&search=${trade.symbol || ""}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-foreground text-background hover:opacity-90 transition-all cursor-pointer shadow-xs"
                >
                  <span>Open in Journal</span>
                  <ExternalLink size={12} />
                </Link>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>,
    document.body
  );
}
