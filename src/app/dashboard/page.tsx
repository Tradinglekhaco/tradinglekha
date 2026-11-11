"use client";
import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  ChevronRight,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  TrendingUp,
  TrendingDown,
  Info,
  Calendar as CalendarIcon,
  PlayCircle,
  Zap,
  RefreshCw,
  BrainCircuit
} from "lucide-react";
import Link from "next/link";
import { MagicCard } from "@/components/ui/magic-card";
import { Tooltip, TooltipTrigger } from "@/components/lightswind/tooltip";
import { formatNumberSystem, formatCompactNumber } from "@/lib/utils";
import { BlurGlideHover } from "@/components/ui/blur-glide-hover";
import { AnimatedCounter } from "@/components/ui/animated-counter";
import { ScrollArea } from "@/components/ui/scroll-area";
import { motion, type Variants } from "framer-motion";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import { Gauge } from "@/components/charts/gauge";
import { format } from "date-fns";
import { EquityChart } from "@/components/equity-chart";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import dynamic from "next/dynamic";

const PremiumFeatureModal = dynamic(
  () => import("@/components/premium-feature-modal").then((m) => m.PremiumFeatureModal),
  { ssr: false }
);
import { SubscriptionStatusBanner } from "@/components/subscription-status-banner";
import { 
  AVAILABLE_ACCOUNTS, 
  filterTradesByAccount, 
  getTradeAccountCategory, 
  getAccountName, 
  getUserProfiles 
} from "@/lib/trade-accounts";
import { useExchangeRate } from "@/lib/exchange-rate";
import { getCurrencyBreakdown, getActiveCurrency, setActiveCurrency, syncDominantCurrency } from "@/lib/currency";
import { 
  getClientCache, 
  setClientCache, 
  dedupedFetch, 
  reconcileTrades, 
  invalidateClientCache,
  getTradesFromMemory,
  setTradesInMemory,
  clearTradesMemory,
  hasUserChangePending,
  clearUserChangePending,
  DB_SYNC_INTERVAL_MS,
} from "@/lib/client-cache";

const container: Variants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.03 },
  },
};

const item: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: {
    opacity: 1,
    y: 0,
    transition: { type: "spring", stiffness: 260, damping: 22, mass: 0.5 },
  },
};

function normalizeTrade(t: any) {
  const isIndian =
    t.currency === "INR" ||
    (t.symbol &&
      (t.symbol.endsWith(".NS") ||
        t.symbol.endsWith(".BO") ||
        ["RELIANCE", "TCS", "INFY", "HDFCBANK", "ICICIBANK", "NIFTY", "BANKNIFTY", "TATAMOTORS", "SBIN"].includes(
          String(t.symbol).toUpperCase()
        )));
  const origCurr = isIndian ? "INR" : (t.originalCurrency || t.currency || "USD").toUpperCase();
  const rawPnl = Number(
    t.originalPnl !== undefined && t.originalPnl !== null
      ? t.originalPnl
      : (t.realizedPnl !== undefined && t.realizedPnl !== null ? t.realizedPnl : (t.pnl || 0))
  );
  const isTemp = typeof t.id === "string" && t.id.startsWith("temp-");
  return {
    ...t,
    isOptimistic: isTemp ? Boolean(t.isOptimistic) : false,
    originalCurrency: origCurr,
    originalPnl: rawPnl,
  };
}

export default function Home() {
  const [timeframe, setTimeframe] = useState<"90D" | "30D" | "7D">("90D");
  const [activeAccountId, setActiveAccountId] = useState<string>("profile_1");
  const [greeting, setGreeting] = useState<string>("Welcome");
  const [userName, setUserName] = useState<string>("Trader");

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting("Good morning");
    else if (hour < 17) setGreeting("Good afternoon");
    else setGreeting("Good evening");

    try {
      const stored = localStorage.getItem("tradinglekha_user");
      if (stored) {
        const parsed = JSON.parse(stored);
        const name = parsed.fullName || parsed.name || parsed.email?.split("@")[0];
        if (name) setUserName(name.split(" ")[0]);
      }
    } catch {}

    fetch("/api/user/profile")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.fullName) {
          setUserName(data.fullName.split(" ")[0]);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const cachedAcc = localStorage.getItem("tradinglekha_active_account");
    if (cachedAcc) setActiveAccountId(cachedAcc);

    const onAccountChanged = (e: any) => {
      if (e.detail?.id) {
        setActiveAccountId(e.detail.id);
      }
    };
    window.addEventListener("accountChanged", onAccountChanged);
    return () => window.removeEventListener("accountChanged", onAccountChanged);
  }, []);
  const [currency, setCurrency] = useState<string>("USD");

  const [stats, setStats] = useState<any>(null);
  const [rawTrades, setRawTrades] = useState<any[]>([]);
  const rawTradesRef = useRef<any[]>([]);
  const { orderedCurrencies } = useMemo(() => getCurrencyBreakdown(rawTrades), [rawTrades]);
  const [showProModal, setShowProModal] = useState(false);

  // Lightweight immediate rendering
  const [renderStage] = useState<number>(3);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const lastFetchedRef = useRef<number>(Date.now());
  const AUTO_REFRESH_INTERVAL = DB_SYNC_INTERVAL_MS; // 2 minutes (120,000ms) background sync

  const { rate: liveUsdToInr } = useExchangeRate();
  const USD_TO_INR = liveUsdToInr || 95.00;

  const convertPnl = useCallback((val: number, fromCurr: string = "USD", toCurr: string = "USD") => {
    const from = (fromCurr || "USD").toUpperCase();
    const to = (toCurr || "USD").toUpperCase();
    if (from === to) return val;
    if (from === "USD" && to === "INR") return val * USD_TO_INR;
    if (from === "INR" && to === "USD") return val / USD_TO_INR;
    return val;
  }, [USD_TO_INR]);

  const handleCurrencyChange = (newCurr: "USD" | "INR") => {
    if (newCurr === currency) return;
    setActiveCurrency(newCurr, true);
    setCurrency(newCurr);
  };

  const isPro = stats ? stats.isPro : false;

  const [loading, setLoading] = useState<boolean>(true);

  const fetchDashboardData = async (force = false) => {
    lastFetchedRef.current = Date.now();
    if (force) {
      setIsRefreshing(true);
      invalidateClientCache(["trades", "dashboard"]);
      clearTradesMemory();
      try {
        localStorage.removeItem("tradinglekha_trades");
      } catch {}
    }

    // Only show loading state if there are ZERO trades in memory or cache!
    if (rawTradesRef.current.length === 0 && !force) {
      setLoading(true);
    }

    try {
      const tradesData = await dedupedFetch<any[]>(`/api/trades`, { 
        tags: ["trades"],
        forceRefresh: force,
        cacheTtlMs: DB_SYNC_INTERVAL_MS,
      });

      if (Array.isArray(tradesData)) {
        clearUserChangePending();
        setTradesInMemory(tradesData);
        syncDominantCurrency(tradesData);
        const normalized = tradesData.map(normalizeTrade);
        rawTradesRef.current = normalized;
        setRawTrades((current: any[]) => {
          const { items, changed } = reconcileTrades(current, normalized);
          if (!changed && !force) return current;
          try {
            localStorage.setItem('tradinglekha_trades', JSON.stringify(items));
          } catch {}
          return items;
        });
        if (force) toast.success("Dashboard data refreshed");
      }
    } catch (err) {
      console.error("Failed to fetch data", err);
      if (force) toast.error("Failed to refresh data");
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    // 1. Sync active currency (defaults to dominant currency from trade counts)
    const activeCurr = getActiveCurrency();
    setCurrency(activeCurr);

    // 2. Initial Load: Try ultra-fast RAM memory cache first (0.001ms), then localStorage (0.5ms)
    let initialTrades: any[] = [];
    try {
      const memTrades = getTradesFromMemory();
      if (memTrades && memTrades.length > 0) {
        initialTrades = memTrades;
      } else {
        const cached = localStorage.getItem('tradinglekha_trades');
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) {
            initialTrades = parsed;
            setTradesInMemory(parsed);
          }
        }
      }
    } catch {}

    if (initialTrades.length > 0) {
      const normalized = initialTrades.map(normalizeTrade);
      rawTradesRef.current = normalized;
      setRawTrades(normalized);
      setLoading(false); // Instantly display without delay!
      fetchDashboardData(false); // Background silent 304 revalidation
    } else {
      setLoading(true);
      fetchDashboardData(true);
    }

    // Multi-Device Instant Sync: silent 304 revalidation when switching tabs or focusing window
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' || document.hasFocus()) {
        const timeSince = Date.now() - lastFetchedRef.current;
        if (hasUserChangePending() || timeSince >= DB_SYNC_INTERVAL_MS) {
          fetchDashboardData(false);
        }
      }
    };

    // 2-Minute Smart Auto-Refresh: Only queries DB if user changes occurred or cache expired
    const autoRefreshTimer = setInterval(() => {
      const timeSince = Date.now() - lastFetchedRef.current;
      if (hasUserChangePending() || timeSince >= DB_SYNC_INTERVAL_MS) {
        fetchDashboardData(false);
      }
    }, DB_SYNC_INTERVAL_MS);

    const onCurrencyChanged = (e: any) => {
      if (e.detail?.currency && (e.detail.currency === "USD" || e.detail.currency === "INR")) {
        setCurrency(e.detail.currency);
      }
    };
    
    const onGlobalTradeSaved = (e: any) => {
      setRawTrades((prev: any) => {
        let list = [...prev];
        const normalized = normalizeTrade(e.detail);
        const idx = list.findIndex((t: any) => t.id === normalized.id);
        if (idx !== -1) {
          list[idx] = { ...list[idx], ...normalized };
        } else {
          list = [normalized, ...list];
        }
        localStorage.setItem('tradinglekha_trades', JSON.stringify(list));
        return list;
      });
    };

    const onGlobalTradeConfirmed = (e: any) => {
      setRawTrades((prev: any) => {
        let list = [...prev];
        const { tempId, dbTrade } = e.detail;
        const normalized = { ...normalizeTrade(dbTrade), isOptimistic: false };
        const idx = list.findIndex((t: any) => t.id === tempId || t.id === dbTrade.id);
        if (idx !== -1) {
          list[idx] = { ...list[idx], ...normalized };
        } else {
          list = [normalized, ...list];
        }
        localStorage.setItem('tradinglekha_trades', JSON.stringify(list));
        return list;
      });
    };

    const onTradesBatchLogged = (e: any) => {
      if (e.detail?.trades && Array.isArray(e.detail.trades)) {
        setRawTrades((prev: any) => {
          const normalized = e.detail.trades.map(normalizeTrade);
          const existingIds = new Set(prev.map((t: any) => t.id));
          const newOnes = normalized.filter((t: any) => !existingIds.has(t.id));
          const combined = [...newOnes, ...prev];
          try {
            localStorage.setItem('tradinglekha_trades', JSON.stringify(combined));
          } catch {}
          return combined;
        });
      }
    };

    const onTradesBatchConfirmed = (e: any) => {
      const { tempIds, confirmedTrades } = e?.detail || {};
      if (Array.isArray(tempIds)) {
        const tempSet = new Set(tempIds);
        setRawTrades((prev: any) => {
          const withoutTemp = prev.filter((t: any) => !tempSet.has(t.id));
          const normalized = (confirmedTrades || []).map(normalizeTrade);
          const confirmedIds = new Set(normalized.map((c: any) => c.id));
          const preserved = withoutTemp.filter((t: any) => !confirmedIds.has(t.id));
          const combined = [...normalized, ...preserved];
          try {
            localStorage.setItem('tradinglekha_trades', JSON.stringify(combined));
          } catch {}
          return combined;
        });
      }
    };

    const onTradeDeleted = (e: any) => {
      const delId = e?.detail?.id;
      if (delId) {
        setRawTrades((prev: any) => {
          const next = prev.filter((t: any) => t.id !== delId);
          try {
            localStorage.setItem('tradinglekha_trades', JSON.stringify(next));
          } catch {}
          return next;
        });
      }
    };

    const onTradesBatchDeleted = (e: any) => {
      const ids = e?.detail?.ids;
      if (Array.isArray(ids) && ids.length > 0) {
        const idSet = new Set(ids);
        setRawTrades((prev: any) => {
          const next = prev.filter((t: any) => !idSet.has(t.id));
          try {
            localStorage.setItem('tradinglekha_trades', JSON.stringify(next));
          } catch {}
          return next;
        });
      }
    };

    const onTradesBatchMoved = (e: any) => {
      const { ids, targetCategory, targetAccountName } = e?.detail || {};
      if (Array.isArray(ids) && ids.length > 0 && targetCategory) {
        const idSet = new Set(ids);
        setRawTrades((prev: any) => {
          const next = prev.map((t: any) => {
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
                ...(typeof t.tradeMetadata === 'object' && t.tradeMetadata !== null ? t.tradeMetadata : {}),
                accountCategory: targetCategory,
                accountId: targetCategory,
                accountName: accName,
              },
            };
          });
          try {
            localStorage.setItem('tradinglekha_trades', JSON.stringify(next));
          } catch {}
          return next;
        });
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleVisibilityChange);
    window.addEventListener('currencyChanged', onCurrencyChanged);
    window.addEventListener('tradeSaved', onGlobalTradeSaved);
    window.addEventListener('tradeDeleted', onTradeDeleted);
    window.addEventListener('tradesBatchDeleted', onTradesBatchDeleted);
    window.addEventListener('tradesBatchMoved', onTradesBatchMoved);
    window.addEventListener('tradesBatchLogged', onTradesBatchLogged);
    window.addEventListener('tradesBatchConfirmed', onTradesBatchConfirmed);
    window.addEventListener('tradeConfirmed', onGlobalTradeConfirmed);
    
    return () => {
      clearInterval(autoRefreshTimer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleVisibilityChange);
      window.removeEventListener('currencyChanged', onCurrencyChanged);
      window.removeEventListener('tradeSaved', onGlobalTradeSaved);
      window.removeEventListener('tradeDeleted', onTradeDeleted);
      window.removeEventListener('tradesBatchDeleted', onTradesBatchDeleted);
      window.removeEventListener('tradesBatchMoved', onTradesBatchMoved);
      window.removeEventListener('tradesBatchLogged', onTradesBatchLogged);
      window.removeEventListener('tradesBatchConfirmed', onTradesBatchConfirmed);
      window.removeEventListener('tradeConfirmed', onGlobalTradeConfirmed);
    };
  }, []);

  // Derive displayTrades strictly based on active account and current currency in memory
  const displayTrades = useMemo(() => {
    const dbTrades = rawTrades.filter((t: any) => !t.id?.startsWith("temp-"));
    const dedupedRaw = rawTrades.filter((t: any) => {
      if (!t.id?.startsWith("temp-")) return true;
      const hasDbMatch = dbTrades.some((dbT: any) => {
        if (t.brokerTradeId && dbT.brokerTradeId) {
          const t1 = String(t.brokerTradeId).trim().replace(/^[#\s]+/, "").toLowerCase();
          const t2 = String(dbT.brokerTradeId).trim().replace(/^[#\s]+/, "").toLowerCase();
          if (t1.length > 0 && t1 === t2) return true;
        }
        const sameSym = (t.symbol || "").toUpperCase().trim() === (dbT.symbol || "").toUpperCase().trim();
        const sameSide = (t.side || "LONG").toUpperCase() === (dbT.side || "LONG").toUpperCase();
        if (!sameSym || !sameSide) return false;
        const tTime = t.openedAt || t.entryTime ? new Date(t.openedAt || t.entryTime).getTime() : 0;
        const dbTime = dbT.openedAt || dbT.entryTime ? new Date(dbT.openedAt || dbT.entryTime).getTime() : 0;
        if (tTime > 0 && dbTime > 0 && Math.abs(tTime - dbTime) < 5 * 60 * 1000) return true;
        const tPrice = Number(t.entryPrice || 0);
        const dbPrice = Number(dbT.entryPrice || 0);
        return tPrice > 0 && dbPrice > 0 && Math.abs(tPrice - dbPrice) < Math.max(0.05, tPrice * 0.005);
      });
      return !hasDbMatch;
    });

    const accountTrades = filterTradesByAccount(dedupedRaw, activeAccountId);
    return accountTrades.map((t: any) => {
      const origCurr = t.originalCurrency || (t.currency === "INR" ? "INR" : "USD");
      const rawPnl = Number(
        t.originalPnl !== undefined && t.originalPnl !== null
          ? t.originalPnl
          : (t.realizedPnl !== undefined && t.realizedPnl !== null ? t.realizedPnl : (t.pnl || 0))
      );
      const converted = convertPnl(rawPnl, origCurr, currency);
      return {
        ...t,
        realizedPnl: converted,
      };
    });
  }, [rawTrades, activeAccountId, currency, convertPnl]);

  // Dynamic account stats memoized - recalculates only when displayTrades changes
  const {
    activeNetProfit,
    winningTrades,
    losingTrades,
    activeWinRate,
    activeGrossProfit,
    activeGrossLoss,
    pfValue,
    dailyPnlData,
    recentDailyPnl,
    pfMax,
    totalWinPnl,
    totalLossPnl,
    avgWin,
    avgLoss,
    avgWinLossRatio,
    bestTradeObj,
    worstTradeObj,
    bestDayObj,
    worstDayObj,
    winningDays,
    losingDays,
    breakEvenDays,
    totalDays,
    dayWinPct,
    brokeTrades,
    totalBrokePlanPnl,
    brokePlanCount,
    avgWinHold,
    avgLossHold,
    holdDisparityRatio,
    tiltTrades,
    tiltWinRate,
    breakEvenTrades,
  } = useMemo(() => {
    const activeNetProfit = displayTrades.reduce((acc: number, t: any) => acc + (Number(t.realizedPnl) || 0), 0);
    const winningTrades = displayTrades.filter((t: any) => Number(t.realizedPnl) > 0);
    const losingTrades = displayTrades.filter((t: any) => Number(t.realizedPnl) < 0);
    const breakEvenTrades = displayTrades.filter((t: any) => Number(t.realizedPnl) === 0);
    const activeWinRate = displayTrades.length > 0 ? (winningTrades.length / displayTrades.length) * 100 : 0;
    const activeGrossProfit = winningTrades.reduce((acc: number, t: any) => acc + Number(t.realizedPnl), 0);
    const activeGrossLoss = losingTrades.reduce((acc: number, t: any) => acc + Math.abs(Number(t.realizedPnl)), 0);
    const pfValue = activeGrossLoss > 0 ? Number((activeGrossProfit / activeGrossLoss).toFixed(2)) : (activeGrossProfit > 0 ? 99.99 : 0);

    // Unambiguous YYYY-MM-DD date aggregation for calendar linking and daily PnL
    const dailyPnlData = displayTrades.reduce((acc: any, trade: any) => {
      const timestamp = trade.closedAt || trade.openedAt;
      if (!timestamp) return acc;
      const d = new Date(timestamp);
      const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const existing = acc.find((item: any) => item.date === dateStr);
      if (existing) {
        existing.pnl += Number(trade.realizedPnl) || 0;
      } else {
        acc.push({ date: dateStr, pnl: Number(trade.realizedPnl) || 0 });
      }
      return acc;
    }, []).sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());

    const recentDailyPnl = [...dailyPnlData].slice(-10).reverse();
    const pfMax = 5;
    
    const totalWinPnl = winningTrades.reduce((acc: any, t: any) => acc + Number(t.realizedPnl), 0);
    const totalLossPnl = losingTrades.reduce((acc: any, t: any) => acc + Math.abs(Number(t.realizedPnl)), 0);

    const avgWin = winningTrades.length ? totalWinPnl / winningTrades.length : 0;
    const avgLoss = losingTrades.length ? totalLossPnl / losingTrades.length : 0;
    const avgWinLossRatio = avgLoss > 0 ? avgWin / avgLoss : 0;

    // Strict definitions: Best Trade MUST be profitable (>0), Worst Trade MUST be a loss (<0)
    const bestTradeObj = winningTrades.length > 0 
      ? winningTrades.reduce((prev: any, current: any) => (Number(prev.realizedPnl) > Number(current.realizedPnl)) ? prev : current, winningTrades[0]) 
      : null;
    const worstTradeObj = losingTrades.length > 0 
      ? losingTrades.reduce((prev: any, current: any) => (Number(prev.realizedPnl) < Number(current.realizedPnl)) ? prev : current, losingTrades[0]) 
      : null;
    
    // Strict definitions: Best Day MUST be profitable (>0), Worst Day MUST be a loss (<0)
    const winningDaysList = dailyPnlData.filter((d: any) => d.pnl > 0);
    const losingDaysList = dailyPnlData.filter((d: any) => d.pnl < 0);

    const bestDayObj = winningDaysList.length > 0 
      ? winningDaysList.reduce((prev: any, current: any) => (prev.pnl > current.pnl) ? prev : current, winningDaysList[0]) 
      : null;
    const worstDayObj = losingDaysList.length > 0 
      ? losingDaysList.reduce((prev: any, current: any) => (prev.pnl < current.pnl) ? prev : current, losingDaysList[0]) 
      : null;

    const winningDays = winningDaysList.length;
    const losingDays = losingDaysList.length;
    const breakEvenDays = dailyPnlData.filter((d: any) => d.pnl === 0).length;
    const totalDays = dailyPnlData.length;
    const dayWinPct = totalDays > 0 ? Number(((winningDays / totalDays) * 100).toFixed(1)) : 0;

    // Behavioral Leak & Discipline calculations (truthful calculation without artificial demo constants)
    const brokeTrades = displayTrades.filter((t: any) => t.followedPlan === false);
    const brokePlanCost = brokeTrades.reduce((acc: number, t: any) => acc + (Number(t.realizedPnl) < 0 ? Math.abs(Number(t.realizedPnl)) : 0), 0);
    const totalBrokePlanPnl = brokePlanCost;
    const brokePlanCount = brokeTrades.length;

    const winHoldMins = winningTrades.reduce((acc: number, t: any) => acc + (t.holdMinutes || 0), 0);
    const lossHoldMins = losingTrades.reduce((acc: number, t: any) => acc + (t.holdMinutes || 0), 0);
    const avgWinHold = winningTrades.length > 0 ? Math.round(winHoldMins / winningTrades.length) : 0;
    const avgLossHold = losingTrades.length > 0 ? Math.round(lossHoldMins / losingTrades.length) : 0;
    const holdDisparityRatio = avgWinHold > 0 && avgLossHold > 0 ? (avgLossHold / avgWinHold).toFixed(1) : "0.0";

    const tiltTrades = displayTrades.filter((t: any) => t.emotion === 'FOMO' || t.emotion === 'Angry/Revenge' || t.emotion === 'Revenge');
    const tiltWins = tiltTrades.filter((t: any) => Number(t.realizedPnl) > 0).length;
    const tiltWinRate = tiltTrades.length > 0 ? Math.round((tiltWins / tiltTrades.length) * 100) : 0;

    return {
      activeNetProfit,
      winningTrades,
      losingTrades,
      breakEvenTrades,
      activeWinRate,
      activeGrossProfit,
      activeGrossLoss,
      pfValue,
      dailyPnlData,
      recentDailyPnl,
      pfMax,
      totalWinPnl,
      totalLossPnl,
      avgWin,
      avgLoss,
      avgWinLossRatio,
      bestTradeObj,
      worstTradeObj,
      bestDayObj,
      worstDayObj,
      winningDays,
      losingDays,
      breakEvenDays,
      totalDays,
      dayWinPct,
      brokeTrades,
      totalBrokePlanPnl,
      brokePlanCount,
      avgWinHold,
      avgLossHold,
      holdDisparityRatio,
      tiltTrades,
      tiltWinRate,
    };
  }, [displayTrades]);

  // Behavioral Feedback Preference (Negative Leaks & Anomalies vs Positive Edges & Strengths)
  const [feedbackPreference, setFeedbackPreference] = useState<"negative" | "positive">("negative");

  useEffect(() => {
    const saved = localStorage.getItem("tradinglekha_feedback_pref");
    if (saved === "negative" || saved === "positive") {
      setFeedbackPreference(saved);
    }
  }, []);

  const handleFeedbackPrefChange = (pref: "negative" | "positive") => {
    setFeedbackPreference(pref);
    localStorage.setItem("tradinglekha_feedback_pref", pref);
  };

  // Memoized Behavioral Note & Habit Analysis across the last 10 trades
  const behavioralInsight = useMemo(() => {
    const recentTradesForAnalysis = displayTrades.slice(0, 10);
    const leakCounts: Record<string, { count: number; totalCost: number }> = {};
    const edgeCounts: Record<string, { count: number; totalGain: number }> = {};

    recentTradesForAnalysis.forEach((t: any) => {
      const pnl = Number(t.realizedPnl !== undefined && t.realizedPnl !== null ? t.realizedPnl : (t.pnl || 0));
      const noteText = String(t.entryReason || t.notes || "").toLowerCase();
      const tag = t.psychology?.behavioralTag || (t.mistakes && t.mistakes[0]);
      const sentiment = t.psychology?.noteSentiment || (t.emotion === "Angry/Revenge" || t.followedPlan === false || pnl < 0 ? "NEGATIVE" : "POSITIVE");

      const checkLeak = (key: string, name: string) => {
        if (noteText.includes(key) || (tag && String(tag).toLowerCase().includes(key))) {
          if (!leakCounts[name]) leakCounts[name] = { count: 0, totalCost: 0 };
          leakCounts[name].count += 1;
          if (pnl < 0) leakCounts[name].totalCost += Math.abs(pnl);
        }
      };

      const checkEdge = (key: string, name: string) => {
        if (noteText.includes(key) || (tag && String(tag).toLowerCase().includes(key))) {
          if (!edgeCounts[name]) edgeCounts[name] = { count: 0, totalGain: 0 };
          edgeCounts[name].count += 1;
          if (pnl > 0) edgeCounts[name].totalGain += pnl;
        }
      };

      checkLeak("revenge", "Revenge trade");
      checkLeak("fomo", "FOMO entry");
      checkLeak("moved stop", "Moved stop loss");
      checkLeak("overtrad", "Overtrading");
      checkLeak("early exit", "Early exit");
      checkLeak("oversize", "Oversized position");
      checkLeak("checklist", "Ignored checklist");

      checkEdge("followed plan", "Followed plan strictly");
      checkEdge("patient", "Patient entry");
      checkEdge("let winner", "Let winner run");
      checkEdge("a+ setup", "A+ setup execution");
      checkEdge("honored stop", "Honored stop loss");
      checkEdge("disciplin", "Disciplined sizing");

      if (sentiment === "NEGATIVE" && t.followedPlan === false) {
        if (!leakCounts["Rule breach / Deviated from plan"]) {
          leakCounts["Rule breach / Deviated from plan"] = { count: 0, totalCost: 0 };
        }
        leakCounts["Rule breach / Deviated from plan"].count += 1;
        if (pnl < 0) leakCounts["Rule breach / Deviated from plan"].totalCost += Math.abs(pnl);
      }
    });

    const sortedLeaks = Object.entries(leakCounts).sort((a, b) => b[1].count - a[1].count);
    const sortedEdges = Object.entries(edgeCounts).sort((a, b) => b[1].count - a[1].count);

    const currSym = currency === "USD" ? "$" : "₹";

    if (feedbackPreference === "negative") {
      // Priority: Anomaly detection and behavioral leakage (strictly requires sufficient sample size)
      if (winningTrades.length >= 2 && losingTrades.length >= 2 && avgWinHold > 0 && avgLossHold > avgWinHold * 1.5 && avgLossHold > 15) {
        return {
          type: "leak" as const,
          badge: "Hold Anomaly",
          title: "Asymmetric Loss Holding",
          description: `Holding losing trades ${holdDisparityRatio}x longer than winners (${avgLossHold}m vs ${avgWinHold}m). Cutting losses faster protects capital.`,
        };
      } else if (tiltTrades.length >= 2) {
        return {
          type: "leak" as const,
          badge: "Tilt Anomaly",
          title: "Revenge / FOMO Cluster",
          description: `${tiltTrades.length} trades executed under '${tiltTrades[0].emotion}' state (${tiltWinRate}% win rate). Step away from terminal to reset composure.`,
        };
      } else if (brokeTrades.length >= 1) {
        const devLoss = brokeTrades.reduce((acc: number, t: any) => acc + (Number(t.realizedPnl) < 0 ? Math.abs(Number(t.realizedPnl)) : 0), 0);
        const costStr = devLoss > 0 ? ` (Cost: -${currSym}${formatCompactNumber(devLoss, currency)})` : "";
        return {
          type: "leak" as const,
          badge: "Plan Deviation",
          title: "Checklist Breach",
          description: `${brokeTrades.length} trade(s) bypassed execution checklist${costStr}. Process adherence is your primary curve driver.`,
        };
      } else if (sortedLeaks.length > 0) {
        const [leakName, leakData] = sortedLeaks[0];
        const costText = leakData.totalCost > 0 ? `Cost: -${currSym}${formatCompactNumber(leakData.totalCost, currency)}` : "";
        return {
          type: "leak" as const,
          badge: "Behavioral Leak",
          title: `Recurring "${leakName}"`,
          description: `Detected in ${leakData.count} of your recent trades${costText ? ` (${costText})` : ""}. Verify entry confirmation before executing.`,
        };
      } else {
        return {
          type: "neutral" as const,
          badge: "Clean Execution",
          title: "Zero Active Leaks",
          description: "No systemic behavioral anomalies or plan deviations detected across recent trades. Maintain strict risk parameters.",
        };
      }
    } else {
      // Priority: Positive reinforcement and edge consistency
      const followedTrades = displayTrades.filter((t: any) => t.followedPlan !== false);
      const planAdherencePct = displayTrades.length > 0 ? Math.round((followedTrades.length / displayTrades.length) * 100) : 100;

      if (sortedEdges.length > 0) {
        const [edgeName, edgeData] = sortedEdges[0];
        const gainText = edgeData.totalGain > 0 ? `(+${currSym}${formatCompactNumber(edgeData.totalGain, currency)})` : "";
        return {
          type: "edge" as const,
          badge: "Behavioral Edge",
          title: `Proven Edge: "${edgeName}"`,
          description: `"${edgeName}" maintained across ${edgeData.count} recent trades ${gainText}. This consistency is generating your edge.`,
        };
      } else if (planAdherencePct >= 80 && followedTrades.length >= 3) {
        return {
          type: "edge" as const,
          badge: "Discipline Edge",
          title: "Strict Rule Adherence",
          description: `${planAdherencePct}% rule adherence maintained across recent trades. Strict execution is building consistent expectancy.`,
        };
      } else if (winningTrades.length >= 3 && activeWinRate >= 55) {
        return {
          type: "edge" as const,
          badge: "Winning Momentum",
          title: "Consistent Execution",
          description: `${activeWinRate.toFixed(0)}% win rate across ${displayTrades.length} trades in this portfolio. Maintain patient sizing.`,
        };
      } else {
        return {
          type: "edge" as const,
          badge: "Positive Reinforcement",
          title: "Reinforce Good Habits",
          description: "Focus on verifying 100% of your checklist criteria prior to entry to compound positive execution edges.",
        };
      }
    }
  }, [displayTrades, feedbackPreference, currency, avgLossHold, avgWinHold, holdDisparityRatio, tiltTrades, tiltWinRate, brokeTrades, activeWinRate, winningTrades.length]);

  const recentTradeItems = useMemo(() => {
    return displayTrades.slice(0, 10).map((t: any) => ({ ...t, id: t.id }));
  }, [displayTrades]);

  const recentDailyPnlItems = useMemo(() => {
    return recentDailyPnl.map((d: any, i: number) => ({ ...d, id: i }));
  }, [recentDailyPnl]);

  

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="space-y-6 pb-12 transition-all duration-200"
    >
      {/* Real-Time Subscription & 14-Day Grace Period Preservation Banner */}
      <SubscriptionStatusBanner />

      {/* Salutation Welcome Greeting Section */}
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 px-1">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground flex items-center gap-2" suppressHydrationWarning>
            <span>{greeting}, {userName}</span>
            <span className="text-xl">👋</span>
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            Welcome back to your trading journal.
          </p>
        </div>
      </div>

      {/* Dashboard Top Pill Bar with Controls & Live Behavioral Analysis */}
      <div className="bg-card p-3.5 sm:p-4 rounded-2xl border border-border/60 shadow-xs space-y-3">
        {/* Row 1: Header & Portfolio & Currency Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-2">
              Dashboard
            </h1>
            <button 
              onClick={() => fetchDashboardData(true)} 
              disabled={isRefreshing || loading}
              className="p-1.5 rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
              title="Refresh Data"
            >
              <RefreshCw size={16} className={isRefreshing ? "animate-spin text-emerald-500" : ""} />
            </button>
          </div>
          <div className="flex flex-wrap gap-2 sm:gap-3 items-center">
            <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-secondary text-xs font-semibold border border-border" suppressHydrationWarning>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span className="text-foreground" suppressHydrationWarning>
                {getAccountName(activeAccountId)}
              </span>
              <span className="text-muted-foreground" suppressHydrationWarning>• {displayTrades.length} trades</span>
            </div>
            <div className="flex items-center gap-2">
              <div 
                className="hidden sm:flex items-center text-[11px] font-mono font-medium px-2 py-1 rounded-md bg-secondary/80 text-muted-foreground border border-border/60"
                suppressHydrationWarning
              >
                1 USD ≈ ₹{USD_TO_INR.toFixed(2)}
              </div>
              <div className="flex items-center gap-1 bg-secondary p-1 rounded-lg border border-border relative">
                {orderedCurrencies.map((curr) => (
                  <button
                    key={curr}
                    onClick={() => handleCurrencyChange(curr)}
                    className={`relative px-3 py-1 text-xs font-bold rounded transition-colors ${currency === curr ? "text-foreground" : "text-muted-foreground hover:text-foreground"}`}
                  >
                    {currency === curr && (
                      <motion.div layoutId="dashboard-currency" className="absolute inset-0 bg-card rounded shadow-sm border border-border/50" transition={{ type: "spring", bounce: 0.2, duration: 0.6 }} />
                    )}
                    <span className="relative z-10">{curr}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Row 2: Behavioral Analysis Pill in the Same Bar with Positive/Negative Preference */}
        {behavioralInsight && (
          <div
            className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-3.5 py-2 rounded-xl border text-xs transition-all ${
              behavioralInsight.type === "leak"
                ? "bg-rose-500/10 border-rose-500/25 text-rose-500 dark:bg-rose-950/20"
                : behavioralInsight.type === "edge"
                ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-500 dark:bg-emerald-950/20"
                : "bg-secondary/40 border-border/70 text-muted-foreground"
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  behavioralInsight.type === "leak"
                    ? "bg-rose-500 animate-pulse"
                    : behavioralInsight.type === "edge"
                    ? "bg-emerald-500"
                    : "bg-muted-foreground/60"
                }`}
              />
              <span className="font-bold tracking-tight shrink-0">
                {behavioralInsight.badge}:
              </span>
              <span className="text-foreground/90 font-medium truncate">
                {behavioralInsight.description}
              </span>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
              {/* Positive / Negative Feedback Preference Toggle */}
              <div className="flex items-center gap-1 bg-background/50 p-0.5 rounded-lg border border-border/50 text-[10px]">
                <button
                  type="button"
                  onClick={() => handleFeedbackPrefChange("negative")}
                  className={`px-2 py-0.5 rounded font-semibold transition-all ${
                    feedbackPreference === "negative"
                      ? "bg-rose-500/20 text-rose-500 font-bold border border-rose-500/30"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                  title="Highlight anomalies & behavioral leaks"
                >
                  ⚠️ Leaks & Anomalies
                </button>
                <button
                  type="button"
                  onClick={() => handleFeedbackPrefChange("positive")}
                  className={`px-2 py-0.5 rounded font-semibold transition-all ${
                    feedbackPreference === "positive"
                      ? "bg-emerald-500/20 text-emerald-500 font-bold border border-emerald-500/30"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                  title="Highlight positive strengths & execution edges"
                >
                  ✨ Strengths & Edges
                </button>
              </div>

              <Link
                href="/dashboard/analytics"
                className="text-[11px] font-semibold text-muted-foreground hover:text-foreground underline decoration-border hover:decoration-foreground transition-colors"
              >
                Analytics →
              </Link>
            </div>
          </div>
        )}
      </div>

      <PremiumFeatureModal 
        isOpen={showProModal} 
        setIsOpen={setShowProModal} 
        featureName="Multi-Currency Dashboards" 
      />

      {/* Progressive Staged Dashboard Sections */}
      <div className="space-y-6">
        {/* Top Stats Row (Stage 1: Instant load) */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { 
            label: "Net P&L", tooltip: "Total realized profit or loss from all your trades.", 
            value: activeNetProfit, 
            currency: true, 
            color: activeNetProfit >= 0 ? "text-emerald-500" : "text-rose-500",
            chart: null
          },
          { 
            label: "Trade win %", tooltip: "Percentage of total trades that resulted in a profit.", 
            detail: `${displayTrades.length} in account`, 
            value: Number(activeWinRate.toFixed(1)), 
            suffix: "%",
            chartType: "half-donut",
            chartData: [
              { value: Number(activeWinRate.toFixed(1)), color: "#10b981" },
              { value: Number((displayTrades.length > 0 ? (breakEvenTrades.length / displayTrades.length) * 100 : 0).toFixed(1)), color: "#3b82f6" }, 
              { value: Math.max(0, 100 - Number(activeWinRate.toFixed(1)) - Number((displayTrades.length > 0 ? (breakEvenTrades.length / displayTrades.length) * 100 : 0).toFixed(1))), color: "#f43f5e" }
            ],
            legend: [
              { label: winningTrades.length, color: "text-emerald-500" },
              { label: breakEvenTrades.length, color: "text-blue-500" },
              { label: losingTrades.length, color: "text-rose-500" }
            ]
          },
          
          { 
            label: "Day win %", tooltip: "Percentage of trading days that ended in a net profit.", 
            value: dayWinPct, 
            suffix: "%",
            chartType: "half-donut",
            chartData: [
              { value: dayWinPct, color: "#10b981" },
              { value: Number((totalDays > 0 ? (breakEvenDays / totalDays) * 100 : 0).toFixed(1)), color: "#3b82f6" },
              { value: Math.max(0, 100 - dayWinPct - Number((totalDays > 0 ? (breakEvenDays / totalDays) * 100 : 0).toFixed(1))), color: "#f43f5e" }
            ],
            legend: [
              { label: winningDays, color: "text-emerald-500" },
              { label: breakEvenDays, color: "text-blue-500" },
              { label: losingDays, color: "text-rose-500" }
            ]
          },
          { 
            label: "Avg win/loss trade", tooltip: "Ratio of your average winning trade amount vs average losing trade amount.",
            value: avgWinLossRatio,
            isEmpty: losingTrades.length === 0,
            displayText: displayTrades.length === 0 ? "--" : (winningTrades.length > 0 ? "N/A" : "0.00x"),
            detail: losingTrades.length === 0 && winningTrades.length > 0 ? "Zero Losses" : undefined,
            decimals: 2,
            suffix: losingTrades.length > 0 ? "x" : "",
            chart: null
          }
        ].map((stat: any, i) => (
          <motion.div key={i} variants={item} className="min-w-0">
            <MagicCard className="p-3.5 sm:p-4 bg-card flex flex-col justify-between h-full border border-border/50 rounded-xl relative group overflow-hidden">
              <div className="flex justify-between items-start h-full">
                <div className="flex flex-col gap-2 h-full min-w-0 flex-1">
                  <div className="flex justify-between items-center w-full gap-1">
                      <span className="text-[11px] sm:text-xs text-muted-foreground font-semibold flex items-center gap-1 truncate">
                        {stat.label} <Tooltip content={stat.tooltip}><TooltipTrigger asChild><span className="cursor-help inline-flex shrink-0"><Info size={12} className="opacity-50 hover:opacity-100 transition-opacity" /></span></TooltipTrigger></Tooltip>
                      </span>
                      {stat.detail && (
                        <span className="text-[9px] sm:text-[10px] bg-secondary px-1.5 sm:px-2 py-0.5 rounded-full text-muted-foreground font-medium shrink-0 ml-1">
                          {stat.detail}
                        </span>
                      )}
                    </div>
                  <div className={`text-base sm:text-xl lg:text-2xl font-bold font-mono tracking-tight mt-auto whitespace-nowrap overflow-hidden text-ellipsis ${stat.color || 'text-foreground'}`}>
                    {stat.isEmpty ? (
                      <span className="text-base sm:text-xl font-bold tracking-normal">{stat.displayText}</span>
                    ) : stat.currency ? (
                      (() => {
                        const numVal = Number(stat.value) || 0;
                        const isNeg = numVal < 0;
                        const sign = numVal > 0 ? "+" : isNeg ? "-" : "";
                        const sym = currency === "USD" ? "$" : "\u20B9";
                        return (
                          <span className="inline-block whitespace-nowrap">
                            <AnimatedCounter
                              value={Math.abs(numVal)}
                              prefix={`${sign}${sym}`}
                              decimals={stat.decimals || 0}
                              currency={currency}
                            />
                            {stat.suffix}
                          </span>
                        );
                      })()
                    ) : (
                      <span className="inline-block whitespace-nowrap">
                        <AnimatedCounter value={Number(stat.value)} decimals={stat.decimals || 0} currency={currency} />
                        {stat.suffix}
                      </span>
                    )}
                  </div>
                </div>
                
                {stat.chartType === "half-donut" && (
                  <div className="w-[60px] sm:w-[70px] shrink-0 flex flex-col items-center ml-1 sm:ml-2">
                    <div className="w-full h-[40px] relative">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={stat.chartData}
                            cx="50%"
                            cy="100%"
                            startAngle={180}
                            endAngle={0}
                            innerRadius="75%"
                            outerRadius="100%"
                            dataKey="value"
                            stroke="none"
                            isAnimationActive={false}
                          >
                            {stat.chartData?.map((entry: any, index: number) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    {stat.legend && (
                      <div className="flex justify-between w-full mt-1 px-1">
                        {stat.legend.map((lg: any, idx: number) => (
                          <span key={idx} className={`text-[9px] font-bold ${lg.color}`}>{lg.label}</span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                
                {stat.chartType === "full-donut" && (
                  <div className="w-[50px] h-[50px] ml-2">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={stat.chartData}
                          cx="50%"
                          cy="50%"
                          innerRadius="75%"
                          outerRadius="100%"
                          dataKey="value"
                          stroke="none"
                          isAnimationActive={false}
                        >
                          {stat.chartData?.map((entry: any, index: number) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </MagicCard>
          </motion.div>
        ))}
      </div>

      
        {/* Additional Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            {
              label: "Best Trade",
              tooltip: "The single most profitable trade in your journal.",
              value: bestTradeObj ? Number(bestTradeObj.realizedPnl) : 0,
              isEmpty: !bestTradeObj,
              displayText: displayTrades.length === 0 ? "No Trades" : "No Wins Recorded",
              detail: bestTradeObj ? `${bestTradeObj.symbol} ${bestTradeObj.side}` : "-",
              link: bestTradeObj ? `/dashboard/journal?trade=${bestTradeObj.id}` : "/dashboard/journal",
              currency: Boolean(bestTradeObj),
              color: bestTradeObj ? "text-emerald-500" : "text-muted-foreground",
            },
            {
              label: "Worst Trade",
              tooltip: "The single largest loss recorded in your journal.",
              value: worstTradeObj ? Number(worstTradeObj.realizedPnl) : 0,
              isEmpty: !worstTradeObj,
              displayText: displayTrades.length === 0 ? "No Trades" : "Zero Losses",
              detail: worstTradeObj ? `${worstTradeObj.symbol} ${worstTradeObj.side}` : (displayTrades.length > 0 ? "100% Win Rate" : "-"),
              link: worstTradeObj ? `/dashboard/journal?trade=${worstTradeObj.id}` : "/dashboard/journal",
              currency: Boolean(worstTradeObj),
              color: worstTradeObj ? "text-rose-500" : (displayTrades.length > 0 ? "text-emerald-500" : "text-muted-foreground"),
            },
            {
              label: "Best Day",
              tooltip: "The calendar day with the highest total net profit.",
              value: bestDayObj ? bestDayObj.pnl : 0,
              isEmpty: !bestDayObj,
              displayText: dailyPnlData.length === 0 ? "No Days" : "No Green Days",
              detail: bestDayObj ? (() => {
                try {
                  const parts = bestDayObj.date.split("-").map(Number);
                  if (parts.length === 3 && !isNaN(parts[0])) {
                    return new Date(parts[0], parts[1] - 1, parts[2]).toLocaleDateString("en-US", { month: "short", day: "numeric" });
                  }
                  return bestDayObj.date;
                } catch { return bestDayObj.date; }
              })() : "-",
              link: bestDayObj ? `/dashboard/calendar?date=${bestDayObj.date}` : "/dashboard/calendar",
              currency: Boolean(bestDayObj),
              color: bestDayObj ? "text-emerald-500" : "text-muted-foreground",
            },
            {
              label: "Worst Day",
              tooltip: "The calendar day with the largest total net loss.",
              value: worstDayObj ? worstDayObj.pnl : 0,
              isEmpty: !worstDayObj,
              displayText: dailyPnlData.length === 0 ? "No Days" : "Zero Red Days",
              detail: worstDayObj ? (() => {
                try {
                  const parts = worstDayObj.date.split("-").map(Number);
                  if (parts.length === 3 && !isNaN(parts[0])) {
                    return new Date(parts[0], parts[1] - 1, parts[2]).toLocaleDateString("en-US", { month: "short", day: "numeric" });
                  }
                  return worstDayObj.date;
                } catch { return worstDayObj.date; }
              })() : (dailyPnlData.length > 0 ? "All Days Green" : "-"),
              link: worstDayObj ? `/dashboard/calendar?date=${worstDayObj.date}` : "/dashboard/calendar",
              currency: Boolean(worstDayObj),
              color: worstDayObj ? "text-rose-500" : (dailyPnlData.length > 0 ? "text-emerald-500" : "text-muted-foreground"),
            }
          ].map((stat: any, i) => (
            <motion.div key={`additional-${i}`} variants={item}>
              <Link href={stat.link} className="block h-full">
                <MagicCard className="p-4 bg-card flex flex-col justify-between h-full border border-border/50 rounded-xl relative group hover:border-border transition-colors cursor-pointer">
                  <div className="flex justify-between items-start h-full">
                    <div className="flex flex-col gap-2 h-full w-full">
                      <div className="flex justify-between items-center w-full">
                        <span className="text-xs text-muted-foreground font-semibold flex items-center gap-1 whitespace-nowrap">
                          {stat.label} <Tooltip content={stat.tooltip}><TooltipTrigger asChild><span className="cursor-help inline-flex"><Info size={12} className="opacity-50 hover:opacity-100 transition-opacity" /></span></TooltipTrigger></Tooltip>
                        </span>
                        <span className="text-[10px] bg-secondary px-2 py-0.5 rounded-full text-muted-foreground font-medium max-w-[80px] truncate">
                          {stat.detail}
                        </span>
                      </div>
                      <div className={`text-xl sm:text-2xl font-bold tracking-tight mt-auto flex items-center ${stat.color || 'text-foreground'}`}>
                        {stat.isEmpty ? (
                          <span className="text-sm sm:text-base font-semibold tracking-normal truncate">{stat.displayText}</span>
                        ) : (
                          <>
                            {stat.value < 0 ? "-" : (stat.value > 0 ? "+" : "")}
                            {stat.currency && (currency === "USD" ? "$" : "\u20B9")}
                            <span>{formatCompactNumber(Math.abs(stat.value), currency)}</span>
                            {stat.suffix}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </MagicCard>
              </Link>
            </motion.div>
          ))}
        </div>
      {/* Main Charts Row (Stage 2: Smooth progressive reveal) */}
      <div className={`grid grid-cols-1 lg:grid-cols-3 gap-6 transition-all duration-500 ease-out ${renderStage >= 2 ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3 pointer-events-none"}`}>
        <motion.div variants={item} className="lg:col-span-2">
          <MagicCard className="p-6 h-[400px] flex flex-col bg-card border border-border/50 rounded-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 sm:mb-6 gap-3 z-20">
              <div>
                <h2 className="text-base sm:text-lg font-semibold text-foreground tracking-tight">
                  Cumulative Equity ({currency})
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5 sm:mt-1 font-medium">
                  Realized returns strictly in {currency}
                </p>
              </div>

              {/* Segmented Magnetic Timeframe Switcher */}
              <div className="flex items-center bg-secondary p-1 rounded-lg border border-border relative self-start sm:self-auto">
                {["7D", "30D", "90D"].map((tf) => (
                  <button
                    key={tf}
                    onClick={() => setTimeframe(tf as any)}
                    className={`relative px-3 py-1 text-xs font-semibold rounded transition-colors touch-manipulation cursor-pointer ${timeframe === tf ? "text-foreground font-bold" : "text-muted-foreground hover:text-foreground"}`}
                  >
                    {timeframe === tf && (
                      <motion.div layoutId="dashboard-timeframe" className="absolute inset-0 bg-card rounded shadow-sm border border-border/50" transition={{ type: "spring", bounce: 0.2, duration: 0.6 }} />
                    )}
                    <span className="relative z-10">{tf}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="h-72 w-full mt-4 relative z-10">
              <EquityChart timeframe={timeframe} trades={displayTrades} currency={currency} />
            </div>
          </MagicCard>
        </motion.div>
        
                  <motion.div variants={item} className="lg:col-span-1">
            <MagicCard className="bg-card border border-border/50 rounded-xl h-[400px]">
              <div className="flex flex-col h-full p-6">
                <h3 className="text-sm font-semibold mb-2 text-foreground flex items-center gap-2">Profit Factor <Tooltip content="The ratio of your gross profit to your gross loss. A value > 1.0 means you are profitable."><TooltipTrigger asChild><span className="cursor-help inline-flex"><Info size={14} className="text-muted-foreground hover:text-foreground transition-colors" /></span></TooltipTrigger></Tooltip></h3>
                <p className="text-xs text-muted-foreground mb-6">Gross Profit vs Gross Loss</p>
                
                <div className="flex-1 w-full flex flex-col justify-center items-center py-2 h-full relative z-10 overflow-hidden">
  <div className="w-[85%] relative flex items-center justify-center -mt-8 -mb-12">
    <Gauge 
  value={(activeGrossProfit / (activeGrossProfit + Math.max(1, activeGrossLoss))) * 100} 
  centerValue={pfValue}
  defaultLabel="FACTOR"
  useGradient={false}
  activeFill="#10b981"
  inactiveFill="#f43f5e"
  inactiveFillOpacity={1}
  formatOptions={{ maximumFractionDigits: 2 }}
  totalNotches={100}
  spacing={0}
/>
  </div>
</div>
                
                <div className="flex justify-between w-full mt-6">
                   <div className="flex flex-col items-start">
                     <span className="text-[10px] text-muted-foreground font-semibold">Gross Profit</span>
                     <span className="text-base font-bold text-emerald-500">{currency === "USD" ? "$" : "\u20B9"}{formatNumberSystem(activeGrossProfit, currency)}</span>
                   </div>
                   <div className="flex flex-col items-end">
                     <span className="text-[10px] text-muted-foreground font-semibold">Gross Loss</span>
                     <span className="text-base font-bold text-rose-500">{currency === "USD" ? "$" : "\u20B9"}{formatNumberSystem(activeGrossLoss, currency)}</span>
                   </div>
                </div>
              </div>
            </MagicCard>
          </motion.div>
      </div>

      {/* Secondary Charts Row (Stage 3: Smooth progressive reveal) */}
      <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 transition-all duration-500 ease-out ${renderStage >= 3 ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3 pointer-events-none"}`}>
        {/* Net Daily P&L List - Full Row */}
        <motion.div variants={item} className="col-span-1 md:col-span-2 lg:col-span-3">
          <MagicCard className="p-6 bg-card border border-border/50 rounded-xl h-[340px] flex flex-col group/card">
            <div className="flex items-center justify-between mb-4 border-b border-border/50 pb-4">
              <div>
                <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                  Net Daily P&L 
                  <Tooltip content="A summary of your daily net performance across all assets.">
                    <TooltipTrigger asChild>
                      <span className="cursor-help inline-flex">
                        <Info size={14} className="text-muted-foreground hover:text-foreground transition-colors" />
                      </span>
                    </TooltipTrigger>
                  </Tooltip>
                </h3>
                <p className="text-xs text-muted-foreground mt-1">Your recent performance broken down by day</p>
              </div>
              <div className="flex items-center gap-2">
                <Link href="/dashboard/analytics" className="text-xs font-semibold text-primary hover:underline flex items-center gap-1 mr-2">
                  Analytics
                </Link>
                <Link href="/dashboard/calendar" className="text-xs font-medium text-foreground bg-secondary hover:bg-secondary/80 border border-border px-3 py-1.5 rounded-md flex items-center gap-1.5 transition-colors">
                  View Calendar <CalendarIcon size={14} />
                </Link>
              </div>
            </div>
            
            <div className="grid grid-cols-2 px-2 py-1 text-xs font-semibold text-muted-foreground border-b border-border/20 mb-2">
              <div>Date</div>
              <div className="text-right">Net Profit / Loss</div>
            </div>
            
                          <div className="flex-1 min-h-0 overflow-y-auto pr-2 custom-scrollbar">
                {recentDailyPnl.length === 0 ? <div className="text-center text-sm text-muted-foreground py-12">No recent daily P&L data</div> :               <BlurGlideHover
                  className="flex flex-col gap-1"
                  itemClassName="relative rounded-lg"
                  items={recentDailyPnlItems}
                  renderItem={(day: any) => (
                    <Link href={`/dashboard/calendar?date=${day.date}`} className="block w-full h-full">
                      <div className="flex justify-between items-center p-3 rounded-lg border border-transparent transition-all duration-300 group sm:hover:bg-black/5 dark:sm:hover:bg-white/5">
                        <span className="text-sm text-muted-foreground sm:group-hover:text-foreground font-medium transition-colors">{day.date}</span>
                        <span className={`text-sm font-bold ${day.pnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                          {day.pnl >= 0 ? "+" : ""}{currency === "USD" ? "$" : "\u20B9"}{formatNumberSystem(Math.abs(day.pnl), currency, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </div>
                    </Link>
                  )}
                />}
              </div>
            </MagicCard>
        </motion.div>
      </div>

      {/* Bottom Row (Stage 3: Smooth progressive reveal) */}
      <div className={`grid grid-cols-1 gap-6 transition-all duration-500 ease-out ${renderStage >= 3 ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3 pointer-events-none"}`}>
        <motion.div variants={item} className="h-[400px]">
          <MagicCard className="flex flex-col bg-card w-full h-full border border-border/50 rounded-xl">
            <div className="p-6 pb-4 border-b border-border/50 flex items-center justify-between z-20 bg-card">
              <div className="flex gap-4">
                <h3 className="text-sm font-semibold text-foreground border-b-2 border-emerald-500 pb-2">Recent trades</h3>
                <h3 className="text-sm font-semibold text-muted-foreground pb-2 hover:text-foreground cursor-pointer transition-colors">Open positions</h3>
              </div>
            </div>
            <div className="relative flex-1">
              <div className="hidden md:grid grid-cols-4 px-6 py-2 border-b border-border/30 text-xs font-semibold text-muted-foreground">
                <div className="col-span-2">Symbol & Setup</div>
                <div>Close Date</div>
                <div className="text-right">Net P&L</div>
              </div>
              <ScrollArea className="w-full h-[300px]">
                <div className="px-3 sm:px-6 py-2 flex flex-col">
                  {loading ? (
                    <div className="space-y-4 animate-pulse pt-2">
                      {[1, 2, 3, 4].map(i => (
                        <div key={i} className="grid grid-cols-4 items-center py-3 border-b border-border/20">
                           <div className="col-span-2 flex items-center gap-3"><div className="w-8 h-8 bg-muted rounded-full"></div><div className="h-4 bg-muted w-24 rounded"></div></div>
                           <div className="h-4 bg-muted w-20 rounded"></div>
                           <div className="h-4 bg-muted w-16 rounded justify-self-end"></div>
                        </div>
                      ))}
                    </div>
                  ) : displayTrades.length === 0 ? (
                    <div className="text-center text-sm text-muted-foreground py-8">
                      No trades recorded for {getAccountName(activeAccountId)} yet.
                    </div>
                  ) : (
                                        <BlurGlideHover
                      className="flex flex-col"
                      itemClassName="relative rounded-lg mb-1"
                      items={recentTradeItems}
                      renderItem={(trade: any) => (
                        <Link href={`/dashboard/journal?trade=${trade.id}`} className="block w-full h-full">
                          <div className="hidden md:grid grid-cols-4 items-center px-2 py-3 border border-transparent rounded-lg transition-all duration-300 group">
                            <div className="col-span-2 flex items-center gap-3">
                              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${trade.realizedPnl >= 0 ? "bg-emerald-500/10 text-emerald-500" : "bg-rose-500/10 text-rose-500"}`}>
                                {trade.realizedPnl >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                              </div>
                              <div>
                                <div className="text-sm font-bold text-foreground flex items-center gap-2">
                                  {trade.symbol}
                                  {trade.setup && <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-secondary text-muted-foreground">{trade.setup}</span>}
                                </div>
                                <div className="mt-1 flex items-center gap-1.5">
                                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                                    trade.side === 'LONG'
                                      ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                                      : 'bg-rose-500/10 text-rose-500 border-rose-500/20'
                                  }`}>
                                    {trade.side === 'LONG' ? 'Long' : 'Short'}
                                  </span>
                                  <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-secondary text-muted-foreground border border-border/50">
                                    {trade.originalCurrency === 'INR' ? 'INR (₹)' : 'USD ($)'}
                                  </span>
                                  {(() => {
                                    const accCat = getTradeAccountCategory(trade);
                                    return (
                                      <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded border font-mono ${
                                        accCat === 'profile_2' || accCat === 'binary' ? 'bg-blue-500/10 text-blue-500 dark:text-blue-400 border-blue-500/20' : accCat === 'profile_3' || accCat === 'additional' || accCat === 'other' ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20' : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                                      }`}>
                                        {trade.accountName || getAccountName(accCat)}
                                      </span>
                                    );
                                  })()}
                                </div>
                              </div>
                            </div>
                            <div className="text-xs text-muted-foreground font-medium">
                              {new Date(trade.closedAt || trade.openedAt).toLocaleDateString()}
                            </div>
                            <div className={`text-right text-sm font-bold ${Number(trade.originalPnl ?? trade.realizedPnl) >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                              <div>
                                {Number(trade.originalPnl ?? trade.realizedPnl) >= 0 ? "+" : "-"}
                                {trade.originalCurrency === "INR" ? "₹" : "$"}
                                {formatCompactNumber(Math.abs(Number(trade.originalPnl ?? trade.realizedPnl) || 0), trade.originalCurrency || "USD")}
                              </div>
                              {trade.originalCurrency && trade.originalCurrency !== currency && (
                                <div className="text-[10px] text-muted-foreground font-normal font-mono">
                                  ≈ {Number(trade.realizedPnl) >= 0 ? "+" : "-"}{currency === "USD" ? "$" : "₹"}{formatCompactNumber(Math.abs(Number(trade.realizedPnl) || 0), currency)}
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Mobile Recent Trade Card */}
                          <div className="flex md:hidden items-center justify-between p-3 rounded-xl border border-border/70 bg-card/70 hover:bg-card transition-colors">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${trade.realizedPnl >= 0 ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20" : "bg-rose-500/10 text-rose-500 border border-rose-500/20"}`}>
                                {trade.realizedPnl >= 0 ? <ArrowUpRight size={15} /> : <ArrowDownRight size={15} />}
                              </div>
                              <div className="min-w-0 flex flex-col">
                                <div className="flex items-center gap-1.5 truncate">
                                  <span className="text-sm font-bold text-foreground truncate">{trade.symbol}</span>
                                  <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full border ${
                                    trade.side === 'LONG' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : 'bg-rose-500/10 text-rose-500 border-rose-500/20'
                                  }`}>
                                    {trade.side === 'LONG' ? 'Long' : 'Short'}
                                  </span>
                                </div>
                                <span className="text-[11px] text-muted-foreground font-mono mt-0.5 truncate">
                                  {new Date(trade.closedAt || trade.openedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                                  {trade.setup && ` • ${trade.setup}`}
                                </span>
                              </div>
                            </div>
                            <div className="flex flex-col items-end shrink-0 pl-2">
                              <span className={`text-sm font-bold font-mono tabular-nums ${Number(trade.originalPnl ?? trade.realizedPnl) >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                                {Number(trade.originalPnl ?? trade.realizedPnl) >= 0 ? "+" : "-"}
                                {trade.originalCurrency === "INR" ? "₹" : "$"}
                                {formatCompactNumber(Math.abs(Number(trade.originalPnl ?? trade.realizedPnl) || 0), trade.originalCurrency || "USD")}
                              </span>
                            </div>
                          </div>
                        </Link>
                      )}
                    />
                  )}
                </div>
              </ScrollArea>
            </div>
          </MagicCard>
        </motion.div>
      </div>
      </div>
    </motion.div>
  );
}








