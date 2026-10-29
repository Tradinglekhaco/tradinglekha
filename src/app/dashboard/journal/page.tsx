'use client';
import { useState, useEffect, Suspense } from "react";
import { formatCompactNumber } from "@/lib/utils";
import { BlurGlideMenu } from "@/components/microkit/blur-glide-menu";
import { Filter, BookOpen, Trash2, FileText, ChevronDown, ChevronUp, TrendingUp, TrendingDown, Edit, RefreshCw, Zap, ShieldCheck, ShieldAlert, Check, AlertTriangle, Image as ImageIcon, ExternalLink, X, FileSpreadsheet } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/base/buttons/button";
import { Badge } from "@/components/base/badges/badges";
import { LogTradeModal } from "@/components/log-trade-modal";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/lightswind/alert-dialog";


import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { ExpandedTradeDetails } from "./expanded-trade-details";
import { 
  AVAILABLE_ACCOUNTS, 
  filterTradesByAccount, 
  getTradeAccountCategory,
  getAccountName
} from "@/lib/trade-accounts";
import { useExchangeRate } from "@/lib/exchange-rate";

const TradeSkeleton = () => (
  <div className="space-y-4 animate-pulse">
    {[1, 2, 3].map(i => (
      <div key={i} className="rounded-xl border border-border bg-card p-5 flex gap-4">
        <div className="w-16 h-16 rounded-xl bg-muted shrink-0"></div>
        <div className="flex-1 space-y-3 py-2">
          <div className="h-5 bg-muted rounded w-32"></div>
          <div className="h-4 bg-muted rounded w-64"></div>
        </div>
        <div className="w-20 h-6 bg-muted rounded shrink-0 self-center"></div>
      </div>
    ))}
  </div>
);

function JournalContent() {
  const searchParams = useSearchParams();
  const tradeParam = searchParams.get('trade') || searchParams.get('tradeId');
  
  const [expandedId, setExpandedId] = useState<string | null>(tradeParam);
  const [tradeToDelete, setTradeToDelete] = useState<string | null>(null);
  const [trades, setTrades] = useState<any[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const cached = localStorage.getItem('tradinglekha_trades');
        if (cached) return JSON.parse(cached);
      } catch {}
    }
    return [];
  });
  const [viewingScreenshotTrade, setViewingScreenshotTrade] = useState<any | null>(null);
  const [activeAccountId, setActiveAccountId] = useState<string>("profile_1");
  const [filterType, setFilterType] = useState("all");
  const [displayCurrency, setDisplayCurrency] = useState<"ORIGINAL" | "USD" | "INR">("ORIGINAL");
  const [loading, setLoading] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      try {
        const cached = localStorage.getItem('tradinglekha_trades');
        if (cached && JSON.parse(cached).length > 0) return false;
      } catch {}
    }
    return true;
  });

  const { rate: liveRate } = useExchangeRate();
  const USD_TO_INR = liveRate || 86.5;

  // When trade param changes or trades are loaded, ensure the trade is visible, account is switched, and trade is expanded
  useEffect(() => {
    const targetAccount = searchParams.get('account');
    if (targetAccount && (targetAccount === 'profile_1' || targetAccount === 'profile_2' || targetAccount === 'profile_3')) {
      setActiveAccountId(targetAccount);
      if (typeof window !== 'undefined') {
        localStorage.setItem('tradinglekha_active_account', targetAccount);
        window.dispatchEvent(new CustomEvent('accountChanged', { detail: { id: targetAccount } }));
      }
    }

    if (tradeParam) {
      setExpandedId(tradeParam);
      
      // If the trade belongs to another account, automatically switch to that particular account
      if (trades.length > 0) {
        const found = trades.find((t: any) => t.id === tradeParam);
        if (found) {
          const cat = getTradeAccountCategory(found);
          if (cat && (cat === 'profile_1' || cat === 'profile_2' || cat === 'profile_3')) {
            setActiveAccountId(cat);
            if (typeof window !== 'undefined') {
              localStorage.setItem('tradinglekha_active_account', cat);
              window.dispatchEvent(new CustomEvent('accountChanged', { detail: { id: cat } }));
            }
          }
        }
      }

      // Smoothly scroll to the trade element once rendered
      const timer = setTimeout(() => {
        const el = document.getElementById(`trade-${tradeParam}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 350);
      return () => clearTimeout(timer);
    }
  }, [tradeParam, searchParams, trades]);

  const fetchTradesFromDB = async (showSkeleton = false) => {
    if (showSkeleton) setLoading(true);
    try {
      const res = await fetch('/api/trades');
      const data = await res.json();
      if (Array.isArray(data)) {
        setTrades(data);
        localStorage.setItem('tradinglekha_trades', JSON.stringify(data));
      }
    } catch (error) {
      console.error("Failed to fetch trades", error);
    } finally {
      if (showSkeleton) setLoading(false);
    }
  };

  useEffect(() => {
    // Initial Load
    const cached = localStorage.getItem('tradinglekha_trades');
    if (cached) {
      setTrades(JSON.parse(cached));
      setLoading(false);
      fetchTradesFromDB(false); // background sync
    } else {
      fetchTradesFromDB(true);
    }

    // Visibility Change Listener
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchTradesFromDB(true);
      }
    };
    
    // Global optimistic sync listener
    const onGlobalTradeSaved = (e: any) => {
      setTrades(prev => {
        let newTrades = [...prev];
        const trade = e.detail;
        const idx = newTrades.findIndex(t => t.id === trade.id);
        if (idx !== -1) {
          newTrades[idx] = { ...newTrades[idx], ...trade };
        } else {
          newTrades = [trade, ...newTrades];
        }
        localStorage.setItem('tradinglekha_trades', JSON.stringify(newTrades));
        return newTrades;
      });
    };

    const onGlobalTradeConfirmed = (e: any) => {
      setTrades(prev => {
        let newTrades = [...prev];
        const { tempId, dbTrade } = e.detail;
        const idx = newTrades.findIndex(t => t.id === tempId || t.id === dbTrade.id);
        if (idx !== -1) {
          newTrades[idx] = { ...newTrades[idx], ...dbTrade };
          localStorage.setItem('tradinglekha_trades', JSON.stringify(newTrades));
        }
        return newTrades;
      });
    };

    // Sync Active Portfolio
    const cachedAcc = localStorage.getItem('tradinglekha_active_account');
    if (cachedAcc) setActiveAccountId(cachedAcc);

    const onAccountChanged = (e: any) => {
      if (e.detail?.id) {
        setActiveAccountId(e.detail.id);
      }
    };

    const onBatchLogged = () => {
      fetchTradesFromDB(false);
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('tradeSaved', onGlobalTradeSaved);
    window.addEventListener('tradesBatchLogged', onBatchLogged);
    window.addEventListener('tradeConfirmed', onGlobalTradeConfirmed);
    window.addEventListener('accountChanged', onAccountChanged);
    
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('tradeSaved', onGlobalTradeSaved);
      window.removeEventListener('tradesBatchLogged', onBatchLogged);
      window.removeEventListener('tradeConfirmed', onGlobalTradeConfirmed);
      window.removeEventListener('accountChanged', onAccountChanged);
    };
  }, []);

  const handleDeleteTrade = async (id: string) => {
    
    
    try {
      const res = await fetch(`/api/trades/${id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setTrades(prev => prev.filter(t => t.id !== id));
        if (expandedId === id) setExpandedId(null);
        const stored = localStorage.getItem('tradinglekha_trades');
        if (stored) {
          const parsed = JSON.parse(stored);
          const filtered = parsed.filter((t: any) => t.id !== id);
          localStorage.setItem('tradinglekha_trades', JSON.stringify(filtered));
        }
        toast.success("Trade deleted successfully");
      } else {
        toast.error("Failed to delete trade.");
      }
    } catch (e) {
      console.error(e);
      toast.error("Error deleting trade.");
    }
  };

  const handleTradeSaved = (trade: any) => {
    setTrades(prev => {
      let newTrades = [...prev];
      const idx = newTrades.findIndex(t => t.id === trade.id);
      if (idx !== -1) {
        newTrades[idx] = { ...newTrades[idx], ...trade };
      } else {
        newTrades = [trade, ...newTrades];
      }
      localStorage.setItem('tradinglekha_trades', JSON.stringify(newTrades));
      return newTrades;
    });
  };

  const toggle = (id: string) => {
    setExpandedId(prev => prev === id ? null : id);
  };

  // Filter trades by active portfolio first
  const accountTrades = filterTradesByAccount(trades, activeAccountId);

  // Group trades by date
  const filteredTrades = accountTrades.filter((trade: any) => {
    if (filterType === "all") return true;
    const tradeDate = new Date(trade.openedAt);
    const now = new Date();
    if (filterType === "win") return Number(trade.realizedPnl) >= 0;
    if (filterType === "loss") return Number(trade.realizedPnl) < 0;
    if (filterType === "today") return tradeDate.toDateString() === now.toDateString();
    if (filterType === "week") {
      const diffTime = Math.abs(now.getTime() - tradeDate.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
      return diffDays <= 7;
    }
    if (filterType === "month") return tradeDate.getMonth() === now.getMonth() && tradeDate.getFullYear() === now.getFullYear();
    return true;
  });

  // Group trades by date
  const groupedTrades = filteredTrades.reduce((acc: any, trade: any) => {
    const date = new Date(trade.openedAt).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
    if (!acc[date]) acc[date] = [];
    acc[date].push(trade);
    return acc;
  }, {});

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700 ease-out pb-12">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-bold tracking-tight text-foreground">Trade Logs</h1>
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-secondary text-xs font-semibold border border-border">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span className="text-foreground">
                {AVAILABLE_ACCOUNTS.find((a: any) => a.id === activeAccountId)?.shortName || 'All Accounts'}
              </span>
              <span className="text-muted-foreground">• {accountTrades.length} trades</span>
            </div>
            <button 
              onClick={() => fetchTradesFromDB(true)} 
              disabled={loading}
              className="p-1.5 rounded-md text-muted-foreground hover:bg-secondary sm:hover:text-foreground transition-all active:scale-95 disabled:opacity-50"
              title="Refresh Data"
            >
              <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
            </button>
          </div>
          <p className="text-muted-foreground text-sm mt-1">Review your trade logs, performance, and insights.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {/* Currency Switcher */}
          <div className="flex items-center gap-1 bg-secondary/80 p-1 rounded-xl border border-border text-xs relative">
            {[
              { id: "ORIGINAL", label: "Native" },
              { id: "USD", label: "USD ($)" },
              { id: "INR", label: "INR (₹)" },
            ].map((curr) => {
              const isActive = displayCurrency === curr.id;
              return (
                <button
                  key={curr.id}
                  type="button"
                  onClick={() => setDisplayCurrency(curr.id as any)}
                  className={`relative px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                    isActive ? "text-foreground font-bold" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="journal-currency-pill"
                      className="absolute inset-0 bg-card rounded-lg shadow-xs border border-border/50"
                      transition={{ type: "spring", stiffness: 450, damping: 32 }}
                    />
                  )}
                  <span className="relative z-10">{curr.label}</span>
                </button>
              );
            })}
          </div>

          <div className="z-[50] relative"><BlurGlideMenu triggerClassName="inline-flex items-center gap-2 px-4 py-2 font-medium text-foreground bg-secondary sm:hover:bg-secondary/80 border border-border rounded-lg shadow-sm" triggerText={<><Filter size={16} /> Filter</>} menuData={{ rows: [
    { id: "status", label: "By Status", panel: { rows: [{ id: "win", label: "Winners", action: () => setFilterType("win") }, { id: "loss", label: "Losers", action: () => setFilterType("loss") }] } },
    { id: "date", label: "By Date", panel: { rows: [{ id: "today", label: "Today", action: () => setFilterType("today") }, { id: "week", label: "This Week", action: () => setFilterType("week") }, { id: "month", label: "This Month", action: () => setFilterType("month") }] } },
    { id: "clear", label: "Clear Filters", action: () => setFilterType("all") }
  ] }} /></div>
          <LogTradeModal 
            onTradeSaved={handleTradeSaved}
            customTrigger={
              <Button className="font-medium bg-primary text-primary-foreground sm:hover:bg-primary/90" iconLeading={<BookOpen size={16} />}>New Entry</Button>
            } 
          />
        </div>
      </div>

      {/* Diary Entries List */}
      <div className={`space-y-10 transition-all duration-300 ${loading && trades.length > 0 ? "opacity-50 pointer-events-none animate-pulse" : "opacity-100"}`}>
          {loading && filteredTrades.length === 0 ? (
             <TradeSkeleton />
        ) : filteredTrades.length === 0 ? (
           <div className="flex flex-col items-center justify-center py-24 text-center">
             <div className="text-muted-foreground mb-2">No trade logs found.</div>
             {filterType !== "all" ? (
               <div className="text-sm text-muted-foreground/70">Try clearing your filters or selecting a different date range.</div>
             ) : activeAccountId !== "all" ? (
               <div className="text-sm text-muted-foreground/70">
                 No trades recorded for {AVAILABLE_ACCOUNTS.find((a: any) => a.id === activeAccountId)?.name || 'this portfolio'}. Switch portfolios or log a trade for this account.
               </div>
             ) : (
               <div className="text-sm text-muted-foreground/70">Start logging your trades to see them here.</div>
             )}
           </div>
        ) : (
          Object.keys(groupedTrades).map(dateStr => (
            <section key={dateStr} aria-label={`Entries for ${dateStr}`}>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <h2 className="text-lg font-medium text-foreground">{dateStr}</h2>
                  <Badge size="sm" color="gray" className="bg-secondary text-secondary-foreground">
                    {groupedTrades[dateStr].length} trades
                  </Badge>
                </div>
              </div>

              <div className="space-y-4">
                {groupedTrades[dateStr].map((trade: any) => {
                  const isINR =
                    trade.currency === "INR" ||
                    (trade.symbol &&
                      (trade.symbol.endsWith(".NS") ||
                        trade.symbol.endsWith(".BO") ||
                        ["RELIANCE", "TCS", "INFY", "HDFCBANK", "ICICIBANK", "NIFTY", "BANKNIFTY", "TATAMOTORS", "SBIN"].includes(
                          String(trade.symbol).toUpperCase()
                        )));
                  const origCurrency = isINR ? "INR" : "USD";
                  const origSymbol = isINR ? "₹" : "$";

                  const rawPnl = Number(
                    trade.realizedPnl !== undefined && trade.realizedPnl !== null
                      ? trade.realizedPnl
                      : trade.pnl || 0
                  );

                  let activePnl = rawPnl;
                  let activeSymbol = origSymbol;
                  let isConverted = false;

                  if (displayCurrency === "USD" && origCurrency === "INR") {
                    activePnl = rawPnl / USD_TO_INR;
                    activeSymbol = "$";
                    isConverted = true;
                  } else if (displayCurrency === "INR" && origCurrency === "USD") {
                    activePnl = rawPnl * USD_TO_INR;
                    activeSymbol = "₹";
                    isConverted = true;
                  }

                  const isLoss = activePnl < 0;
                  const activeLocale = activeSymbol === "₹" || displayCurrency === "INR" ? "en-IN" : "en-US";
                  const formattedAbs = Math.abs(activePnl).toLocaleString(activeLocale, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  });
                  const formattedPnlWithSign = `${isLoss ? "-" : "+"}${activeSymbol}${formattedAbs}`;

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

                  return (
                    <div
                      key={trade.id}
                      id={`trade-${trade.id}`}
                      className={`rounded-xl border border-border bg-card p-5 transition-all duration-200 shadow-sm ${
                        expandedId === trade.id ? "ring-1 ring-border shadow-md" : "sm:hover:shadow-md"
                      }`}
                    >
                      <div className="flex gap-4 cursor-pointer" onClick={() => toggle(trade.id)}>
                        <div
                          className={`w-16 h-16 rounded-xl flex items-center justify-center shrink-0 border ${
                            !isLoss
                              ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-500"
                              : "bg-rose-500/10 border-rose-500/20 text-rose-500"
                          }`}
                        >
                          {!isLoss ? <TrendingUp size={24} /> : <TrendingDown size={24} />}
                        </div>

                        <div className="flex-1 min-w-0 flex flex-col justify-center">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-lg font-bold text-foreground">{trade.symbol}</span>
                            <span
                              className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                                trade.side === "LONG"
                                  ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                                  : "bg-rose-500/10 text-rose-500 border-rose-500/20"
                              }`}
                            >
                              {trade.side === "LONG" ? "Long" : "Short"}
                            </span>
                            <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-md bg-secondary text-muted-foreground border border-border/50">
                              {origCurrency === "INR" ? "INR (₹)" : "USD ($)"}
                            </span>
                            {(() => {
                              const accCat = getTradeAccountCategory(trade);
                              return (
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border font-mono ${
                                  accCat === 'profile_2' || accCat === 'binary' ? 'bg-blue-500/10 text-blue-500 dark:text-blue-400 border-blue-500/20' : accCat === 'profile_3' || accCat === 'additional' || accCat === 'other' ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20' : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                                }`}>
                                  {trade.accountName || getAccountName(accCat)}
                                </span>
                              );
                            })()}
                            {(() => {
                              const meta = (trade.tradeMetadata && typeof trade.tradeMetadata === "object" ? trade.tradeMetadata : {}) as any;
                              const source = String(trade.source || "").toLowerCase();
                              const brokerName = String(trade.brokerName || "").toLowerCase().trim();
                              const isDirectBroker =
                                Boolean(trade.brokerTradeId) ||
                                Boolean((trade as any).syncedAt) ||
                                source.startsWith("broker_") ||
                                source.startsWith("webhook_") ||
                                (Boolean(brokerName) && brokerName !== "manual" && brokerName !== "csv" && brokerName !== "null");
                              const isFlagged = meta.verificationStatus === "FLAGGED" || meta.integrityCheck?.status === "FLAGGED";
                              const isExplicitlyVerified = meta.verificationStatus === "VERIFIED" || meta.integrityCheck?.status === "VERIFIED";

                              if (isFlagged) {
                                return (
                                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-500 bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20" title={meta.integrityCheck?.flaggedReasons?.join(", ") || "Anomaly detected in trade execution"}>
                                    <AlertTriangle size={13} className="stroke-[2.5]" />
                                    <span>Found Anomalies</span>
                                  </span>
                                );
                              }

                              if (isDirectBroker || isExplicitlyVerified) {
                                return (
                                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-500 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                                    <Check size={13} className="stroke-[2.5]" />
                                    <span>Verified</span>
                                  </span>
                                );
                              }

                              return (
                                <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground/75 bg-secondary/60 px-2 py-0.5 rounded border border-border/60">
                                  <span>Unverified</span>
                                </span>
                              );
                            })()}

                            {/* CSV Import Pill */}
                            {(() => {
                              const meta = (trade.tradeMetadata && typeof trade.tradeMetadata === "object" ? trade.tradeMetadata : {}) as any;
                              const isCsv = trade.source === "csv_import" || trade.source === "csv" || Boolean(meta.csvFileName) || Boolean(meta.csvRowNumber);
                              if (!isCsv) return null;
                              return (
                                <span
                                  className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20 shrink-0 font-sans"
                                  title={`Imported from CSV statement${meta.csvFileName ? `: ${meta.csvFileName}` : ""}`}
                                >
                                  <FileSpreadsheet size={11} />
                                  <span>CSV</span>
                                </span>
                              );
                            })()}

                            {/* Trade Screenshot Indicator Pill */}
                            {trade.screenshotUrl && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setViewingScreenshotTrade(trade);
                                }}
                                className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-primary/10 hover:bg-primary/20 text-primary border border-primary/25 transition-all cursor-pointer group shrink-0"
                                title="View trade terminal screenshot"
                              >
                                <ImageIcon size={11} className="group-hover:scale-110 transition-transform" />
                                <span>Screenshot</span>
                              </button>
                            )}
                          </div>
                          <p
                            className={`text-sm text-muted-foreground leading-relaxed ${
                              expandedId === trade.id ? "" : "line-clamp-2"
                            }`}
                          >
                            {trade.aiAnalysis ||
                              `Trade ${entryStr} and exited at ${exitStr}. Net PnL: ${formattedPnlWithSign}`}
                          </p>
                        </div>

                        <div className="flex flex-col items-end justify-center shrink-0">
                          <span className={`text-lg font-bold ${!isLoss ? "text-emerald-500" : "text-rose-500"}`}>
                            {formattedPnlWithSign}
                          </span>
                          {isConverted && (
                            <span className="text-[10px] text-muted-foreground font-mono">
                              Orig: {rawPnl < 0 ? "-" : "+"}{origSymbol}
                              {Math.abs(rawPnl).toLocaleString(origLocale, {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}
                            </span>
                          )}
                          <button className="text-muted-foreground sm:hover:text-foreground pt-1 transition-colors">
                            {expandedId === trade.id ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                          </button>
                        </div>
                      </div>

                      <AnimatePresence>
                      {expandedId === trade.id && (
                        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                          <div className="mt-6 pt-6 border-t border-border space-y-6">
                            <div className="flex justify-between items-center mb-4">
                              <h3 className="text-sm font-bold text-foreground">Trade Details</h3>
                              <div className="flex gap-2 items-center flex-wrap justify-end"><LogTradeModal onTradeSaved={handleTradeSaved} existingTrade={trade} customTrigger={<Button color="secondary" size="sm" className="h-8 px-3 text-xs" iconLeading={<Edit size={14} />}>Edit Trade</Button>} /><Button color="secondary-destructive" size="sm" className="h-8 px-3 text-xs sm:hover:bg-rose-500/10 sm:hover:text-rose-500 text-muted-foreground border border-transparent sm:hover:border-rose-500/20" iconLeading={<Trash2 size={14} />} onClick={() => setTradeToDelete(trade.id)}>Delete</Button></div>
                            </div>
                            
                            <ExpandedTradeDetails
                              trade={trade}
                              onOpenScreenshot={() => setViewingScreenshotTrade(trade)}
                            />
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                    );
                  })}
              </div>
            </section>
          ))
        )}
      </div>

      {/* Root Delete Modal */}
      <AlertDialog open={!!tradeToDelete} onOpenChange={(open) => !open && setTradeToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Trade Log</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this trade log? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setTradeToDelete(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => { if (tradeToDelete) handleDeleteTrade(tradeToDelete); setTradeToDelete(null); }} className="bg-rose-500 text-white sm:hover:bg-rose-600">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Trade Screenshot Full-Screen Lightbox with Deep Blur */}
      {viewingScreenshotTrade && viewingScreenshotTrade.screenshotUrl && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-3xl animate-in fade-in duration-200"
          onClick={() => setViewingScreenshotTrade(null)}
          data-lenis-prevent="true"
        >
          <div
            className="relative max-w-5xl max-h-[92vh] w-full bg-card border border-border/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-wrap items-center justify-between px-5 py-3.5 border-b border-border bg-card/95 backdrop-blur-md gap-3">
              <div className="flex items-center gap-2.5">
                <span className="text-base font-bold text-foreground font-mono">
                  {viewingScreenshotTrade.symbol}
                </span>
                <span className="text-xs text-muted-foreground">
                  Trade Terminal Screenshot
                </span>
              </div>
              <div className="flex items-center gap-2">
                {viewingScreenshotTrade.screenshotUrl.startsWith("http") && (
                  <a
                    href={viewingScreenshotTrade.screenshotUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-primary text-primary-foreground font-bold text-xs hover:bg-primary/90 transition-all shadow-sm cursor-pointer shrink-0"
                    title="Open original screenshot in full resolution"
                  >
                    <span>Open Original Screenshot</span>
                    <ExternalLink size={13} />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setViewingScreenshotTrade(null)}
                  className="p-1.5 rounded-xl hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                  title="Close viewer"
                >
                  <X size={18} />
                </button>
              </div>
            </div>
            <div className="flex-1 bg-zinc-950 p-4 flex items-center justify-center overflow-auto max-h-[80vh]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={viewingScreenshotTrade.screenshotUrl}
                alt={viewingScreenshotTrade.symbol}
                className="max-w-full max-h-[76vh] object-contain select-none rounded-lg"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


export default function JournalPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-muted-foreground">Loading Journal...</div>}>
      <JournalContent />
    </Suspense>
  );
}





