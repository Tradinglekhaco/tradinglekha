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
  Trophy,
  ArrowUpRight,
  Flame,
  CheckCircle2,
  Info,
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
  timeframe?: "30d" | "90d" | "1y";
  streakDays?: number;
  userRank?: number | null;
  pillars?: DisciplinePillar[];
  onSelectTab?: (tab: string) => void;
  selectedPillarKey?: string | null;
  onSelectPillar?: (key: string | null) => void;
}

function AnimatedScoreValue({ value, duration = 800 }: { value: number; duration?: number }) {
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
  const [cycleId, setCycleId] = useState(0);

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

    const animKey = hasFocus
      ? `active-${activePillar.key}-${pillar.key}`
      : `default-${cycleId}-${pillar.key}`;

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
      animKey,
      colorOpacity: hasFocus ? (isActive ? 1 : 0) : 1,
      strokeWidth: isActive ? 7.5 : strokeW,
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
    if (hoveredKey === key || selectedPillarKey === key) {
      setHoveredKey(null);
      if (onSelectPillar) onSelectPillar(null);
      setCycleId((c) => c + 1);
    } else {
      setHoveredKey(key);
      if (onSelectPillar) onSelectPillar(key);
    }
  };

  const handlePillarHoverLeave = () => {
    if (hoveredKey) {
      setHoveredKey(null);
      setCycleId((c) => c + 1);
    }
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-4 sm:p-6 shadow-xs relative overflow-hidden transition-all duration-300">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center relative z-10">
        {/* ========================================================================= */}
        {/* LEFT COLUMN: CONCENTRIC ACTIVITY DIAL & DISCIPLINE SCORE (5 COLS)         */}
        {/* ========================================================================= */}
        <div className="lg:col-span-5 flex flex-col items-center lg:items-start space-y-5 lg:border-r lg:border-border lg:pr-8">
          {/* Header Row */}
          <div className="w-full flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-muted-foreground">
                Execution Quality Dial
              </span>
            </div>
            <span className="text-[11px] font-mono text-muted-foreground px-2 py-0.5 rounded-full bg-secondary/60 border border-border">
              Last {timeframe === "30d" ? "30 days" : timeframe === "90d" ? "90 days" : "1 year"}
            </span>
          </div>

          {/* Activity Dial & Interactive Center Display */}
          <div className="w-full flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-5 sm:gap-6 py-1">
            {/* 6 Concentric Execution Rings with fluid sweep animations */}
            <div
              className="relative inline-flex items-center justify-center shrink-0 group select-none cursor-pointer"
              title={`Discipline Index: ${score}/100\nFormula Score = Strategy Adherence (25pts) + Risk Management (25pts) + Stop-Loss Discipline (15pts) + Anti-Overtrading (15pts) + Emotional Stability (10pts) + Execution Journaling (10pts)`}
              onClick={() => {
                playSound("click");
                setHoveredKey(null);
                if (onSelectPillar) onSelectPillar(null);
                setCycleId((c) => c + 1);
              }}
            >
              <svg
                viewBox={`0 0 ${dialSize} ${dialSize}`}
                className="w-[170px] h-[170px] sm:w-[204px] sm:h-[204px] -rotate-90 transform"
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
                    {/* Ring Colored Progress Arc - Sweeps smoothly from 0 to score */}
                    <motion.circle
                      key={ring.animKey}
                      cx={dialSize / 2}
                      cy={dialSize / 2}
                      r={ring.r}
                      stroke={ring.pillar.color}
                      strokeWidth={ring.strokeWidth}
                      strokeDasharray={ring.circ}
                      initial={{ strokeDashoffset: ring.circ, opacity: ring.colorOpacity }}
                      animate={{
                        strokeDashoffset: ring.isActive || !ring.hasFocus ? ring.offset : ring.circ,
                        opacity: ring.colorOpacity,
                        strokeWidth: ring.strokeWidth,
                      }}
                      transition={{
                        strokeDashoffset: {
                          duration: ring.isActive ? 0.85 : 0.95,
                          delay: !ring.hasFocus ? ring.idx * 0.055 : 0,
                          ease: [0.16, 1, 0.3, 1],
                        },
                        opacity: { duration: 0.2 },
                        strokeWidth: { duration: 0.2 },
                      }}
                      strokeLinecap="round"
                      fill="transparent"
                    />
                  </g>
                ))}
              </svg>

              {/* Dynamic Center Stage: Fluid, seamless transition between pillars with smooth animated counters */}
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-3 select-none pointer-events-none">
                <AnimatePresence mode="wait">
                  {activePillar ? (
                    <motion.div
                      key={`center-${activePillar.key}`}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ duration: 0.15 }}
                      className="flex flex-col items-center justify-center max-w-[100px] transition-all duration-150 ease-out"
                    >
                      <div
                        className="p-1 sm:p-1.5 rounded-lg mb-0.5 sm:mb-1 border border-border bg-secondary/60 shadow-2xs transition-colors duration-150"
                        style={{
                          color: activePillar.color,
                        }}
                      >
                        {getPillarIcon(activePillar.key, 14)}
                      </div>
                      <span className="text-xl sm:text-2xl font-black font-mono tracking-tight text-foreground leading-none tabular-nums transition-all duration-150">
                        <AnimatedScoreValue value={activePillar.score} duration={700} />%
                      </span>
                      <span className="text-[9px] font-mono font-semibold text-muted-foreground mt-0.5 truncate max-w-[90px] tabular-nums">
                        {activePillar.earned}/{activePillar.weight} pts
                      </span>
                    </motion.div>
                  ) : (
                    <motion.div
                      key={`center-overall-${cycleId}`}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ duration: 0.15 }}
                      className="flex flex-col items-center justify-center transition-all duration-150 ease-out"
                    >
                      <span className="text-2xl sm:text-3xl font-black font-mono tracking-tight text-foreground leading-none tabular-nums">
                        <AnimatedScoreValue value={score} duration={850} />
                      </span>
                      <span className="text-[9px] sm:text-[10px] font-mono font-bold text-muted-foreground mt-0.5 sm:mt-1 tabular-nums">
                        / 100
                      </span>
                      <span className="text-[9px] sm:text-[10px] font-mono tracking-wider uppercase font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                        {score >= 85 ? "Optimal" : score >= 70 ? "Consistent" : score >= 45 ? "Developing" : score > 0 ? "Reactive" : "Unrated"}
                      </span>
                    </motion.div>
                  )}
                </AnimatePresence>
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

              <p className="text-xs text-muted-foreground leading-relaxed max-w-xs">
                Formula-weighted discipline index calculated across your real closed trades.
              </p>

              {userRank && onSelectTab && (
                <button
                  type="button"
                  onClick={() => {
                    playSound("click");
                    onSelectTab("board");
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-mono text-muted-foreground hover:text-foreground transition-colors cursor-pointer group pt-1"
                >
                  <Trophy size={13} strokeWidth={1.75} className="text-amber-500" />
                  <span>Ranked #{userRank} on Community Board</span>
                  <ArrowUpRight
                    size={12}
                    strokeWidth={1.75}
                    className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"
                  />
                </button>
              )}
            </div>
          </div>

          {/* 6-Pillar Concentric Dial Legend - Clean 2 columns on mobile, 3 on sm+ screens */}
          <div className="w-full grid grid-cols-2 sm:grid-cols-3 gap-y-2 gap-x-2 text-[10px] sm:text-[11px] font-mono text-muted-foreground pt-3 border-t border-border">
            {effectivePillars.map((p) => {
              const isHov = hoveredKey === p.key || selectedPillarKey === p.key;
              return (
                <div
                  key={p.key}
                  onMouseEnter={() => setHoveredKey(p.key)}
                  onMouseLeave={handlePillarHoverLeave}
                  onClick={() => handlePillarClick(p.key)}
                  className={`flex items-center gap-1.5 cursor-pointer transition-colors p-1 rounded-md hover:bg-secondary/40 ${
                    isHov ? "text-foreground font-bold" : "hover:text-foreground"
                  }`}
                  title={`${p.label}: ${p.score}% (${p.earned}/${p.weight} pts)`}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0 transition-transform"
                    style={{ backgroundColor: p.color, transform: isHov ? "scale(1.35)" : "scale(1)" }}
                  />
                  <span className="truncate">{p.label.split(" ")[0]} ({p.weight}%)</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* ========================================================================= */}
        {/* RIGHT COLUMN: 6 WEIGHTED PARAMETERS INTERACTIVE MATRIX (7 COLS)           */}
        {/* ========================================================================= */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-2.5">
            <div>
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-muted-foreground">
                6 Weighted Execution Pillars
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono text-muted-foreground">
                Earned: <span className="font-bold text-foreground">{score}</span> / 100 points
              </span>
            </div>
          </div>

          {/* 6 Pillars Tactile Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {effectivePillars.map((p) => {
              const isSelected = selectedPillarKey === p.key;
              const isHovered = hoveredKey === p.key;
              const isPassing = p.score >= 75;
              const styles = getPillarColorStyles(p.key);

              return (
                <motion.div
                  key={p.key}
                  whileTap={{ scale: 0.98 }}
                  onMouseEnter={() => setHoveredKey(p.key)}
                  onMouseLeave={handlePillarHoverLeave}
                  onClick={() => handlePillarClick(p.key)}
                  className={`p-3 sm:p-3.5 rounded-xl border transition-colors duration-150 cursor-pointer select-none relative overflow-hidden shadow-2xs ${
                    isSelected
                      ? "ring-2 ring-emerald-500/30 border-emerald-500/40 bg-emerald-500/[0.04]"
                      : isHovered
                      ? "border-foreground/40 bg-card"
                      : "border-border bg-secondary/40 hover:bg-card hover:border-foreground/30"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {/* Icon Container with subtle color tint */}
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border ${styles.bg} ${styles.border} ${styles.text}`}
                      >
                        {getPillarIcon(p.key, 14)}
                      </div>

                      <div className="min-w-0">
                        <span className="text-xs font-bold text-foreground block truncate">
                          {p.label}
                        </span>
                        <span className="text-[10px] font-mono text-muted-foreground">
                          {p.weight}% max weight
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col items-end shrink-0">
                      <span className="text-xs font-mono font-bold text-foreground">
                        {p.earned}/{p.weight} pts
                      </span>
                      <span
                        className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border ${
                          isPassing
                            ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20"
                            : "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20"
                        }`}
                      >
                        {p.score}%
                      </span>
                    </div>
                  </div>

                  {/* Clean Animated Progress Bar Track */}
                  <div className="h-1.5 w-full bg-neutral-200/80 dark:bg-white/[0.08] rounded-full overflow-hidden">
                    <motion.div
                      className="h-full rounded-full"
                      style={{
                        backgroundColor: p.color,
                        width: `${Math.min(100, Math.max(0, p.score))}%`,
                      }}
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(100, Math.max(0, p.score))}%` }}
                      transition={{ type: "spring", stiffness: 300, damping: 28 }}
                    />
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Active Pillar Explanation & Filter Tip */}
          <div className="min-h-[42px] p-3 rounded-xl bg-secondary/40 border border-border flex items-center justify-between gap-3 text-xs text-foreground">
            <div className="flex items-center gap-2 text-muted-foreground min-w-0">
              <div className="w-5 h-5 rounded-md bg-card border border-border flex items-center justify-center shrink-0 text-foreground shadow-2xs">
                <Info size={12} strokeWidth={1.75} />
              </div>
              <span className="truncate">
                {activePillar
                  ? `${activePillar.label} (${activePillar.weight} pts): ${activePillar.desc}`
                  : "Hover over any ring or click a pillar to highlight score telemetry and filter trade audits."}
              </span>
            </div>

            {selectedPillarKey && (
              <button
                type="button"
                onClick={() => {
                  playSound("click");
                  onSelectPillar?.(null);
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
