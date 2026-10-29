import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ExternalLink, Image as ImageIcon, PlayCircle, Zap, ShieldCheck, ShieldAlert, CheckCircle2, AlertTriangle, Check, Maximize2, ZoomIn, ZoomOut, RotateCcw, X, FileSpreadsheet } from "lucide-react";
import { getTradeAccountCategory, getAccountName } from "@/lib/trade-accounts";
import { verifyTradeIntegrity } from "@/lib/verification/integrity-service";

export function ExpandedTradeDetails({ trade, onOpenScreenshot }: { trade: any; onOpenScreenshot?: () => void }) {
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const binaryMeta = trade.tradeMetadata || {};
  const isBinary = trade.assetClass === "Binary Options" || trade.assetClass === "Binary";

  // Currency & Formatter
  const isINR =
    trade.currency === "INR" ||
    (trade.symbol &&
      (trade.symbol.endsWith(".NS") ||
        trade.symbol.endsWith(".BO") ||
        ["RELIANCE", "TCS", "INFY", "HDFCBANK", "ICICIBANK", "NIFTY", "BANKNIFTY", "TATAMOTORS", "SBIN"].includes(
          String(trade.symbol).toUpperCase()
        )));
  const currSymbol = isINR ? "₹" : "$";
  const numLocale = isINR ? "en-IN" : "en-US";

  const formatPrice = (val: any) => {
    if (val === null || val === undefined || val === "") return "-";
    const num = Number(val);
    if (isNaN(num)) return String(val);
    const formatted = num.toLocaleString(numLocale, {
      minimumFractionDigits: num % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 4,
    });
    return `${currSymbol}${formatted}`;
  };

  const formatPnl = (val: number) => {
    const isNeg = val < 0;
    const absFormatted = Math.abs(val).toLocaleString(numLocale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return isNeg ? `-${currSymbol}${absFormatted}` : `+${currSymbol}${absFormatted}`;
  };

  const fees = Number(trade.fees) || 0;
  const netPnl = Number(trade.realizedPnl !== undefined && trade.realizedPnl !== null ? trade.realizedPnl : (trade.pnl || 0));
  let grossPnl = netPnl + fees;
  if (trade.entryPrice && trade.exitPrice && trade.size) {
    const diff =
      trade.side === "SHORT"
        ? Number(trade.entryPrice) - Number(trade.exitPrice)
        : Number(trade.exitPrice) - Number(trade.entryPrice);
    const calculatedGross = diff * Number(trade.size) * (Number(trade.multiplier) || 1);
    if (!isNaN(calculatedGross) && isFinite(calculatedGross)) {
      grossPnl = calculatedGross;
    }
  }

  // Risk Management Metrics
  const entry = Number(trade.entryPrice);
  const exit = Number(trade.exitPrice);
  const sl = Number(trade.stopLoss);
  const tp = Number(trade.target);
  const size = Number(trade.size) || 1;
  const mult = Number(trade.multiplier) || 1;

  let displayRiskAmount = trade.riskAmount;
  if (!displayRiskAmount && sl && entry && entry !== sl) {
    displayRiskAmount = Math.abs(entry - sl) * size * mult;
  }

  // Planned R:R (Target distance / Risk distance)
  let plannedRrVal: number | null = null;
  if (trade.plannedRr && Number(trade.plannedRr) > 0) {
    plannedRrVal = Number(trade.plannedRr);
  } else if (trade.riskReward && Number(trade.riskReward) > 0) {
    plannedRrVal = Number(trade.riskReward);
  } else if (tp && sl && entry && entry !== sl) {
    const riskDist = Math.abs(entry - sl);
    const rewardDist = Math.abs(tp - entry);
    if (riskDist > 0) {
      plannedRrVal = rewardDist / riskDist;
    }
  }

  // Realized R-Multiple
  let realizedRVal: number | null = null;
  if (trade.rMultiple !== null && trade.rMultiple !== undefined) {
    realizedRVal = Number(trade.rMultiple);
  } else if (trade.riskReward && Number(trade.riskReward) < 0) {
    realizedRVal = Number(trade.riskReward);
  } else if (displayRiskAmount && Number(displayRiskAmount) > 0 && netPnl !== null) {
    realizedRVal = netPnl / Number(displayRiskAmount);
  }

  let rrDisplay = "-";
  if (plannedRrVal) {
    rrDisplay = `1:${plannedRrVal.toFixed(2)}`;
    if (realizedRVal !== null && !isNaN(realizedRVal)) {
      rrDisplay += ` (${realizedRVal >= 0 ? "+" : ""}${realizedRVal.toFixed(2)}R)`;
    }
  } else if (realizedRVal !== null && !isNaN(realizedRVal)) {
    rrDisplay = `${realizedRVal >= 0 ? "+" : ""}${realizedRVal.toFixed(2)}R`;
  }

  const accCat = getTradeAccountCategory(trade);
  const accountLabel =
    trade.accountName ||
    (trade.tradeMetadata as any)?.accountName ||
    getAccountName(accCat);

  const accountBadgeClass =
    accCat === "profile_2" || accCat === "secondary" || accCat === "binary"
      ? "bg-blue-500/10 text-blue-500 dark:text-blue-400 border-blue-500/20"
      : accCat === "profile_3" || accCat === "additional" || accCat === "other"
      ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
      : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20";

  return (
    <div className="rounded-xl border border-border bg-secondary/50 p-5 shadow-inner mt-4">
      {/* Core Summary Bar */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <div className="px-3 h-8 rounded-lg bg-card border border-border flex items-center justify-center font-bold text-xs text-foreground shadow-sm">
          {trade.symbol}
        </div>
        <span
          className={`px-2.5 py-1 rounded-md text-xs font-bold border font-mono ${accountBadgeClass}`}
        >
          {accountLabel}
        </span>
        <span
          className={`px-2.5 py-1 rounded-md text-xs font-bold border ${
            trade.side === "LONG"
              ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
              : "bg-rose-500/10 text-rose-500 border-rose-500/20"
          }`}
        >
          {trade.side === "LONG" ? "Long" : "Short"}
        </span>
        <span className="px-2.5 py-1 rounded-md bg-card text-foreground text-xs font-bold border border-border">
          {trade.status || "CLOSED"}
        </span>
        <span className="px-2.5 py-1 rounded-md bg-card text-muted-foreground text-xs font-bold border border-border">
          {trade.assetClass || "Equity"}
        </span>
        <span className="px-2.5 py-1 rounded-md bg-card text-primary font-mono text-xs font-bold border border-border">
          {isINR ? "INR (₹)" : "USD ($)"}
        </span>
        {trade.setup && (
          <span className="px-2.5 py-1 rounded-md bg-card text-indigo-500 text-xs font-bold border border-border">
            {trade.setup}
          </span>
        )}
        {(() => {
          const meta = (trade.tradeMetadata && typeof trade.tradeMetadata === "object" ? trade.tradeMetadata : {}) as any;
          const isCsv =
            trade.source === "csv_import" ||
            trade.source === "csv" ||
            Boolean(meta.csvFileName) ||
            Boolean(meta.csvRowNumber);
          if (!isCsv) return null;
          return (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-sky-500/10 text-sky-600 dark:text-sky-400 text-xs font-bold border border-sky-500/20 shadow-2xs font-sans">
              <FileSpreadsheet size={13} />
              <span>Logged from CSV{meta.csvFileName ? ` (${meta.csvFileName})` : ""}</span>
            </span>
          );
        })()}
        <div className="ml-auto flex items-center gap-3 text-xs font-medium text-muted-foreground">
          <span>
            Opened: {new Date(trade.openedAt).toLocaleString()}
            {trade.closedAt && ` • Closed: ${new Date(trade.closedAt).toLocaleString()}`}
          </span>
          <Link
            href={`/dashboard/replay?tradeId=${trade.id}`}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-orange-600/10 hover:bg-orange-600/20 text-orange-600 dark:text-orange-400 border border-orange-500/30 text-xs font-semibold transition-all"
          >
            <PlayCircle size={14} />
            <span>Replay Trade</span>
            <span className="text-[9px] px-1 py-0.2 rounded bg-orange-500 text-white font-bold tracking-wider">
              SOON
            </span>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {/* Section 1: Financials */}
        <div className="space-y-4">
          <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider border-b border-border/50 pb-2">
            Execution &amp; P&amp;L
          </h4>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <span className="text-[11px] text-muted-foreground">Entry Price</span>
              <span className="font-semibold text-sm text-foreground">
                {trade.entryPrice ? formatPrice(trade.entryPrice) : "-"}
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[11px] text-muted-foreground">Exit Price</span>
              <span className="font-semibold text-sm text-foreground">
                {trade.exitPrice ? formatPrice(trade.exitPrice) : "Open"}
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[11px] text-muted-foreground">Size / Qty</span>
              <span className="font-semibold text-sm text-foreground">
                {trade.size || "-"} {trade.multiplier && trade.multiplier !== 1 ? `(x${trade.multiplier})` : ""}
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[11px] text-muted-foreground">Brokerage &amp; Fees</span>
              <span className="font-semibold text-sm text-foreground">
                {fees > 0 ? formatPrice(fees) : `${currSymbol}0.00`}
              </span>
            </div>
            <div className="flex flex-col gap-1 pt-2 border-t border-border/40">
              <span className="text-[11px] font-semibold text-muted-foreground">Gross P&amp;L</span>
              <span className={`font-bold text-sm ${grossPnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                {formatPnl(grossPnl)}
              </span>
            </div>
            <div className="flex flex-col gap-1 pt-2 border-t border-border/40">
              <span className="text-[11px] font-semibold text-muted-foreground">Net P&amp;L</span>
              <span className={`font-bold text-sm ${netPnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                {formatPnl(netPnl)}
              </span>
            </div>
          </div>
        </div>

        {/* Section 2: Risk & Limits */}
        <div className="space-y-4">
          <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider border-b border-border/50 pb-2">
            Risk Management
          </h4>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <span className="text-[11px] text-muted-foreground">Stop Loss</span>
              <span className="font-semibold text-sm text-foreground">
                {trade.stopLoss ? formatPrice(trade.stopLoss) : "-"}
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[11px] text-muted-foreground">Target</span>
              <span className="font-semibold text-sm text-foreground">
                {trade.target ? formatPrice(trade.target) : "-"}
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[11px] text-muted-foreground">Risk Amount</span>
              <span className="font-semibold text-sm text-foreground">
                {displayRiskAmount ? formatPrice(displayRiskAmount) : "-"}
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[11px] text-muted-foreground">R:R Ratio</span>
              <span className="font-semibold text-sm text-foreground">{rrDisplay}</span>
            </div>
          </div>
        </div>

        {/* Section 3: Binary specific or Mistake tags */}
        <div className="space-y-4">
          <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider border-b border-border/50 pb-2">
            {isBinary ? "Binary Options Data" : "Tags & Mistakes"}
          </h4>

          {isBinary ? (
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1">
                <span className="text-[11px] text-muted-foreground">Expiration</span>
                <span className="font-medium text-sm text-foreground">{binaryMeta.expiryDuration || binaryMeta.expirationTime || "-"}</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[11px] text-muted-foreground">Payout %</span>
                <span className="font-medium text-sm text-foreground">
                  {binaryMeta.payoutPercent ? `${binaryMeta.payoutPercent}%` : (binaryMeta.payoutPercentage ? `${binaryMeta.payoutPercentage}%` : "-")}
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[11px] text-muted-foreground">Option Type</span>
                <span className="font-medium text-sm text-foreground">{binaryMeta.optionType || trade.side}</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[11px] text-muted-foreground">Result</span>
                <span className={`font-bold text-sm ${binaryMeta.result === "Win" || binaryMeta.result === "ITM" ? "text-emerald-500" : "text-rose-500"}`}>
                  {binaryMeta.result || "-"}
                </span>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {trade.mistakes && trade.mistakes.length > 0 ? (
                trade.mistakes.map((m: string, i: number) => (
                  <span
                    key={i}
                    className="px-2 py-1 text-[10px] font-bold rounded-md bg-rose-500/10 text-rose-500 border border-rose-500/20"
                  >
                    {m}
                  </span>
                ))
              ) : (
                <span className="text-sm text-muted-foreground italic">No mistakes logged</span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Section X: Psychology & Screenshot */}
      {(trade.emotion || trade.followedPlan !== null || trade.screenshotUrl) && (
        <div className="mt-8 space-y-3">
          <div className="flex items-center justify-between border-b border-border/50 pb-2">
            <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              Psychology &amp; Plan
            </h4>
            {trade.screenshotUrl && (
              <span className="text-[10px] uppercase font-mono font-bold text-muted-foreground/80 flex items-center gap-1.5">
                <ImageIcon size={12} className="text-primary" /> Chart Screenshot Attached
              </span>
            )}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            {/* Left: Emotion & Followed Plan */}
            <div className="flex flex-wrap gap-8 items-center">
              {trade.emotion && (
                <div className="flex flex-col gap-1">
                  <span className="text-[11px] text-muted-foreground">Emotion</span>
                  <span className="font-semibold text-sm text-foreground">{trade.emotion}</span>
                </div>
              )}
              {trade.followedPlan !== null && trade.followedPlan !== undefined && (
                <div className="flex flex-col gap-1">
                  <span className="text-[11px] text-muted-foreground">Followed Plan?</span>
                  <span
                    className={`font-semibold text-sm ${
                      trade.followedPlan ? "text-emerald-500" : "text-rose-500"
                    }`}
                  >
                    {trade.followedPlan ? "Yes" : "No"}
                  </span>
                </div>
              )}
              {(() => {
                const meta = (trade.tradeMetadata && typeof trade.tradeMetadata === "object" ? trade.tradeMetadata : {}) as any;
                const isCsv =
                  trade.source === "csv_import" ||
                  trade.source === "csv" ||
                  Boolean(meta.csvFileName) ||
                  Boolean(meta.csvRowNumber);
                if (!isCsv) return null;
                return (
                  <div className="flex flex-col gap-1">
                    <span className="text-[11px] text-muted-foreground">Source</span>
                    <span className="font-semibold text-xs text-sky-500 dark:text-sky-400 flex items-center gap-1">
                      <FileSpreadsheet size={13} />
                      CSV Import{meta.csvFileName ? ` (${meta.csvFileName})` : ""}
                    </span>
                  </div>
                );
              })()}
            </div>

            {/* Right: Compact screenshot preview fitting directly into the empty space */}
            {trade.screenshotUrl && (
              <div className="flex items-center gap-3">
                <div
                  onClick={() => {
                    if (onOpenScreenshot) onOpenScreenshot();
                    else setIsLightboxOpen(true);
                  }}
                  className="group relative h-16 w-28 sm:w-32 rounded-xl overflow-hidden border border-border bg-muted/40 shadow-xs cursor-pointer hover:border-primary/60 hover:ring-2 hover:ring-primary/20 transition-all shrink-0"
                  title="Click to view full screenshot"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={trade.screenshotUrl}
                    alt="Trade Screenshot"
                    className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-[2px]">
                    <span className="flex items-center gap-1 text-[10px] font-bold text-white bg-black/60 px-2 py-0.5 rounded-full border border-white/20">
                      <Maximize2 size={10} /> View
                    </span>
                  </div>
                </div>

                <div className="hidden md:flex flex-col gap-0.5">
                  <span className="text-xs font-bold text-foreground">Chart Screenshot</span>
                  <button
                    type="button"
                    onClick={() => {
                      if (onOpenScreenshot) onOpenScreenshot();
                      else setIsLightboxOpen(true);
                    }}
                    className="text-[11px] text-primary hover:underline font-medium text-left flex items-center gap-1 cursor-pointer"
                  >
                    <span>Click to enlarge</span>
                    <Maximize2 size={10} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Section 4: Journaling text (Full width) */}
      {(trade.entryReason || trade.exitReason || trade.lessonLearned) && (
        <div className="mt-8 space-y-4">
          <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider border-b border-border/50 pb-2">
            Journal Notes
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {trade.entryReason && (
              <div className="bg-card p-3 rounded-lg border border-border shadow-sm">
                <span className="text-[10px] uppercase font-bold text-muted-foreground block mb-1">
                  Entry Reason
                </span>
                <p className="text-sm text-foreground leading-relaxed">{trade.entryReason}</p>
              </div>
            )}
            {trade.exitReason && (
              <div className="bg-card p-3 rounded-lg border border-border shadow-sm">
                <span className="text-[10px] uppercase font-bold text-muted-foreground block mb-1">
                  Exit Reason
                </span>
                <p className="text-sm text-foreground leading-relaxed">{trade.exitReason}</p>
              </div>
            )}
            {trade.lessonLearned && (
              <div className="bg-card p-3 rounded-lg border border-border shadow-sm border-l-2 border-l-emerald-500">
                <span className="text-[10px] uppercase font-bold text-muted-foreground block mb-1">
                  Lesson Learned
                </span>
                <p className="text-sm text-foreground leading-relaxed">{trade.lessonLearned}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Section: Exchange Forensic & Anti-Fraud Integrity Audit */}
      {(() => {
        const integrity: any = trade.tradeMetadata?.integrityCheck || verifyTradeIntegrity({
          symbol: trade.symbol,
          side: trade.side,
          assetClass: trade.assetClass,
          entryPrice: trade.entryPrice ? Number(trade.entryPrice) : null,
          exitPrice: trade.exitPrice ? Number(trade.exitPrice) : null,
          size: trade.size ? Number(trade.size) : null,
          multiplier: trade.multiplier ? Number(trade.multiplier) : 1,
          fees: trade.fees ? Number(trade.fees) : 0,
          realizedPnl: trade.realizedPnl !== undefined && trade.realizedPnl !== null ? Number(trade.realizedPnl) : (trade.pnl !== undefined ? Number(trade.pnl) : null),
          entryTime: trade.entryTime || trade.openedAt,
          exitTime: trade.exitTime || trade.closedAt,
          openedAt: trade.openedAt,
          brokerTradeId: trade.brokerTradeId,
          brokerName: trade.brokerName,
          source: trade.source,
        });

        const isVerified = integrity.status === "VERIFIED";
        const isFlagged = integrity.status === "FLAGGED";

        return (
          <div className="mt-8 space-y-3">
            <div className="flex items-center justify-between border-b border-border/50 pb-2">
              <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                <ShieldCheck size={14} className={isVerified ? "text-emerald-500" : isFlagged ? "text-destructive" : "text-muted-foreground"} />
                Exchange Forensic &amp; Trade Integrity
              </span>

              {/* Plain Typography Status Indicators (No Pills) */}
              <div>
                {isFlagged ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-500">
                    <AlertTriangle size={14} className="stroke-[2.5]" />
                    <span>Found Anomaly</span>
                  </span>
                ) : isVerified ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-500 dark:text-emerald-400">
                    <span>Verified</span>
                    <Check size={14} className="stroke-[2.5]" />
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground/75">
                    <span>Unverified</span>
                  </span>
                )}
              </div>
            </div>

            {/* Flagged Red Warning Banner if any anomaly detected */}
            {integrity.flaggedReasons && integrity.flaggedReasons.length > 0 && (
              <div className="p-3.5 rounded-xl bg-destructive/10 border border-destructive/25 text-xs text-destructive space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <AlertTriangle size={14} />
                  <span>Market Anomaly Detected:</span>
                </div>
                <ul className="list-disc list-inside space-y-0.5 text-[11px] opacity-90 pl-1 font-mono">
                  {integrity.flaggedReasons.map((reason: string, i: number) => (
                    <li key={i}>{reason}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* 4-Layer Real Forensic Inspection Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 p-4 rounded-xl bg-secondary/35 border border-border">
              <div>
                <span className="text-[10px] text-muted-foreground uppercase font-semibold block mb-0.5">
                  1. Official Exchange Session
                </span>
                <span className={`text-xs font-semibold flex items-center gap-1 ${integrity.details?.marketHours?.passed !== false ? "text-emerald-600 dark:text-emerald-400" : "text-destructive"}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${integrity.details?.marketHours?.passed !== false ? "bg-emerald-500" : "bg-destructive"}`} />
                  {integrity.details?.marketHours?.passed !== false ? "Official Market Window" : "Out of Session"}
                </span>
                <p className="text-[10px] text-muted-foreground mt-0.5 truncate" title={integrity.details?.marketHours?.message}>
                  {integrity.details?.marketHours?.message || "Market timing verified"}
                </p>
              </div>

              <div>
                <span className="text-[10px] text-muted-foreground uppercase font-semibold block mb-0.5">
                  2. Historical Market Range
                </span>
                <span className={`text-xs font-semibold flex items-center gap-1 ${integrity.details?.bhavcopyRange?.passed !== false ? "text-emerald-600 dark:text-emerald-400" : "text-destructive"}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${integrity.details?.bhavcopyRange?.passed !== false ? "bg-emerald-500" : "bg-destructive"}`} />
                  {integrity.details?.bhavcopyRange?.passed !== false ? "Within Day High/Low" : "Price Out of Range"}
                </span>
                <p className="text-[10px] text-muted-foreground mt-0.5 truncate" title={integrity.details?.bhavcopyRange?.message}>
                  {integrity.details?.bhavcopyRange?.low && integrity.details?.bhavcopyRange?.high
                    ? `Day Range: ${formatPrice(integrity.details.bhavcopyRange.low)} - ${formatPrice(integrity.details.bhavcopyRange.high)}`
                    : (integrity.details?.bhavcopyRange?.message || "Price boundary verified")}
                </p>
              </div>

              <div>
                <span className="text-[10px] text-muted-foreground uppercase font-semibold block mb-0.5">
                  3. Math &amp; Fee Delta
                </span>
                <span className={`text-xs font-semibold flex items-center gap-1 ${integrity.details?.mathConsistency?.passed !== false ? "text-emerald-600 dark:text-emerald-400" : "text-destructive"}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${integrity.details?.mathConsistency?.passed !== false ? "bg-emerald-500" : "bg-destructive"}`} />
                  {integrity.details?.mathConsistency?.passed !== false ? "100% Math Match" : "Delta Mismatch"}
                </span>
                <p className="text-[10px] text-muted-foreground mt-0.5 truncate" title={integrity.details?.mathConsistency?.message}>
                  {integrity.details?.mathConsistency?.message || "Delta consistent"}
                </p>
              </div>

              <div>
                <span className="text-[10px] text-muted-foreground uppercase font-semibold block mb-0.5">
                  4. Broker Execution Ticket
                </span>
                <span className="text-xs font-semibold text-foreground flex items-center gap-1 font-mono">
                  {trade.brokerName || trade.brokerTradeId ? (
                    <>
                      <Zap size={11} className="text-primary fill-primary" />
                      <span>{trade.brokerName || "Connected Broker"} Fill</span>
                    </>
                  ) : (
                    <span className="text-muted-foreground font-normal">Manual / No Broker</span>
                  )}
                </span>
                <p className="text-[10px] text-muted-foreground mt-0.5 font-mono truncate" title={trade.brokerTradeId || trade.id}>
                  {trade.brokerTradeId ? `Ticket: ${trade.brokerTradeId}` : "Unconfirmed via Broker"}
                </p>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Fullscreen Lightbox Modal */}
      {isLightboxOpen && trade.screenshotUrl && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-3xl animate-in fade-in duration-200"
          onClick={() => {
            setIsLightboxOpen(false);
            setZoom(1);
          }}
          data-lenis-prevent="true"
        >
          <div
            className="relative max-w-5xl max-h-[92vh] w-full bg-card border border-border/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between px-5 py-3.5 border-b border-border bg-card/95 backdrop-blur-md gap-3">
              <div className="flex items-center gap-2.5">
                <span className="text-base font-bold text-foreground font-mono">
                  {trade.symbol}
                </span>
                <span className="text-xs text-muted-foreground">
                  Trade Terminal Screenshot
                </span>
              </div>
              <div className="flex items-center gap-2">
                {/* Zoom Controls */}
                <div className="flex items-center gap-1 bg-secondary/80 rounded-xl p-1 border border-border/50">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
                    className="p-1 hover:bg-card rounded-lg text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                    title="Zoom Out"
                  >
                    <ZoomOut size={15} />
                  </button>
                  <span className="text-[11px] font-mono px-1.5 font-bold text-foreground min-w-[42px] text-center">
                    {Math.round(zoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))))}
                    className="p-1 hover:bg-card rounded-lg text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                    title="Zoom In"
                  >
                    <ZoomIn size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoom(1)}
                    className="p-1 hover:bg-card rounded-lg text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                    title="Reset Zoom"
                  >
                    <RotateCcw size={14} />
                  </button>
                </div>

                {trade.screenshotUrl.startsWith("http") && (
                  <a
                    href={trade.screenshotUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-primary text-primary-foreground font-bold text-xs hover:bg-primary/90 transition-all shadow-sm cursor-pointer shrink-0"
                    title="Open original screenshot in full resolution"
                  >
                    <span>Open Original</span>
                    <ExternalLink size={13} />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setIsLightboxOpen(false);
                    setZoom(1);
                  }}
                  className="p-1.5 rounded-xl hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                  title="Close viewer"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Image Viewport */}
            <div className="flex-1 bg-zinc-950 p-4 flex items-center justify-center overflow-auto max-h-[80vh]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={trade.screenshotUrl}
                alt={trade.symbol}
                style={{ transform: `scale(${zoom})`, transformOrigin: "center" }}
                className="max-w-full max-h-[76vh] object-contain select-none rounded-lg transition-transform duration-200"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
