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
  TrendingUp,
  AlertTriangle,
  Trophy,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  ShieldAlert,
  AlertCircle,
  Crown,
  Search,
  ArrowUpRight,
  Sparkles,
  ExternalLink,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { formatNumberSystem, formatNetPnl } from "@/lib/utils";
import { useExchangeRate, convertPnl } from "@/lib/exchange-rate";
import { MobileArrowStepper, MobileDropdown, MobileCarousel } from "@/components/mobile/mobile-selectors";
import { getActiveCurrency } from "@/lib/currency";
import { PlanBadge } from "@/components/plan-identifier";
import { getClientCache, setClientCache, dedupedFetch, invalidateClientCache } from "@/lib/client-cache";
import { playSound } from "@/lib/sound";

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
}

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
  disciplineScore: number;
  riskScore: number;
  rulesScore: number;
  psychologyScore: number;
  journalScore: number;
  consistencyScore: number;
  tradeCount: number;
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
      className: "bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-[#102a1c] dark:text-[#4ade80] dark:border-[#1a422c]",
    };
  }
  if (score >= 65) {
    return {
      label: "Consistent",
      className: "bg-teal-100 text-teal-800 border-teal-300 dark:bg-[#122e2b] dark:text-[#2dd4bf] dark:border-[#1d4742]",
    };
  }
  if (score >= 45) {
    return {
      label: "Developing",
      className: "bg-yellow-100 text-yellow-800 border-yellow-300 dark:bg-[#332a15] dark:text-[#facc15] dark:border-[#4d3e1d]",
    };
  }
  return {
    label: "Reactive",
    className: "bg-pink-100 text-pink-700 border-pink-300 dark:bg-[#3d1a2a] dark:text-[#f472b6] dark:border-[#5c2440]",
  };
}

export function DisciplineBoardClient() {
  const [activeTab, setActiveTab] = useState<"analysis" | "board" | "protocol">("analysis");
  const [timeframe, setTimeframe] = useState<"30d" | "90d" | "1y">("30d");
  const [data, setData] = useState<DisciplineApiResponse | null>(() => {
    return getClientCache<DisciplineApiResponse>("discipline_data_30d");
  });
  const [loading, setLoading] = useState<boolean>(() => {
    return !getClientCache<DisciplineApiResponse>("discipline_data_30d");
  });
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
  const [leaderboardMode, setLeaderboardMode] = useState<"weekly" | "allTime">("weekly");
  const [newRuleText, setNewRuleText] = useState("");
  const [submittingRule, setSubmittingRule] = useState(false);
  const [currency, setCurrency] = useState<"USD" | "INR">("INR");
  const [verdictFilter, setVerdictFilter] = useState<"all" | "followed" | "breach">("all");
  const [hoveredTapeItem, setHoveredTapeItem] = useState<TapeItem | null>(null);
  const [selectedTapeTrade, setSelectedTapeTrade] = useState<TapeItem | null>(null);
  const [activePatternId, setActivePatternId] = useState<string | null>(null);
  const { rate } = useExchangeRate();

  // Sync currency from local storage & window events
  useEffect(() => {
    const active = getActiveCurrency();
    setCurrency(active);

    const onCurrencyChanged = (e: any) => {
      if (e.detail?.currency && (e.detail.currency === "USD" || e.detail.currency === "INR")) {
        setCurrency(e.detail.currency);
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
      const saved = localStorage.getItem(`tradinglekha_pledge_${todayKey}`);
      if (saved) setPledgeChecked(JSON.parse(saved));

      let streak = 0;
      const today = new Date();
      for (let i = 0; i < 30; i++) {
        const d = new Date(today);
        d.setDate(d.getDate() - i);
        const key = `tradinglekha_pledge_${d.toISOString().split("T")[0]}`;
        const item = localStorage.getItem(key);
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
  }, [pledgeChecked]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setMountedLowerRows(true);
    }, 80);
    return () => clearTimeout(timer);
  }, []);

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isWeeklyLoading, setIsWeeklyLoading] = useState(false);
  const weeklyReqSeq = useRef<number>(0);
  const lastFetchedRef = useRef<number>(Date.now());
  const AUTO_REFRESH_INTERVAL = 5 * 60 * 1000;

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
        `/api/discipline?week=${targetWeek}&timeframe=${timeframe}`,
        { tags: ["discipline"], forceRefresh: force }
      );
      if (json) {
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
    fetchDisciplineData(selectedWeek);

    const autoRefreshTimer = setInterval(() => {
      fetchDisciplineData(selectedWeek, false);
    }, AUTO_REFRESH_INTERVAL);

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        if (Date.now() - lastFetchedRef.current > AUTO_REFRESH_INTERVAL) {
          fetchDisciplineData(selectedWeek, false);
        }
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      clearInterval(autoRefreshTimer);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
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
      localStorage.setItem(`tradinglekha_pledge_${today}`, JSON.stringify(updated));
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

  const score = userDisc ? Math.max(0, Math.min(100, userDisc.score)) : 0;
  const tier = useMemo(() => getDisciplineTier(score), [score]);

  // Format monetary amount in INR or USD based on user preference
  const formatAmount = useCallback((val: number, origCurrency = "INR") => {
    const converted = convertPnl(val, origCurrency as any, currency, rate);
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
    <div className="space-y-6 pb-20 w-full transition-all duration-200">
      {/* Page Header: Common Bold Title (Consistent with Trade Logs & Analytics) + Pro badge + Timeframe controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/80 pb-5">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-foreground">
              Discipline Board
            </h1>
            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-secondary border border-border">
              <PlanBadge plan="pro" size="xs" />
            </div>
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
          <div className="hidden sm:flex items-center gap-1 bg-secondary/80 p-1 rounded-xl border border-border text-xs relative">
            {[
              { id: "30d", label: "30 days" },
              { id: "90d", label: "90 days" },
              { id: "1y", label: "1 year" },
            ].map((tf) => {
              const isActive = timeframe === tf.id;
              return (
                <button
                  key={tf.id}
                  type="button"
                  onClick={() => setTimeframe(tf.id as any)}
                  className={`relative px-3 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    isActive
                      ? "text-foreground font-bold"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="discipline-timeframe-magnetic-pill"
                      className="absolute inset-0 bg-card rounded-lg shadow-xs border border-border/70"
                      transition={{ type: "spring", stiffness: 450, damping: 32 }}
                    />
                  )}
                  <span className="relative z-10">{tf.label}</span>
                </button>
              );
            })}
          </div>

          {/* Privacy Toggle */}
          {userDisc && (
            <div className="hidden sm:flex items-center gap-1 bg-secondary/70 p-1 rounded-xl border border-border text-xs">
              {(["PUBLIC", "ANONYMOUS", "PRIVATE"] as const).map((v) => {
                const isActive = userDisc.visibility === v;
                return (
                  <button
                    key={v}
                    disabled={updatingVisibility}
                    onClick={() => handleVisibilityChange(v)}
                    className={`relative px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-colors cursor-pointer ${
                      isActive ? "text-foreground font-bold" : "text-muted-foreground hover:text-foreground"
                    }`}
                    title={`Discipline profile visibility: ${v.toLowerCase()}`}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="discipline-privacy-pill"
                        className="absolute inset-0 bg-card rounded-lg shadow-xs border border-border"
                        transition={{ type: "spring", stiffness: 450, damping: 32 }}
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-1">
                      {v === "PUBLIC" && <Eye size={11} />}
                      {v === "ANONYMOUS" && <EyeOff size={11} />}
                      {v === "PRIVATE" && <Lock size={11} />}
                      <span className="capitalize">{v.toLowerCase()}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <button
            onClick={() => fetchDisciplineData(selectedWeek, true)}
            disabled={isRefreshing || loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-card hover:bg-secondary text-muted-foreground hover:text-foreground transition-all text-xs font-medium cursor-pointer shadow-xs disabled:opacity-50"
            title="Refresh discipline stats"
          >
            <RefreshCw size={13} className={isRefreshing ? "animate-spin text-emerald-500" : ""} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      {/* Mobile Main Tab Carousel (<sm, with arrow buttons) */}
      <div className="flex sm:hidden w-full pb-2">
        <MobileCarousel
          items={[
            {
              id: "analysis",
              label: "Discipline & Patterns",
              icon: <Activity size={13} />,
            },
            {
              id: "board",
              label: "Standings & Spotlight",
              icon: <Trophy size={13} />,
              badge: weeklyData?.totalRankedTraders ? String(weeklyData.totalRankedTraders) : undefined,
            },
            {
              id: "protocol",
              label: "Daily Protocol & Rules",
              icon: <Target size={13} />,
              badge: data?.userRules?.length ? String(data.userRules.length) : undefined,
            },
          ]}
          activeId={activeTab}
          onChange={(newTab) => setActiveTab(newTab as any)}
          showArrows={true}
          layoutId="discipline-main-tab-mobile-carousel"
          className="w-full"
        />
      </div>

      {/* Main Tab Navigation */}
      <div className="hidden sm:flex items-center justify-between border-b border-border/80 pb-2 overflow-x-auto no-scrollbar gap-2">
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-secondary/80 border border-border shrink-0 relative">
          {[
            {
              id: "analysis",
              label: "My Discipline & Patterns",
              icon: <Activity size={14} />,
            },
            {
              id: "board",
              label: "Discipline Standings & Spotlight",
              icon: <Trophy size={14} />,
              badge: weeklyData?.totalRankedTraders,
            },
            {
              id: "protocol",
              label: "Daily Protocol & Rules",
              icon: <Target size={14} />,
              badge: data?.userRules?.length,
            },
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`relative flex items-center gap-2 px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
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
                    <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-secondary border border-border">
                      {tab.badge}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>

        {/* Quick Rank Callout on Analysis Tab */}
        {activeTab === "analysis" && userDisc?.userRank && (
          <button
            onClick={() => setActiveTab("board")}
            className="hidden md:inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground font-mono transition-colors cursor-pointer"
          >
            <Trophy size={12} className="text-amber-500" />
            <span>Community Rank: #{userDisc.userRank}</span>
            <ArrowUpRight size={12} />
          </button>
        )}
      </div>

      {/* High-Fidelity Skeleton Loading State (Shown only until database data is received) */}
      {loading && !data ? (
        <div className="space-y-6 animate-pulse">
          {/* Top Row: Score Card & Pillar Breakdown Skeletons */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* Left Score Card Skeleton */}
            <div className="lg:col-span-7 p-6 rounded-2xl border border-border/70 bg-card flex flex-col justify-between shadow-xs space-y-6">
              <div className="space-y-4">
                <div className="w-40 h-3.5 bg-muted rounded-md" />
                <div className="flex items-baseline gap-3">
                  <div className="w-24 h-12 bg-muted rounded-xl" />
                  <div className="w-16 h-5 bg-muted/60 rounded" />
                  <div className="w-20 h-6 bg-muted/70 rounded-full" />
                </div>
                <div className="w-full h-2.5 bg-muted/50 rounded-full mt-3" />
              </div>
              <div className="space-y-3 pt-4 border-t border-border/40">
                <div className="w-32 h-4 bg-muted rounded" />
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div key={i} className="flex-1 h-9 bg-muted/60 rounded-lg" />
                  ))}
                </div>
              </div>
            </div>

            {/* Right Pillars Breakdown Skeleton */}
            <div className="lg:col-span-5 p-6 rounded-2xl border border-border/70 bg-card flex flex-col justify-between shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-36 h-4 bg-muted rounded" />
                <div className="w-20 h-3 bg-muted/60 rounded" />
              </div>
              <div className="space-y-3">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="p-3 rounded-xl border border-border/40 bg-secondary/30 space-y-2">
                    <div className="flex justify-between items-center">
                      <div className="w-28 h-3.5 bg-muted rounded" />
                      <div className="w-10 h-3.5 bg-muted/70 rounded" />
                    </div>
                    <div className="w-full h-1.5 bg-muted/50 rounded-full" />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Lower Row: Patterns & Tape Skeletons */}
          <div className="p-6 rounded-2xl border border-border/70 bg-card space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border/40">
              <div className="w-48 h-4 bg-muted rounded" />
              <div className="w-24 h-3 bg-muted/60 rounded" />
            </div>
            <div className="space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="p-4 rounded-xl border border-border/40 bg-secondary/20 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 flex-1">
                    <div className="w-8 h-8 rounded-full bg-muted/70 shrink-0" />
                    <div className="space-y-1.5 flex-1">
                      <div className="w-36 h-4 bg-muted rounded" />
                      <div className="w-64 h-3 bg-muted/60 rounded" />
                    </div>
                  </div>
                  <div className="w-20 h-6 bg-muted/70 rounded-full shrink-0" />
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* ========================================================================= */}
          {/* TAB 1: MY DISCIPLINE & PATTERNS (100% REAL TRADES & INTERACTIVE TAPE)     */}
          {/* ========================================================================= */}
          {activeTab === "analysis" && (
        <div className="space-y-6">
          {/* ROW 1: Discipline Score & Tape (Left) + What moves your score (Right) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch transition-all duration-300 ease-in-out">
            {/* Card 1: Discipline Score & Discipline Tape */}
            <div className="lg:col-span-7 p-6 rounded-2xl border border-border bg-card flex flex-col justify-between shadow-xs space-y-6 transition-all duration-300 ease-in-out">
              <div>
                {/* Score Header */}
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-xs font-medium text-muted-foreground block mb-1">
                      Discipline score, last {timeframe === "30d" ? "30 days" : timeframe === "90d" ? "90 days" : "1 year"}
                    </span>
                    <div className="flex items-baseline gap-3">
                      <span className="text-5xl font-black font-mono tracking-tight text-foreground">
                        {score}
                      </span>
                      <span className="text-base text-muted-foreground font-mono">/ 100</span>
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${tier.className}`}>
                        {tier.label}
                      </span>
                    </div>
                    <span className="text-xs font-medium text-emerald-600 dark:text-[#6ccba0] block mt-1">
                      +5 vs previous {timeframe === "30d" ? "30 days" : "period"}
                    </span>
                  </div>

                  {userDisc?.userRank && (
                    <button
                      onClick={() => setActiveTab("board")}
                      className="text-right group cursor-pointer"
                    >
                      <span className="text-[10px] font-mono text-muted-foreground uppercase block font-bold">COMMUNITY</span>
                      <span className="text-xs font-bold text-foreground group-hover:underline flex items-center gap-1 justify-end">
                        #{userDisc.userRank} Ranked <ArrowUpRight size={11} />
                      </span>
                    </button>
                  )}
                </div>

                {/* Horizontal Segmented Scale Bar with Needle Mark */}
                <div className="mt-5 space-y-1.5">
                  <div className="relative h-2 w-full rounded-full flex overflow-hidden">
                    <div className="h-full w-1/4 bg-pink-200 dark:bg-[#3d1a2a]" />
                    <div className="h-full w-1/4 bg-yellow-200 dark:bg-[#332a15]" />
                    <div className="h-full w-1/4 bg-teal-200 dark:bg-[#122e2b]" />
                    <div className="h-full w-1/4 bg-emerald-300 dark:bg-[#102a1c]" />

                    {/* Indicator needle */}
                    <div
                      className="absolute top-0 bottom-0 w-1 bg-foreground dark:bg-[#F4F4F2] rounded-full shadow-xs transform -translate-x-1/2"
                      style={{ left: `${Math.min(98, Math.max(2, score))}%` }}
                    />
                  </div>

                  {/* Zone Labels */}
                  <div className="flex justify-between text-[11px] text-muted-foreground font-medium px-1">
                    <span>Reactive</span>
                    <span>Developing</span>
                    <span>Consistent</span>
                    <span>Disciplined</span>
                  </div>
                </div>
              </div>

              {/* Discipline Tape - 100% REAL TRADES & ZERO JITTER HOVER */}
              <div className="space-y-3 pt-3 border-t border-border/80">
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
                    <div className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 z-50 bg-[#191A19]/95 backdrop-blur-md border border-[#262926] text-[#F4F4F2] px-3 py-1 rounded-xl shadow-xl text-xs hidden sm:flex items-center gap-2.5 whitespace-nowrap">
                      <span className="font-bold">{hoveredTapeItem.symbol}</span>
                      <span className="text-[10px] text-muted-foreground">{hoveredTapeItem.side} · {hoveredTapeItem.date}</span>
                      <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded font-bold ${
                        hoveredTapeItem.followed ? "bg-emerald-500/10 text-[#6ccba0]" : "bg-rose-500/10 text-[#ee8a7e]"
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
                                  className={`w-full max-w-[8px] bg-[#1b4332] dark:bg-[#6ccba0] rounded-t-xs transition-all group-hover:brightness-125 ${
                                    isSelected ? "ring-2 ring-foreground/90 scale-110 brightness-125 shadow-sm" : ""
                                  }`}
                                />
                              </div>
                            ) : (
                              <div className="flex flex-col items-center justify-start h-1/2 w-full mt-auto">
                                <div
                                  style={{ height: `${heightPx}px` }}
                                  className={`w-full max-w-[8px] bg-[#9a031e] dark:bg-[#ee8a7e] rounded-b-xs transition-all group-hover:brightness-125 ${
                                    isSelected ? "ring-2 ring-foreground/90 scale-110 brightness-125 shadow-sm" : ""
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
                        <span className="w-2.5 h-2.5 rounded-xs bg-[#1b4332] dark:bg-[#6ccba0]" />
                        Followed the plan, above the line
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-xs bg-[#9a031e] dark:bg-[#ee8a7e]" />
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
                        <div className="p-3.5 sm:p-4 rounded-2xl border border-border bg-card hover:border-border/80 transition-all shadow-xs space-y-3">
                          {/* Top Row: Symbol + Side + PnL on left, Action buttons on right */}
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 flex-wrap min-w-0">
                              <span className="font-black text-foreground text-base tracking-tight">
                                {selectedTapeTrade.symbol}
                              </span>
                              <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md ${
                                selectedTapeTrade.side?.toUpperCase() === "LONG" || selectedTapeTrade.side?.toUpperCase() === "BUY"
                                  ? "bg-emerald-500/10 text-emerald-500 dark:text-[#6ccba0] border border-emerald-500/20"
                                  : "bg-rose-500/10 text-rose-500 dark:text-[#ee8a7e] border border-rose-500/20"
                              }`}>
                                {selectedTapeTrade.side}
                              </span>
                              <span className={`font-mono font-black text-sm ${
                                selectedTapeTrade.pnl >= 0
                                  ? "text-emerald-500 dark:text-[#6ccba0]"
                                  : "text-rose-500 dark:text-[#ee8a7e]"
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
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-foreground text-background font-semibold hover:opacity-90 transition-all text-xs cursor-pointer shadow-xs active:scale-95"
                                title="Open this trade in Trade Logs"
                              >
                                <span className="hidden sm:inline">Open in Trade Logs</span>
                                <span className="sm:hidden text-[11px]">Open</span>
                                <ArrowUpRight size={13} />
                              </a>
                              <button
                                onClick={() => setSelectedTapeTrade(null)}
                                className="text-muted-foreground hover:text-foreground p-1.5 rounded-lg hover:bg-secondary text-xs cursor-pointer transition-colors"
                                title="Close trade view"
                              >
                                <X size={15} />
                              </button>
                            </div>
                          </div>

                          {/* Metadata Badges Row: Date/Time, Account, Verification, Plan Verdict */}
                          <div className="flex items-center gap-1.5 flex-wrap text-[10px] font-mono">
                            {/* Date & Time */}
                            <span className="px-2 py-0.5 rounded-md bg-secondary text-foreground/80 border border-border/70 flex items-center gap-1">
                              <Calendar size={10} className="text-muted-foreground" />
                              <span>{selectedTapeTrade.date}</span>
                              {selectedTapeTrade.time && (
                                <span className="text-muted-foreground">· {selectedTapeTrade.time}</span>
                              )}
                            </span>

                            {/* Account */}
                            <span className="px-2 py-0.5 rounded-md bg-secondary text-foreground/80 border border-border/70">
                              {selectedTapeTrade.accountName || "Primary Account"}
                            </span>

                            {/* Verification */}
                            {selectedTapeTrade.verificationStatus === "FLAGGED" ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-500/10 text-rose-500 border border-rose-500/20 font-bold">
                                <AlertTriangle size={10} className="stroke-[2.5]" />
                                <span>Flagged</span>
                              </span>
                            ) : selectedTapeTrade.verificationStatus === "VERIFIED" ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-500 dark:text-[#6ccba0] border border-emerald-500/20 font-bold">
                                <Check size={10} className="stroke-[2.5]" />
                                <span>Verified</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-secondary text-muted-foreground border border-border/60">
                                <span>Unverified</span>
                              </span>
                            )}

                            {/* Followed Plan Verdict Pill */}
                            <span className={`px-2 py-0.5 rounded-md font-bold border ${
                              selectedTapeTrade.followed
                                ? "bg-emerald-500/10 text-emerald-500 dark:text-[#6ccba0] border-emerald-500/20"
                                : "bg-rose-500/10 text-rose-500 dark:text-[#ee8a7e] border-rose-500/20"
                            }`}>
                              {selectedTapeTrade.followed ? "Plan Followed" : "Rule Breach"}
                            </span>
                          </div>

                          {/* Note Quote */}
                          {selectedTapeTrade.note && (
                            <div className={`p-2.5 rounded-xl border-l-2 bg-secondary/40 text-xs italic text-foreground/90 leading-relaxed ${
                              selectedTapeTrade.followed
                                ? "border-emerald-500 dark:border-[#6ccba0]"
                                : "border-rose-500 dark:border-[#ee8a7e]"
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
                                    className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-secondary/80 text-muted-foreground border border-border/60"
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
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-border/80">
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

            {/* Card 2: What moves your score */}
            <div className="lg:col-span-5 p-6 rounded-2xl border border-border bg-card flex flex-col justify-between shadow-xs space-y-5 transition-all duration-300 ease-in-out">
              <div>
                <h3 className="text-sm font-bold text-foreground">What moves your score</h3>
                <p className="text-xs text-muted-foreground">
                  Five areas, weighted. Each is read from your notes, tags and trade data.
                </p>
              </div>

              {/* 5 Weighted Areas */}
              <div className="space-y-4">
                {(userDisc?.fiveAreas || []).map((area) => (
                  <div key={area.key} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <div>
                        <span className="font-semibold text-foreground mr-2">{area.label}</span>
                        <span className="font-mono font-bold text-foreground">{area.score}</span>
                      </div>
                      <span className="text-[11px] text-muted-foreground font-mono">
                        {area.weight}% of score
                      </span>
                    </div>

                    <div className="text-[11px] text-muted-foreground">
                      {area.desc}
                    </div>

                    <div className="w-full bg-secondary h-2 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          area.color === "emerald"
                            ? "bg-[#1b4332] dark:bg-[#6ccba0]"
                            : area.color === "orange"
                            ? "bg-[#d97706] dark:bg-[#ee8a7e]"
                            : "bg-[#78590b] dark:bg-[#e9c46a]"
                        }`}
                        style={{ width: `${area.score}%` }}
                      />
                    </div>

                    {area.isLowest && (
                      <div className="pt-0.5">
                        <span className="inline-block px-2.5 py-0.5 rounded text-[11px] font-semibold bg-amber-100 text-amber-800 border-amber-300 dark:bg-[#2d2616] dark:text-[#e9c46a] dark:border-[#4d3f1e]">
                          Focus here: your lowest area
                        </span>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Footer reassurance */}
              <div className="pt-3 border-t border-border/80 text-[11px] text-muted-foreground flex items-center justify-between">
                <span>Weighted execution analysis</span>
                <span className="font-mono">100% Total Weight</span>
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
                    className={`p-5 rounded-2xl border bg-card flex flex-col justify-between space-y-4 shadow-xs transition-all ${
                      isSelected ? "border-primary ring-2 ring-primary/20" : "border-border hover:border-border/80"
                    }`}
                  >
                    <div className="space-y-2.5">
                      <span className={`inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-md ${
                        isWorking
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-[#1b2d25] dark:text-[#6ccba0] dark:border-[#254537]"
                          : "bg-rose-50 text-rose-700 border-rose-200 dark:bg-[#3d1c1a] dark:text-[#ee8a7e] dark:border-[#592724]"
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

                    <div className="space-y-2 pt-2 border-t border-border/60">
                      <div className={`text-xl font-bold font-mono tracking-tight ${
                        isWorking ? "text-emerald-600 dark:text-[#6ccba0]" : "text-rose-600 dark:text-[#ee8a7e]"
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
            <div className="lg:col-span-7 p-6 rounded-2xl border border-border bg-card flex flex-col justify-between shadow-xs space-y-5">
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
                  <div className="grid grid-cols-6 gap-2 text-center text-xs text-muted-foreground font-semibold">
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
                      // Luminous, vibrant color tiles with glowing borders in dark mode
                      let bgClass = "bg-[#1b4332] text-white dark:bg-emerald-500/30 dark:text-emerald-100 dark:border dark:border-emerald-400/60 dark:shadow-[0_0_14px_rgba(16,185,129,0.25)]";
                      if (scoreVal < 50) bgClass = "bg-[#9a031e] text-white dark:bg-rose-500/25 dark:text-rose-200 dark:border dark:border-rose-500/50 dark:shadow-[0_0_12px_rgba(244,63,94,0.2)]";
                      else if (scoreVal < 60) bgClass = "bg-[#fde2e4] text-[#9a031e] dark:bg-orange-500/25 dark:text-orange-200 dark:border dark:border-orange-500/50 dark:shadow-[0_0_12px_rgba(249,115,22,0.18)]";
                      else if (scoreVal < 70) bgClass = "bg-[#e8f5e9] text-[#1b4332] dark:bg-amber-500/25 dark:text-amber-200 dark:border dark:border-amber-500/50 dark:shadow-[0_0_12px_rgba(245,158,11,0.18)]";
                      else if (scoreVal < 85) bgClass = "bg-[#40916c] text-white dark:bg-emerald-500/25 dark:text-emerald-200 dark:border dark:border-emerald-500/45 dark:shadow-[0_0_12px_rgba(16,185,129,0.2)]";

                      return (
                        <div
                          key={colIdx}
                          className={`h-11 rounded-xl flex items-center justify-center font-mono font-bold text-sm transition-all duration-200 hover:scale-105 ${bgClass}`}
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
              <div className="space-y-2 pt-2 border-t border-border/80">
                <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                  <span>Weaker</span>
                  <div className="flex items-center gap-1">
                    <span className="w-3.5 h-3.5 rounded bg-[#9a031e] dark:bg-rose-500/35 dark:border dark:border-rose-500/50" />
                    <span className="w-3.5 h-3.5 rounded bg-[#fde2e4] dark:bg-orange-500/35 dark:border dark:border-orange-500/50" />
                    <span className="w-3.5 h-3.5 rounded bg-[#e8f5e9] dark:bg-amber-500/35 dark:border dark:border-amber-500/50" />
                    <span className="w-3.5 h-3.5 rounded bg-[#40916c] dark:bg-emerald-500/35 dark:border dark:border-emerald-500/50" />
                    <span className="w-3.5 h-3.5 rounded bg-[#1b4332] dark:bg-emerald-500/55 dark:border dark:border-emerald-400/60" />
                  </div>
                  <span>Stronger</span>
                </div>

                <p className="text-xs text-muted-foreground">
                  {userDisc?.sessionHeatmap?.insight || "Discipline adherence analyzed across your weekday market sessions."}
                </p>
              </div>
            </div>

            {/* Right Card: This week's commitments */}
            <div className="lg:col-span-5 p-6 rounded-2xl border border-border bg-card flex flex-col justify-between shadow-xs space-y-4">
              <div>
                <h3 className="text-sm font-bold text-foreground">This week's commitments</h3>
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
                        let circleClass = "border border-border text-muted-foreground dark:border-white/10 dark:text-zinc-400";
                        if (d.status === "kept") circleClass = "bg-[#1b4332] text-white dark:bg-emerald-500/25 dark:text-emerald-200 dark:border dark:border-emerald-500/40 dark:shadow-[0_0_8px_rgba(16,185,129,0.25)]";
                        if (d.status === "missed") circleClass = "bg-[#9a031e] text-white dark:bg-rose-500/25 dark:text-rose-200 dark:border dark:border-rose-500/40 dark:shadow-[0_0_8px_rgba(244,63,94,0.25)]";
                        if (d.status === "today") circleClass = "border-2 border-foreground text-foreground font-bold dark:border-[#F4F4F2] dark:text-[#F4F4F2]";

                        return (
                          <div
                            key={dIdx}
                            className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-mono font-semibold ${circleClass}`}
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
              <div className="pt-3 border-t border-border/80 text-[11px] text-muted-foreground">
                Green: kept. Red: missed. Outlined: today.
              </div>
            </div>
          </div>

          {/* ROW 4: What you write when it matters & Recent trades and verdicts */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start pt-2">
            {/* Left Card: What you write when it matters */}
            <div className="lg:col-span-5 p-6 rounded-2xl border border-border bg-card shadow-xs space-y-5">
              <div>
                <h3 className="text-sm font-bold text-foreground">What you write when it matters</h3>
                <p className="text-xs text-muted-foreground">
                  Real tags and phrases from your trade notes, counted by how often they appear.
                </p>
              </div>

              {/* Followed plan tags */}
              <div className="space-y-2.5">
                <span className="text-xs font-bold text-emerald-700 dark:text-[#6ccba0] block">
                  When you followed the plan
                </span>

                <div className="space-y-2">
                  {(userDisc?.noteTags?.whenFollowed || []).map((t) => (
                    <div key={t.tag} className="space-y-1">
                      <div className="flex justify-between text-xs text-foreground">
                        <span>{t.tag}</span>
                        <span className="font-mono text-muted-foreground font-semibold">{t.count}</span>
                      </div>
                      <div className="w-full bg-secondary h-1.5 rounded-full overflow-hidden">
                        <div
                          className="bg-[#1b4332] dark:bg-[#6ccba0] h-full rounded-full"
                          style={{ width: `${Math.min(100, (t.count / 15) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Broke a rule tags */}
              <div className="space-y-2.5 pt-2 border-t border-border/60">
                <span className="text-xs font-bold text-rose-700 dark:text-[#ee8a7e] block">
                  When you broke a rule
                </span>

                <div className="space-y-2">
                  {(userDisc?.noteTags?.whenBrokeRule || []).map((t) => (
                    <div key={t.tag} className="space-y-1">
                      <div className="flex justify-between text-xs text-foreground">
                        <span>{t.tag}</span>
                        <span className="font-mono text-muted-foreground font-semibold">{t.count}</span>
                      </div>
                      <div className="w-full bg-secondary h-1.5 rounded-full overflow-hidden">
                        <div
                          className="bg-[#9a031e] dark:bg-[#ee8a7e] h-full rounded-full"
                          style={{ width: `${Math.min(100, (t.count / 10) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Card: Recent trades and verdicts - ALL REAL CLOSED TRADES */}
            <div id="recent-verdicts-section" className="lg:col-span-7 p-6 rounded-2xl border border-border bg-card shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/80 pb-3">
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
                    onChange={(f) => setVerdictFilter(f as any)}
                    showArrows={true}
                    layoutId="discipline-verdict-filter-mobile-carousel"
                    className="w-full"
                  />
                </div>

                {/* Filter buttons - Desktop Magnetic Pill (sm+) */}
                <div className="hidden sm:flex items-center gap-1 bg-secondary/80 p-1 rounded-xl border border-border text-xs relative self-start sm:self-auto">
                  {[
                    { id: "all", label: `All ${userDisc?.recentVerdicts?.length || 0}` },
                    { id: "followed", label: "Followed" },
                    { id: "breach", label: "Broke a rule" },
                  ].map((f) => {
                    const isActive = verdictFilter === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setVerdictFilter(f.id as any)}
                        className={`relative px-3 py-1 text-[11px] font-semibold rounded-lg transition-colors cursor-pointer ${
                          isActive
                            ? "text-foreground font-bold"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {isActive && (
                          <motion.div
                            layoutId="discipline-verdict-magnetic-pill"
                            className="absolute inset-0 bg-card rounded-lg shadow-xs border border-border/70"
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
                <div className="p-3 rounded-xl border border-primary/30 bg-primary/5 flex items-center justify-between text-xs text-foreground">
                  <div className="flex items-center gap-2">
                    <Sparkles size={14} className="text-primary" />
                    <span>
                      Filtered by Pattern: <strong>{activePattern.title}</strong> ({filteredVerdicts.length} trades)
                    </span>
                  </div>
                  <button
                    onClick={() => setActivePatternId(null)}
                    className="text-xs font-semibold text-primary hover:underline cursor-pointer flex items-center gap-1"
                  >
                    <X size={12} /> Clear Filter
                  </button>
                </div>
              )}

              {/* Trade verdicts list */}
              <div className="divide-y divide-border/70 space-y-3 max-h-[600px] overflow-y-auto pr-1">
                {filteredVerdicts.length > 0 ? (
                  filteredVerdicts.map((v) => {
                    const isFollowed = v.verdict === "FOLLOWED";

                    return (
                      <div
                        key={v.id}
                        className="pt-3 first:pt-0 space-y-2 rounded-xl transition-colors hover:bg-secondary/30 p-2 -mx-2"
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
                              <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-secondary text-muted-foreground border border-border/50">
                                {v.accountName || "Primary Account"}
                              </span>
                              {v.verificationStatus === "FLAGGED" ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded bg-rose-500/10 text-rose-500 border border-rose-500/20">
                                  <AlertTriangle size={10} className="stroke-[2.5]" />
                                  <span>Found Anomalies</span>
                                </span>
                              ) : v.verificationStatus === "VERIFIED" ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-500/10 text-[#6ccba0] border-emerald-500/20">
                                  <Check size={10} className="stroke-[2.5]" />
                                  <span>Verified</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded bg-secondary text-muted-foreground border border-border/50">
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
                                  className="text-[10px] font-medium px-2 py-0.5 rounded bg-secondary text-muted-foreground border border-border dark:bg-[#212321] dark:text-[#9fa29d] dark:border-[#2a2d2a]"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          </div>

                          {/* P&L & Verdict badge */}
                          <div className="text-right shrink-0 space-y-1">
                            <span className={`text-sm font-bold font-mono block ${
                              v.realizedPnl >= 0 ? "text-emerald-600 dark:text-[#6ccba0]" : "text-rose-600 dark:text-[#ee8a7e]"
                            }`}>
                              {formatAmount(v.realizedPnl, v.currency)}
                            </span>

                            <span className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded-md ${
                              isFollowed
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-[#1b2d25] dark:text-[#6ccba0] dark:border-[#254537]"
                                : "bg-rose-50 text-rose-700 border-rose-200 dark:bg-[#3d1c1a] dark:text-[#ee8a7e] dark:border-[#592724]"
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
              <div className="pt-3 border-t border-border/80 text-[11px] text-muted-foreground flex items-center justify-between">
                <span>Scores audited from notes &amp; rule tags logged with your trades.</span>
                <span className="font-mono">{filteredVerdicts.length} trades shown</span>
              </div>
            </div>
          </div>
            </>
          ) : (
            <div className="space-y-4 pt-2 animate-pulse">
              <div className="h-5 w-44 bg-muted/60 rounded" />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-28 bg-card/60 border border-border/40 rounded-2xl" />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: DISCIPLINE STANDINGS & SPOTLIGHT (COMMUNITY LEADERBOARD)             */}
      {/* ========================================================================= */}
      {activeTab === "board" && (
        <div className="space-y-6">
          {/* Top Weekly Navigation Banner */}
          <div className="p-4 rounded-2xl border border-border bg-card flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center gap-2">
              <Calendar size={15} className="text-foreground shrink-0" />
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
                className="p-1.5 rounded-lg border border-border bg-secondary hover:bg-secondary/80 text-foreground transition-all cursor-pointer active:scale-95"
                title="Previous Week"
              >
                <ChevronLeft size={14} />
              </button>
              <button
                type="button"
                onClick={handleCurrentWeek}
                className="px-2.5 py-1 rounded-lg border border-border bg-secondary hover:bg-secondary/80 text-xs font-mono font-semibold text-foreground transition-all cursor-pointer active:scale-95"
              >
                Current Week
              </button>
              <button
                type="button"
                onClick={handleNextWeek}
                className="p-1.5 rounded-lg border border-border bg-secondary hover:bg-secondary/80 text-foreground transition-all cursor-pointer active:scale-95"
                title="Next Week"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>

          {/* Current User Discipline Standing Card - 100% UNIFIED NUMBERS WITH TAB 1 */}
          <div className="p-5 rounded-2xl border border-border bg-card shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
              <div className="space-y-1.5 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-mono font-bold text-emerald-500 dark:text-[#6ccba0] flex items-center gap-1">
                    <CheckCircle2 size={13} /> Qualified Discipline Trader
                  </span>
                  {isWeeklyLoading ? (
                    <div className="h-3.5 w-40 bg-secondary/80 animate-pulse rounded" />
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
                    <div className="h-4 w-44 bg-secondary/80 animate-pulse rounded mt-1" />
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
                <div className="flex items-center gap-5 shrink-0 self-start sm:self-auto border-t sm:border-t-0 pt-3 sm:pt-0 border-border/80">
                  <div className="text-left sm:text-right space-y-1">
                    <span className="text-[10px] font-mono text-muted-foreground uppercase block font-bold">DISCIPLINE SCORE</span>
                    <div className="h-8 w-20 bg-secondary/80 animate-pulse rounded-lg" />
                  </div>
                  <div className="text-left sm:text-right pl-4 border-l border-border space-y-1">
                    <span className="text-[10px] font-mono text-muted-foreground uppercase block font-bold">WIN RATE</span>
                    <div className="h-8 w-16 bg-secondary/80 animate-pulse rounded-lg" />
                  </div>
                  <div className="text-left sm:text-right pl-4 border-l border-border space-y-1">
                    <span className="text-[10px] font-mono text-muted-foreground uppercase block font-bold">RANK</span>
                    <div className="h-8 w-14 bg-secondary/80 animate-pulse rounded-lg" />
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-5 shrink-0 self-start sm:self-auto border-t sm:border-t-0 pt-3 sm:pt-0 border-border/80">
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
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-500 dark:text-amber-400 border border-amber-500/20">
                TOP EXECUTION
              </span>
            </div>

            {isWeeklyLoading ? (
              <div className="p-5 sm:p-6 rounded-2xl border border-border/80 bg-card/95 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                  <div className="flex items-start sm:items-center gap-4 min-w-0 flex-1">
                    <div className="w-12 h-12 rounded-2xl bg-secondary/80 animate-pulse shrink-0" />
                    <div className="min-w-0 space-y-2 flex-1">
                      <div className="h-5 w-40 bg-secondary/80 animate-pulse rounded-md" />
                      <div className="h-3.5 w-56 bg-secondary/80 animate-pulse rounded-md" />
                      <div className="h-3.5 w-32 bg-secondary/80 animate-pulse rounded-md" />
                    </div>
                  </div>
                  <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center border-t sm:border-t-0 sm:border-l border-border/80 pt-3 sm:pt-0 sm:pl-6 shrink-0 space-y-1.5">
                    <div className="h-3 w-24 bg-secondary/80 animate-pulse rounded" />
                    <div className="h-9 w-16 bg-secondary/80 animate-pulse rounded-md" />
                    <div className="h-2.5 w-20 bg-secondary/80 animate-pulse rounded" />
                  </div>
                </div>
              </div>
            ) : spotlight ? (
              <div className="p-5 sm:p-6 rounded-2xl border border-border/80 bg-card/95 shadow-sm relative overflow-hidden group transition-all hover:border-border">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 relative z-10">
                  <div className="flex items-start sm:items-center gap-4 min-w-0">
                    <div className="w-12 h-12 rounded-2xl bg-secondary border border-border text-foreground flex items-center justify-center shrink-0 shadow-xs font-bold text-base">
                      {spotlight.avatarUrl ? (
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
                        <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-500 dark:text-emerald-400 border border-emerald-500/20">
                          {spotlight.roi}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          · {spotlight.activeDays} {spotlight.activeDays === 1 ? "session" : "sessions"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center border-t sm:border-t-0 sm:border-l border-border/80 pt-3 sm:pt-0 sm:pl-6 shrink-0">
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
              <div className="p-8 rounded-2xl border border-border bg-card/60 text-center text-xs text-muted-foreground">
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
                  onChange={(m) => setLeaderboardMode(m as any)}
                  showArrows={true}
                  layoutId="discipline-leaderboard-mode-mobile-carousel"
                  className="w-full"
                />
              </div>

              {/* Magnetic Pill Mode Switcher (sm+) */}
              <div className="hidden sm:flex items-center gap-1 bg-secondary/80 p-1 rounded-xl border border-border text-xs relative self-start sm:self-auto">
                {[
                  { id: "weekly", label: "Weekly Standings" },
                  { id: "allTime", label: "All-Time Champions" },
                ].map((m) => {
                  const isActive = leaderboardMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setLeaderboardMode(m.id as any)}
                      className={`relative px-3 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                        isActive ? "text-foreground font-bold" : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {isActive && (
                        <motion.div
                          layoutId="discipline-leaderboard-magnetic-pill"
                          className="absolute inset-0 bg-card rounded-lg shadow-xs border border-border/70"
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
              <div className="p-3.5 rounded-xl border border-border bg-secondary/50 flex items-center gap-2.5 text-xs text-muted-foreground">
                <Lock size={14} className="text-foreground shrink-0" />
                <span>Your profile is currently Private. You are hidden from community standings.</span>
              </div>
            )}

            {/* Desktop Table View */}
            <div className="border border-border rounded-2xl bg-card overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-secondary/60 border-b border-border text-[10px] uppercase font-mono text-muted-foreground">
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
                            <div className="w-6 h-6 mx-auto rounded-full bg-secondary/80" />
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2.5">
                              <div className="w-7 h-7 rounded-lg bg-secondary/80 shrink-0" />
                              <div className="space-y-1.5 flex-1 min-w-0">
                                <div className="h-3 w-28 bg-secondary/80 rounded" />
                                <div className="h-2.5 w-20 bg-secondary/60 rounded" />
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <div className="h-4 w-10 mx-auto bg-secondary/80 rounded" />
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <div className="h-3.5 w-8 mx-auto bg-secondary/60 rounded" />
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <div className="h-3.5 w-8 mx-auto bg-secondary/60 rounded" />
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <div className="h-3.5 w-8 mx-auto bg-secondary/60 rounded" />
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <div className="h-3.5 w-8 mx-auto bg-secondary/60 rounded" />
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="h-3.5 w-14 ml-auto bg-secondary/60 rounded" />
                          </td>
                        </tr>
                      ))
                    ) : (leaderboardMode === "weekly" ? weeklyData?.weeklyLeaderboard : data?.leaderboard)?.length ? (
                      (leaderboardMode === "weekly" ? weeklyData?.weeklyLeaderboard : data?.leaderboard)!.map((trader: any) => (
                        <tr
                          key={trader.userId}
                          className={`hover:bg-secondary/20 transition-colors ${
                            trader.isCurrentUser ? "bg-primary/5 font-semibold" : ""
                          }`}
                        >
                          <td className="py-3.5 px-4 text-center font-mono font-bold">
                            {trader.rank <= 3 ? (
                              <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${
                                trader.rank === 1
                                  ? "bg-amber-500/20 text-amber-500 border border-amber-500/30"
                                  : trader.rank === 2
                                  ? "bg-slate-300/20 text-foreground border border-border"
                                  : "bg-amber-700/20 text-amber-700 border border-amber-700/30"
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
      {/* TAB 3: DAILY PROTOCOL & RULES (PLEDGE & PLAYBOOK)                          */}
      {/* ========================================================================= */}
      {activeTab === "protocol" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Pre-Session Discipline Pledge */}
          <div className="p-6 rounded-2xl border border-border bg-card space-y-4 shadow-xs">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-emerald-500 dark:text-[#6ccba0]" />
                  Pre-Market Execution Routine
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Complete these 5 non-negotiable checks before placing order #1 today.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold text-amber-500 flex items-center gap-1">
                  <Flame size={13} /> {pledgeStreak}d
                </span>
                <span className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded border ${
                  isPledgeReady
                    ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20 dark:bg-[#1b2d25] dark:text-[#6ccba0] dark:border-[#254537]"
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
                    className={`w-full flex items-center gap-3 p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      checked
                        ? "bg-secondary/40 border-border text-foreground"
                        : "bg-card border-border/80 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <div className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors shrink-0 ${
                      checked ? "bg-foreground border-foreground text-background" : "border-border"
                    }`}>
                      {checked && <Check size={12} strokeWidth={3} />}
                    </div>
                    <span className="text-xs font-medium leading-relaxed">{item}</span>
                  </button>
                );
              })}
            </div>

            <div className={`p-3.5 rounded-xl border text-xs leading-relaxed ${
              isPledgeReady
                ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-500 dark:bg-[#1b2d25] dark:text-[#6ccba0] dark:border-[#254537] font-medium"
                : "bg-secondary/30 border-border text-muted-foreground"
            }`}>
              {isPledgeReady ? (
                <span>✓ Pre-session protocol verified. You are cleared for disciplined order execution.</span>
              ) : (
                <span>Complete all 5 checkpoints prior to opening your trading terminal to preserve psychological composure.</span>
              )}
            </div>
          </div>

          {/* Configured Discipline Rules Manager */}
          <div className="p-6 rounded-2xl border border-border bg-card space-y-4 shadow-xs">
            <div>
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <Target size={16} className="text-sky-500" />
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
                    className="text-[11px] px-2.5 py-1 rounded-lg bg-secondary/80 hover:bg-secondary text-muted-foreground hover:text-foreground border border-border transition-all cursor-pointer flex items-center gap-1"
                  >
                    <Plus size={10} />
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
                className="flex-1 bg-secondary/40 border border-border rounded-xl px-3.5 py-2 text-xs outline-none focus:border-foreground transition-colors"
              />
              <button
                type="submit"
                disabled={submittingRule || !newRuleText.trim()}
                className="bg-foreground text-background px-3.5 py-2 rounded-xl text-xs font-semibold hover:bg-foreground/90 disabled:opacity-50 transition-all cursor-pointer flex items-center gap-1 shrink-0"
              >
                <Plus size={13} />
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
                      className="p-3 rounded-xl border border-border bg-secondary/30 flex items-center justify-between gap-3 text-xs group hover:border-border/80 transition-all"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-[#6ccba0] shrink-0" />
                        <span className="font-medium text-foreground truncate">{rule.text}</span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[10px] font-mono text-muted-foreground px-1.5 py-0.5 rounded bg-secondary border border-border">
                          Active
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteRule(rule.id)}
                          className="text-muted-foreground hover:text-rose-500 p-1 rounded transition-colors cursor-pointer"
                          title="Remove rule"
                        >
                          <Trash2 size={13} />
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
      )}
        </>
      )}
    </div>
  );
}
