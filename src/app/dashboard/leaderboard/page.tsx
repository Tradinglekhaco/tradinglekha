"use client";

import React, { useState, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  Trophy,
  Crown,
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
  Users,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { PlanBadge, PlanAvatarRing } from "@/components/plan-identifier";
import { useDashboardUser } from "@/components/dashboard-user-context";
import Grainient from "@/components/Grainient";
import { dedupedFetch } from "@/lib/client-cache";

export interface DisciplineBreakdownPillar {
  key: string;
  label: string;
  weight: number;
  earned: number;
  score: number;
  desc: string;
  color: string;
}

export interface LeaderboardItem {
  id: string;
  rank: number | string;
  userId: string;
  username?: string | null;
  name: string;
  avatarUrl?: string | null;
  tier: string;
  disciplineScore: number;
  consistencyScore?: number;
  activeDays?: number;
  returnPercent: number;
  totalTrades: number;
  winningTrades?: number;
  winRate: number;
  profitFactor?: number | null;
  isVerified: boolean;
  verificationBadge: "VERIFIED" | "UNVERIFIED" | "FLAGGED";
  bio?: string;
  leaderboardPrivacy?: string;
  isEligible?: boolean;
  tradesNeeded?: number;
  daysNeeded?: number;
  breakdown?: DisciplineBreakdownPillar[];
  isCurrentUser?: boolean;
}

function formatScore(val?: number | null): string {
  const n = Number(val ?? 0);
  if (isNaN(n)) return "0.0";
  return n.toFixed(1);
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

function getAvatarUrl(item: LeaderboardItem, fallback: string): string {
  return (
    item.avatarUrl ||
    `https://api.dicebear.com/7.x/notionists/svg?seed=${encodeURIComponent(item.name || fallback)}&backgroundColor=e2e8f0`
  );
}

function getMondayISO(date: Date): string {
  const d = new Date(date);
  const day = d.getDay();
  const diff = (day === 0 ? -6 : 1) - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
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

  const [rankingMode, setRankingMode] = useState<"community" | "verified">("community");
  const [period, setPeriod] = useState<"weekly" | "monthly" | "allTime">("monthly");
  const [weekKey, setWeekKey] = useState<string>(() => getMondayISO(new Date()));

  const [entries, setEntries] = useState<LeaderboardItem[]>([]);
  const [currentUserEntry, setCurrentUserEntry] = useState<LeaderboardItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [selectedTrader, setSelectedTrader] = useState<LeaderboardItem | null>(null);
  const [showBreakdown, setShowBreakdown] = useState(false);

  const fetchLeaderboard = useCallback(
    async (force = false) => {
      if (rankingMode === "verified") {
        setLoading(false);
        return;
      }
      if (force) setIsRefreshing(true);
      else setLoading(true);
      try {
        const params = new URLSearchParams({
          mode: "community",
          period,
          ...(period === "weekly" ? { week: weekKey } : {}),
          ...(force ? { refresh: "true" } : {}),
        });
        const json = await dedupedFetch<any>(`/api/leaderboard?${params.toString()}`, {
          tags: ["leaderboard"],
          forceRefresh: force,
          cacheTtlMs: 60_000,
        });
        setEntries(Array.isArray(json?.entries) ? json.entries : []);
        setCurrentUserEntry(json?.currentUser || null);
      } catch (err) {
        console.error("Failed to fetch community leaderboard:", err);
      } finally {
        setLoading(false);
        setIsRefreshing(false);
      }
    },
    [rankingMode, period, weekKey]
  );

  useEffect(() => {
    fetchLeaderboard(false);
  }, [fetchLeaderboard]);

  const shiftWeek = (deltaDays: number) => {
    const d = new Date(`${weekKey}T00:00:00`);
    if (isNaN(d.getTime())) return;
    d.setDate(d.getDate() + deltaDays);
    setWeekKey(getMondayISO(d));
  };

  const currentWeekKey = getMondayISO(new Date());
  const isNotCurrentWeek = weekKey !== currentWeekKey;

  const top3 = entries.slice(0, 3);
  const restEntries = entries.slice(3);

  const minTradesReq = period === "weekly" ? 5 : 10;
  const minDaysReq = period === "weekly" ? 3 : 5;
  const periodPhrase = getPeriodPhrase(period);

  const openTraderCard = (trader: LeaderboardItem) => {
    setShowBreakdown(false);
    setSelectedTrader(trader);
  };

  const selfTradesDone = currentUserEntry?.totalTrades ?? 0;
  const selfDaysDone = currentUserEntry?.activeDays ?? 0;
  const daysNeeded = Math.max(0, minDaysReq - selfDaysDone);
  const tradesNeeded = Math.max(0, minTradesReq - selfTradesDone);
  const totalSegments = minDaysReq;
  const filledSegments = Math.min(totalSegments, selfDaysDone);

  const unrankedPrompt = (() => {
    if (!currentUserEntry || currentUserEntry.isEligible) return "";
    if (currentUserEntry.leaderboardPrivacy === "PRIVATE") {
      return "Enable public participation in Settings to get ranked";
    }
    if (daysNeeded > 0 && tradesNeeded > 0) {
      return `${tradesNeeded} more trade${tradesNeeded === 1 ? "" : "s"} & ${daysNeeded} more active day${daysNeeded === 1 ? "" : "s"} to get ranked`;
    }
    if (daysNeeded > 0) {
      return `${daysNeeded} more active day${daysNeeded === 1 ? "" : "s"} to get ranked`;
    }
    if (tradesNeeded > 0) {
      return `${tradesNeeded} more closed trade${tradesNeeded === 1 ? "" : "s"} to get ranked`;
    }
    return "Log a valid discipline score to get ranked";
  })();

  const selfRankNum =
    typeof currentUserEntry?.rank === "number" ? currentUserEntry.rank : null;

  return (
    <div className="max-w-[960px] mx-auto space-y-6 animate-in fade-in duration-300 pb-28 md:pb-10 font-sans">
      {/* Centered Header — Native TradingLekha Theme */}
      <header className="text-center space-y-3 pt-1">
        <div className="inline-flex items-center justify-center gap-2">
          <Trophy className="w-6 h-6 text-amber-500 stroke-[2.2]" />
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
            Leaderboard
          </h1>
        </div>
        <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto">
          Discipline earns the crown. Ranked by discipline score alone.
        </p>

        {/* Responsive Controls: Desktop single centered row / Mobile stacked */}
        <div className="pt-1 flex flex-col sm:flex-row items-center justify-center gap-2.5">
          {/* Period Pill with sliding switcher */}
          <div className="w-full sm:w-auto inline-flex items-center p-1 rounded-full bg-secondary/80 border border-border/80 relative">
            {(
              [
                { id: "weekly", label: "Weekly" },
                { id: "monthly", label: "This month" },
                { id: "allTime", label: "All time" },
              ] as const
            ).map((tab) => {
              const active = period === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPeriod(tab.id)}
                  className={`relative flex-1 sm:flex-none px-4 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {active && (
                    <motion.div
                      layoutId="leaderboard-period-pill"
                      className="absolute inset-0 rounded-full bg-card border border-border/80 shadow-xs"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Mode Pill + Refresh */}
          <div className="w-full sm:w-auto flex items-center justify-center gap-2">
            <div className="flex-1 sm:flex-none inline-flex items-center p-1 rounded-full bg-secondary/80 border border-border/80 relative">
              {(
                [
                  { id: "community", label: "Community", icon: Users },
                  { id: "verified", label: "Verified · Soon", icon: ShieldCheck },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = rankingMode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setRankingMode(tab.id)}
                    className={`relative flex-1 sm:flex-none px-4 py-1.5 rounded-full text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                      active ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {active && (
                      <motion.div
                        layoutId="leaderboard-mode-pill"
                        className="absolute inset-0 rounded-full bg-card border border-border/80 shadow-xs"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      />
                    )}
                    <Icon size={13} className={`relative z-10 ${active && tab.id === "community" ? "text-emerald-500" : ""}`} />
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => fetchLeaderboard(true)}
              disabled={isRefreshing || loading || rankingMode === "verified"}
              className="w-9 h-9 rounded-full bg-card border border-border/80 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-colors shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              title={rankingMode === "verified" ? "Verified rankings coming soon" : "Refresh leaderboard"}
              aria-label="Refresh leaderboard"
            >
              <RefreshCw size={14} className={isRefreshing ? "animate-spin text-emerald-500" : ""} />
            </button>
          </div>
        </div>

        {/* Weekly Date Switcher */}
        {rankingMode === "community" && period === "weekly" && (
          <div className="inline-flex flex-wrap items-center justify-center gap-2">
            <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full bg-card border border-border/80 text-xs font-medium text-foreground">
              <button
                type="button"
                onClick={() => shiftWeek(-7)}
                className="p-1 rounded-full hover:bg-secondary text-muted-foreground hover:text-foreground cursor-pointer"
                aria-label="Previous week"
              >
                <ChevronLeft size={14} />
              </button>
              <span className="px-1.5 tabular-nums whitespace-nowrap">{formatWeekLabel(weekKey)}</span>
              <button
                type="button"
                onClick={() => shiftWeek(7)}
                className="p-1 rounded-full hover:bg-secondary text-muted-foreground hover:text-foreground cursor-pointer"
                aria-label="Next week"
              >
                <ChevronRight size={14} />
              </button>
            </div>

            {isNotCurrentWeek && (
              <button
                type="button"
                onClick={() => setWeekKey(currentWeekKey)}
                className="px-3 py-1.5 rounded-full bg-card border border-amber-500/40 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                This week
              </button>
            )}
          </div>
        )}
      </header>

      {/* VERIFIED RANKING — COMING SOON */}
      {rankingMode === "verified" ? (
        <div className="rounded-[24px] border border-border bg-card px-6 py-14 sm:py-20 text-center space-y-4 shadow-xs">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-500">
            <ShieldCheck size={28} strokeWidth={1.9} />
          </div>
          <div className="space-y-2 max-w-md mx-auto">
            <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-secondary border border-border text-[11px] font-semibold text-muted-foreground">
              <Lock size={10} />
              Coming soon
            </span>
            <h2 className="text-xl sm:text-2xl font-bold text-foreground">
              Verified Leaderboard
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Compete with traders whose performance is verified through supported broker connections.
            </p>
          </div>
          <div className="pt-4 border-t border-border/70 max-w-md mx-auto text-[11px] text-muted-foreground font-medium">
            Verified trades · Authentic performance · Official rankings
          </div>
          <button
            type="button"
            onClick={() => setRankingMode("community")}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-foreground text-background text-xs font-bold hover:opacity-90 transition-opacity cursor-pointer"
          >
            <span>View Community Ranking</span>
            <ArrowRight size={13} />
          </button>
        </div>
      ) : (
        <>
          {/* Responsive Top-3 Podium (Desktop: 3-col stepped; Mobile: #1 full width on top, #2 & #3 below) */}
          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 items-end animate-pulse">
              <div className="col-span-2 sm:col-span-1 sm:order-2 h-[250px] sm:h-[290px] rounded-2xl bg-card border border-amber-500/25" />
              <div className="sm:order-1 h-[190px] sm:h-[240px] rounded-2xl bg-card border border-border" />
              <div className="sm:order-3 h-[190px] sm:h-[230px] rounded-2xl bg-card border border-border" />
            </div>
          ) : top3.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-5 items-end pt-3">
              {/* Rank I — Center on Desktop, Full-width Top on Mobile */}
              {top3[0] && (
                <button
                  type="button"
                  onClick={() => openTraderCard(top3[0])}
                  className="relative col-span-2 sm:col-span-1 sm:order-2 w-full rounded-2xl border border-amber-500/45 bg-gradient-to-b from-amber-500/10 via-card to-card px-5 pt-7 pb-6 sm:pt-8 sm:pb-7 flex flex-col items-center text-center shadow-xs transition-all hover:border-amber-500/75 cursor-pointer"
                >
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-card border border-amber-500/40 text-amber-500 shadow-xs">
                    <Crown size={18} className="stroke-[2]" />
                  </div>
                  <span className="text-[11px] font-mono font-bold tracking-[0.2em] text-amber-500 mb-3">
                    #1
                  </span>
                  <PlanAvatarRing plan={top3[0].tier} shape="circle">
                    <div
                      className="w-16 h-16 sm:w-[74px] sm:h-[74px] rounded-full overflow-hidden flex items-center justify-center bg-secondary"
                      style={{ backgroundColor: getAvatarBg(top3[0].avatarUrl) }}
                    >
                      <img src={getAvatarUrl(top3[0], "Trader1")} alt={top3[0].name} className="w-full h-full object-cover" />
                    </div>
                  </PlanAvatarRing>
                  <span className="mt-3.5 text-sm sm:text-base font-bold text-foreground truncate max-w-full">
                    {top3[0].name}
                  </span>
                  <div className="flex items-center gap-1.5 mt-1">
                    <PlanBadge plan={top3[0].tier} size="xs" />
                    <span className="text-[11px] text-muted-foreground">
                      · {top3[0].activeDays ?? 0} active days
                    </span>
                  </div>
                  <span className="mt-4 text-4xl sm:text-5xl font-extrabold font-mono leading-none text-amber-500 tabular-nums">
                    {formatScore(top3[0].disciplineScore)}
                  </span>
                  <span className="mt-1.5 text-[11px] text-muted-foreground">Discipline score</span>
                </button>
              )}

              {/* Rank II — Left on Desktop, Bottom-Left on Mobile */}
              {top3[1] ? (
                <button
                  type="button"
                  onClick={() => openTraderCard(top3[1])}
                  className="sm:order-1 w-full rounded-2xl border border-border bg-card px-4 py-5 sm:py-6 flex flex-col items-center text-center shadow-xs transition-all hover:border-foreground/25 cursor-pointer"
                >
                  <span className="text-[11px] font-mono font-bold tracking-[0.2em] text-muted-foreground mb-2.5">
                    #2
                  </span>
                  <PlanAvatarRing plan={top3[1].tier} shape="circle">
                    <div
                      className="w-12 h-12 sm:w-14 sm:h-14 rounded-full overflow-hidden flex items-center justify-center bg-secondary"
                      style={{ backgroundColor: getAvatarBg(top3[1].avatarUrl) }}
                    >
                      <img src={getAvatarUrl(top3[1], "Trader2")} alt={top3[1].name} className="w-full h-full object-cover" />
                    </div>
                  </PlanAvatarRing>
                  <span className="mt-3 text-xs sm:text-sm font-bold text-foreground truncate max-w-full">
                    {top3[1].name}
                  </span>
                  <div className="flex items-center gap-1 mt-1 text-[10px] text-muted-foreground">
                    <span>{getTierLabel(top3[1].tier)}</span>
                    <span>·</span>
                    <span>{top3[1].activeDays ?? 0}d</span>
                  </div>
                  <span className="mt-3 text-3xl sm:text-4xl font-extrabold font-mono leading-none text-foreground tabular-nums">
                    {formatScore(top3[1].disciplineScore)}
                  </span>
                  <span className="mt-1.5 text-[10px] sm:text-[11px] text-muted-foreground">Discipline score</span>
                </button>
              ) : (
                <div className="sm:order-1 w-full h-[190px] sm:h-[230px] rounded-2xl border border-dashed border-border flex flex-col items-center justify-center text-muted-foreground text-xs font-mono">
                  #2 Open
                </div>
              )}

              {/* Rank III — Right on Desktop, Bottom-Right on Mobile */}
              {top3[2] ? (
                <button
                  type="button"
                  onClick={() => openTraderCard(top3[2])}
                  className="sm:order-3 w-full rounded-2xl border border-border bg-card px-4 py-5 sm:py-5 flex flex-col items-center text-center shadow-xs transition-all hover:border-foreground/25 cursor-pointer"
                >
                  <span className="text-[11px] font-mono font-bold tracking-[0.2em] text-orange-400 mb-2.5">
                    #3
                  </span>
                  <PlanAvatarRing plan={top3[2].tier} shape="circle">
                    <div
                      className="w-12 h-12 sm:w-14 sm:h-14 rounded-full overflow-hidden flex items-center justify-center bg-secondary"
                      style={{ backgroundColor: getAvatarBg(top3[2].avatarUrl) }}
                    >
                      <img src={getAvatarUrl(top3[2], "Trader3")} alt={top3[2].name} className="w-full h-full object-cover" />
                    </div>
                  </PlanAvatarRing>
                  <span className="mt-3 text-xs sm:text-sm font-bold text-foreground truncate max-w-full">
                    {top3[2].name}
                  </span>
                  <div className="flex items-center gap-1 mt-1 text-[10px] text-muted-foreground">
                    <span>{getTierLabel(top3[2].tier)}</span>
                    <span>·</span>
                    <span>{top3[2].activeDays ?? 0}d</span>
                  </div>
                  <span className="mt-3 text-3xl sm:text-4xl font-extrabold font-mono leading-none text-orange-400 tabular-nums">
                    {formatScore(top3[2].disciplineScore)}
                  </span>
                  <span className="mt-1.5 text-[10px] sm:text-[11px] text-muted-foreground">Discipline score</span>
                </button>
              ) : (
                <div className="sm:order-3 w-full h-[190px] sm:h-[220px] rounded-2xl border border-dashed border-border flex flex-col items-center justify-center text-muted-foreground text-xs font-mono">
                  #3 Open
                </div>
              )}
            </div>
          ) : null}

          {/* Ranked Table (Rank, Trader, Tier, Active days, Discipline Score ONLY) */}
          <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-xs">
            <div className="flex items-center justify-between px-4 sm:px-6 py-2.5 border-b border-border/70 bg-secondary/35 text-[11px] font-medium text-muted-foreground">
              <span>Trader</span>
              <span>Discipline score</span>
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
                      className={`w-full px-4 sm:px-6 py-3 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                        isSelf ? "bg-emerald-500/[0.06] hover:bg-emerald-500/10" : "hover:bg-secondary/45"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-6 text-xs font-mono font-bold text-muted-foreground tabular-nums shrink-0 text-center">
                          {item.rank}
                        </span>
                        <PlanAvatarRing plan={item.tier} shape="circle">
                          <div
                            className="w-8 h-8 rounded-full overflow-hidden shrink-0 bg-secondary"
                            style={{ backgroundColor: getAvatarBg(item.avatarUrl) }}
                          >
                            <img src={getAvatarUrl(item, item.name)} alt={item.name} className="w-full h-full object-cover" />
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
                          <p className="text-[11px] text-muted-foreground">
                            {getTierLabel(item.tier)} · {item.activeDays ?? 0} active days
                          </p>
                        </div>
                      </div>

                      <span className="text-lg sm:text-xl font-extrabold font-mono text-emerald-600 dark:text-emerald-400 tabular-nums shrink-0">
                        {formatScore(item.disciplineScore)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Eligibility Footnote */}
          <p className="text-center text-[11px] text-muted-foreground">
            Scores are self-reported and unverified. You need {minTradesReq}+ closed trades across {minDaysReq}+ active days to be ranked.
          </p>

          {/* Sticky Bottom Standing Card (Top-3 Celebration OR Unranked Progress Bar) */}
          {currentUserEntry && (
            <div className="sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] md:bottom-4 z-30">
              {selfRankNum && selfRankNum <= 3 ? (
                /* Top-3 Celebratory View (matching PDF page 5) */
                <button
                  type="button"
                  onClick={() => openTraderCard(currentUserEntry)}
                  className={`w-full rounded-2xl border px-6 py-5 text-center transition-colors cursor-pointer bg-card/95 backdrop-blur-xl shadow-lg ${
                    selfRankNum === 1
                      ? "border-amber-500/50 hover:border-amber-500/80"
                      : selfRankNum === 2
                      ? "border-slate-400/50 hover:border-slate-300"
                      : "border-orange-400/50 hover:border-orange-400/80"
                  }`}
                >
                  <div className="flex flex-col items-center gap-1">
                    {selfRankNum === 1 ? (
                      <Crown size={20} className="text-amber-500 stroke-[2]" />
                    ) : (
                      <span
                        className={`text-xs font-mono font-bold tracking-[0.2em] ${
                          selfRankNum === 2 ? "text-muted-foreground" : "text-orange-400"
                        }`}
                      >
                        #{selfRankNum}
                      </span>
                    )}
                    <h3 className="text-lg sm:text-xl font-bold text-foreground">
                      {selfRankNum === 1
                        ? "You hold the crown"
                        : selfRankNum === 2
                        ? "Second to one"
                        : "Among the top three"}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      {selfRankNum === 1
                        ? `First place ${periodPhrase}`
                        : selfRankNum === 2
                        ? `Second place ${periodPhrase}`
                        : `Third place ${periodPhrase}`}
                    </p>
                    <span
                      className={`mt-1 text-4xl font-extrabold font-mono leading-none tabular-nums ${
                        selfRankNum === 1
                          ? "text-amber-500"
                          : selfRankNum === 2
                          ? "text-foreground"
                          : "text-orange-400"
                      }`}
                    >
                      {formatScore(currentUserEntry.disciplineScore)}
                    </span>
                    <span className="text-xs font-medium text-foreground mt-0.5">
                      {currentUserEntry.name}
                    </span>
                  </div>
                </button>
              ) : (
                /* Standing Bar (matching PDF pages 1, 3, 4 in native theme) */
                <button
                  type="button"
                  onClick={() => openTraderCard(currentUserEntry)}
                  className="w-full rounded-2xl border border-amber-500/35 bg-card/95 backdrop-blur-xl shadow-lg px-4 sm:px-5 py-3.5 text-left hover:border-amber-500/65 transition-colors cursor-pointer"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center justify-between sm:justify-start gap-3 min-w-0">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="hidden sm:block">
                          <PlanAvatarRing plan={currentUserEntry.tier} shape="circle">
                            <div
                              className="w-10 h-10 rounded-full overflow-hidden shrink-0 bg-secondary"
                              style={{ backgroundColor: getAvatarBg(currentUserEntry.avatarUrl) }}
                            >
                              <img
                                src={getAvatarUrl(currentUserEntry, currentUserEntry.name)}
                                alt={currentUserEntry.name}
                                className="w-full h-full object-cover"
                              />
                            </div>
                          </PlanAvatarRing>
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-foreground truncate">
                            {currentUserEntry.name}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            {selfRankNum ? `You · Rank #${selfRankNum}` : "You · Not ranked yet"}
                          </p>
                        </div>
                      </div>

                      {/* Mobile Score + Chevron */}
                      <div className="flex sm:hidden items-center gap-2.5 shrink-0">
                        <div className="text-right">
                          <span className="text-2xl font-extrabold font-mono leading-none text-amber-500 tabular-nums block">
                            {formatScore(currentUserEntry.disciplineScore)}
                          </span>
                          <span className="text-[10px] text-muted-foreground">Your score</span>
                        </div>
                        <span className="w-8 h-8 rounded-full border border-border bg-secondary/60 flex items-center justify-center text-muted-foreground">
                          <ChevronUp size={15} />
                        </span>
                      </div>
                    </div>

                    {/* Center Segmented Progress Bar (when unranked) */}
                    {!currentUserEntry.isEligible && (
                      <div className="flex-1 sm:max-w-[340px] space-y-1.5">
                        <p className="text-xs font-semibold text-foreground truncate">
                          {unrankedPrompt}
                        </p>
                        <div
                          className="grid gap-1.5"
                          style={{ gridTemplateColumns: `repeat(${totalSegments}, minmax(0, 1fr))` }}
                        >
                          {Array.from({ length: totalSegments }).map((_, i) => (
                            <span
                              key={i}
                              className={`h-1.5 rounded-full ${
                                i < filledSegments ? "bg-amber-500" : "bg-secondary"
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Desktop Score + Chevron */}
                    <div className="hidden sm:flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <span className="text-2xl font-extrabold font-mono leading-none text-amber-500 tabular-nums block">
                          {formatScore(currentUserEntry.disciplineScore)}
                        </span>
                        <span className="text-[10px] text-muted-foreground">Your score</span>
                      </div>
                      <span className="w-8 h-8 rounded-full border border-border bg-secondary/60 flex items-center justify-center text-muted-foreground">
                        <ChevronUp size={15} />
                      </span>
                    </div>
                  </div>
                </button>
              )}
            </div>
          )}
        </>
      )}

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
                    className="relative rounded-3xl max-w-lg w-full max-h-[90vh] overflow-hidden shadow-2xl p-3 sm:p-4 flex flex-col"
                  >
                    <div className="pointer-events-none absolute inset-0 z-0 rounded-3xl overflow-hidden">
                      <Grainient
                        colors={["#bfdbfe", "#60a5fa", "#2563eb"]}
                        speed={0.45}
                        flow={0.8}
                        scale={1}
                        grainAmount={0.07}
                        contrast={1.15}
                        saturation={1.0}
                        dpr={undefined}
                        style={{ width: "100%", height: "100%" }}
                        className="w-full h-full"
                      />
                    </div>

                    <div className="relative z-10 min-h-0 flex-1 overflow-y-auto rounded-[22px] border border-white/60 dark:border-white/15 bg-white/85 dark:bg-zinc-950/85 backdrop-blur-xl shadow-[0_12px_40px_rgba(15,23,42,0.12)] p-5 sm:p-6 space-y-5">
                      <div className="flex items-center justify-between gap-3">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/80 dark:bg-zinc-900/80 border border-black/10 dark:border-white/15 text-[11px] font-bold tracking-wide text-foreground">
                          <Trophy size={12} className="text-amber-500" />
                          <span>
                            {typeof selectedTrader.rank === "number"
                              ? `Community Rank #${selectedTrader.rank}`
                              : "Not ranked yet"}
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setSelectedTrader(null)}
                          className="p-2 rounded-xl bg-white/80 dark:bg-zinc-900/80 border border-black/10 dark:border-white/15 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                          aria-label="Close Profile"
                        >
                          <X size={16} />
                        </button>
                      </div>

                      <div className="flex flex-col items-center text-center gap-2">
                        <PlanAvatarRing plan={selectedTrader.tier} shape="rounded-2xl" className="shadow-sm">
                          <div
                            className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-card overflow-hidden flex items-center justify-center"
                            style={{ backgroundColor: getAvatarBg(selectedTrader.avatarUrl) }}
                          >
                            <img
                              src={getAvatarUrl(selectedTrader, selectedTrader.name)}
                              alt={selectedTrader.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        </PlanAvatarRing>
                        <div className="flex items-center gap-2 flex-wrap justify-center">
                          <h3 className="text-lg sm:text-xl font-bold text-foreground">
                            {selectedTrader.name}
                          </h3>
                          <PlanBadge plan={selectedTrader.tier} size="sm" />
                        </div>
                        <p className="text-xs text-muted-foreground">Community Trader · Unverified</p>
                      </div>

                      {/* 4 Core Tiles ONLY */}
                      <div className="grid grid-cols-2 gap-3 font-mono">
                        <div className="p-3.5 rounded-2xl border border-border/80 bg-secondary/35 space-y-1">
                          <span className="text-[10px] uppercase text-muted-foreground block font-sans font-semibold">
                            Community Rank
                          </span>
                          <span className="text-xl font-extrabold text-foreground block">
                            {typeof selectedTrader.rank === "number" ? `#${selectedTrader.rank}` : "—"}
                          </span>
                        </div>
                        <div className="p-3.5 rounded-2xl border border-border/80 bg-secondary/35 space-y-1">
                          <span className="text-[10px] uppercase text-muted-foreground block font-sans font-semibold">
                            Discipline Score
                          </span>
                          <span className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 block tabular-nums">
                            {formatScore(selectedTrader.disciplineScore)}
                            <span className="text-xs font-medium text-muted-foreground">/100</span>
                          </span>
                        </div>
                        <div className="p-3.5 rounded-2xl border border-border/80 bg-secondary/35 space-y-1">
                          <span className="text-[10px] uppercase text-muted-foreground block font-sans font-semibold">
                            Total Trades
                          </span>
                          <span className="text-xl font-extrabold text-foreground block tabular-nums">
                            {selectedTrader.totalTrades}
                          </span>
                        </div>
                        <div className="p-3.5 rounded-2xl border border-border/80 bg-secondary/35 space-y-1">
                          <span className="text-[10px] uppercase text-muted-foreground block font-sans font-semibold">
                            Active Days
                          </span>
                          <span className="text-xl font-extrabold text-foreground block tabular-nums">
                            {selectedTrader.activeDays ?? 0}
                          </span>
                        </div>
                      </div>

                      {/* Unlock Ranking Checklist (Self when unranked) */}
                      {isSelf && !selectedTrader.isEligible && (() => {
                        const checklist = [
                          { label: `Closed trades (${selectedTrader.totalTrades}/${minTradesReq})`, met: selectedTrader.totalTrades >= minTradesReq },
                          { label: `Active days (${selectedTrader.activeDays ?? 0}/${minDaysReq})`, met: (selectedTrader.activeDays ?? 0) >= minDaysReq },
                          { label: "Valid Discipline Score (> 0)", met: Number(selectedTrader.disciplineScore || 0) > 0 },
                          { label: "Public participation enabled", met: selectedTrader.leaderboardPrivacy !== "PRIVATE" },
                        ];
                        return (
                          <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-3.5 space-y-2.5">
                            <div className="flex items-center justify-between text-xs">
                              <span className="inline-flex items-center gap-1.5 font-bold text-foreground">
                                <Lock size={13} className="text-amber-500" />
                                Unlock Ranking
                              </span>
                              <span className="text-[10px] font-mono font-semibold text-amber-600 dark:text-amber-400 capitalize">
                                {periodPhrase}
                              </span>
                            </div>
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
                            {isViewerEssential ? (
                              <div className="rounded-xl border border-dashed border-amber-500/40 bg-amber-500/5 p-4 text-center space-y-2.5">
                                <Lock size={18} className="mx-auto text-amber-500" />
                                <p className="text-xs font-semibold text-foreground">
                                  Unlock Your Discipline Breakdown
                                </p>
                                <p className="text-[11px] text-muted-foreground leading-relaxed">
                                  Upgrade to Pro or Premium to see all 6 scoring pillars behind your rank.
                                </p>
                                <Link
                                  href="/pricing"
                                  onClick={() => setSelectedTrader(null)}
                                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-foreground text-background text-xs font-bold hover:opacity-90 transition-opacity"
                                >
                                  <span>Upgrade Plan</span>
                                  <ArrowRight size={12} />
                                </Link>
                              </div>
                            ) : breakdown.length > 0 ? (
                              breakdown.map((p) => (
                                <div key={p.key} className="space-y-1">
                                  <div className="flex items-center justify-between text-xs">
                                    <span className="font-medium text-foreground">{p.label}</span>
                                    <span className="font-bold font-mono text-foreground tabular-nums">
                                      {formatScore(p.score)}%
                                    </span>
                                  </div>
                                  <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
                                    <div
                                      className="h-full rounded-full transition-all duration-300"
                                      style={{
                                        width: `${Math.max(2, Math.min(100, p.score))}%`,
                                        backgroundColor: p.color || "#10b981",
                                      }}
                                    />
                                  </div>
                                </div>
                              ))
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
