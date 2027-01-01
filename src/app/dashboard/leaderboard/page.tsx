"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  Trophy,
  Crown,
  Medal,
  ShieldCheck,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Lock,
  X,
  Shield,
  ArrowRight,
  Star,
  Users,
  Calendar,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { PlanBadge, PlanAvatarRing } from "@/components/plan-identifier";
import { CountryFlag } from "@/components/country-flag";
import { useDashboardUser } from "@/components/dashboard-user-context";
import { dedupedFetch, invalidateClientCache } from "@/lib/client-cache";

export interface DisciplineBreakdownPillar {
  key: string;
  label: string;
  weight: number;
  earned: number;
  score: number;
  desc: string;
  color: string;
  hasData?: boolean;
}

export interface LeaderboardItem {
  id: string;
  rank: number | string;
  userId: string;
  username?: string | null;
  name: string;
  countryCode?: string | null;
  countryName?: string | null;
  avatarUrl?: string | null;
  tier: string;
  disciplineScore: number;
  rankingScore?: number | null;
  hScore?: number;
  kWeight?: number;
  evidenceCoverage?: number;
  confidenceLabel?: "Limited" | "Moderate" | "Established";
  dataConfidence?: "established" | "provisional";
  daysSinceLastTrade?: number;
  consistencyScore?: number;
  activeDays?: number;
  assessableDays?: number;
  lifetimeActiveDays?: number;
  lifetimeClosedTrades?: number;
  requiredDays?: number;
  requiredTrades?: number;
  isUnlocked?: boolean;
  hasMissingReview?: boolean;
  standingState?: "PRIVATE" | "LOCKED" | "UNLOCKED_INACTIVE" | "MISSING_REVIEW" | "HOLD" | "RANKED";
  returnPercent?: number;
  totalTrades: number;
  winningTrades?: number;
  winRate?: number;
  profitFactor?: number | null;
  isVerified?: boolean;
  verificationBadge?: "VERIFIED" | "UNVERIFIED" | "FLAGGED";
  bio?: string;
  leaderboardPrivacy?: string;
  isEligible?: boolean;
  tradesNeeded?: number;
  daysNeeded?: number;
  eligibilityTrades?: number;
  eligibilityDays?: number;
  breakdown?: DisciplineBreakdownPillar[];
  isCurrentUser?: boolean;
}

function formatScore(val?: number | null): string {
  const n = Number(val ?? 0);
  if (isNaN(n)) return "0.00";
  return n.toFixed(2);
}

function formatDisciplinePct(val?: number | null): string {
  const n = Number(val ?? 0);
  if (isNaN(n)) return "0%";
  return `${Math.round(n)}%`;
}

function getScoreColorClass(val?: number | null): string {
  const n = Number(val ?? 0);
  if (n >= 90) return "text-emerald-600 dark:text-emerald-400"; // 90-100: Excellent
  if (n >= 75) return "text-lime-600 dark:text-lime-400"; // 75-89: Good
  if (n >= 50) return "text-amber-600 dark:text-amber-400"; // 50-74: Needs Improvement
  return "text-red-600 dark:text-red-400"; // 0-49: Poor
}

function getTierLabel(tier?: string | null): string {
  const t = String(tier || "basic").toLowerCase();
  if (t === "premium") return "Premium";
  if (t === "pro") return "Pro";
  return "Essential";
}

function getAvatarBg(url?: string | null): string {
  if (!url) return "#e2e8f0";
  const match = url.match(/backgroundColor=([a-fA-F0-9]{6})/);
  return match ? `#${match[1]}` : "transparent";
}

function getFallbackAvatarUrl(item: LeaderboardItem, fallback: string): string {
  return `https://api.dicebear.com/7.x/notionists/svg?seed=${encodeURIComponent(item.name || fallback)}&backgroundColor=e2e8f0`;
}

function getAvatarUrl(item: LeaderboardItem, fallback: string): string {
  return item.avatarUrl?.trim() || getFallbackAvatarUrl(item, fallback);
}

function getMondayISO(date: Date): string {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = d.getUTCDay();
  const diff = (day === 0 ? -6 : 1) - day;
  d.setUTCDate(d.getUTCDate() + diff);
  return d.toISOString().split("T")[0];
}

function formatWeekLabel(weekISO: string): string {
  const start = new Date(`${weekISO}T00:00:00`);
  if (isNaN(start.getTime())) return "This week";
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  const sMon = start.toLocaleDateString("en-US", { month: "short" });
  const eMon = end.toLocaleDateString("en-US", { month: "short" });
  if (sMon === eMon) return `${sMon} ${start.getDate()}–${end.getDate()}`;
  return `${sMon} ${start.getDate()}–${eMon} ${end.getDate()}`;
}

function getPeriodPhrase(period: "weekly" | "monthly" | "allTime"): string {
  if (period === "weekly") return "this week";
  if (period === "allTime") return "all time";
  return "this month";
}

export default function LeaderboardPage() {
  const { user: contextUser } = useDashboardUser();
  const viewerTier = String(
    contextUser?.tier ||
      (contextUser?.isPremium ? "premium" : contextUser?.isPro ? "pro" : "") ||
      (typeof window !== "undefined" ? localStorage.getItem("tradinglekha_tier") : "") ||
      "basic"
  ).toLowerCase();
  const isViewerEssential = viewerTier === "basic";

  const [rankingMode] = useState<"community" | "verified">("community");
  const [period, setPeriod] = useState<"lastWeek" | "weekly" | "monthly" | "yearly">("weekly");
  const currentYear = Math.max(2026, new Date().getFullYear());
  const availableYears = Array.from(
    { length: currentYear - 2026 + 1 },
    (_, i) => currentYear - i
  );
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [isYearMenuOpen, setIsYearMenuOpen] = useState(false);
  const currentWeekKey = getMondayISO(new Date());
  const prevWeekKey = (() => {
    const d = new Date(`${currentWeekKey}T00:00:00.000Z`);
    d.setUTCDate(d.getUTCDate() - 7);
    return d.toISOString().split("T")[0];
  })();

  const periodRangeLabel = useMemo(() => {
    const fmt = (d: Date) =>
      d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
      });
    if (period === "weekly" || period === "lastWeek") {
      const mondayIso = period === "lastWeek" ? prevWeekKey : currentWeekKey;
      const start = new Date(`${mondayIso}T00:00:00.000Z`);
      const end = new Date(start);
      end.setUTCDate(start.getUTCDate() + 6);
      return `Mon ${fmt(start)} – Sun ${fmt(end)} (UTC)`;
    }
    if (period === "monthly") {
      const now = new Date();
      const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
      const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0));
      return `${fmt(start)} – ${fmt(end)} (UTC)`;
    }
    return `Jan 1, ${selectedYear} – Dec 31, ${selectedYear} (UTC)`;
  }, [period, currentWeekKey, prevWeekKey, selectedYear]);

  const [entries, setEntries] = useState<LeaderboardItem[]>([]);
  const [currentUserEntry, setCurrentUserEntry] = useState<LeaderboardItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const lastFetchedAtRef = useRef<number>(Date.now());

  const [selectedTrader, setSelectedTrader] = useState<LeaderboardItem | null>(null);
  const [showRankBreakdown, setShowRankBreakdown] = useState(false);
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [showScoringInfo, setShowScoringInfo] = useState(false);
  const [isPeriodMenuOpen, setIsPeriodMenuOpen] = useState(false);
  const [dockBounds, setDockBounds] = useState<{ left: number; width: number } | null>(null);

  useEffect(() => {
    const updateBounds = () => {
      const main = document.querySelector("main");
      if (!main) {
        setDockBounds(null);
        return;
      }
      const rect = main.getBoundingClientRect();
      setDockBounds({ left: rect.left, width: rect.width });
    };
    updateBounds();
    const main = document.querySelector("main");
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(updateBounds) : null;
    if (main && ro) ro.observe(main);
    window.addEventListener("resize", updateBounds);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", updateBounds);
    };
  }, []);

  const fetchLeaderboard = useCallback(
    async (force = false) => {
      if (rankingMode === "verified") {
        setLoading(false);
        return;
      }
      if (force) setIsRefreshing(true);
      else setLoading(true);
      try {
        const apiPeriod = period === "lastWeek" ? "weekly" : period;
        const targetWeekKey = period === "lastWeek" ? prevWeekKey : currentWeekKey;
        const params = new URLSearchParams({
          mode: "community",
          period: apiPeriod,
          ...(apiPeriod === "weekly" ? { week: targetWeekKey } : {}),
          ...(apiPeriod === "yearly" ? { year: String(selectedYear) } : {}),
          ...(force ? { refresh: "true" } : {}),
        });
        const json = await dedupedFetch<any>(`/api/leaderboard?${params.toString()}`, {
          tags: ["leaderboard"],
          forceRefresh: force,
          cacheTtlMs: 10_000,
        });
        setEntries(Array.isArray(json?.entries) ? json.entries : []);
        setCurrentUserEntry(json?.currentUser || null);
        lastFetchedAtRef.current = Date.now();
      } catch (err) {
        console.error("Failed to fetch community leaderboard:", err);
      } finally {
        setLoading(false);
        setIsRefreshing(false);
      }
    },
    [rankingMode, period, currentWeekKey, prevWeekKey, selectedYear]
  );

  useEffect(() => {
    let cancelled = false;
    fetchLeaderboard(false).then(() => {
      if (cancelled) return;
      // Warm the remaining periods quietly after primary load completes
      const activeApiPeriod = period === "lastWeek" ? "weekly" : period;
      const activeWeek = period === "lastWeek" ? prevWeekKey : period === "weekly" ? currentWeekKey : undefined;
      const allCandidates: Array<{ p: "weekly" | "monthly" | "yearly"; w?: string; y?: number }> = [
        { p: "weekly", w: prevWeekKey },
        { p: "weekly", w: currentWeekKey },
        { p: "monthly" },
        { p: "yearly", y: selectedYear },
      ];
      const candidates = allCandidates.filter(
        (c) => !(c.p === activeApiPeriod && (c.w ?? undefined) === activeWeek)
      );

      candidates.forEach((c) => {
        const params = new URLSearchParams({
          mode: "community",
          period: c.p,
          ...(c.w ? { week: c.w } : {}),
          ...(c.y ? { year: String(c.y) } : {}),
        });
        dedupedFetch(`/api/leaderboard?${params.toString()}`, {
          tags: ["leaderboard"],
          forceRefresh: false,
          cacheTtlMs: 10_000,
        }).catch(() => {});
      });
    });
    return () => {
      cancelled = true;
    };
  }, [fetchLeaderboard, period, prevWeekKey, currentWeekKey, selectedYear]);

  // Real-time refresh when trades, rules, or profile/leaderboard privacy change
  useEffect(() => {
    const handleLiveMutation = () => {
      invalidateClientCache(["leaderboard"]);
      fetchLeaderboard(true);
    };
    const events = [
      "userProfileUpdated",
      "tradeSaved",
      "tradeUpdated",
      "tradeDeleted",
      "tradesBatchLogged",
      "tradesBatchDeleted",
      "tradesBatchMoved",
      "tradesBatchConfirmed",
      "remoteTradesChanged",
    ];
    events.forEach((ev) => window.addEventListener(ev, handleLiveMutation));
    return () => {
      events.forEach((ev) => window.removeEventListener(ev, handleLiveMutation));
    };
  }, [fetchLeaderboard]);

  // Auto-refresh leaderboard calculations every 5 minutes so newly qualified or updated traders appear
  useEffect(() => {
    const AUTO_REFRESH_MS = 5 * 60 * 1000;
    const triggerAutoRefresh = () => {
      if (document.hidden) return;
      invalidateClientCache(["leaderboard"]);
      fetchLeaderboard(true);
    };
    const interval = setInterval(triggerAutoRefresh, AUTO_REFRESH_MS);
    const handleVisibilityChange = () => {
      if (!document.hidden && Date.now() - lastFetchedAtRef.current >= AUTO_REFRESH_MS) {
        triggerAutoRefresh();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [fetchLeaderboard]);

  const top3 = entries.slice(0, 3);
  const restEntries = entries.slice(3);

  const isWeeklyPeriod = period === "weekly" || period === "lastWeek";
  const minTradesReq = isWeeklyPeriod ? 3 : period === "yearly" ? 15 : 7;
  const minDaysReq = isWeeklyPeriod ? 3 : period === "yearly" ? 15 : 5;
  const periodPhrase =
    period === "lastWeek"
      ? "last week"
      : period === "weekly"
      ? "this week"
      : period === "yearly"
      ? `in ${selectedYear}`
      : "this month";

  const openTraderCard = (trader: LeaderboardItem) => {
    setShowRankBreakdown(false);
    setShowBreakdown(false);
    setSelectedTrader(trader);
  };

  const selfTradesDone = currentUserEntry?.lifetimeClosedTrades ?? currentUserEntry?.totalTrades ?? 0;
  const selfDaysDone = currentUserEntry?.lifetimeActiveDays ?? currentUserEntry?.activeDays ?? 0;
  const daysNeeded = Math.max(0, minDaysReq - selfDaysDone);
  const tradesNeeded = Math.max(0, minTradesReq - selfTradesDone);
  const totalSegments = minDaysReq;
  const filledSegments = Math.min(totalSegments, selfDaysDone);

  const unrankedPrompt = (() => {
    if (!currentUserEntry || currentUserEntry.isEligible) return "";
    if (currentUserEntry.standingState === "PRIVATE" || currentUserEntry.leaderboardPrivacy === "PRIVATE") {
      return "Private: Join leaderboard (opt-in) in Settings";
    }
    if (currentUserEntry.standingState === "HOLD") {
      return "Rank on hold for administrative review";
    }
    if (currentUserEntry.standingState === "MISSING_REVIEW") {
      return "Missing review: Complete your review to get ranked";
    }
    if (currentUserEntry.standingState === "UNLOCKED_INACTIVE") {
      return "Unlocked · No trades this period";
    }
    return `Locked: ${selfDaysDone}/${minDaysReq} active days • ${selfTradesDone}/${minTradesReq} trades`;
  })();

  const selfRankNum =
    typeof currentUserEntry?.rank === "number" ? currentUserEntry.rank : null;

  return (
    <div className="max-w-[960px] mx-auto space-y-6 animate-in fade-in duration-300 pb-24 md:pb-8 font-sans">
      {/* Centered Header — comparable size to other pages, no subtitle */}
      <header className="text-center space-y-3">
        <div className="inline-flex items-center justify-center gap-2.5">
          <Trophy className="w-6 h-6 text-amber-500 stroke-[2.2]" />
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Leaderboard
          </h1>
          <Star className="w-4 h-4 text-violet-600 dark:text-violet-400 fill-violet-600 dark:fill-violet-400 shrink-0" />
          <button
            type="button"
            onClick={() => fetchLeaderboard(true)}
            disabled={isRefreshing || loading}
            className="w-8 h-8 rounded-full bg-card border border-border/80 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-colors shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            title="Refresh leaderboard"
            aria-label="Refresh leaderboard"
          >
            <RefreshCw size={13} className={isRefreshing ? "animate-spin text-emerald-500" : ""} />
          </button>
        </div>

        {/* Centered Controls: Period Dropdown + Community Ranking Pill + How Ranking Works (wraps cleanly on mobile) */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {/* Period Dropdown */}
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setIsPeriodMenuOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-xl bg-card border border-border/80 hover:border-foreground/25 text-[11px] sm:text-xs font-semibold text-foreground shadow-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <Calendar size={12} className="text-muted-foreground shrink-0" />
              <span>
                {period === "lastWeek"
                  ? "Previous week"
                  : period === "weekly"
                  ? "This week"
                  : period === "yearly"
                  ? `Yearly (${selectedYear})`
                  : "This month"}
              </span>
              <ChevronDown
                size={12}
                className={`text-muted-foreground transition-transform shrink-0 ${isPeriodMenuOpen ? "rotate-180" : ""}`}
              />
            </button>

            <AnimatePresence>
              {isPeriodMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setIsPeriodMenuOpen(false)}
                  />
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.97 }}
                    transition={{ duration: 0.14 }}
                    className="absolute left-0 mt-1.5 w-44 rounded-xl border border-border bg-card shadow-xl p-1 z-50"
                  >
                    {(
                      [
                        { id: "lastWeek", label: "Previous week" },
                        { id: "weekly", label: "This week" },
                        { id: "monthly", label: "This month" },
                        { id: "yearly", label: "Yearly" },
                      ] as const
                    ).map((opt) => {
                      const active = period === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setPeriod(opt.id);
                            setIsPeriodMenuOpen(false);
                          }}
                          className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer flex items-center justify-between ${
                            active
                              ? "bg-secondary text-foreground font-bold"
                              : "text-muted-foreground hover:text-foreground hover:bg-secondary/60"
                          }`}
                        >
                          <span>{opt.label}</span>
                          {active && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />}
                        </button>
                      );
                    })}
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>

          {/* Year Selector (shown when Yearly is selected; starts from 2026) */}
          {period === "yearly" && (
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => setIsYearMenuOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-xl bg-card border border-border/80 hover:border-foreground/25 text-[11px] sm:text-xs font-semibold text-foreground shadow-xs transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>{selectedYear}</span>
                <ChevronDown
                  size={12}
                  className={`text-muted-foreground transition-transform shrink-0 ${isYearMenuOpen ? "rotate-180" : ""}`}
                />
              </button>

              <AnimatePresence>
                {isYearMenuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setIsYearMenuOpen(false)}
                    />
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.97 }}
                      transition={{ duration: 0.14 }}
                      className="absolute left-1/2 -translate-x-1/2 sm:left-0 sm:translate-x-0 mt-1.5 w-32 rounded-xl border border-border bg-card shadow-xl p-1 z-50"
                    >
                      {availableYears.map((yr) => {
                        const active = selectedYear === yr;
                        return (
                          <button
                            key={yr}
                            type="button"
                            onClick={() => {
                              setSelectedYear(yr);
                              setIsYearMenuOpen(false);
                            }}
                            className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer flex items-center justify-between ${
                              active
                                ? "bg-secondary text-foreground font-bold"
                                : "text-muted-foreground hover:text-foreground hover:bg-secondary/60"
                            }`}
                          >
                            <span>{yr}</span>
                            {active && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />}
                          </button>
                        );
                      })}
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* Community Ranking Pill */}
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400 text-[11px] sm:text-xs font-semibold whitespace-nowrap shrink-0">
            <Users size={12} className="shrink-0" />
            <span>Community Ranking</span>
          </span>

          {/* How Ranking Works toggle */}
          <button
            type="button"
            onClick={() => setShowScoringInfo((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-xl bg-card border border-border/80 hover:border-foreground/25 text-[11px] sm:text-xs font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>How ranking works</span>
            <ChevronDown
              size={12}
              className={`transition-transform shrink-0 ${showScoringInfo ? "rotate-180" : ""}`}
            />
          </button>
        </div>

        {/* Period Date Window Note (e.g. Mon Dec 21 – Sun Dec 27, 2026 UTC) */}
        <p className="text-[11px] font-mono text-muted-foreground">
          Counting window: <span className="text-foreground/85 font-semibold">{periodRangeLabel}</span>
        </p>

        {/* Collapsible Ranking & Data Confidence Guide */}
        <AnimatePresence>
          {showScoringInfo && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden text-left"
            >
              <div className="mt-2 rounded-2xl border border-border/80 bg-card/80 p-4 text-xs space-y-2.5 shadow-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <p className="font-bold text-foreground">One-Time Eligibility Unlock</p>
                    <p className="text-muted-foreground leading-relaxed">
                      <strong>Weekly:</strong> 3 active days &amp; 3 closed trades.{" "}
                      <strong>Monthly:</strong> 5 active days &amp; 7 closed trades.{" "}
                      <strong>Yearly (2026+):</strong> 15 active days &amp; 15 closed trades.{" "}
                      Unlocked once from lifetime history; 1 assessable trade ranks you each period.
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="font-bold text-foreground">Rank Score Formula (R)</p>
                    <p className="text-muted-foreground leading-relaxed">
                      <code>R = (D &times; n + H &times; k) / (n + k)</code> where <code>D</code> is equal-weight daily discipline, <code>n</code> is assessable days, <code>H</code> is prior history (90d/365d, 75 neutral prior), and <code>k</code> is 3/5/15. Confidence labels (Limited/Moderate/Established) explain evidence without any score penalty.
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="font-bold text-foreground">Fairness &amp; UTC Boundaries</p>
                    <p className="text-muted-foreground leading-relaxed">
                      Rewards discipline—never profit, win rate, or trade volume. Equal Rank scores share the same rank (1, 1, 3). Periods use UTC boundaries (Mon–Sun, calendar month/year) based on actual close dates. Free for all plans.
                    </p>
                  </div>
                </div>
                <div className="pt-2.5 border-t border-border/60 space-y-2">
                  <p className="font-bold text-foreground">6 Scoring Pillars (100 Points Total)</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {[
                      { label: "Daily Checklist", weight: "20%", color: "#10b981", desc: "Market analysis, entry conditions, risk calculated, stop loss planned & trading plan ready." },
                      { label: "Risk Management", weight: "25%", color: "#06b6d4", desc: "Per-trade risk limit, daily loss limit, planned stop loss & position sizing." },
                      { label: "Trading Rules", weight: "20%", color: "#8b5cf6", desc: "Max trade limit followed, valid playbook setups & unplanned trades avoided." },
                      { label: "Journaling Consistency", weight: "15%", color: "#84cc16", desc: "Journal maintained on trading days with complete required trade details." },
                      { label: "Trade Review", weight: "10%", color: "#f59e0b", desc: "Entry & exit reasons reviewed with mistakes or lessons identified." },
                      { label: "Commitment Tracking", weight: "10%", color: "#f43f5e", desc: "Predefined commitments, daily habits & weekly goals followed." },
                    ].map((p) => (
                      <div
                        key={p.label}
                        className="p-2.5 rounded-xl border border-border/60 bg-secondary/25 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-foreground flex items-center gap-1.5">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: p.color }}
                            />
                            <span>{p.label}</span>
                          </span>
                          <span className="font-mono font-bold text-[10px] px-1.5 py-0.5 rounded bg-card border border-border text-foreground shrink-0">
                            {p.weight}
                          </span>
                        </div>
                        <p className="text-[11px] text-muted-foreground leading-snug">{p.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="pt-2 border-t border-border/60 flex items-center justify-between">
                  <span className="text-[11px] text-muted-foreground">
                    Want the full formulas &amp; criteria?
                  </span>
                  <Link
                    href="/dashboard/support?section=leaderboard"
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline"
                  >
                    <span>Know more</span>
                    <ArrowRight size={11} />
                  </Link>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Community Leaderboard */}
      <>
          {/* Responsive Top-3 Podium (Equal-width stepped 3-col on Mobile & Desktop: #2 | #1 tallest | #3 shortest) */}
          {loading ? (
            <div className="grid grid-cols-3 gap-2 sm:gap-5 items-end pt-4 animate-pulse">
              {/* Rank #2 Skeleton */}
              <div className="order-1 rounded-2xl border border-slate-400/25 bg-card px-2 pt-4 pb-3 sm:px-4 sm:pt-7 sm:pb-5 flex flex-col items-center gap-1.5 sm:gap-2">
                <div className="h-3.5 w-6 rounded bg-secondary/60" />
                <div className="w-9 h-9 sm:w-13 sm:h-13 rounded-full bg-secondary/75" />
                <div className="h-3 w-14 sm:w-20 rounded bg-secondary/75" />
                <div className="h-2.5 w-10 sm:w-14 rounded bg-secondary/45" />
                <div className="h-5 sm:h-8 w-10 sm:w-16 rounded-lg bg-slate-400/20" />
                <div className="h-2 w-10 sm:w-14 rounded bg-secondary/40" />
              </div>
              {/* Rank #1 Skeleton */}
              <div className="order-2 rounded-2xl border border-amber-500/30 bg-card px-2 pt-5 pb-4 sm:px-5 sm:pt-8 sm:pb-6 flex flex-col items-center gap-1.5 sm:gap-2.5">
                <div className="h-3.5 w-8 rounded bg-amber-500/20" />
                <div className="w-11 h-11 sm:w-16 sm:h-16 rounded-full bg-secondary/80 shrink-0" />
                <div className="h-3.5 w-16 sm:w-24 rounded bg-secondary/80" />
                <div className="h-2.5 w-12 sm:w-16 rounded bg-secondary/50" />
                <div className="h-6 sm:h-10 w-12 sm:w-20 rounded-lg bg-amber-500/20" />
                <div className="h-2 w-12 sm:w-16 rounded bg-secondary/45" />
              </div>
              {/* Rank #3 Skeleton */}
              <div className="order-3 rounded-2xl border border-orange-500/25 bg-card px-2 pt-3.5 pb-2 sm:px-4 sm:pt-6 sm:pb-3.5 flex flex-col items-center gap-1 sm:gap-1.5">
                <div className="h-3 w-6 rounded bg-secondary/60" />
                <div className="w-8 h-8 sm:w-12 sm:h-12 rounded-full bg-secondary/75" />
                <div className="h-3 w-14 sm:w-20 rounded bg-secondary/75" />
                <div className="h-2 w-10 sm:w-14 rounded bg-secondary/45" />
                <div className="h-5 sm:h-8 w-10 sm:w-14 rounded-lg bg-orange-500/20" />
                <div className="h-2 w-10 sm:w-14 rounded bg-secondary/40" />
              </div>
            </div>
          ) : top3.length > 0 ? (
            <div className="grid grid-cols-3 gap-2 sm:gap-5 items-end pt-5">
              {/* Rank #1 — Center Tallest Gold Crown Card */}
              {top3[0] && (
                <button
                  type="button"
                  onClick={() => openTraderCard(top3[0])}
                  className="relative order-2 w-full rounded-2xl border border-amber-400/60 dark:border-amber-400/50 bg-gradient-to-b from-amber-500/20 via-amber-500/[0.06] to-card px-2 pt-5 pb-4 sm:px-5 sm:pt-8 sm:pb-6 flex flex-col items-center text-center shadow-[0_6px_24px_-8px_rgba(245,158,11,0.38)] transition-all hover:border-amber-400/90 hover:shadow-[0_10px_30px_-8px_rgba(245,158,11,0.5)] cursor-pointer"
                >
                  {/* Floating Gold Crown */}
                  <div className="absolute -top-3.5 sm:-top-4 left-1/2 -translate-x-1/2 w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-card border border-amber-400/70 dark:border-amber-400/60 flex items-center justify-center shadow-xs">
                    <Crown size={14} className="sm:w-[18px] sm:h-[18px] text-amber-500 dark:text-amber-400 stroke-[2.2]" />
                  </div>

                  {/* Gold Rank Pill */}
                  <span className="text-xs sm:text-sm font-mono font-black tracking-[0.12em] text-amber-800 dark:text-amber-200 bg-amber-500/25 border border-amber-400/60 px-2.5 sm:px-3 py-0.5 rounded-full mb-1.5 sm:mb-2.5 shadow-xs">
                    #1
                  </span>

                  {/* Avatar with Gold Halo */}
                  <div className="p-[2px] sm:p-[2.5px] rounded-full bg-gradient-to-br from-amber-200 via-amber-400 to-amber-600 shadow-[0_0_16px_rgba(245,158,11,0.32)]">
                    <div
                      className="w-11 h-11 sm:w-16 sm:h-16 rounded-full overflow-hidden flex items-center justify-center bg-secondary ring-2 ring-card"
                      style={{ backgroundColor: getAvatarBg(top3[0].avatarUrl) }}
                    >
                      <img
                        src={getAvatarUrl(top3[0], "Trader1")}
                        alt={top3[0].name}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          const fb = getFallbackAvatarUrl(top3[0], "Trader1");
                          if (e.currentTarget.src !== fb) e.currentTarget.src = fb;
                        }}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>

                  <span className="mt-1.5 sm:mt-2.5 text-[11px] sm:text-[15px] font-bold text-foreground truncate max-w-full px-0.5">
                    {top3[0].name}
                  </span>

                  <div className="flex items-center justify-center gap-1 mt-0.5 max-w-full">
                    <span className="hidden sm:inline-flex">
                      <PlanBadge plan={top3[0].tier} size="xs" />
                    </span>
                    <span className="sm:hidden text-[9px] text-amber-700/80 dark:text-amber-300/80 font-medium truncate">
                      {getTierLabel(top3[0].tier)}
                    </span>
                    <span className="text-[9px] sm:text-[11px] text-muted-foreground whitespace-nowrap">
                      · {top3[0].activeDays ?? 0}d
                    </span>
                  </div>

                  <span className="mt-2 sm:mt-3.5 text-xl sm:text-4xl font-extrabold font-mono leading-none text-amber-600 dark:text-amber-400 tabular-nums">
                    {formatScore(top3[0].rankingScore ?? top3[0].disciplineScore)}
                  </span>
                  <span className="mt-0.5 sm:mt-1 text-[8.5px] sm:text-[10.5px] text-muted-foreground font-medium">
                    <span className="sm:hidden">Rank score</span>
                    <span className="hidden sm:inline">Rank score · {formatDisciplinePct(top3[0].disciplineScore)}</span>
                  </span>
                </button>
              )}

              {/* Rank #2 — Left Medium Silver Medal Card */}
              {top3[1] ? (
                <button
                  type="button"
                  onClick={() => openTraderCard(top3[1])}
                  className="relative order-1 w-full rounded-2xl border border-slate-400/50 dark:border-slate-300/35 bg-gradient-to-b from-slate-300/25 via-slate-400/[0.06] to-card px-2 pt-4 pb-3 sm:px-4 sm:pt-7 sm:pb-4.5 flex flex-col items-center text-center shadow-[0_4px_18px_-8px_rgba(148,163,184,0.4)] transition-all hover:border-slate-400/80 dark:hover:border-slate-300/60 cursor-pointer"
                >
                  {/* Floating Silver Medal */}
                  <div className="absolute -top-3 sm:-top-3.5 left-1/2 -translate-x-1/2 w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-card border border-slate-400/70 dark:border-slate-300/60 flex items-center justify-center shadow-xs">
                    <Medal size={13} className="sm:w-[16px] sm:h-[16px] text-slate-500 dark:text-slate-300 stroke-[2.2]" />
                  </div>

                  {/* Silver Rank Pill */}
                  <span className="text-xs sm:text-sm font-mono font-black tracking-[0.12em] text-slate-800 dark:text-slate-100 bg-slate-400/25 border border-slate-400/60 px-2.5 sm:px-3 py-0.5 rounded-full mb-1.5 sm:mb-2 shadow-xs">
                    #2
                  </span>

                  {/* Avatar with Silver Halo */}
                  <div className="p-[2px] rounded-full bg-gradient-to-br from-white via-slate-300 to-slate-500 shadow-[0_0_12px_rgba(148,163,184,0.28)]">
                    <div
                      className="w-9 h-9 sm:w-13 sm:h-13 rounded-full overflow-hidden flex items-center justify-center bg-secondary ring-2 ring-card"
                      style={{ backgroundColor: getAvatarBg(top3[1].avatarUrl) }}
                    >
                      <img
                        src={getAvatarUrl(top3[1], "Trader2")}
                        alt={top3[1].name}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          const fb = getFallbackAvatarUrl(top3[1], "Trader2");
                          if (e.currentTarget.src !== fb) e.currentTarget.src = fb;
                        }}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>

                  <span className="mt-1.5 sm:mt-2 text-[10.5px] sm:text-sm font-bold text-foreground truncate max-w-full px-0.5">
                    {top3[1].name}
                  </span>
                  <div className="flex items-center justify-center gap-1 mt-0.5 text-[8.5px] sm:text-[10px] text-muted-foreground max-w-full">
                    <span className="truncate">{getTierLabel(top3[1].tier)}</span>
                    <span>·</span>
                    <span className="whitespace-nowrap">{top3[1].activeDays ?? 0}d</span>
                  </div>
                  <span className="mt-1.5 sm:mt-2.5 text-lg sm:text-3xl font-extrabold font-mono leading-none text-slate-700 dark:text-slate-200 tabular-nums">
                    {formatScore(top3[1].rankingScore ?? top3[1].disciplineScore)}
                  </span>
                  <span className="mt-0.5 sm:mt-1 text-[8px] sm:text-[10px] text-muted-foreground font-medium">
                    <span className="sm:hidden">Rank score</span>
                    <span className="hidden sm:inline">Rank score · {formatDisciplinePct(top3[1].disciplineScore)}</span>
                  </span>
                </button>
              ) : (
                <div className="order-1 w-full h-[132px] sm:h-[205px] rounded-2xl border border-dashed border-slate-400/35 flex flex-col items-center justify-center gap-1 text-muted-foreground text-xs font-mono">
                  <Medal size={16} className="text-slate-400/60" />
                  <span>#2 Open</span>
                </div>
              )}

              {/* Rank #3 — Right Shortest Bronze Medal Card */}
              {top3[2] ? (
                <button
                  type="button"
                  onClick={() => openTraderCard(top3[2])}
                  className="relative order-3 w-full rounded-2xl border border-orange-500/40 dark:border-orange-400/35 bg-gradient-to-b from-orange-500/15 via-amber-700/[0.06] to-card px-2 pt-3.5 pb-2 sm:px-4 sm:pt-6 sm:pb-3 flex flex-col items-center text-center shadow-[0_4px_18px_-8px_rgba(194,65,12,0.35)] transition-all hover:border-orange-500/70 dark:hover:border-orange-400/60 cursor-pointer"
                >
                  {/* Floating Bronze Medal */}
                  <div className="absolute -top-3 sm:-top-3.5 left-1/2 -translate-x-1/2 w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-card border border-orange-500/60 dark:border-orange-400/55 flex items-center justify-center shadow-xs">
                    <Medal size={13} className="sm:w-[16px] sm:h-[16px] text-orange-600 dark:text-orange-400 stroke-[2.2]" />
                  </div>

                  {/* Bronze Rank Pill */}
                  <span className="text-xs sm:text-sm font-mono font-black tracking-[0.12em] text-orange-900 dark:text-orange-200 bg-orange-500/25 border border-orange-500/55 px-2.5 sm:px-3 py-0.5 rounded-full mb-1 sm:mb-1.5 shadow-xs">
                    #3
                  </span>

                  {/* Avatar with Bronze Halo */}
                  <div className="p-[2px] rounded-full bg-gradient-to-br from-orange-200 via-orange-400 to-amber-800 shadow-[0_0_12px_rgba(194,65,12,0.26)]">
                    <div
                      className="w-8 h-8 sm:w-12 sm:h-12 rounded-full overflow-hidden flex items-center justify-center bg-secondary ring-2 ring-card"
                      style={{ backgroundColor: getAvatarBg(top3[2].avatarUrl) }}
                    >
                      <img
                        src={getAvatarUrl(top3[2], "Trader3")}
                        alt={top3[2].name}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          const fb = getFallbackAvatarUrl(top3[2], "Trader3");
                          if (e.currentTarget.src !== fb) e.currentTarget.src = fb;
                        }}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>

                  <span className="mt-1 sm:mt-1.5 text-[10.5px] sm:text-sm font-bold text-foreground truncate max-w-full px-0.5">
                    {top3[2].name}
                  </span>
                  <div className="flex items-center justify-center gap-1 mt-0.5 text-[8.5px] sm:text-[10px] text-muted-foreground max-w-full">
                    <span className="truncate">{getTierLabel(top3[2].tier)}</span>
                    <span>·</span>
                    <span className="whitespace-nowrap">{top3[2].activeDays ?? 0}d</span>
                  </div>
                  <span className="mt-1 sm:mt-1.5 text-lg sm:text-3xl font-extrabold font-mono leading-none text-orange-700 dark:text-orange-400 tabular-nums">
                    {formatScore(top3[2].rankingScore ?? top3[2].disciplineScore)}
                  </span>
                  <span className="mt-0.5 text-[8px] sm:text-[10px] text-muted-foreground font-medium">
                    <span className="sm:hidden">Rank score</span>
                    <span className="hidden sm:inline">Rank score · {formatDisciplinePct(top3[2].disciplineScore)}</span>
                  </span>
                </button>
              ) : (
                <div className="order-3 w-full h-[116px] sm:h-[180px] rounded-2xl border border-dashed border-orange-500/35 flex flex-col items-center justify-center gap-1 text-muted-foreground text-xs font-mono">
                  <Medal size={16} className="text-orange-500/60" />
                  <span>#3 Open</span>
                </div>
              )}
            </div>
          ) : null}

          {/* Ranked Table (# / Trader, Discipline, Rank score, Evidence) */}
          <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-xs">
            <div className="grid grid-cols-[1fr_auto_auto] sm:grid-cols-[1fr_90px_100px_135px] items-center gap-3 px-4 sm:px-6 py-2.5 border-b border-border/70 bg-secondary/35 text-[11px] font-medium text-muted-foreground">
              <span># / Trader</span>
              <span className="hidden sm:block text-right">Discipline</span>
              <span className="text-right">Rank score</span>
              <span className="hidden sm:block text-right">Evidence</span>
            </div>

            {loading ? (
              <div className="p-4 space-y-2 animate-pulse">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-12 rounded-xl bg-secondary/70" />
                ))}
              </div>
            ) : entries.length === 0 ? (
              <div className="px-6 py-12 text-center space-y-1.5">
                <p className="text-sm font-semibold text-foreground">
                  No eligible traders ranked {periodPhrase} yet.
                </p>
                <p className="text-xs text-muted-foreground">
                  Requires {minTradesReq}+ closed trades across {minDaysReq}+ active days.
                </p>
              </div>
            ) : restEntries.length === 0 ? (
              <div className="px-6 py-6 text-center text-xs text-muted-foreground">
                Only the top {top3.length} {top3.length === 1 ? "trader has" : "traders have"} qualified {periodPhrase}.
              </div>
            ) : (
              <div className="divide-y divide-border/60">
                {restEntries.map((item) => {
                  const isSelf = currentUserEntry?.userId === item.userId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => openTraderCard(item)}
                      className={`w-full px-4 sm:px-6 py-3 grid grid-cols-[1fr_auto] sm:grid-cols-[1fr_90px_100px_135px] items-center gap-3 text-left transition-colors cursor-pointer ${
                        isSelf ? "bg-emerald-500/[0.06] hover:bg-emerald-500/10" : "hover:bg-secondary/45"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="min-w-[2.5rem] px-2 py-0.5 rounded-md text-xs sm:text-sm font-mono font-black tracking-tight tabular-nums shrink-0 text-center bg-amber-500/12 text-amber-600 dark:text-amber-400 border border-amber-500/25">
                          {typeof item.rank === "number" ? `#${item.rank}` : item.rank}
                        </span>
                        <PlanAvatarRing plan={item.tier} shape="circle">
                          <div
                            className="w-8 h-8 rounded-full overflow-hidden shrink-0 bg-secondary"
                            style={{ backgroundColor: getAvatarBg(item.avatarUrl) }}
                          >
                            <img
                              src={getAvatarUrl(item, item.name)}
                              alt={item.name}
                              referrerPolicy="no-referrer"
                              onError={(e) => {
                                const fb = getFallbackAvatarUrl(item, item.name);
                                if (e.currentTarget.src !== fb) e.currentTarget.src = fb;
                              }}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        </PlanAvatarRing>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="text-xs sm:text-sm font-bold text-foreground truncate">
                              {item.name}
                            </p>
                            {isSelf && (
                              <span className="px-1.5 py-0.5 rounded bg-primary text-primary-foreground text-[9px] font-bold uppercase font-mono shrink-0">
                                You
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-muted-foreground sm:hidden">
                            {formatDisciplinePct(item.disciplineScore)} · {(item.assessableDays ?? item.activeDays ?? 0)} {(item.assessableDays ?? item.activeDays ?? 0) === 1 ? "day" : "days"} / {item.confidenceLabel || "Limited"}
                          </p>
                        </div>
                      </div>

                      <span className="hidden sm:block text-right text-sm font-bold font-mono tabular-nums text-foreground">
                        {formatDisciplinePct(item.disciplineScore)}
                      </span>

                      <span className={`text-right text-lg sm:text-xl font-extrabold font-mono tabular-nums shrink-0 ${getScoreColorClass(item.rankingScore ?? item.disciplineScore)}`}>
                        {formatScore(item.rankingScore ?? item.disciplineScore)}
                      </span>

                      <span className="hidden sm:block text-right text-xs text-muted-foreground font-medium whitespace-nowrap">
                        {(item.assessableDays ?? item.activeDays ?? 0)} {(item.assessableDays ?? item.activeDays ?? 0) === 1 ? "day" : "days"} / {item.confidenceLabel || "Limited"}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Eligibility Footnote */}
          <p className="text-center text-[11px] text-muted-foreground pb-20 sm:pb-20">
            Scores are self-reported and unverified. You need {minTradesReq}+ closed trades across {minDaysReq}+ active days to be ranked.
          </p>

          {/* Portaled Fixed Standing Dock (bottom of viewport on every device, centered over <main>) */}
          {typeof document !== "undefined" &&
            currentUserEntry &&
            createPortal(
              <div
                style={
                  dockBounds
                    ? { left: `${dockBounds.left}px`, width: `${dockBounds.width}px` }
                    : undefined
                }
                className="fixed bottom-[calc(0.75rem+env(safe-area-inset-bottom,0px))] md:bottom-4 z-30 px-3 sm:px-6 pointer-events-none"
              >
                <div className="max-w-[960px] mx-auto pointer-events-auto">
              {selfRankNum && selfRankNum <= 3 ? (
                /* Compact Top-3 Celebratory Dock */
                <button
                  type="button"
                  onClick={() => openTraderCard(currentUserEntry)}
                  className={`w-full rounded-2xl border px-4 py-3 sm:px-5 sm:py-3.5 transition-colors cursor-pointer bg-card/95 backdrop-blur-xl shadow-lg flex items-center justify-between gap-3 text-left ${
                    selfRankNum === 1
                      ? "border-amber-500/50 hover:border-amber-500/80"
                      : selfRankNum === 2
                      ? "border-slate-400/50 hover:border-slate-300"
                      : "border-orange-400/50 hover:border-orange-400/80"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {selfRankNum === 1 ? (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Crown size={18} className="text-amber-500 stroke-[2]" />
                        <span className="text-sm sm:text-base font-mono font-black text-amber-700 dark:text-amber-300 bg-amber-500/20 border border-amber-400/50 px-2 py-0.5 rounded-lg tabular-nums">
                          #1
                        </span>
                      </div>
                    ) : (
                      <span
                        className={`text-sm sm:text-base font-mono font-black px-2 py-0.5 rounded-lg border tabular-nums shrink-0 ${
                          selfRankNum === 2
                            ? "text-slate-700 dark:text-slate-200 bg-slate-400/20 border-slate-400/45"
                            : "text-orange-700 dark:text-orange-300 bg-orange-500/20 border-orange-500/45"
                        }`}
                      >
                        #{selfRankNum}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-foreground truncate">
                        {selfRankNum === 1
                          ? "You hold the crown"
                          : selfRankNum === 2
                          ? "Second to one"
                          : "Among the top three"}
                      </p>
                      <p className="text-[10px] sm:text-[11px] text-muted-foreground truncate">
                        {selfRankNum === 1
                          ? `First place ${periodPhrase}`
                          : selfRankNum === 2
                          ? `Second place ${periodPhrase}`
                          : `Third place ${periodPhrase}`}{" "}
                        · {currentUserEntry.name}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-2xl sm:text-3xl font-extrabold font-mono leading-none tabular-nums shrink-0 ${
                      selfRankNum === 1
                        ? "text-amber-500"
                        : selfRankNum === 2
                        ? "text-foreground"
                        : "text-orange-400"
                    }`}
                  >
                    {formatScore(currentUserEntry.rankingScore ?? currentUserEntry.disciplineScore)}
                  </span>
                </button>
              ) : (
                /* Compact Standing Bar (no up-arrow button, smaller requirement row) */
                <button
                  type="button"
                  onClick={() => openTraderCard(currentUserEntry)}
                  className="w-full rounded-2xl border border-amber-500/35 bg-card/95 backdrop-blur-xl shadow-lg px-3.5 py-2.5 sm:px-5 sm:py-3 text-left hover:border-amber-500/65 transition-colors cursor-pointer"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4">
                    <div className="flex items-center justify-between sm:justify-start gap-2.5 min-w-0">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="hidden sm:block">
                          <PlanAvatarRing plan={currentUserEntry.tier} shape="circle">
                            <div
                              className="w-9 h-9 rounded-full overflow-hidden shrink-0 bg-secondary"
                              style={{ backgroundColor: getAvatarBg(currentUserEntry.avatarUrl) }}
                            >
                              <img
                                src={getAvatarUrl(currentUserEntry, currentUserEntry.name)}
                                alt={currentUserEntry.name}
                                referrerPolicy="no-referrer"
                                onError={(e) => {
                                  const fb = getFallbackAvatarUrl(currentUserEntry, currentUserEntry.name);
                                  if (e.currentTarget.src !== fb) e.currentTarget.src = fb;
                                }}
                                className="w-full h-full object-cover"
                              />
                            </div>
                          </PlanAvatarRing>
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-bold text-foreground truncate leading-tight">
                            {currentUserEntry.name}
                          </p>
                          <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-tight mt-0.5">
                            {selfRankNum ? (
                              <span className="inline-flex items-center gap-1.5">
                                <span>You · Rank</span>
                                <span className="text-xs sm:text-sm font-mono font-black text-amber-600 dark:text-amber-400 bg-amber-500/15 border border-amber-500/35 px-1.5 py-0.5 rounded-md tabular-nums">
                                  #{selfRankNum}
                                </span>
                              </span>
                            ) : (
                              "You · Not ranked yet"
                            )}
                          </p>
                        </div>
                      </div>

                      {/* Mobile Score (no arrow button) */}
                      <div className="sm:hidden text-right shrink-0">
                        <span className={`text-xl font-extrabold font-mono leading-none tabular-nums block ${getScoreColorClass(currentUserEntry.rankingScore ?? currentUserEntry.disciplineScore)}`}>
                          {formatScore(currentUserEntry.rankingScore ?? currentUserEntry.disciplineScore)}
                        </span>
                        <span className="text-[9px] text-muted-foreground leading-none">
                          {currentUserEntry.rankingScore != null ? "Rank score" : "Discipline score"}
                        </span>
                      </div>
                    </div>

                    {/* Compact Progress Bar (when unranked) */}
                    {!currentUserEntry.isEligible && (
                      <div className="flex-1 sm:max-w-[320px] space-y-1">
                        <p className="text-[10.5px] sm:text-[11px] font-medium text-muted-foreground truncate leading-tight">
                          {unrankedPrompt}
                        </p>
                        <div
                          className="grid gap-1"
                          style={{ gridTemplateColumns: `repeat(${totalSegments}, minmax(0, 1fr))` }}
                        >
                          {Array.from({ length: totalSegments }).map((_, i) => (
                            <span
                              key={i}
                              className={`h-1 rounded-full ${
                                i < filledSegments ? "bg-amber-500" : "bg-secondary"
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Desktop Score (no arrow button) */}
                    <div className="hidden sm:block text-right shrink-0">
                      <span className={`text-2xl font-extrabold font-mono leading-none tabular-nums block ${getScoreColorClass(currentUserEntry.rankingScore ?? currentUserEntry.disciplineScore)}`}>
                        {formatScore(currentUserEntry.rankingScore ?? currentUserEntry.disciplineScore)}
                      </span>
                      <span className="text-[10px] text-muted-foreground leading-none">
                        {currentUserEntry.rankingScore != null ? "Rank score" : "Discipline score"}
                      </span>
                    </div>
                  </div>
                </button>
              )}
                </div>
              </div>,
              document.body
            )}
        </>

      {/* Personal Progress / Community Trader Card Modal (Native Frosted Grainient Card) */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {selectedTrader && (() => {
              const isSelf = currentUserEntry?.userId === selectedTrader.userId;
              const breakdown = selectedTrader.breakdown || [];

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
                    className="w-full max-w-md h-[560px] max-h-[85vh] overflow-hidden flex flex-col rounded-3xl border border-border bg-white dark:bg-[#09090b] text-foreground shadow-2xl"
                  >
                    {/* Fixed Top Header — shows ranking period instead of duplicating Community Rank */}
                    <div className="px-5 pt-5 pb-3 flex items-center justify-between gap-3 shrink-0 border-b border-border/60">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary border border-border text-[11px] font-bold tracking-wide text-foreground">
                        <Calendar size={12} className="text-emerald-500 shrink-0" />
                        <span>
                          {period === "lastWeek"
                            ? "Previous Week"
                            : period === "weekly"
                            ? "This Week"
                            : period === "yearly"
                            ? `Yearly (${selectedYear})`
                            : "This Month"}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedTrader(null)}
                        className="p-2 rounded-xl bg-secondary border border-border text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                        aria-label="Close Profile"
                      >
                        <X size={16} />
                      </button>
                    </div>

                    {/* Scrollable Body (card height stays fixed when Discipline Breakdown opens) */}
                    <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar p-5 space-y-5">

                      <div className="flex flex-col items-center text-center gap-2">
                        <PlanAvatarRing plan={selectedTrader.tier} shape="rounded-2xl" className="shadow-sm">
                          <div
                            className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-card overflow-hidden flex items-center justify-center"
                            style={{ backgroundColor: getAvatarBg(selectedTrader.avatarUrl) }}
                          >
                            <img
                              src={getAvatarUrl(selectedTrader, selectedTrader.name)}
                              alt={selectedTrader.name}
                              referrerPolicy="no-referrer"
                              onError={(e) => {
                                const fb = getFallbackAvatarUrl(selectedTrader, selectedTrader.name);
                                if (e.currentTarget.src !== fb) e.currentTarget.src = fb;
                              }}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        </PlanAvatarRing>
                        <div className="flex items-center gap-2 flex-wrap justify-center">
                          <h3 className="text-lg sm:text-xl font-bold text-foreground">
                            {selectedTrader.name}
                          </h3>
                          {selectedTrader.countryCode && (
                            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-secondary/70 border border-border text-xs font-medium text-foreground">
                              <CountryFlag
                                code={selectedTrader.countryCode}
                                name={selectedTrader.countryName}
                                size="xs"
                              />
                              {selectedTrader.countryName && (
                                <span>{selectedTrader.countryName}</span>
                              )}
                            </span>
                          )}
                          <PlanBadge plan={selectedTrader.tier} size="sm" />
                        </div>
                        <p className="text-xs text-muted-foreground">Community Trader · Unverified</p>
                      </div>

                      {/* Row 1: Compact Community Rank + Total Trades + Active Days */}
                      <div className="grid grid-cols-3 gap-2.5 font-mono">
                        <div className="p-3 rounded-2xl border border-border/80 bg-secondary/35 space-y-0.5">
                          <span className="text-[10px] uppercase text-muted-foreground block font-sans font-semibold">
                            Community Rank
                          </span>
                          <span className="text-lg font-black font-mono text-amber-600 dark:text-amber-400 block tabular-nums tracking-tight">
                            {typeof selectedTrader.rank === "number" ? `#${selectedTrader.rank}` : "—"}
                          </span>
                        </div>
                        <div className="p-3 rounded-2xl border border-border/80 bg-secondary/35 space-y-0.5">
                          <span className="text-[10px] uppercase text-muted-foreground block font-sans font-semibold">
                            Total Trades
                          </span>
                          <span className="text-lg font-extrabold text-foreground block tabular-nums">
                            {selectedTrader.totalTrades}
                          </span>
                        </div>
                        <div className="p-3 rounded-2xl border border-border/80 bg-secondary/35 space-y-0.5">
                          <span className="text-[10px] uppercase text-muted-foreground block font-sans font-semibold">
                            Active Days
                          </span>
                          <span className="text-lg font-extrabold text-foreground block tabular-nums">
                            {selectedTrader.activeDays ?? 0}
                          </span>
                        </div>
                      </div>

                      {/* Row 2: Rank Score + Discipline Score */}
                      <div className="grid grid-cols-2 gap-3 font-mono">
                        <div className="p-3.5 rounded-2xl border border-border/80 bg-secondary/35 space-y-1">
                          <span className="text-[10px] uppercase text-muted-foreground block font-sans font-semibold">
                            Rank Score
                          </span>
                          <span className={`text-xl font-extrabold block tabular-nums ${selectedTrader.rankingScore != null ? getScoreColorClass(selectedTrader.rankingScore) : "text-muted-foreground"}`}>
                            {selectedTrader.rankingScore != null ? formatScore(selectedTrader.rankingScore) : "—"}
                            {selectedTrader.rankingScore != null && (
                              <span className="text-xs font-medium text-muted-foreground">/100</span>
                            )}
                          </span>
                        </div>
                        <div className="p-3.5 rounded-2xl border border-border/80 bg-secondary/35 space-y-1">
                          <span className="text-[10px] uppercase text-muted-foreground block font-sans font-semibold">
                            Discipline Score
                          </span>
                          <span className={`text-xl font-extrabold block tabular-nums ${getScoreColorClass(selectedTrader.disciplineScore)}`}>
                            {formatScore(selectedTrader.disciplineScore)}
                            <span className="text-xs font-medium text-muted-foreground">/100</span>
                          </span>
                        </div>
                      </div>

                      {/* Evidence / Confidence indicator */}
                      <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-border/70 bg-secondary/25 text-xs">
                        <span className="text-muted-foreground font-medium">Evidence</span>
                        {selectedTrader.confidenceLabel === "Established" ? (
                          <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-600 dark:text-emerald-400">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            {(selectedTrader.assessableDays ?? selectedTrader.activeDays ?? 0)} {(selectedTrader.assessableDays ?? selectedTrader.activeDays ?? 0) === 1 ? "day" : "days"} · Established
                          </span>
                        ) : selectedTrader.confidenceLabel === "Moderate" ? (
                          <span className="inline-flex items-center gap-1.5 font-semibold text-sky-600 dark:text-sky-400">
                            <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />
                            {(selectedTrader.assessableDays ?? selectedTrader.activeDays ?? 0)} {(selectedTrader.assessableDays ?? selectedTrader.activeDays ?? 0) === 1 ? "day" : "days"} · Moderate
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 font-semibold text-amber-600 dark:text-amber-400">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                            {(selectedTrader.assessableDays ?? selectedTrader.activeDays ?? 0)} {(selectedTrader.assessableDays ?? selectedTrader.activeDays ?? 0) === 1 ? "day" : "days"} · Limited
                          </span>
                        )}
                      </div>

                      {/* Unlock / Period Ranking Status (Self when unranked) */}
                      {isSelf && !selectedTrader.isEligible && (() => {
                        const alreadyUnlocked = Boolean(selectedTrader.isUnlocked);
                        const reqTradesDone = selectedTrader.lifetimeClosedTrades ?? selectedTrader.totalTrades ?? 0;
                        const reqDaysDone = selectedTrader.lifetimeActiveDays ?? selectedTrader.activeDays ?? 0;
                        const checklist = alreadyUnlocked
                          ? [
                              { label: "One-time period unlock", met: true },
                              { label: "At least 1 assessable closed trade this period", met: (selectedTrader.assessableDays ?? 0) > 0 },
                              { label: "Public participation enabled", met: selectedTrader.leaderboardPrivacy !== "PRIVATE" },
                            ]
                          : [
                              { label: `Lifetime closed trades (${reqTradesDone}/${minTradesReq})`, met: reqTradesDone >= minTradesReq },
                              { label: `Lifetime active days (${reqDaysDone}/${minDaysReq})`, met: reqDaysDone >= minDaysReq },
                              { label: "Public participation enabled", met: selectedTrader.leaderboardPrivacy !== "PRIVATE" },
                            ];
                        return (
                          <div className={`rounded-2xl border p-3.5 space-y-2.5 ${alreadyUnlocked ? "border-emerald-500/30 bg-emerald-500/5" : "border-amber-500/35 bg-amber-500/10"}`}>
                            <div className="flex items-center justify-between text-xs">
                              <span className="inline-flex items-center gap-1.5 font-bold text-foreground">
                                {alreadyUnlocked ? (
                                  <ShieldCheck size={13} className="text-emerald-500" />
                                ) : (
                                  <Lock size={13} className="text-amber-500" />
                                )}
                                {alreadyUnlocked ? "Ranking Unlocked" : "Unlock Ranking"}
                              </span>
                              <span className={`text-[10px] font-mono font-semibold capitalize ${alreadyUnlocked ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400"}`}>
                                {periodPhrase}
                              </span>
                            </div>
                            {alreadyUnlocked && (
                              <p className="text-[11px] text-muted-foreground leading-relaxed">
                                You have already unlocked this period. Log at least 1 assessable closed trade {periodPhrase} to get ranked.
                              </p>
                            )}
                            <div className="space-y-1.5">
                              {checklist.map((item) => (
                                <div key={item.label} className="flex items-center justify-between text-[11px]">
                                  <span className={item.met ? "text-foreground font-medium" : "text-muted-foreground"}>
                                    {item.label}
                                  </span>
                                  <span
                                    className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${
                                      item.met
                                        ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                                        : "bg-secondary text-muted-foreground"
                                    }`}
                                  >
                                    {item.met ? "Done" : "Pending"}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })()}

                      {/* Collapsible Rank Score Breakdown (above Discipline Breakdown) */}
                      {(() => {
                        const dVal = Number(selectedTrader.disciplineScore ?? 0);
                        const nVal = selectedTrader.assessableDays ?? 0;
                        const hVal = Number(selectedTrader.hScore ?? 75);
                        const kVal = selectedTrader.kWeight ?? (period === "yearly" ? 15 : period === "monthly" ? 5 : 3);
                        const lookbackLabel = period === "yearly" ? "365d" : "90d";
                        const rankFactors = [
                          {
                            label: "Period Discipline (D)",
                            value: `${formatScore(dVal)} / 100`,
                            note: "Equal-weight average of assessable daily scores",
                          },
                          {
                            label: "Assessable Days (n)",
                            value: `${nVal} ${nVal === 1 ? "day" : "days"}`,
                            note: "Days in this period with complete required review",
                          },
                          {
                            label: `Prior History (H · ${lookbackLabel})`,
                            value: `${formatScore(hVal)} / 100`,
                            note: "Prior lookback average (75.00 neutral prior if fewer days)",
                          },
                          {
                            label: "Smoothing Weight (k)",
                            value: `${kVal}`,
                            note: "Period stability constant (3 weekly · 5 monthly · 15 yearly)",
                          },
                          {
                            label: "Evidence Coverage",
                            value: `${selectedTrader.evidenceCoverage ?? 0}% (${selectedTrader.confidenceLabel ?? "Limited"})`,
                            note: "Percentage of active trading days with assessable reviews",
                          },
                        ];
                        return (
                          <div className="rounded-2xl border border-border/80 bg-secondary/25 overflow-hidden">
                            <button
                              type="button"
                              onClick={() => setShowRankBreakdown((v) => !v)}
                              className="w-full px-4 py-3 flex items-center justify-between text-xs font-bold text-foreground cursor-pointer"
                            >
                              <span>Rank Score Breakdown</span>
                              {showRankBreakdown ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                            </button>

                            {showRankBreakdown && (
                              <div className="px-4 pb-4 space-y-2.5 border-t border-border/60 pt-3">
                                <div className="flex items-center justify-between text-[11px] px-2.5 py-1.5 rounded-lg bg-background/60 border border-border/60 font-mono">
                                  <span className="text-muted-foreground">R = (D &times; n + H &times; k) / (n + k)</span>
                                  <span className={`font-bold ${selectedTrader.rankingScore != null ? getScoreColorClass(selectedTrader.rankingScore) : "text-muted-foreground"}`}>
                                    {selectedTrader.rankingScore != null ? formatScore(selectedTrader.rankingScore) : "Unranked"}
                                  </span>
                                </div>
                                <div className="space-y-2">
                                  {rankFactors.map((f) => (
                                    <div key={f.label} className="flex items-start justify-between gap-2 text-xs">
                                      <div>
                                        <div className="font-medium text-foreground">{f.label}</div>
                                        <div className="text-[10.5px] text-muted-foreground">{f.note}</div>
                                      </div>
                                      <span className="font-mono font-semibold text-foreground shrink-0 tabular-nums">
                                        {f.value}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                                {selectedTrader.rankingScore != null && nVal > 0 && (
                                  <div className="pt-2 border-t border-border/50 text-[11px] font-mono text-muted-foreground flex items-center justify-between gap-2">
                                    <span>
                                      ({formatScore(dVal)} &times; {nVal} + {formatScore(hVal)} &times; {kVal}) / ({nVal} + {kVal})
                                    </span>
                                    <span className="font-bold text-foreground">
                                      = {formatScore(selectedTrader.rankingScore)}
                                    </span>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })()}

                      {/* Collapsible Discipline Breakdown (starts collapsed; locked for Essential) */}
                      <div className="rounded-2xl border border-border/80 bg-secondary/25 overflow-hidden">
                        <button
                          type="button"
                          onClick={() => setShowBreakdown((v) => !v)}
                          className="w-full px-4 py-3 flex items-center justify-between text-xs font-bold text-foreground cursor-pointer"
                        >
                          <span>Discipline Breakdown</span>
                          {showBreakdown ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                        </button>

                        {showBreakdown && (
                          <div className="px-4 pb-4 space-y-3 border-t border-border/60 pt-3">
                            {breakdown.length > 0 ? (
                              breakdown.map((p) => {
                                const noData = p.hasData === false;
                                return (
                                  <div key={p.key} className="space-y-1">
                                    <div className="flex items-center justify-between gap-2 text-xs">
                                      <span className="font-medium text-foreground">{p.label}</span>
                                      {noData ? (
                                        <span className="text-[10.5px] font-medium font-mono tabular-nums px-1.5 py-0.5 rounded bg-secondary text-muted-foreground">
                                          0 / {p.weight} pts · No data
                                        </span>
                                      ) : (
                                        <span className="flex items-center gap-1.5 font-mono tabular-nums">
                                          <span className="text-[11px] font-semibold text-muted-foreground">
                                            {formatScore(p.earned)} / {p.weight} pts
                                          </span>
                                          <span className={`font-bold ${getScoreColorClass(p.score)}`}>
                                            ({formatScore(p.score)}%)
                                          </span>
                                        </span>
                                      )}
                                    </div>
                                    <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
                                      {!noData && (
                                        <div
                                          className="h-full rounded-full transition-all duration-300"
                                          style={{
                                            width: `${Math.max(2, Math.min(100, p.score))}%`,
                                            backgroundColor: p.color || "#10b981",
                                          }}
                                        />
                                      )}
                                    </div>
                                  </div>
                                );
                              })
                            ) : (
                              <p className="text-xs text-muted-foreground text-center py-2">
                                No breakdown data available for this period.
                              </p>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-1">
                        {isSelf && (
                          <Link
                            href="/dashboard/settings#privacy"
                            onClick={() => setSelectedTrader(null)}
                            className="flex-1 py-2.5 px-4 rounded-xl bg-primary text-primary-foreground font-bold text-xs flex items-center justify-center gap-1.5 hover:opacity-90 transition-opacity"
                          >
                            <Shield size={14} />
                            <span>Manage Profile &amp; Privacy</span>
                            <ArrowRight size={13} />
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => setSelectedTrader(null)}
                          className="px-4 py-2.5 rounded-xl bg-foreground text-background text-xs font-bold hover:opacity-90 cursor-pointer"
                        >
                          Close
                        </button>
                      </div>
                    </div>
                  </motion.div>
                </div>
              );
            })()}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}
