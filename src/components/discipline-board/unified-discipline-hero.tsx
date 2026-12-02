"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShieldCheck,
  Target,
  AlertTriangle,
  PauseCircle,
  Brain,
  BookOpen,
  ArrowUpRight,
  Flame,
  CheckCircle2,
  Info,
  ChevronDown,
  ChevronUp,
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
  tier?: {
    label: string;
    className: string;
  };
  timeframe?: string;
  streakDays?: number;
  userRank?: number | null;
  pillars?: DisciplinePillar[];
  onSelectTab?: (tab: string) => void;
  selectedPillarKey?: string | null;
  onSelectPillar?: (key: string | null) => void;
}

function AnimatedScoreValue({ value, duration = 140 }: { value: number; duration?: number }) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    let startTimestamp: number | null = null;
    const startValue = 0;
    const targetValue = Math.round(value);
    let animationFrameId: number;

    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      const easeProgress = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(startValue + (targetValue - startValue) * easeProgress);
      setDisplayValue(current);

      if (progress < 1) {
        animationFrameId = requestAnimationFrame(step);
      }
    };

    animationFrameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animationFrameId);
  }, [value, duration]);

  return <>{displayValue}</>;
}

export function UnifiedDisciplineHero({
  metrics,
  score: propScore,
  tier: propTier,
  timeframe = "30d",
  streakDays: propStreak,
  userRank,
  pillars: propPillars,
  onSelectTab,
  selectedPillarKey,
  onSelectPillar,
}: UnifiedDisciplineHeroProps) {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [clickPulse, setClickPulse] = useState<{ key: string | null; count: number }>({ key: null, count: 0 });
  const [showAllPillars, setShowAllPillars] = useState(false);

  const score = propScore ?? metrics?.score ?? 0;
  const streakDays = propStreak ?? metrics?.streakDays ?? 0;
  const tier = propTier ?? metrics?.tier ?? {
    label: score >= 85 ? "Optimal" : score >= 70 ? "Consistent" : score >= 45 ? "Developing" : score > 0 ? "Reactive" : "Unrated",
    className: score > 0 ? "text-emerald-700 dark:text-emerald-400 border-emerald-500/20 bg-emerald-500/10" : "text-muted-foreground border-border bg-secondary/20",
  };

  // Fallback defaults matching institutional client weights (100 total)
  const effectivePillars: DisciplinePillar[] =
    propPillars && propPillars.length === 6
      ? propPillars
      : metrics?.pillars && metrics.pillars.length === 6
      ? metrics.pillars
      : [
          {
            key: "strategy",
            label: "Strategy Adherence",
            weight: 25,
            earned: 0,
            score: 0,
            desc: "Trades matched configured playbook setup triggers and volume confirmations.",
            color: "#10b981", // Emerald
          },
          {
            key: "risk",
            label: "Risk Management",
            weight: 25,
            earned: 0,
            score: 0,
            desc: "Losses strictly kept within planned dollar risk and position sizing limits.",
            color: "#06b6d4", // Cyan
          },
          {
            key: "stopLoss",
            label: "Stop-Loss Discipline",
            weight: 15,
            earned: 0,
            score: 0,
            desc: "Hard stop-loss defined prior to market entry on 100% of orders.",
            color: "#f59e0b", // Amber
          },
          {
            key: "noOvertrading",
            label: "No Overtrading",
            weight: 15,
            earned: 0,
            score: 0,
            desc: "Daily trade limits respected without compulsive session churn (<= 3/day).",
            color: "#8b5cf6", // Purple/Violet
          },
          {
            key: "psychology",
            label: "Psychology Management",
            weight: 10,
            earned: 0,
            score: 0,
            desc: "Execution free of FOMO, anger, revenge tilt, or impatient chasing.",
            color: "#f43f5e", // Rose
          },
          {
            key: "journaling",
            label: "Trade Journaling",
            weight: 10,
            earned: 0,
            score: 0,
            desc: "Positive reflection, mistakes, and market conditions documented.",
            color: "#84cc16", // Lime
          },
        ];

  const activePillar =
    effectivePillars.find((p) => p.key === (hoveredKey || selectedPillarKey)) || null;

  // 6 Concentric Activity Rings (1-to-1 mapping to all 6 execution pillars)
  const dialSize = 204;
  const strokeW = 5.5;
  const ringStep = 9;
  const startRadius = 90;

  const rings = effectivePillars.map((pillar, idx) => {
    const r = startRadius - idx * ringStep;
    const circ = 2 * Math.PI * r;
    const pct = Math.min(100, Math.max(0, pillar.score));
    const offset = circ - (pct / 100) * circ;
    const isActive = activePillar?.key === pillar.key;
    const isHovered = hoveredKey === pillar.key;
    const hasFocus = !!activePillar;

    return {
      pillar,
      idx,
      r,
      circ,
      offset,
      pct,
      isActive,
      isHovered,
      hasFocus,
      animKey: pillar.key,
      colorOpacity: hasFocus ? (isActive ? 1 : 0) : 1,
      strokeWidth: isActive ? 8 : strokeW,
    };
  });

  const getPillarIcon = (key: string, size = 15) => {
    switch (key) {
      case "strategy":
        return <Target size={size} strokeWidth={1.75} />;
      case "risk":
        return <ShieldCheck size={size} strokeWidth={1.75} />;
      case "stopLoss":
        return <AlertTriangle size={size} strokeWidth={1.75} />;
      case "noOvertrading":
        return <PauseCircle size={size} strokeWidth={1.75} />;
      case "psychology":
        return <Brain size={size} strokeWidth={1.75} />;
      case "journaling":
        return <BookOpen size={size} strokeWidth={1.75} />;
      default:
        return <CheckCircle2 size={size} strokeWidth={1.75} />;
    }
  };

  const getPillarColorStyles = (key: string) => {
    switch (key) {
      case "strategy":
        return {
          text: "text-emerald-700 dark:text-emerald-400",
          bg: "bg-emerald-500/10",
          border: "border-emerald-500/20",
          ringColor: "#10b981",
        };
      case "risk":
        return {
          text: "text-cyan-700 dark:text-cyan-400",
          bg: "bg-cyan-500/10",
          border: "border-cyan-500/20",
          ringColor: "#06b6d4",
        };
      case "stopLoss":
        return {
          text: "text-amber-700 dark:text-amber-400",
          bg: "bg-amber-500/10",
          border: "border-amber-500/20",
          ringColor: "#f59e0b",
        };
      case "noOvertrading":
        return {
          text: "text-violet-700 dark:text-violet-400",
          bg: "bg-violet-500/10",
          border: "border-violet-500/20",
          ringColor: "#8b5cf6",
        };
      case "psychology":
        return {
          text: "text-rose-700 dark:text-rose-400",
          bg: "bg-rose-500/10",
          border: "border-rose-500/20",
          ringColor: "#f43f5e",
        };
      case "journaling":
        return {
          text: "text-lime-700 dark:text-lime-400",
          bg: "bg-lime-500/10",
          border: "border-lime-500/20",
          ringColor: "#84cc16",
        };
      default:
        return {
          text: "text-emerald-700 dark:text-emerald-400",
          bg: "bg-emerald-500/10",
          border: "border-emerald-500/20",
          ringColor: "#10b981",
        };
    }
  };

  const handlePillarClick = (key: string) => {
    playSound("click");
    if (selectedPillarKey === key) {
      setHoveredKey(null);
      if (onSelectPillar) onSelectPillar(null);
      setClickPulse((prev) => ({ key: null, count: prev.count + 1 }));
    } else {
      setHoveredKey(key);
      if (onSelectPillar) onSelectPillar(key);
      setClickPulse((prev) => ({ key, count: prev.count + 1 }));
    }
  };

  const handlePillarHoverLeave = () => {
    if (hoveredKey) {
      setHoveredKey(null);
    }
  };

  const timeframeBadgeLabel = (() => {
    switch (timeframe) {
      case "today": return "Today";
      case "7d":
      case "week": return "Last 7 days";
      case "30d":
      case "month": return "Last 30 days";
      case "90d": return "Last 90 days";
      case "1y": return "Last 1 year";
      case "ytd": return "Year to date";
      case "all": return "All time";
      case "custom": return "Custom range";
      default: return timeframe;
    }
  })();

  return (
    <div className="rounded-2xl border border-border bg-card p-3.5 sm:p-5 shadow-xs relative overflow-hidden transition-all duration-300">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-center relative z-10">
        {/* ========================================================================= */}
        {/* LEFT COLUMN: CONCENTRIC ACTIVITY DIAL & DISCIPLINE SCORE (5 COLS)         */}
        {/* ========================================================================= */}
        <div className="lg:col-span-5 flex flex-col items-center lg:items-start space-y-3 lg:border-r lg:border-border lg:pr-6">
          {/* Header Row */}
          <div className="w-full flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-muted-foreground">
                Execution Quality Dial
              </span>
            </div>
            <span className="text-[11px] font-mono text-muted-foreground px-2 py-0.5 rounded-full bg-secondary/60 border border-border">
              {timeframeBadgeLabel}
            </span>
          </div>

          {/* Activity Dial & Interactive Center Display */}
          <div className="w-full flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 py-0">
            {/* 6 Concentric Execution Rings with fluid sweep animations */}
            <div
              className="relative inline-flex items-center justify-center shrink-0 group select-none cursor-pointer"
              title={`Discipline Index: ${score}/100\nFormula Score = Strategy Adherence (25pts) + Risk Management (25pts) + Stop-Loss Discipline (15pts) + Anti-Overtrading (15pts) + Emotional Stability (10pts) + Execution Journaling (10pts)`}
              onClick={() => {
                playSound("click");
                setHoveredKey(null);
                if (onSelectPillar) onSelectPillar(null);
                setClickPulse((prev) => ({ key: null, count: prev.count + 1 }));
              }}
            >
              <svg
                viewBox={`0 0 ${dialSize} ${dialSize}`}
                className="w-[148px] h-[148px] sm:w-[176px] sm:h-[176px] -rotate-90 transform"
              >
                {rings.map((ring) => (
                  <g
                    key={ring.pillar.key}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredKey(ring.pillar.key)}
                    onMouseLeave={handlePillarHoverLeave}
                    onClick={(e) => {
                      e.stopPropagation();
                      handlePillarClick(ring.pillar.key);
                    }}
                  >
                    {/* Ring Background Track - ALWAYS VISIBLE */}
                    <circle
                      cx={dialSize / 2}
                      cy={dialSize / 2}
                      r={ring.r}
                      className="stroke-neutral-200/80 dark:stroke-white/[0.08]"
                      strokeWidth={ring.strokeWidth}
                      fill="transparent"
                    />
                    {/* Ring Colored Progress Arc - Progressive sweep from 0 on click */}
                    <motion.circle
                      key={
                        clickPulse.count > 0 &&
                        (clickPulse.key === null || clickPulse.key === ring.pillar.key)
                          ? `${ring.pillar.key}-${clickPulse.count}`
                          : ring.pillar.key
                      }
                      cx={dialSize / 2}
                      cy={dialSize / 2}
                      r={ring.r}
                      stroke={ring.pillar.color}
                      strokeWidth={ring.strokeWidth}
                      strokeDasharray={ring.circ}
                      initial={{ strokeDashoffset: ring.circ, opacity: 1 }}
                      animate={{
                        strokeDashoffset: ring.offset,
                        opacity: ring.hasFocus ? (ring.isActive ? 1 : 0.14) : 1,
                        strokeWidth: ring.strokeWidth,
                      }}
                      transition={{
                        duration: 0.18,
                        ease: "easeOut",
                      }}
                      strokeLinecap="round"
                      fill="transparent"
                    />
                  </g>
                ))}
              </svg>

              {/* Dynamic Center Stage: Instant zero-lag transition between pillars */}
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-3 select-none pointer-events-none">
                {activePillar ? (
                  <div
                    key={`center-${activePillar.key}`}
                    className="flex flex-col items-center justify-center max-w-[100px] transition-all duration-75 ease-out"
                  >
                    <div
                      className="p-1 sm:p-1.5 rounded-lg mb-0.5 sm:mb-1 border border-border bg-secondary/60 shadow-2xs"
                      style={{
                        color: activePillar.color,
                      }}
                    >
                      {getPillarIcon(activePillar.key, 14)}
                    </div>
                    <span className="text-xl sm:text-2xl font-black font-mono tracking-tight text-foreground leading-none tabular-nums">
                      {Math.round(activePillar.score)}%
                    </span>
                    <span className="text-[9px] font-mono font-semibold text-muted-foreground mt-0.5 truncate max-w-[90px] tabular-nums">
                      {activePillar.earned}/{activePillar.weight} pts
                    </span>
                  </div>
                ) : (
                  <div
                    className="flex flex-col items-center justify-center transition-all duration-75 ease-out"
                  >
                    <span className="text-2xl sm:text-3xl font-black font-mono tracking-tight text-foreground leading-none tabular-nums">
                      {Math.round(score)}
                    </span>
                    <span className="text-[9px] sm:text-[10px] font-mono font-bold text-muted-foreground mt-0.5 tabular-nums">
                      / 100
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Score Meta, Streak & Badges */}
            <div className="space-y-2.5 text-center sm:text-left min-w-0">
              <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold border ${tier.className}`}
                >
                  {tier.label}
                </span>

                <span className="text-xs font-mono font-bold text-amber-700 dark:text-[#fbbf24] inline-flex items-center gap-1 bg-amber-500/10 px-2.5 py-1 rounded-full border border-amber-500/20">
                  <Flame size={13} strokeWidth={1.75} className="text-amber-500" /> {streakDays}d streak
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* RIGHT COLUMN: 6 WEIGHTED PARAMETERS INTERACTIVE MATRIX (7 COLS)           */}
        {/* ========================================================================= */}
        <div className="lg:col-span-7 space-y-2">
          <div className="flex items-center justify-between border-b border-border pb-2">
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-muted-foreground">
              6 Weighted Execution Pillars
            </h3>
            <div className="flex items-center gap-2.5">
              <span className="text-[11px] font-mono text-muted-foreground">
                Earned: <span className="font-bold text-foreground">{score}</span> / 100 pts
              </span>
              <button
                type="button"
                onClick={() => {
                  playSound("click");
                  setShowAllPillars((prev) => !prev);
                }}
                className="md:hidden inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-secondary hover:bg-secondary/80 text-foreground border border-border transition-colors cursor-pointer"
              >
                {showAllPillars ? (
                  <>Show less <ChevronUp size={13} strokeWidth={2} /></>
                ) : (
                  <>Show more <ChevronDown size={13} strokeWidth={2} /></>
                )}
              </button>
            </div>
          </div>

          {/* Mobile: Either compact pills (collapsed) OR detailed cards (expanded) — never both */}
          <div className="md:hidden">
            {!showAllPillars ? (
              <div className="flex flex-wrap items-center gap-1.5">
                {effectivePillars.map((p) => {
                  const isSelected = selectedPillarKey === p.key;
                  const isHovered = hoveredKey === p.key;
                  const shortLabel =
                    p.key === "stopLoss"
                      ? "Stop-loss"
                      : p.key === "noOvertrading"
                      ? "No overtrading"
                      : p.key === "journaling"
                      ? "Journaling"
                      : p.label.split(" ")[0];
                  return (
                    <button
                      key={p.key}
                      type="button"
                      onClick={() => handlePillarClick(p.key)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-mono transition-colors cursor-pointer select-none ${
                        isSelected
                          ? "ring-2 ring-emerald-500/30 border-emerald-500/40 bg-emerald-500/10 text-foreground font-bold"
                          : isHovered
                          ? "border-foreground/40 bg-card text-foreground"
                          : "border-border bg-secondary/40 hover:bg-card text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: p.color }}
                      />
                      <span>
                        {shortLabel}{" "}
                        <span className="font-bold text-foreground">{p.weight}%</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                {effectivePillars.map((p) => {
                  const isSelected = selectedPillarKey === p.key;
                  const isPassing = p.score >= 75;
                  const styles = getPillarColorStyles(p.key);
                  return (
                    <div
                      key={p.key}
                      onClick={() => handlePillarClick(p.key)}
                      className={`p-3 rounded-xl border transition-colors duration-150 cursor-pointer select-none relative overflow-hidden shadow-2xs ${
                        isSelected
                          ? "ring-2 ring-emerald-500/30 border-emerald-500/40 bg-emerald-500/[0.04]"
                          : "border-border bg-secondary/40 hover:bg-card hover:border-foreground/30"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border ${styles.bg} ${styles.border} ${styles.text}`}>
                            {getPillarIcon(p.key, 14)}
                          </div>
                          <div className="min-w-0">
                            <span className="text-xs font-bold text-foreground block truncate">{p.label}</span>
                            <span className="text-[10px] font-mono text-muted-foreground">{p.weight}% max weight</span>
                          </div>
                        </div>
                        <div className="flex flex-col items-end shrink-0">
                          <span className="text-xs font-mono font-bold text-foreground">{p.earned}/{p.weight} pts</span>
                          <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border ${isPassing ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20" : "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20"}`}>
                            {p.score}%
                          </span>
                        </div>
                      </div>
                      <div className="h-1.5 w-full bg-neutral-200/80 dark:bg-white/[0.08] rounded-full overflow-hidden">
                        <div className="h-full rounded-full transition-all duration-300" style={{ backgroundColor: p.color, width: `${Math.min(100, Math.max(0, p.score))}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Desktop: Apple Health / Samsung Health style metric tiles */}
          <div className="hidden md:grid md:grid-cols-2 gap-2 pt-0.5">
            {effectivePillars.map((p) => {
              const isSelected = selectedPillarKey === p.key;
              const isHovered = hoveredKey === p.key;
              const styles = getPillarColorStyles(p.key);
              const pct = Math.min(100, Math.max(0, p.score));

              return (
                <div
                  key={p.key}
                  onMouseEnter={() => setHoveredKey(p.key)}
                  onMouseLeave={handlePillarHoverLeave}
                  onClick={() => handlePillarClick(p.key)}
                  className={`p-2.5 rounded-xl border transition-colors duration-150 cursor-pointer select-none relative overflow-hidden ${
                    isSelected
                      ? "ring-2 ring-emerald-500/30 border-emerald-500/40 bg-emerald-500/[0.05] shadow-sm"
                      : isHovered
                      ? "border-foreground/30 bg-card shadow-xs"
                      : "border-border/80 bg-secondary/35 hover:bg-card"
                  }`}
                >
                  {/* Top row: Icon + Title + Score % */}
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${styles.bg} ${styles.text}`}
                      >
                        {getPillarIcon(p.key, 13)}
                      </span>
                      <div className="min-w-0">
                        <span className="text-xs font-bold text-foreground block truncate leading-tight">
                          {p.label}
                        </span>
                        <span className="text-[10px] font-mono text-muted-foreground">
                          Weight {p.weight}%
                        </span>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span
                        className="text-xs font-black font-mono tabular-nums leading-none block"
                        style={{ color: p.color }}
                      >
                        {pct}%
                      </span>
                      <span className="text-[10px] font-mono text-muted-foreground tabular-nums">
                        {p.earned}/{p.weight} pts
                      </span>
                    </div>
                  </div>

                  {/* Apple Health style rounded progress track */}
                  <div className="h-1.5 w-full bg-neutral-200/80 dark:bg-white/[0.08] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        backgroundColor: p.color,
                        width: `${pct}%`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Stable-Height Active Pillar Info Bar (prevents hover jitter when nothing is selected) */}
          <div className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-secondary/40 border border-border flex items-center justify-between gap-3 text-xs text-foreground">
            <div className="flex items-center gap-2 text-muted-foreground min-w-0">
              <div className="w-5 h-5 rounded-md bg-card border border-border flex items-center justify-center shrink-0 text-foreground shadow-2xs">
                <Info size={12} strokeWidth={1.75} />
              </div>
              {activePillar ? (
                <span className="truncate font-medium text-foreground">
                  {activePillar.label}: {activePillar.earned}/{activePillar.weight} pts ({activePillar.score}%)
                </span>
              ) : (
                <span className="truncate text-muted-foreground">
                  Hover or tap any pillar to inspect its breakdown and filter guardrails.
                </span>
              )}
            </div>

            {selectedPillarKey && (
              <button
                type="button"
                onClick={() => {
                  playSound("click");
                  onSelectPillar?.(null);
                  setClickPulse((prev) => ({ key: null, count: prev.count + 1 }));
                }}
                className="text-[11px] font-mono text-muted-foreground hover:text-foreground underline shrink-0 cursor-pointer font-bold"
              >
                Clear filter
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
