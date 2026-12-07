"use client";

import React, { memo } from "react";
import { getTradeFxRate, getLockedTradePnl } from "@/lib/exchange-rate";
import { getTradeScreenshots } from "@/lib/screenshots/trade-screenshots";
import { motion, AnimatePresence } from "framer-motion";
import {
  TrendingUp,
  TrendingDown,
  ChevronDown,
  Hash,
  Zap,
  AlertTriangle,
  Check,
  Shield,
  FileSpreadsheet,
  Image as ImageIcon,
  Edit,
  Trash2,
  Lock,
  PlayCircle,
} from "lucide-react";
import { Button } from "@/components/base/buttons/button";
import { getTradeAccountCategory, getAccountName } from "@/lib/trade-accounts";
import { ExpandedTradeDetails } from "./expanded-trade-details";
import { playSound } from "@/lib/sound";
import { formatSmartCompactPnl } from "@/lib/utils";
import { resolveTradeTimeframe } from "@/lib/timeframe";

export interface TradeCardItemProps {
  trade: any;
  isExpanded: boolean;
  onToggle: (id: string) => void;
  onEdit: (trade: any) => void;
  onDelete: (id: string) => void;
  onOpenScreenshot: (trade: any) => void;
  displayCurrency: "ORIGINAL" | "USD" | "INR";
  USD_TO_INR: number;
  mounted: boolean;
  isSelected?: boolean;
  onSelectToggle?: (id: string, e: React.MouseEvent) => void;
  isSelectionMode?: boolean;
  isTargeted?: boolean;
}

export const TradeCardItem = memo(function TradeCardItem({
  trade,
  isExpanded,
  onToggle,
  onEdit,
  onDelete,
  onOpenScreenshot,
  displayCurrency,
  USD_TO_INR,
  mounted,
  isSelected = false,
  onSelectToggle,
  isSelectionMode = false,
  isTargeted = false,
}: TradeCardItemProps) {
  const isINR =
    trade.currency === "INR" ||
    (trade.symbol &&
      (trade.symbol.endsWith(".NS") ||
        trade.symbol.endsWith(".BO") ||
        [
          "RELIANCE",
          "TCS",
          "INFY",
          "HDFCBANK",
          "ICICIBANK",
          "NIFTY",
          "BANKNIFTY",
          "TATAMOTORS",
          "SBIN",
        ].includes(String(trade.symbol).toUpperCase())));
  const origCurrency = isINR ? "INR" : "USD";
  const origSymbol = isINR ? "₹" : "$";

  const isBinaryTrade =
    trade.assetClass === "Binary Options" ||
    trade.assetClass === "Binary" ||
    trade.tradeMode === "BINARY" ||
    trade.tradeMetadata?.tradeMode === "BINARY" ||
    Boolean(trade.tradeMetadata?.payoutPercent) ||
    Boolean(trade.tradeMetadata?.binaryResult);

  const rawPnl = Number(
    trade.realizedPnl !== undefined && trade.realizedPnl !== null
      ? trade.realizedPnl
      : trade.pnl || 0
  );

  const lockedRate = getTradeFxRate(trade, USD_TO_INR);
  let activePnl = rawPnl;
  let activeSymbol = origSymbol;
  let isConverted = false;

  if (displayCurrency === "USD" && origCurrency === "INR") {
    activePnl = getLockedTradePnl(trade, "USD", lockedRate);
    activeSymbol = "$";
    isConverted = true;
  } else if (displayCurrency === "INR" && origCurrency === "USD") {
    activePnl = getLockedTradePnl(trade, "INR", lockedRate);
    activeSymbol = "₹";
    isConverted = true;
  }

  const isLoss = activePnl < 0;
  const activeLocale =
    activeSymbol === "₹" || displayCurrency === "INR" ? "en-IN" : "en-US";
  const activeCurrencyCode = activeSymbol === "₹" || displayCurrency === "INR" ? "INR" : "USD";
  const formattedAbs = Math.abs(activePnl).toLocaleString(activeLocale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const formattedPnlWithSign = `${isLoss ? "-" : "+"}${activeSymbol}${formattedAbs}`;
  const compactPnlFormatted = formatSmartCompactPnl(activePnl, activeCurrencyCode);

  const origLocale = isINR || origCurrency === "INR" ? "en-IN" : "en-US";
  const entryStr = trade.entryPrice
    ? `executed at ${origSymbol}${Number(trade.entryPrice).toLocaleString(origLocale, {
        minimumFractionDigits: Number(trade.entryPrice) % 1 === 0 ? 0 : 2,
        maximumFractionDigits: 4,
      })}`
    : "executed";
  const exitStr = trade.exitPrice
    ? `${origSymbol}${Number(trade.exitPrice).toLocaleString(origLocale, {
        minimumFractionDigits: Number(trade.exitPrice) % 1 === 0 ? 0 : 2,
        maximumFractionDigits: 4,
      })}`
    : "Open";

  const accCat = getTradeAccountCategory(trade);
  const meta =
    trade.tradeMetadata && typeof trade.tradeMetadata === "object"
      ? trade.tradeMetadata
      : {};
  const source = String(trade.source || "").toLowerCase();
  const brokerName = String(trade.brokerName || "").toLowerCase().trim();
  const isDirectBroker =
    Boolean(trade.brokerTradeId) ||
    Boolean((trade as any).syncedAt) ||
    source.startsWith("broker_") ||
    source.startsWith("webhook_") ||
    (Boolean(brokerName) &&
      brokerName !== "manual" &&
      brokerName !== "csv" &&
      brokerName !== "null");
  const isFlagged =
    meta.verificationStatus === "FLAGGED" ||
    meta.integrityCheck?.status === "FLAGGED";
  const isExplicitlyVerified =
    meta.verificationStatus === "VERIFIED" ||
    meta.integrityCheck?.status === "VERIFIED";

  const isCsv =
    trade.source === "csv_import" ||
    trade.source === "csv" ||
    Boolean(meta.csvFileName) ||
    Boolean(meta.csvRowNumber);

  return (
    <motion.div
      id={`trade-${trade.id}`}
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className={`group/card rounded-2xl border p-4 sm:p-5 scroll-mt-24 transition-[border-color,box-shadow,background-color] duration-200 shadow-xs sm:shadow-sm ${
        isTargeted
          ? "border-primary ring-2 ring-primary/80 bg-primary/[0.04] shadow-lg shadow-primary/10"
          : isSelected
          ? "border-primary/60 bg-primary/[0.03] ring-1 ring-primary/40 shadow-md"
          : isExpanded
          ? "border-border bg-card ring-1 ring-border shadow-md"
          : "border-border bg-card sm:hover:shadow-md sm:hover:border-border/80"
      }`}
    >
      {/* =========================================================================
          MOBILE VIEW (sm:hidden) - EXACT REPLICA OF REQUESTED MOCKUP DESIGN
          ========================================================================= */}
      <div
        className="sm:hidden flex flex-col gap-3 cursor-pointer touch-manipulation"
        onClick={() => {
          playSound("click");
          onToggle(trade.id);
        }}
      >
        {/* Top Row: [Icon] SYMBOL (Left)  &  +₹3,404.80 \n ∨ (Right) */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {/* Optional Selection Checkbox when batch mode active */}
            {(isSelectionMode || isSelected) && (
              <div
                className="shrink-0 flex items-center mr-0.5"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectToggle?.(trade.id, e);
                }}
              >
                <div
                  role="checkbox"
                  aria-checked={isSelected}
                  className={`w-5 h-5 rounded-md border flex items-center justify-center transition-all ${
                    isSelected
                      ? "bg-primary border-primary text-primary-foreground shadow-xs"
                      : "border-border bg-secondary/80"
                  }`}
                >
                  {isSelected && <Check size={12} className="stroke-[3]" />}
                </div>
              </div>
            )}

            {/* Trend Icon Box */}
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                !isLoss
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-500"
                  : "bg-rose-500/10 border-rose-500/30 text-rose-500"
              }`}
            >
              {!isLoss ? (
                <TrendingUp size={20} className="stroke-[2.5]" />
              ) : (
                <TrendingDown size={20} className="stroke-[2.5]" />
              )}
            </div>

            {/* Symbol */}
            <span className="text-base font-bold text-foreground tracking-tight truncate">
              {trade.symbol}
            </span>
          </div>

          {/* Right: Net P&L and Down Chevron */}
          <div className="flex flex-col items-end shrink-0">
            <span
              className={`text-base font-bold tabular-nums tracking-tight whitespace-nowrap ${
                !isLoss ? "text-emerald-500" : "text-rose-500"
              }`}
            >
              <span className="inline-block whitespace-nowrap">
                {Math.abs(activePnl) >= 100000 ? compactPnlFormatted : formattedPnlWithSign}
              </span>
            </span>
            <ChevronDown
              size={18}
              className={`text-muted-foreground mt-1 transition-transform duration-300 ease-out ${
                isExpanded ? "rotate-180 text-foreground" : "rotate-0"
              }`}
            />
          </div>
        </div>

        {/* Badges / Tags Section (Flex Wrap matching screenshot) */}
        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          {isTargeted && (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-primary text-primary-foreground shadow-xs shrink-0 animate-in fade-in duration-200">
              <Zap size={11} className="fill-current" />
              <span>Selected Trade</span>
            </span>
          )}
          {/* Side: Long / Short */}
          <span
            className={`text-sm font-semibold px-3 py-1 rounded-xl border ${
              trade.side === "LONG"
                ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30"
            }`}
          >
            {trade.side === "LONG" ? "Long" : "Short"}
          </span>

          {/* Currency */}
          <span className="text-sm font-semibold px-3 py-1 rounded-xl bg-secondary/80 text-muted-foreground border border-border/80">
            {origCurrency === "INR" ? "INR (₹)" : "USD ($)"}
          </span>

          {/* Binary Trade Tag if applicable */}
          {isBinaryTrade && (
            <span className="text-sm font-semibold px-3 py-1 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/30">
              Binary Trade
            </span>
          )}

          {/* Account Pill */}
          <span
            className={`text-sm font-semibold px-3 py-1 rounded-xl border ${
              accCat === "profile_2" || accCat === "secondary"
                ? "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30"
                : accCat === "profile_3" ||
                  accCat === "additional" ||
                  accCat === "other"
                ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30"
                : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
            }`}
          >
            {mounted ? getAccountName(accCat) : (trade.accountName || "Primary Account")}
          </span>

          {/* Screenshot Pill with Image icons on both sides */}
          {getTradeScreenshots(trade).length > 0 && (() => {
            const shotCount = getTradeScreenshots(trade).length;
            return (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                playSound("click");
                onOpenScreenshot(trade);
              }}
              className="inline-flex items-center gap-1.5 text-sm font-semibold px-3 py-1 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-500 border border-amber-500/30 transition-colors cursor-pointer"
              title="View trade terminal screenshot"
            >
              <ImageIcon size={14} className="shrink-0" />
              <span>{shotCount > 1 ? `${shotCount} Screenshots` : "Screenshot"}</span>
              <ImageIcon size={14} className="shrink-0" />
            </button>
            );
          })()}

          {/* Verification / Anomalies Pill */}
          {isFlagged ? (
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold px-3 py-1 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-500 border border-rose-500/30">
              <AlertTriangle size={14} className="stroke-[2.2] shrink-0" />
              <span>Found Anomalies</span>
            </span>
          ) : isDirectBroker ? (
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold px-3 py-1 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
              <Check size={14} className="stroke-[2.5] shrink-0" />
              <span>Verified</span>
            </span>
          ) : isExplicitlyVerified ? (
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold px-3 py-1 rounded-xl bg-zinc-500/10 text-zinc-500 dark:text-zinc-400 border border-zinc-500/30">
              <Shield size={14} className="shrink-0" />
              <span>Unverified</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold px-3 py-1 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-500 border border-rose-500/30">
              <AlertTriangle size={14} className="stroke-[2.2] shrink-0" />
              <span>Found Anomalies</span>
            </span>
          )}

          {/* CSV Import Pill if applicable */}
          {isCsv && (
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold px-3 py-1 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/30">
              <FileSpreadsheet size={13} className="shrink-0" />
              <span>CSV</span>
            </span>
          )}
        </div>

        {/* Bottom Text: Trade description */}
        <p className="text-[15px] text-muted-foreground leading-relaxed line-clamp-2 pt-0.5">
          {trade.aiAnalysis ||
            `Trade ${entryStr} and exited at ${exitStr}. Net PnL: ${formattedPnlWithSign}`}
        </p>
      </div>

      {/* =========================================================================
          DESKTOP VIEW (hidden sm:flex) - 100% UNTOUCHED ORIGINAL LAYOUT
          ========================================================================= */}
      <div
        className="hidden sm:flex items-center gap-2.5 sm:gap-4 cursor-pointer touch-manipulation"
        onClick={() => {
          playSound("click");
          onToggle(trade.id);
        }}
      >
        {/* Selection Checkbox */}
        <div
          className={`shrink-0 transition-opacity duration-150 self-center ${
            isSelectionMode || isSelected
              ? "opacity-100 flex items-center"
              : "opacity-0 group-hover/card:opacity-100 hidden sm:flex items-center"
          }`}
          onClick={(e) => {
            e.stopPropagation();
            onSelectToggle?.(trade.id, e);
          }}
        >
          <div
            role="checkbox"
            aria-checked={isSelected}
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === " " || e.key === "Enter") {
                e.preventDefault();
                e.stopPropagation();
                onSelectToggle?.(trade.id, e as any);
              }
            }}
            className={`w-5 h-5 rounded-md border flex items-center justify-center transition-all cursor-pointer ${
              isSelected
                ? "bg-primary border-primary text-primary-foreground shadow-xs"
                : "border-border bg-secondary/80 hover:border-primary/50 hover:bg-secondary"
            }`}
            title={isSelected ? "Deselect trade" : "Select trade for batch actions"}
          >
            {isSelected && <Check size={12} className="stroke-[3]" />}
          </div>
        </div>

        <div
          className={`w-11 h-11 sm:w-16 sm:h-16 rounded-xl flex items-center justify-center shrink-0 border ${
            !isLoss
              ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-500"
              : "bg-rose-500/10 border-rose-500/20 text-rose-500"
          }`}
        >
          {!isLoss ? <TrendingUp size={20} className="sm:w-6 sm:h-6" /> : <TrendingDown size={20} className="sm:w-6 sm:h-6" />}
        </div>

        <div className="flex-1 min-w-0 flex flex-col justify-center">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mb-1">
            <span className="text-base sm:text-lg font-bold text-foreground">{trade.symbol}</span>
            {isTargeted && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-primary text-primary-foreground shadow-xs shrink-0 animate-in fade-in duration-200">
                <Zap size={11} className="fill-current" />
                <span>Selected Trade</span>
              </span>
            )}
            <span
              className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                trade.side === "LONG"
                  ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                  : "bg-rose-500/10 text-rose-500 border-rose-500/20"
              }`}
            >
              {trade.side === "LONG" ? "Long" : "Short"}
            </span>
            {isBinaryTrade && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md border font-mono bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20">
                Binary Trade
              </span>
            )}
            <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-md bg-secondary text-muted-foreground border border-border/50">
              {origCurrency === "INR" ? "INR (₹)" : "USD ($)"}
            </span>

            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-md border font-mono ${
                accCat === "profile_2" || accCat === "secondary"
                  ? "bg-blue-500/10 text-blue-500 dark:text-blue-400 border-blue-500/20"
                  : accCat === "profile_3" ||
                    accCat === "additional" ||
                    accCat === "other"
                  ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
                  : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
              }`}
              suppressHydrationWarning
            >
              {mounted ? getAccountName(accCat) : (trade.accountName || "Primary Account")}
            </span>

            {/* Broker Trade ID Pill */}
            {Boolean(trade.brokerTradeId) && (
              <span
                className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold px-2 py-0.5 rounded-md bg-secondary text-foreground/80 border border-border/80 shrink-0"
                title={`Broker Trade ID: ${trade.brokerTradeId}`}
              >
                <Hash size={10} className="text-muted-foreground" />
                <span>
                  {trade.brokerTradeId.length > 14
                    ? `${trade.brokerTradeId.slice(0, 12)}…`
                    : trade.brokerTradeId}
                </span>
              </span>
            )}

            {/* Broker Platform Identification */}
            {Boolean(brokerName) &&
              brokerName !== "manual" &&
              brokerName !== "csv" &&
              brokerName !== "null" && (
                <span
                  className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 shrink-0 font-sans"
                  title={`Broker Platform: ${trade.brokerName}`}
                >
                  <Zap size={10} className="fill-indigo-500/30 text-indigo-500" />
                  <span>{trade.brokerName}</span>
                </span>
              )}

            {/* Verification Status Pill (3 Tiers: Green = Broker Verified, Gray = Anomaly Checked, Red = Unverified/Flagged) */}
            {isFlagged ? (
              <span
                className="inline-flex items-center gap-1 text-xs font-semibold text-rose-500 bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20"
                title={
                  meta.integrityCheck?.flaggedReasons?.join(", ") ||
                  "Anomaly detected in trade execution"
                }
              >
                <AlertTriangle size={13} className="stroke-[2.5]" />
                <span>Found Anomalies</span>
              </span>
            ) : isDirectBroker ? (
              <span 
                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-500 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20"
                title="Verified trade through connected broker sync"
              >
                <Check size={13} className="stroke-[2.5]" />
                <span>Verified</span>
              </span>
            ) : isExplicitlyVerified ? (
              <span 
                className="inline-flex items-center gap-1 text-xs font-medium text-zinc-400 dark:text-zinc-400 bg-zinc-500/10 px-2 py-0.5 rounded border border-zinc-500/20"
                title="Plausibility verified via Anomaly Checker (unverified by broker sync)"
              >
                <Shield size={12} className="text-zinc-400" />
                <span>Unverified</span>
              </span>
            ) : (
              <span 
                className="inline-flex items-center gap-1 text-xs font-semibold text-rose-500 dark:text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20"
                title="Unverified trade (not verified through broker or anomaly checker)"
              >
                <AlertTriangle size={12} className="stroke-[2]" />
                <span>Unverified</span>
              </span>
            )}

            {/* CSV Import Pill */}
            {isCsv && (
              <span
                className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20 shrink-0 font-sans"
                title={`Imported from CSV statement${meta.csvFileName ? `: ${meta.csvFileName}` : ""}`}
              >
                <FileSpreadsheet size={11} />
                <span>CSV</span>
              </span>
            )}

            {/* Real Timeframe Pill */}
            {(() => {
              const tf = resolveTradeTimeframe(trade);
              if (!tf) return null;
              return (
                <span
                  className="inline-flex items-center text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md bg-secondary/70 text-foreground border border-border/70 shrink-0"
                  title="Trade Timeframe"
                >
                  {tf}
                </span>
              );
            })()}

            {/* Trade Screenshot Indicator Pill */}
            {getTradeScreenshots(trade).length > 0 && (() => {
              const shotCount = getTradeScreenshots(trade).length;
              return (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenScreenshot(trade);
                }}
                className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-primary/10 hover:bg-primary/20 text-primary border border-primary/25 transition-all cursor-pointer group shrink-0"
                title="View trade terminal screenshot"
              >
                <ImageIcon size={11} className="group-hover:scale-110 transition-transform" />
                <span>{shotCount > 1 ? `${shotCount} Screenshots` : "Screenshot"}</span>
              </button>
              );
            })()}
          </div>
          <p
            className={`text-sm text-muted-foreground leading-relaxed ${
              isExpanded ? "" : "line-clamp-2"
            }`}
          >
            {trade.aiAnalysis ||
              `Trade ${entryStr} and exited at ${exitStr}. Net PnL: ${formattedPnlWithSign}`}
          </p>
        </div>

        <div className="flex flex-col items-end justify-center shrink-0">
          <span className={`text-base sm:text-lg font-bold tabular-nums whitespace-nowrap ${!isLoss ? "text-emerald-500" : "text-rose-500"}`}>
            <span className="inline-block whitespace-nowrap">{formattedPnlWithSign}</span>
          </span>
          {isConverted && (
            <span className="text-[10px] text-muted-foreground font-mono tabular-nums whitespace-nowrap">
              Orig: <span className="inline-block whitespace-nowrap">{rawPnl < 0 ? "-" : "+"}{origSymbol}{Math.abs(rawPnl).toLocaleString(origLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </span>
          )}
          <button
            type="button"
            aria-label="Toggle trade details"
            className="text-muted-foreground sm:hover:text-foreground pt-1 transition-colors"
          >
            <ChevronDown
              size={20}
              className={`transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                isExpanded ? "rotate-180 text-foreground" : "rotate-0"
              }`}
            />
          </button>
        </div>
      </div>

      {/* Desktop Inline Accordion (Untouched for desktop screens) */}
      <div className="hidden sm:block">
        <AnimatePresence initial={false}>
          {isExpanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{
                height: { duration: 0.32, ease: [0.22, 1, 0.36, 1] },
                opacity: { duration: 0.24, ease: "easeOut" },
              }}
              className="overflow-hidden"
            >
              <div className="mt-6 pt-6 border-t border-border space-y-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-sm font-bold text-foreground">Trade Details</h3>
                  <div className="flex gap-2 items-center flex-wrap justify-end">
                    {/* Locked Trade Replay Button with Warm Orange Tint & Coming Soon Tooltip */}
                    <div className="relative group/replay">
                      <button
                        type="button"
                        disabled
                        className="h-8 px-2.5 sm:px-3 text-xs font-semibold rounded-lg bg-orange-500/10 hover:bg-orange-500/15 text-orange-600 dark:text-orange-400 border border-orange-500/30 flex items-center gap-1.5 transition-all cursor-not-allowed opacity-90 hover:opacity-100 shadow-2xs"
                        title="Coming soon"
                      >
                        <PlayCircle size={13} className="text-orange-500 shrink-0" />
                        <span>Replay Trade</span>
                        <Lock size={11} className="text-orange-500/80 shrink-0" />
                        <span className="text-[9px] px-1 py-0.2 rounded bg-orange-500 text-white font-bold tracking-wider uppercase">
                          Soon
                        </span>
                      </button>

                      {/* Floating Tooltip */}
                      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 hidden group-hover/replay:flex items-center gap-1 px-2 py-1 bg-popover text-popover-foreground text-[11px] font-medium rounded-md shadow-md border border-border whitespace-nowrap z-30 pointer-events-none animate-in fade-in zoom-in-95 duration-150">
                        <Lock size={10} className="text-orange-500" />
                        <span>Coming soon</span>
                      </div>
                    </div>

                    <Button
                      color="secondary"
                      size="sm"
                      className="h-8 px-3 text-xs cursor-pointer"
                      iconLeading={<Edit size={14} />}
                      onClick={() => onEdit(trade)}
                    >
                      Edit Trade
                    </Button>
                    <Button
                      color="secondary-destructive"
                      size="sm"
                      className="h-8 px-3 text-xs sm:hover:bg-rose-500/10 sm:hover:text-rose-500 text-muted-foreground border border-transparent sm:hover:border-rose-500/20 cursor-pointer"
                      iconLeading={<Trash2 size={14} />}
                      onClick={() => onDelete(trade.id)}
                    >
                      Delete
                    </Button>
                  </div>
                </div>

                <ExpandedTradeDetails
                  trade={trade}
                  onOpenScreenshot={() => onOpenScreenshot(trade)}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
});
