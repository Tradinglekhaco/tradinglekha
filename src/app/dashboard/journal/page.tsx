'use client';
import { useState, useEffect } from "react";
import { formatCompactNumber } from "@/lib/utils";
import { BlurGlideMenu } from "@/components/microkit/blur-glide-menu";
import { Filter, BookOpen, Trash2, FileText, ChevronDown, ChevronUp, TrendingUp, TrendingDown, Edit, RefreshCw } from "lucide-react";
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
import { Suspense } from "react";
import { ExpandedTradeDetails } from "./expanded-trade-details";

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
  const tradeParam = searchParams.get('trade');
  
  const [expandedId, setExpandedId] = useState<string | null>(tradeParam);
  const [tradeToDelete, setTradeToDelete] = useState<string | null>(null);
  const [trades, setTrades] = useState<any[]>([]);
  const [filterType, setFilterType] = useState("all");
  const [loading, setLoading] = useState(true);

  // When trade param changes, update expanded id
  useEffect(() => {
    if (tradeParam) {
      setExpandedId(tradeParam);
      // Wait for UI to render
      setTimeout(() => {
        const el = document.getElementById(`trade-${tradeParam}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 500);
    }
  }, [tradeParam]);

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
        const idx = newTrades.findIndex(t => t.id === tempId);
        if (idx !== -1) {
          newTrades[idx] = { ...newTrades[idx], ...dbTrade };
          localStorage.setItem('tradinglekha_trades', JSON.stringify(newTrades));
        }
        return newTrades;
      });
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('tradeSaved', onGlobalTradeSaved);
    window.addEventListener('tradeConfirmed', onGlobalTradeConfirmed);
    
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('tradeSaved', onGlobalTradeSaved);
      window.removeEventListener('tradeConfirmed', onGlobalTradeConfirmed);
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
      } else {
        alert("Failed to delete trade.");
      }
    } catch (e) {
      console.error(e);
      alert("Error deleting trade.");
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

  // Group trades by date
  const filteredTrades = trades.filter((trade: any) => {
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
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-semibold tracking-tight text-foreground">Trade Journal</h1>
          <button 
            onClick={() => fetchTradesFromDB(true)} 
            disabled={loading}
            className="p-1.5 ml-2 mt-1 rounded-md text-muted-foreground hover:bg-secondary sm:hover:text-foreground transition-all active:scale-95 disabled:opacity-50"
            title="Refresh Data"
          >
            <RefreshCw size={20} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
        <p className="text-muted-foreground text-sm mt-1">Review your trade logs, performance, and insights.</p></div>
        <div className="flex gap-3">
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
             {filterType !== "all" && <div className="text-sm text-muted-foreground/70">Try clearing your filters or selecting a different date range.</div>}
             {filterType === "all" && <div className="text-sm text-muted-foreground/70">Start logging your trades to see them here.</div>}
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
                {groupedTrades[dateStr].map((trade: any) => (
                  <div key={trade.id} id={`trade-${trade.id}`} className={`rounded-xl border border-border bg-card p-5 transition-all duration-200 shadow-sm ${expandedId === trade.id ? 'ring-1 ring-border shadow-md' : 'sm:hover:shadow-md'}`}>
                    <div className="flex gap-4 cursor-pointer" onClick={() => toggle(trade.id)}>
                      <div className={`w-16 h-16 rounded-xl flex items-center justify-center shrink-0 border ${Number(trade.realizedPnl) >= 0 ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500' : 'bg-rose-500/10 border-rose-500/20 text-rose-500'}`}>
                        {Number(trade.realizedPnl) >= 0 ? <TrendingUp size={24} /> : <TrendingDown size={24} />}
                      </div>
                      
                      <div className="flex-1 min-w-0 flex flex-col justify-center">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-lg font-bold text-foreground">{trade.symbol}</span>
                          <Badge size="sm" color={trade.side === 'LONG' ? 'indigo' : 'orange'} className="bg-secondary">
                            {trade.side}
                          </Badge>
                        </div>
                        <p className={`text-sm text-muted-foreground leading-relaxed ${expandedId === trade.id ? '' : 'line-clamp-2'}`}>
                          {trade.aiAnalysis || `Trade ${trade.entryPrice ? `executed at $${trade.entryPrice}` : 'executed'} and exited at ${trade.exitPrice ? `$${trade.exitPrice}` : 'Open'}. Net PnL: ${Number(trade.realizedPnl) >= 0 ? '+' : ''}$${Math.abs(Number(trade.realizedPnl)).toFixed(2)}`}
                        </p>
                      </div>
                      
                      <div className="flex flex-col items-end justify-center shrink-0">
                        <span className={`text-lg font-bold ${Number(trade.realizedPnl) >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                          {Number(trade.realizedPnl) >= 0 ? '+' : '-'}${Math.abs(Number(trade.realizedPnl)).toFixed(2)}
                        </span>
                        <button className="text-muted-foreground sm:hover:text-foreground pt-2 transition-colors">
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
                            
                            <ExpandedTradeDetails trade={trade} />
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                ))}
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





