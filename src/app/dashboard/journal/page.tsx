'use client';
import { useState, useEffect, useCallback, useMemo, useRef, Suspense } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { formatCompactNumber } from "@/lib/utils";
import { BlurGlideMenu } from "@/components/microkit/blur-glide-menu";
import { Filter, Calendar, BookOpen, Trash2, FileText, ChevronDown, ChevronUp, TrendingUp, TrendingDown, Edit, RefreshCw, Zap, ShieldCheck, ShieldAlert, Check, AlertTriangle, Image as ImageIcon, ExternalLink, X, FileSpreadsheet, Hash, Lock, PlayCircle, CheckSquare, ArrowRightLeft, Download } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/base/buttons/button";
import { Badge } from "@/components/base/badges/badges";
import dynamic from "next/dynamic";
import { exportTradesToCsv } from "@/lib/csv-export";
import { isBrokerVerifiedTrade } from "@/lib/verification/integrity-service";

const LogTradeModal = dynamic(
  () => import("@/components/log-trade-modal").then((mod) => mod.LogTradeModal),
  { ssr: false }
);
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
import { TradeCardItem } from "./trade-card-item";
import { MobileBottomSheet } from "@/components/mobile/mobile-bottom-sheet";
const TradeScreenshotModal = dynamic(
  () => import("@/components/trade-screenshot-modal").then((mod) => mod.TradeScreenshotModal),
  { ssr: false }
);
import { 
  AVAILABLE_ACCOUNTS, 
  filterTradesByAccount, 
  getTradeAccountCategory,
  getAccountName,
  getUserProfiles,
} from "@/lib/trade-accounts";
import { MobileDropdown } from "@/components/mobile/mobile-selectors";
import { useExchangeRate } from "@/lib/exchange-rate";
import { addNotification } from "@/lib/notifications";
import { 
  dedupedFetch, 
  reconcileTrades, 
  invalidateClientCache,
  getTradesFromMemory,
  setTradesInMemory,
  clearTradesMemory,
  removeTradesFromCache,
  shiftTradesInCache,
  upsertTradeInCache,
  hasUserChangePending,
  clearUserChangePending,
  markUserChangePending,
  isPageDataStale,
  markPageDataSynced,
  isBrowserReload,
  DB_SYNC_INTERVAL_MS,
  getStoredTrades,
  setStoredTrades,
  clearStoredTrades,
} from "@/lib/client-cache";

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
  
  const [mounted, setMounted] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(tradeParam);
  const [targetedTradeId, setTargetedTradeId] = useState<string | null>(tradeParam);
  const [tradeToEdit, setTradeToEdit] = useState<any | null>(null);
  const [tradeToDelete, setTradeToDelete] = useState<string | null>(null);
  const [trades, setTrades] = useState<any[]>([]);
  const tradesRef = useRef<any[]>([]);
  const hasScrolledRef = useRef<string | null>(null);
  const [viewingScreenshotTrade, setViewingScreenshotTrade] = useState<any | null>(null);
  const [activeAccountId, setActiveAccountId] = useState<string>("profile_1");
  const [filterType, setFilterType] = useState("all");
  const [customStartDate, setCustomStartDate] = useState<string>("");
  const [customEndDate, setCustomEndDate] = useState<string>("");
  const [verificationFilter, setVerificationFilter] = useState<"all" | "verified" | "unverified" | "anomalies">("all");
  const [displayCurrency, setDisplayCurrency] = useState<"ORIGINAL" | "USD" | "INR">("ORIGINAL");
  const [loading, setLoading] = useState<boolean>(true);
  const [isBatchImporting, setIsBatchImporting] = useState<boolean>(false);
  const [isAccountSwitching, setIsAccountSwitching] = useState<boolean>(false);
  const accountSwitchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Batch trade selection & deletion state
  const [selectedTradeIds, setSelectedTradeIds] = useState<Set<string>>(new Set());
  const [isBatchMode, setIsBatchMode] = useState<boolean>(false);
  const [isBatchDeleteModalOpen, setIsBatchDeleteModalOpen] = useState<boolean>(false);
  const [isBatchDeleting, setIsBatchDeleting] = useState<boolean>(false);
  const [isBatchMoveModalOpen, setIsBatchMoveModalOpen] = useState<boolean>(false);
  const [isBatchMoving, setIsBatchMoving] = useState<boolean>(false);
  const [selectedTargetAccountForMove, setSelectedTargetAccountForMove] = useState<string>("profile_1");

  const { rate: liveRate } = useExchangeRate();
  const USD_TO_INR = liveRate || 86.5;

  // When trade param changes or trades are loaded, ensure the trade is visible, account is switched, and trade is precisely centered/anchored
  useEffect(() => {
    if (!tradeParam) {
      hasScrolledRef.current = null;
      return;
    }

    // 1. Reset filters so the targeted trade is guaranteed to be in filteredTrades
    setFilterType("all");
    setCustomStartDate("");
    setCustomEndDate("");
    setVerificationFilter("all");
    setExpandedId(tradeParam);
    setTargetedTradeId(tradeParam);

    // 2. Synchronize account if targetAccount passed in query or found in trades list
    const targetAccount = searchParams.get('account');
    if (targetAccount && (targetAccount === 'profile_1' || targetAccount === 'profile_2' || targetAccount === 'profile_3')) {
      setActiveAccountId(targetAccount);
      if (typeof window !== 'undefined') {
        localStorage.setItem('tradinglekha_active_account', targetAccount);
        window.dispatchEvent(new CustomEvent('accountChanged', { detail: { id: targetAccount } }));
      }
    } else if (trades.length > 0) {
      const found = trades.find((t: any) => t.id === tradeParam);
      if (found) {
        const cat = getTradeAccountCategory(found);
        if (cat && (cat === 'profile_1' || cat === 'profile_2' || cat === 'profile_3')) {
          setActiveAccountId(cat);
          if (typeof window !== 'undefined') {
            localStorage.setItem('tradinglekha_active_account', cat);
            window.dispatchEvent(new CustomEvent('accountChanged', { detail: { id: cat } }));
          }
        } else if (cat) {
          setActiveAccountId(cat);
        } else {
          setActiveAccountId("all");
        }
      }
    }

    // 3. Wait until trades are loaded; visibleTrades synchronously includes up to targetIdx + 30
    if (trades.length === 0) return;

    const targetIdx = trades.findIndex((t: any) => t.id === tradeParam);
    if (targetIdx < 0) return;
    setVisibleCount((prev) => Math.max(prev, targetIdx + 30));

    // Guard: only execute precision scroll once per trade target to avoid jumping when trades state re-renders
    if (hasScrolledRef.current === tradeParam) return;

    // 4. Smooth Scroll to Target Trade & Dynamic Centering across all screens
    let isCancelled = false;
    let pollInterval: NodeJS.Timeout | null = null;
    let settleTimer: NodeJS.Timeout | null = null;

    let attempts = 0;
    const maxAttempts = 35; // 35 * 40ms = 1400ms max polling for initial DOM mount

    pollInterval = setInterval(() => {
      if (isCancelled) {
        if (pollInterval) clearInterval(pollInterval);
        return;
      }
      attempts++;
      const el = document.getElementById(`trade-${tradeParam}`);
      if (el) {
        if (pollInterval) clearInterval(pollInterval);
        hasScrolledRef.current = tradeParam;

        // Center card smoothly in viewport so it is prominent and never lost beneath headers
        el.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });

        // Gentle follow-up check after Framer Motion card expansion settles (280ms)
        settleTimer = setTimeout(() => {
          if (!isCancelled) {
            const freshEl = document.getElementById(`trade-${tradeParam}`);
            if (freshEl) {
              freshEl.scrollIntoView({
                behavior: 'smooth',
                block: 'center',
              });
            }
          }
        }, 280);
      } else if (attempts >= maxAttempts) {
        if (pollInterval) clearInterval(pollInterval);
      }
    }, 40);

    return () => {
      isCancelled = true;
      if (pollInterval) clearInterval(pollInterval);
      if (settleTimer) clearTimeout(settleTimer);
    };
  }, [tradeParam, searchParams, trades]);

  // Hide mobile floating action button whenever items are selected or any trade sheet/modal is active
  useEffect(() => {
    const isSelectingOrActive =
      selectedTradeIds.size > 0 ||
      Boolean(expandedId) ||
      Boolean(tradeToEdit) ||
      Boolean(tradeToDelete) ||
      Boolean(viewingScreenshotTrade) ||
      isBatchDeleteModalOpen ||
      isBatchMoveModalOpen;

    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("hideFloatingActionButton", {
          detail: { hide: isSelectingOrActive },
        })
      );
    }

    return () => {
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("hideFloatingActionButton", {
            detail: { hide: false },
          })
        );
      }
    };
  }, [
    selectedTradeIds.size,
    expandedId,
    tradeToEdit,
    tradeToDelete,
    viewingScreenshotTrade,
    isBatchDeleteModalOpen,
  ]);

  const [isRefreshing, setIsRefreshing] = useState(false);
  const lastFetchedRef = useRef<number>(Date.now());
  const AUTO_REFRESH_INTERVAL = DB_SYNC_INTERVAL_MS; // 2 minutes (120,000ms) background sync

  const fetchTradesFromDB = async (force: boolean | "initial" = false) => {
    const isForce = force === true;
    const isStale = isPageDataStale("journal");
    lastFetchedRef.current = Date.now();
    if (isForce) {
      setIsRefreshing(true);
      invalidateClientCache(["trades", "journal"]);
      clearTradesMemory();
      try {
        clearStoredTrades();
      } catch {}
    }

    // Only show loading state if there are ZERO trades in memory or cache
    if (tradesRef.current.length === 0 && !isForce) {
      setLoading(true);
    }

    try {
      const data = await dedupedFetch<any[]>('/api/trades', { 
        tags: ["trades"],
        forceRefresh: isForce || isStale,
        cacheTtlMs: DB_SYNC_INTERVAL_MS,
      });
      if (Array.isArray(data)) {
        clearUserChangePending();
        markPageDataSynced("journal");
        setTrades((current) => {
          const { items, changed } = reconcileTrades(current, data);
          tradesRef.current = items;
          setTradesInMemory(items);
          if (!changed && !isForce && !isStale) return current;
          try {
            setStoredTrades(items);
            
          } catch {}
          return items;
        });
      }
    } catch (error) {
      console.error("Failed to fetch trades", error);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    setMounted(true);

    // Sync Active Portfolio (do not overwrite when deep-linking to a specific trade)
    const cachedAcc = localStorage.getItem('tradinglekha_active_account');
    if (cachedAcc && !tradeParam) setActiveAccountId(cachedAcc);

    // 1. Instant Cache Hydration: RAM memory first (0.001ms), then localStorage (0.5ms)
    let initialTrades: any[] = [];
    try {
      const memTrades = getTradesFromMemory();
      if (memTrades && memTrades.length > 0) {
        initialTrades = memTrades;
      } else {
        const cached = getStoredTrades(); if (cached && cached.length > 0) { initialTrades = cached; setTradesInMemory(cached); }
      }
    } catch {}

    if (initialTrades.length > 0) {
      tradesRef.current = initialTrades;
      setTrades(initialTrades);
      setLoading(false); // Instantly render cached trades at 0.0ms!
      // Silent SWR background revalidation if reloaded or user mutations occurred
      if (isBrowserReload() || hasUserChangePending() || isPageDataStale("journal")) {
        fetchTradesFromDB(false);
      }
    } else {
      setLoading(true);
      fetchTradesFromDB(false);
    }

    // Multi-Device Instant Sync: silent 304 ETag revalidation when switching tabs or focusing window
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' || document.hasFocus()) {
        const timeSinceLastFetch = Date.now() - lastFetchedRef.current;
        if (hasUserChangePending() || isPageDataStale("journal") || timeSinceLastFetch >= DB_SYNC_INTERVAL_MS) {
          fetchTradesFromDB(false);
        }
      }
    };

    // 2-Minute Smart Auto-Refresh: Only queries DB if user changes occurred or cache expired
    const autoRefreshTimer = setInterval(() => {
      const timeSinceLastFetch = Date.now() - lastFetchedRef.current;
      if (hasUserChangePending() || isPageDataStale("journal") || timeSinceLastFetch >= DB_SYNC_INTERVAL_MS) {
        fetchTradesFromDB(false);
      }
    }, DB_SYNC_INTERVAL_MS);
    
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
        tradesRef.current = newTrades;
        setTradesInMemory(newTrades);
        setStoredTrades(newTrades);
        return newTrades;
      });
    };

    const onGlobalTradeConfirmed = (e: any) => {
      setTrades(prev => {
        let newTrades = [...prev];
        const { tempId, dbTrade } = e.detail;
        const confirmed = { ...dbTrade, isOptimistic: false };
        const idx = newTrades.findIndex(t => t.id === tempId || t.id === dbTrade.id);
        if (idx !== -1) {
          newTrades[idx] = { ...newTrades[idx], ...confirmed };
        } else {
          newTrades = [confirmed, ...newTrades];
        }
        tradesRef.current = newTrades;
        setTradesInMemory(newTrades);
        setStoredTrades(newTrades);
        return newTrades;
      });
    };

    const onAccountChanged = (e: any) => {
      if (e.detail?.id) {
        setIsAccountSwitching(true);
        setActiveAccountId(e.detail.id);
        setSelectedTradeIds(new Set());
        setIsBatchMode(false);
        setExpandedId(null);
        if (accountSwitchTimerRef.current) clearTimeout(accountSwitchTimerRef.current);
        accountSwitchTimerRef.current = setTimeout(() => {
          setIsAccountSwitching(false);
        }, 180);
      }
    };

    // Optimistic batch injection: 0ms instant display of imported CSV trades
    const onBatchLogged = (e: any) => {
      if (e?.detail?.trades && Array.isArray(e.detail.trades)) {
        setTrades((current) => {
          const existingIds = new Set(current.map((t: any) => t.id));
          const newItems = e.detail.trades.filter((t: any) => !existingIds.has(t.id));
          const combined = [...newItems, ...current];
          tradesRef.current = combined;
          setTradesInMemory(combined);
          try {
            setStoredTrades(combined);
            
          } catch {}
          return combined;
        });
      } else {
        fetchTradesFromDB(false);
      }
    };

    const onBatchLoggingStart = () => {
      setIsBatchImporting(true);
    };

    const onBatchLoggingEnd = () => {
      setIsBatchImporting(false);
    };

    const onBatchConfirmed = (e: any) => {
      if (e?.detail?.confirmedTrades && Array.isArray(e.detail.confirmedTrades)) {
        const tempIdSet = new Set(e.detail.tempIds || []);
        const confirmedList: any[] = e.detail.confirmedTrades.map((c: any) => ({ ...c, isOptimistic: false }));
        setTrades((current) => {
          // 1. Remove any temporary optimistic IDs from this batch
          const withoutTemp = current.filter((t: any) => !tempIdSet.has(t.id));
          // 2. Prepend confirmed trades while strictly preserving all existing journal records
          const confirmedIds = new Set(confirmedList.map((c: any) => c.id));
          const preserved = withoutTemp.filter((t: any) => !confirmedIds.has(t.id));
          const combined = [...confirmedList, ...preserved];
          tradesRef.current = combined;
          setTradesInMemory(combined);
          try {
            setStoredTrades(combined);
          } catch {}
          return combined;
        });
      }
      setIsBatchImporting(false);
    };

    const onBatchFailed = (e: any) => {
      if (e?.detail?.tempIds && Array.isArray(e.detail.tempIds)) {
        const failedIds = new Set(e.detail.tempIds);
        setTrades((current) => {
          const reverted = current.filter((t: any) => !failedIds.has(t.id));
          try {
            setStoredTrades(reverted);
          } catch {}
          return reverted;
        });
      }
    };

    const onTradeDeleted = (e: any) => {
      const delId = e?.detail?.id;
      if (delId) {
        setTrades((current) => {
          const next = current.filter((t) => t.id !== delId);
          tradesRef.current = next;
          return next;
        });
      }
    };

    const onTradesBatchDeleted = (e: any) => {
      const ids = e?.detail?.ids;
      if (Array.isArray(ids) && ids.length > 0) {
        const idSet = new Set(ids);
        setTrades((current) => {
          const next = current.filter((t) => !idSet.has(t.id));
          tradesRef.current = next;
          return next;
        });
      }
    };

    const onTradesBatchMoved = (e: any) => {
      const { ids, targetCategory, targetAccountName } = e?.detail || {};
      if (Array.isArray(ids) && ids.length > 0 && targetCategory) {
        const idSet = new Set(ids);
        setTrades((current) => {
          const next = current.map((t) => {
            if (!idSet.has(t.id)) return t;
            const accName = targetAccountName || t.accountName || targetCategory;
            return {
              ...t,
              accountCategory: targetCategory,
              accountCategorySlot: targetCategory,
              accountId: targetCategory,
              accountName: accName,
              account: { id: targetCategory, name: accName },
              tradeMetadata: {
                ...(typeof t.tradeMetadata === "object" && t.tradeMetadata !== null ? t.tradeMetadata : {}),
                accountCategory: targetCategory,
                accountId: targetCategory,
                accountName: accName,
              },
            };
          });
          tradesRef.current = next;
          return next;
        });
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleVisibilityChange);
    window.addEventListener('remoteTradesChanged', handleVisibilityChange);
    window.addEventListener('tradeSaved', onGlobalTradeSaved);
    window.addEventListener('tradeDeleted', onTradeDeleted);
    window.addEventListener('tradesBatchDeleted', onTradesBatchDeleted);
    window.addEventListener('tradesBatchMoved', onTradesBatchMoved);
    window.addEventListener('tradesBatchLoggingStart', onBatchLoggingStart);
    window.addEventListener('tradesBatchLoggingEnd', onBatchLoggingEnd);
    window.addEventListener('tradesBatchLogged', onBatchLogged);
    window.addEventListener('tradesBatchConfirmed', onBatchConfirmed);
    window.addEventListener('tradesBatchFailed', onBatchFailed);
    window.addEventListener('tradeConfirmed', onGlobalTradeConfirmed);
    window.addEventListener('accountChanged', onAccountChanged);
    
    return () => {
      clearInterval(autoRefreshTimer);
      if (accountSwitchTimerRef.current) clearTimeout(accountSwitchTimerRef.current);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleVisibilityChange);
      window.removeEventListener('remoteTradesChanged', handleVisibilityChange);
      window.removeEventListener('tradeSaved', onGlobalTradeSaved);
      window.removeEventListener('tradeDeleted', onTradeDeleted);
      window.removeEventListener('tradesBatchDeleted', onTradesBatchDeleted);
      window.removeEventListener('tradesBatchMoved', onTradesBatchMoved);
      window.removeEventListener('tradesBatchLoggingStart', onBatchLoggingStart);
      window.removeEventListener('tradesBatchLoggingEnd', onBatchLoggingEnd);
      window.removeEventListener('tradesBatchLogged', onBatchLogged);
      window.removeEventListener('tradesBatchConfirmed', onBatchConfirmed);
      window.removeEventListener('tradesBatchFailed', onBatchFailed);
      window.removeEventListener('tradeConfirmed', onGlobalTradeConfirmed);
      window.removeEventListener('accountChanged', onAccountChanged);
    };
  }, []);

  const [isSyncingBroker, setIsSyncingBroker] = useState(false);

  const handleSyncBroker = async () => {
    setIsSyncingBroker(true);
    try {
      const res = await fetch("/api/brokers/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accountId: activeAccountId }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        if (data.hasConnectedBroker === false) {
          toast.info("No Broker Connected", {
            description: "Go to Settings -> Brokers to link your Dhan, Zerodha, or MetaTrader account.",
          });
        } else {
          toast.error("Broker Sync Notice", {
            description: data.error || data.message || "Failed to sync broker trades.",
          });
        }
        return;
      }

      if (data.totalImported > 0) {
        toast.success("Broker Sync Complete", {
          description: `Successfully imported ${data.totalImported} new trade(s) from your last sync!`,
        });
        invalidateClientCache(["trades", "journal", "dashboard", "analytics"]);
        await fetchTradesFromDB(true);
      } else {
        toast.info("Trade Log Up to Date", {
          description: data.message || "All trades from your broker are already synced.",
        });
      }
    } catch (err: any) {
      console.error("Broker sync failed:", err);
      toast.error("Broker Sync Error", { description: err.message || "Could not reach broker API." });
    } finally {
      setIsSyncingBroker(false);
    }
  };

  const handleDeleteTrade = async (id: string) => {
    const tradeToRemove = tradesRef.current.find(t => t.id === id);

    // 1. Immediately register tombstone to prevent resurrection from in-flight calls
    removeTradesFromCache([id]);

    // 2. Instant Optimistic Removal (0ms UI latency)
    setTrades(prev => {
      const next = prev.filter(t => t.id !== id);
      tradesRef.current = next;
      setTradesInMemory(next);
      return next;
    });

    if (expandedId === id) setExpandedId(null);
    setSelectedTradeIds(prev => {
      if (prev.has(id)) {
        const next = new Set(prev);
        next.delete(id);
        return next;
      }
      return prev;
    });

    try {
      const parsed = getStoredTrades();
      if (parsed) {
        const filtered = parsed.filter((t: any) => t.id !== id);
        setStoredTrades(filtered);
      }
    } catch {}

    invalidateClientCache(["trades", "journal", "dashboard", "analytics", "leaderboard"]);

    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("tradeDeleted", { detail: { id } }));
      window.dispatchEvent(new CustomEvent("tradesBatchDeleted", { detail: { ids: [id] } }));
    }

    // 3. Instant Real Notification & Toast
    const sym = tradeToRemove?.symbol ? `${tradeToRemove.symbol}` : "Trade";
    addNotification({
      type: "trade_deleted",
      title: "Trade Deleted",
      message: `${sym} ${tradeToRemove?.side ? `(${tradeToRemove.side})` : ""} was removed from journal.`,
      meta: { tradeId: id },
    });

    toast.success("Trade deleted successfully");

    // 4. Background Database Sync (fire-and-forget, non-blocking)
    if (!id.startsWith("temp-")) {
      fetch(`/api/trades/${id}`, {
        method: 'DELETE',
      }).catch((e) => {
        console.error("Error deleting trade from backend:", e);
      });
    }
  };

  // Execute Batch Trade Deletion with Optimistic UI Update and Rollback
  const handleExecuteBatchDelete = async () => {
    if (selectedTradeIds.size === 0) return;
    const idsToDelete = Array.from(selectedTradeIds);
    setIsBatchDeleting(true);

    const previousTrades = [...trades];
    const remainingTrades = trades.filter((t) => !selectedTradeIds.has(t.id));

    // 1. Immediately register tombstones to prevent resurrection
    removeTradesFromCache(idsToDelete);

    // 2. Optimistic removal (instant 0ms feedback for user)
    setTrades(remainingTrades);
    tradesRef.current = remainingTrades;
    setTradesInMemory(remainingTrades);

    if (expandedId && selectedTradeIds.has(expandedId)) {
      setExpandedId(null);
    }

    try {
      const parsed = getStoredTrades();
      if (parsed) {
        const filtered = parsed.filter((t: any) => !selectedTradeIds.has(t.id));
        setStoredTrades(filtered);
      }
    } catch (err) {
      console.error("Local storage batch sync error:", err);
    }

    // Dismiss modal and reset selection
    setIsBatchDeleteModalOpen(false);
    setSelectedTradeIds(new Set());
    setIsBatchMode(false);

    // Filter out temporary optimistic IDs (not stored on DB)
    const dbIds = idsToDelete.filter((id) => !id.startsWith("temp-"));

    // Real Notification & Feedback
    addNotification({
      type: "trade_deleted",
      title: "Trades Deleted",
      message: `Successfully removed ${idsToDelete.length} trade(s) from journal.`,
      meta: { count: idsToDelete.length },
    });

    if (dbIds.length === 0) {
      toast.success(`Removed ${idsToDelete.length} pending trade(s)`);
      setIsBatchDeleting(false);
      return;
    }

    try {
      const res = await fetch("/api/trades", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tradeIds: dbIds }),
      });

      if (res.ok || res.status === 404) {
        const data = await res.json().catch(() => ({}));
        toast.success(`Successfully deleted ${data.count || idsToDelete.length} trades`);
        invalidateClientCache(["trades", "journal", "dashboard", "analytics", "leaderboard"]);
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("tradesBatchDeleted", { detail: { ids: idsToDelete } }));
        }
      } else {
        const errData = await res.json().catch(() => ({}));
        // Revert state if backend returned error
        setTrades(previousTrades);
        tradesRef.current = previousTrades;
        setTradesInMemory(previousTrades);
        setStoredTrades(previousTrades);
        toast.error(errData.error || "Failed to delete trades. Changes reverted.");
      }
    } catch (err: any) {
      console.error("Batch delete network error:", err);
      // Revert state if network failure occurs
      setTrades(previousTrades);
      tradesRef.current = previousTrades;
      setTradesInMemory(previousTrades);
      setStoredTrades(previousTrades);
      toast.error("Network error deleting trades. Changes reverted.");
    } finally {
      setIsBatchDeleting(false);
    }
  };

  const handleExecuteBatchMoveAccount = async (targetCategory: string) => {
    if (selectedTradeIds.size === 0 || isBatchMoving) return;
    setIsBatchMoving(true);

    const idsToMove = Array.from(selectedTradeIds);
    const previousTrades = [...tradesRef.current];
    const targetAccountName = getAccountName(targetCategory);

    // 1. Instant Optimistic Update (0ms latency feedback)
    const updatedTrades = previousTrades.map((t) => {
      if (!selectedTradeIds.has(t.id)) return t;
      return {
        ...t,
        accountCategory: targetCategory,
        accountCategorySlot: targetCategory,
        accountId: targetCategory,
        accountName: targetAccountName,
        account: { id: targetCategory, name: targetAccountName },
        tradeMetadata: {
          ...(typeof t.tradeMetadata === "object" && t.tradeMetadata !== null ? t.tradeMetadata : {}),
          accountCategory: targetCategory,
          accountId: targetCategory,
          accountName: targetAccountName,
        },
      };
    });

    tradesRef.current = updatedTrades;
    setTradesInMemory(updatedTrades);
    setTrades(updatedTrades);

    // Synchronously mutate across all in-memory, session, and local storage caches (<1s)
    shiftTradesInCache(idsToMove, targetCategory, targetAccountName);

    try {
      setStoredTrades(updatedTrades);
      
    } catch (err) {
      console.error("Local storage batch move sync error:", err);
    }

    setIsBatchMoveModalOpen(false);
    setSelectedTradeIds(new Set());
    setIsBatchMode(false);

    addNotification({
      type: "trade_shifted",
      title: "Trades Shifted",
      message: `Shifted ${idsToMove.length} trade(s) to ${targetAccountName}.`,
      meta: { count: idsToMove.length, targetAccountName },
    });

    toast.success(`Shifted ${idsToMove.length} trade(s) to ${targetAccountName}`);
    invalidateClientCache(["trades", "journal", "dashboard", "analytics", "leaderboard"]);

    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("tradesBatchMoved", {
          detail: { ids: idsToMove, targetCategory, targetAccountName },
        })
      );
    }

    // 2. Background Database Sync
    const dbIds = idsToMove.filter((id) => !id.startsWith("temp-"));
    if (dbIds.length === 0) {
      setIsBatchMoving(false);
      return;
    }

    try {
      const res = await fetch("/api/trades", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tradeIds: dbIds, targetAccount: targetCategory }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        setTrades(previousTrades);
        tradesRef.current = previousTrades;
        setTradesInMemory(previousTrades);
        setStoredTrades(previousTrades);
        toast.error(errData.error || "Failed to shift trades. Changes reverted.");
      } else {
        // Notify all other pages that the DB write finished so they pull fresh stats on next visit
        markUserChangePending();
        invalidateClientCache(["trades", "journal", "dashboard", "analytics", "leaderboard"]);
      }
    } catch (err: any) {
      console.error("Batch move account network error:", err);
      setTrades(previousTrades);
      tradesRef.current = previousTrades;
      setTradesInMemory(previousTrades);
      setStoredTrades(previousTrades);
      toast.error("Network error shifting trades. Changes reverted.");
    } finally {
      setIsBatchMoving(false);
    }
  };

  const handleTradeSaved = (trade: any) => {
    upsertTradeInCache(trade);
    setTrades(prev => {
      let newTrades = [...prev];
      const idx = newTrades.findIndex(t => t.id === trade.id);
      if (idx !== -1) {
        newTrades[idx] = { ...newTrades[idx], ...trade };
      } else {
        newTrades = [trade, ...newTrades];
      }
      tradesRef.current = newTrades;
      setTradesInMemory(newTrades);
      setStoredTrades(newTrades);
      return newTrades;
    });
  };

  const toggle = useCallback((id: string) => {
    setExpandedId((prev) => {
      const next = prev === id ? null : id;
      if (next !== targetedTradeId) {
        setTargetedTradeId(null);
      }
      if (typeof window !== 'undefined') {
        const url = new URL(window.location.href);
        const currentUrlTrade = url.searchParams.get('trade') || url.searchParams.get('tradeId');
        if (currentUrlTrade && currentUrlTrade !== next) {
          url.searchParams.delete('trade');
          url.searchParams.delete('tradeId');
          window.history.replaceState({}, '', url.pathname + (url.search ? url.search : ''));
        }
      }
      return next;
    });
  }, [targetedTradeId]);

  const handleEditTrade = useCallback((trade: any) => {
    setTradeToEdit(trade);
  }, []);

  const handleRequestDelete = useCallback((id: string) => {
    setTradeToDelete(id);
  }, []);

  const handleOpenScreenshot = useCallback((trade: any) => {
    setViewingScreenshotTrade(trade);
  }, []);

  const selectedMobileTrade = useMemo(() => {
    if (!expandedId) return null;
    return trades.find((t: any) => t.id === expandedId) || null;
  }, [expandedId, trades]);

  const currentAccountLabel = mounted 
    ? getAccountName(activeAccountId) 
    : (activeAccountId === "all" || activeAccountId === "consolidated" ? "Consolidated View" : "Primary Account");

  // Progressive rendering batch size (keeps initial account mount instantaneous for 380+ trades)
  const BATCH_SIZE = 35;
  const [visibleCount, setVisibleCount] = useState<number>(BATCH_SIZE);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  // Reset pagination when switching accounts or changing filters
  useEffect(() => {
    setVisibleCount(BATCH_SIZE);
  }, [activeAccountId, filterType, verificationFilter, customStartDate, customEndDate]);

  // Memoized filter by active portfolio (0ms recalculation on expand/collapse) with deduplication protection
  const accountTrades = useMemo(() => {
    const seenIds = new Set<string>();
    const uniqueTrades = trades.filter((t) => {
      if (!t || !t.id) return false;
      if (seenIds.has(t.id)) return false;
      seenIds.add(t.id);
      return true;
    });
    return filterTradesByAccount(uniqueTrades, activeAccountId);
  }, [trades, activeAccountId]);

  // Memoized filter by criteria (win, loss, time window, verification status)
  const filteredTrades = useMemo(() => {
    let result = accountTrades;

    // 1. Performance / Timeframe filter
    if (filterType !== "all") {
      const now = new Date();
      const customStart = filterType === "custom" && customStartDate ? new Date(`${customStartDate}T00:00:00`) : null;
      const customEnd = filterType === "custom" && customEndDate ? new Date(`${customEndDate}T23:59:59.999`) : null;

      result = result.filter((trade: any) => {
        const tradeDate = new Date(trade.openedAt || trade.entryTime || trade.createdAt);
        if (filterType === "win") return Number(trade.realizedPnl) >= 0;
        if (filterType === "loss") return Number(trade.realizedPnl) < 0;
        if (filterType === "today") return tradeDate.toDateString() === now.toDateString();
        if (filterType === "week") {
          const diffTime = Math.abs(now.getTime() - tradeDate.getTime());
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
          return diffDays <= 7;
        }
        if (filterType === "month") return tradeDate.getMonth() === now.getMonth() && tradeDate.getFullYear() === now.getFullYear();
        if (filterType === "custom") {
          if (customStart && tradeDate < customStart) return false;
          if (customEnd && tradeDate > customEnd) return false;
          return true;
        }
        return true;
      });
    }

    // 2. Verification status filter
    if (verificationFilter !== "all") {
      result = result.filter((trade: any) => {
        const meta = trade.tradeMetadata && typeof trade.tradeMetadata === "object" ? trade.tradeMetadata : {};
        const isDirectBroker = isBrokerVerifiedTrade(trade);
        const isFlagged =
          meta.verificationStatus === "FLAGGED" ||
          meta.integrityCheck?.status === "FLAGGED";
        const isExplicitlyVerified =
          meta.verificationStatus === "VERIFIED" ||
          meta.integrityCheck?.status === "VERIFIED";

        if (verificationFilter === "verified") {
          return isDirectBroker || isExplicitlyVerified;
        }
        if (verificationFilter === "anomalies") {
          return isFlagged;
        }
        if (verificationFilter === "unverified") {
          return !isDirectBroker && !isExplicitlyVerified && !isFlagged;
        }
        return true;
      });
    }

    return result;
  }, [accountTrades, filterType, verificationFilter, customStartDate, customEndDate]);

  // Progressive subset (avoids mounting 388 heavy DOM nodes at once)
  const visibleTrades = useMemo(() => {
    if (filteredTrades.length <= visibleCount) return filteredTrades;
    // If targeted/expanded trade is beyond visibleCount, expand the slice up to it synchronously
    // so it renders in its true chronological position and never jumps after scrolling
    const activeTargetId = tradeParam || expandedId;
    if (activeTargetId) {
      const targetIdx = filteredTrades.findIndex((t: any) => t.id === activeTargetId);
      if (targetIdx >= visibleCount) {
        return filteredTrades.slice(0, targetIdx + 30);
      }
    }
    return filteredTrades.slice(0, visibleCount);
  }, [filteredTrades, visibleCount, expandedId, tradeParam]);

  // Group visible trades by date
  const groupedTrades = useMemo(() => {
    return visibleTrades.reduce((acc: any, trade: any) => {
      const date = new Date(trade.openedAt).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
      if (!acc[date]) acc[date] = [];
      acc[date].push(trade);
      return acc;
    }, {});
  }, [visibleTrades]);

  // Auto-load more trades as user scrolls down
  useEffect(() => {
    if (visibleCount >= filteredTrades.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((prev) => Math.min(prev + BATCH_SIZE, filteredTrades.length));
        }
      },
      { rootMargin: "400px" }
    );

    const el = sentinelRef.current;
    if (el) observer.observe(el);
    return () => {
      if (el) observer.unobserve(el);
    };
  }, [visibleCount, filteredTrades.length]);

  // Batch Selection Handlers
  const handleToggleSelectTrade = useCallback((id: string) => {
    setSelectedTradeIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
    setIsBatchMode(true);
  }, []);

  const handleSelectAllInView = useCallback(() => {
    const allIds = new Set<string>(filteredTrades.map((t: any) => t.id));
    setSelectedTradeIds(allIds);
    setIsBatchMode(true);
  }, [filteredTrades]);

  const handleClearSelection = useCallback(() => {
    setSelectedTradeIds(new Set());
    setIsBatchMode(false);
  }, []);

  const toggleSelectDay = useCallback((dayTrades: any[]) => {
    setSelectedTradeIds((prev) => {
      const next = new Set(prev);
      const dayIds = dayTrades.map((t) => t.id);
      const allSelected = dayIds.every((id) => next.has(id));
      if (allSelected) {
        dayIds.forEach((id) => next.delete(id));
      } else {
        dayIds.forEach((id) => next.add(id));
      }
      return next;
    });
    setIsBatchMode(true);
  }, []);

  // Clear batch selection on portfolio or filter switch
  useEffect(() => {
    setSelectedTradeIds(new Set());
  }, [activeAccountId, filterType, verificationFilter, customStartDate, customEndDate]);

  // Pressing Escape deselects all active items
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && selectedTradeIds.size > 0) {
        setSelectedTradeIds(new Set());
        setIsBatchMode(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedTradeIds.size]);

  // Handle CSV export of trades (exports selected trades in view, or all currently filtered trades)
  const handleExportCsv = useCallback(() => {
    if (selectedTradeIds.size > 0) {
      const selectedTrades = filteredTrades.filter((t: any) => selectedTradeIds.has(t.id));
      exportTradesToCsv(selectedTrades, {
        filenamePrefix: `Tradinglekha_Selected_Trades`,
      });
    } else {
      const accountSlug = currentAccountLabel.replace(/\s+/g, "_");
      const filterParts: string[] = [];
      if (filterType !== "all") {
        filterParts.push(
          filterType === "custom"
            ? `Custom_${customStartDate || "start"}_to_${customEndDate || "end"}`
            : filterType
        );
      }
      if (verificationFilter !== "all") {
        filterParts.push(verificationFilter);
      }
      const filterSuffix = filterParts.length > 0 ? `_${filterParts.join("_")}` : "";
      exportTradesToCsv(filteredTrades, {
        filenamePrefix: `Tradinglekha_${accountSlug}${filterSuffix}_Trades`,
      });
    }
  }, [selectedTradeIds, filteredTrades, currentAccountLabel, filterType, verificationFilter, customStartDate, customEndDate]);

  // Deep-link auto-export if ?export=csv parameter is provided
  useEffect(() => {
    if (searchParams.get('export') === 'csv' && filteredTrades.length > 0) {
      exportTradesToCsv(filteredTrades, {
        filenamePrefix: `Tradinglekha_${currentAccountLabel.replace(/\s+/g, "_")}_Trades`,
      });
    }
  }, [searchParams, filteredTrades, currentAccountLabel]);

  return (
    <div className="space-y-8 animate-in fade-in duration-300 pb-12 transition-all">
      
      {/* Header */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="shrink-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground whitespace-nowrap">Trade Logs</h1>
            <Link
              href="/dashboard/support?section=journal"
              title="Learn about Trade Logs, CSV imports & Broker Sync"
              aria-label="Trade Logs help"
              className="w-6 h-6 rounded-full border border-border bg-card flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors shrink-0"
            >
              <span className="text-[11px] font-bold">?</span>
            </Link>
            {/* Desktop Account Badge */}
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-secondary text-xs font-semibold border border-border whitespace-nowrap" suppressHydrationWarning>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span className="text-foreground" suppressHydrationWarning>
                {currentAccountLabel}
              </span>
              <span className="text-muted-foreground" suppressHydrationWarning>
                • {accountTrades.length}
              </span>
            </div>

            {/* Mobile Account Switcher (Clean Dropdown-only, no arrow buttons) */}
            <div className="flex sm:hidden">
              <MobileDropdown
                label={currentAccountLabel}
                icon={<span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />}
                headerTitle="Select Account"
                headerSubtitle="Switch active portfolio account"
                items={(getUserProfiles().length > 0 ? getUserProfiles() : AVAILABLE_ACCOUNTS).map((p: any) => ({
                  id: p.id,
                  label: p.name,
                  badge: `${trades.filter((t: any) => getTradeAccountCategory(t) === p.id).length}`,
                  isSelected: activeAccountId === p.id,
                  onSelect: () => {
                    setActiveAccountId(p.id);
                    localStorage.setItem('tradinglekha_active_account', p.id);
                    window.dispatchEvent(new CustomEvent('accountChanged', { detail: { id: p.id } }));
                  }
                }))}
              />
            </div>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row sm:flex-wrap xl:flex-nowrap sm:items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
          {/* Mobile Row 1 / Desktop inline: Currency + Filter + Status (matched to Row 2 button sizing) */}
          <div className="grid grid-cols-[1.25fr_1fr_1fr] sm:flex items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
            {/* Currency Switcher */}
            <div className="grid grid-cols-3 sm:flex items-center gap-0.5 bg-secondary/80 p-0.5 sm:p-1 rounded-lg sm:rounded-xl border border-border text-xs relative shrink-0 w-full sm:w-auto">
              {[
                { id: "ORIGINAL", label: "Native" },
                { id: "USD", label: "$" },
                { id: "INR", label: "₹" },
              ].map((curr) => {
                const isActive = displayCurrency === curr.id;
                return (
                  <button
                    key={curr.id}
                    type="button"
                    onClick={() => setDisplayCurrency(curr.id as any)}
                    className={`relative px-1.5 sm:px-2 py-1 rounded-md sm:rounded-lg font-semibold transition-colors cursor-pointer whitespace-nowrap text-center ${
                      isActive ? "text-foreground font-bold" : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="journal-currency-pill"
                        className="absolute inset-0 bg-card rounded-md sm:rounded-lg shadow-xs border border-border/50"
                        transition={{ type: "spring", stiffness: 450, damping: 32 }}
                      />
                    )}
                    <span className="relative z-10">{curr.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Performance & Time Filter Dropdown (Full button with label on mobile, compact on desktop) */}
            <div className="w-full sm:w-auto [&>button]:w-full sm:[&>button]:w-auto">
              <MobileDropdown
                hasActiveFilter={filterType !== "all"}
                trigger={
                  <span
                    className={`w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-all cursor-pointer whitespace-nowrap ${
                      filterType !== "all"
                        ? "bg-primary/10 border-primary/30 text-primary"
                        : "bg-secondary hover:bg-secondary/80 border-border text-foreground"
                    }`}
                  >
                    <Filter size={13} className="text-primary shrink-0" />
                    <span className="truncate">
                      {filterType === "all"
                        ? "Filter"
                        : filterType === "win"
                        ? "Winners"
                        : filterType === "loss"
                        ? "Losers"
                        : filterType === "today"
                        ? "Today"
                        : filterType === "week"
                        ? "Week"
                        : filterType === "month"
                        ? "Month"
                        : "Custom"}
                    </span>
                    {filterType !== "all" && (
                      <span className="px-1.5 py-0.2 rounded-full bg-primary/15 text-primary text-[10px] font-mono font-bold tabular-nums">
                        {filteredTrades.length}
                      </span>
                    )}
                    <ChevronDown size={12} className="text-muted-foreground shrink-0" />
                  </span>
                }
                headerTitle="Filter Trade Logs"
                headerSubtitle="Filter by performance, timeframe, or custom dates"
                items={[
                  { id: "all", label: "All Trades (Clear Filter)", isSelected: filterType === "all", onSelect: () => { setFilterType("all"); setCustomStartDate(""); setCustomEndDate(""); } },
                  { id: "win", label: "Winning Trades", isSelected: filterType === "win", icon: <TrendingUp size={14} className="text-emerald-500" />, onSelect: () => setFilterType("win") },
                  { id: "loss", label: "Losing Trades", isSelected: filterType === "loss", icon: <TrendingDown size={14} className="text-rose-500" />, onSelect: () => setFilterType("loss") },
                  { id: "today", label: "Today", isSelected: filterType === "today", onSelect: () => setFilterType("today") },
                  { id: "week", label: "This Week", isSelected: filterType === "week", onSelect: () => setFilterType("week") },
                  { id: "month", label: "This Month", isSelected: filterType === "month", onSelect: () => setFilterType("month") },
                  { id: "custom", label: "Custom Date Range...", isSelected: filterType === "custom", icon: <Calendar size={14} className="text-primary" />, onSelect: () => setFilterType("custom") },
                ]}
              />
            </div>

            {/* Verification Status Filter Dropdown */}
            <div className="w-full sm:w-auto [&>button]:w-full sm:[&>button]:w-auto">
              <MobileDropdown
                trigger={
                  <span
                    className={`w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-all cursor-pointer whitespace-nowrap ${
                      verificationFilter !== "all"
                        ? "bg-primary/10 border-primary/30 text-primary"
                        : "bg-secondary hover:bg-secondary/80 border-border text-foreground"
                    }`}
                  >
                    {verificationFilter === "verified" ? (
                      <ShieldCheck size={13} className="text-emerald-500 shrink-0" />
                    ) : verificationFilter === "anomalies" ? (
                      <AlertTriangle size={13} className="text-rose-500 shrink-0" />
                    ) : (
                      <ShieldCheck size={13} className="text-muted-foreground shrink-0" />
                    )}
                    <span className="truncate">
                      {verificationFilter === "all"
                        ? "Status"
                        : verificationFilter === "verified"
                        ? "Verified"
                        : verificationFilter === "unverified"
                        ? "Unverified"
                        : "Anomalies"}
                    </span>
                    {verificationFilter !== "all" && (
                      <span className="px-1.5 py-0.2 rounded-full bg-primary/15 text-primary text-[10px] font-mono font-bold tabular-nums">
                        {filteredTrades.length}
                      </span>
                    )}
                    <ChevronDown size={12} className="text-muted-foreground shrink-0" />
                  </span>
                }
                headerTitle="Verification Status"
                headerSubtitle="Filter by integrity check or broker sync"
                items={[
                  { id: "all", label: "All Statuses (Clear)", isSelected: verificationFilter === "all", onSelect: () => setVerificationFilter("all") },
                  { id: "verified", label: "Verified Only", icon: <ShieldCheck size={14} className="text-emerald-500" />, isSelected: verificationFilter === "verified", onSelect: () => setVerificationFilter("verified") },
                  { id: "unverified", label: "Unverified Only", icon: <ShieldCheck size={14} className="text-zinc-400" />, isSelected: verificationFilter === "unverified", onSelect: () => setVerificationFilter("unverified") },
                  { id: "anomalies", label: "Found Anomalies", icon: <AlertTriangle size={14} className="text-rose-500" />, isSelected: verificationFilter === "anomalies", onSelect: () => setVerificationFilter("anomalies") },
                ]}
              />
            </div>
          </div>

          {filterType === "custom" && (
            <div className="flex flex-wrap items-center gap-1.5 bg-secondary/80 px-2.5 py-1 rounded-lg border border-border text-xs animate-in fade-in">
              <span className="text-[10px] text-muted-foreground uppercase font-bold">From</span>
              <input
                type="date"
                aria-label="Filter start date"
                value={customStartDate}
                max={customEndDate || undefined}
                onChange={(e) => setCustomStartDate(e.target.value)}
                className="bg-transparent border-none text-foreground font-mono text-xs outline-none cursor-pointer"
              />
              <span className="text-[10px] text-muted-foreground uppercase font-bold">To</span>
              <input
                type="date"
                aria-label="Filter end date"
                value={customEndDate}
                min={customStartDate || undefined}
                onChange={(e) => setCustomEndDate(e.target.value)}
                className="bg-transparent border-none text-foreground font-mono text-xs outline-none cursor-pointer"
              />
              {(customStartDate || customEndDate) && (
                <button
                  type="button"
                  onClick={() => { setCustomStartDate(""); setCustomEndDate(""); }}
                  className="p-0.5 rounded hover:bg-background/60 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                  title="Clear custom dates"
                  aria-label="Clear custom dates"
                >
                  <X size={12} />
                </button>
              )}
            </div>
          )}

          {/* Mobile Row 2 / Desktop inline: Equal-width Select, Export, Sync Broker */}
          <div className="grid grid-cols-3 sm:flex items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
            {/* Batch Selection Mode Toggle */}
            <button
              type="button"
              onClick={() => {
                if (isBatchMode || selectedTradeIds.size > 0) {
                  handleClearSelection();
                } else {
                  setIsBatchMode(true);
                }
              }}
              className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${
                isBatchMode || selectedTradeIds.size > 0
                  ? "bg-primary/10 border-primary/30 text-primary hover:bg-primary/20"
                  : "bg-secondary hover:bg-secondary/80 border-border text-foreground"
              }`}
              title={isBatchMode || selectedTradeIds.size > 0 ? "Exit selection mode" : "Select multiple trades to delete in batches"}
            >
              <CheckSquare size={14} className={isBatchMode || selectedTradeIds.size > 0 ? "text-primary" : "text-muted-foreground"} />
              <span>{isBatchMode || selectedTradeIds.size > 0 ? "Done" : "Select"}</span>
            </button>

            {/* Export CSV Button */}
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filteredTrades.length === 0}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-border bg-secondary hover:bg-secondary/80 text-foreground transition-all shadow-xs disabled:opacity-50 cursor-pointer whitespace-nowrap"
              title={selectedTradeIds.size > 0 ? `Export ${selectedTradeIds.size} selected trades` : `Export ${filteredTrades.length} filtered trades to CSV`}
            >
              <Download size={14} className="text-emerald-500" />
              <span>{selectedTradeIds.size > 0 ? `Export (${selectedTradeIds.size})` : "Export"}</span>
            </button>

            <button
              type="button"
              disabled
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-border bg-secondary/60 text-muted-foreground opacity-75 cursor-not-allowed shadow-xs select-none whitespace-nowrap"
              title="Broker Direct Sync is currently locked / coming soon in automated broker integrations"
            >
              <Lock size={13} className="text-amber-500 shrink-0" />
              <span>Sync Broker</span>
            </button>
          </div>

          {/* Quick Header Delete Button when Items Selected */}
          {selectedTradeIds.size > 0 && (
            <button
              type="button"
              onClick={() => setIsBatchDeleteModalOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-rose-500 hover:bg-rose-600 text-white shadow-xs transition-all active:scale-95 cursor-pointer animate-in fade-in zoom-in-95 duration-150"
            >
              <Trash2 size={14} />
              <span>Delete ({selectedTradeIds.size})</span>
            </button>
          )}

          <button 
            onClick={() => fetchTradesFromDB(true)} 
            disabled={isRefreshing || loading}
            className="hidden sm:inline-flex items-center justify-center w-8 h-8 rounded-lg border border-border bg-secondary/70 text-muted-foreground hover:bg-secondary hover:text-foreground transition-all active:scale-95 disabled:opacity-50 cursor-pointer shrink-0"
            title="Refresh Data"
          >
            <RefreshCw size={15} className={isRefreshing ? "animate-spin text-emerald-500" : ""} />
          </button>

          <div className="hidden sm:block shrink-0">
            <LogTradeModal 
              onTradeSaved={handleTradeSaved}
              customTrigger={
                <Button size="sm" className="font-medium bg-primary text-primary-foreground sm:hover:bg-primary/90 whitespace-nowrap" iconLeading={<BookOpen size={15} />}>New Entry</Button>
              } 
            />
          </div>
        </div>
      </div>

      {/* Diary Entries List */}
      <div className="space-y-6 sm:space-y-10 transition-all duration-300 opacity-100">
        {(loading && trades.length === 0) || isBatchImporting || isAccountSwitching ? (
          <TradeSkeleton />
        ) : filteredTrades.length === 0 ? (
           <div className="flex flex-col items-center justify-center py-24 text-center">
             <div className="text-muted-foreground mb-2">No trade logs found.</div>
             {filterType !== "all" || verificationFilter !== "all" ? (
               <div className="text-sm text-muted-foreground/70">Try clearing your filters or selecting a different status.</div>
             ) : activeAccountId !== "all" ? (
               <div className="text-sm text-muted-foreground/70" suppressHydrationWarning>
                 No trades recorded for {currentAccountLabel}. Switch portfolios or log a trade for this account.
               </div>
             ) : (
               <div className="text-sm text-muted-foreground/70">Start logging your trades to see them here.</div>
             )}
           </div>
        ) : (
          Object.keys(groupedTrades).map(dateStr => {
            const dayTrades = groupedTrades[dateStr];
            const allDaySelected = dayTrades.length > 0 && dayTrades.every((t: any) => selectedTradeIds.has(t.id));
            const someDaySelected = dayTrades.some((t: any) => selectedTradeIds.has(t.id));

            return (
              <section key={dateStr} aria-label={`Entries for ${dateStr}`}>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    {(isBatchMode || selectedTradeIds.size > 0) && (
                      <button
                        type="button"
                        onClick={() => toggleSelectDay(dayTrades)}
                        className="p-1 rounded-md hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                        title={allDaySelected ? "Deselect all for this day" : "Select all for this day"}
                      >
                        <div
                          className={`w-4 h-4 rounded border flex items-center justify-center transition-all ${
                            allDaySelected
                              ? "bg-primary border-primary text-primary-foreground"
                              : someDaySelected
                              ? "border-primary bg-primary/20 text-primary"
                              : "border-border bg-secondary"
                          }`}
                        >
                          {allDaySelected ? (
                            <Check size={11} className="stroke-[3]" />
                          ) : someDaySelected ? (
                            <span className="w-2 h-0.5 bg-primary rounded-full" />
                          ) : null}
                        </div>
                      </button>
                    )}
                    <h2 className="text-lg font-medium text-foreground">{dateStr}</h2>
                    <Badge size="sm" color="gray" className="bg-secondary text-secondary-foreground">
                      {groupedTrades[dateStr].length} trades
                    </Badge>
                  </div>
                </div>

                <div className="space-y-4">
                  <AnimatePresence initial={false}>
                    {groupedTrades[dateStr].map((trade: any) => (
                      <TradeCardItem
                        key={trade.id}
                        trade={trade}
                        isExpanded={expandedId === trade.id}
                        isTargeted={targetedTradeId === trade.id}
                        onToggle={toggle}
                        onEdit={handleEditTrade}
                        onDelete={handleRequestDelete}
                        onOpenScreenshot={handleOpenScreenshot}
                        displayCurrency={displayCurrency}
                        USD_TO_INR={USD_TO_INR}
                        mounted={mounted}
                        isSelected={selectedTradeIds.has(trade.id)}
                        onSelectToggle={handleToggleSelectTrade}
                        isSelectionMode={isBatchMode || selectedTradeIds.size > 0}
                      />
                    ))}
                  </AnimatePresence>
                </div>
              </section>
            );
          })
        )}

        {/* Progressive Load Sentinel for Large Accounts (e.g. Binary Account with 380+ trades) */}
        {visibleCount < filteredTrades.length && (
          <div ref={sentinelRef} className="py-6 flex flex-col items-center justify-center gap-2">
            <p className="text-xs text-muted-foreground font-medium">
              Showing {Math.min(visibleCount, filteredTrades.length)} of {filteredTrades.length} trades
            </p>
            <button
              type="button"
              onClick={() => setVisibleCount((prev) => Math.min(prev + BATCH_SIZE, filteredTrades.length))}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-secondary hover:bg-secondary/80 text-foreground border border-border transition-all cursor-pointer shadow-2xs"
            >
              Load More Trades ({filteredTrades.length - visibleCount} remaining)
            </button>
          </div>
        )}
      </div>

      {/* Floating Batch Action Bar (Portaled to document.body so it stays inside the viewport on all screens) */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {selectedTradeIds.size > 0 && (
              <motion.div
                initial={{ y: 60, opacity: 0, scale: 0.95 }}
                animate={{ y: 0, opacity: 1, scale: 1 }}
                exit={{ y: 60, opacity: 0, scale: 0.95 }}
                transition={{ type: "spring", stiffness: 450, damping: 30 }}
                className="fixed bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-[90] flex items-center gap-2 sm:gap-3 px-3 py-1.5 sm:px-4 sm:py-2 bg-card/95 backdrop-blur-md border border-border/80 shadow-2xl rounded-full sm:rounded-2xl ring-1 ring-border/40 text-xs sm:text-sm max-w-[calc(100vw-1rem)] overflow-x-auto no-scrollbar"
              >
            {/* Selected Count Indicator (e.g. "3 selected") */}
            <div className="flex items-center gap-1.5 pr-2 sm:pr-2.5 border-r border-border shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse shrink-0" />
              <span className="font-semibold text-foreground text-xs sm:text-sm whitespace-nowrap">
                {selectedTradeIds.size} selected
              </span>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {/* Select All / Deselect Toggle */}
              {selectedTradeIds.size < filteredTrades.length ? (
                <button
                  type="button"
                  onClick={handleSelectAllInView}
                  className="px-2 py-1 text-[11px] sm:text-xs font-semibold rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span className="sm:hidden">All</span>
                  <span className="hidden sm:inline">Select all ({filteredTrades.length})</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleClearSelection}
                  className="px-2 py-1 text-[11px] sm:text-xs font-semibold rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span className="sm:hidden">Clear</span>
                  <span className="hidden sm:inline">Deselect all</span>
                </button>
              )}

              {/* Export Selected Trades to CSV */}
              <button
                type="button"
                onClick={handleExportCsv}
                aria-label={`Export ${selectedTradeIds.size} selected trades to CSV`}
                className="inline-flex items-center justify-center gap-1.5 h-7 sm:h-8 px-2.5 sm:px-3 text-xs font-semibold rounded-full sm:rounded-lg bg-secondary hover:bg-secondary/80 text-foreground border border-border shadow-xs transition-all active:scale-95 cursor-pointer shrink-0"
                title={`Export ${selectedTradeIds.size} selected trades to CSV`}
              >
                <Download size={13} className="shrink-0 text-emerald-500" />
                <span className="hidden sm:inline">Export CSV</span>
                <span className="sm:hidden">CSV</span>
              </button>

              {/* Shift Account Button */}
              <button
                type="button"
                onClick={() => {
                  if (activeAccountId === "profile_1") setSelectedTargetAccountForMove("profile_2");
                  else if (activeAccountId === "profile_2") setSelectedTargetAccountForMove("profile_1");
                  else setSelectedTargetAccountForMove("profile_1");
                  setIsBatchMoveModalOpen(true);
                }}
                aria-label={`Shift ${selectedTradeIds.size} selected trades to another account`}
                className="inline-flex items-center justify-center gap-1.5 h-7 sm:h-8 px-2.5 sm:px-3 text-xs font-semibold rounded-full sm:rounded-lg bg-secondary hover:bg-secondary/80 text-foreground border border-border shadow-xs transition-all active:scale-95 cursor-pointer shrink-0"
                title={`Shift ${selectedTradeIds.size} trades to another account`}
              >
                <ArrowRightLeft size={13} className="shrink-0 text-primary" />
                <span className="hidden sm:inline">Shift Account</span>
                <span className="sm:hidden">Shift</span>
              </button>

              {/* Delete Button (Mobile: Trash Icon Only; Desktop: Trash + Text) */}
              <button
                type="button"
                onClick={() => setIsBatchDeleteModalOpen(true)}
                aria-label={`Delete ${selectedTradeIds.size} selected trades`}
                className="inline-flex items-center justify-center gap-1.5 h-7 sm:h-8 w-7 sm:w-auto px-0 sm:px-3 text-xs font-bold rounded-full sm:rounded-lg bg-rose-500 hover:bg-rose-600 text-white shadow-xs transition-all active:scale-95 cursor-pointer shrink-0"
                title={`Delete ${selectedTradeIds.size} selected`}
              >
                <Trash2 size={13} className="shrink-0" />
                <span className="hidden sm:inline">Delete ({selectedTradeIds.size})</span>
              </button>

              {/* Close / Dismiss Cross Button */}
              <button
                type="button"
                onClick={handleClearSelection}
                className="w-6 h-6 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer shrink-0 active:scale-90"
                title="Deselect all and close"
                aria-label="Deselect all and close"
              >
                <X size={13} />
              </button>
            </div>
          </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* Batch Delete Confirmation Modal */}
      <AlertDialog open={isBatchDeleteModalOpen} onOpenChange={(open) => !isBatchDeleting && setIsBatchDeleteModalOpen(open)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-rose-500">
              <Trash2 size={18} />
              <span>Delete {selectedTradeIds.size} {selectedTradeIds.size === 1 ? "Trade" : "Trades"}</span>
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to permanently delete {selectedTradeIds.size} selected {selectedTradeIds.size === 1 ? "trade" : "trades"} from <span className="font-semibold text-foreground">{currentAccountLabel}</span>?
              <br /><br />
              This will remove the trade logs and recalculate your portfolio stats. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isBatchDeleting} onClick={() => setIsBatchDeleteModalOpen(false)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={isBatchDeleting}
              onClick={handleExecuteBatchDelete}
              className="bg-rose-500 text-white sm:hover:bg-rose-600 focus:ring-rose-500 disabled:opacity-50"
            >
              {isBatchDeleting ? "Deleting..." : `Delete ${selectedTradeIds.size} ${selectedTradeIds.size === 1 ? "Trade" : "Trades"}`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Batch Shift Account Modal */}
      <AlertDialog open={isBatchMoveModalOpen} onOpenChange={(open) => !isBatchMoving && setIsBatchMoveModalOpen(open)}>
        <AlertDialogContent className="sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-foreground">
              <ArrowRightLeft size={18} className="text-primary" />
              <span>Shift {selectedTradeIds.size} {selectedTradeIds.size === 1 ? "Trade" : "Trades"} to Another Account</span>
            </AlertDialogTitle>
            <AlertDialogDescription>
              Select the destination account to recategorize these {selectedTradeIds.size} selected trades. The account tag on each trade will update immediately.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="space-y-2 py-2">
            {(() => {
              let maxAllowed = 1;
              if (typeof window !== 'undefined') {
                const storedTier = localStorage.getItem('tradinglekha_tier');
                if (storedTier === 'premium' || document.cookie.includes('mock_tier=premium')) maxAllowed = 3;
                else if (storedTier === 'pro' || document.cookie.includes('mock_pro=true') || document.cookie.includes('mock_tier=pro')) maxAllowed = 2;
              }
              return getUserProfiles().slice(0, maxAllowed);
            })().map((profile) => {
              const isSelected = selectedTargetAccountForMove === profile.id;
              const isCurrentView = activeAccountId === profile.id;
              return (
                <div
                  key={profile.id}
                  onClick={() => setSelectedTargetAccountForMove(profile.id)}
                  className={`flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? "border-primary bg-primary/10 shadow-xs ring-1 ring-primary/30"
                      : "border-border hover:border-border/80 bg-card hover:bg-secondary/40"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-4 h-4 rounded-full border flex items-center justify-center transition-all ${
                        isSelected
                          ? "border-primary bg-primary"
                          : "border-muted-foreground/40"
                      }`}
                    >
                      {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-primary-foreground" />}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-foreground">
                          {profile.name}
                        </span>
                        {isCurrentView && (
                          <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                            Current View
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {profile.shortName || profile.id} • {profile.currency || "USD"}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-md border font-mono ${
                      profile.id === "profile_2"
                        ? "bg-blue-500/10 text-blue-500 border-blue-500/20"
                        : profile.id === "profile_3"
                        ? "bg-amber-500/10 text-amber-500 border-amber-500/20"
                        : "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                    }`}
                  >
                    {profile.id === "profile_2" ? "Account 2" : profile.id === "profile_3" ? "Account 3" : "Account 1"}
                  </span>
                </div>
              );
            })}
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={isBatchMoving} onClick={() => setIsBatchMoveModalOpen(false)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={isBatchMoving}
              onClick={() => handleExecuteBatchMoveAccount(selectedTargetAccountForMove)}
              className="bg-primary text-primary-foreground hover:bg-primary/90 focus:ring-primary disabled:opacity-50"
            >
              {isBatchMoving ? "Shifting..." : `Shift to ${getAccountName(selectedTargetAccountForMove)}`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Root Single Trade Delete Modal */}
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

      {/* Trade Screenshot Full-Screen Lightbox Portaled to Document Body with Scroll Lock */}
      {Boolean(viewingScreenshotTrade && viewingScreenshotTrade.screenshotUrl) && (
        <TradeScreenshotModal
          isOpen={true}
          onClose={() => setViewingScreenshotTrade(null)}
          imageUrl={viewingScreenshotTrade?.screenshotUrl}
          symbol={viewingScreenshotTrade?.symbol}
          side={viewingScreenshotTrade?.side}
          accountName={viewingScreenshotTrade?.accountName}
          pnl={viewingScreenshotTrade?.pnl ?? viewingScreenshotTrade?.realizedPnl}
          currency={viewingScreenshotTrade?.currency}
          tradeDate={viewingScreenshotTrade?.openedAt || viewingScreenshotTrade?.entryTime}
        />
      )}

      {/* Shared Edit Trade Modal Mounted On-Demand */}
      {tradeToEdit && (
        <LogTradeModal
          isOpen={true}
          onClose={() => setTradeToEdit(null)}
          existingTrade={tradeToEdit}
          onTradeSaved={(saved) => {
            setTradeToEdit(null);
            handleTradeSaved(saved);
          }}
        />
      )}

      {/* Mobile Full-Screen Bottom Sheet for Trade Details (Single Hoisted Instance for 60fps performance) */}
      <MobileBottomSheet
        isOpen={Boolean(selectedMobileTrade)}
        onClose={() => setExpandedId(null)}
        hideOnDesktopClass="sm:hidden"
        title={selectedMobileTrade ? `${selectedMobileTrade.symbol} (${selectedMobileTrade.side === "LONG" ? "Long" : "Short"})` : ""}
          description={
            selectedMobileTrade
              ? selectedMobileTrade.aiAnalysis ||
                `Trade ${selectedMobileTrade.entryPrice ? `@ ${selectedMobileTrade.currency === 'INR' ? '₹' : '$'}${selectedMobileTrade.entryPrice}` : ''} • Net PnL: ${Number(selectedMobileTrade.realizedPnl ?? selectedMobileTrade.pnl ?? 0) >= 0 ? "+" : ""}${Number(selectedMobileTrade.realizedPnl ?? selectedMobileTrade.pnl ?? 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
              : ""
          }
          maxHeight="max-h-[94dvh]"
          headerRight={
            selectedMobileTrade ? (
              <div className="flex items-center gap-1.5">
                <Button
                  color="secondary"
                  size="sm"
                  className="h-8 px-2.5 text-xs cursor-pointer"
                  iconLeading={<Edit size={13} />}
                  onClick={() => {
                    const t = selectedMobileTrade;
                    setExpandedId(null);
                    handleEditTrade(t);
                  }}
                >
                  Edit
                </Button>
                <Button
                  color="secondary-destructive"
                  size="sm"
                  className="h-8 px-2 text-xs text-rose-500 cursor-pointer"
                  iconLeading={<Trash2 size={13} />}
                  onClick={() => {
                    const id = selectedMobileTrade.id;
                    setExpandedId(null);
                    handleRequestDelete(id);
                  }}
                />
              </div>
            ) : null
          }
        >
          {selectedMobileTrade && (
            <div className="py-2 space-y-4">
              <ExpandedTradeDetails
                trade={selectedMobileTrade}
                onOpenScreenshot={() => handleOpenScreenshot(selectedMobileTrade)}
              />
            </div>
          )}
        </MobileBottomSheet>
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





