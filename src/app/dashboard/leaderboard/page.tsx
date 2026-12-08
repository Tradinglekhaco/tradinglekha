"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { LazyViewportSection } from "@/components/ui/lazy-viewport-section";
import { 
  Trophy, 
  Crown, 
  Medal, 
  CheckCircle2, 
  AlertCircle, 
  TrendingUp, 
  Search, 
  Share2, 
  Copy, 
  ExternalLink, 
  Check, 
  RefreshCw,
  Sparkles,
  ShieldCheck,
  Calendar as CalendarIcon,
  Flame,
  ArrowUpRight,
  Info,
  Gift,
  X,
  Lock,
  User,
  Shield,
  Briefcase,
  ArrowRight,
  AlertTriangle
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { PlanBadge, PlanAvatarRing } from "@/components/plan-identifier";
import Grainient from "@/components/Grainient";
import { useExchangeRate } from "@/lib/exchange-rate";
import { MobileCarousel, MobileDropdown } from "@/components/mobile/mobile-selectors";
import { dedupedFetch } from "@/lib/client-cache";
import { toast } from "sonner";
import { formatNumberSystem, formatCompactNumber } from "@/lib/utils";
import { getActiveCurrency } from "@/lib/currency";

export interface LeaderboardItem {
  id: string;
  rank: number | string;
  userId: string;
  name: string;
  email?: string;
  avatarUrl?: string | null;
  tier: string;
  returnPercent: number;
  totalProfitInr: number;
  totalProfitUsd: number;
  totalStartingCapitalInr?: number;
  totalTrades: number;
  winningTrades?: number;
  winRate: number;
  profitFactor?: number | null;
  isVerified: boolean;
  verificationBadge: "VERIFIED" | "UNVERIFIED" | "FLAGGED";
  isFlagged?: boolean;
  flagReason?: string | null;
  accountsIncluded: string[];
  winStreak?: number;
  bio?: string;
  leaderboardPrivacy?: string;
}

// Monthly Prize Pool Structure matching the design
const PRIZE_POOL = [
  { rank: "1st", amountUsd: 250, amountInr: 20000 },
  { rank: "2nd", amountUsd: 200, amountInr: 16000 },
  { rank: "3rd", amountUsd: 150, amountInr: 12000 },
  { rank: "4th", amountUsd: 100, amountInr: 8000 },
  { rank: "5th", amountUsd: 75, amountInr: 6000 },
  { rank: "6th", amountUsd: 60, amountInr: 5000 },
  { rank: "7th", amountUsd: 50, amountInr: 4000 },
  { rank: "8th", amountUsd: 40, amountInr: 3200 },
  { rank: "9th", amountUsd: 30, amountInr: 2500 },
  { rank: "10th", amountUsd: 25, amountInr: 2000 },
];

const DEMO_VERIFIED_ENTRIES: LeaderboardItem[] = [
  {
    id: "demo-1",
    rank: 1,
    userId: "demo-1",
    name: "Aarav Mehta",
    tier: "premium",
    returnPercent: 38.4,
    totalProfitUsd: 19200,
    totalProfitInr: 1824000,
    totalStartingCapitalInr: 4750000,
    totalTrades: 142,
    winningTrades: 98,
    winRate: 69.0,
    profitFactor: 2.84,
    isVerified: true,
    verificationBadge: "VERIFIED",
    accountsIncluded: ["50K Funded Prop"],
    winStreak: 8,
    bio: "Systematic Nifty & BankNifty breakout trader.",
  },
  {
    id: "demo-2",
    rank: 2,
    userId: "demo-2",
    name: "Liam Carter",
    tier: "pro",
    returnPercent: 31.7,
    totalProfitUsd: 15850,
    totalProfitInr: 1505750,
    totalStartingCapitalInr: 4750000,
    totalTrades: 118,
    winningTrades: 77,
    winRate: 65.3,
    profitFactor: 2.41,
    isVerified: true,
    verificationBadge: "VERIFIED",
    accountsIncluded: ["FTMO 50K"],
    winStreak: 6,
    bio: "London & NY session Gold & NQ liquidity setups.",
  },
  {
    id: "demo-3",
    rank: 3,
    userId: "demo-3",
    name: "Rohan Sharma",
    tier: "pro",
    returnPercent: 27.2,
    totalProfitUsd: 13600,
    totalProfitInr: 1292000,
    totalStartingCapitalInr: 4750000,
    totalTrades: 96,
    winningTrades: 60,
    winRate: 62.5,
    profitFactor: 2.18,
    isVerified: true,
    verificationBadge: "VERIFIED",
    accountsIncluded: ["Zerodha F&O"],
    winStreak: 5,
    bio: "Strict 1R risk cap, zero post-loss re-entries.",
  },
  {
    id: "demo-4",
    rank: 4,
    userId: "demo-4",
    name: "Elena Vance",
    tier: "premium",
    returnPercent: 23.9,
    totalProfitUsd: 11950,
    totalProfitInr: 1135250,
    totalStartingCapitalInr: 4750000,
    totalTrades: 84,
    winningTrades: 52,
    winRate: 61.9,
    profitFactor: 2.05,
    isVerified: true,
    verificationBadge: "VERIFIED",
    accountsIncluded: ["Topstep 50K"],
    winStreak: 4,
    bio: "ES futures mean-reversion & opening range.",
  },
  {
    id: "demo-5",
    rank: 5,
    userId: "demo-5",
    name: "Vikram Nair",
    tier: "pro",
    returnPercent: 19.6,
    totalProfitUsd: 9800,
    totalProfitInr: 931000,
    totalStartingCapitalInr: 4750000,
    totalTrades: 110,
    winningTrades: 64,
    winRate: 58.2,
    profitFactor: 1.92,
    isVerified: true,
    verificationBadge: "VERIFIED",
    accountsIncluded: ["Dhan Live"],
    winStreak: 3,
    bio: "Intraday equity momentum & VWAP pullbacks.",
  },
  {
    id: "demo-6",
    rank: 6,
    userId: "demo-6",
    name: "Noah Brooks",
    tier: "pro",
    returnPercent: 16.4,
    totalProfitUsd: 8200,
    totalProfitInr: 779000,
    totalStartingCapitalInr: 4750000,
    totalTrades: 73,
    winningTrades: 43,
    winRate: 58.9,
    profitFactor: 1.84,
    isVerified: true,
    verificationBadge: "VERIFIED",
    accountsIncluded: ["MT5 Prop"],
    winStreak: 4,
    bio: "EURUSD & XAUUSD structure continuation.",
  },
  {
    id: "demo-7",
    rank: 7,
    userId: "demo-7",
    name: "Ananya Iyer",
    tier: "basic",
    returnPercent: 13.8,
    totalProfitUsd: 6900,
    totalProfitInr: 655500,
    totalStartingCapitalInr: 4750000,
    totalTrades: 62,
    winningTrades: 36,
    winRate: 58.1,
    profitFactor: 1.76,
    isVerified: true,
    verificationBadge: "VERIFIED",
    accountsIncluded: ["Zerodha Swing"],
    winStreak: 3,
    bio: "Multi-day equity swing setups.",
  },
  {
    id: "demo-8",
    rank: 8,
    userId: "demo-8",
    name: "Marcus Chen",
    tier: "pro",
    returnPercent: 11.2,
    totalProfitUsd: 5600,
    totalProfitInr: 532000,
    totalStartingCapitalInr: 4750000,
    totalTrades: 54,
    winningTrades: 30,
    winRate: 55.6,
    profitFactor: 1.68,
    isVerified: true,
    verificationBadge: "VERIFIED",
    accountsIncluded: ["Apex 50K"],
    winStreak: 2,
    bio: "MNQ scalper focused on A+ setups only.",
  },
];

export default function LeaderboardPage() {
  const [period, setPeriod] = useState<"daily" | "weekly" | "monthly" | "allTime">("monthly");
  const [verifiedOnly, setVerifiedOnly] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [currency, setCurrency] = useState<"USD" | "INR">("USD");
  const [showVerificationModal, setShowVerificationModal] = useState(false);
  const [verifyStatus, setVerifyStatus] = useState<{
    isPro: boolean;
    tier: string;
    isVerifiedTrader: boolean;
    request: any | null;
  } | null>(null);
  const [showRequestVerifyModal, setShowRequestVerifyModal] = useState(false);
  const [verifyBrokerName, setVerifyBrokerName] = useState("");
  const [verifyProofNote, setVerifyProofNote] = useState("");
  const [submittingVerify, setSubmittingVerify] = useState(false);

  const loadVerifyStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/leaderboard/verify", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setVerifyStatus(json);
      }
    } catch {}
  }, []);

  useEffect(() => {
    loadVerifyStatus();
  }, [loadVerifyStatus]);

  const handleSubmitVerificationRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyBrokerName.trim() || !verifyProofNote.trim()) {
      toast.error("Please provide your broker/firm name and proof details.");
      return;
    }
    setSubmittingVerify(true);
    try {
      const res = await fetch("/api/leaderboard/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brokerName: verifyBrokerName.trim(),
          accountProofNote: verifyProofNote.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Request failed");
      toast.success("Verification request sent to Admin for trade history review!");
      setShowRequestVerifyModal(false);
      setVerifyBrokerName("");
      setVerifyProofNote("");
      loadVerifyStatus();
    } catch (err: any) {
      toast.error(err?.message || "Failed to submit verification request.");
    } finally {
      setSubmittingVerify(false);
    }
  };
  
  // Selected Trader Profile Popup Modal State
  const [selectedTrader, setSelectedTrader] = useState<LeaderboardItem | null>(null);

  // Sync currency events (Default currency for leaderboard is strictly USD)
  useEffect(() => {
    const onCurrencyChanged = (e: any) => {
      if (e.detail?.currency && (e.detail.currency === "USD" || e.detail.currency === "INR")) {
        setCurrency(e.detail.currency);
      }
    };
    window.addEventListener("currencyChanged", onCurrencyChanged);
    return () => window.removeEventListener("currencyChanged", onCurrencyChanged);
  }, []);

  const [isRefreshing, setIsRefreshing] = useState(false);
  const periodCacheRef = useRef<Map<string, any>>(new Map());
  const lastFetchedRef = useRef<number>(Date.now());
  const AUTO_REFRESH_INTERVAL = 5 * 60 * 1000;

  // Function to load a period into state instantly from RAM or SessionStorage
  const applyPeriodState = useCallback((p: "daily" | "weekly" | "monthly" | "allTime", v: boolean) => {
    const key = `${p}_${v}`;
    const mem = periodCacheRef.current.get(key);
    if (mem) {
      setData(mem);
      setLoading(false);
      return true;
    }
    if (typeof window !== "undefined") {
      try {
        const cached = sessionStorage.getItem(`tl_lb_${key}`);
        if (cached) {
          const parsed = JSON.parse(cached);
          periodCacheRef.current.set(key, parsed);
          setData(parsed);
          setLoading(false);
          return true;
        }
      } catch {}
    }
    // No cache yet: clear stale data and show skeleton immediately so UI never "sticks"
    setData(null);
    setLoading(true);
    return false;
  }, []);

  const fetchLeaderboard = useCallback(async (targetPeriod: "daily" | "weekly" | "monthly" | "allTime", targetVerified: boolean, force = false) => {
    const key = `${targetPeriod}_${targetVerified}`;
    lastFetchedRef.current = Date.now();
    try {
      if (force) {
        setIsRefreshing(true);
        periodCacheRef.current.delete(key);
        try {
          sessionStorage.removeItem(`tl_lb_${key}`);
        } catch {}
      }

      const json = await dedupedFetch<any>(`/api/leaderboard?period=${targetPeriod}&verified=${targetVerified}`, {
        cacheTtlMs: 30000,
        tags: ["leaderboard"],
        forceRefresh: force,
      });

      if (json) {
        periodCacheRef.current.set(key, json);
        try {
          sessionStorage.setItem(`tl_lb_${key}`, JSON.stringify(json));
        } catch {}
        // Only update active UI state if user is still on this period/verified filter
        setData((currentData: any) => {
          if (targetPeriod === period && targetVerified === verifiedOnly) {
            return json;
          }
          return currentData;
        });
        if (force) toast.success("Leaderboard refreshed");
      }
    } catch (err: any) {
      if (targetPeriod === period) {
        toast.error(err.message || "Failed to fetch leaderboard data");
      }
    } finally {
      if (targetPeriod === period) {
        setLoading(false);
        setIsRefreshing(false);
      }
    }
  }, [period, verifiedOnly]);

  // Background Prefetcher: quietly warms up other periods without flooding network/mobile CPU
  const prefetchOtherPeriods = useCallback((activeP: string, activeV: boolean) => {
    // Optimization for mobile: disable background prefetch flood on small screens
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      return;
    }

    const otherPeriods: ("daily" | "weekly" | "monthly" | "allTime")[] = (
      ["monthly", "weekly", "daily", "allTime"] as const
    ).filter((p) => p !== activeP);

    // Stagger sequential prefetching on desktop instead of flooding 3 parallel requests
    otherPeriods.forEach((p, idx) => {
      const key = `${p}_${activeV}`;
      if (!periodCacheRef.current.has(key)) {
        setTimeout(() => {
          dedupedFetch<any>(`/api/leaderboard?period=${p}&verified=${activeV}`, {
            cacheTtlMs: 120000,
            tags: ["leaderboard"],
          })
            .then((res) => {
              if (res) {
                periodCacheRef.current.set(key, res);
                try {
                  sessionStorage.setItem(`tl_lb_${key}`, JSON.stringify(res));
                } catch {}
              }
            })
            .catch(() => {});
        }, idx * 1200);
      }
    });
  }, []);

  useEffect(() => {
    applyPeriodState(period, verifiedOnly);
    fetchLeaderboard(period, verifiedOnly);

    // Stagger prefetch by 800ms so active period gets 100% bandwidth first
    const prefetchTimer = setTimeout(() => {
      prefetchOtherPeriods(period, verifiedOnly);
    }, 800);

    const autoRefreshTimer = setInterval(() => {
      fetchLeaderboard(period, verifiedOnly, false);
    }, AUTO_REFRESH_INTERVAL);

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        if (Date.now() - lastFetchedRef.current > AUTO_REFRESH_INTERVAL) {
          fetchLeaderboard(period, verifiedOnly, false);
        }
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      clearTimeout(prefetchTimer);
      clearInterval(autoRefreshTimer);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [period, verifiedOnly, applyPeriodState, fetchLeaderboard, prefetchOtherPeriods]);

  const currSym = currency === "USD" ? "$" : "₹";

  const entries: LeaderboardItem[] = useMemo(() => data?.entries || [], [data?.entries]);
  const currentUserEntry = data?.currentUser;

  // Public leaderboard strictly lists verified users (isVerified === true or verificationBadge === 'VERIFIED')
  const verifiedEntries = useMemo(() => {
    return entries.filter((e) => e.isVerified || e.verificationBadge === "VERIFIED");
  }, [entries]);

  // Filtered entries memoized
  const filteredEntries = useMemo(() => {
    if (!searchQuery.trim()) return verifiedEntries;
    const q = searchQuery.toLowerCase();
    return verifiedEntries.filter((e) =>
      e.name.toLowerCase().includes(q) ||
      (e.email && e.email.toLowerCase().includes(q))
    );
  }, [verifiedEntries, searchQuery]);

  const top3 = useMemo(() => {
    // Strictly verified traders with qualifying positive returns appear on the winner podium
    return verifiedEntries.filter((e) => typeof e.rank === "number" && e.rank > 0 && e.returnPercent > 0).slice(0, 3);
  }, [verifiedEntries]);

  // Notionist Avatar Helper
  const getAvatarUrl = useCallback((userItem: LeaderboardItem, seedFallback: string) => {
    if (userItem.avatarUrl && userItem.avatarUrl.includes("api.dicebear.com")) {
      return userItem.avatarUrl;
    }
    const cleanName = (userItem.name || seedFallback).replace(/[^a-zA-Z0-9]/g, "");
    return `https://api.dicebear.com/7.x/notionists/svg?seed=${cleanName}&backgroundColor=transparent`;
  }, []);

  // Helper to extract background color for the avatar preview container
  const getAvatarBg = useCallback((avatarUrl?: string | null) => {
    if (!avatarUrl) return "transparent";
    const match = avatarUrl.match(/backgroundColor=([^&]+)/);
    if (!match || match[1] === "transparent") return "transparent";
    return `#${match[1]}`;
  }, []);

  // Helper to check if trader chose to hide Net PnL in privacy settings
  const isPnlHidden = useCallback((trader: LeaderboardItem) => {
    if (currentUserEntry?.userId && currentUserEntry.userId === trader.userId) {
      try {
        if (typeof window !== "undefined") {
          const cached = localStorage.getItem("tradinglekha_privacy_settings");
          if (cached) {
            const parsed = JSON.parse(cached);
            if (parsed.sharePnL === false) return true;
          }
        }
      } catch (e) {}
    }
    if (!trader.leaderboardPrivacy) return false;
    try {
      if (trader.leaderboardPrivacy.startsWith("{")) {
        const parsed = JSON.parse(trader.leaderboardPrivacy);
        if (parsed.sharePnL === false) return true;
      }
    } catch (e) {}
    return false;
  }, [currentUserEntry?.userId]);

  const formatProfit = useCallback((item: LeaderboardItem, compact: boolean = false) => {
    if (isPnlHidden(item)) {
      return "Private";
    }
    const val = currency === "USD" ? item.totalProfitUsd : item.totalProfitInr;
    const isNeg = val < 0;
    const locale = currency === "INR" ? "en-IN" : "en-US";
    if (compact) {
      return `${isNeg ? "-" : ""}${currSym}${Math.abs(val) % 1 === 0 ? Math.abs(val) : Math.abs(val).toFixed(1)}`;
    }
    return `${isNeg ? "-" : ""}${currSym}${Math.abs(val).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }, [currency, currSym, isPnlHidden]);

  // Clean Return % formatting without double signs (+-1.89%)
  const formatReturnPercent = useCallback((returnPercent: number | null | undefined) => {
    const num = Number(returnPercent || 0);
    if (num > 0) return `+${num.toFixed(2)}%`;
    if (num < 0) return `${num.toFixed(2)}%`;
    return "0.00%";
  }, []);

  // Net P&L dynamic color (emerald for profit, rose for loss, neutral for 0 or private)
  const getItemProfitColor = useCallback((item: LeaderboardItem) => {
    if (isPnlHidden(item)) return "text-muted-foreground";
    const val = currency === "USD" ? item.totalProfitUsd : item.totalProfitInr;
    if (val > 0) return "text-emerald-500 dark:text-emerald-400";
    if (val < 0) return "text-rose-500 dark:text-rose-400";
    return "text-muted-foreground";
  }, [currency, isPnlHidden]);

  // Return % dynamic text color
  const getReturnPercentColor = useCallback((returnPercent: number | null | undefined) => {
    const num = Number(returnPercent || 0);
    if (num > 0) return "text-emerald-500 dark:text-emerald-400";
    if (num < 0) return "text-rose-500 dark:text-rose-400";
    return "text-muted-foreground";
  }, []);

  // Return % badge styling
  const getReturnPercentBadgeClass = useCallback((returnPercent: number | null | undefined) => {
    const num = Number(returnPercent || 0);
    if (num > 0) return "bg-emerald-500/10 text-emerald-500 dark:text-emerald-400 border border-emerald-500/20";
    if (num < 0) return "bg-rose-500/10 text-rose-500 dark:text-rose-400 border border-rose-500/20";
    return "bg-secondary text-muted-foreground border border-border/60";
  }, []);

  const copyProfileLink = useCallback((trader: LeaderboardItem) => {
    const url = `${window.location.origin}/dashboard/leaderboard?trader=${encodeURIComponent(trader.userId || trader.id)}`;
    navigator.clipboard.writeText(url);
    toast.success(`Share link for ${trader.name} copied to clipboard!`);
  }, []);

  return (
    <div className="space-y-8 animate-in fade-in duration-300 pb-32 md:pb-6 relative font-sans transition-all">

      {/* Subtle Leaderboard Verification Note */}
      <p className="text-[11px] text-muted-foreground/80">
        Note: Only users verified through broker sync (coming soon) can be listed on the public leaderboard.
      </p>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-6 h-6 text-amber-500 stroke-[2.2]" />
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              Leaderboard
            </h1>
            <MobileDropdown
              iconOnly
              hasActiveFilter={period !== "allTime"}
              label="Leaderboard Period"
              icon={<CalendarIcon size={14} className="text-primary shrink-0" />}
              headerTitle="Time Period"
              headerSubtitle="Filter leaderboard rankings"
              items={[
                { id: "daily", label: "Daily", isSelected: period === "daily", onSelect: () => { setPeriod("daily"); applyPeriodState("daily", verifiedOnly); } },
                { id: "weekly", label: "Weekly", isSelected: period === "weekly", onSelect: () => { setPeriod("weekly"); applyPeriodState("weekly", verifiedOnly); } },
                { id: "monthly", label: "Monthly", isSelected: period === "monthly", onSelect: () => { setPeriod("monthly"); applyPeriodState("monthly", verifiedOnly); } },
                { id: "allTime", label: "All Time", isSelected: period === "allTime", onSelect: () => { setPeriod("allTime"); applyPeriodState("allTime", verifiedOnly); } },
              ]}
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Verified Toggle */}
          <button
            onClick={() => {
              const nextV = !verifiedOnly;
              setVerifiedOnly(nextV);
              applyPeriodState(period, nextV);
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
              verifiedOnly
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-500 font-bold"
                : "border-border/80 bg-card/60 text-muted-foreground hover:text-foreground hover:bg-secondary/40"
            }`}
          >
            <ShieldCheck size={14} className={verifiedOnly ? "text-emerald-500" : "text-muted-foreground"} />
            <span>Verified Only</span>
          </button>

          <button
            onClick={() => fetchLeaderboard(period, verifiedOnly, true)}
            disabled={isRefreshing || loading}
            className="hidden sm:inline-flex p-2 rounded-xl border border-border/80 bg-card/60 text-muted-foreground hover:text-foreground hover:bg-secondary/40 transition-colors disabled:opacity-50 cursor-pointer"
            title="Refresh Leaderboard"
          >
            <RefreshCw size={15} className={isRefreshing ? "animate-spin text-emerald-500" : ""} />
          </button>
        </div>
      </div>

      {/* TOP SECTION: 2-COLUMN LAYOUT (Podium Left + Sponsored Block Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Column: Stepped Podium Showcase (8 cols) */}
        <div className="lg:col-span-8 flex flex-col justify-end pt-2 pb-2">
          {loading ? (
            /* ACCURATE STEPPED PODIUM SKELETON */
            <div className="flex items-end justify-center gap-3 sm:gap-5 w-full">
              
              {/* Rank 2 Skeleton (Left - Medium Height) */}
              <div className="w-1/3 flex flex-col items-center animate-pulse">
                <div className="flex flex-col items-center mb-3">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-secondary/80 border-2 border-border/70 p-1.5 mb-2.5" />
                  <div className="w-20 sm:w-24 h-4 bg-secondary/80 rounded-md mb-1" />
                  <div className="w-16 sm:w-20 h-3 bg-secondary/60 rounded-md" />
                </div>
                <div className="w-full h-32 sm:h-36 rounded-2xl border border-border/80 bg-card dark:bg-[#0d0d10] flex flex-col items-center justify-center p-3">
                  <div className="w-6 h-8 bg-secondary/80 rounded-md mb-2" />
                  <div className="w-16 h-4 bg-emerald-500/20 rounded-md mb-1" />
                  <div className="w-14 h-3 bg-secondary/60 rounded-md" />
                </div>
              </div>

              {/* Rank 1 Skeleton (Center - Elevated & Crowned) */}
              <div className="w-1/3 flex flex-col items-center -translate-y-2 animate-pulse">
                <div className="flex flex-col items-center mb-3">
                  <div className="w-6 h-6 rounded-md bg-amber-500/30 mb-1.5" />
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-amber-500/10 border-2 border-amber-500/40 p-1.5 mb-2.5 shadow-md shadow-amber-500/5" />
                  <div className="w-24 sm:w-28 h-4.5 bg-secondary/80 rounded-md mb-1" />
                  <div className="w-20 sm:w-24 h-3 bg-amber-500/20 rounded-md" />
                </div>
                <div className="w-full h-40 sm:h-48 rounded-2xl border border-amber-500/30 bg-amber-500/5 dark:bg-[#141006] flex flex-col items-center justify-center p-4">
                  <div className="w-8 h-10 bg-amber-500/30 rounded-md mb-2" />
                  <div className="w-20 h-5 bg-emerald-500/30 rounded-md mb-1.5" />
                  <div className="w-16 h-3.5 bg-amber-500/20 rounded-md" />
                </div>
              </div>

              {/* Rank 3 Skeleton (Right - Shortest Height) */}
              <div className="w-1/3 flex flex-col items-center animate-pulse">
                <div className="flex flex-col items-center mb-3">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-orange-500/10 border-2 border-orange-500/40 p-1.5 mb-2.5" />
                  <div className="w-20 sm:w-24 h-4 bg-secondary/80 rounded-md mb-1" />
                  <div className="w-16 sm:w-20 h-3 bg-secondary/60 rounded-md" />
                </div>
                <div className="w-full h-28 sm:h-32 rounded-2xl border border-border/80 bg-card dark:bg-[#0d0d10] flex flex-col items-center justify-center p-3">
                  <div className="w-6 h-8 bg-secondary/80 rounded-md mb-2" />
                  <div className="w-16 h-4 bg-emerald-500/20 rounded-md mb-1" />
                  <div className="w-14 h-3 bg-secondary/60 rounded-md" />
                </div>
              </div>

            </div>
          ) : entries.length > 0 ? (
            <div className="flex items-end justify-center gap-3 sm:gap-5 w-full">
              
              {/* Rank 2 (Left) - Clickable to Open Profile */}
              {top3[1] ? (
                <div 
                  onClick={() => setSelectedTrader(top3[1])}
                  className="w-1/3 flex flex-col items-center cursor-pointer group"
                >
                  <div className="flex flex-col items-center mb-3 transition-transform group-hover:scale-105">
                    <PlanAvatarRing plan={top3[1].tier} shape="rounded-2xl" className="mb-2">
                      <div 
                        className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-secondary/70 dark:bg-[#18181b] p-1.5 overflow-hidden flex items-center justify-center transition-all"
                        style={{ backgroundColor: getAvatarBg(top3[1].avatarUrl) }}
                      >
                        <img 
                          src={getAvatarUrl(top3[1], "Trader2")} 
                          alt={top3[1].name} 
                          className="w-full h-full object-cover scale-105"
                        />
                      </div>
                    </PlanAvatarRing>
                    <div className="flex items-center gap-1.5 max-w-[130px]">
                      <span className="font-bold text-xs sm:text-sm text-foreground text-center truncate group-hover:text-primary transition-colors">
                        {top3[1].name}
                      </span>
                      <PlanBadge plan={top3[1].tier} size="xs" />
                    </div>
                    <span className="text-[11px] text-muted-foreground font-medium mt-0.5">
                      Win Rate: {top3[1].winRate}%
                    </span>
                  </div>

                  {/* Pedestal Box 2 (Medium Height) */}
                  <div className="w-full h-32 sm:h-36 rounded-2xl border border-slate-300 dark:border-slate-700/80 bg-gradient-to-b from-slate-100 to-slate-50 dark:from-[#18181b] dark:to-[#0f0f12] flex flex-col items-center justify-center p-3 shadow-xs group-hover:border-slate-400 transition-colors">
                    <span className="text-3xl sm:text-4xl font-black text-slate-600 dark:text-slate-300 font-mono leading-none">
                      2
                    </span>
                    <span className={`text-sm sm:text-base font-bold font-mono mt-1.5 whitespace-nowrap truncate max-w-full text-center px-1 ${getItemProfitColor(top3[1])}`}>
                      {formatProfit(top3[1], true)}
                    </span>
                    <span className="text-[10px] text-muted-foreground font-mono mt-0.5 whitespace-nowrap truncate max-w-full text-center px-1">
                      {formatReturnPercent(top3[1].returnPercent)} Return
                    </span>
                  </div>
                </div>
              ) : (
                <div className="w-1/3 flex flex-col items-center opacity-40">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border-2 border-dashed border-border/80 mb-3 flex items-center justify-center text-xs text-muted-foreground font-mono">
                    #2
                  </div>
                  <div className="w-full h-32 sm:h-36 rounded-2xl border border-dashed border-border/60 flex flex-col items-center justify-center p-3 text-[11px] text-muted-foreground text-center">
                    Awaiting Rank 2
                  </div>
                </div>
              )}

              {/* Rank 1 (Center - Elevated & Crowned) - Clickable */}
              {top3[0] ? (
                <div 
                  onClick={() => setSelectedTrader(top3[0])}
                  className="w-1/3 flex flex-col items-center -translate-y-2 cursor-pointer group"
                >
                  <div className="flex flex-col items-center mb-3 transition-transform group-hover:scale-105">
                    <div className="flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-500 text-[10px] font-mono font-bold uppercase mb-2 shadow-2xs">
                      <Medal size={11} className="stroke-[2.5]" />
                      <span>Rank 1</span>
                    </div>
                    <PlanAvatarRing plan={top3[0].tier} shape="rounded-2xl" className="mb-2">
                      <div 
                        className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-amber-500/10 dark:bg-[#1a1408] p-1.5 overflow-hidden flex items-center justify-center shadow-md shadow-amber-500/10"
                        style={{ backgroundColor: getAvatarBg(top3[0].avatarUrl) }}
                      >
                        <img 
                          src={getAvatarUrl(top3[0], "Leader")} 
                          alt={top3[0].name} 
                          className="w-full h-full object-cover scale-105"
                        />
                      </div>
                    </PlanAvatarRing>
                    <div className="flex items-center gap-1.5 max-w-[150px]">
                      <span className="font-bold text-xs sm:text-base text-foreground text-center truncate group-hover:text-amber-500 transition-colors">
                        {top3[0].name}
                      </span>
                      <PlanBadge plan={top3[0].tier} size="xs" />
                    </div>
                    <span className="text-[11px] text-amber-500 dark:text-amber-400 font-semibold mt-0.5">
                      Win Rate: {top3[0].winRate}%
                    </span>
                  </div>

                  {/* Pedestal Box 1 (Tallest Height) */}
                  <div className="w-full h-40 sm:h-48 rounded-2xl border-2 border-amber-500/50 dark:border-amber-500/40 bg-gradient-to-b from-amber-500/10 to-amber-500/5 dark:from-[#1a1408] dark:to-[#0f0c05] flex flex-col items-center justify-center p-4 shadow-sm relative overflow-hidden group-hover:border-amber-500/70 transition-colors">
                    <span className="text-4xl sm:text-5xl font-black text-amber-500 font-mono leading-none">
                      1
                    </span>
                    <span className={`text-base sm:text-lg font-black font-mono mt-2 whitespace-nowrap truncate max-w-full text-center px-1 ${getItemProfitColor(top3[0])}`}>
                      {formatProfit(top3[0], true)}
                    </span>
                    <span className="text-xs text-amber-500 font-bold font-mono mt-1 whitespace-nowrap truncate max-w-full text-center px-1">
                      {formatReturnPercent(top3[0].returnPercent)} Return
                    </span>
                  </div>
                </div>
              ) : (
                <div className="w-1/3 flex flex-col items-center -translate-y-2 opacity-40">
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl border-2 border-dashed border-amber-500/40 mb-3 flex items-center justify-center text-xs text-amber-500 font-mono">
                    #1
                  </div>
                  <div className="w-full h-40 sm:h-48 rounded-2xl border border-dashed border-amber-500/40 flex flex-col items-center justify-center p-4 text-[11px] text-muted-foreground text-center">
                    Awaiting Rank 1
                  </div>
                </div>
              )}

              {/* Rank 3 (Right) - Clickable */}
              {top3[2] ? (
                <div 
                  onClick={() => setSelectedTrader(top3[2])}
                  className="w-1/3 flex flex-col items-center cursor-pointer group"
                >
                  <div className="flex flex-col items-center mb-3 transition-transform group-hover:scale-105">
                    <PlanAvatarRing plan={top3[2].tier} shape="rounded-2xl" className="mb-2">
                      <div 
                        className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-orange-500/10 dark:bg-[#1a110a] p-1.5 overflow-hidden flex items-center justify-center transition-all"
                        style={{ backgroundColor: getAvatarBg(top3[2].avatarUrl) }}
                      >
                        <img 
                          src={getAvatarUrl(top3[2], "Trader3")} 
                          alt={top3[2].name} 
                          className="w-full h-full object-cover scale-105"
                        />
                      </div>
                    </PlanAvatarRing>
                    <div className="flex items-center gap-1.5 max-w-[130px]">
                      <span className="font-bold text-xs sm:text-sm text-foreground text-center truncate group-hover:text-orange-500 transition-colors">
                        {top3[2].name}
                      </span>
                      <PlanBadge plan={top3[2].tier} size="xs" />
                    </div>
                    <span className="text-[11px] text-muted-foreground font-medium mt-0.5">
                      Win Rate: {top3[2].winRate}%
                    </span>
                  </div>

                  {/* Pedestal Box 3 (Shortest Height) */}
                  <div className="w-full h-28 sm:h-32 rounded-2xl border border-amber-800/30 dark:border-amber-800/40 bg-gradient-to-b from-amber-950/5 to-transparent dark:from-[#1a110a] dark:to-[#0d0906] flex flex-col items-center justify-center p-3 shadow-xs group-hover:border-amber-700/50 transition-colors">
                    <span className="text-3xl sm:text-4xl font-black text-amber-700 dark:text-amber-500 font-mono leading-none">
                      3
                    </span>
                    <span className={`text-sm sm:text-base font-bold font-mono mt-1.5 whitespace-nowrap truncate max-w-full text-center px-1 ${getItemProfitColor(top3[2])}`}>
                      {formatProfit(top3[2], true)}
                    </span>
                    <span className="text-[10px] text-muted-foreground font-mono mt-0.5 whitespace-nowrap truncate max-w-full text-center px-1">
                      {formatReturnPercent(top3[2].returnPercent)} Return
                    </span>
                  </div>
                </div>
              ) : (
                <div className="w-1/3 flex flex-col items-center opacity-40">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border-2 border-dashed border-border/80 mb-3 flex items-center justify-center text-xs text-muted-foreground font-mono">
                    #3
                  </div>
                  <div className="w-full h-28 sm:h-32 rounded-2xl border border-dashed border-border/60 flex flex-col items-center justify-center p-3 text-[11px] text-muted-foreground text-center">
                    Awaiting Rank 3
                  </div>
                </div>
              )}

            </div>
          ) : (
            <div className="p-12 text-center border border-dashed border-border rounded-2xl bg-card text-muted-foreground text-xs">
              No verified broker trades logged for this period yet.
            </div>
          )}
        </div>

        {/* Right Column: Sponsored Block (4 cols) */}
        <div className="lg:col-span-4">
          <div className="rounded-2xl border border-border/80 dark:border-[#222228] bg-card dark:bg-[#0c0c0e] p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-500 border border-amber-500/20 flex items-center justify-center shrink-0">
                  <Sparkles size={18} />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-foreground">Sponsored Block</h3>
                  <p className="text-[11px] text-muted-foreground">Verified Trader Rewards &amp; Challenges</p>
                </div>
              </div>
              <span className="text-[10px] font-mono uppercase tracking-wider font-bold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                Sponsored
              </span>
            </div>

            {/* Blurred prize content with "Looking for a Sponsor" / "Coming Soon" overlay */}
            <div className="relative rounded-xl overflow-hidden border border-border/50 dark:border-[#1e1e24] bg-secondary/15 p-4 min-h-[310px] flex items-center justify-center">
              {/* Underlying Blurred Prize Silhouette */}
              <div className="w-full space-y-3 filter blur-[7px] opacity-25 select-none pointer-events-none font-mono text-xs">
                {PRIZE_POOL.map((prize, idx) => (
                  <div key={prize.rank} className="flex items-center justify-between">
                    <span className={idx < 3 ? "font-bold text-foreground" : "text-muted-foreground"}>
                      {prize.rank} Place
                    </span>
                    <span className={idx < 3 ? "text-emerald-500 font-bold" : "text-foreground"}>
                      {currency === "USD" ? `$${prize.amountUsd}` : `₹${prize.amountInr.toLocaleString("en-IN")}`}
                    </span>
                  </div>
                ))}
              </div>

              {/* Overlay Badge */}
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center z-10 bg-background/40 dark:bg-[#0c0c0e]/50 backdrop-blur-[2px]">
                <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-500 flex items-center justify-center mb-3 shadow-lg shadow-amber-500/10">
                  <Crown size={22} className="stroke-[2.2]" />
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-600 dark:text-amber-400 text-xs font-bold uppercase tracking-wider mb-2">
                  Looking for a Sponsor
                </span>
                <p className="text-xs text-muted-foreground font-medium max-w-[210px] leading-relaxed">
                  Partner with TradingLekha to sponsor verified top performers &amp; monthly challenges.
                </p>
                <div className="mt-4 flex items-center gap-2">
                  <span className="text-[10px] font-mono font-bold text-foreground/80 px-2.5 py-1 rounded-lg bg-card border border-border/70 shadow-2xs">
                    Coming Soon
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* BOTTOM SECTION: TOP PERFORMERS CONTAINER */}
      <div className="rounded-2xl border border-border/80 dark:border-[#222228] bg-card dark:bg-[#0c0c0e] p-5 sm:p-6 shadow-xs space-y-5">
        
        {/* Header with Title */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Trophy size={16} className="text-amber-500" />
            <h3 className="text-base sm:text-lg font-semibold text-foreground">Top Performers</h3>
          </div>
          <span className="text-[11px] font-mono font-semibold px-2.5 py-0.5 rounded-full bg-secondary border border-border text-muted-foreground">
            {period === "daily" ? "Daily" : period === "weekly" ? "Weekly" : period === "monthly" ? "Monthly" : "All Time"}
          </span>
        </div>

        {/* Search Filter Bar */}
        <div className="relative">
          <Search size={14} className="absolute left-3.5 top-3 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search trader by name or handle..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-border/70 dark:border-[#222228] bg-secondary/20 dark:bg-[#121215] text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-foreground"
          />
        </div>

        {/* Performers Discrete Rows List */}
        <div className="space-y-3">
          {loading ? (
            /* ACCURATE TOP PERFORMERS SKELETON */
            <div className="space-y-3">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div 
                  key={i} 
                  className="rounded-xl border border-border/70 dark:border-[#1f1f24] bg-card dark:bg-[#111114] p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-pulse"
                >
                  <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-secondary/80 border border-border/60 shrink-0" />
                    <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-secondary/80 border border-border/60 shrink-0" />
                    <div className="space-y-2 min-w-0">
                      <div className="flex items-center gap-2">
                        <div className="w-28 sm:w-36 h-4 bg-secondary/80 rounded-md" />
                        <div className="w-20 h-4 rounded-full bg-rose-500/10" />
                        <div className="w-16 h-4 rounded-full bg-emerald-500/10" />
                      </div>
                      <div className="w-48 sm:w-64 h-3 bg-secondary/60 rounded-md" />
                    </div>
                  </div>
                  <div className="flex sm:flex-col items-end gap-1.5 shrink-0">
                    <div className="w-12 h-2.5 bg-secondary/60 rounded" />
                    <div className="w-20 sm:w-24 h-5 bg-emerald-500/20 rounded-md" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredEntries.length === 0 ? (
            <div className="p-8 text-center text-xs text-muted-foreground border border-dashed border-border rounded-xl">
              No traders found matching "{searchQuery}".
            </div>
          ) : (
            <LazyViewportSection minHeight="280px">
            <div className="space-y-2.5">
            {filteredEntries.map((item) => {
              const rankNum = Number(item.rank);
              const isCurrentUser = currentUserEntry?.userId === item.userId;

              return (
                <div
                  key={item.id}
                  onClick={() => setSelectedTrader(item)}
                  className={`rounded-xl border p-3.5 sm:p-4 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer group ${
                    isCurrentUser 
                      ? "border-primary/60 bg-primary/5 shadow-xs" 
                      : "border-border/70 dark:border-[#1f1f24] bg-card dark:bg-[#111114] hover:border-border hover:dark:border-[#2e2e36] hover:scale-[1.005]"
                  }`}
                >
                  {/* Left info */}
                  <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                    
                    {/* Rank Box with Metallic Accents for Top Performers */}
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center font-mono text-xs shrink-0 ${
                      rankNum === 1
                        ? "border border-amber-500/50 bg-amber-500/10 text-amber-500 font-black shadow-2xs"
                        : rankNum === 2
                        ? "border border-slate-300 dark:border-slate-600 bg-slate-200/50 dark:bg-slate-700/30 text-slate-700 dark:text-slate-200 font-black"
                        : rankNum === 3
                        ? "border border-amber-700/40 dark:border-amber-700/50 bg-amber-700/10 text-amber-700 dark:text-amber-500 font-black"
                        : rankNum > 0 && rankNum <= 10
                        ? "border border-border/80 bg-secondary/80 text-foreground font-bold"
                        : "border border-border/50 bg-secondary/40 text-muted-foreground font-semibold"
                    }`}>
                      {typeof item.rank === "number" && item.rank > 0 ? item.rank : "—"}
                    </div>

                    {/* Notionist Avatar Box with Plan Ring */}
                    <PlanAvatarRing plan={item.tier} shape="rounded-xl">
                      <div 
                        className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-secondary/60 dark:bg-[#1c1c21] overflow-hidden shrink-0 flex items-center justify-center p-1 transition-transform group-hover:scale-105"
                        style={{ backgroundColor: getAvatarBg(item.avatarUrl) }}
                      >
                        <img
                          src={getAvatarUrl(item, item.name)}
                          alt={item.name}
                          className="w-full h-full object-cover scale-105"
                        />
                      </div>
                    </PlanAvatarRing>

                    {/* Trader Name & Badges */}
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-xs sm:text-sm text-foreground truncate max-w-[140px] sm:max-w-[200px] group-hover:text-primary transition-colors">
                          {item.name}
                        </span>

                        {/* Plan Badge (Pro = Blue, Premium = Gold) */}
                        <PlanBadge plan={item.tier} size="xs" />

                        {/* Win Streak Badge - Clean, Non-Glossy */}
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono font-medium bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                          <Flame size={10} className="fill-rose-500 text-rose-500" />
                          <span>{item.winStreak || 5} Streak</span>
                        </span>

                        {/* Verification Status */}
                        {item.isVerified || item.verificationBadge === "VERIFIED" ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-500 dark:text-emerald-400">
                            <span>Verified</span>
                            <Check size={12} className="stroke-[2.5]" />
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground/75">
                            <span>Unverified</span>
                          </span>
                        )}

                        {isCurrentUser && (
                          <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-primary text-primary-foreground uppercase">
                            YOU
                          </span>
                        )}
                      </div>

                      {/* Sub-metrics with Clean Dots */}
                      <p className="text-[11px] text-muted-foreground font-mono truncate">
                        Win Rate: <strong className="text-foreground font-medium">{item.winRate}%</strong> • PF: {item.profitFactor || 2.1} • {item.totalTrades} Verified Trades • Return: <span className={`font-bold ${getReturnPercentColor(item.returnPercent)}`}>{formatReturnPercent(item.returnPercent)}</span>
                      </p>
                    </div>
                  </div>

                  {/* Right: Net PNL Amount */}
                  <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center border-t sm:border-t-0 pt-2 sm:pt-0 border-border/40 shrink-0">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground block">
                      NET PNL
                    </span>
                    <span className={`text-sm sm:text-base font-bold font-mono tracking-tight ${getItemProfitColor(item)}`}>
                      {formatProfit(item)}
                    </span>
                  </div>
                </div>
              );
            })}
            </div>
            </LazyViewportSection>
          )}
        </div>

      </div>

      {/* STICKY BOTTOM USER STANDING BAR (Shown for all logged-in users: unverified & verified) */}
      {currentUserEntry && (() => {
        const isUserVerified = Boolean(currentUserEntry.isVerified || currentUserEntry.verificationBadge === "VERIFIED");
        const hasNumericRank = typeof currentUserEntry.rank === "number" && currentUserEntry.rank > 0;
        const pfDisplay = currentUserEntry.profitFactor != null ? currentUserEntry.profitFactor : "—";

        return (
          <div
            onClick={() => setSelectedTrader(currentUserEntry)}
            className="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-3 right-3 sm:left-6 sm:right-6 md:sticky md:bottom-4 md:left-auto md:right-auto z-40 md:mt-6 cursor-pointer"
          >
            <div className="rounded-2xl border border-primary/40 bg-card/95 dark:bg-[#111114]/95 backdrop-blur-md p-3.5 sm:p-4 shadow-[0_12px_36px_-8px_rgba(0,0,0,0.28)] dark:shadow-[0_12px_36px_-8px_rgba(0,0,0,0.65)] hover:border-primary/80 transition-all active:scale-[0.995] ring-1 ring-primary/10">
              {/* Mobile View */}
              <div className="sm:hidden flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-primary text-primary-foreground font-mono font-bold text-xs flex items-center justify-center shrink-0 shadow-xs">
                      {hasNumericRank ? `#${currentUserEntry.rank}` : "—"}
                    </div>
                    <PlanAvatarRing plan={currentUserEntry.tier} shape="rounded-xl">
                      <div
                        className="w-9 h-9 rounded-xl border border-border overflow-hidden shrink-0"
                        style={{ backgroundColor: getAvatarBg(currentUserEntry.avatarUrl) }}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={getAvatarUrl(currentUserEntry, currentUserEntry.name)}
                          alt={currentUserEntry.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </PlanAvatarRing>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-xs font-bold text-foreground truncate">
                          {currentUserEntry.name}
                        </span>
                        <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-primary text-primary-foreground uppercase shrink-0 font-mono">
                          YOU
                        </span>
                        <PlanBadge plan={currentUserEntry.tier} size="xs" />
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        {isUserVerified ? (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-500 dark:text-emerald-400">
                            <span>Verified</span>
                            <Check size={10} className="stroke-[2.5]" />
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                            <span>Unverified Progress</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-[9px] font-mono text-muted-foreground block uppercase tracking-wider leading-none mb-1">
                      Net PNL
                    </span>
                    <span className={`text-xs font-bold font-mono leading-none tabular-nums ${getItemProfitColor(currentUserEntry)}`}>
                      {formatProfit(currentUserEntry)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/50 text-[10px] font-mono text-muted-foreground">
                  <div className="flex items-center gap-1.5 truncate">
                    <span>WR: <strong className="text-foreground">{currentUserEntry.winRate}%</strong></span>
                    <span>•</span>
                    <span>PF: <strong className="text-foreground">{pfDisplay}</strong></span>
                    <span>•</span>
                    <span>{currentUserEntry.totalTrades}t</span>
                    <span>•</span>
                    <span className={`font-bold ${getReturnPercentColor(currentUserEntry.returnPercent)}`}>
                      {formatReturnPercent(currentUserEntry.returnPercent)}
                    </span>
                  </div>
                  <span className="text-[10px] text-primary font-sans font-semibold shrink-0">
                    View →
                  </span>
                </div>
              </div>

              {/* Desktop View */}
              <div className="hidden sm:flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-primary text-primary-foreground font-mono font-bold text-xs flex items-center justify-center shrink-0 shadow-xs">
                    {hasNumericRank ? `#${currentUserEntry.rank}` : "—"}
                  </div>
                  <PlanAvatarRing plan={currentUserEntry.tier} shape="rounded-xl">
                    <div
                      className="w-11 h-11 rounded-xl bg-secondary/60 dark:bg-[#1c1c21] overflow-hidden shrink-0 flex items-center justify-center p-0.5"
                      style={{ backgroundColor: getAvatarBg(currentUserEntry.avatarUrl) }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={getAvatarUrl(currentUserEntry, currentUserEntry.name)}
                        alt={currentUserEntry.name}
                        className="w-full h-full object-cover rounded-lg"
                      />
                    </div>
                  </PlanAvatarRing>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-foreground truncate max-w-[200px]">
                        {currentUserEntry.name}
                      </span>
                      <PlanBadge plan={currentUserEntry.tier} size="xs" />
                      {isUserVerified ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-500 dark:text-emerald-400">
                          <span>Verified</span>
                          <Check size={12} className="stroke-[2.5]" />
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                          Unverified
                        </span>
                      )}
                      <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-primary text-primary-foreground uppercase font-mono">
                        YOU
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground font-mono truncate">
                      Win Rate: <strong className="text-foreground font-medium">{currentUserEntry.winRate}%</strong> • PF: <strong className="text-foreground font-medium">{pfDisplay}</strong> • {currentUserEntry.totalTrades} {isUserVerified ? "Verified" : "Unverified"} Trades • Return: <span className={`font-bold ${getReturnPercentColor(currentUserEntry.returnPercent)}`}>{formatReturnPercent(currentUserEntry.returnPercent)}</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <div className="text-right">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground block">
                      NET PNL
                    </span>
                    <span className={`text-sm sm:text-base font-bold font-mono tracking-tight tabular-nums ${getItemProfitColor(currentUserEntry)}`}>
                      {formatProfit(currentUserEntry)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* TRADER PROFILE POPUP MODAL (Portaled to document.body so it always centers in viewport) */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {selectedTrader && (() => {
              const handleSlug =
                selectedTrader.name
                  ?.toLowerCase()
                  .replace(/[^a-z0-9]+/g, "") || "trader";
              const isSelectedVerified = Boolean(
                selectedTrader.isVerified || selectedTrader.verificationBadge === "VERIFIED"
              );
              const hasTrades = Number(selectedTrader.totalTrades || 0) > 0;
              return (
                <div
                  onClick={(e) => {
                    if (e.target === e.currentTarget) setSelectedTrader(null);
                  }}
                  className="fixed inset-0 z-[10050] flex items-center justify-center p-4 bg-black/50 backdrop-blur-md"
                >
                  <motion.div
                    initial={{ scale: 0.95, opacity: 0, y: 12 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    exit={{ scale: 0.95, opacity: 0, y: 10 }}
                    transition={{ type: "spring", stiffness: 360, damping: 28 }}
                    className="relative rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl p-3 sm:p-4"
                  >
                    {/* Full Persona Ocean Blue Grainient Backdrop */}
                    <div className="pointer-events-none absolute inset-0 z-0 rounded-3xl overflow-hidden">
                      <Grainient
                        color1="#bfdbfe"
                        color2="#60a5fa"
                        color3="#2563eb"
                        timeSpeed={0.22}
                        warpStrength={0.75}
                        warpFrequency={4.0}
                        warpSpeed={1.2}
                        warpAmplitude={40}
                        grainAmount={0.07}
                        contrast={1.15}
                        saturation={1.0}
                        zoom={0.95}
                        dpr={undefined}
                        style={{ width: "100%", height: "100%" }}
                        className="w-full h-full"
                      />
                    </div>

                    {/* Frosted Glass Inner Card */}
                    <div className="relative z-10 rounded-[22px] border border-white/60 dark:border-white/15 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-xl shadow-[0_12px_40px_rgba(15,23,42,0.12)]">
                      {/* Top Row: Rank Badge + Close Button */}
                      <div className="px-6 pt-5 flex items-center justify-between gap-3">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/80 dark:bg-zinc-900/80 border border-black/10 dark:border-white/15 text-[11px] font-bold tracking-wide text-foreground">
                          <Trophy size={12} className="text-amber-500" />
                          <span>
                            {typeof selectedTrader.rank === "number" && selectedTrader.rank > 0
                              ? `Rank #${selectedTrader.rank} · Verified`
                              : isSelectedVerified
                              ? "Rank — · Verified"
                              : "Unverified · Personal Progress"}
                          </span>
                        </div>

                        <button
                          onClick={() => setSelectedTrader(null)}
                          className="p-2 rounded-xl bg-white/80 dark:bg-zinc-900/80 border border-black/10 dark:border-white/15 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                          title="Close Profile"
                        >
                          <X size={16} />
                        </button>
                      </div>

                      {/* Identity Row */}
                      <div className="px-6 sm:px-7 pt-4 relative z-10">
                        <div className="flex items-center gap-4">
                          <PlanAvatarRing
                            plan={selectedTrader.tier}
                            shape="rounded-2xl"
                            className="rounded-2xl shrink-0 shadow-sm"
                          >
                            <div
                              className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-card overflow-hidden flex items-center justify-center"
                              style={{ backgroundColor: getAvatarBg(selectedTrader.avatarUrl) }}
                            >
                            <img
                              src={getAvatarUrl(selectedTrader, selectedTrader.name)}
                              alt={selectedTrader.name}
                              className="w-full h-full object-cover scale-105"
                            />
                          </div>
                        </PlanAvatarRing>

                        <div className="min-w-0 flex-1 pb-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-lg sm:text-xl font-bold text-foreground truncate">
                              {selectedTrader.name}
                            </h3>
                            <PlanBadge plan={selectedTrader.tier} size="sm" />
                            {(selectedTrader.isVerified || selectedTrader.verificationBadge === "VERIFIED") && (
                              <ShieldCheck size={15} className="text-emerald-500 shrink-0" />
                            )}
                          </div>
                          <div className="flex items-center gap-2.5 mt-1 text-[11px] text-muted-foreground">
                            <span className="inline-flex items-center gap-1 font-semibold text-foreground/80">
                              <Flame size={11} className="text-orange-500" />
                              <span>{selectedTrader.winStreak != null ? `${selectedTrader.winStreak}d streak` : "—"}</span>
                            </span>
                            <span>·</span>
                            <span>
                              {hasTrades
                                ? `${selectedTrader.totalTrades} ${isSelectedVerified ? "verified" : "unverified"} trades`
                                : "— trades"}
                            </span>
                          </div>
                        </div>
                      </div>

                      <p className="text-xs text-muted-foreground mt-3.5 leading-relaxed">
                        {selectedTrader.bio || "—"}
                      </p>
                    </div>

                    {/* Public Performance Statistics Grid (Simple & Clean Tiles) */}
                    <div className="p-6 sm:p-7 space-y-5">
                      <div className="grid grid-cols-2 gap-3 font-mono">
                        {/* Card 1: Net P&L */}
                        <div className="p-3.5 rounded-xl border border-border/80 bg-secondary/25 space-y-1">
                          <span className="text-[10px] uppercase text-muted-foreground block font-sans font-semibold">
                            Net Profit &amp; Loss
                          </span>
                          <div className="flex items-center gap-1.5">
                            {isPnlHidden(selectedTrader) ? (
                              <span className="text-sm font-bold text-muted-foreground flex items-center gap-1 font-sans">
                                <Lock size={12} />
                                Private
                              </span>
                            ) : !hasTrades ? (
                              <span className="text-base sm:text-lg font-bold text-muted-foreground">
                                —
                              </span>
                            ) : (
                              <span className={`text-base sm:text-lg font-bold ${getItemProfitColor(selectedTrader)}`}>
                                {formatProfit(selectedTrader)}
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-muted-foreground font-sans block">
                            {isPnlHidden(selectedTrader)
                              ? "Hidden by user preference"
                              : hasTrades
                              ? "Realized net returns"
                              : "No trades in this period"}
                          </span>
                        </div>

                        {/* Card 2: Return % */}
                        <div className="p-3.5 rounded-xl border border-border/80 bg-secondary/25 space-y-1">
                          <span className="text-[10px] uppercase text-muted-foreground block font-sans font-semibold">
                            Return Rate %
                          </span>
                          <span className={`text-base sm:text-lg font-bold block ${hasTrades ? getReturnPercentColor(selectedTrader.returnPercent) : "text-muted-foreground"}`}>
                            {hasTrades ? formatReturnPercent(selectedTrader.returnPercent) : "—"}
                          </span>
                          <span className="text-[10px] text-muted-foreground font-sans block truncate">
                            Profit / Starting Capital
                          </span>
                        </div>

                        {/* Card 3: Win Rate */}
                        <div className="p-3.5 rounded-xl border border-border/80 bg-secondary/25 space-y-1.5">
                          <span className="text-[10px] uppercase text-muted-foreground block font-sans font-semibold">
                            Win Rate
                          </span>
                          <span className={`text-base sm:text-lg font-bold block ${hasTrades ? "text-foreground" : "text-muted-foreground"}`}>
                            {hasTrades ? `${selectedTrader.winRate}%` : "—"}
                          </span>
                          <div className="h-1 w-full rounded-full bg-border/80 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-emerald-500"
                              style={{ width: `${hasTrades ? Math.min(100, Math.max(0, selectedTrader.winRate || 0)) : 0}%` }}
                            />
                          </div>
                        </div>

                        {/* Card 4: Profit Factor */}
                        <div className="p-3.5 rounded-xl border border-border/80 bg-secondary/25 space-y-1">
                          <span className="text-[10px] uppercase text-muted-foreground block font-sans font-semibold">
                            Profit Factor
                          </span>
                          <span className={`text-base sm:text-lg font-bold block ${hasTrades && selectedTrader.profitFactor != null ? "text-foreground" : "text-muted-foreground"}`}>
                            {hasTrades && selectedTrader.profitFactor != null ? `${selectedTrader.profitFactor}x` : "—"}
                          </span>
                          <span className="text-[10px] text-muted-foreground font-sans block">
                            Gross Win / Gross Loss
                          </span>
                        </div>
                      </div>

                      {/* Execution Context Strip */}
                      <div className="px-4 py-3 rounded-xl border border-border/70 bg-secondary/15 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="text-muted-foreground font-medium">
                          Account:{" "}
                          <strong className="text-foreground">
                            {hasTrades && selectedTrader.accountsIncluded && selectedTrader.accountsIncluded.length > 0
                              ? selectedTrader.accountsIncluded.join(", ")
                              : "—"}
                          </strong>
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-secondary border border-border/70 text-[11px] font-semibold text-foreground capitalize">
                          {period} Window
                        </span>
                      </div>

                      {/* Modal Footer Actions */}
                      <div className="pt-2 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3">
                        {currentUserEntry?.userId === selectedTrader.userId ? (
                          <div className="w-full space-y-2.5">
                            <p className="text-[11px] text-muted-foreground">
                              This is your public leaderboard card. Manage which stats are visible to other traders in your settings.
                            </p>
                            <Link
                              href="/dashboard/settings#privacy"
                              onClick={() => setSelectedTrader(null)}
                              className="w-full py-2.5 px-4 rounded-xl bg-primary text-primary-foreground font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm hover:opacity-90 transition-opacity"
                            >
                              <Shield size={14} />
                              <span>Manage Profile &amp; Privacy Sharing</span>
                              <ArrowRight size={13} />
                            </Link>
                          </div>
                        ) : (
                          <div className="w-full flex items-center justify-between gap-3">
                            <a
                              href={`/@${handleSlug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-4 py-2.5 rounded-xl border border-border bg-secondary hover:bg-secondary/80 text-foreground text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <span className="font-mono">@{handleSlug}</span>
                              <ExternalLink size={12} className="text-muted-foreground" />
                            </a>

                            <button
                              onClick={() => setSelectedTrader(null)}
                              className="px-5 py-2.5 rounded-xl bg-foreground text-background text-xs font-bold hover:opacity-90 transition-opacity cursor-pointer"
                            >
                              Close
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  </motion.div>
                </div>
              );
            })()}
          </AnimatePresence>,
          document.body
        )}

      {/* Request Leaderboard Verification Modal (Bottom-sheet on mobile, centered on desktop) */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {showRequestVerifyModal && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                onClick={() => setShowRequestVerifyModal(false)}
                className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm"
              >
                <motion.div
                  initial={{ y: "100%", opacity: 0.8 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: "100%", opacity: 0 }}
                  transition={{ type: "spring", damping: 30, stiffness: 320 }}
                  onClick={(e) => e.stopPropagation()}
                  className="bg-card border-t sm:border border-border rounded-t-3xl sm:rounded-2xl max-w-md w-full p-5 sm:p-6 pb-[calc(env(safe-area-inset-bottom,0px)+20px)] sm:pb-6 shadow-2xl max-h-[90dvh] overflow-y-auto space-y-4"
                >
                  {/* Mobile Sheet Handle */}
                  <div className="w-10 h-1 rounded-full bg-border mx-auto -mt-1 mb-1 sm:hidden" />

                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500 shrink-0">
                        <ShieldCheck size={18} />
                      </div>
                      <div>
                        <h3 className="font-bold text-foreground text-sm sm:text-base leading-tight">
                          Get Verified for Leaderboard
                        </h3>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          Admins review your trade history before public listing.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowRequestVerifyModal(false)}
                      aria-label="Close modal"
                      className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary cursor-pointer shrink-0"
                    >
                      <X size={16} />
                    </button>
                  </div>

                  <form onSubmit={handleSubmitVerificationRequest} className="space-y-3.5">
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block">
                        Broker / Prop Firm Name
                      </label>
                      <input
                        type="text"
                        value={verifyBrokerName}
                        onChange={(e) => setVerifyBrokerName(e.target.value)}
                        placeholder="e.g. Zerodha, Dhan, Topstep, FTMO, MT5"
                        required
                        className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/40 border border-border text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500/50 transition-all"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block">
                        Account &amp; Proof Details
                      </label>
                      <textarea
                        value={verifyProofNote}
                        onChange={(e) => setVerifyProofNote(e.target.value)}
                        placeholder="Share your account type, broker sync status, or payout proof link..."
                        rows={3}
                        required
                        className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/40 border border-border text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500/50 resize-none transition-all"
                      />
                    </div>

                    <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setShowRequestVerifyModal(false)}
                        className="w-full sm:w-auto px-4 py-2.5 sm:py-2 rounded-xl text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-secondary cursor-pointer transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={submittingVerify}
                        className="w-full sm:w-auto px-5 py-2.5 sm:py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-sm active:scale-[0.98] transition-all disabled:opacity-50 cursor-pointer"
                      >
                        {submittingVerify ? "Submitting..." : "Submit for Review"}
                      </button>
                    </div>
                  </form>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* Verification Standards Modal */}
      {showVerificationModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
          <div className="bg-card border border-border rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-foreground text-sm flex items-center gap-2">
                <ShieldCheck className="text-emerald-500" size={16} />
                Trader Verification Standards
              </h3>
              <button onClick={() => setShowVerificationModal(false)} className="text-muted-foreground hover:text-foreground">
                <Check size={16} />
              </button>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Traders with the <strong>Verified Badge</strong> sync directly via broker read-only APIs. Manual CSV uploads are categorized as <strong>Unverified</strong> to safeguard against demo statements and altered files.
            </p>
            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setShowVerificationModal(false)}
                className="px-4 py-2 rounded-xl bg-foreground text-background text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}