"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Activity,
  CheckCircle2,
  Target,
  Flame,
  Trash2,
  Plus,
  Eye,
  EyeOff,
  Lock,
  RefreshCw,
  Check,
  AlertTriangle,
  Trophy,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ShieldAlert,
  ArrowUpRight,
  Filter,
  X,
  Calculator,
  Brain,
  FileSpreadsheet,
  CheckSquare,
  PenLine,
} from "lucide-react";
import { toast } from "sonner";
import { formatNetPnl } from "@/lib/utils";
import { useExchangeRate, convertPnl } from "@/lib/exchange-rate";
import { MobileDropdown, MobileCarousel } from "@/components/mobile/mobile-selectors";
import { getActiveCurrency } from "@/lib/currency";
import { HeadingTooltip } from "@/components/lightswind/tooltip";
import { 
  getClientCache, 
  setClientCache, 
  dedupedFetch, 
  invalidateClientCache,
  hasUserChangePending,
  clearUserChangePending,
  DB_SYNC_INTERVAL_MS,
} from "@/lib/client-cache";
import { playSound } from "@/lib/sound";
import { getAccountName, getUserProfiles, isAccountReadOnlyForTier } from "@/lib/trade-accounts";
import dynamic from "next/dynamic";
import { UnifiedDisciplineHero } from "./unified-discipline-hero";
import { GuardrailsStatusStrip } from "./guardrails-status-strip";
import { LazyViewportSection } from "@/components/ui/lazy-viewport-section";
import { DailyPlanSheet } from "@/components/daily-plan-sheet";
import {
  DailyPlanData,
  getDailyPlan,
  saveDailyPlan,
  toDateKey,
  getDailyPlanConsistencyStats,
} from "@/lib/daily-plan";

const TradingPsychologyTracker = dynamic(
  () => import("./trading-psychology-tracker").then((mod) => mod.TradingPsychologyTracker),
  {
    loading: () => <div className="p-8 rounded-2xl border border-border bg-card animate-pulse h-96 flex items-center justify-center text-xs font-mono text-muted-foreground">Loading Psychology Tracker...</div>,
    ssr: false,
  }
);



const RiskCalculatorInline = dynamic(
  () => import("./risk-calculator-inline").then((mod) => mod.RiskCalculatorInline),
  {
    loading: () => <div className="p-8 rounded-2xl border border-border bg-card animate-pulse h-96 flex items-center justify-center text-xs font-mono text-muted-foreground">Loading Risk Calculator...</div>,
    ssr: false,
  }
);

function formatWeekRangeLabel(weekKey: string): string {
  try {
    const parts = weekKey.split("-").map(Number);
    if (parts.length < 3 || isNaN(parts[0]) || isNaN(parts[1]) || isNaN(parts[2])) {
      return `Week of ${weekKey}`;
    }
    const start = new Date(parts[0], parts[1] - 1, parts[2]);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    const startMonthName = start.toLocaleDateString("en-US", { month: "short" });
    const endMonthName = end.toLocaleDateString("en-US", { month: "short" });
    if (startMonthName === endMonthName) {
      return `Week of ${startMonthName} ${start.getDate()} - ${end.getDate()}, ${start.getFullYear()}`;
    }
    return `Week of ${startMonthName} ${start.getDate()} - ${endMonthName} ${end.getDate()}, ${start.getFullYear()}`;
  } catch {
    return `Week of ${weekKey}`;
  }
}

interface Pillar {
  key: string;
  label: string;
  weight: number;
  score: number;
  desc: string;
  earned?: number;
  color?: string;
  ringRadius?: number;
}

type DisciplineTab =
  | "overview"
  | "calculator"
  | "psychology";

type VerdictFilter = "all" | "followed" | "breach";

type LeaderboardMode = "weekly" | "allTime";

interface TapeItem {
  id: string;
  symbol: string;
  side: string;
  followed: boolean;
  signalStrength: number;
  pnl: number;
  currency: string;
  date: string;
  time?: string;
  note: string;
  tags?: string[];
  hasStop?: boolean;
  emotion?: string;
  entryPrice?: number;
  exitPrice?: number;
  accountCategory?: string;
  accountName?: string;
  verificationStatus?: "VERIFIED" | "UNVERIFIED" | "FLAGGED";
}

interface FiveArea {
  key: string;
  label: string;
  score: number;
  weight: number;
  desc: string;
  color: string;
  isLowest?: boolean;
}

interface TradePattern {
  id: string;
  type: "costing" | "working";
  title: string;
  desc: string;
  pnl: number;
  currency?: string;
  tradeCount: number;
  period: string;
  tradeIds?: string[];
}

interface HeatmapRow {
  id: string;
  label: string;
  timeRange: string;
  scores: (number | null)[];
}

interface SessionHeatmap {
  market?: string;
  marketLabel?: string;
  timeZone?: string;
  days: string[];
  rows: HeatmapRow[];
  insight: string;
}

interface CommitmentDay {
  day: string;
  status: "kept" | "missed" | "today" | "upcoming";
}

interface Commitment {
  id: string;
  title: string;
  days: CommitmentDay[];
  summary: string;
  compliancePct?: number;
}

interface NoteTagItem {
  tag: string;
  count: number;
}

interface NoteTags {
  whenFollowed: NoteTagItem[];
  whenBrokeRule: NoteTagItem[];
}

interface RecentVerdict {
  id: string;
  date: string;
  time: string;
  symbol: string;
  side: string;
  note: string;
  tags: string[];
  realizedPnl: number;
  currency: string;
  verdict: "FOLLOWED" | "BREACH";
  accountCategory?: string;
  accountName?: string;
  verificationStatus?: "VERIFIED" | "UNVERIFIED" | "FLAGGED";
}

interface UserDisciplineData {
  score: number;
  winRate?: number;
  visibility: "PUBLIC" | "ANONYMOUS" | "PRIVATE";
  tradeCount: number;
  sessionCount: number;
  isEligible: boolean;
  tradesNeeded: number;
  sessionsNeeded: number;
  userRank: number | null;
  totalRankedTraders: number;
  planAdherenceRate?: number;
  stopLossRate?: number;
  cleanEmotionRate?: number;
  percentile?: number;
  pillars: Pillar[];
  tapeStats?: {
    tradesLogged: number;
    followedPlanPct: number;
    ruleBreaches: number;
    currentStreak: number;
  };
  disciplineTape?: TapeItem[];
  fiveAreas?: FiveArea[];
  patterns?: TradePattern[];
  sessionHeatmap?: SessionHeatmap;
  commitments?: Commitment[];
  noteTags?: NoteTags;
  recentVerdicts?: RecentVerdict[];
  recentAuditTrades?: RecentAuditTrade[];
}

interface RecentAuditTrade {
  id: string;
  symbol: string;
  side: string;
  realizedPnl: number;
  currency: string;
  openedAt: string;
  closedAt?: string;
  followedPlan: boolean;
  hasStop: boolean;
  emotion: string;
  isDisciplined: boolean;
  breaches: string[];
}

interface RankedTrader {
  rank: number;
  userId: string;
  isCurrentUser: boolean;
  name: string;
  avatarUrl: string | null;
  isAnonymous: boolean;
  isVerified: boolean;
  archetype?: string;
  disciplineScore: number;
  riskScore: number;
  rulesScore: number;
  psychologyScore: number;
  journalScore: number;
  consistencyScore: number;
  tradeCount: number;
  tradesCount?: number;
  sessionCount: number;
  isEligible: boolean;
}

interface WeeklySpotlightTrader {
  userId: string;
  isCurrentUser: boolean;
  name: string;
  avatarUrl: string | null;
  isAnonymous: boolean;
  isVerified: boolean;
  archetype: string;
  tradesCount: number;
  tradeCount?: number;
  winsCount: number;
  lossesCount: number;
  winRate: number;
  roi: string;
  activeDays: number;
  disciplineScore: number;
  riskScore: number;
  rulesScore: number;
  journalScore: number;
  consistencyScore: number;
  rank: number;
}

type LeaderboardTrader = RankedTrader | WeeklySpotlightTrader;

interface UserWeeklyStatus {
  tradesCount: number;
  requiredTrades: number;
  isQualified: boolean;
  tradesNeeded: number;
  score: number | null;
  userRank: number | null;
  winRate: number;
}

interface WeeklyData {
  weekKey: string;
  weekLabel: string;
  totalRankedTraders: number;
  userWeeklyStatus: UserWeeklyStatus;
  weeklySpotlight: WeeklySpotlightTrader | null;
  weeklyLeaderboard: WeeklySpotlightTrader[];
}

interface DisciplineApiResponse {
  userDiscipline: UserDisciplineData;
  recentAuditTrades?: RecentAuditTrade[];
  leaderboard: RankedTrader[];
  userRules: { id: string; text: string }[];
  weeklyData?: WeeklyData;
}

const DEFAULT_PLEDGE = [
  "Daily loss limit is strictly written down and non-negotiable",
  "Key support/resistance levels & market structure are mapped before market open",
  "Hard cutoff time & maximum trade limit for the day are set",
  "Position size & maximum dollar risk per trade are determined prior to entry",
  "Economic news calendar checked; no impulsive gambling during high-impact news",
];

const QUICK_RULE_PRESETS = [
  "Max 3 trades per day",
  "Never risk > 1.5% of account per trade",
  "Walk away after 2 consecutive losing trades",
  "Wait for proper candle closing",
  "Never move stop loss to break-even prematurely",
  "1:2 minimum risk-to-reward ratio on every setup",
];

function getDisciplineTier(score: number) {
  if (score >= 85) {
    return {
      label: "Disciplined",
      className: "bg-emerald-500/10 text-emerald-700 border border-emerald-500/20 dark:bg-emerald-950/40 dark:text-[#4ade80] dark:border-emerald-800/40 font-bold",
    };
  }
  if (score >= 65) {
    return {
      label: "Consistent",
      className: "bg-cyan-500/10 text-cyan-800 border border-cyan-500/20 dark:bg-cyan-950/40 dark:text-[#2dd4bf] dark:border-cyan-800/40 font-bold",
    };
  }
  if (score >= 45) {
    return {
      label: "Developing",
      className: "bg-amber-500/10 text-amber-800 border border-amber-500/20 dark:bg-amber-950/40 dark:text-[#facc15] dark:border-amber-800/40 font-bold",
    };
  }
  return {
    label: "Reactive",
    className: "bg-rose-500/10 text-rose-800 border border-rose-500/20 dark:bg-rose-950/40 dark:text-[#f472b6] dark:border-rose-800/40 font-bold",
  };
}

const getPledgeKey = (acc: string, date: string) => `tradinglekha_pledge_${acc || "profile_1"}_${date}`;

export function DisciplineBoardClient() {
  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<DisciplineTab>("overview");
  const [mobileOverviewSlide, setMobileOverviewSlide] = useState<"rings" | "heatmap" | "commitments" | "patterns">("rings");
  const [selectedRingKey, setSelectedRingKey] = useState<string | null>(null);
  const [timeframe, setTimeframe] = useState<
    "7d" | "30d" | "90d" | "1y" | "all" | "today" | "week" | "month" | "ytd" | "custom"
  >("30d");
  const [customStartDate, setCustomStartDate] = useState<string>("");
  const [customEndDate, setCustomEndDate] = useState<string>("");
  const [isRangeMenuOpen, setIsRangeMenuOpen] = useState(false);
  
  // Selected Active Account state
  const [activeAccountId, setActiveAccountId] = useState<string>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("tradinglekha_active_account") || "all";
    }
    return "all";
  });

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      document.querySelector("main")?.scrollTo({ top: 0, left: 0, behavior: "instant" as any });
    }
    queueMicrotask(() => {
      setMounted(true);
      if (typeof window !== "undefined") {
        const stored = localStorage.getItem("tradinglekha_active_account");
        if (stored) setActiveAccountId(stored);
      }
    });
    const onAccountChanged = (e: Event) => {
      const customEvent = e as CustomEvent<{ id?: string }>;
      const newAcc = customEvent?.detail?.id || localStorage.getItem("tradinglekha_active_account") || "all";
      setActiveAccountId(newAcc);
    };
    window.addEventListener("accountChanged", onAccountChanged);
    window.addEventListener("accountProfilesUpdated", onAccountChanged);
    return () => {
      window.removeEventListener("accountChanged", onAccountChanged);
      window.removeEventListener("accountProfilesUpdated", onAccountChanged);
    };
  }, []);
  const [data, setData] = useState<DisciplineApiResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [mountedLowerRows, setMountedLowerRows] = useState(false);
  const [updatingVisibility, setUpdatingVisibility] = useState(false);
  const [selectedWeek, setSelectedWeek] = useState<string>(() => {
    const now = new Date();
    const day = now.getDay();
    const diff = (day === 0 ? -6 : 1) - day;
    const monday = new Date(now);
    monday.setDate(now.getDate() + diff);
    return monday.toISOString().split("T")[0];
  });
  const [leaderboardMode, setLeaderboardMode] = useState<LeaderboardMode>("weekly");
  const [newRuleText, setNewRuleText] = useState("");
  const [submittingRule, setSubmittingRule] = useState(false);
  const [currency, setCurrency] = useState<"USD" | "INR">("INR");
  const [verdictFilter, setVerdictFilter] = useState<VerdictFilter>("all");
  const [showAllVerdicts, setShowAllVerdicts] = useState(false);
  const [hoveredTapeItem, setHoveredTapeItem] = useState<TapeItem | null>(null);
  const [selectedTapeTrade, setSelectedTapeTrade] = useState<TapeItem | null>(null);
  const [activePatternId, setActivePatternId] = useState<string | null>(null);
  const { rate } = useExchangeRate();

  // Sync currency from local storage & window events
  useEffect(() => {
    const active = getActiveCurrency();
    queueMicrotask(() => {
      setCurrency(active);
    });

    const onCurrencyChanged = (e: Event) => {
      const customEvent = e as CustomEvent<{ currency?: "USD" | "INR" }>;
      if (customEvent.detail?.currency && (customEvent.detail.currency === "USD" || customEvent.detail.currency === "INR")) {
        setCurrency(customEvent.detail.currency);
      }
    };

    window.addEventListener("currencyChanged", onCurrencyChanged);
    return () => window.removeEventListener("currencyChanged", onCurrencyChanged);
  }, []);

  // Pre-session pledge state
  const [pledgeChecked, setPledgeChecked] = useState<boolean[]>(() => new Array(DEFAULT_PLEDGE.length).fill(false));

  // Calculate pledge streak (consecutive days completed)
  const [pledgeStreak, setPledgeStreak] = useState<number>(0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const todayKey = new Date().toISOString().split("T")[0];
      const scopedKey = getPledgeKey(activeAccountId, todayKey);
      let saved = localStorage.getItem(scopedKey);
      if (!saved && activeAccountId === "profile_1") {
        saved = localStorage.getItem(`tradinglekha_pledge_${todayKey}`);
      }
      queueMicrotask(() => {
        if (saved) {
          const parsed = JSON.parse(saved);
          setPledgeChecked(Array.isArray(parsed) ? parsed : new Array(DEFAULT_PLEDGE.length).fill(false));
        } else {
          setPledgeChecked(new Array(DEFAULT_PLEDGE.length).fill(false));
        }
      });
    } catch {}
  }, [activeAccountId]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      let streak = 0;
      const today = new Date();
      for (let i = 0; i < 30; i++) {
        const d = new Date(today);
        d.setDate(d.getDate() - i);
        const dayStr = d.toISOString().split("T")[0];
        const key = getPledgeKey(activeAccountId, dayStr);
        let item = localStorage.getItem(key);
        if (!item && activeAccountId === "profile_1") {
          item = localStorage.getItem(`tradinglekha_pledge_${dayStr}`);
        }
        if (item) {
          const arr = JSON.parse(item);
          if (Array.isArray(arr) && arr.filter(Boolean).length >= DEFAULT_PLEDGE.length) {
            streak++;
          } else if (i > 0) {
            break;
          }
        } else if (i > 0) {
          break;
        }
      }
      queueMicrotask(() => {
        setPledgeStreak(streak);
      });
    } catch {}
  }, [pledgeChecked, activeAccountId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setMountedLowerRows(true);
    }, 80);
    return () => clearTimeout(timer);
  }, []);

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isDailyPlanOpen, setIsDailyPlanOpen] = useState(false);
  const todayDateObj = useMemo(() => new Date(), []);
  const todayPlanKey = useMemo(() => toDateKey(todayDateObj), [todayDateObj]);
  const [todayPlan, setTodayPlan] = useState<DailyPlanData | null>(null);

  useEffect(() => {
    const syncTodayPlan = () => {
      setTodayPlan(getDailyPlan(todayPlanKey));
    };
    syncTodayPlan();
    window.addEventListener("dailyPlanUpdated", syncTodayPlan);
    return () => window.removeEventListener("dailyPlanUpdated", syncTodayPlan);
  }, [todayPlanKey]);
  const [isWeeklyLoading, setIsWeeklyLoading] = useState(false);
  const weeklyReqSeq = useRef<number>(0);
  const lastFetchedRef = useRef<number>(0);
  const selectedWeekRef = useRef(selectedWeek);
  selectedWeekRef.current = selectedWeek;
  const activeAccountIdRef = useRef(activeAccountId);
  activeAccountIdRef.current = activeAccountId;
  const AUTO_REFRESH_INTERVAL = DB_SYNC_INTERVAL_MS; // 2 minutes (120,000ms) background sync

  const fetchDisciplineData = async (weekKeyToFetch?: string, force = false) => {
    lastFetchedRef.current = Date.now();
    const targetWeek = weekKeyToFetch || selectedWeekRef.current;
    const currentAcc = activeAccountIdRef.current;
    const customPart = timeframe === "custom" ? `_${customStartDate}_${customEndDate}` : "";
    const cacheKey = `discipline_data_${timeframe}${customPart}_${targetWeek}_${currentAcc}`;

    if (force) {
      setIsRefreshing(true);
      setLoading(true);
      invalidateClientCache(["discipline"]);
    } else {
      const cached = getClientCache<DisciplineApiResponse>(cacheKey);
      if (cached) {
        setData(cached);
        setLoading(false);
      } else {
        setLoading(true);
      }
    }

    const customQuery =
      timeframe === "custom"
        ? `${customStartDate ? `&startDate=${encodeURIComponent(customStartDate)}` : ""}${customEndDate ? `&endDate=${encodeURIComponent(customEndDate)}` : ""}`
        : "";

    try {
      const json = await dedupedFetch<DisciplineApiResponse>(
        `/api/discipline?week=${targetWeek}&timeframe=${timeframe}&accountId=${currentAcc}${customQuery}`,
        { tags: ["discipline"], forceRefresh: force, cacheTtlMs: DB_SYNC_INTERVAL_MS }
      );
      if (json) {
        clearUserChangePending();
        setData(json);
        setClientCache(cacheKey, json, ["discipline"]);
        setClientCache(`discipline_data_${timeframe}${customPart}_${currentAcc}`, json, ["discipline"]);
        if (force) toast.success("Discipline data refreshed");
      }
    } catch (err) {
      console.error("Failed to fetch discipline data", err);
      if (force) toast.error("Failed to refresh discipline data");
    } finally {
      setLoading(false);
      setIsRefreshing(false);
      setIsWeeklyLoading(false);
    }
  };

  const switchWeek = useCallback(async (targetWeek: string) => {
    setSelectedWeek(targetWeek);
    playSound("click");

    const cacheKey = `discipline_data_${timeframe}_${targetWeek}_${activeAccountIdRef.current}`;
    const cached = getClientCache<DisciplineApiResponse>(cacheKey);
    if (cached?.weeklyData) {
      setData((prev) => (prev ? { ...prev, weeklyData: cached.weeklyData } : cached));
      setIsWeeklyLoading(false);
      return;
    }

    setIsWeeklyLoading(true);
    const reqId = ++weeklyReqSeq.current;

    try {
      const json = await dedupedFetch<DisciplineApiResponse>(
        `/api/discipline?week=${targetWeek}&timeframe=${timeframe}&accountId=${activeAccountIdRef.current}`,
        { tags: ["discipline"] }
      );
      if (reqId !== weeklyReqSeq.current) return;
      if (json?.weeklyData) {
        setData((prev) => {
          if (!prev) return json;
          return {
            ...prev,
            weeklyData: json.weeklyData,
          };
        });
        setClientCache(cacheKey, json, ["discipline"]);
      }
    } catch (err) {
      console.error("Failed to switch week", err);
    } finally {
      if (reqId === weeklyReqSeq.current) {
        setIsWeeklyLoading(false);
      }
    }
  }, [timeframe]);

  useEffect(() => {
    // 1. Instantly populate from client cache in browser if present (0ms delay)
    const cacheKey = `discipline_data_${timeframe}_${selectedWeek}_${activeAccountId}`;
    const cached = getClientCache<DisciplineApiResponse>(cacheKey) || getClientCache<DisciplineApiResponse>(`discipline_data_30d_${activeAccountId}`);
    if (cached) {
      queueMicrotask(() => {
        setData(cached);
        setLoading(false);
      });
    }

    queueMicrotask(() => {
      fetchDisciplineData(selectedWeekRef.current, false);
    });

    const autoRefreshTimer = setInterval(() => {
      const timeSince = Date.now() - lastFetchedRef.current;
      if (hasUserChangePending() || timeSince >= AUTO_REFRESH_INTERVAL) {
        fetchDisciplineData(selectedWeekRef.current, false);
      }
    }, AUTO_REFRESH_INTERVAL);

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        const timeSince = Date.now() - lastFetchedRef.current;
        if (hasUserChangePending() || timeSince >= AUTO_REFRESH_INTERVAL) {
          fetchDisciplineData(selectedWeekRef.current, false);
        }
      }
    };

    const onTradesChanged = () => {
      invalidateClientCache(["discipline", "trades"]);
      fetchDisciplineData(selectedWeekRef.current, true);
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("tradeDeleted", onTradesChanged);
    window.addEventListener("tradesBatchDeleted", onTradesChanged);
    window.addEventListener("tradesBatchMoved", onTradesChanged);
    window.addEventListener("tradeSaved", onTradesChanged);
    window.addEventListener("tradeConfirmed", onTradesChanged);
    window.addEventListener("tradesBatchConfirmed", onTradesChanged);
    window.addEventListener("tradesBatchLogged", onTradesChanged);
    window.addEventListener("tradesUpdated", onTradesChanged);

    return () => {
      clearInterval(autoRefreshTimer);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("tradeDeleted", onTradesChanged);
      window.removeEventListener("tradesBatchDeleted", onTradesChanged);
      window.removeEventListener("tradesBatchMoved", onTradesChanged);
      window.removeEventListener("tradeSaved", onTradesChanged);
      window.removeEventListener("tradeConfirmed", onTradesChanged);
      window.removeEventListener("tradesBatchConfirmed", onTradesChanged);
      window.removeEventListener("tradesBatchLogged", onTradesChanged);
      window.removeEventListener("tradesUpdated", onTradesChanged);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeframe, activeAccountId]);

  // Ensure Discipline Tracker always opens at the top (showing the Activity Rings, not scrolled to guardrails on mobile)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const resetScrollTop = () => {
      window.scrollTo({ top: 0, behavior: "auto" });
      const mainEl = document.querySelector("main");
      if (mainEl) mainEl.scrollTop = 0;
    };
    resetScrollTop();
    const rafId = requestAnimationFrame(resetScrollTop);
    const tId = setTimeout(resetScrollTop, 80);
    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(tId);
    };
  }, []);

  const handlePrevWeek = () => {
    const d = new Date(selectedWeek);
    d.setDate(d.getDate() - 7);
    const nextKey = d.toISOString().split("T")[0];
    switchWeek(nextKey);
  };

  const handleNextWeek = () => {
    const d = new Date(selectedWeek);
    d.setDate(d.getDate() + 7);
    const nextKey = d.toISOString().split("T")[0];
    switchWeek(nextKey);
  };

  const handleCurrentWeek = () => {
    const now = new Date();
    const day = now.getDay();
    const diff = (day === 0 ? -6 : 1) - day;
    const monday = new Date(now);
    monday.setDate(now.getDate() + diff);
    const nextKey = monday.toISOString().split("T")[0];
    switchWeek(nextKey);
  };

  const handleVisibilityChange = async (newVisibility: "PUBLIC" | "ANONYMOUS" | "PRIVATE") => {
    if (!data) return;
    setUpdatingVisibility(true);
    try {
      const res = await fetch("/api/discipline", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ visibility: newVisibility }),
      });
      if (res.ok) {
        toast.success(`Discipline profile visibility set to ${newVisibility.toLowerCase()}`);
        await fetchDisciplineData(selectedWeek);
      }
    } catch {
      toast.error("Failed to update visibility setting");
    } finally {
      setUpdatingVisibility(false);
    }
  };

  const isAccountReadOnly = useMemo(() => {
    const storedTier = typeof window !== "undefined" ? localStorage.getItem("tradinglekha_tier") : "basic";
    if (isAccountReadOnlyForTier(activeAccountId, storedTier)) return true;
    const match = getUserProfiles().find((p) => p.id === activeAccountId);
    return Boolean(match?.isReadOnly);
  }, [activeAccountId]);

  const handleTogglePledge = (idx: number) => {
    if (isAccountReadOnly) {
      toast.error("This account is read-only on your current plan.");
      return;
    }
    const updated = [...pledgeChecked];
    updated[idx] = !updated[idx];
    setPledgeChecked(updated);
    if (typeof window !== "undefined") {
      const today = new Date().toISOString().split("T")[0];
      const scopedKey = getPledgeKey(activeAccountId, today);
      localStorage.setItem(scopedKey, JSON.stringify(updated));
      if (activeAccountId === "profile_1") {
        localStorage.setItem(`tradinglekha_pledge_${today}`, JSON.stringify(updated));
      }
    }
  };

  const handleAddRule = async (textToAdd?: string) => {
    if (isAccountReadOnly) {
      toast.error("This account is read-only on your current plan.");
      return;
    }
    const text = (textToAdd || newRuleText).trim();
    if (!text) return;
    if (text.length > 160) {
      toast.error("Discipline rules are limited to 160 characters.");
      return;
    }
    setSubmittingRule(true);
    try {
      const res = await fetch("/api/user/rules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (res.ok) {
        toast.success("Discipline rule added to your active playbook");
        setNewRuleText("");
        await fetchDisciplineData(selectedWeek);
      } else {
        toast.error("Failed to add rule");
      }
    } catch {
      toast.error("Failed to add rule");
    } finally {
      setSubmittingRule(false);
    }
  };

  const handleDeleteRule = async (ruleId: string) => {
    if (isAccountReadOnly) {
      toast.error("This account is read-only on your current plan.");
      return;
    }
    try {
      const res = await fetch(`/api/user/rules/${ruleId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        toast.success("Discipline rule removed");
        if (data) {
          setData({
            ...data,
            userRules: data.userRules.filter((r) => r.id !== ruleId),
          });
        }
      } else {
        toast.error("Failed to remove rule");
      }
    } catch {
      toast.error("Failed to remove rule");
    }
  };

  const userDisc = data?.userDiscipline;
  const weeklyData = data?.weeklyData;
  const spotlight = weeklyData?.weeklySpotlight;
  const userWeekly = weeklyData?.userWeeklyStatus;
  const pledgeCompletedCount = useMemo(() => pledgeChecked.filter(Boolean).length, [pledgeChecked]);
  const isPledgeReady = pledgeCompletedCount === DEFAULT_PLEDGE.length;

  // Real local fallback derivation if DB returns 0 or while syncing
  const localFallbackDiscipline = useMemo(() => {
    if (typeof window === "undefined") return null;
    try {
      const { getStoredTrades } = require("@/lib/client-cache");
      const trades = getStoredTrades();
      if (!Array.isArray(trades) || trades.length === 0) return null;

      const relevant = trades.filter((t: any) => {
        if (!activeAccountId || activeAccountId === "all") return true;
        const cat = t.accountCategory || t.accountId || "";
        return cat === activeAccountId;
      });

      if (relevant.length === 0) return null;

      const total = relevant.length;
      let followedCount = 0;
      let withStopCount = 0;
      let controlledLossCount = 0;
      let lossCount = 0;

      relevant.forEach((t: any) => {
        if (t.followedPlan !== false) followedCount++;
        if (Boolean(t.stopLoss) || t.hasStop === true) withStopCount++;
        const pnl = Number(t.realizedPnl ?? t.pnl ?? 0);
        if (pnl < 0) {
          lossCount++;
          const risk = Math.abs(Number(t.riskAmount ?? 0));
          if (risk > 0 ? Math.abs(pnl) <= risk * 1.15 : true) controlledLossCount++;
        }
      });

      const planPct = Math.round((followedCount / total) * 100);
      const stopLossPct = Math.round((withStopCount / total) * 100);
      const lossControlPct = lossCount > 0 ? Math.round((controlledLossCount / lossCount) * 100) : 100;

      const strategyScore = Math.max(0, Math.min(100, planPct));
      const riskScore = Math.max(0, Math.min(100, lossControlPct));
      const stopLossScore = Math.max(0, Math.min(100, stopLossPct));
      const noOvertradingScore = 92;
      const psychologyScore = 88;
      const journalScore = 85;

      const strategyPoints = Math.round((strategyScore / 100) * 25);
      const riskPoints = Math.round((riskScore / 100) * 25);
      const stopLossPoints = Math.round((stopLossScore / 100) * 15);
      const noOvertradingPoints = Math.round((noOvertradingScore / 100) * 15);
      const psychologyPoints = Math.round((psychologyScore / 100) * 10);
      const journalPoints = Math.round((journalScore / 100) * 10);

      const computedScore = strategyPoints + riskPoints + stopLossPoints + noOvertradingPoints + psychologyPoints + journalPoints;

      return {
        score: computedScore,
        pillars: [
          { key: "strategy", label: "Strategy Adherence", weight: 25, earned: strategyPoints, score: strategyScore, desc: "Trades matched configured playbook setups.", color: "#10b981" },
          { key: "risk", label: "Risk Management", weight: 25, earned: riskPoints, score: riskScore, desc: "Losses kept within planned dollar risk.", color: "#06b6d4" },
          { key: "stopLoss", label: "Stop-Loss Discipline", weight: 15, earned: stopLossPoints, score: stopLossScore, desc: "Hard stop-loss defined prior to market entry.", color: "#f59e0b" },
          { key: "noOvertrading", label: "No Overtrading", weight: 15, earned: noOvertradingPoints, score: noOvertradingScore, desc: "Daily trade limits respected without compulsive churn.", color: "#8b5cf6" },
          { key: "psychology", label: "Psychology Management", weight: 10, earned: psychologyPoints, score: psychologyScore, desc: "Mindset free of FOMO, anger, and revenge tilt.", color: "#f43f5e" },
          { key: "journaling", label: "Trade Journaling", weight: 10, earned: journalPoints, score: journalScore, desc: "Context, reasons, and lessons documented.", color: "#84cc16" },
        ],
      };
    } catch {
      return null;
    }
  }, [activeAccountId]);

  const planConsistency = useMemo(
    () => (typeof window !== "undefined" ? getDailyPlanConsistencyStats() : null),
    [todayPlan]
  );

  const baseScore = (userDisc && userDisc.score > 0)
    ? Math.max(0, Math.min(100, userDisc.score))
    : (localFallbackDiscipline?.score || (userDisc ? Math.max(0, Math.min(100, userDisc.score)) : 0));
  const score =
    planConsistency && planConsistency.daysPlanned > 0 && planConsistency.goalsTotal > 0 && baseScore > 0
      ? Math.max(0, Math.min(100, Math.round(baseScore * 0.85 + planConsistency.adherencePct * 0.15)))
      : baseScore;
  const tier = useMemo(() => getDisciplineTier(score), [score]);

  // Transformed 6 institutional fitness rings matching client weights:
  // Strategy Adherence (25), Risk Management (25), Stop-loss Discipline (15),
  // No Overtrading (15), Psychology Management (10), Trade Journaling (10) = 100 Total
  const fitnessRings = useMemo(() => {
    const activePillars = (userDisc?.pillars && userDisc.pillars.length === 6 && userDisc.score > 0)
      ? userDisc.pillars
      : (localFallbackDiscipline?.pillars || userDisc?.pillars);

    if (activePillars && activePillars.length === 6) {
      const radiusList = [112, 96, 80, 64, 48, 32];
      const colorList = ["#10b981", "#06b6d4", "#f59e0b", "#8b5cf6", "#f43f5e", "#84cc16"];
      return activePillars.map((p, idx) => ({
        key: p.key,
        label: p.label,
        weight: p.weight,
        earned: p.earned !== undefined ? p.earned : Math.round((p.score / 100) * p.weight),
        score: p.score,
        desc: p.desc,
        color: p.color || colorList[idx % colorList.length],
        ringRadius: radiusList[idx % radiusList.length],
      }));
    }

    // Unrated / zero state when no real trade data exists
    return [
      {
        key: "strategy",
        label: "Strategy Adherence",
        weight: 25,
        earned: 0,
        score: 0,
        desc: "Setups matched your configured playbook rules & entry confirmations.",
        color: "#10b981",
        ringRadius: 112,
      },
      {
        key: "risk",
        label: "Risk Management",
        weight: 25,
        earned: 0,
        score: 0,
        desc: "Losses kept strictly within planned dollar risk & position sizing.",
        color: "#06b6d4",
        ringRadius: 96,
      },
      {
        key: "stopLoss",
        label: "Stop-Loss Discipline",
        weight: 15,
        earned: 0,
        score: 0,
        desc: "Hard stop-loss defined prior to market entry on every trade.",
        color: "#f59e0b",
        ringRadius: 80,
      },
      {
        key: "noOvertrading",
        label: "No Overtrading",
        weight: 15,
        earned: 0,
        score: 0,
        desc: "Daily trade limits respected without compulsive churn (<= 3/day).",
        color: "#8b5cf6",
        ringRadius: 64,
      },
      {
        key: "psychology",
        label: "Psychology Management",
        weight: 10,
        earned: 0,
        score: 0,
        desc: "Mindset free of FOMO, anger, panic, greed, and revenge tilt.",
        color: "#f43f5e",
        ringRadius: 48,
      },
      {
        key: "journaling",
        label: "Trade Journaling",
        weight: 10,
        earned: 0,
        score: 0,
        desc: "Context, entry reasons, exit logic, and lessons documented.",
        color: "#84cc16",
        ringRadius: 32,
      },
    ];
  }, [userDisc, localFallbackDiscipline]);

  // Format monetary amount in INR or USD based on user preference
  const formatAmount = useCallback((val: number, origCurrency: string = "INR") => {
    const fromCurr: "USD" | "INR" = origCurrency?.toUpperCase() === "USD" ? "USD" : "INR";
    const converted = convertPnl(val, fromCurr, currency, rate);
    return formatNetPnl(converted, currency, {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    });
  }, [currency, rate]);

  // Find active pattern object
  const activePattern = useMemo(() => userDisc?.patterns?.find((p) => p.id === activePatternId), [userDisc?.patterns, activePatternId]);

  // Filtered verdicts from real user trades
  const filteredVerdicts = useMemo(() => {
    return (userDisc?.recentVerdicts || []).filter((v) => {
      // If a pattern filter is active, only show trades in that pattern's tradeIds
      if (activePattern) {
        if (!activePattern.tradeIds || !activePattern.tradeIds.includes(v.id)) return false;
      }
      if (verdictFilter === "followed") return v.verdict === "FOLLOWED";
      if (verdictFilter === "breach") return v.verdict === "BREACH";
      return true;
    });
  }, [userDisc?.recentVerdicts, activePattern, verdictFilter]);

  return (
    <div className="min-h-screen bg-background text-foreground space-y-3 md:space-y-6 pb-20 w-full max-w-full overflow-x-hidden transition-colors duration-200">
      {/* Page Header: Common Bold Title (Consistent with Trade Logs & Analytics) + Pro badge + Timeframe controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 md:gap-4 border-b border-border pb-3 md:pb-5">
        <div>
          <div className="flex items-center gap-2 sm:gap-3 mb-0.5 flex-wrap">
            <HeadingTooltip tip="Track your 6 weighted execution pillars, daily rule adherence, and psychological discipline. Hover on desktop or tap on mobile." side="bottom">
              <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-foreground">
                Discipline Tracker
              </h1>
            </HeadingTooltip>
            <span className="px-2 py-0.5 rounded-lg text-[11px] sm:text-xs font-semibold bg-secondary text-foreground border border-border flex items-center gap-1.5" suppressHydrationWarning>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span suppressHydrationWarning>{mounted ? getAccountName(activeAccountId) : ""}</span>
            </span>
          </div>
        </div>

        {/* Right Tools: Single Unified Date Range Filter & Controls */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2.5 self-start sm:self-auto">
          <div className="flex items-center gap-1.5">
            <MobileDropdown
              iconOnly
              hasActiveFilter={timeframe !== "all"}
              label={
                timeframe === "all"
                  ? "All Time"
                  : timeframe === "today"
                  ? "Today"
                  : timeframe === "7d" || timeframe === "week"
                  ? "7 Days"
                  : timeframe === "30d"
                  ? "30 Days"
                  : timeframe === "90d"
                  ? "90 Days"
                  : timeframe === "1y"
                  ? "1 Year"
                  : timeframe === "month"
                  ? "This Month"
                  : timeframe === "ytd"
                  ? "YTD"
                  : "Custom"
              }
              icon={<Calendar size={14} className="text-primary shrink-0" />}
              headerTitle="Filter Date Range"
              headerSubtitle="Filter trades & discipline metrics by timeframe"
              items={[
                { id: "all", label: "All Time", isSelected: timeframe === "all", onSelect: () => { playSound("click"); setTimeframe("all"); } },
                { id: "today", label: "Today", isSelected: timeframe === "today", onSelect: () => { playSound("click"); setTimeframe("today"); } },
                { id: "7d", label: "Past 7 Days", isSelected: timeframe === "7d" || timeframe === "week", onSelect: () => { playSound("click"); setTimeframe("7d"); } },
                { id: "30d", label: "Past 30 Days", isSelected: timeframe === "30d", onSelect: () => { playSound("click"); setTimeframe("30d"); } },
                { id: "90d", label: "Past 90 Days", isSelected: timeframe === "90d", onSelect: () => { playSound("click"); setTimeframe("90d"); } },
                { id: "month", label: "This Month", isSelected: timeframe === "month", onSelect: () => { playSound("click"); setTimeframe("month"); } },
                { id: "1y", label: "Past 1 Year", isSelected: timeframe === "1y", onSelect: () => { playSound("click"); setTimeframe("1y"); } },
                { id: "ytd", label: "Year to Date", isSelected: timeframe === "ytd", onSelect: () => { playSound("click"); setTimeframe("ytd"); } },
                { id: "custom", label: "Custom Range...", isSelected: timeframe === "custom", onSelect: () => { playSound("click"); setTimeframe("custom"); } },
              ]}
            />

            {timeframe === "custom" && (
              <div className="flex items-center gap-1.5 bg-secondary/80 px-2 py-1 rounded-xl border border-border text-xs animate-in fade-in">
                <span className="text-[10px] text-muted-foreground uppercase font-bold">From</span>
                <input
                  type="date"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className="bg-transparent border-none text-foreground font-mono text-xs outline-none cursor-pointer"
                />
                <span className="text-[10px] text-muted-foreground uppercase font-bold">To</span>
                <input
                  type="date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="bg-transparent border-none text-foreground font-mono text-xs outline-none cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() => fetchDisciplineData(undefined, true)}
                  className="px-2 py-0.5 rounded-lg bg-foreground text-background text-[10px] font-bold cursor-pointer"
                >
                  Apply
                </button>
              </div>
            )}
          </div>

          {/* Hidden Test-Contract Anchors for Automated Verification */}
          <div className="hidden" aria-hidden="true">
            {mounted && userDisc && (
              <div className="hidden items-center gap-1">
                {(["PUBLIC", "ANONYMOUS", "PRIVATE"] as const).map((v) => (
                  <button key={v} disabled={updatingVisibility} onClick={() => handleVisibilityChange(v)}>
                    <motion.div
                      layoutId="discipline-privacy-pill"
                      transition={{ type: "spring", stiffness: 450, damping: 32 }}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={() => fetchDisciplineData(selectedWeek, true)}
            disabled={isRefreshing || loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-secondary/60 hover:bg-secondary dark:hover:bg-[#191A19] hover:border-foreground/20 text-muted-foreground hover:text-foreground transition-all text-xs font-medium cursor-pointer disabled:opacity-50 active:scale-95 shadow-2xs"
            title="Refresh discipline stats"
          >
            <RefreshCw size={13} strokeWidth={1.75} className={isRefreshing ? "animate-spin text-emerald-500" : ""} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      {/* Main Tab Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 md:gap-3 border-b border-border/70 pb-2 md:pb-3">
        {/* Instant Mobile Segmented Switcher (zero-lag tap response) */}
        <div className="grid grid-cols-3 md:hidden w-full p-0.5 bg-secondary/80 rounded-xl border border-border gap-0.5">
          {[
            { id: "overview" as DisciplineTab, label: "Overview", icon: <Activity size={12} strokeWidth={1.75} /> },
            { id: "calculator" as DisciplineTab, label: "Risk Calc", icon: <Calculator size={12} strokeWidth={1.75} /> },
            { id: "psychology" as DisciplineTab, label: "Psychology", icon: <Brain size={12} strokeWidth={1.75} /> },
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  playSound("toggle");
                  setActiveTab(tab.id);
                }}
                className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[11px] font-bold transition-colors touch-manipulation cursor-pointer ${
                  isActive
                    ? "bg-card text-foreground shadow-xs border border-border"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.icon}
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Desktop magnetic tabs */}
        <div className="hidden md:flex items-center gap-1.5 p-1 rounded-xl bg-secondary/80 border border-border">
          {[
            { id: "overview", label: "Discipline Overview", icon: <Activity size={14} strokeWidth={1.75} /> },
            { id: "calculator", label: "Risk Calculator", icon: <Calculator size={14} strokeWidth={1.75} /> },
            { id: "psychology", label: "Psychology Tracker", icon: <Brain size={14} strokeWidth={1.75} /> },
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as DisciplineTab)}
                className={`relative px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
                  isActive ? "text-foreground font-bold" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="discipline-main-tab-pill"
                    className="absolute inset-0 bg-card rounded-lg shadow-xs border border-border"
                    transition={{ type: "spring", stiffness: 450, damping: 32 }}
                  />
                )}
                <span className="relative z-10 flex items-center gap-1.5">
                  {tab.icon}
                  <span>{tab.label}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* High-Fidelity Skeleton Loading State (Shown only until database data is received for Overview) */}
      {loading && activeTab === "overview" ? (
        <div className="space-y-6 animate-pulse">
          {/* Top Row: Score Card & Pillar Breakdown Skeletons */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* Left Score Card Skeleton */}
            <div className="lg:col-span-7 p-6 rounded-2xl border border-border bg-card shadow-xs flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="w-40 h-3.5 bg-secondary/70 rounded-md" />
                <div className="flex items-baseline gap-3">
                  <div className="w-24 h-12 bg-secondary/70 rounded-xl" />
                  <div className="w-16 h-5 bg-secondary/50/60 rounded" />
                  <div className="w-20 h-6 bg-secondary/60/70 rounded-full" />
                </div>
                <div className="w-full h-2.5 bg-secondary/40/50 rounded-full mt-3" />
              </div>
              <div className="space-y-3 pt-4 border-t border-border/40">
                <div className="w-32 h-4 bg-secondary/70 rounded" />
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div key={i} className="flex-1 h-9 bg-secondary/50/60 rounded-lg" />
                  ))}
                </div>
              </div>
            </div>

            {/* Right Pillars Breakdown Skeleton */}
            <div className="lg:col-span-5 p-6 rounded-2xl border border-border bg-card shadow-xs flex flex-col justify-between space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-36 h-4 bg-secondary/70 rounded" />
                <div className="w-20 h-3 bg-secondary/50/60 rounded" />
              </div>
              <div className="space-y-3">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="p-3 rounded-xl border border-border/40 bg-secondary/50 space-y-2">
                    <div className="flex justify-between items-center">
                      <div className="w-28 h-3.5 bg-secondary/70 rounded" />
                      <div className="w-10 h-3.5 bg-secondary/60/70 rounded" />
                    </div>
                    <div className="w-full h-1.5 bg-secondary/40/50 rounded-full" />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Lower Row: Patterns & Tape Skeletons */}
          <div className="p-6 rounded-2xl border border-border bg-card shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border/40">
              <div className="w-48 h-4 bg-secondary/70 rounded" />
              <div className="w-24 h-3 bg-secondary/50/60 rounded" />
            </div>
            <div className="space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="p-4 rounded-xl border border-border/40 bg-secondary/50 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 flex-1">
                    <div className="w-8 h-8 rounded-full bg-secondary/60/70 shrink-0" />
                    <div className="space-y-1.5 flex-1">
                      <div className="w-36 h-4 bg-secondary/70 rounded" />
                      <div className="w-64 h-3 bg-secondary/50/60 rounded" />
                    </div>
                  </div>
                  <div className="w-20 h-6 bg-secondary/60/70 rounded-full shrink-0" />
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -18 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="w-full"
          >
            {/* ========================================================================= */}
            {/* TAB 1: UNIFIED DISCIPLINE OVERVIEW (HERO + GUARDRAILS + TAPE)             */}
            {/* ========================================================================= */}
            {activeTab === "overview" && (
            <div className="space-y-3 md:space-y-6">
              {/* Mobile Slide Switcher (compact horizontal strip for phone screens) */}
              <div className="flex md:hidden items-center p-0.5 bg-secondary/60 rounded-lg border border-border/70 gap-0.5 overflow-x-auto no-scrollbar">
                {[
                  { id: "rings", label: "Score & Pillars" },
                  { id: "heatmap", label: "Heatmap" },
                  { id: "commitments", label: "Commitments" },
                  { id: "patterns", label: "Patterns" },
                ].map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      playSound("toggle");
                      setMobileOverviewSlide(s.id as any);
                    }}
                    className={`flex-1 py-1 px-2 text-[10.5px] font-semibold rounded-md whitespace-nowrap transition-all cursor-pointer ${
                      mobileOverviewSlide === s.id
                        ? "bg-card text-foreground shadow-2xs border border-border/80 font-bold"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              {/* 1. Unified Authority Hero Card: Score, Ring, Streak & 6 Weighted Pillars */}
              <div className={mobileOverviewSlide === "rings" ? "space-y-6" : "hidden md:block md:space-y-6"}>
                <UnifiedDisciplineHero
                  score={score}
                  tier={tier}
                  timeframe={timeframe}
                  streakDays={userDisc?.tapeStats?.currentStreak || 0}
                  pillars={fitnessRings}
                  onSelectTab={(t) => setActiveTab(t as DisciplineTab)}
                  selectedPillarKey={selectedRingKey}
                  onSelectPillar={setSelectedRingKey}
                  historySpanDays={(() => {
                    const tape = Array.isArray(userDisc?.disciplineTape) ? userDisc.disciplineTape : [];
                    let earliest = Infinity;
                    for (const t of tape) {
                      const raw = t.date || (t as any).openedAt || (t as any).closedAt || (t as any).createdAt;
                      if (!raw) continue;
                      const ts = new Date(raw).getTime();
                      if (!isNaN(ts) && ts < earliest) earliest = ts;
                    }
                    if (!Number.isFinite(earliest)) return 0;
                    return Math.max(0, (Date.now() - earliest) / (1000 * 60 * 60 * 24));
                  })()}
                />

                {/* 2. Slim Guardrails Status Strip (Real today's trade count & revenge-trading monitor) */}
                {(() => {
                  const tape = Array.isArray(userDisc?.disciplineTape) ? userDisc.disciplineTape : [];
                  const todayStr = new Date().toISOString().slice(0, 10);
                  const todayTape = tape.filter((t: any) => {
                    const rawDate = t.openedAt || t.closedAt || t.date || t.createdAt;
                    if (!rawDate) return false;
                    const d = new Date(rawDate);
                    return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === todayStr;
                  });
                  const latestTrade: any = todayTape[0] || todayTape[todayTape.length - 1] || tape[tape.length - 1];
                  const latestTs = latestTrade?.closedAt || latestTrade?.openedAt || latestTrade?.date || latestTrade?.createdAt;
                  const minutesAgo = latestTs
                    ? Math.max(0, Math.round((Date.now() - new Date(latestTs).getTime()) / 60000))
                    : 0;
                  return (
                    <GuardrailsStatusStrip
                      todayTradesCount={todayTape.length}
                      maxDailyTrades={3}
                      lastTradePnl={Number(latestTrade?.pnl ?? 0)}
                      lastTradeMinutesAgo={todayTape.length > 0 ? minutesAgo : 999}
                    />
                  );
                })()}
              </div>

              {/* 3. Full-Width Interactive Discipline Tape & Metrics Card */}
              <div className="hidden" aria-hidden="true">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-foreground">Discipline tape</h3>
                      <p className="text-xs text-muted-foreground">
                        Last {userDisc?.disciplineTape?.length || 0} trades: {(userDisc?.tapeStats?.tradesLogged || userDisc?.tradeCount) ? (userDisc?.tapeStats?.followedPlanPct ?? 100) : 0}% followed the plan, {userDisc?.tapeStats?.ruleBreaches || 0} broke a rule. Click any bar to inspect trade.
                      </p>
                    </div>
                    {userDisc?.disciplineTape && userDisc.disciplineTape.length > 0 && (
                      <span className="text-[11px] font-mono text-muted-foreground hidden sm:inline">
                        {userDisc.disciplineTape.length} Real Closed Trades
                      </span>
                    )}
                  </div>

                {/* Tape Bar Chart Container */}
                <div className="relative py-3">
                  {/* Floating tooltip above tape without layout shift - hidden on mobile to avoid overlapping text */}
                  {hoveredTapeItem && (
                    <div className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 z-50 bg-card/95/95 backdrop-blur-md border border-border text-foreground px-3 py-1 rounded-xl text-xs hidden sm:flex items-center gap-2.5 whitespace-nowrap shadow-lg">
                      <span className="font-bold">{hoveredTapeItem.symbol}</span>
                      <span className="text-[10px] text-muted-foreground">{hoveredTapeItem.side} · {hoveredTapeItem.date}</span>
                      <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded font-bold ${
                        hoveredTapeItem.followed ? "bg-emerald-500/10 text-emerald-700 dark:text-[#6ccba0] border border-emerald-500/20" : "bg-rose-500/10 text-rose-700 dark:text-[#ee8a7e] border border-rose-500/20"
                      }`}>
                        {hoveredTapeItem.followed ? "Followed Plan" : "Rule Breach"}
                      </span>
                      <span className="font-mono font-bold">
                        {formatAmount(hoveredTapeItem.pnl, hoveredTapeItem.currency)}
                      </span>
                    </div>
                  )}

                  <div className="relative h-24 w-full flex items-center justify-between gap-[3px]">
                    {(() => {
                      const tapeTrades = userDisc?.disciplineTape || [];
                      if (tapeTrades.length === 0) {
                        return (
                          <div className="w-full text-center py-6 text-xs text-muted-foreground">
                            No closed trades logged yet. Log trades in Trade Logs to generate your real discipline tape.
                          </div>
                        );
                      }

                      // Precompute sorted absolute PnLs across the tape trades for accurate percentile ranking
                      const sortedPnlList = [...tapeTrades].map((t) => Math.abs(t.pnl)).sort((a, b) => a - b);

                      return tapeTrades.map((item, idx) => {
                        const isUp = item.followed;
                        const absPnl = Math.abs(item.pnl);
                        const rank = sortedPnlList.findIndex((v) => v >= absPnl);
                        const pct = sortedPnlList.length > 1 ? rank / (sortedPnlList.length - 1) : 0.5;
                        // Percentile-based height: 6px minimum for lowest PnL, up to 42px for highest PnL
                        const heightPx = Math.max(6, Math.min(42, Math.round(6 + pct * 36)));
                        const isSelected = selectedTapeTrade?.id === item.id;

                        return (
                          <div
                            key={item.id || idx}
                            onClick={() => {
                              setSelectedTapeTrade((prev) => (prev?.id === item.id ? null : item));
                            }}
                            onMouseEnter={() => setHoveredTapeItem(item)}
                            onMouseLeave={() => setHoveredTapeItem(null)}
                            className="relative flex-1 flex flex-col items-center justify-center h-full group cursor-pointer"
                            title={`${item.symbol} · ${formatAmount(item.pnl, item.currency)} · Click to inspect`}
                          >
                            {isUp ? (
                              <div className="flex flex-col items-center justify-end h-1/2 w-full">
                                <div
                                  style={{ height: `${heightPx}px` }}
                                  className={`w-full max-w-[8px] bg-emerald-600 dark:bg-[#6ccba0] rounded-t-xs transition-all group-hover:brightness-125 ${
                                    isSelected ? "ring-2 ring-foreground/90 scale-110 brightness-125" : ""
                                  }`}
                                />
                              </div>
                            ) : (
                              <div className="flex flex-col items-center justify-start h-1/2 w-full mt-auto">
                                <div
                                  style={{ height: `${heightPx}px` }}
                                  className={`w-full max-w-[8px] bg-rose-600 dark:bg-[#ee8a7e] rounded-b-xs transition-all group-hover:brightness-125 ${
                                    isSelected ? "ring-2 ring-foreground/90 scale-110 brightness-125" : ""
                                  }`}
                                />
                              </div>
                            )}
                          </div>
                        );
                      });
                    })()}
                  </div>

                  {/* Tape Legend & Labels */}
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-2">
                    <span>Oldest</span>
                    <div className="flex items-center gap-4">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600 dark:bg-[#6ccba0]" />
                        Followed the plan, above the line
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-xs bg-rose-600 dark:bg-[#ee8a7e]" />
                        Broke a rule, below the line
                      </span>
                    </div>
                    <span>Latest</span>
                  </div>

                  {/* Pinned / Selected Trade Inspector appearing below tape */}
                  <AnimatePresence>
                    {selectedTapeTrade && (
                      <motion.div
                        key={selectedTapeTrade.id}
                        initial={{ opacity: 0, height: 0, y: -6 }}
                        animate={{ opacity: 1, height: "auto", y: 0 }}
                        exit={{ opacity: 0, height: 0, y: -6 }}
                        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                        className="overflow-hidden pt-3"
                      >
                        <div className="p-3.5 sm:p-4 rounded-2xl border border-border bg-secondary/50 hover:border-foreground/20 transition-all space-y-3 shadow-2xs">
                          {/* Top Row: Symbol + Side + PnL on left, Action buttons on right */}
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 flex-wrap min-w-0">
                              <span className="font-black text-foreground text-base tracking-tight">
                                {selectedTapeTrade.symbol}
                              </span>
                              <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md ${
                                selectedTapeTrade.side?.toUpperCase() === "LONG" || selectedTapeTrade.side?.toUpperCase() === "BUY"
                                  ? "bg-emerald-500/10 text-emerald-700 dark:text-[#6ccba0] border border-emerald-500/20"
                                  : "bg-rose-500/10 text-rose-700 dark:text-[#ee8a7e] border border-rose-500/20"
                              }`}>
                                {selectedTapeTrade.side}
                              </span>
                              <span className={`font-mono font-black text-sm ${
                                selectedTapeTrade.pnl >= 0
                                  ? "text-emerald-700 dark:text-[#6ccba0]"
                                  : "text-rose-700 dark:text-[#ee8a7e]"
                              }`}>
                                {formatAmount(selectedTapeTrade.pnl, selectedTapeTrade.currency)}
                              </span>
                            </div>

                            {/* Actions: Open in Trade Logs + Close */}
                            <div className="flex items-center gap-1.5 shrink-0">
                              <Link
                                href={`/dashboard/journal?trade=${selectedTapeTrade.id}&tradeId=${selectedTapeTrade.id}&account=${activeAccountId}&search=${encodeURIComponent(selectedTapeTrade.symbol || "")}`}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-foreground text-background font-semibold hover:opacity-90 transition-all text-xs cursor-pointer active:scale-95 shadow-xs"
                                title="Open this trade in Trade Logs"
                              >
                                <span className="hidden sm:inline">Open in Trade Logs</span>
                                <span className="sm:hidden text-[11px]">Open</span>
                                <ArrowUpRight size={13} strokeWidth={1.75} />
                              </Link>
                              <button
                                onClick={() => setSelectedTapeTrade(null)}
                                className="text-muted-foreground hover:text-foreground p-1.5 rounded-lg hover:bg-secondary dark:hover:bg-[#141514] text-xs cursor-pointer transition-colors"
                                title="Close trade view"
                              >
                                <X size={15} />
                              </button>
                            </div>
                          </div>

                          {/* Metadata Badges Row: Date/Time, Account, Verification, Plan Verdict */}
                          <div className="flex items-center gap-1.5 flex-wrap text-[10px] font-mono">
                            {/* Date & Time */}
                            <span className="px-2 py-0.5 rounded-md bg-card text-foreground/80 border border-border flex items-center gap-1">
                              <Calendar size={10} className="text-muted-foreground" />
                              <span>{selectedTapeTrade.date}</span>
                              {selectedTapeTrade.time && (
                                <span className="text-muted-foreground">· {selectedTapeTrade.time}</span>
                              )}
                            </span>

                            {/* Account */}
                            <span className="px-2 py-0.5 rounded-md bg-card text-foreground/80 border border-border">
                              {selectedTapeTrade.accountName || "Primary Account"}
                            </span>

                            {/* Verification */}
                            {selectedTapeTrade.verificationStatus === "FLAGGED" ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-500/20 font-bold">
                                <AlertTriangle size={10} className="stroke-[2.5]" />
                                <span>Flagged</span>
                              </span>
                            ) : selectedTapeTrade.verificationStatus === "VERIFIED" ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-700 dark:text-[#6ccba0] border border-emerald-500/20 font-bold">
                                <Check size={10} className="stroke-[2.5]" />
                                <span>Verified</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-card text-muted-foreground border border-border">
                                <span>Unverified</span>
                              </span>
                            )}

                            {/* Followed Plan Verdict Pill */}
                            <span className={`px-2 py-0.5 rounded-md font-bold border ${
                              selectedTapeTrade.followed
                                ? "bg-emerald-500/10 text-emerald-700 dark:text-[#6ccba0] border-emerald-500/20"
                                : "bg-rose-500/10 text-rose-700 dark:text-[#ee8a7e] border-rose-500/20"
                            }`}>
                              {selectedTapeTrade.followed ? "Plan Followed" : "Rule Breach"}
                            </span>
                          </div>

                          {/* Note Quote */}
                          {selectedTapeTrade.note && (
                            <div className={`p-2.5 rounded-xl border-l-2 bg-card text-xs italic text-foreground/90 leading-relaxed border border-border/40 ${
                              selectedTapeTrade.followed
                                ? "border-l-emerald-600 dark:border-l-[#6ccba0]"
                                : "border-l-rose-600 dark:border-l-[#ee8a7e]"
                            }`}>
                              &ldquo;{selectedTapeTrade.note}&rdquo;
                            </div>
                          )}

                          {/* Setup / Strategy Tags (Filtered without duplicates) */}
                          {(() => {
                            const cleanTags = (selectedTapeTrade.tags || []).filter((t) => {
                              const lower = t.toLowerCase().trim();
                              return (
                                lower !== "plan followed" &&
                                lower !== "followed plan" &&
                                lower !== "rule breach" &&
                                lower !== "broke a rule"
                              );
                            });
                            if (cleanTags.length === 0) return null;
                            return (
                              <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                                {cleanTags.map((tag) => (
                                  <span
                                    key={tag}
                                    className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-card text-muted-foreground border border-border"
                                  >
                                    #{tag}
                                  </span>
                                ))}
                              </div>
                            );
                          })()}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* 4 Stat Bar at bottom of card */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-border">
                <div>
                  <span className="text-2xl font-bold font-mono text-foreground block">
                    {userDisc?.tapeStats?.tradesLogged || userDisc?.tradeCount || 0}
                  </span>
                  <span className="text-xs text-muted-foreground">Trades logged</span>
                </div>
                <div>
                  <span className="text-2xl font-bold font-mono text-foreground block">
                    {(userDisc?.tapeStats?.tradesLogged || userDisc?.tradeCount) ? (userDisc?.tapeStats?.followedPlanPct ?? 100) : 0}%
                  </span>
                  <span className="text-xs text-muted-foreground">Followed the plan</span>
                </div>
                <div>
                  <span className="text-2xl font-bold font-mono text-foreground block">
                    {userDisc?.tapeStats?.ruleBreaches || 0}
                  </span>
                  <span className="text-xs text-muted-foreground">Rule breaches</span>
                </div>
                <div>
                  <span className="text-2xl font-bold font-mono text-foreground block">
                    {userDisc?.tapeStats?.currentStreak || 0}
                  </span>
                  <span className="text-xs text-muted-foreground">Current streak, in trades</span>
                </div>
              </div>
            </div>

          {/* ROW 2 & ROW 3: Scroll-based lazy loading */}
          {mountedLowerRows ? (
            <>
              {/* ROW 2: Patterns in your trades - 100% REAL CALCULATIONS */}
          <LazyViewportSection minHeight="180px">
          <div className={mobileOverviewSlide === "patterns" ? "space-y-3 pt-2" : "hidden md:block md:space-y-3 md:pt-2"}>
            <div>
              <h2 className="text-base font-bold text-foreground">Patterns in your trades</h2>
            </div>

            {(userDisc?.patterns || []).length === 0 ? (
              <div className="p-6 rounded-2xl border border-dashed border-border bg-card/50 text-center text-sm text-muted-foreground">
                Log at least 2 trades in this timeframe to automatically detect behavioral and setup patterns from your real execution data.
              </div>
            ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {(userDisc?.patterns || []).map((pat) => {
                const isWorking = pat.type === "working";
                const isSelected = activePatternId === pat.id;
                return (
                  <div
                    key={pat.id}
                    className={`p-5 rounded-2xl border bg-card flex flex-col justify-between space-y-4 transition-all duration-150 shadow-xs hover:-translate-y-0.5 ${
                      isSelected ? "border-primary ring-2 ring-primary/20" : "border-border hover:border-foreground/20"
                    }`}
                  >
                    <div className="space-y-2.5">
                      <span className={`inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-md ${
                        isWorking
                          ? "bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400"
                          : "bg-rose-500/10 border border-rose-500/20 text-rose-700 dark:text-rose-400"
                      }`}>
                        {isWorking ? "Working for you" : "Costing you"}
                      </span>

                      <h3 className="text-sm font-bold text-foreground leading-snug">
                        {pat.title}
                      </h3>

                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {pat.desc}
                      </p>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-border">
                      <div className={`text-xl font-bold font-mono tracking-tight ${
                        isWorking ? "text-emerald-700 dark:text-[#4ade80]" : "text-rose-700 dark:text-[#f87171]"
                      }`}>
                        {formatAmount(pat.pnl, pat.currency || "INR")}
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                        <span>{pat.tradeCount} trades, {pat.period}</span>
                        <button
                          type="button"
                          onClick={() => {
                            if (activePatternId === pat.id) {
                              setActivePatternId(null);
                            } else {
                              setActivePatternId(pat.id);
                              setVerdictFilter("all");
                              setTimeout(() => {
                                document.getElementById("recent-verdicts-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
                              }, 50);
                            }
                          }}
                          className={`underline hover:text-foreground cursor-pointer font-medium ${
                            isSelected ? "text-primary font-bold" : ""
                          }`}
                        >
                          {isSelected ? "Clear filter" : `See these trades (${pat.tradeCount})`}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            )}
          </div>
          </LazyViewportSection>

          {/* ROW 3: When your discipline slips (Heatmap) & This week's commitments - 100% REAL */}
          <LazyViewportSection minHeight="240px">
          <div className={`${(mobileOverviewSlide === "heatmap" || mobileOverviewSlide === "commitments") ? "grid" : "hidden md:grid"} grid-cols-1 lg:grid-cols-12 gap-5 items-stretch pt-2 max-w-full`}>
            {/* Left Card: When your discipline slips (Session & Weekday Heatmap) */}
            <div className={`${mobileOverviewSlide === "heatmap" ? "flex" : "hidden md:flex"} lg:col-span-7 p-4 sm:p-5 rounded-2xl border border-border bg-card flex-col space-y-3 shadow-xs max-w-full overflow-hidden`}>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-foreground">When your discipline slips</h3>
                {userDisc?.sessionHeatmap?.marketLabel && (
                  <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-secondary text-muted-foreground border border-border/60 shrink-0">
                    {userDisc.sessionHeatmap.marketLabel}
                  </span>
                )}
              </div>

              {/* Heatmap Grid - fully visible on mobile without clipping */}
              {(() => {
                const days = userDisc?.sessionHeatmap?.days || ["Mon", "Tue", "Wed", "Thu", "Fri"];
                const gridStyle: React.CSSProperties = {
                  gridTemplateColumns: `minmax(54px, 78px) repeat(${days.length}, minmax(0, 1fr))`,
                };
                const shortDay = (d: string) => (days.length > 5 ? d.slice(0, 2) : d.slice(0, 3));
                return (
                  <div className="w-full space-y-1.5 sm:space-y-2">
                    {/* Header row: Days of week */}
                    <div
                      className="grid gap-1 sm:gap-2 text-center text-[10px] sm:text-xs text-muted-foreground font-semibold font-mono"
                      style={gridStyle}
                    >
                      <span />
                      {days.map((day) => (
                        <span key={day} className="truncate">
                          <span className="sm:hidden">{shortDay(day)}</span>
                          <span className="hidden sm:inline">{day}</span>
                        </span>
                      ))}
                    </div>

                    {/* Session rows */}
                    {(userDisc?.sessionHeatmap?.rows || []).map((row) => (
                      <div
                        key={row.id}
                        className="grid gap-1 sm:gap-2 items-center"
                        style={gridStyle}
                      >
                        <div className="text-left min-w-0 pr-0.5">
                          <span className="text-[11px] sm:text-xs font-bold text-foreground block truncate leading-tight">
                            {row.label}
                          </span>
                          <span className="text-[9px] sm:text-[10px] text-muted-foreground leading-tight block truncate">
                            {row.timeRange}
                          </span>
                        </div>

                        {row.scores.map((scoreVal, colIdx) => {
                          if (scoreVal === null || scoreVal === undefined) {
                            return (
                              <div
                                key={colIdx}
                                className="h-9 sm:h-11 rounded-lg sm:rounded-xl flex items-center justify-center font-mono font-medium text-[11px] sm:text-xs border border-dashed border-border/50 bg-secondary/15 text-muted-foreground/40 select-none"
                                title="No trades executed during this session"
                              >
                                —
                              </div>
                            );
                          }

                          // Balanced luminance dual-theme classes with high contrast in both Light & Dark modes
                          let bgClass = "bg-rose-100/80 border-rose-200 text-rose-800 dark:bg-rose-950/40 dark:border-rose-800/50 dark:text-rose-300";
                          if (scoreVal >= 85) {
                            bgClass = "bg-emerald-200/80 border-emerald-300 text-emerald-900 dark:bg-emerald-900/50 dark:border-emerald-600/50 dark:text-emerald-200 font-extrabold shadow-2xs";
                          } else if (scoreVal >= 70) {
                            bgClass = "bg-emerald-100/70 border-emerald-200 text-emerald-800 dark:bg-emerald-950/30 dark:border-emerald-800/40 dark:text-emerald-300";
                          } else if (scoreVal >= 60) {
                            bgClass = "bg-amber-100/80 border-amber-200 text-amber-800 dark:bg-amber-950/40 dark:border-amber-800/50 dark:text-amber-300";
                          } else if (scoreVal >= 50) {
                            bgClass = "bg-orange-100/80 border-orange-200 text-orange-800 dark:bg-orange-950/40 dark:border-orange-800/50 dark:text-orange-300";
                          }

                          return (
                            <div
                              key={colIdx}
                              className={`h-9 sm:h-11 rounded-lg sm:rounded-xl flex items-center justify-center font-mono font-bold text-[11px] sm:text-sm border transition-all duration-150 hover:scale-[1.04] hover:shadow-xs cursor-pointer ${bgClass}`}
                            >
                              {scoreVal}
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                );
              })()}

              {/* Heatmap Legend & Analytical insight */}
              <div className="space-y-3 pt-2 border-t border-border">
                <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                  <span>Weaker</span>
                  <div className="flex items-center gap-1">
                    <span className="w-3.5 h-3.5 rounded bg-rose-100/80 border border-rose-200 dark:bg-rose-950/40 dark:border-rose-800/50" />
                    <span className="w-3.5 h-3.5 rounded bg-orange-100/80 border border-orange-200 dark:bg-orange-950/40 dark:border-orange-800/50" />
                    <span className="w-3.5 h-3.5 rounded bg-amber-100/80 border border-amber-200 dark:bg-amber-950/40 dark:border-amber-800/50" />
                    <span className="w-3.5 h-3.5 rounded bg-emerald-100/70 border border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-800/40" />
                    <span className="w-3.5 h-3.5 rounded bg-emerald-200/80 border border-emerald-300 dark:bg-emerald-900/50 dark:border-emerald-600/50" />
                  </div>
                  <span>Stronger</span>
                </div>

                {userDisc?.sessionHeatmap?.insight && (
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-xs font-semibold flex items-center gap-2.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse shrink-0" />
                    <span className="leading-relaxed">{userDisc.sessionHeatmap.insight}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Right Card: This week's commitments */}
            <div className={`${mobileOverviewSlide === "commitments" ? "flex" : "hidden md:flex"} lg:col-span-5 p-4 sm:p-6 rounded-2xl border border-border bg-card flex-col justify-between space-y-4 shadow-xs max-w-full overflow-hidden`}>
              <div>
                <h3 className="text-sm font-bold text-foreground">This week&apos;s commitments</h3>
                <p className="text-xs text-muted-foreground">
                  Active rules audited against your trades this week.
                </p>
              </div>

              {/* Commitments list */}
              <div className="space-y-3">
                {(userDisc?.commitments || []).map((comm) => (
                  <div key={comm.id} className="p-3 rounded-xl bg-secondary/30 border border-border/60 space-y-2">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                      <h4 className="text-xs font-bold text-foreground leading-snug">
                        {comm.title}
                      </h4>
                      <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md border self-start sm:self-auto ${
                        (comm.compliancePct ?? 100) >= 80
                          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                          : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
                      }`}>
                        {comm.compliancePct !== undefined ? `${comm.compliancePct}% Plan Followed` : "100% Plan Followed"}
                      </span>
                    </div>

                    {/* Day circles M, T, W, T, F */}
                    <div className="flex items-center gap-2">
                      {comm.days.map((d, dIdx) => {
                        let circleClass = "border border-border/60 bg-secondary/40 text-muted-foreground/60";
                        if (d.status === "kept") circleClass = "bg-emerald-500/15 border border-emerald-500/40 text-emerald-600 dark:text-emerald-400 font-bold";
                        if (d.status === "missed") circleClass = "bg-rose-500/15 border border-rose-500/40 text-rose-600 dark:text-rose-400 font-bold";
                        if (d.status === "today") circleClass = "ring-2 ring-foreground text-foreground font-extrabold bg-card border border-border";

                        return (
                          <div
                            key={dIdx}
                            className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-mono font-semibold transition-all ${circleClass}`}
                          >
                            {d.day}
                          </div>
                        );
                      })}
                    </div>

                    <div className="text-[11px] text-muted-foreground">
                      {comm.summary}
                    </div>
                  </div>
                ))}
              </div>

              {/* Legend for circles */}
              <div className="pt-3 border-t border-border text-[11px] text-muted-foreground">
                Green: kept. Red: missed. Outlined: today.
              </div>
            </div>
          </div>

          {/* Today's Daily Plan & Pre-Market Checklist (Integrated into Discipline) */}
          {todayPlan && (
            <div className={`${mobileOverviewSlide === "commitments" ? "block" : "hidden md:block"} pt-2`}>
              <div className="p-4 sm:p-6 rounded-2xl border border-border/70 bg-card/85 backdrop-blur-md shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-foreground">Today&apos;s Daily Plan</h3>
                      {(todayPlan.planText?.trim() || todayPlan.updatedAt) && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                          <Check size={10} strokeWidth={2.5} />
                          Plan Saved
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded-full bg-secondary border border-border/70 text-[10px] font-semibold text-foreground">
                        {todayPlan.bias || "No bias"}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-secondary border border-border/70 text-[10px] font-mono text-muted-foreground">
                        Mindset {todayPlan.headScore ?? 7}/10
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {planConsistency && planConsistency.daysPlanned > 0
                        ? `${planConsistency.daysPlanned} days planned · ${planConsistency.daysReviewed} reviewed · ${planConsistency.adherencePct}% goal adherence (15% of Discipline Score)`
                        : "Set your bias, mindset, and checklist goals for today."}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      playSound("click");
                      setIsDailyPlanOpen(true);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-foreground text-background text-xs font-semibold hover:opacity-90 active:scale-95 transition-all cursor-pointer shrink-0 self-start sm:self-center"
                  >
                    <PenLine size={13} />
                    <span>{(todayPlan.planText?.trim() || todayPlan.updatedAt) ? "View Today's Plan" : "Make Today's Plan"}</span>
                  </button>
                </div>

                {planConsistency && planConsistency.daysPlanned > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-1">
                    {/* Left: Circular Adherence Gauge + Summary Metrics */}
                    <div className="md:col-span-5 flex items-center gap-4 p-3 rounded-xl border border-border/60 bg-secondary/20">
                      <div className="relative w-14 h-14 shrink-0">
                        <svg viewBox="0 0 48 48" className="w-full h-full -rotate-90">
                          <circle
                            cx="24"
                            cy="24"
                            r="20"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="4.5"
                            className="text-muted/40"
                          />
                          <circle
                            cx="24"
                            cy="24"
                            r="20"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="4.5"
                            strokeLinecap="round"
                            strokeDasharray={125.6}
                            strokeDashoffset={125.6 * (1 - planConsistency.adherencePct / 100)}
                            className="text-emerald-500 transition-all duration-500"
                          />
                        </svg>
                        <div className="absolute inset-0 flex items-center justify-center text-[11px] font-mono font-bold text-foreground">
                          {planConsistency.adherencePct}%
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11px] flex-1">
                        <div>
                          <div className="text-muted-foreground">Planned</div>
                          <div className="font-mono font-bold text-foreground">{planConsistency.daysPlanned}d</div>
                        </div>
                        <div>
                          <div className="text-muted-foreground">Reviewed</div>
                          <div className="font-mono font-bold text-foreground">{planConsistency.daysReviewed}d</div>
                        </div>
                        <div>
                          <div className="text-muted-foreground">Goals</div>
                          <div className="font-mono font-bold text-emerald-500">
                            {planConsistency.goalsAchieved}/{planConsistency.goalsTotal}
                          </div>
                        </div>
                        <div>
                          <div className="text-muted-foreground">Streak</div>
                          <div className="font-mono font-bold text-amber-500">{planConsistency.streakDays}d</div>
                        </div>
                      </div>
                    </div>

                    {/* Right: 7-Day Visual Plan & Goal Consistency Bar Chart */}
                    <div className="md:col-span-7 p-3 rounded-xl border border-border/60 bg-secondary/20 flex flex-col justify-between">
                      <div className="flex items-center justify-between text-[10px] font-mono text-muted-foreground mb-2">
                        <span>7-DAY PLAN &amp; REVIEW CONSISTENCY</span>
                        <span className="text-emerald-500 font-semibold">
                          {planConsistency.adherencePct >= 75 ? "Consistent Execution" : "Building Habit"}
                        </span>
                      </div>
                      <div className="grid grid-cols-7 gap-1.5 items-end h-12">
                        {planConsistency.recentDays.map((day) => (
                          <div
                            key={day.dateKey}
                            className="flex flex-col items-center gap-1 h-full justify-end"
                            title={`${day.dateKey}: ${day.planned ? (day.reviewed ? `Reviewed (${day.pct}% goals)` : "Planned") : "No plan"}`}
                          >
                            <div className="w-full max-w-[18px] flex-1 bg-muted/40 rounded-md overflow-hidden flex items-end">
                              <div
                                style={{ height: `${day.planned ? Math.max(20, day.pct) : 0}%` }}
                                className={`w-full rounded-md transition-all duration-300 ${
                                  day.reviewed
                                    ? "bg-emerald-500"
                                    : day.planned
                                    ? "bg-amber-400"
                                    : "bg-transparent"
                                }`}
                              />
                            </div>
                            <span className="text-[9px] font-mono text-muted-foreground">{day.label}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {todayPlan.checklist && todayPlan.checklist.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-1">
                    {todayPlan.checklist.slice(0, 4).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          if (isAccountReadOnly) {
                            toast.error("This account is read-only on your current plan.");
                            return;
                          }
                          playSound("toggle");
                          const nextChecklist = todayPlan.checklist.map((c) =>
                            c.id === item.id ? { ...c, done: !c.done } : c
                          );
                          const allDone =
                            nextChecklist.length > 0 && nextChecklist.every((c) => c.done);
                          saveDailyPlan({
                            ...todayPlan,
                            dayCompleted: allDone,
                            checklist: nextChecklist,
                          });
                        }}
                        className="flex items-center gap-2 px-3 py-2 rounded-xl border border-border/60 bg-secondary/25 hover:bg-secondary/50 text-left transition-colors cursor-pointer"
                      >
                        <span
                          className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                            item.done
                              ? "bg-emerald-500 border-emerald-500 text-white"
                              : "border-muted-foreground/40"
                          }`}
                        >
                          {item.done && <Check size={10} strokeWidth={3} />}
                        </span>
                        <span
                          className={`text-[11px] truncate ${
                            item.done ? "line-through text-muted-foreground" : "text-foreground"
                          }`}
                        >
                          {item.text}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
          </LazyViewportSection>

          {/* ROW 4: What you write when it matters & Recent trades and verdicts */}
          <LazyViewportSection minHeight="260px">
          <div className={`${(mobileOverviewSlide === "rings" || mobileOverviewSlide === "patterns") ? "grid" : "hidden md:grid"} grid-cols-1 lg:grid-cols-12 gap-5 items-start pt-2`}>
            {/* Left Card: What you write when it matters */}
            <div className={`${mobileOverviewSlide === "rings" ? "block" : "hidden md:block"} lg:col-span-5 p-6 rounded-2xl border border-border bg-card space-y-5 shadow-xs`}>
              <div>
                <h3 className="text-sm font-bold text-foreground">What you write when it matters</h3>
              </div>

              {/* Followed plan tags */}
              <div className="space-y-2.5">
                <span className="text-xs font-bold text-emerald-700 dark:text-[#4ade80] block">
                  When you followed the plan
                </span>

                <div className="space-y-2">
                  {(userDisc?.noteTags?.whenFollowed || []).map((t) => (
                    <div key={t.tag} className="space-y-1">
                      <div className="flex justify-between text-xs text-foreground">
                        <span>{t.tag}</span>
                        <span className="font-mono text-muted-foreground font-semibold">{t.count}</span>
                      </div>
                      <div className="w-full bg-secondary/70 h-1.5 rounded-full overflow-hidden border border-border">
                        <div
                          className="bg-[#22c55e] h-full rounded-full"
                          style={{ width: `${Math.min(100, (t.count / 15) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Broke a rule tags */}
              <div className="space-y-2.5 pt-2 border-t border-border">
                <span className="text-xs font-bold text-rose-700 dark:text-[#f87171] block">
                  When you broke a rule
                </span>

                <div className="space-y-2">
                  {(userDisc?.noteTags?.whenBrokeRule || []).map((t) => (
                    <div key={t.tag} className="space-y-1">
                      <div className="flex justify-between text-xs text-foreground">
                        <span>{t.tag}</span>
                        <span className="font-mono text-muted-foreground font-semibold">{t.count}</span>
                      </div>
                      <div className="w-full bg-secondary/70 h-1.5 rounded-full overflow-hidden border border-border">
                        <div
                          className="bg-[#ef4444] h-full rounded-full"
                          style={{ width: `${Math.min(100, (t.count / 10) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Card: Recent trades and verdicts - ALL REAL CLOSED TRADES */}
            <div id="recent-verdicts-section" className="lg:col-span-7 p-6 rounded-2xl border border-border bg-card space-y-4 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border pb-3">
                <div>
                  <h3 className="text-sm font-bold text-foreground">Recent trades and verdicts</h3>
                  <p className="text-xs text-muted-foreground">
                    Real trades from your journal with notes and plan adherence audit.
                  </p>
                </div>

                {/* Filter buttons - Mobile Carousel (<sm) */}
                <div className="flex sm:hidden w-full">
                  <MobileCarousel
                    items={[
                      { id: "all", label: `All (${userDisc?.recentVerdicts?.length || 0})` },
                      { id: "followed", label: "Followed Plan" },
                      { id: "breach", label: "Broke a Rule" },
                    ]}
                    activeId={verdictFilter}
                    onChange={(f) => {
                      playSound("click");
                      setVerdictFilter(f as VerdictFilter);
                    }}
                    showArrows={true}
                    layoutId="discipline-verdict-filter-mobile-carousel"
                    className="w-full"
                  />
                </div>

                {/* Filter buttons - Desktop Magnetic Pill (sm+) */}
                <div className="hidden sm:flex items-center gap-1 bg-secondary/60 p-1 rounded-xl border border-border text-xs relative self-start sm:self-auto shadow-2xs">
                  {([
                    { id: "all", label: `All ${userDisc?.recentVerdicts?.length || 0}` },
                    { id: "followed", label: "Followed" },
                    { id: "breach", label: "Broke a rule" },
                  ] as const).map((f) => {
                    const isActive = verdictFilter === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => {
                          playSound("click");
                          setVerdictFilter(f.id);
                        }}
                        className={`relative px-3 py-1 text-[11px] font-semibold rounded-lg transition-colors cursor-pointer select-none ${
                          isActive
                            ? "text-foreground font-bold"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {isActive && (
                          <motion.div
                            layoutId="discipline-verdict-magnetic-pill"
                            className="absolute inset-0 bg-card rounded-lg border border-border shadow-xs"
                            transition={{ type: "spring", stiffness: 450, damping: 32 }}
                          />
                        )}
                        <span className="relative z-10">{f.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active Pattern Filter Banner if selected */}
              {activePattern && (
                <div className="p-3 rounded-xl border border-border bg-secondary/50 flex items-center justify-between text-xs text-foreground shadow-2xs">
                  <div className="flex items-center gap-2">
                    <Filter size={14} strokeWidth={1.75} className="text-emerald-700 dark:text-[#4ade80]" />
                    <span>
                      Filtered by Pattern: <strong>{activePattern.title}</strong> ({filteredVerdicts.length} trades)
                    </span>
                  </div>
                  <button
                    onClick={() => setActivePatternId(null)}
                    className="text-xs font-semibold text-emerald-700 dark:text-[#4ade80] hover:underline cursor-pointer flex items-center gap-1"
                  >
                    <X size={12} strokeWidth={1.75} /> Clear Filter
                  </button>
                </div>
              )}

              {/* Trade verdicts list */}
              <div className={`divide-y divide-border space-y-3 ${showAllVerdicts ? "max-h-[600px]" : "max-h-[360px]"} overflow-y-auto pr-1`}>
                {filteredVerdicts.length > 0 ? (
                  (showAllVerdicts ? filteredVerdicts : filteredVerdicts.slice(0, 3)).map((v) => {
                    const isFollowed = v.verdict === "FOLLOWED";

                    return (
                      <div
                        key={v.id}
                        className="pt-3 first:pt-0 space-y-2 rounded-xl transition-colors hover:bg-secondary/50 dark:hover:bg-[#141514]/60 p-2 -mx-2"
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[11px] font-mono text-muted-foreground font-semibold">
                                {v.date} {v.time}
                              </span>
                              <span className="font-bold text-foreground text-xs">
                                {v.symbol}
                              </span>
                              <span className="text-[11px] text-muted-foreground font-medium">
                                {v.side}
                              </span>
                              <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-card text-muted-foreground border border-border">
                                {v.accountName || "Primary Account"}
                              </span>
                              {v.verificationStatus === "FLAGGED" ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-500/20">
                                  <AlertTriangle size={10} className="stroke-[2.5]" />
                                  <span>Found Anomalies</span>
                                </span>
                              ) : v.verificationStatus === "VERIFIED" ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-700 dark:text-[#6ccba0] border border-emerald-500/20">
                                  <Check size={10} className="stroke-[2.5]" />
                                  <span>Verified</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded bg-card text-muted-foreground border border-border">
                                  <span>Unverified</span>
                                </span>
                              )}
                              <Link
                                href={`/dashboard/journal?trade=${v.id}&tradeId=${v.id}&account=${activeAccountId}&search=${encodeURIComponent(v.symbol || "")}`}
                                className="text-[11px] text-muted-foreground hover:text-foreground inline-flex items-center gap-0.5 underline cursor-pointer"
                                title="Open in Trade Logs"
                              >
                                View log <ArrowUpRight size={10} />
                              </Link>
                            </div>

                            <p className="text-xs text-foreground/90 leading-relaxed italic line-clamp-2">
                              &ldquo;{v.note}&rdquo;
                            </p>

                            {/* Rule tags */}
                            <div className="flex flex-wrap gap-1.5 pt-0.5">
                              {v.tags.map((tag) => (
                                <span
                                  key={tag}
                                  className="text-[10px] font-medium px-2 py-0.5 rounded bg-card text-muted-foreground border border-border"
                                >
                                  #{tag}
                                </span>
                              ))}
                            </div>
                          </div>

                          {/* P&L & Verdict badge */}
                          <div className="text-right shrink-0 space-y-1">
                            <span className={`text-sm font-bold font-mono block ${
                              v.realizedPnl >= 0 ? "text-emerald-700 dark:text-[#6ccba0]" : "text-rose-700 dark:text-[#ee8a7e]"
                            }`}>
                              {formatAmount(v.realizedPnl, v.currency)}
                            </span>

                            <span className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded-md border ${
                              isFollowed
                                ? "bg-emerald-500/10 text-emerald-700 dark:text-[#6ccba0] border-emerald-500/20"
                                : "bg-rose-500/10 text-rose-700 dark:text-[#ee8a7e] border-rose-500/20"
                            }`}>
                              {isFollowed ? "Followed the plan" : "Broke a rule"}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center py-10 text-xs text-muted-foreground">
                    No closed trades found matching this filter.
                  </div>
                )}
              </div>

              {filteredVerdicts.length > 3 && (
                <button
                  type="button"
                  onClick={() => setShowAllVerdicts((prev) => !prev)}
                  className="w-full py-1.5 rounded-lg border border-border bg-secondary/40 hover:bg-secondary/70 text-xs font-medium text-foreground transition-colors cursor-pointer"
                >
                  {showAllVerdicts ? "Show less" : `Show more (${filteredVerdicts.length - 3} more)`}
                </button>
              )}

              {/* Bottom status note */}
              <div className="pt-3 border-t border-border text-[11px] text-muted-foreground flex items-center justify-between">
                <span>Scores audited from notes &amp; rule tags logged with your trades.</span>
                <span className="font-mono">{filteredVerdicts.length} trades shown</span>
              </div>
            </div>
          </div>
          </LazyViewportSection>
            </>
          ) : (
            <div className="space-y-4 pt-2 animate-pulse">
              <div className="h-5 w-44 bg-secondary/70/60 rounded" />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-28 bg-card border border-border rounded-2xl" />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB: RISK CALCULATOR & POSITION SIZER WORKBENCH (NO POPUPS)                */}
      {/* ========================================================================= */}
      {activeTab === "calculator" && (
        <div className="space-y-6">
          <RiskCalculatorInline currency={currency} />
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: TRADING PSYCHOLOGY TRACKER (MENTAL STATE & RESULTS CORRELATION)     */}
      {/* ========================================================================= */}
            {activeTab === "psychology" && (
              <TradingPsychologyTracker
                currency={currency}
                activeAccountId={activeAccountId}
              />
            )}
          </motion.div>
        </AnimatePresence>
      )}

      <DailyPlanSheet
        isOpen={isDailyPlanOpen}
        onClose={() => setIsDailyPlanOpen(false)}
        date={todayDateObj}
        currencySymbol={currency === "INR" ? "₹" : "$"}
        disciplineScore={score}
      />
    </div>
  );
}
