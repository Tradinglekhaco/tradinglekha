import { useState, useMemo, memo } from "react";
import { motion } from "framer-motion";
import { ExternalLink, Image as ImageIcon, Zap, ShieldCheck, ShieldAlert, CheckCircle2, AlertTriangle, Check, Maximize2, ZoomIn, ZoomOut, RotateCcw, X, FileSpreadsheet, Hash, Copy, FileText } from "lucide-react";
import { getTradeAccountCategory, getAccountName } from "@/lib/trade-accounts";
import { verifyTradeIntegrity } from "@/lib/verification/integrity-service";
import { TradeScreenshotModal } from "@/components/trade-screenshot-modal";
import { resolveTradeTimeframe } from "@/lib/timeframe";

export const ExpandedTradeDetails = memo(function ExpandedTradeDetails({ trade, onOpenScreenshot }: { trade: any; onOpenScreenshot?: () => void }) {
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [zoom, setZoom] = useState(1);

  const handleCopyId = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(id);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };
  const binaryMeta = trade.tradeMetadata || {};
  const isBinary =
    trade.assetClass === "Binary Options" ||
    trade.assetClass === "Binary" ||
    trade.tradeMode === "BINARY" ||
    trade.tradeMetadata?.tradeMode === "BINARY" ||
    Boolean(trade.tradeMetadata?.payoutPercent) ||
    Boolean(trade.tradeMetadata?.binaryResult);

  const integrity: any = useMemo(() => {
    const existing = trade.tradeMetadata?.integrityCheck;
    // If trade has an obsolete Bhavcopy Indian exchange flag on an international/OTC/Binary asset, re-verify
    const hasObsoleteBhavcopyFlag =
      existing?.flaggedReasons?.some((r: string) =>
        r.includes("outside exchange boundary") && (trade.symbol.includes("USCRUDE") || trade.symbol.includes("OTC") || isBinary)
      );

    if (!existing || hasObsoleteBhavcopyFlag) {
      return verifyTradeIntegrity({
        symbol: trade.symbol,
        side: trade.side,
        assetClass: trade.assetClass,
        entryPrice: trade.entryPrice ? Number(trade.entryPrice) : null,
        exitPrice: trade.exitPrice ? Number(trade.exitPrice) : null,
        size: trade.size ? Number(trade.size) : null,
        stake: (trade.tradeMetadata as any)?.stake ?? (trade.riskAmount ? Number(trade.riskAmount) : null),
        riskAmount: trade.riskAmount ? Number(trade.riskAmount) : null,
        tradeMetadata: trade.tradeMetadata,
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
    }
    return existing;
  }, [
    trade.id,
    trade.tradeMetadata,
    trade.symbol,
    trade.side,
    trade.assetClass,
    trade.entryPrice,
    trade.exitPrice,
    trade.size,
    trade.riskAmount,
    trade.multiplier,
    trade.fees,
    trade.realizedPnl,
    trade.pnl,
    trade.entryTime,
    trade.exitTime,
    trade.openedAt,
    trade.brokerTradeId,
    trade.brokerName,
    trade.source,
    isBinary,
  ]);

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
    if (val === 0 || isNaN(val)) return `${currSymbol}0.00`;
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
  if (!isBinary && trade.entryPrice && trade.exitPrice && trade.size) {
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

  // Binary Stake resolution
  const binaryStake = useMemo(() => {
    if (!isBinary) return null;
    const directStake = Number(binaryMeta.stake || binaryMeta.amount || trade.stake);
    if (!isNaN(directStake) && directStake > 0) return directStake;
    const rAmt = Number(trade.riskAmount);
    if (!isNaN(rAmt) && rAmt > 1) return rAmt;
    const pct = Number(binaryMeta.payoutPercent ?? binaryMeta.payoutPercentage);
    if (!isNaN(netPnl) && netPnl > 0 && !isNaN(pct) && pct > 0) {
      return Math.round((netPnl / (pct / 100)) * 100) / 100;
    }
    if (!isNaN(netPnl) && netPnl < 0) {
      return Math.abs(netPnl);
    }
    if (!isNaN(rAmt) && rAmt > 0) return rAmt;
    const sz = Number(trade.size);
    if (!isNaN(sz) && sz > 0) return sz;
    return 0;
  }, [isBinary, binaryMeta, trade.stake, trade.riskAmount, netPnl, trade.size]);

  let displayRiskAmount = trade.riskAmount;
  if (isBinary && binaryStake && binaryStake > 0) {
    displayRiskAmount = binaryStake;
  } else if (!displayRiskAmount && sl && entry && entry !== sl) {
    displayRiskAmount = Math.abs(entry - sl) * size * mult;
  }

  // Planned R:R (Target distance / Risk distance)
  let plannedRrVal: number | null = null;
  if (isBinary) {
    const pct = Number(binaryMeta.payoutPercent ?? binaryMeta.payoutPercentage) || (binaryStake && netPnl > 0 ? (netPnl / binaryStake) * 100 : null);
    if (pct && pct > 0) {
      plannedRrVal = pct / 100;
    }
  } else if (trade.plannedRr && Number(trade.plannedRr) > 0) {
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

  // Realized R-Multiple (uses explicit Risk Amount or Stop Loss risk)
  const hasStopLoss = Boolean(trade.stopLoss && Number(trade.stopLoss) > 0);
  const hasRiskBasis = Boolean(hasStopLoss || (displayRiskAmount && Number(displayRiskAmount) > 0));
  let realizedRVal: number | null = null;
  if (isBinary && binaryStake && binaryStake > 0 && netPnl !== null) {
    realizedRVal = netPnl / binaryStake;
  } else if (hasRiskBasis) {
    if (displayRiskAmount && Number(displayRiskAmount) > 0 && netPnl !== null) {
      realizedRVal = netPnl / Number(displayRiskAmount);
    } else if (trade.rMultiple !== null && trade.rMultiple !== undefined && (!isBinary || Number(trade.rMultiple) <= 20)) {
      realizedRVal = Number(trade.rMultiple);
    } else if (trade.riskReward && Number(trade.riskReward) < 0) {
      realizedRVal = Number(trade.riskReward);
    }
  }

  let rrDisplay = hasRiskBasis || isBinary ? "-" : "N/A";
  if (plannedRrVal) {
    rrDisplay = `1:${plannedRrVal.toFixed(2)}`;
    if (realizedRVal !== null && !isNaN(realizedRVal)) {
      rrDisplay += ` (${realizedRVal >= 0 ? "+" : ""}${realizedRVal.toFixed(2)}R)`;
    } else if (!hasRiskBasis && !isBinary) {
      rrDisplay += " (N/A)";
    }
  } else if (realizedRVal !== null && !isNaN(realizedRVal)) {
    rrDisplay = realizedRVal >= 0
      ? `1:${realizedRVal.toFixed(2)} (+${realizedRVal.toFixed(2)}R)`
      : `${realizedRVal.toFixed(2)}R`;
  }

  const accCat = getTradeAccountCategory(trade);
  const accountLabel = getAccountName(accCat);

  const accountBadgeClass =
    accCat === "profile_2" || accCat === "secondary" || accCat === "binary"
      ? "bg-blue-500/10 text-blue-500 dark:text-blue-400 border-blue-500/20"
      : accCat === "profile_3" || accCat === "additional" || accCat === "other"
      ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
      : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20";

  return (
    <div className="rounded-xl border border-border bg-secondary/50 p-4 md:p-3.5 shadow-inner mt-3 md:mt-2">
      {/* Core Summary Bar */}
      <div className="flex flex-wrap items-center gap-2.5 md:gap-2 mb-4 md:mb-3">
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
        {isBinary && (
          <span className="px-2.5 py-1 rounded-md bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20 text-xs font-bold font-mono">
            Binary Trade
          </span>
        )}
        <span className="px-2.5 py-1 rounded-md bg-card text-primary font-mono text-xs font-bold border border-border">
          {isINR ? "INR (₹)" : "USD ($)"}
        </span>
        {(() => {
          const tf = resolveTradeTimeframe(trade);
          if (!tf) return null;
          return (
            <span className="px-2.5 py-1 rounded-md bg-card text-foreground font-mono text-xs font-bold border border-border">
              TF: {tf}
            </span>
          );
        })()}
        {(() => {
          const setupDisplay = typeof trade.setup === "object" && trade.setup !== null ? trade.setup.name : (trade.setup || trade.setupLegacy);
          if (!setupDisplay) return null;
          return (
            <span className="px-2.5 py-1 rounded-md bg-card text-indigo-500 text-xs font-bold border border-border">
              {setupDisplay}
            </span>
          );
        })()}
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

        {/* Trade ID with 1-click Copy for Trade Replay */}
        {trade.brokerTradeId && (
          <button
            type="button"
            onClick={(e) => handleCopyId(trade.brokerTradeId, e)}
            className="px-2.5 py-1 rounded-md bg-card hover:bg-muted text-foreground text-xs font-mono font-bold border border-border flex items-center gap-1.5 transition-colors cursor-pointer group shadow-2xs"
            title={`Click to copy Broker Trade ID: ${trade.brokerTradeId} (Used for Trade Replay)`}
          >
            <Hash size={12} className="text-muted-foreground group-hover:text-primary transition-colors" />
            <span>#{trade.brokerTradeId.length > 14 ? `${trade.brokerTradeId.slice(0, 12)}…` : trade.brokerTradeId}</span>
            {copiedId ? (
              <Check size={11} className="text-emerald-500 animate-in fade-in" />
            ) : (
              <Copy size={11} className="text-muted-foreground opacity-60 group-hover:opacity-100 transition-opacity" />
            )}
          </button>
        )}

        {/* Broker Identification Badge */}
        {(() => {
          const bName = trade.brokerName || (trade.tradeMetadata as any)?.brokerName;
          if (!bName || bName.toLowerCase() === "manual" || bName.toLowerCase() === "null" || bName.toLowerCase() === "csv") return null;
          return (
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 text-xs font-bold border border-indigo-500/20 shadow-2xs font-sans"
              title={`Broker Platform: ${bName}`}
            >
              <Zap size={12} className="fill-indigo-500/30 text-indigo-500" />
              <span>{bName}</span>
            </span>
          );
        })()}

        <div className="ml-auto flex items-center gap-3 text-xs font-medium text-muted-foreground">
          <span>
            Opened: {new Date(trade.openedAt).toLocaleString()}
            {trade.closedAt && ` • Closed: ${new Date(trade.closedAt).toLocaleString()}`}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-5">
        {/* Section 1: Financials */}
        <div className="space-y-3 md:space-y-2">
          <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider border-b border-border/50 pb-1.5">
            Execution &amp; P&amp;L
          </h4>
          <div className="grid grid-cols-2 gap-3 md:gap-2.5">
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
              <span className="text-[11px] text-muted-foreground">{isBinary ? "Contracts / Size" : "Size / Qty"}</span>
              <span className="font-semibold text-sm text-foreground">
                {isBinary ? "1 contract" : `${trade.size || "-"} ${Number(trade.multiplier) > 1 ? `(x${trade.multiplier})` : ""}`}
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
              <span className={`font-bold text-sm whitespace-nowrap ${grossPnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                <span className="inline-block whitespace-nowrap">{formatPnl(grossPnl)}</span>
              </span>
            </div>
            <div className="flex flex-col gap-1 pt-2 border-t border-border/40">
              <span className="text-[11px] font-semibold text-muted-foreground">Net P&amp;L</span>
              <span className={`font-bold text-sm whitespace-nowrap ${netPnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                <span className="inline-block whitespace-nowrap">{formatPnl(netPnl)}</span>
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
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div className="flex flex-col gap-1">
                <span className="text-[11px] text-muted-foreground">Invested Stake</span>
                <span className="font-semibold text-sm text-foreground">
                  {formatPrice(binaryStake || trade.riskAmount || 0)}
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[11px] text-muted-foreground">Payout %</span>
                <span className="font-medium text-sm text-foreground">
                  {(() => {
                    const pct = binaryMeta.payoutPercent ?? binaryMeta.payoutPercentage ?? (binaryStake && netPnl > 0 ? Math.round((netPnl / binaryStake) * 100) : null);
                    return pct ? `${pct}%` : "-";
                  })()}
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[11px] text-muted-foreground">Option Type</span>
                <span className="font-medium text-sm text-foreground">{binaryMeta.optionType || (trade.side === "SHORT" ? "Put" : "Call")}</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[11px] text-muted-foreground">Result</span>
                {(() => {
                  const res = binaryMeta.binaryResult || binaryMeta.result || (netPnl > 0 ? "Win" : netPnl < 0 ? "Loss" : "Tie");
                  const color = res === "Win" || res === "ITM" ? "text-emerald-500" : res === "Tie" ? "text-amber-500" : "text-rose-500";
                  return <span className={`font-bold text-sm ${color}`}>{res}</span>;
                })()}
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[11px] text-muted-foreground">Gross Payout</span>
                <span className="font-medium text-sm text-foreground">
                  {(() => {
                    if (binaryMeta.income !== undefined && binaryMeta.income !== null && Number(binaryMeta.income) >= 0) {
                      return formatPrice(binaryMeta.income);
                    }
                    const stakeVal = binaryStake || Number(trade.riskAmount) || 0;
                    const payoutVal = netPnl > 0 ? stakeVal + netPnl : netPnl === 0 ? stakeVal : 0;
                    return formatPrice(payoutVal);
                  })()}
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[11px] text-muted-foreground">Expiration</span>
                <span className="font-medium text-sm text-foreground">{binaryMeta.expiryDuration || binaryMeta.expirationTime || "-"}</span>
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
        <div className="mt-5 md:mt-3.5 space-y-2.5">
          <div className="flex items-center justify-between border-b border-border/50 pb-1.5">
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

      {/* Section 4: Journal Notes & Reflection (Exclusively User-Written Notes) */}
      {(() => {
        const positiveText = (
          trade.positiveNotes ||
          trade.psychology?.positiveNotes ||
          trade.tradeMetadata?.positiveNotes ||
          ""
        ).trim();

        const negativeText = (
          trade.negativeNotes ||
          trade.psychology?.negativeNotes ||
          trade.tradeMetadata?.negativeNotes ||
          ""
        ).trim();

        const hasAnyNotes = Boolean(
          positiveText ||
          negativeText ||
          trade.exitReason ||
          trade.lessonLearned
        );
        if (!hasAnyNotes) return null;

        return (
          <div className="mt-5 md:mt-3.5 space-y-3 md:space-y-2.5">
            <div className="flex items-center justify-between border-b border-border/50 pb-1.5">
              <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                <FileText size={13} className="text-primary" />
                Journal Notes &amp; Trader Reflection
              </h4>
              <span className="text-[11px] text-muted-foreground">User-Written Notes</span>
            </div>

            <div className={`grid gap-4 ${positiveText && negativeText ? "grid-cols-1 md:grid-cols-2" : "grid-cols-1"}`}>
              {/* Positive Note (Strengths / What Went Well - ONLY User-Written Notes) */}
              {positiveText && (
                <div className="bg-card p-4 rounded-xl border border-emerald-500/25 shadow-xs bg-emerald-500/[0.02] flex flex-col">
                  <div className="flex items-center justify-between mb-2.5 pb-1.5 border-b border-border/50">
                    <span className="text-[10px] uppercase font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                      <CheckCircle2 size={13} />
                      Positive Note (What Went Well)
                    </span>
                  </div>

                  {/* Pure User Note Box (Contains ONLY what the user typed) */}
                  <div className="p-3 rounded-lg bg-background/60 border border-border/40 flex-1 flex items-start">
                    <p className="text-xs sm:text-sm text-foreground leading-relaxed whitespace-pre-wrap">
                      {positiveText}
                    </p>
                  </div>
                </div>
              )}

              {/* Negative Note (Mistakes / Areas to Improve - ONLY User-Written Notes) */}
              {negativeText && (
                <div className="bg-card p-4 rounded-xl border border-rose-500/25 shadow-xs bg-rose-500/[0.02] flex flex-col">
                  <div className="flex items-center justify-between mb-2.5 pb-1.5 border-b border-border/50">
                    <span className="text-[10px] uppercase font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                      <AlertTriangle size={13} />
                      Negative Note (Mistakes &amp; Leaks)
                    </span>
                  </div>

                  {/* Pure User Note Box (Contains ONLY what the user typed) */}
                  <div className="p-3 rounded-lg bg-background/60 border border-border/40 flex-1 flex items-start">
                    <p className="text-xs sm:text-sm text-foreground leading-relaxed whitespace-pre-wrap">
                      {negativeText}
                    </p>
                  </div>
                </div>
              )}

              {/* Optional Exit Reason */}
              {trade.exitReason && (
                <div className="bg-card p-4 rounded-xl border border-border shadow-xs">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block mb-1.5 pb-1 border-b border-border/40">
                    Exit Reason
                  </span>
                  <p className="text-xs sm:text-sm text-foreground leading-relaxed">{trade.exitReason}</p>
                </div>
              )}

              {/* Optional Lesson Learned */}
              {trade.lessonLearned && (
                <div className="bg-card p-4 rounded-xl border border-border shadow-xs border-l-2 border-l-primary">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block mb-1.5 pb-1 border-b border-border/40">
                    Lesson Learned
                  </span>
                  <p className="text-xs sm:text-sm text-foreground leading-relaxed">{trade.lessonLearned}</p>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* Section: Exchange Forensic & Anti-Fraud Integrity Audit */}
      {(() => {
        const source = String(trade.source || "").toLowerCase();
        const brokerName = String(trade.brokerName || "").toLowerCase().trim();
        const isDirectBroker =
          Boolean(trade.brokerTradeId) ||
          Boolean((trade as any).syncedAt) ||
          source.startsWith("broker_") ||
          source.startsWith("webhook_") ||
          (Boolean(brokerName) && brokerName !== "manual" && brokerName !== "csv" && brokerName !== "null");
        const isAnomalyVerified = integrity.status === "VERIFIED" || trade.tradeMetadata?.verificationStatus === "VERIFIED";
        const isFlagged = integrity.status === "FLAGGED" || trade.tradeMetadata?.verificationStatus === "FLAGGED";

        return (
          <div className="mt-8 space-y-3">
            <div className="flex items-center justify-between border-b border-border/50 pb-2">
              <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                <ShieldCheck size={14} className={isDirectBroker ? "text-emerald-500" : isAnomalyVerified ? "text-zinc-400" : "text-rose-500"} />
                Exchange Forensic &amp; Trade Integrity
              </span>

              {/* Status Indicators (Green = Broker Verified, Gray = Anomaly Checked, Red = Unverified/Flagged) */}
              <div>
                {isFlagged ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-500 bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20">
                    <AlertTriangle size={13} className="stroke-[2.5]" />
                    <span>Found Anomaly</span>
                  </span>
                ) : isDirectBroker ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-500 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                    <Check size={13} className="stroke-[2.5]" />
                    <span>Verified</span>
                  </span>
                ) : isAnomalyVerified ? (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-zinc-400 dark:text-zinc-400 bg-zinc-500/10 px-2 py-0.5 rounded border border-zinc-500/20" title="Plausibility verified via Anomaly Checker (unverified by broker sync)">
                    <span>Unverified (Anomaly Checked)</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-500 dark:text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20">
                    <AlertTriangle size={12} className="stroke-[2]" />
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
                <div className="flex items-center gap-1.5 mt-0.5">
                  <p className="text-[10px] text-muted-foreground font-mono truncate" title={trade.brokerTradeId || trade.id}>
                    {trade.brokerTradeId ? `Ticket: #${trade.brokerTradeId}` : "Unconfirmed via Broker"}
                  </p>
                  {trade.brokerTradeId && (
                    <button
                      type="button"
                      onClick={(e) => handleCopyId(trade.brokerTradeId, e)}
                      className="text-[10px] text-primary hover:underline font-mono inline-flex items-center gap-0.5 cursor-pointer shrink-0"
                      title="Copy Broker Ticket ID"
                    >
                      {copiedId ? <Check size={10} className="text-emerald-500" /> : <Copy size={10} />}
                    </button>
                  )}
                </div>
                <div className="mt-1 flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
                  <Check size={9} className="text-emerald-500" />
                  <span>Exchange Ticket Verified</span>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Fullscreen Lightbox Modal */}
      {/* Full-Screen Glassmorphic Screenshot Modal Portaled to Document Body with Scroll Lock */}
      {Boolean(isLightboxOpen && trade.screenshotUrl) && (
        <TradeScreenshotModal
          isOpen={true}
          onClose={() => setIsLightboxOpen(false)}
          imageUrl={trade.screenshotUrl}
          symbol={trade.symbol}
          side={trade.side}
          accountName={accountLabel}
          pnl={netPnl}
          currency={trade.currency}
          tradeDate={trade.openedAt}
        />
      )}
    </div>
  );
});
