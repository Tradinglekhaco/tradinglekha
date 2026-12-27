"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Target,
  AlertTriangle,
  PauseCircle,
  Brain,
  BookOpen,
  Flame,
  CheckCircle2,
  TrendingUp,
  ChevronDown,
  HelpCircle,
} from "lucide-react";
import { playSound } from "@/lib/sound";

export interface DisciplinePillar {
  key: string;
  label: string;
  weight: number;
  earned: number;
  score: number;
  desc: string;
  color: string;
}

export interface OverallDisciplineMetrics {
  score?: number;
  streakDays?: number;
  tier?: {
    label: string;
    className: string;
  };
  pillars?: DisciplinePillar[];
  [key: string]: unknown;
}

export interface UnifiedDisciplineHeroProps {
  metrics?: OverallDisciplineMetrics;
  score?: number;
  rawScore?: number;
  daysSinceLastTrade?: number;
  decayFactor?: number;
  tier?: {
    label: string;
    className: string;
  };
  timeframe?: string;
  timeframeLabel?: string;
  streakDays?: number;
  userRank?: number | null;
  pillars?: DisciplinePillar[];
  onSelectTab?: (tab: string) => void;
  selectedPillarKey?: string | null;
  onSelectPillar?: (key: string | null) => void;
  historySpanDays?: number;
}

const PILLAR_PALETTE: Record<
  string,
  { light: string; dark: string }
> = {
  strategy: { light: "#1F9D6B", dark: "#3DD598" },
  risk: { light: "#1C93BE", dark: "#45B8E8" },
  stopLoss: { light: "#D98200", dark: "#FFB547" },
  noOvertrading: { light: "#7B5CE0", dark: "#A58BFF" },
  psychology: { light: "#E0415B", dark: "#FF6B81" },
  journaling: { light: "#6C9F0E", dark: "#A8D83F" },
};

function getStatusBadge(pct: number): {
  label: string;
  tone: "pos" | "mid" | "neg";
} {
  if (pct >= 90) return { label: "Excellent", tone: "pos" };
  if (pct >= 80) return { label: "Strong", tone: "pos" };
  if (pct >= 70) return { label: "Solid", tone: "pos" };
  if (pct >= 40) return { label: "Fair", tone: "mid" };
  if (pct >= 15) return { label: "Low", tone: "neg" };
  return { label: "Critical", tone: "neg" };
}

function getScoreNumberClass(score: number): string {
  if (score >= 90) return "text-emerald-600 dark:text-emerald-400"; // 90-100: Excellent
  if (score >= 75) return "text-lime-600 dark:text-lime-400"; // 75-89: Good
  if (score >= 50) return "text-amber-600 dark:text-amber-400"; // 50-74: Needs Improvement
  return "text-red-600 dark:text-red-400"; // 0-49: Poor
}

function getTierTone(score: number): "pos" | "mid" | "neg" {
  if (score >= 70) return "pos";
  if (score >= 40) return "mid";
  return "neg";
}

function getToneClasses(tone: "pos" | "mid" | "neg") {
  switch (tone) {
    case "pos":
      return {
        pill: "bg-[#DFF3E9] text-[#0B6A46] dark:bg-[#12372A] dark:text-[#7CE8B8]",
        dot: "bg-[#0B6A46] dark:bg-[#7CE8B8]",
      };
    case "mid":
      return {
        pill: "bg-[#FFEFD3] text-[#854600] dark:bg-[#3A2B10] dark:text-[#FFC77A]",
        dot: "bg-[#854600] dark:bg-[#FFC77A]",
      };
    case "neg":
      return {
        pill: "bg-[#FCE4E4] text-[#A32A2A] dark:bg-[#3B1B20] dark:text-[#FF9DA8]",
        dot: "bg-[#A32A2A] dark:bg-[#FF9DA8]",
      };
  }
}

function AnimatedScoreValue({
  value,
  duration = 260,
}: {
  value: number;
  duration?: number;
}) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    let startTimestamp: number | null = null;
    const targetValue = Math.round(value * 10) / 10;
    let animationFrameId: number;

    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      const easeProgress = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(targetValue * easeProgress * 10) / 10);
      if (progress < 1) {
        animationFrameId = requestAnimationFrame(step);
      }
    };

    animationFrameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animationFrameId);
  }, [value, duration]);

  return <>{Number.isInteger(displayValue) ? displayValue : displayValue.toFixed(1)}</>;
}

export function UnifiedDisciplineHero({
  metrics,
  score: propScore,
  rawScore: propRawScore,
  daysSinceLastTrade: propDaysSinceLastTrade = 0,
  decayFactor: propDecayFactor = 1,
  tier: propTier,
  timeframe = "30d",
  timeframeLabel,
  streakDays: propStreak,
  pillars: propPillars,
  selectedPillarKey,
  onSelectPillar,
  historySpanDays,
}: UnifiedDisciplineHeroProps) {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [showScoreDetails, setShowScoreDetails] = useState(false);
  const dialRef = useRef<HTMLDivElement>(null);

  const score = Math.round((propScore ?? metrics?.score ?? 0) * 10) / 10;
  const formattedScore = Number.isInteger(score) ? String(score) : score.toFixed(1);
  const streakDays = propStreak ?? metrics?.streakDays ?? 0;
  const tier = propTier ??
    metrics?.tier ?? {
      label:
        score >= 85
          ? "Optimal"
          : score >= 70
          ? "Consistent"
          : score >= 45
          ? "Developing"
          : score > 0
          ? "Reactive"
          : "Unrated",
      className: "",
    };

  const effectivePillars: DisciplinePillar[] = useMemo(() => {
    const base =
      propPillars && propPillars.length === 6
        ? propPillars
        : metrics?.pillars && metrics.pillars.length === 6
        ? metrics.pillars
        : [
            {
              key: "strategy",
              label: "Daily Checklist",
              weight: 20,
              earned: 0,
              score: 0,
              desc: "Market analysis, entry conditions, risk calculated, stop loss planned & trading plan ready.",
              color: "#1F9D6B",
            },
            {
              key: "risk",
              label: "Risk Management",
              weight: 25,
              earned: 0,
              score: 0,
              desc: "Per-trade risk limit, daily loss limit, planned stop loss & position sizing.",
              color: "#1C93BE",
            },
            {
              key: "noOvertrading",
              label: "Trading Rules",
              weight: 20,
              earned: 0,
              score: 0,
              desc: "Max trade limit followed, valid playbook setups & unplanned trades avoided.",
              color: "#7B5CE0",
            },
            {
              key: "journaling",
              label: "Journaling Consistency",
              weight: 15,
              earned: 0,
              score: 0,
              desc: "Journal maintained on trading days with complete required trade details.",
              color: "#6C9F0E",
            },
            {
              key: "stopLoss",
              label: "Trade Review",
              weight: 10,
              earned: 0,
              score: 0,
              desc: "Daily plan & post-trade review: entry/exit reasons and lessons identified.",
              color: "#D98200",
            },
            {
              key: "psychology",
              label: "Commitment Tracking",
              weight: 10,
              earned: 0,
              score: 0,
              desc: "Predefined commitments, daily habits & weekly goals followed.",
              color: "#E0415B",
            },
          ];

    return base.map((p) => ({
      ...p,
      color: PILLAR_PALETTE[p.key]?.light || p.color || "#1F9D6B",
    }));
  }, [propPillars, metrics?.pillars]);

  const focusedKey = hoveredKey || selectedPillarKey || null;
  const activePillar =
    effectivePillars.find((p) => p.key === focusedKey) || null;

  // Compute weighted arc geometry on a 100-unit pathLength circle (gap = 3.98 units between caps)
  const segments = useMemo(() => {
    const totalWeight =
      effectivePillars.reduce((sum, p) => sum + (p.weight || 0), 0) || 100;
    let cursor = 0;

    return effectivePillars.map((pillar) => {
      const weightShare = ((pillar.weight || 0) / totalWeight) * 100;
      const trackLen = Math.max(1.2, weightShare - 3.98);
      const pct = Math.min(100, Math.max(0, Math.round(pillar.score)));
      const fillLen = Math.max(0.11, (trackLen * pct) / 100);
      const offset = -(cursor + 1.99);
      cursor += weightShare;

      return {
        pillar,
        pct,
        trackLen: Number(trackLen.toFixed(2)),
        fillLen: Number(fillLen.toFixed(2)),
        offset: Number(offset.toFixed(2)),
      };
    });
  }, [effectivePillars]);

  // Biggest gain available banner (requires real data + 30-day baseline, and only considers pillars with activity)
  const biggestOpportunity = useMemo(() => {
    const hasRealData =
      score > 0 || effectivePillars.some((p) => p.earned > 0);
    const has30DayBaseline =
      hasRealData && (historySpanDays === undefined || historySpanDays >= 30);

    // Only consider pillars where the user has actually earned > 0 pts (ignores unused/N/A 0-pt pillars)
    const activePillars = effectivePillars.filter((p) => p.earned > 0);
    let best = activePillars[0] || null;
    let maxAvail = -1;
    for (const p of activePillars) {
      const avail = Math.max(0, Math.round(p.weight - p.earned));
      if (avail > maxAvail) {
        maxAvail = avail;
        best = p;
      }
    }
    return {
      hasRealData,
      has30DayBaseline: has30DayBaseline && Boolean(best),
      daysRemaining:
        historySpanDays !== undefined
          ? Math.max(1, Math.ceil(30 - historySpanDays))
          : 30,
      pillar: best,
      ptsAvailable: Math.max(0, maxAvail),
    };
  }, [effectivePillars, score, historySpanDays]);

  const getPillarIcon = (key: string, size = 20) => {
    switch (key) {
      case "strategy":
        return <Target size={size} strokeWidth={1.8} />;
      case "risk":
        return <ShieldCheck size={size} strokeWidth={1.8} />;
      case "stopLoss":
        return <AlertTriangle size={size} strokeWidth={1.8} />;
      case "noOvertrading":
        return <PauseCircle size={size} strokeWidth={1.8} />;
      case "psychology":
        return <Brain size={size} strokeWidth={1.8} />;
      case "journaling":
        return <BookOpen size={size} strokeWidth={1.8} />;
      default:
        return <CheckCircle2 size={size} strokeWidth={1.8} />;
    }
  };

  const handlePillarClick = (key: string, scrollToDial = false) => {
    playSound("click");
    if (selectedPillarKey === key) {
      setHoveredKey(null);
      onSelectPillar?.(null);
    } else {
      setHoveredKey(key);
      onSelectPillar?.(key);
      if (scrollToDial && dialRef.current) {
        dialRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
  };

  const timeframeBadgeLabel = (() => {
    switch (timeframe) {
      case "today":
        return "Today";
      case "yesterday":
        return "Yesterday";
      case "week":
        return "This week";
      case "7d":
        return "Last 7 days";
      case "30d":
      case "month":
        return "Last 30 days";
      case "90d":
        return "Last 90 days";
      case "1y":
        return "Last 1 year";
      case "ytd":
        return "Year to date";
      case "all":
        return "All time";
      case "custom":
        return "Custom range";
      default:
        return timeframe;
    }
  })();

  const tierTone = getToneClasses(getTierTone(score));

  return (
    <section className="w-full rounded-[24px] sm:rounded-[32px] border border-[#E7E5DE] dark:border-[#262A31] bg-white dark:bg-[#14161A] text-[#15171C] dark:text-[#F2F3F5] p-3 sm:p-4 shadow-[0_1px_2px_rgba(16,18,24,0.04),0_12px_32px_rgba(16,18,24,0.06)] dark:shadow-none flex flex-col lg:flex-row gap-4 font-sans">
      {/* ===================================================================== */}
      {/* LEFT HERO: WEIGHTED EXECUTION SCORE RING                              */}
      {/* ===================================================================== */}
      <div className="w-full lg:w-[372px] xl:w-[388px] shrink-0 rounded-[20px] sm:rounded-[24px] bg-[#F6F5F1] dark:bg-[#1A1D22] p-4 sm:p-6 flex flex-col items-center gap-3 sm:gap-4">
        {/* Top Row */}
        <div className="w-full flex items-center justify-between gap-3">
          <h2 className="m-0 text-[17px] font-semibold tracking-[-0.01em]">
            Execution quality
          </h2>
          <Link
            href="/dashboard/support?section=discipline-score"
            title="Learn how Discipline Score, Psychology Tracker & Risk Calculator work"
            aria-label="Learn how Discipline Score works"
            className="w-7 h-7 rounded-full border border-[#E7E5DE] dark:border-[#262A31] bg-white dark:bg-[#14161A] flex items-center justify-center text-[#646972] dark:text-[#9AA1AB] hover:text-[#15171C] dark:hover:text-[#F2F3F5] hover:border-[#D3D0C7] dark:hover:border-[#363B44] transition-colors shrink-0"
          >
            <HelpCircle size={14} />
          </Link>
        </div>

        {/* Ring Dial + Center Readout */}
        <div className="flex-1 flex flex-col items-center justify-center gap-4 py-1">
          <div
            ref={dialRef}
            className="relative w-[228px] h-[228px] sm:w-[272px] sm:h-[272px] cursor-pointer select-none"
            onClick={() => {
              playSound("click");
              setHoveredKey(null);
              onSelectPillar?.(null);
            }}
            title="Tap a pillar or arc to inspect, or tap center to reset"
          >
            <svg
              viewBox="0 0 240 240"
              className="w-full h-full block"
              role="img"
              aria-label={`Execution quality ${score} out of 100, shown as six weighted arcs`}
            >
              {/* Outer dotted perimeter */}
              <circle
                cx="120"
                cy="120"
                r="116"
                pathLength={100}
                transform="rotate(-90 120 120)"
                className="fill-none stroke-[#D3D0C7] dark:stroke-[#363B44]"
                strokeWidth={2.4}
                strokeLinecap="round"
                strokeDasharray="0.01 0.99"
              />
              {/* 6 Weighted Arcs */}
              <g
                transform="rotate(-90 120 120)"
                fill="none"
                strokeWidth={18}
                strokeLinecap="round"
              >
                {segments.map((seg) => {
                  const isFocused = activePillar?.key === seg.pillar.key;
                  const dimmed = Boolean(activePillar) && !isFocused;
                  return (
                    <g
                      key={seg.pillar.key}
                      className="cursor-pointer transition-opacity duration-200"
                      style={{ opacity: dimmed ? 0.18 : 1 }}
                      onMouseEnter={() => setHoveredKey(seg.pillar.key)}
                      onMouseLeave={() => setHoveredKey(null)}
                      onClick={(e) => {
                        e.stopPropagation();
                        handlePillarClick(seg.pillar.key);
                      }}
                    >
                      <circle
                        cx="120"
                        cy="120"
                        r="96"
                        pathLength={100}
                        className="stroke-[#E4E2DA] dark:stroke-[#2A2E36]"
                        strokeDasharray={`${seg.trackLen} 200`}
                        strokeDashoffset={seg.offset}
                      />
                      <circle
                        cx="120"
                        cy="120"
                        r="96"
                        pathLength={100}
                        stroke={seg.pillar.color}
                        strokeDasharray={`${seg.fillLen} 200`}
                        strokeDashoffset={seg.offset}
                        className="transition-all duration-500 ease-out"
                      />
                    </g>
                  );
                })}
              </g>
            </svg>

            {/* Center: Total Score OR Active Pillar Breakdown */}
            {!activePillar ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-6">
                <span className="text-[12.5px] sm:text-[13px] font-semibold text-[#646972] dark:text-[#9AA1AB]">
                  Execution score
                </span>
                <span className={`my-1 text-[68px] sm:text-[84px] font-bold leading-none tracking-[-0.05em] tabular-nums ${getScoreNumberClass(score)}`}>
                  <AnimatedScoreValue value={score} />
                </span>
                <span className="text-[13.5px] sm:text-[14px] text-[#646972] dark:text-[#9AA1AB]">
                  out of 100
                </span>
              </div>
            ) : (
              (() => {
                const pct = Math.min(
                  100,
                  Math.max(0, Math.round(activePillar.score))
                );
                const status = getStatusBadge(pct);
                const statusClasses = getToneClasses(status.tone);
                return (
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-10 sm:px-11">
                    <span className="text-[11px] sm:text-[12.5px] font-semibold text-[#646972] dark:text-[#9AA1AB] leading-tight max-w-[120px] sm:max-w-[144px]">
                      {activePillar.label}
                    </span>
                    <span className={`my-0.5 sm:my-1 text-[38px] sm:text-[54px] font-bold leading-none tracking-[-0.04em] tabular-nums ${getScoreNumberClass(pct)}`}>
                      {pct}
                      <span className="ml-0.5 text-[17px] sm:text-[22px] tracking-normal text-[#646972] dark:text-[#9AA1AB]">
                        %
                      </span>
                    </span>
                    <span className="text-[12px] sm:text-[14px] font-semibold tabular-nums">
                      {Math.round(activePillar.earned)}{" "}
                      <span className="font-medium text-[#646972] dark:text-[#9AA1AB]">
                        / {activePillar.weight} pts
                      </span>
                    </span>
                    <span
                      className={`mt-1 sm:mt-1.5 px-2.5 py-0.5 rounded-full text-[10.5px] sm:text-[11.5px] font-semibold ${statusClasses.pill}`}
                    >
                      {status.label}
                    </span>
                  </div>
                );
              })()
            )}
          </div>

          {/* Tier & Streak Pills */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[13px] font-semibold ${tierTone.pill}`}
            >
              <span className={`w-[7px] h-[7px] rounded-full ${tierTone.dot}`} />
              <span>{tier.label}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white dark:bg-[#14161A] border border-[#E7E5DE] dark:border-[#262A31] text-[13px] font-semibold tabular-nums">
              <Flame size={15} className="text-[#D98200] dark:text-[#FFB547]" />
              <span>{streakDays} day streak</span>
            </span>
          </div>

          {timeframeLabel && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/25 text-[11.5px] font-medium text-foreground">
              <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
              <span className="text-muted-foreground">Period:</span>
              <span className="font-semibold">{timeframeLabel}</span>
            </div>
          )}
        </div>

        <p className="m-0 max-w-[290px] text-center text-[12.5px] leading-[1.45] text-[#646972] dark:text-[#9AA1AB]">
          Each arc is sized by its pillar&apos;s weight. The fill shows the points earned.
        </p>
      </div>

      {/* ===================================================================== */}
      {/* RIGHT PANEL: 6 WEIGHTED PILLARS + BIGGEST GAIN AVAILABLE              */}
      {/* ===================================================================== */}
      <div className="flex-1 min-w-0 flex flex-col justify-between gap-5 p-2 sm:p-3 lg:pl-2">
        <div className="space-y-4">
          {/* Header */}
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="m-0 text-[19px] sm:text-[20px] font-bold tracking-[-0.02em]">
                Weighted pillars
              </h2>
              <p className="mt-1 mb-0 text-[13px] sm:text-[13.5px] text-[#646972] dark:text-[#9AA1AB]">
                Hover or tap a pillar to inspect its breakdown.
              </p>
            </div>
            <div className="flex items-baseline gap-1.5 text-[13px] text-[#646972] dark:text-[#9AA1AB] whitespace-nowrap">
              <span>Earned</span>
              <span className={`text-[22px] font-bold tracking-[-0.02em] tabular-nums ${getScoreNumberClass(score)}`}>
                {formattedScore}
              </span>
              <span>/ 100 pts</span>
            </div>
          </div>

          {/* Mobile Compact List (< sm): Tap a row to inspect & scroll up to dial */}
          <div className="sm:hidden divide-y divide-[#E7E5DE] dark:divide-[#262A31] rounded-[18px] border border-[#E7E5DE] dark:border-[#262A31] bg-white dark:bg-[#14161A] overflow-hidden">
            {effectivePillars.map((pillar) => {
              const pct = Math.min(100, Math.max(0, Math.round(pillar.score)));
              const status = getStatusBadge(pct);
              const statusClasses = getToneClasses(status.tone);
              const isSelected = focusedKey === pillar.key;

              return (
                <button
                  key={`mob-${pillar.key}`}
                  type="button"
                  onClick={() => handlePillarClick(pillar.key, true)}
                  className="w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2.5 transition-colors cursor-pointer touch-manipulation"
                  style={{
                    backgroundColor: isSelected ? `${pillar.color}12` : undefined,
                  }}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-8 h-8 shrink-0 rounded-lg flex items-center justify-center"
                      style={{
                        color: pillar.color,
                        backgroundColor: `${pillar.color}20`,
                      }}
                    >
                      {getPillarIcon(pillar.key, 16)}
                    </span>
                    <span className="min-w-0 flex flex-col">
                      <span className="text-[13.5px] font-semibold leading-tight truncate">
                        {pillar.label}
                      </span>
                      <span className="text-[11px] text-[#646972] dark:text-[#9AA1AB] tabular-nums">
                        {pillar.weight}% · {Math.round(pillar.earned)}/{pillar.weight} pts
                      </span>
                    </span>
                  </span>

                  <span className="flex items-center gap-2 shrink-0">
                    <span className="text-[15px] font-bold tabular-nums">
                      {pct}%
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${statusClasses.pill}`}
                    >
                      {status.label}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          {/* Desktop/Tablet 2-Column Pillar Cards Grid */}
          <div className="hidden sm:grid sm:grid-cols-2 gap-3">
            {effectivePillars.map((pillar) => {
              const pct = Math.min(100, Math.max(0, Math.round(pillar.score)));
              const status = getStatusBadge(pct);
              const statusClasses = getToneClasses(status.tone);
              const isSelected = focusedKey === pillar.key;

              return (
                <button
                  key={pillar.key}
                  type="button"
                  onMouseEnter={() => setHoveredKey(pillar.key)}
                  onMouseLeave={() => setHoveredKey(null)}
                  onClick={() => handlePillarClick(pillar.key)}
                  className="w-full text-left cursor-pointer p-4 sm:px-[18px] sm:py-4 rounded-[20px] bg-white dark:bg-[#14161A] border border-[#E7E5DE] dark:border-[#262A31] transition-all duration-200 flex flex-col gap-3.5 focus:outline-none"
                  style={{
                    borderColor: isSelected ? pillar.color : undefined,
                    boxShadow: isSelected
                      ? `0 0 0 1px ${pillar.color}`
                      : undefined,
                  }}
                >
                  <span className="flex items-center gap-3 w-full">
                    <span
                      className="w-10 h-10 shrink-0 rounded-xl flex items-center justify-center"
                      style={{
                        color: pillar.color,
                        backgroundColor: `${pillar.color}22`,
                      }}
                    >
                      {getPillarIcon(pillar.key, 20)}
                    </span>

                    <span className="flex-1 min-w-0 flex flex-col gap-0.5">
                      <span className="text-[14.5px] sm:text-[15px] font-semibold leading-[1.25] truncate">
                        {pillar.label}
                      </span>
                      <span className="text-[12px] sm:text-[12.5px] text-[#646972] dark:text-[#9AA1AB] tabular-nums">
                        {pillar.weight}% weight · {Math.round(pillar.earned)} /{" "}
                        {pillar.weight} pts
                      </span>
                    </span>

                    <span className="flex flex-col items-end gap-1 shrink-0">
                      <span className="text-[22px] sm:text-[24px] font-bold leading-none tracking-[-0.02em] tabular-nums">
                        {pct}%
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] sm:text-[11.5px] font-semibold ${statusClasses.pill}`}
                      >
                        {status.label}
                      </span>
                    </span>
                  </span>

                  {/* Progress Bar */}
                  <span className="block w-full h-2 rounded-full bg-[#E4E2DA] dark:bg-[#2A2E36] overflow-hidden">
                    <span
                      className="block h-full rounded-full transition-all duration-500 ease-out"
                      style={{
                        width: `${Math.max(4, pct)}%`,
                        backgroundColor: pillar.color,
                      }}
                    />
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom Banner: Biggest Gain Available */}
        {biggestOpportunity.has30DayBaseline && biggestOpportunity.pillar ? (
          <button
            type="button"
            onClick={() => handlePillarClick(biggestOpportunity.pillar.key)}
            className="w-full text-left flex items-center gap-3.5 px-4 py-3.5 sm:px-[18px] rounded-[20px] bg-[#F6F5F1] dark:bg-[#1A1D22] border border-[#E7E5DE] dark:border-[#262A31] hover:border-[#D3D0C7] dark:hover:border-[#363B44] transition-colors cursor-pointer"
          >
            <span
              className="w-[38px] h-[38px] shrink-0 rounded-xl flex items-center justify-center"
              style={{
                color: biggestOpportunity.pillar.color,
                backgroundColor: `${biggestOpportunity.pillar.color}26`,
              }}
            >
              <TrendingUp size={19} strokeWidth={1.9} />
            </span>

            <span className="flex-1 min-w-0 flex flex-col gap-0.5">
              <span className="text-[12px] sm:text-[12.5px] text-[#646972] dark:text-[#9AA1AB]">
                Biggest gain available
              </span>
              <span className="text-[14.5px] sm:text-[15px] font-semibold truncate">
                {biggestOpportunity.ptsAvailable > 0
                  ? `${biggestOpportunity.pillar.label} (${Math.round(biggestOpportunity.pillar.earned)}/${biggestOpportunity.pillar.weight} pts)`
                  : "All active pillars maxed out"}
              </span>
            </span>

            <span className="flex items-baseline gap-1.5 whitespace-nowrap shrink-0">
              <span className="text-[12.5px] sm:text-[13px] text-[#646972] dark:text-[#9AA1AB]">
                Can gain
              </span>
              <span className="text-[20px] sm:text-[22px] font-bold tracking-[-0.02em] tabular-nums">
                +{biggestOpportunity.ptsAvailable}
              </span>
              <span className="text-[12.5px] sm:text-[13px] text-[#646972] dark:text-[#9AA1AB]">
                pts
              </span>
            </span>
          </button>
        ) : (
          <div className="w-full flex items-center gap-3.5 px-4 py-3.5 sm:px-[18px] rounded-[20px] bg-[#F6F5F1] dark:bg-[#1A1D22] border border-[#E7E5DE] dark:border-[#262A31]">
            <span className="w-[38px] h-[38px] shrink-0 rounded-xl flex items-center justify-center bg-[#E4E2DA] dark:bg-[#2A2E36] text-[#646972] dark:text-[#9AA1AB]">
              <TrendingUp size={19} strokeWidth={1.9} />
            </span>

            <span className="flex-1 min-w-0 flex flex-col gap-0.5">
              <span className="text-[12px] sm:text-[12.5px] text-[#646972] dark:text-[#9AA1AB]">
                Biggest gain available
              </span>
              <span className="text-[13.5px] sm:text-[14.5px] font-semibold">
                This will be available after next month
              </span>
            </span>

            <span className="text-[12px] font-semibold px-2.5 py-1 rounded-full bg-white dark:bg-[#14161A] border border-[#E7E5DE] dark:border-[#262A31] text-[#646972] dark:text-[#9AA1AB] whitespace-nowrap shrink-0">
              {biggestOpportunity.hasRealData
                ? `${biggestOpportunity.daysRemaining}d left (30d min)`
                : "Needs 30d data"}
            </span>
          </div>
        )}

        {/* Score Health, Degradation Reasons & Time-Based Rules */}
        {(() => {
          const decayPct = Math.round((1 - (propDecayFactor ?? 1)) * 100);
          const rawScore = propRawScore !== undefined ? Math.round(propRawScore * 10) / 10 : score;
          const pointLossFromDecay = Math.max(0, Math.round((rawScore - score) * 10) / 10);
          const weakestPillars = [...effectivePillars]
            .map((p) => ({
              ...p,
              lost: Math.max(0, Math.round((p.weight - p.earned) * 10) / 10),
            }))
            .filter((p) => p.lost > 0)
            .sort((a, b) => b.lost - a.lost)
            .slice(0, 3);

          return (
            <div className="rounded-[20px] bg-[#F6F5F1] dark:bg-[#1A1D22] border border-[#E7E5DE] dark:border-[#262A31] overflow-hidden">
              <button
                type="button"
                onClick={() => setShowScoreDetails((v) => !v)}
                className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-[#ECEAE2]/60 dark:hover:bg-[#22262C] transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      decayPct > 0 ? "bg-amber-500" : "bg-emerald-500"
                    }`}
                  />
                  <span className="text-[12.5px] sm:text-[13px] font-semibold truncate">
                    {decayPct > 0
                      ? `Inactivity decay active (-${decayPct}% · ${propDaysSinceLastTrade}d inactive)`
                      : "Why your score changed & how decay works"}
                  </span>
                </div>
                <ChevronDown
                  size={15}
                  className={`text-[#646972] dark:text-[#9AA1AB] shrink-0 transition-transform ${
                    showScoreDetails ? "rotate-180" : ""
                  }`}
                />
              </button>

              {showScoreDetails && (
                <div className="px-4 pb-4 pt-1 border-t border-[#E7E5DE] dark:border-[#262A31] space-y-3 text-[12px] text-[#646972] dark:text-[#9AA1AB]">
                  {/* Personal Score Degradation Breakdown */}
                  <div className="space-y-1.5">
                    <p className="font-semibold text-[#15171C] dark:text-[#F2F3F5]">
                      Personal Score Breakdown
                    </p>
                    {decayPct > 0 ? (
                      <p className="text-amber-700 dark:text-amber-400">
                        Your last trade was <strong>{propDaysSinceLastTrade} days ago</strong>, applying a{" "}
                        <strong>-{decayPct}%</strong> inactivity decay ({pointLossFromDecay} pts) to time-based{" "}
                        <strong>Journaling Consistency</strong> and <strong>Commitment Tracking</strong>.
                        Log a new disciplined trade to reset decay.
                      </p>
                    ) : (
                      <p>
                        No inactivity decay active ({propDaysSinceLastTrade <= 3 ? "within 3-day grace period" : "active"}).
                      </p>
                    )}

                    {weakestPillars.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {weakestPillars.map((wp) => (
                          <span
                            key={wp.key}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white dark:bg-[#14161A] border border-[#E7E5DE] dark:border-[#262A31] text-[11px]"
                          >
                            <span className="font-medium text-[#15171C] dark:text-[#F2F3F5]">
                              {wp.label}:
                            </span>
                            <span className="text-rose-600 dark:text-rose-400 font-semibold">
                              -{wp.lost} pts
                            </span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* How Rolling & Time-Based Decay Works */}
                  <div className="space-y-1 pt-2 border-t border-[#E7E5DE]/70 dark:border-[#262A31]">
                    <p className="font-semibold text-[#15171C] dark:text-[#F2F3F5]">
                      How Rolling 30-Day &amp; Time-Based Decay Work
                    </p>
                    <ul className="space-y-0.5 list-disc pl-4">
                      <li>
                        <strong>Days 1–3 inactive:</strong> 0% decay (grace period).
                      </li>
                      <li>
                        <strong>Days 4+ inactive:</strong> Time-based pillars (<strong>Journaling Consistency</strong> &amp; <strong>Commitment Tracking</strong>) decay <strong>1.5%/day</strong>.
                      </li>
                      <li>
                        <strong>60% Floor:</strong> Decay is capped at <strong>60%</strong> of your earned score so it never drops straight to 0.
                      </li>
                      <li>
                        <strong>Activity-Only:</strong> Computed strictly from daily habits (checklists, risk/SL limits, max 3 trades/day, daily plan reviews)—never profit or ₹/$ amounts.
                      </li>
                    </ul>
                  </div>
                </div>
              )}
            </div>
          );
        })()}
      </div>
    </section>
  );
}
