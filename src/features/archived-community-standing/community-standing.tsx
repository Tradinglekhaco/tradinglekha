"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Lock,
  Trophy,
} from "lucide-react";
import { MobileCarousel } from "@/components/mobile/mobile-selectors";
import { playSound } from "@/lib/sound";

export type LeaderboardMode = "weekly" | "allTime";

export interface CommunityStandingProps {
  weeklyData?: any;
  userWeekly?: any;
  userDisc?: any;
  spotlight?: any;
  isWeeklyLoading?: boolean;
  selectedWeek: Date;
  onPrevWeek?: () => void;
  onNextWeek?: () => void;
  onCurrentWeek?: () => void;
  formatWeekRangeLabel?: (d: Date) => string;
  data?: any;
}

export function ArchivedCommunityStanding({
  weeklyData,
  userWeekly,
  userDisc,
  spotlight,
  isWeeklyLoading,
  selectedWeek,
  onPrevWeek,
  onNextWeek,
  onCurrentWeek,
  formatWeekRangeLabel,
  data,
}: CommunityStandingProps) {
  const [leaderboardMode, setLeaderboardMode] = useState<LeaderboardMode>("weekly");

  return (
    <div className="space-y-6">
      {/* Top Weekly Navigation Banner */}
      <div className="p-4 rounded-2xl border border-border bg-card flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-2">
          <Calendar size={15} strokeWidth={1.75} className="text-foreground shrink-0" />
          <span className="text-xs font-mono font-bold text-foreground">
            {weeklyData?.weekLabel || (formatWeekRangeLabel ? formatWeekRangeLabel(selectedWeek) : "")}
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
            onClick={onPrevWeek}
            className="p-1.5 rounded-lg border border-border bg-secondary/60 hover:bg-secondary dark:hover:bg-[#202220] hover:border-foreground/20 text-foreground transition-all cursor-pointer active:scale-95 shadow-2xs"
            title="Previous Week"
          >
            <ChevronLeft size={14} strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={onCurrentWeek}
            className="px-2.5 py-1 rounded-lg border border-border bg-secondary/60 hover:bg-secondary dark:hover:bg-[#202220] hover:border-foreground/20 text-xs font-mono font-semibold text-foreground transition-all cursor-pointer active:scale-95 shadow-2xs"
          >
            Current Week
          </button>
          <button
            type="button"
            onClick={onNextWeek}
            className="p-1.5 rounded-lg border border-border bg-secondary/60 hover:bg-secondary dark:hover:bg-[#202220] hover:border-foreground/20 text-foreground transition-all cursor-pointer active:scale-95 shadow-2xs"
            title="Next Week"
          >
            <ChevronRight size={14} strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {/* Current User Discipline Standing Card */}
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

          {!isWeeklyLoading && (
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

      {/* Disciplined Trader of the Week */}
      {spotlight && (
        <div className="p-5 sm:p-6 rounded-2xl border border-amber-500/30 bg-card shadow-xs relative overflow-hidden group">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 relative z-10">
            <div className="flex items-start sm:items-center gap-4 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-secondary border border-border text-foreground flex items-center justify-center shrink-0 font-bold text-base shadow-2xs">
                {spotlight.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={spotlight.avatarUrl} alt="" className="w-full h-full rounded-2xl object-cover" />
                ) : (
                  spotlight.name?.charAt(0).toUpperCase()
                )}
              </div>
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-base sm:text-lg font-extrabold text-foreground tracking-tight truncate">
                    {spotlight.name}
                  </span>
                </div>
                <div className="text-xs text-muted-foreground">
                  {spotlight.tradesCount} trades · {spotlight.winRate}% win rate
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
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
