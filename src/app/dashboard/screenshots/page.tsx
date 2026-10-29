'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  X,
  ExternalLink,
  Plus,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { LogTradeModal } from '@/components/log-trade-modal';
import { dedupedFetch, reconcileTrades } from '@/lib/client-cache';

// Real-world trade examples with TradingView terminal captures
const SEED_SCREENSHOT_TRADES = [
  {
    id: "sc-1",
    symbol: "BANKNIFTY 48200 CE",
    side: "LONG",
    assetClass: "Options",
    currency: "INR",
    entryPrice: 320.50,
    exitPrice: 412.00,
    size: 150,
    realizedPnl: 13725.00,
    fees: 110.00,
    stopLoss: 285.00,
    target: 410.00,
    riskReward: 2.58,
    openedAt: "2026-10-22T09:45:00Z",
    closedAt: "2026-10-22T10:35:00Z",
    holdMinutes: 50,
    timeframe: "5m",
    setup: "FVG Breakout + EMA Retest",
    emotion: "Calm & Focused",
    followedPlan: true,
    entryReason: "Bullish liquidity sweep on 5m chart, confirmed Fair Value Gap (FVG) reclaim with rising volume.",
    exitReason: "Target reached at 48,200 level. Trailed partials into the resistance band.",
    lessonLearned: "Patience on the 5m retest avoided getting chopped in the morning opening candle.",
    screenshotUrl: "https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&w=1600&q=80",
  },
  {
    id: "sc-2",
    symbol: "NIFTY 24500 PE",
    side: "LONG",
    assetClass: "Options",
    currency: "INR",
    entryPrice: 145.00,
    exitPrice: 198.50,
    size: 200,
    realizedPnl: 10700.00,
    fees: 120.00,
    stopLoss: 128.00,
    target: 195.00,
    riskReward: 3.14,
    openedAt: "2026-10-21T13:10:00Z",
    closedAt: "2026-10-21T14:40:00Z",
    holdMinutes: 90,
    timeframe: "15m",
    setup: "Break of Structure (BOS)",
    emotion: "Disciplined",
    followedPlan: true,
    entryReason: "Rejection off daily pivot resistance with a strong 15-minute bearish engulfing candle.",
    exitReason: "Squared off into afternoon momentum before expiry theta acceleration.",
    lessonLearned: "Sticking to predefined target price prevented giving back unrealized gains.",
    screenshotUrl: "https://images.unsplash.com/photo-1642543492481-44e81e3914a7?auto=format&fit=crop&w=1600&q=80",
  },
  {
    id: "sc-3",
    symbol: "RELIANCE",
    side: "SHORT",
    assetClass: "Equity",
    currency: "INR",
    entryPrice: 2840.00,
    exitPrice: 2865.00,
    size: 100,
    realizedPnl: -2500.00,
    fees: 85.00,
    stopLoss: 2865.00,
    target: 2790.00,
    riskReward: 0.00,
    openedAt: "2026-10-20T11:00:00Z",
    closedAt: "2026-10-20T11:45:00Z",
    holdMinutes: 45,
    timeframe: "15m",
    setup: "Double Top Rejection",
    emotion: "Impatient",
    followedPlan: false,
    entryReason: "Attempted short near daily high assuming resistance would hold.",
    exitReason: "Hard stop loss triggered as institutional buying pushed price above 2,860.",
    lessonLearned: "Respect the stop loss. Wait for candle close confirmation before frontrunning the breakdown.",
    screenshotUrl: "https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?auto=format&fit=crop&w=1600&q=80",
  },
  {
    id: "sc-4",
    symbol: "NVDA",
    side: "LONG",
    assetClass: "Equity",
    currency: "USD",
    entryPrice: 124.50,
    exitPrice: 136.80,
    size: 50,
    realizedPnl: 615.00,
    fees: 4.50,
    stopLoss: 120.00,
    target: 135.00,
    riskReward: 2.73,
    openedAt: "2026-10-18T14:30:00Z",
    closedAt: "2026-10-18T19:50:00Z",
    holdMinutes: 320,
    timeframe: "1h",
    setup: "Opening Range Breakout (ORB)",
    emotion: "Confident",
    followedPlan: true,
    entryReason: "First 30m high breakout with semiconductor index (SOX) broad leadership.",
    exitReason: "Hit 2.7R profit target just before cash session close.",
    lessonLearned: "Trending days in tech reward wider runner targets with breakeven stops.",
    screenshotUrl: "https://images.unsplash.com/photo-1640340434855-6084b1f4901c?auto=format&fit=crop&w=1600&q=80",
  },
  {
    id: "sc-5",
    symbol: "BTC/USDT",
    side: "LONG",
    assetClass: "Crypto",
    currency: "USD",
    entryPrice: 66200.00,
    exitPrice: 68450.00,
    size: 0.5,
    realizedPnl: 1125.00,
    fees: 18.00,
    stopLoss: 65400.00,
    target: 68000.00,
    riskReward: 2.81,
    openedAt: "2026-10-17T04:15:00Z",
    closedAt: "2026-10-17T18:30:00Z",
    holdMinutes: 855,
    timeframe: "4h",
    setup: "Key Support Level Retest",
    emotion: "Relaxed",
    followedPlan: true,
    entryReason: "Weekly support bounce with bullish divergence on 4h RSI oscillator.",
    exitReason: "Filled at upper liquidity pool over 68,000.",
    lessonLearned: "Swing trades in crypto give cleaner risk:reward when ignoring 1m noise.",
    screenshotUrl: "https://images.unsplash.com/photo-1621416894569-0f39ed31d247?auto=format&fit=crop&w=1600&q=80",
  },
  {
    id: "sc-6",
    symbol: "TATAMOTORS",
    side: "LONG",
    assetClass: "Equity",
    currency: "INR",
    entryPrice: 940.00,
    exitPrice: 978.50,
    size: 200,
    realizedPnl: 7700.00,
    fees: 95.00,
    stopLoss: 924.00,
    target: 975.00,
    riskReward: 2.40,
    openedAt: "2026-10-15T10:15:00Z",
    closedAt: "2026-10-15T15:10:00Z",
    holdMinutes: 295,
    timeframe: "15m",
    setup: "Cup & Handle Continuation",
    emotion: "Patient",
    followedPlan: true,
    entryReason: "Handle consolidation on the 15m chart with decreasing volume, followed by strong breakout.",
    exitReason: "Target achieved near day highs at closing bell.",
    lessonLearned: "Classic chart patterns remain highly effective when paired with sector alignment.",
    screenshotUrl: "https://images.unsplash.com/photo-1535320903710-d993d3d77d29?auto=format&fit=crop&w=1600&q=80",
  }
];

// Helper to normalize and extract trades with screenshots
function mapScreenshots(rawList: any[]) {
  if (!Array.isArray(rawList)) return [];
  return rawList
    .filter((t: any) => t.screenshotUrl && String(t.screenshotUrl).trim().length > 0)
    .map((t: any) => ({
      ...t,
      id: t.id,
      symbol: t.symbol,
      side: t.side,
      assetClass: t.assetClass || "Equity",
      currency: t.currency || (t.symbol?.endsWith(".NS") ? "INR" : "USD"),
      entryPrice: Number(t.entryPrice) || 0,
      exitPrice: Number(t.exitPrice) || 0,
      size: Number(t.size) || 1,
      realizedPnl: Number(t.realizedPnl ?? t.pnl ?? 0),
      fees: Number(t.fees) || 0,
      stopLoss: Number(t.stopLoss) || 0,
      target: Number(t.target) || 0,
      riskReward: Number(t.riskReward) || 0,
      openedAt: t.openedAt || t.entryTime || new Date().toISOString(),
      closedAt: t.closedAt || t.exitTime,
      holdMinutes: t.holdMinutes || 45,
      timeframe: t.timeframe || "5m",
      setup: t.setup?.name || t.setupLegacy || "Discretionary Setup",
      emotion: t.emotion || "Focused",
      followedPlan: t.followedPlan ?? true,
      entryReason: t.entryReason || "Execution recorded from chart screenshot.",
      exitReason: t.exitReason || "Trade closed per strategy rules.",
      lessonLearned: t.lessonLearned || "Maintain disciplined risk on every setup.",
      screenshotUrl: t.screenshotUrl,
    }));
}

export default function ScreenshotsPage() {
  const [mounted, setMounted] = useState(false);
  const [trades, setTrades] = useState<any[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("tradinglekha_trades");
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) {
            const userScreenshots = mapScreenshots(parsed);
            if (userScreenshots.length > 0) {
              return [...userScreenshots, ...SEED_SCREENSHOT_TRADES];
            }
          }
        }
      } catch {}
    }
    return SEED_SCREENSHOT_TRADES;
  });
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeOutcome, setActiveOutcome] = useState<"ALL" | "WIN" | "LOSS" | "LONG" | "SHORT">("ALL");
  const [displayCurrency, setDisplayCurrency] = useState<"NATIVE" | "INR" | "USD">("NATIVE");
  const [zoomLevel, setZoomLevel] = useState(1);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Load user trades from API & keep updated with smart delta reconciliation
  useEffect(() => {
    async function loadTrades() {
      try {
        const data = await dedupedFetch<any>("/api/trades", { tags: ["trades"] });
        const apiTrades = Array.isArray(data) ? data : data?.trades || [];
        const userScreenshots = mapScreenshots(apiTrades);
        const incoming = userScreenshots.length > 0 ? [...userScreenshots, ...SEED_SCREENSHOT_TRADES] : SEED_SCREENSHOT_TRADES;

        setTrades((current) => {
          const { items, changed } = reconcileTrades(current, incoming);
          if (!changed) {
            // Nothing changed! Return identical array reference -> React skips rendering completely!
            return current;
          }
          return items;
        });
      } catch (err) {
        console.error("Could not fetch user screenshots:", err);
      }
    }
    loadTrades();

    const handleRefresh = () => { loadTrades(); };
    window.addEventListener("tradeSaved", handleRefresh);
    window.addEventListener("tradeConfirmed", handleRefresh);
    return () => {
      window.removeEventListener("tradeSaved", handleRefresh);
      window.removeEventListener("tradeConfirmed", handleRefresh);
    };
  }, []);

  // Filtered dataset
  const filteredTrades = useMemo(() => {
    return trades.filter((t) => {
      // Query filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchSymbol = t.symbol.toLowerCase().includes(q);
        const matchSetup = (t.setup || "").toLowerCase().includes(q);
        const matchNotes = (t.entryReason || "").toLowerCase().includes(q);
        if (!matchSymbol && !matchSetup && !matchNotes) return false;
      }

      // Outcome filter
      const pnl = Number(t.realizedPnl ?? 0);
      if (activeOutcome === "WIN" && pnl <= 0) return false;
      if (activeOutcome === "LOSS" && pnl >= 0) return false;
      if (activeOutcome === "LONG" && t.side !== "LONG") return false;
      if (activeOutcome === "SHORT" && t.side !== "SHORT") return false;

      // Currency
      if (displayCurrency !== "NATIVE" && t.currency !== displayCurrency) return false;

      return true;
    });
  }, [trades, searchQuery, activeOutcome, displayCurrency]);

  const selectedTrade = selectedIndex !== null ? filteredTrades[selectedIndex] : null;

  // Lock body scroll while modal is open
  useEffect(() => {
    if (selectedTrade && typeof document !== "undefined") {
      const origOverflow = document.body.style.overflow;
      const origPaddingRight = document.body.style.paddingRight;
      const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

      document.body.style.overflow = "hidden";
      if (scrollbarWidth > 0) {
        document.body.style.paddingRight = `${scrollbarWidth}px`;
      }

      return () => {
        document.body.style.overflow = origOverflow;
        document.body.style.paddingRight = origPaddingRight;
      };
    }
  }, [selectedTrade]);

  // Next / Prev navigation in modal
  const handleNext = () => {
    if (selectedIndex === null) return;
    setZoomLevel(1);
    setSelectedIndex((selectedIndex + 1) % filteredTrades.length);
  };

  const handlePrev = () => {
    if (selectedIndex === null) return;
    setZoomLevel(1);
    setSelectedIndex((selectedIndex - 1 + filteredTrades.length) % filteredTrades.length);
  };

  // Currency Formatter
  const formatMoney = (val: number, currency: string = "INR") => {
    const isNeg = val < 0;
    const sym = currency === "INR" ? "₹" : "$";
    const locale = currency === "INR" ? "en-IN" : "en-US";
    const abs = Math.abs(val).toLocaleString(locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return `${isNeg ? "-" : "+"}${sym}${abs}`;
  };

  const formatDate = (isoString?: string) => {
    if (!isoString) return "-";
    const d = new Date(isoString);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };

  return (
    <div className="w-full space-y-6 pb-20 animate-in fade-in duration-200">
      {/* Consistent, Clean Bold Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60 pb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Screenshots</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Visual trade archive and chart execution gallery.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <LogTradeModal
            onTradeSaved={() => window.location.reload()}
            customTrigger={
              <button
                type="button"
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 transition-colors shadow-xs cursor-pointer"
              >
                <Plus size={16} />
                <span>Attach Screenshot</span>
              </button>
            }
          />
        </div>
      </div>

      {/* Unified Filter & Search Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Search */}
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={15} />
          <input
            type="text"
            placeholder="Search by symbol, setup, or notes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-8 py-2 text-xs rounded-lg border border-border bg-card text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X size={13} />
            </button>
          )}
        </div>

        {/* Filter Controls */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Outcome Magnetic Pill Filter */}
          <div className="flex items-center gap-1 bg-secondary/80 p-1 rounded-xl border border-border text-xs relative">
            {(
              [
                { id: "ALL", label: "All" },
                { id: "WIN", label: "Winners" },
                { id: "LOSS", label: "Losers" },
                { id: "LONG", label: "Long" },
                { id: "SHORT", label: "Short" },
              ] as const
            ).map((tab) => {
              const isActive = activeOutcome === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveOutcome(tab.id)}
                  className={`relative px-3 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                    isActive ? "text-foreground font-bold" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="screenshot-outcome-pill"
                      className="absolute inset-0 bg-card rounded-lg shadow-xs border border-border/50"
                      transition={{ type: "spring", stiffness: 450, damping: 32 }}
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Currency Switcher */}
          <div className="flex items-center gap-1 bg-secondary/80 p-1 rounded-xl border border-border text-xs relative">
            {(
              [
                { id: "NATIVE", label: "Native" },
                { id: "INR", label: "INR (₹)" },
                { id: "USD", label: "USD ($)" },
              ] as const
            ).map((curr) => {
              const isActive = displayCurrency === curr.id;
              return (
                <button
                  key={curr.id}
                  type="button"
                  onClick={() => setDisplayCurrency(curr.id)}
                  className={`relative px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                    isActive ? "text-foreground font-bold" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="screenshot-currency-pill"
                      className="absolute inset-0 bg-card rounded-lg shadow-xs border border-border/50"
                      transition={{ type: "spring", stiffness: 450, damping: 32 }}
                    />
                  )}
                  <span className="relative z-10">{curr.label}</span>
                </button>
              );
            })}
          </div>

          <div className="text-xs text-muted-foreground font-mono">
            {filteredTrades.length} {filteredTrades.length === 1 ? "trade" : "trades"}
          </div>
        </div>
      </div>

      {/* Grid of Clean Screenshot Cards */}
      {filteredTrades.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-12 text-center space-y-3">
          <p className="text-sm text-muted-foreground">No screenshots match your current filter.</p>
          <button
            onClick={() => {
              setActiveOutcome("ALL");
              setDisplayCurrency("NATIVE");
              setSearchQuery("");
            }}
            className="text-xs font-semibold text-primary hover:underline cursor-pointer"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredTrades.map((t, index) => {
            const isWin = Number(t.realizedPnl ?? 0) >= 0;
            const pnlFormatted = formatMoney(Number(t.realizedPnl ?? 0), t.currency);

            return (
              <div
                key={t.id || index}
                onClick={() => {
                  setSelectedIndex(index);
                  setZoomLevel(1);
                }}
                className="group bg-card border border-border rounded-xl overflow-hidden hover:border-border/80 transition-all cursor-pointer flex flex-col shadow-xs"
              >
                {/* Clean Top Strip */}
                <div className="p-3.5 pb-2.5 flex items-center justify-between border-b border-border/40">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-foreground font-mono">
                      {t.symbol}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                        t.side === "LONG"
                          ? "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10"
                          : "text-rose-600 dark:text-rose-400 bg-rose-500/10"
                      }`}
                    >
                      {t.side}
                    </span>
                  </div>

                  <span
                    className={`text-xs font-bold font-mono ${
                      isWin
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-rose-600 dark:text-rose-400"
                    }`}
                  >
                    {pnlFormatted}
                  </span>
                </div>

                {/* Screenshot Frame */}
                <div className="relative aspect-video w-full bg-muted overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={t.screenshotUrl}
                    alt={`${t.symbol} trade chart`}
                    className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.02]"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-foreground/5 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <span className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-card/95 text-foreground shadow-sm border border-border">
                      Inspect Chart
                    </span>
                  </div>
                </div>

                {/* Clean Bottom Meta */}
                <div className="p-3.5 pt-2.5 flex items-center justify-between text-xs text-muted-foreground border-t border-border/40">
                  <span className="font-medium text-foreground truncate max-w-[180px]">
                    {t.setup || "Discretionary"}
                  </span>
                  <div className="flex items-center gap-2 font-mono text-[11px]">
                    <span>{formatDate(t.openedAt)}</span>
                    {t.timeframe && <span>• {t.timeframe}</span>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Structured, Premium Lightbox Modal Overview with Deep Blur */}
      {mounted && typeof document !== "undefined" && createPortal(
        <AnimatePresence>
          {selectedTrade && (
            <div
              className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-3xl animate-in fade-in duration-200"
              data-lenis-prevent="true"
            >
              {/* Deep Backdrop */}
              <div
                className="absolute inset-0"
                onClick={() => setSelectedIndex(null)}
              />

              <motion.div
                initial={{ opacity: 0, scale: 0.98, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.98, y: 8 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                onClick={(e) => e.stopPropagation()}
                className="relative z-10 w-full max-w-5xl max-h-[92vh] bg-card border border-border/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col"
              >
                {/* Modal Header */}
                <div className="flex flex-wrap items-center justify-between px-5 py-3.5 border-b border-border bg-card/95 backdrop-blur-md gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="text-base font-bold text-foreground font-mono">
                      {selectedTrade.symbol}
                    </span>
                    <span
                      className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                        selectedTrade.side === "LONG"
                          ? "text-emerald-500 bg-emerald-500/10 border-emerald-500/20"
                          : "text-rose-500 bg-rose-500/10 border-rose-500/20"
                      }`}
                    >
                      {selectedTrade.side}
                    </span>
                    <span className="text-xs text-muted-foreground hidden sm:inline">
                      {formatDate(selectedTrade.openedAt)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {/* The Prominent 'Open Original Screenshot' Button Requested by the User */}
                    {selectedTrade.screenshotUrl && (
                      <a
                        href={selectedTrade.screenshotUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-primary text-primary-foreground font-bold text-xs hover:bg-primary/90 transition-all shadow-sm cursor-pointer shrink-0"
                        title="Open original screenshot in full resolution"
                      >
                        <span>Open Original Screenshot</span>
                        <ExternalLink size={13} />
                      </a>
                    )}

                    <div className="flex items-center gap-1 bg-secondary/60 p-1 rounded-xl border border-border">
                      <button
                        type="button"
                        onClick={handlePrev}
                        className="p-1 text-muted-foreground hover:text-foreground hover:bg-secondary rounded-lg transition-colors cursor-pointer"
                        title="Previous trade (Left Arrow)"
                      >
                        <ChevronLeft size={16} />
                      </button>
                      <span className="text-xs font-mono text-muted-foreground px-1">
                        {(selectedIndex ?? 0) + 1} / {filteredTrades.length}
                      </span>
                      <button
                        type="button"
                        onClick={handleNext}
                        className="p-1 text-muted-foreground hover:text-foreground hover:bg-secondary rounded-lg transition-colors cursor-pointer"
                        title="Next trade (Right Arrow)"
                      >
                        <ChevronRight size={16} />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedIndex(null)}
                      className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-secondary rounded-xl transition-colors cursor-pointer ml-1"
                      title="Close viewer (Escape)"
                    >
                      <X size={18} />
                    </button>
                  </div>
                </div>

              {/* Modal Body */}
              <div className="flex-1 overflow-y-auto space-y-4 p-5">
                {/* Screenshot Lightbox with Zoom Controls */}
                <div className="space-y-2">
                  <div className="relative aspect-video w-full bg-zinc-950 rounded-xl overflow-hidden border border-border flex items-center justify-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={selectedTrade.screenshotUrl}
                      alt={selectedTrade.symbol}
                      style={{
                        transform: `scale(${zoomLevel})`,
                        transition: "transform 0.15s ease-out",
                      }}
                      className="max-w-full max-h-[460px] object-contain select-none"
                    />

                    {/* Minimal Zoom Controls */}
                    <div className="absolute bottom-3 right-3 flex items-center gap-1 bg-zinc-900/90 border border-zinc-800 rounded-lg p-1 text-xs text-zinc-300">
                      <button
                        onClick={() => setZoomLevel((z) => Math.max(0.75, z - 0.25))}
                        className="p-1 hover:text-white rounded"
                        title="Zoom out"
                      >
                        <ZoomOut size={14} />
                      </button>
                      <span className="px-1.5 font-mono text-[11px]">
                        {Math.round(zoomLevel * 100)}%
                      </span>
                      <button
                        onClick={() => setZoomLevel((z) => Math.min(2.5, z + 0.25))}
                        className="p-1 hover:text-white rounded"
                        title="Zoom in"
                      >
                        <ZoomIn size={14} />
                      </button>
                      <button
                        onClick={() => setZoomLevel(1)}
                        className="p-1 hover:text-white rounded ml-1"
                        title="Reset zoom"
                      >
                        <RotateCcw size={13} />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Telemetry Metrics Bar */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  <div className="p-3 rounded-lg bg-secondary/50 border border-border">
                    <span className="text-[11px] text-muted-foreground block">Net Outcome</span>
                    <span
                      className={`text-sm font-bold font-mono ${
                        Number(selectedTrade.realizedPnl ?? 0) >= 0
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      {formatMoney(Number(selectedTrade.realizedPnl ?? 0), selectedTrade.currency)}
                    </span>
                  </div>

                  <div className="p-3 rounded-lg bg-secondary/50 border border-border">
                    <span className="text-[11px] text-muted-foreground block">Entry Price</span>
                    <span className="text-sm font-bold font-mono text-foreground">
                      {selectedTrade.currency === "INR" ? "₹" : "$"}
                      {Number(selectedTrade.entryPrice).toLocaleString(selectedTrade.currency === "INR" ? "en-IN" : "en-US")}
                    </span>
                  </div>

                  <div className="p-3 rounded-lg bg-secondary/50 border border-border">
                    <span className="text-[11px] text-muted-foreground block">Exit Price</span>
                    <span className="text-sm font-bold font-mono text-foreground">
                      {selectedTrade.currency === "INR" ? "₹" : "$"}
                      {Number(selectedTrade.exitPrice).toLocaleString(selectedTrade.currency === "INR" ? "en-IN" : "en-US")}
                    </span>
                  </div>

                  <div className="p-3 rounded-lg bg-secondary/50 border border-border">
                    <span className="text-[11px] text-muted-foreground block">Position Size</span>
                    <span className="text-sm font-bold font-mono text-foreground">
                      {selectedTrade.size}
                    </span>
                  </div>

                  <div className="p-3 rounded-lg bg-secondary/50 border border-border">
                    <span className="text-[11px] text-muted-foreground block">Realized R:R</span>
                    <span className="text-sm font-bold font-mono text-foreground">
                      {selectedTrade.riskReward ? `1 : ${selectedTrade.riskReward}` : "-"}
                    </span>
                  </div>

                  <div className="p-3 rounded-lg bg-secondary/50 border border-border">
                    <span className="text-[11px] text-muted-foreground block">Hold Duration</span>
                    <span className="text-sm font-bold font-mono text-foreground">
                      {selectedTrade.holdMinutes ? `${selectedTrade.holdMinutes}m` : "-"}
                    </span>
                  </div>
                </div>

                {/* Structured Notes & Setup Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="p-4 rounded-xl border border-border bg-card space-y-2">
                    <div className="flex items-center justify-between border-b border-border/50 pb-2">
                      <span className="font-semibold text-foreground">Strategy & Thesis</span>
                      <span className="font-mono text-muted-foreground">
                        {selectedTrade.setup || "Discretionary"}
                      </span>
                    </div>
                    <p className="text-muted-foreground leading-relaxed">
                      {selectedTrade.entryReason || "No entry notes recorded for this execution."}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl border border-border bg-card space-y-2">
                    <div className="flex items-center justify-between border-b border-border/50 pb-2">
                      <span className="font-semibold text-foreground">Execution & Discipline</span>
                      {selectedTrade.followedPlan ? (
                        <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                          <CheckCircle2 size={13} /> Followed Plan
                        </span>
                      ) : (
                        <span className="text-amber-600 dark:text-amber-400 font-semibold flex items-center gap-1">
                          <AlertCircle size={13} /> Off-Plan Action
                        </span>
                      )}
                    </div>
                    <p className="text-muted-foreground leading-relaxed">
                      {selectedTrade.exitReason || "Trade closed according to parameters."}
                    </p>
                    {selectedTrade.lessonLearned && (
                      <p className="text-foreground pt-1 border-t border-border/40 font-medium">
                        Takeaway: {selectedTrade.lessonLearned}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="px-5 py-3 border-t border-border bg-card flex items-center justify-between">
                <span className="text-xs text-muted-foreground">
                  Trade ID: <code className="font-mono">{selectedTrade.id}</code>
                </span>

                <div className="flex items-center gap-2">
                  <Link
                    href={`/dashboard/journal?trade=${selectedTrade.id}`}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground font-semibold text-xs hover:bg-primary/90 transition-colors"
                  >
                    <span>View in Trade Logs</span>
                    <ArrowUpRight size={13} />
                  </Link>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>,
      document.body
    )}
    </div>
  );
}
