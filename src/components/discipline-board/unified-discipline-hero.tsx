"use client";

import React, { useState } from "react";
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

interface UnifiedDisciplineHeroProps {
  score: number;
  tier: {
    label: string;
    className: string;
  };
  timeframe: "30d" | "90d" | "1y";
  streakDays?: number;
  userRank?: number | null;
  pillars: DisciplinePillar[];
  onSelectTab?: (tab: string) => void;
  selectedPillarKey?: string | null;
  onSelectPillar?: (key: string | null) => void;
}

export function UnifiedDisciplineHero({
  score,
  tier,
  timeframe,
  streakDays = 7,
  userRank,
  pillars,
  onSelectTab,
  selectedPillarKey,
  onSelectPillar,
}: UnifiedDisciplineHeroProps) {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  // Fallback defaults matching institutional client weights (100 total)
  const effectivePillars: DisciplinePillar[] =
    pillars && pillars.length === 6
      ? pillars
      : [
          {
            key: "strategy",
            label: "Strategy Adherence",
            weight: 25,
            earned: 22,
            score: 88,
            desc: "Trades matched configured playbook setup triggers and volume confirmations.",
            color: "#10b981", // Emerald
          },
          {
            key: "risk",
            label: "Risk Management",
            weight: 25,
            earned: 24,
            score: 96,
            desc: "Losses strictly kept within planned dollar risk and position sizing limits.",
            color: "#06b6d4", // Cyan
          },
          {
            key: "stopLoss",
            label: "Stop-Loss Discipline",
            weight: 15,
            earned: 15,
            score: 100,
            desc: "Hard stop-loss defined prior to market entry on 100% of orders.",
            color: "#f59e0b", // Amber
          },
          {
            key: "noOvertrading",
            label: "No Overtrading",
            weight: 15,
            earned: 12,
            score: 80,
            desc: "Daily trade limits respected without compulsive session churn (<= 3/day).",
            color: "#8b5cf6", // Purple
          },
          {
            key: "psychology",
            label: "Psychology Management",
            weight: 10,
            earned: 7,
            score: 70,
            desc: "Execution free of FOMO, anger, revenge tilt, or impatient chasing.",
            color: "#f43f5e", // Rose
          },
          {
            key: "journaling",
            label: "Trade Journaling",
            weight: 10,
            earned: 6,
            score: 60,
            desc: "Positive reflection, mistakes, and market conditions documented.",
            color: "#84cc16", // Lime
          },
        ];

  const activePillar =
    effectivePillars.find((p) => p.key === (hoveredKey || selectedPillarKey)) || null;

  // Concentric Activity Ring Calculations (Apple Fitness / Whoop Dial)
  // Ring 1 (Outer): Strategy & Risk (50 pts total)
  const stratP = effectivePillars.find((p) => p.key === "strategy") || effectivePillars[0];
  const riskP = effectivePillars.find((p) => p.key === "risk") || effectivePillars[1];
  const outerPct = Math.min(100, Math.round(((stratP.earned + riskP.earned) / 50) * 100));

  // Ring 2 (Middle): Stop-Loss & Overtrading (30 pts total)
  const slP = effectivePillars.find((p) => p.key === "stopLoss") || effectivePillars[2];
  const otP = effectivePillars.find((p) => p.key === "noOvertrading") || effectivePillars[3];
  const midPct = Math.min(100, Math.round(((slP.earned + otP.earned) / 30) * 100));

  // Ring 3 (Inner): Psychology & Journaling (20 pts total)
  const psychP = effectivePillars.find((p) => p.key === "psychology") || effectivePillars[4];
  const jourP = effectivePillars.find((p) => p.key === "journaling") || effectivePillars[5];
  const innerPct = Math.min(100, Math.round(((psychP.earned + jourP.earned) / 20) * 100));

  // Geometry
  const dialSize = 188;
  const strokeW = 8.5;
  const gap = 4;

  const rOuter = 82;
  const rMid = rOuter - strokeW - gap; // 69.5
  const rInner = rMid - strokeW - gap; // 57

  const circOuter = 2 * Math.PI * rOuter;
  const circMid = 2 * Math.PI * rMid;
  const circInner = 2 * Math.PI * rInner;

  const offsetOuter = circOuter - (outerPct / 100) * circOuter;
  const offsetMid = circMid - (midPct / 100) * circMid;
  const offsetInner = circInner - (innerPct / 100) * circInner;

  // Highlights when hovering specific pillars
  const isOuterActive = activePillar?.key === "strategy" || activePillar?.key === "risk";
  const isMidActive = activePillar?.key === "stopLoss" || activePillar?.key === "noOvertrading";
  const isInnerActive = activePillar?.key === "psychology" || activePillar?.key === "journaling";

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
          text: "text-[#4ade80]",
          bg: "bg-[#13261a]",
          border: "border-[#1e3f2b]",
          ringColor: "#22c55e",
        };
      case "risk":
        return {
          text: "text-[#22d3ee]",
          bg: "bg-[#0c2429]",
          border: "border-[#154650]",
          ringColor: "#06b6d4",
        };
      case "stopLoss":
        return {
          text: "text-[#fbbf24]",
          bg: "bg-[#291e0f]",
          border: "border-[#4a3518]",
          ringColor: "#f59e0b",
        };
      case "noOvertrading":
        return {
          text: "text-[#c084fc]",
          bg: "bg-[#241738]",
          border: "border-[#452869]",
          ringColor: "#a855f7",
        };
      case "psychology":
        return {
          text: "text-[#f87171]",
          bg: "bg-[#2b1418]",
          border: "border-[#4d2027]",
          ringColor: "#f43f5e",
        };
      case "journaling":
        return {
          text: "text-[#a3e635]",
          bg: "bg-[#1f280e]",
          border: "border-[#38481b]",
          ringColor: "#84cc16",
        };
      default:
        return {
          text: "text-[#4ade80]",
          bg: "bg-[#13261a]",
          border: "border-[#1e3f2b]",
          ringColor: "#22c55e",
        };
    }
  };

  const handlePillarClick = (key: string) => {
    playSound("click");
    if (onSelectPillar) {
      onSelectPillar(selectedPillarKey === key ? null : key);
    }
  };

  return (
    <div className="rounded-2xl border border-[#262926] bg-[#191A19] p-6 transition-all duration-300 relative overflow-hidden">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
        {/* ========================================================================= */}
        {/* LEFT COLUMN: CONCENTRIC ACTIVITY DIAL & DISCIPLINE SCORE (5 COLS)         */}
        {/* ========================================================================= */}
        <div className="lg:col-span-5 flex flex-col items-center lg:items-start space-y-5 lg:border-r lg:border-[#262926] lg:pr-8">
          {/* Header Row */}
          <div className="w-full flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#A1A1AA]">
                Execution Quality Dial
              </span>
            </div>
            <span className="text-[11px] font-mono text-[#A1A1AA] px-2 py-0.5 rounded-full bg-[#141514] border border-[#262926]">
              Last {timeframe === "30d" ? "30 days" : timeframe === "90d" ? "90 days" : "1 year"}
            </span>
          </div>

          {/* Activity Dial & Interactive Center Display */}
          <div className="w-full flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-6 py-1">
            {/* Concentric Triple Activity Rings */}
            <div
              className="relative inline-flex items-center justify-center shrink-0 group select-none cursor-pointer"
              title="Apple Fitness style concentric execution rings. Outer: Strategy & Risk (50%), Middle: Guardrails (30%), Inner: Mindset & Journaling (20%)."
              onClick={() => {
                playSound("click");
                if (onSelectPillar) onSelectPillar(null);
              }}
            >
              <svg
                width={dialSize}
                height={dialSize}
                className="-rotate-90 transform"
              >
                {/* RING 1: Outer Background Track */}
                <circle
                  cx={dialSize / 2}
                  cy={dialSize / 2}
                  r={rOuter}
                  stroke="#262926"
                  strokeWidth={strokeW}
                  fill="transparent"
                />
                {/* RING 1: Outer Animated Arc (Strategy & Risk - 50%) */}
                <motion.circle
                  cx={dialSize / 2}
                  cy={dialSize / 2}
                  r={rOuter}
                  stroke="#22c55e"
                  strokeWidth={strokeW}
                  strokeDasharray={circOuter}
                  strokeDashoffset={offsetOuter}
                  strokeLinecap="round"
                  fill="transparent"
                  style={{
                    opacity: activePillar && !isOuterActive ? 0.35 : 1,
                  }}
                  initial={{ strokeDashoffset: circOuter }}
                  animate={{ strokeDashoffset: offsetOuter }}
                  transition={{ duration: 1.0, ease: [0.16, 1, 0.3, 1] }}
                />

                {/* RING 2: Middle Background Track */}
                <circle
                  cx={dialSize / 2}
                  cy={dialSize / 2}
                  r={rMid}
                  stroke="#262926"
                  strokeWidth={strokeW}
                  fill="transparent"
                />
                {/* RING 2: Middle Animated Arc (Stop-Loss & Overtrading - 30%) */}
                <motion.circle
                  cx={dialSize / 2}
                  cy={dialSize / 2}
                  r={rMid}
                  stroke="#06b6d4"
                  strokeWidth={strokeW}
                  strokeDasharray={circMid}
                  strokeDashoffset={offsetMid}
                  strokeLinecap="round"
                  fill="transparent"
                  style={{
                    opacity: activePillar && !isMidActive ? 0.35 : 1,
                  }}
                  initial={{ strokeDashoffset: circMid }}
                  animate={{ strokeDashoffset: offsetMid }}
                  transition={{ duration: 1.0, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
                />

                {/* RING 3: Inner Background Track */}
                <circle
                  cx={dialSize / 2}
                  cy={dialSize / 2}
                  r={rInner}
                  stroke="#262926"
                  strokeWidth={strokeW}
                  fill="transparent"
                />
                {/* RING 3: Inner Animated Arc (Psychology & Journaling - 20%) */}
                <motion.circle
                  cx={dialSize / 2}
                  cy={dialSize / 2}
                  r={rInner}
                  stroke="#a855f7"
                  strokeWidth={strokeW}
                  strokeDasharray={circInner}
                  strokeDashoffset={offsetInner}
                  strokeLinecap="round"
                  fill="transparent"
                  style={{
                    opacity: activePillar && !isInnerActive ? 0.35 : 1,
                  }}
                  initial={{ strokeDashoffset: circInner }}
                  animate={{ strokeDashoffset: offsetInner }}
                  transition={{ duration: 1.0, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
                />
              </svg>

              {/* Dynamic Center Stage: Shows Active Pillar on Hover, Overall Score by Default */}
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-3">
                <AnimatePresence mode="wait">
                  {activePillar ? (
                    <motion.div
                      key={activePillar.key}
                      initial={{ opacity: 0, scale: 0.88 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.88 }}
                      transition={{ duration: 0.2 }}
                      className="flex flex-col items-center justify-center max-w-[100px]"
                    >
                      <div
                        className="p-1.5 rounded-lg mb-1 border border-[#262926] bg-[#141514]"
                        style={{
                          color: activePillar.color,
                        }}
                      >
                        {getPillarIcon(activePillar.key, 14)}
                      </div>
                      <span className="text-xl font-black font-mono tracking-tight text-[#F4F4F2] leading-none">
                        {activePillar.score}%
                      </span>
                      <span className="text-[9px] font-mono font-semibold text-[#A1A1AA] mt-0.5 truncate max-w-[90px]">
                        {activePillar.earned}/{activePillar.weight} pts
                      </span>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="overall-score"
                      initial={{ opacity: 0, scale: 0.88 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.88 }}
                      transition={{ duration: 0.2 }}
                      className="flex flex-col items-center justify-center"
                    >
                      <span className="text-3xl font-black font-mono tracking-tight text-[#F4F4F2] leading-none">
                        {score}
                      </span>
                      <span className="text-[10px] font-mono font-bold text-[#71717A] mt-1">
                        / 100
                      </span>
                      <span className="text-[9px] font-mono tracking-wider uppercase text-[#4ade80] font-bold mt-0.5">
                        {score >= 85 ? "Optimal" : score >= 70 ? "Consistent" : "Developing"}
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

                <span className="text-xs font-mono font-bold text-[#fbbf24] inline-flex items-center gap-1 bg-[#291e0f] px-2.5 py-1 rounded-full border border-[#4a3518]">
                  <Flame size={13} strokeWidth={1.75} className="text-[#fbbf24]" /> {streakDays}d streak
                </span>
              </div>

              <p className="text-xs text-[#A1A1AA] leading-relaxed max-w-xs">
                Formula-weighted discipline index calculated across your real closed trades.
              </p>

              {userRank && onSelectTab && (
                <button
                  type="button"
                  onClick={() => {
                    playSound("click");
                    onSelectTab("board");
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-mono text-[#A1A1AA] hover:text-[#F4F4F2] transition-colors cursor-pointer group pt-1"
                >
                  <Trophy size={13} strokeWidth={1.75} className="text-[#fbbf24]" />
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

          {/* Activity Ring Legend */}
          <div className="w-full flex items-center justify-between text-[10px] font-mono text-[#A1A1AA] pt-2 border-t border-[#262926]">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#22c55e]" />
              <span>Strategy (50%)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#06b6d4]" />
              <span>Guardrails (30%)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#a855f7]" />
              <span>Mindset (20%)</span>
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* RIGHT COLUMN: 6 WEIGHTED PARAMETERS INTERACTIVE MATRIX (7 COLS)           */}
        {/* ========================================================================= */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between border-b border-[#262926] pb-2.5">
            <div>
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[#A1A1AA]">
                6 Weighted Execution Pillars
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono text-[#A1A1AA]">
                Earned: <span className="font-bold text-[#F4F4F2]">{score}</span> / 100 points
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
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  onMouseEnter={() => setHoveredKey(p.key)}
                  onMouseLeave={() => setHoveredKey(null)}
                  onClick={() => handlePillarClick(p.key)}
                  className={`p-3.5 rounded-xl border transition-all cursor-pointer select-none relative overflow-hidden ${
                    isSelected
                      ? "bg-[#202220] border-[#343834]"
                      : isHovered
                      ? "bg-[#202220] border-[#343834]"
                      : "bg-[#141514] border-[#262926] hover:bg-[#202220] hover:border-[#343834]"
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
                        <span className="text-xs font-bold text-[#F4F4F2] block truncate">
                          {p.label}
                        </span>
                        <span className="text-[10px] font-mono text-[#71717A]">
                          {p.weight}% max weight
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col items-end shrink-0">
                      <span className="text-xs font-mono font-bold text-[#F4F4F2]">
                        {p.earned}/{p.weight} pts
                      </span>
                      <span
                        className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border ${
                          isPassing
                            ? "bg-[#13261a] text-[#4ade80] border-[#1e3f2b]"
                            : "bg-[#2b1418] text-[#f87171] border-[#4d2027]"
                        }`}
                      >
                        {p.score}%
                      </span>
                    </div>
                  </div>

                  {/* Clean Animated Progress Bar */}
                  <div className="h-1.5 w-full bg-[#191A19] border border-[#262926] rounded-full overflow-hidden">
                    <motion.div
                      className="h-full rounded-full"
                      style={{ backgroundColor: p.color }}
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(100, Math.max(0, p.score))}%` }}
                      transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                    />
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Active Pillar Explanation & Filter Tip */}
          <div className="min-h-[42px] p-3 rounded-xl bg-[#141514] border border-[#262926] flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-[#A1A1AA] min-w-0">
              <div className="w-5 h-5 rounded-md bg-[#191A19] border border-[#262926] flex items-center justify-center shrink-0 text-[#F4F4F2]">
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
                className="text-[11px] font-mono text-[#A1A1AA] hover:text-[#F4F4F2] underline shrink-0 cursor-pointer font-bold"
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
