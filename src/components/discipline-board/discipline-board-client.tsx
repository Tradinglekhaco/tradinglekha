"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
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
  ShieldAlert,
  ArrowUpRight,
  Filter,
  X,
  Calculator,
  Brain,
  FileSpreadsheet,
  CheckSquare,
} from "lucide-react";
import { toast } from "sonner";
import { formatNetPnl } from "@/lib/utils";
import { useExchangeRate, convertPnl } from "@/lib/exchange-rate";
import { MobileDropdown, MobileCarousel } from "@/components/mobile/mobile-selectors";
import { getActiveCurrency } from "@/lib/currency";
import { PlanBadge } from "@/components/plan-identifier";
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
import { getAccountName } from "@/lib/trade-accounts";
import dynamic from "next/dynamic";
import { UnifiedDisciplineHero } from "./unified-discipline-hero";
import { GuardrailsStatusStrip } from "./guardrails-status-strip";

const TradingPsychologyTracker = dynamic(
  () => import("./trading-psychology-tracker").then((mod) => mod.TradingPsychologyTracker),
  {
    loading: () => <div className="p-8 rounded-2xl border border-border bg-card animate-pulse h-96 flex items-center justify-center text-xs font-mono text-muted-foreground">Loading Psychology Tracker...</div>,
    ssr: false,
  }
);

const RuleViolationTracker = dynamic(
  () => import("./rule-violation-tracker").then((mod) => mod.RuleViolationTracker),
  {
    loading: () => <div className="p-8 rounded-2xl border border-border bg-card animate-pulse h-96 flex items-center justify-center text-xs font-mono text-muted-foreground">Loading Rule Breaches Workbench...</div>,
    ssr: false,
  }
);

const TradingChecklist = dynamic(
  () => import("./trading-checklist").then((mod) => mod.TradingChecklist),
  {
    loading: () => <div className="p-8 rounded-2xl border border-border bg-card animate-pulse h-96 flex items-center justify-center text-xs font-mono text-muted-foreground">Loading Pre-Trade Checklist...</div>,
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

const DisciplineReportsExport = dynamic(
  () => import("./discipline-reports-export").then((mod) => mod.DisciplineReportsExport),
  {
    loading: () => <div className="p-8 rounded-2xl border border-border bg-card animate-pulse h-96 flex items-center justify-center text-xs font-mono text-muted-foreground">Loading Audit Reports...</div>,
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
  | "psychology"
  | "violations"
  | "checklist"
  | "reports"
  | "board";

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
  tradeCount: number;
  period: string;
  tradeIds?: string[];
}

interface HeatmapRow {
  id: string;
  label: string;
  timeRange: string;
  scores: number[];
}

interface SessionHeatmap {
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
  "Wait for 5m candle close before entry",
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
  const [selectedRingKey, setSelectedRingKey] = useState<string | null>(null);
  const [timeframe, setTimeframe] = useState<"30d" | "90d" | "1y">("30d");
  
  // Selected Active Account state
  const [activeAccountId, setActiveAccountId] = useState<string>("profile_1");

  useEffect(() => {
    queueMicrotask(() => {
      setMounted(true);
      if (typeof window !== "undefined") {
        const stored = localStorage.getItem("tradinglekha_active_account");
        if (stored) setActiveAccountId(stored);
      }
    });
    const onAccountChanged = (e: Event) => {
      const customEvent = e as CustomEvent<{ id?: string }>;
      const newAcc = customEvent?.detail?.id || localStorage.getItem("tradinglekha_active_account") || "profile_1";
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
  const [pledgeChecked, setPledgeChecked] = useState<boolean[]>([true, true, false, false, false]);

  // Calculate pledge streak (consecutive days completed)
  const [pledgeStreak, setPledgeStreak] = useState<number>(3);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const todayKey = new Date().toISOString().split("T")[0];
      const scopedKey = getPledgeKey(activeAccountId, todayKey);
      let saved = localStorage.getItem(scopedKey);
      if (!saved && activeAccountId === "profile_1") {
        saved = localStorage.getItem(`tradinglekha_pledge_${todayKey}`);
      }
      if (saved) {
        const parsed = JSON.parse(saved);
        setPledgeChecked(Array.isArray(parsed) ? parsed : new Array(DEFAULT_PLEDGE.length).fill(false));
      } else {
        setPledgeChecked(new Array(DEFAULT_PLEDGE.length).fill(false));
      }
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
      setPledgeStreak(Math.max(streak, 1));
    } catch {}
  }, [pledgeChecked, activeAccountId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setMountedLowerRows(true);
    }, 80);
    return () => clearTimeout(timer);
  }, []);

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isWeeklyLoading, setIsWeeklyLoading] = useState(false);
  const weeklyReqSeq = useRef<number>(0);
  const lastFetchedRef = useRef<number>(0);
  const AUTO_REFRESH_INTERVAL = DB_SYNC_INTERVAL_MS; // 2 minutes (120,000ms) background sync

  const fetchDisciplineData = async (weekKeyToFetch?: string, force = false) => {
    lastFetchedRef.current = Date.now();
    const targetWeek = weekKeyToFetch || selectedWeek;
    const cacheKey = `discipline_data_${timeframe}_${targetWeek}`;

    if (force) {
      setIsRefreshing(true);
      invalidateClientCache(["discipline"]);
    } else {
      const cached = getClientCache<DisciplineApiResponse>(cacheKey);
      if (cached) {
        setData(cached);
        setLoading(false);
      } else if (!data) {
        setLoading(true);
      }
    }

    try {
      const json = await dedupedFetch<DisciplineApiResponse>(
        `/api/discipline?week=${targetWeek}&timeframe=${timeframe}&accountId=${activeAccountId}`,
        { tags: ["discipline"], forceRefresh: force, cacheTtlMs: DB_SYNC_INTERVAL_MS }
      );
      if (json) {
        clearUserChangePending();
        setData(json);
        setClientCache(cacheKey, json, ["discipline"]);
        setClientCache(`discipline_data_${timeframe}`, json, ["discipline"]);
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

    const cacheKey = `discipline_data_${timeframe}_${targetWeek}`;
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
        `/api/discipline?week=${targetWeek}&timeframe=${timeframe}`,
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
    const cacheKey = `discipline_data_${timeframe}_${selectedWeek}`;
    const cached = getClientCache<DisciplineApiResponse>(cacheKey) || getClientCache<DisciplineApiResponse>("discipline_data_30d");
    if (cached) {
      queueMicrotask(() => {
        setData(cached);
        setLoading(false);
      });
    }

    queueMicrotask(() => {
      fetchDisciplineData(selectedWeek);
    });

    const autoRefreshTimer = setInterval(() => {
      const timeSince = Date.now() - lastFetchedRef.current;
      if (hasUserChangePending() || timeSince >= AUTO_REFRESH_INTERVAL) {
        fetchDisciplineData(selectedWeek, false);
      }
    }, AUTO_REFRESH_INTERVAL);

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        const timeSince = Date.now() - lastFetchedRef.current;
        if (hasUserChangePending() || timeSince >= AUTO_REFRESH_INTERVAL) {
          fetchDisciplineData(selectedWeek, false);
        }
      }
    };

    const onTradesChanged = () => {
      fetchDisciplineData(selectedWeek, false);
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("tradeDeleted", onTradesChanged);
    window.addEventListener("tradesBatchDeleted", onTradesChanged);
    window.addEventListener("tradesBatchMoved", onTradesChanged);
    window.addEventListener("tradeSaved", onTradesChanged);
    window.addEventListener("tradesBatchConfirmed", onTradesChanged);

    return () => {
      clearInterval(autoRefreshTimer);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("tradeDeleted", onTradesChanged);
      window.removeEventListener("tradesBatchDeleted", onTradesChanged);
      window.removeEventListener("tradesBatchMoved", onTradesChanged);
      window.removeEventListener("tradeSaved", onTradesChanged);
      window.removeEventListener("tradesBatchConfirmed", onTradesChanged);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeframe]);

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

  const handleTogglePledge = (idx: number) => {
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
    const text = (textToAdd || newRuleText).trim();
    if (!text) return;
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

  const score = userDisc ? Math.max(0, Math.min(100, userDisc.score)) : 86;
  const tier = useMemo(() => getDisciplineTier(score), [score]);

  // Transformed 6 institutional fitness rings matching client weights:
  // Strategy Adherence (25), Risk Management (25), Stop-loss Discipline (15),
  // No Overtrading (15), Psychology Management (10), Trade Journaling (10) = 100 Total
  const fitnessRings = useMemo(() => {
    if (userDisc?.pillars && userDisc.pillars.length === 6) {
      const radiusList = [112, 96, 80, 64, 48, 32];
      const colorList = ["#10b981", "#06b6d4", "#f59e0b", "#8b5cf6", "#f43f5e", "#84cc16"];
      return userDisc.pillars.map((p, idx) => ({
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

    // Default sample matching Image 2 verbatim (Score = 86/100)
    return [
      {
        key: "strategy",
        label: "Strategy Adherence",
        weight: 25,
        earned: 22,
        score: 88,
        desc: "Setups matched your configured playbook rules & entry confirmations.",
        color: "#10b981",
        ringRadius: 112,
      },
      {
        key: "risk",
        label: "Risk Management",
        weight: 25,
        earned: 24,
        score: 96,
        desc: "Losses kept strictly within planned dollar risk & position sizing.",
        color: "#06b6d4",
        ringRadius: 96,
      },
      {
        key: "stopLoss",
        label: "Stop-Loss Discipline",
        weight: 15,
        earned: 15,
        score: 100,
        desc: "Hard stop-loss defined prior to market entry on every trade.",
        color: "#f59e0b",
        ringRadius: 80,
      },
      {
        key: "noOvertrading",
        label: "No Overtrading",
        weight: 15,
        earned: 12,
        score: 80,
        desc: "Daily trade limits respected without compulsive churn (<= 3/day).",
        color: "#8b5cf6",
        ringRadius: 64,
      },
      {
        key: "psychology",
        label: "Psychology Management",
        weight: 10,
        earned: 7,
        score: 70,
        desc: "Mindset free of FOMO, anger, panic, greed, and revenge tilt.",
        color: "#f43f5e",
        ringRadius: 48,
      },
      {
        key: "journaling",
        label: "Trade Journaling",
        weight: 10,
        earned: 6,
        score: 60,
        desc: "Context, entry reasons, exit logic, and lessons documented.",
        color: "#84cc16",
        ringRadius: 32,
      },
    ];
  }, [userDisc]);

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
      if (activePattern && activePattern.tradeIds && activePattern.tradeIds.length > 0) {
        if (!activePattern.tradeIds.includes(v.id)) return false;
      }
      if (verdictFilter === "followed") return v.verdict === "FOLLOWED";
      if (verdictFilter === "breach") return v.verdict === "BREACH";
      return true;
    });
  }, [userDisc?.recentVerdicts, activePattern, verdictFilter]);

  return (
    <div className="min-h-screen bg-background text-foreground space-y-6 pb-20 w-full transition-colors duration-200">
      {/* Page Header: Common Bold Title (Consistent with Trade Logs & Analytics) + Pro badge + Timeframe controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5">
        <div>
          <div className="flex items-center gap-3 mb-1 flex-wrap">
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-foreground">
              Discipline Board
            </h1>
            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-secondary/60 border border-border shadow-2xs">
              <PlanBadge plan="pro" size="xs" />
            </div>
            <span className="px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-secondary text-foreground border border-border flex items-center gap-1.5" suppressHydrationWarning>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span>{getAccountName(activeAccountId)}</span>
            </span>
          </div>
          <p className="text-sm text-muted-foreground">
            How closely your trades follow your own rules, read from the notes and tags you log with every trade.
          </p>
        </div>

        {/* Right Tools: Timeframe selector (30 days / 90 days / 1 year) & Controls */}
        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          {/* Mobile Timeframe Dropdown (<sm, Dropdown only, NO arrows) */}
          <div className="flex sm:hidden">
            <MobileDropdown
              label={timeframe === "30d" ? "30 days" : timeframe === "90d" ? "90 days" : "1 year"}
              headerTitle="Select Timeframe"
              items={[
                {
                  id: "30d",
                  label: "30 days",
                  isSelected: timeframe === "30d",
                  onSelect: () => setTimeframe("30d"),
                },
                {
                  id: "90d",
                  label: "90 days",
                  isSelected: timeframe === "90d",
                  onSelect: () => setTimeframe("90d"),
                },
                {
                  id: "1y",
                  label: "1 year",
                  isSelected: timeframe === "1y",
                  onSelect: () => setTimeframe("1y"),
                },
              ]}
              popoverWidth="w-48"
            />
          </div>

          {/* Desktop Timeframe Magnetic Pill Filter (Preserved for sm+) */}
          <div className="hidden sm:flex items-center gap-1 bg-secondary/60 p-1 rounded-xl border border-border text-xs relative shadow-2xs">
            {([
              { id: "30d", label: "30 days" },
              { id: "90d", label: "90 days" },
              { id: "1y", label: "1 year" },
            ] as const).map((tf) => {
              const isActive = timeframe === tf.id;
              return (
                <button
                  key={tf.id}
                  type="button"
                  onClick={() => {
                    playSound("click");
                    setTimeframe(tf.id);
                  }}
                  className={`relative px-3 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    isActive
                      ? "text-foreground font-bold"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="discipline-timeframe-magnetic-pill"
                      className="absolute inset-0 bg-card rounded-lg border border-border shadow-xs"
                      transition={{ type: "spring", stiffness: 450, damping: 32 }}
                    />
                  )}
                  <span className="relative z-10">{tf.label}</span>
                </button>
              );
            })}
          </div>

          {/* Privacy Toggle */}
          {mounted && userDisc && (
            <div className="hidden sm:flex items-center gap-1 bg-secondary/60 p-1 rounded-xl border border-border text-xs shadow-2xs">
              {(["PUBLIC", "ANONYMOUS", "PRIVATE"] as const).map((v) => {
                const isActive = userDisc.visibility === v;
                return (
                  <button
                    key={v}
                    disabled={updatingVisibility}
                    onClick={() => {
                      playSound("click");
                      handleVisibilityChange(v);
                    }}
                    className={`relative px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-colors cursor-pointer ${
                      isActive ? "text-foreground font-bold" : "text-muted-foreground hover:text-foreground"
                    }`}
                    title={`Discipline profile visibility: ${v.toLowerCase()}`}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="discipline-privacy-pill"
                        className="absolute inset-0 bg-card rounded-lg border border-border shadow-xs"
                        transition={{ type: "spring", stiffness: 450, damping: 32 }}
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-1">
                      {v === "PUBLIC" && <Eye size={11} strokeWidth={1.75} />}
                      {v === "ANONYMOUS" && <EyeOff size={11} strokeWidth={1.75} />}
                      {v === "PRIVATE" && <Lock size={11} strokeWidth={1.75} />}
                      <span className="capitalize">{v.toLowerCase()}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Risk Calculator Action Button */}
          <button
            type="button"
            onClick={() => {
              playSound("click");
              setActiveTab("calculator");
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer active:scale-95 shadow-xs ${
              activeTab === "calculator"
                ? "bg-foreground text-background border-foreground hover:bg-foreground/90 font-semibold"
                : "border-border bg-secondary/60 hover:bg-secondary dark:hover:bg-[#191A19] hover:border-foreground/20 text-muted-foreground hover:text-foreground"
            }`}
            title="Open Institutional Risk & Position Size Calculator"
          >
            <Calculator size={13} strokeWidth={1.75} />
            <span>Risk Calculator</span>
          </button>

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

      {/* Mobile Main Tab Carousel (<sm, with arrow buttons) */}
      <div className="flex sm:hidden w-full pb-2">
        <MobileCarousel
          items={[
            {
              id: "overview",
              label: "Discipline Overview",
              icon: <Activity size={13} />,
            },
            {
              id: "calculator",
              label: "Risk Calculator",
              icon: <Calculator size={13} />,
            },
            {
              id: "psychology",
              label: "Psychology",
              icon: <Brain size={13} />,
            },
            {
              id: "violations",
              label: "Mistakes & Violations",
              icon: <ShieldAlert size={13} />,
            },
            {
              id: "checklist",
              label: "Daily Checklist",
              icon: <CheckSquare size={13} />,
            },
            {
              id: "reports",
              label: "Reports & Export",
              icon: <FileSpreadsheet size={13} />,
            },
            {
              id: "board",
              label: "Community Standings",
              icon: <Trophy size={13} />,
              badge: weeklyData?.totalRankedTraders ? String(weeklyData.totalRankedTraders) : undefined,
            },
          ]}
          activeId={activeTab}
          onChange={(newTab) => {
            playSound("click");
            setActiveTab(newTab as DisciplineTab);
          }}
          showArrows={true}
          layoutId="discipline-main-tab-mobile-carousel"
          className="w-full"
        />
      </div>

      {/* Main Tab Navigation */}
      <div className="hidden sm:flex items-center justify-between border-b border-border pb-2 overflow-x-auto no-scrollbar gap-2">
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-secondary/60 border border-border shrink-0 relative shadow-2xs">
          {[
            {
              id: "overview",
              label: "Discipline Overview",
              icon: <Activity size={14} strokeWidth={1.75} />,
            },
            {
              id: "calculator",
              label: "Risk Calculator",
              icon: <Calculator size={14} strokeWidth={1.75} />,
            },
            {
              id: "psychology",
              label: "Psychology Tracker",
              icon: <Brain size={14} strokeWidth={1.75} />,
            },
            {
              id: "violations",
              label: "Rule Violations & Mistakes",
              icon: <ShieldAlert size={14} strokeWidth={1.75} />,
            },
            {
              id: "checklist",
              label: "Daily Checklist",
              icon: <CheckSquare size={14} strokeWidth={1.75} />,
            },
            {
              id: "reports",
              label: "Reports & CSV Export",
              icon: <FileSpreadsheet size={14} strokeWidth={1.75} />,
            },
            {
              id: "board",
              label: "Community Standings",
              icon: <Trophy size={14} strokeWidth={1.75} />,
              badge: weeklyData?.totalRankedTraders,
            },
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  playSound("click");
                  setActiveTab(tab.id as DisciplineTab);
                }}
                className={`relative flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer select-none ${
                  isActive ? "text-foreground font-bold" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="discipline-maintab-magnetic-pill"
                    className="absolute inset-0 bg-card rounded-lg border border-border shadow-xs"
                    transition={{ type: "spring", stiffness: 450, damping: 32 }}
                  />
                )}
                <span className="relative z-10 flex items-center gap-1.5">
                  {tab.icon}
                  <span>{tab.label}</span>
                  {tab.badge !== undefined && (
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-secondary border border-border text-muted-foreground">
                      {tab.badge}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>

        {/* Quick Rank Callout on Overview Tab */}
        {mounted && activeTab === "overview" && userDisc?.userRank && (
          <button
            onClick={() => setActiveTab("board")}
            className="hidden md:inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground font-mono transition-colors cursor-pointer active:scale-95"
          >
            <Trophy size={12} strokeWidth={1.75} className="text-amber-500" />
            <span>Community Rank: #{userDisc.userRank}</span>
            <ArrowUpRight size={12} strokeWidth={1.75} />
          </button>
        )}
      </div>

      {/* High-Fidelity Skeleton Loading State (Shown only until database data is received) */}
      {loading && !data ? (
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
        <>
          {/* ========================================================================= */}
          {/* TAB 1: UNIFIED DISCIPLINE OVERVIEW (HERO + GUARDRAILS + TAPE)             */}
          {/* ========================================================================= */}
          {activeTab === "overview" && (
            <div className="space-y-6">
              {/* 1. Unified Authority Hero Card: Score, Ring, Streak & 6 Weighted Pillars */}
              <UnifiedDisciplineHero
                score={score}
                tier={tier}
                timeframe={timeframe}
                streakDays={userDisc?.tapeStats?.currentStreak || 7}
                userRank={userDisc?.userRank}
                pillars={fitnessRings}
                onSelectTab={(t) => setActiveTab(t as DisciplineTab)}
                selectedPillarKey={selectedRingKey}
                onSelectPillar={setSelectedRingKey}
              />

              {/* 2. Slim Guardrails Status Strip (Live trade cap & revenge-trading monitor) */}
              <GuardrailsStatusStrip
                todayTradesCount={userDisc?.disciplineTape ? Math.min(4, userDisc.disciplineTape.length) : 2}
                maxDailyTrades={3}
                lastTradePnl={userDisc?.disciplineTape?.[userDisc.disciplineTape.length - 1]?.pnl || -2400}
                lastTradeMinutesAgo={25}
              />

              {/* 3. Full-Width Interactive Discipline Tape & Metrics Card */}
              <div className="p-6 rounded-2xl border border-border bg-card space-y-5 transition-all duration-300 shadow-xs">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-foreground">Discipline tape</h3>
                      <p className="text-xs text-muted-foreground">
                        Last {userDisc?.disciplineTape?.length || 0} trades: {userDisc?.tapeStats?.followedPlanPct || 100}% followed the plan, {userDisc?.tapeStats?.ruleBreaches || 0} broke a rule. Click any bar to inspect trade.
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
                              <a
                                href={`/dashboard/journal?trade=${selectedTapeTrade.id}&tradeId=${selectedTapeTrade.id}&account=${selectedTapeTrade.accountCategory || 'profile_1'}&search=${selectedTapeTrade.symbol}`}
                                onClick={() => {
                                  const targetAcc = selectedTapeTrade.accountCategory || 'profile_1';
                                  if (typeof window !== 'undefined') {
                                    localStorage.setItem('tradinglekha_active_account', targetAcc);
                                    window.dispatchEvent(new CustomEvent('accountChanged', { detail: { id: targetAcc } }));
                                  }
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-foreground text-background font-semibold hover:opacity-90 transition-all text-xs cursor-pointer active:scale-95 shadow-xs"
                                title="Open this trade in Trade Logs"
                              >
                                <span className="hidden sm:inline">Open in Trade Logs</span>
                                <span className="sm:hidden text-[11px]">Open</span>
                                <ArrowUpRight size={13} strokeWidth={1.75} />
                              </a>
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
                    {userDisc?.tapeStats?.followedPlanPct || 100}%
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

          {/* ROW 2 & ROW 3: Deferred progressive load for sub-50ms initial paint */}
          {mountedLowerRows ? (
            <>
              {/* ROW 2: Patterns in your trades - 100% REAL CALCULATIONS */}
          <div className="space-y-3 pt-2">
            <div>
              <h2 className="text-base font-bold text-foreground">Patterns in your trades</h2>
              <p className="text-xs text-muted-foreground">
                Found by reading {userDisc?.tradeCount || 0} trade notes alongside time of day, position size and result.
              </p>
            </div>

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
                        {formatAmount(pat.pnl)}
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
                              document.getElementById("recent-verdicts-section")?.scrollIntoView({ behavior: "smooth" });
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
          </div>

          {/* ROW 3: When your discipline slips (Heatmap) & This week's commitments - 100% REAL */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch pt-2">
            {/* Left Card: When your discipline slips (Session & Weekday Heatmap) */}
            <div className="lg:col-span-7 p-6 rounded-2xl border border-border bg-card flex flex-col justify-between space-y-5 shadow-xs">
              <div>
                <h3 className="text-sm font-bold text-foreground">When your discipline slips</h3>
                <p className="text-xs text-muted-foreground">
                  Average discipline score by weekday and market session, calculated from your logged trades.
                </p>
              </div>

              {/* Heatmap Grid */}
              <div className="overflow-x-auto custom-scrollbar pb-2 -mx-1 px-1">
                <div className="min-w-[440px] space-y-2">
                  {/* Header row: Days of week */}
                  <div className="grid grid-cols-6 gap-2 text-center text-xs text-muted-foreground font-semibold font-mono">
                  <span />
                  {userDisc?.sessionHeatmap?.days.map((day) => (
                    <span key={day}>{day}</span>
                  ))}
                </div>

                {/* Session rows: Open, Midday, Close */}
                {(userDisc?.sessionHeatmap?.rows || []).map((row) => (
                  <div key={row.id} className="grid grid-cols-6 gap-2 items-center">
                    <div className="text-left">
                      <span className="text-xs font-bold text-foreground block">{row.label}</span>
                      <span className="text-[10px] text-muted-foreground leading-none">{row.timeRange}</span>
                    </div>

                    {row.scores.map((scoreVal, colIdx) => {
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
                          className={`h-11 rounded-xl flex items-center justify-center font-mono font-bold text-sm border transition-all duration-150 hover:scale-[1.04] hover:shadow-xs cursor-pointer ${bgClass}`}
                        >
                          {scoreVal}
                        </div>
                      );
                    })}
                  </div>
                ))}
                </div>
              </div>

              {/* Heatmap Legend & Analytical insight */}
              <div className="space-y-2 pt-2 border-t border-border">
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

                <p className="text-xs text-muted-foreground">
                  {userDisc?.sessionHeatmap?.insight || "Discipline adherence analyzed across your weekday market sessions."}
                </p>
              </div>
            </div>

            {/* Right Card: This week's commitments */}
            <div className="lg:col-span-5 p-6 rounded-2xl border border-border bg-card flex flex-col justify-between space-y-4 shadow-xs">
              <div>
                <h3 className="text-sm font-bold text-foreground">This week&apos;s commitments</h3>
                <p className="text-xs text-muted-foreground">
                  Active rules audited against your trades this week.
                </p>
              </div>

              {/* Commitments list */}
              <div className="space-y-4">
                {(userDisc?.commitments || []).map((comm) => (
                  <div key={comm.id} className="space-y-2">
                    <h4 className="text-xs font-bold text-foreground leading-snug">
                      {comm.title}
                    </h4>

                    {/* Day circles M, T, W, T, F */}
                    <div className="flex items-center gap-2">
                      {comm.days.map((d, dIdx) => {
                        let circleClass = "border border-black/[0.06] dark:border-white/[0.06] bg-neutral-100 dark:bg-white/[0.05] text-neutral-400";
                        if (d.status === "kept") circleClass = "bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-400 font-bold";
                        if (d.status === "missed") circleClass = "bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-400 font-bold";
                        if (d.status === "today") circleClass = "ring-2 ring-neutral-900 dark:ring-neutral-100 text-neutral-900 dark:text-neutral-100 font-extrabold bg-white border border-border";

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

          {/* ROW 4: What you write when it matters & Recent trades and verdicts */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start pt-2">
            {/* Left Card: What you write when it matters */}
            <div className="lg:col-span-5 p-6 rounded-2xl border border-border bg-card space-y-5 shadow-xs">
              <div>
                <h3 className="text-sm font-bold text-foreground">What you write when it matters</h3>
                <p className="text-xs text-muted-foreground">
                  Real tags and phrases from your trade notes, counted by how often they appear.
                </p>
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
              <div className="divide-y divide-border space-y-3 max-h-[600px] overflow-y-auto pr-1">
                {filteredVerdicts.length > 0 ? (
                  filteredVerdicts.map((v) => {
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
                              <a
                                href={`/dashboard/journal?trade=${v.id}&tradeId=${v.id}&account=${v.accountCategory || 'profile_1'}&search=${v.symbol}`}
                                onClick={() => {
                                  const targetAcc = v.accountCategory || 'profile_1';
                                  if (typeof window !== 'undefined') {
                                    localStorage.setItem('tradinglekha_active_account', targetAcc);
                                    window.dispatchEvent(new CustomEvent('accountChanged', { detail: { id: targetAcc } }));
                                  }
                                }}
                                className="text-[11px] text-muted-foreground hover:text-foreground inline-flex items-center gap-0.5 underline cursor-pointer"
                                title="Open in Trade Logs"
                              >
                                View log <ArrowUpRight size={10} />
                              </a>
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

              {/* Bottom status note */}
              <div className="pt-3 border-t border-border text-[11px] text-muted-foreground flex items-center justify-between">
                <span>Scores audited from notes &amp; rule tags logged with your trades.</span>
                <span className="font-mono">{filteredVerdicts.length} trades shown</span>
              </div>
            </div>
          </div>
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
        <TradingPsychologyTracker currency={currency} activeAccountId={activeAccountId} />
      )}

      {/* ========================================================================= */}
      {/* TAB 3: RULE VIOLATION TRACKER (MISTAKE LOGGER & CAPITAL LEAK AUDIT)        */}
      {/* ========================================================================= */}
      {activeTab === "violations" && (
        <RuleViolationTracker currency={currency} activeAccountId={activeAccountId} />
      )}

      {/* ========================================================================= */}
      {/* TAB 4: WEEKLY & MONTHLY PERFORMANCE REPORTS (CSV AUDIT EXPORT)             */}
      {/* ========================================================================= */}
      {activeTab === "reports" && (
        <DisciplineReportsExport
          score={score}
          currency={currency}
          tradesCount={userDisc?.tapeStats?.tradesLogged || userDisc?.tradeCount || 46}
        />
      )}

      {/* ========================================================================= */}
      {/* TAB 5: DISCIPLINE STANDINGS & SPOTLIGHT (COMMUNITY LEADERBOARD)             */}
      {/* ========================================================================= */}
      {activeTab === "board" && (
        <div className="space-y-6">
          {/* Top Weekly Navigation Banner */}
          <div className="p-4 rounded-2xl border border-border bg-card flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center gap-2">
              <Calendar size={15} strokeWidth={1.75} className="text-foreground shrink-0" />
              <span className="text-xs font-mono font-bold text-foreground">
                {weeklyData?.weekLabel || formatWeekRangeLabel(selectedWeek)}
              </span>
              {isWeeklyLoading && (
                <span className="inline-flex items-center gap-1.5 text-[10px] font-mono text-muted-foreground bg-secondary px-2 py-0.5 rounded-full border border-border">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Updating...
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrevWeek}
                className="p-1.5 rounded-lg border border-border bg-secondary/60 hover:bg-secondary dark:hover:bg-[#202220] hover:border-foreground/20 text-foreground transition-all cursor-pointer active:scale-95 shadow-2xs"
                title="Previous Week"
              >
                <ChevronLeft size={14} strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={handleCurrentWeek}
                className="px-2.5 py-1 rounded-lg border border-border bg-secondary/60 hover:bg-secondary dark:hover:bg-[#202220] hover:border-foreground/20 text-xs font-mono font-semibold text-foreground transition-all cursor-pointer active:scale-95 shadow-2xs"
              >
                Current Week
              </button>
              <button
                type="button"
                onClick={handleNextWeek}
                className="p-1.5 rounded-lg border border-border bg-secondary/60 hover:bg-secondary dark:hover:bg-[#202220] hover:border-foreground/20 text-foreground transition-all cursor-pointer active:scale-95 shadow-2xs"
                title="Next Week"
              >
                <ChevronRight size={14} strokeWidth={1.75} />
              </button>
            </div>
          </div>

          {/* Current User Discipline Standing Card - 100% UNIFIED NUMBERS WITH TAB 1 */}
          <div className="p-5 rounded-2xl border border-border bg-card shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
              <div className="space-y-1.5 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-mono font-bold text-emerald-700 dark:text-[#6ccba0] flex items-center gap-1">
                    <CheckCircle2 size={13} /> Qualified Discipline Trader
                  </span>
                  {isWeeklyLoading ? (
                    <div className="h-3.5 w-40 bg-secondary/70 animate-pulse rounded" />
                  ) : (
                    <>
                      <span className="text-xs text-muted-foreground font-mono">
                        · {userWeekly ? userWeekly.tradesCount : (userDisc?.tradeCount || 0)} trades logged
                      </span>
                      <span className="text-xs text-muted-foreground font-mono">
                        · {userWeekly ? `${userWeekly.winRate}% win rate` : `${userDisc?.tapeStats?.followedPlanPct || 100}% followed plan`}
                      </span>
                    </>
                  )}
                </div>

                <div className="text-sm font-bold text-foreground">
                  {userDisc?.visibility === "PRIVATE" ? (
                    <span className="text-muted-foreground flex items-center gap-1">
                      <Lock size={12} /> Profile Private (Hidden from Community Standings)
                    </span>
                  ) : isWeeklyLoading ? (
                    <div className="h-4 w-44 bg-secondary/70 animate-pulse rounded mt-1" />
                  ) : (userWeekly?.userRank || userDisc?.userRank) ? (
                    <span className="flex items-center gap-1.5">
                      <Trophy size={14} className="text-amber-500" />
                      Current Community Standing: #{userWeekly?.userRank || userDisc?.userRank}
                    </span>
                  ) : (
                    <span>Ranked Trader</span>
                  )}
                </div>

                <p className="text-xs text-muted-foreground">
                  Your discipline metrics reflect execution across all verified trades and rule adherence.
                </p>
              </div>

              {isWeeklyLoading ? (
                <div className="flex items-center gap-5 shrink-0 self-start sm:self-auto border-t sm:border-t-0 pt-3 sm:pt-0 border-border">
                  <div className="text-left sm:text-right space-y-1">
                    <span className="text-[10px] font-mono text-muted-foreground uppercase block font-bold">DISCIPLINE SCORE</span>
                    <div className="h-8 w-20 bg-secondary/70 animate-pulse rounded-lg" />
                  </div>
                  <div className="text-left sm:text-right pl-4 border-l border-border space-y-1">
                    <span className="text-[10px] font-mono text-muted-foreground uppercase block font-bold">WIN RATE</span>
                    <div className="h-8 w-16 bg-secondary/70 animate-pulse rounded-lg" />
                  </div>
                  <div className="text-left sm:text-right pl-4 border-l border-border space-y-1">
                    <span className="text-[10px] font-mono text-muted-foreground uppercase block font-bold">RANK</span>
                    <div className="h-8 w-14 bg-secondary/70 animate-pulse rounded-lg" />
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-5 shrink-0 self-start sm:self-auto border-t sm:border-t-0 pt-3 sm:pt-0 border-border">
                  <div className="text-left sm:text-right">
                    <span className="text-[10px] font-mono text-muted-foreground uppercase block font-bold">DISCIPLINE SCORE</span>
                    <div className="flex items-baseline gap-1.5 justify-start sm:justify-end">
                      <span className="text-3xl font-black font-mono text-foreground">
                        {userWeekly?.score ?? userDisc?.score ?? 74}
                      </span>
                      <span className="text-xs text-muted-foreground font-mono">/ 100</span>
                    </div>
                  </div>
                  <div className="text-left sm:text-right pl-4 border-l border-border">
                    <span className="text-[10px] font-mono text-muted-foreground uppercase block font-bold">WIN RATE</span>
                    <span className="text-3xl font-black font-mono text-foreground">
                      {userWeekly ? userWeekly.winRate : (userDisc?.winRate ?? 68)}%
                    </span>
                  </div>
                  <div className="text-left sm:text-right pl-4 border-l border-border">
                    <span className="text-[10px] font-mono text-muted-foreground uppercase block font-bold">RANK</span>
                    <span className="text-3xl font-black font-mono text-foreground">
                      {userWeekly?.userRank ? `#${userWeekly.userRank}` : (userDisc?.userRank ? `#${userDisc.userRank}` : "—")}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Disciplined Trader of the Week (Spotlight Hero Card) */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <h2 className="text-sm sm:text-base font-bold text-foreground tracking-tight">
                Disciplined Trader of the Week
              </h2>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20">
                TOP EXECUTION
              </span>
            </div>

            {isWeeklyLoading ? (
              <div className="p-5 sm:p-6 rounded-2xl border border-border bg-card shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                  <div className="flex items-start sm:items-center gap-4 min-w-0 flex-1">
                    <div className="w-12 h-12 rounded-2xl bg-secondary/70 animate-pulse shrink-0" />
                    <div className="min-w-0 space-y-2 flex-1">
                      <div className="h-5 w-40 bg-secondary/70 animate-pulse rounded-md" />
                      <div className="h-3.5 w-56 bg-secondary/70 animate-pulse rounded-md" />
                      <div className="h-3.5 w-32 bg-secondary/70 animate-pulse rounded-md" />
                    </div>
                  </div>
                  <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center border-t sm:border-t-0 sm:border-l border-border pt-3 sm:pt-0 sm:pl-6 shrink-0 space-y-1.5">
                    <div className="h-3 w-24 bg-secondary/70 animate-pulse rounded" />
                    <div className="h-9 w-16 bg-secondary/70 animate-pulse rounded-md" />
                    <div className="h-2.5 w-20 bg-secondary/70 animate-pulse rounded" />
                  </div>
                </div>
              </div>
            ) : spotlight ? (
              <div className="p-5 sm:p-6 rounded-2xl border border-amber-500/30 bg-card shadow-xs relative overflow-hidden group transition-all hover:border-amber-500/50">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 relative z-10">
                  <div className="flex items-start sm:items-center gap-4 min-w-0">
                    <div className="w-12 h-12 rounded-2xl bg-secondary border border-border text-foreground flex items-center justify-center shrink-0 font-bold text-base shadow-2xs">
                      {spotlight.avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={spotlight.avatarUrl} alt="" className="w-full h-full rounded-2xl object-cover" />
                      ) : (
                        spotlight.name.charAt(0).toUpperCase()
                      )}
                    </div>

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-base sm:text-lg font-extrabold text-foreground tracking-tight truncate">
                          {spotlight.name}
                        </span>
                        {spotlight.isCurrentUser && (
                          <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-foreground text-background">
                            You
                          </span>
                        )}
                        <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-secondary text-foreground border border-border inline-flex items-center gap-1 shrink-0">
                          {spotlight.archetype}
                        </span>
                      </div>

                      <div className="text-xs text-muted-foreground flex flex-wrap items-center gap-1.5">
                        <span>{spotlight.tradesCount} trades</span>
                        <span>·</span>
                        <span>{spotlight.winsCount}W / {spotlight.lossesCount}L</span>
                        <span>·</span>
                        <span className="font-semibold text-foreground">{spotlight.winRate}% win rate</span>
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                          {spotlight.roi}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          · {spotlight.activeDays} {spotlight.activeDays === 1 ? "session" : "sessions"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center border-t sm:border-t-0 sm:border-l border-border pt-3 sm:pt-0 sm:pl-6 shrink-0">
                    <span className="text-[10px] font-mono font-bold text-muted-foreground uppercase tracking-widest block">
                      DISCIPLINE SCORE
                    </span>
                    <span className="text-3xl sm:text-4xl font-black font-mono tracking-tight text-foreground sm:text-right">
                      {spotlight.disciplineScore}
                    </span>
                    <span className="text-[10px] font-mono text-muted-foreground sm:text-right block">
                      Process Adherence
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-8 rounded-2xl border border-border bg-card/60/60 text-center text-xs text-muted-foreground shadow-xs">
                No verified trader qualified for the spotlight this week yet.
              </div>
            )}
          </div>

          {/* Community Profile Listing (Table) */}
          <div className="space-y-3 pt-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-foreground tracking-tight">
                  {leaderboardMode === "weekly" ? "Weekly Community Standings" : "All-Time Community Rankings"}
                </h2>
                <span className="text-xs font-mono text-muted-foreground">
                  {leaderboardMode === "weekly"
                    ? `${weeklyData?.weeklyLeaderboard?.length || 0} Ranked Traders`
                    : `${data?.leaderboard?.length || 0} Ranked Traders`}
                </span>
              </div>

              {/* Mobile Mode Switcher (<sm) */}
              <div className="flex sm:hidden w-full">
                <MobileCarousel
                  items={[
                    { id: "weekly", label: "Weekly Standings" },
                    { id: "allTime", label: "All-Time Champions" },
                  ]}
                  activeId={leaderboardMode}
                  onChange={(m) => {
                    playSound("click");
                    setLeaderboardMode(m as LeaderboardMode);
                  }}
                  showArrows={true}
                  layoutId="discipline-leaderboard-mode-mobile-carousel"
                  className="w-full"
                />
              </div>

              {/* Magnetic Pill Mode Switcher (sm+) */}
              <div className="hidden sm:flex items-center gap-1 bg-secondary/60 p-1 rounded-xl border border-border text-xs relative self-start sm:self-auto shadow-2xs">
                {([
                  { id: "weekly", label: "Weekly Standings" },
                  { id: "allTime", label: "All-Time Champions" },
                ] as const).map((m) => {
                  const isActive = leaderboardMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        playSound("click");
                        setLeaderboardMode(m.id);
                      }}
                      className={`relative px-3 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer select-none ${
                        isActive ? "text-foreground font-bold" : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {isActive && (
                        <motion.div
                          layoutId="discipline-leaderboard-magnetic-pill"
                          className="absolute inset-0 bg-card rounded-lg border border-border shadow-xs"
                          transition={{ type: "spring", stiffness: 450, damping: 32 }}
                        />
                      )}
                      <span className="relative z-10">{m.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {userDisc?.visibility === "PRIVATE" && (
              <div className="p-3.5 rounded-xl border border-border bg-secondary/60 flex items-center gap-2.5 text-xs text-muted-foreground shadow-2xs">
                <Lock size={14} strokeWidth={1.75} className="text-foreground shrink-0" />
                <span>Your profile is currently Private. You are hidden from community standings.</span>
              </div>
            )}

            {/* Desktop Table View */}
            <div className="border border-border rounded-2xl bg-card overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-100/70 border-b border-border text-[10px] uppercase font-mono text-muted-foreground">
                    <tr>
                      <th className="py-3 px-4 w-12 text-center">Rank</th>
                      <th className="py-3 px-4">Trader</th>
                      <th className="py-3 px-4 text-center">Discipline Score</th>
                      <th className="py-3 px-4 text-center">Risk Mgmt</th>
                      <th className="py-3 px-4 text-center">Rule Adherence</th>
                      <th className="py-3 px-4 text-center">Journaling</th>
                      <th className="py-3 px-4 text-center">Consistency</th>
                      <th className="py-3 px-4 text-right">Sample</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {isWeeklyLoading && leaderboardMode === "weekly" ? (
                      Array.from({ length: 5 }).map((_, i) => (
                        <tr key={`skel-row-${i}`} className="animate-pulse">
                          <td className="py-3.5 px-4 text-center">
                            <div className="w-6 h-6 mx-auto rounded-full bg-secondary/70" />
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2.5">
                              <div className="w-7 h-7 rounded-lg bg-secondary/70 shrink-0" />
                              <div className="space-y-1.5 flex-1 min-w-0">
                                <div className="h-3 w-28 bg-secondary/70 rounded" />
                                <div className="h-2.5 w-20 bg-secondary/50/60 rounded" />
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <div className="h-4 w-10 mx-auto bg-secondary/70 rounded" />
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <div className="h-3.5 w-8 mx-auto bg-secondary/50/60 rounded" />
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <div className="h-3.5 w-8 mx-auto bg-secondary/50/60 rounded" />
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <div className="h-3.5 w-8 mx-auto bg-secondary/50/60 rounded" />
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <div className="h-3.5 w-8 mx-auto bg-secondary/50/60 rounded" />
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="h-3.5 w-14 ml-auto bg-secondary/50/60 rounded" />
                          </td>
                        </tr>
                      ))
                    ) : (leaderboardMode === "weekly" ? weeklyData?.weeklyLeaderboard : data?.leaderboard)?.length ? (
                      (leaderboardMode === "weekly" ? weeklyData?.weeklyLeaderboard : data?.leaderboard)!.map((trader: LeaderboardTrader) => (
                        <tr
                          key={trader.userId}
                          className={`hover:bg-neutral-50 dark:hover:bg-white/[0.03] transition-colors ${
                            trader.isCurrentUser ? "bg-primary/5 font-semibold" : ""
                          }`}
                        >
                          <td className="py-3.5 px-4 text-center font-mono font-bold">
                            {trader.rank <= 3 ? (
                              <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${
                                trader.rank === 1
                                  ? "bg-amber-500/20 text-amber-700 dark:text-amber-400 border border-amber-500/30"
                                  : trader.rank === 2
                                  ? "bg-slate-300/30 text-slate-800 dark:text-[#F4F4F2] border border-slate-300 dark:border-[#262926]"
                                  : "bg-amber-700/20 text-amber-800 dark:text-amber-500 border border-amber-700/30"
                              }`}>
                                {trader.rank}
                              </span>
                            ) : (
                              `#${trader.rank}`
                            )}
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2.5">
                              <div className="w-7 h-7 rounded-lg bg-secondary border border-border flex items-center justify-center text-[11px] font-bold text-foreground shrink-0 overflow-hidden">
                                {trader.avatarUrl ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img src={trader.avatarUrl} alt="" className="w-full h-full object-cover" />
                                ) : (
                                  trader.name.charAt(0).toUpperCase()
                                )}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-bold text-foreground truncate">{trader.name}</span>
                                  {trader.isCurrentUser && (
                                    <span className="text-[9px] font-mono font-bold px-1 rounded bg-foreground text-background">
                                      You
                                    </span>
                                  )}
                                </div>
                                <span className="text-[10px] text-muted-foreground block truncate">
                                  {trader.archetype || "Verified Operator"}
                                </span>
                              </div>
                            </div>
                          </td>

                          <td className="py-3.5 px-4 text-center">
                            <span className="font-mono font-black text-sm text-foreground">
                              {trader.disciplineScore}
                            </span>
                          </td>

                          <td className="py-3.5 px-4 text-center font-mono text-muted-foreground">
                            {trader.riskScore}%
                          </td>

                          <td className="py-3.5 px-4 text-center font-mono text-muted-foreground">
                            {trader.rulesScore}%
                          </td>

                          <td className="py-3.5 px-4 text-center font-mono text-muted-foreground">
                            {trader.journalScore}%
                          </td>

                          <td className="py-3.5 px-4 text-center font-mono text-muted-foreground">
                            {trader.consistencyScore}%
                          </td>

                          <td className="py-3.5 px-4 text-right font-mono text-muted-foreground text-[11px]">
                            {trader.tradesCount || trader.tradeCount} trades
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={8} className="py-12 text-center text-xs text-muted-foreground">
                          No ranked traders yet for this timeframe. Complete 10 trades across 3 sessions to qualify!
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 6: DAILY PROTOCOL & CHECKLIST (PRE-FLIGHT CHECK & ACTIVE PLAYBOOK)     */}
      {/* ========================================================================= */}
      {activeTab === "checklist" && (
        <div className="space-y-6">
          {/* Pre-Trade Execution Checklist */}
          <TradingChecklist activeAccountId={activeAccountId} />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Pre-Session Discipline Pledge */}
          <div className="p-6 rounded-2xl border border-border bg-card space-y-4 shadow-xs">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                  <CheckCircle2 size={16} strokeWidth={1.75} className="text-emerald-700 dark:text-[#4ade80]" />
                  Pre-Market Execution Routine
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Complete these 5 non-negotiable checks before placing order #1 today.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold text-amber-500 flex items-center gap-1">
                  <Flame size={13} strokeWidth={1.75} className="text-amber-500" /> {pledgeStreak}d
                </span>
                <span className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded border ${
                  isPledgeReady
                    ? "bg-emerald-500/10 text-emerald-700 dark:text-[#4ade80] border-emerald-500/20"
                    : "bg-secondary text-muted-foreground border-border"
                }`}>
                  {pledgeCompletedCount} / {DEFAULT_PLEDGE.length} Done
                </span>
              </div>
            </div>

            <div className="space-y-2.5">
              {DEFAULT_PLEDGE.map((item, idx) => {
                const checked = pledgeChecked[idx] || false;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleTogglePledge(idx)}
                    className={`w-full flex items-center gap-3 p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      checked
                        ? "bg-secondary/60 border-border text-foreground"
                        : "bg-card border-border/80 text-muted-foreground hover:text-foreground hover:border-foreground/20"
                    }`}
                  >
                    <div className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors shrink-0 ${
                      checked ? "bg-foreground border-foreground text-background" : "border-border bg-secondary/60"
                    }`}>
                      {checked && <Check size={12} strokeWidth={1.75} />}
                    </div>
                    <span className="text-xs font-medium leading-relaxed">{item}</span>
                  </button>
                );
              })}
            </div>

            <div className={`p-3.5 rounded-xl border text-xs leading-relaxed ${
              isPledgeReady
                ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-800 dark:text-[#4ade80] font-medium"
                : "bg-secondary/60 border-border text-muted-foreground"
            }`}>
              {isPledgeReady ? (
                <span className="flex items-center gap-1.5">
                  <Check size={13} strokeWidth={1.75} className="text-emerald-700 dark:text-[#4ade80] shrink-0" />
                  Pre-session protocol verified. You are cleared for disciplined order execution.
                </span>
              ) : (
                <span>Complete all 5 checkpoints prior to opening your trading terminal to preserve psychological composure.</span>
              )}
            </div>
          </div>

          {/* Configured Discipline Rules Manager */}
          <div className="p-6 rounded-2xl border border-border bg-card space-y-4 shadow-xs">
            <div>
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <Target size={16} strokeWidth={1.75} className="text-sky-500" />
                Active Trading Rules Playbook
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Your personal trading commandments audited in Pillar 2 (Rule Adherence).
              </p>
            </div>

            {/* Quick-Add Chips */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-mono text-muted-foreground uppercase font-bold">Quick-Add Standard Rules</span>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_RULE_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleAddRule(preset)}
                    disabled={submittingRule}
                    className="text-[11px] px-2.5 py-1 rounded-lg bg-secondary/60 hover:bg-secondary dark:hover:bg-[#202220] hover:border-foreground/20 text-muted-foreground hover:text-foreground border border-border transition-all cursor-pointer flex items-center gap-1 active:scale-95 shadow-2xs"
                  >
                    <Plus size={10} strokeWidth={1.75} />
                    <span>{preset}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Rule Input Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAddRule();
              }}
              className="flex items-center gap-2 pt-1"
            >
              <input
                type="text"
                placeholder="Write custom non-negotiable rule..."
                value={newRuleText}
                onChange={(e) => setNewRuleText(e.target.value)}
                disabled={submittingRule}
                className="flex-1 bg-background border border-border rounded-xl px-3.5 py-2 text-xs text-foreground placeholder:text-muted-foreground outline-hidden focus:border-foreground/30 transition-colors"
              />
              <button
                type="submit"
                disabled={submittingRule || !newRuleText.trim()}
                className="bg-foreground text-background px-3.5 py-2 rounded-xl text-xs font-semibold hover:bg-foreground/90 disabled:opacity-50 transition-all cursor-pointer flex items-center gap-1 shrink-0 active:scale-95 shadow-xs"
              >
                <Plus size={13} strokeWidth={1.75} />
                <span>Add Rule</span>
              </button>
            </form>

            {/* Active Rules List */}
            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">Configured Rules ({data?.userRules?.length || 0})</span>
                <span className="text-[11px] font-mono">Adherence Score: {userDisc?.fiveAreas?.find(p => p.key === "entry")?.score || 82}%</span>
              </div>

              {data?.userRules && data.userRules.length > 0 ? (
                <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                  {data.userRules.map((rule) => (
                    <div
                      key={rule.id}
                      className="p-3 rounded-xl border border-border bg-secondary/40 flex items-center justify-between gap-3 text-xs group hover:border-foreground/20 transition-all"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                        <span className="font-medium text-foreground truncate">{rule.text}</span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[10px] font-mono text-muted-foreground px-1.5 py-0.5 rounded bg-card border border-border">
                          Active
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteRule(rule.id)}
                          className="text-muted-foreground hover:text-rose-600 dark:hover:text-[#f87171] p-1 rounded transition-colors cursor-pointer"
                          title="Remove rule"
                        >
                          <Trash2 size={13} strokeWidth={1.75} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-xs text-muted-foreground border border-dashed border-border rounded-xl">
                  No custom rules set yet. Use the presets above or write your own to track adherence.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      )}
        </>
      )}
    </div>
  );
}
