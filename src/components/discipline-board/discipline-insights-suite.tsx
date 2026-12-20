"use client";

import React, { useState } from "react";
import {
  TrendingUp,
  TrendingDown,
  Lightbulb,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  Target,
  Plus,
  ArrowUpRight,
  Clock,
} from "lucide-react";

export interface TrendBar {
  date: string;
  label: string;
  score: number | null;
  tradeCount: number;
  breaches: number;
}

export interface TrendPeriodData {
  avgScore: number;
  deltaVsPrev: number | null;
  bars: TrendBar[];
}

export interface DisciplineTrendData {
  "7d": TrendPeriodData;
  "14d": TrendPeriodData;
  "30d": TrendPeriodData;
  "all"?: TrendPeriodData;
}

export interface FocusForImprovementData {
  title: string;
  reason: string;
  nextStep: string;
  commitmentText: string;
  category: string;
}

export interface EnrichedPattern {
  id: string;
  type: "costing" | "working";
  category?: "improve" | "positive" | "watch";
  title: string;
  desc: string;
  pnl: number;
  currency?: string;
  tradeCount: number;
  period: string;
  tradeIds?: string[];
  wins?: number;
  losses?: number;
  tip?: string;
  awaitingData?: boolean;
}

export function DisciplineTrendCard({
  trend,
  globalTimeframe,
}: {
  trend?: DisciplineTrendData;
  globalTimeframe?: string;
}) {
  const mapGlobalToPeriod = (tf?: string): "7d" | "14d" | "30d" | "all" => {
    const t = String(tf || "").toLowerCase();
    if (t === "all" || t === "1y" || t === "ytd" || t === "90d" || t === "custom") return "all";
    if (t === "month" || t === "30d") return "30d";
    if (t === "14d") return "14d";
    return "7d";
  };
  const [period, setPeriod] = useState<"7d" | "14d" | "30d" | "all">(mapGlobalToPeriod(globalTimeframe));
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  React.useEffect(() => {
    if (globalTimeframe) {
      setPeriod(mapGlobalToPeriod(globalTimeframe));
      setSelectedIdx(null);
    }
  }, [globalTimeframe]);

  const data =
    trend?.[period] ||
    (period === "all" ? trend?.["30d"] || trend?.["7d"] : undefined) || {
      avgScore: 0,
      deltaVsPrev: null,
      bars: [],
    };
  const bars = data.bars || [];
  const activeBar = selectedIdx !== null ? bars[selectedIdx] : null;
  const delta = data.deltaVsPrev;
  const isUp = delta !== null && delta >= 0;

  const barColor = (score: number | null) => {
    if (score === null) return "bg-secondary/60";
    if (score >= 80) return "bg-emerald-500/80 dark:bg-emerald-400/75";
    if (score >= 60) return "bg-emerald-400/60 dark:bg-emerald-500/45";
    if (score >= 45) return "bg-amber-400/80 dark:bg-amber-500/65";
    return "bg-rose-400/80 dark:bg-rose-500/70";
  };

  // Build XY line/area SVG coordinates for 14d & 30d views
  const validPoints = bars
    .map((b, idx) => ({ ...b, idx }))
    .filter((b): b is TrendBar & { idx: number; score: number } => b.score !== null);

  const W = 560;
  const H = 148;
  const padX = 16;
  const padY = 16;
  const getX = (idx: number) =>
    bars.length > 1 ? padX + (idx / (bars.length - 1)) * (W - padX * 2) : W / 2;
  const getY = (score: number) => padY + (1 - Math.max(0, Math.min(100, score)) / 100) * (H - padY * 2);

  const linePath = validPoints
    .map((p, i) => `${i === 0 ? "M" : "L"} ${getX(p.idx).toFixed(1)} ${getY(p.score).toFixed(1)}`)
    .join(" ");
  const areaPath =
    validPoints.length >= 2
      ? `${linePath} L ${getX(validPoints[validPoints.length - 1].idx).toFixed(1)} ${H - padY} L ${getX(validPoints[0].idx).toFixed(1)} ${H - padY} Z`
      : "";

  return (
    <div className="h-full rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-xs space-y-4 flex flex-col justify-between">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-foreground">Discipline trend</h3>
          <div className="flex items-baseline gap-2.5 mt-1 flex-wrap">
            <span className="text-2xl font-black font-mono text-foreground tabular-nums">
              {data.avgScore}
            </span>
            {delta !== null && (
              <span
                className={`inline-flex items-center gap-1 text-xs font-bold ${
                  isUp ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                }`}
              >
                {isUp ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
                <span>
                  {delta >= 0 ? "+" : ""}
                  {delta} pts vs previous
                </span>
              </span>
            )}
          </div>
        </div>

        <select
          value={period}
          onChange={(e) => {
            setPeriod(e.target.value as "7d" | "14d" | "30d" | "all");
            setSelectedIdx(null);
          }}
          aria-label="Trend period"
          className="px-2.5 py-1.5 rounded-xl border border-border bg-secondary/60 text-xs font-semibold text-foreground outline-none cursor-pointer focus:border-emerald-500"
        >
          <option value="7d">7 days</option>
          <option value="14d">14 days</option>
          <option value="30d">30 days</option>
          <option value="all">Filtered / All</option>
        </select>
      </div>

      {/* 7d Bar Chart OR 14d/30d Full XY Plane Line/Area Graph */}
      {period === "7d" ? (
        <div className="space-y-2">
          <div className="grid grid-cols-7 gap-2 items-end h-28 pt-5">
            {bars.map((b, idx) => {
              const isSelected = selectedIdx === idx;
              const hPct = b.score !== null ? Math.max(14, b.score) : 8;
              return (
                <button
                  key={b.date}
                  type="button"
                  onClick={() => setSelectedIdx(isSelected ? null : idx)}
                  className="flex flex-col items-center justify-end h-full gap-1.5 group cursor-pointer"
                >
                  <span className="text-[10px] font-mono font-bold text-muted-foreground group-hover:text-foreground">
                    {b.score !== null ? b.score : "–"}
                  </span>
                  <div
                    className={`w-full rounded-lg transition-all duration-200 ${barColor(b.score)} ${
                      isSelected ? "ring-2 ring-foreground/60 scale-[1.04]" : "group-hover:opacity-90"
                    }`}
                    style={{ height: `${hPct}%` }}
                  />
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-7 gap-2 text-center">
            {bars.map((b) => (
              <span key={b.date} className="text-[10px] font-medium text-muted-foreground truncate">
                {b.label}
              </span>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-1.5">
          {validPoints.length === 0 ? (
            <div className="h-36 flex items-center justify-center text-xs text-muted-foreground border border-dashed border-border rounded-xl">
              No trades logged in this {period === "14d" ? "14-day" : "30-day"} window yet.
            </div>
          ) : (
            <>
              <svg
                viewBox={`0 0 ${W} ${H}`}
                className="w-full h-36 overflow-visible"
                preserveAspectRatio="none"
                aria-label="Discipline score XY graph"
              >
                <defs>
                  <linearGradient id="disc-trend-grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity="0.32" />
                    <stop offset="100%" stopColor="#10b981" stopOpacity="0.02" />
                  </linearGradient>
                </defs>
                {[0, 50, 100].map((v) => (
                  <line
                    key={v}
                    x1={padX}
                    y1={getY(v)}
                    x2={W - padX}
                    y2={getY(v)}
                    stroke="currentColor"
                    className="text-border"
                    strokeDasharray={v === 50 ? "3 3" : undefined}
                    strokeWidth="1"
                  />
                ))}
                {areaPath && <path d={areaPath} fill="url(#disc-trend-grad)" />}
                {linePath && validPoints.length >= 2 && (
                  <path
                    d={linePath}
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                  />
                )}
                {validPoints.length === 1 && (
                  <line
                    x1={getX(validPoints[0].idx)}
                    y1={getY(validPoints[0].score)}
                    x2={getX(validPoints[0].idx)}
                    y2={H - padY}
                    stroke="#10b981"
                    strokeWidth="2"
                    strokeDasharray="3 3"
                  />
                )}
                {validPoints.map((p) => (
                  <circle
                    key={p.date}
                    cx={getX(p.idx)}
                    cy={getY(p.score)}
                    r={selectedIdx === p.idx ? 6 : validPoints.length === 1 ? 6 : 4}
                    className="cursor-pointer transition-all"
                    fill={p.score >= 70 ? "#10b981" : p.score >= 50 ? "#f59e0b" : "#f43f5e"}
                    stroke="var(--card)"
                    strokeWidth="2"
                    onClick={() => setSelectedIdx(selectedIdx === p.idx ? null : p.idx)}
                  />
                ))}
              </svg>
              <div className="flex items-center justify-between text-[10px] font-mono text-muted-foreground px-1">
                <span>{bars[0]?.label}</span>
                <span>{bars[Math.floor(bars.length / 2)]?.label}</span>
                <span>{bars[bars.length - 1]?.label}</span>
              </div>
            </>
          )}
        </div>
      )}

      {/* Interactive selection readout */}
      <div className="text-[11px] text-muted-foreground pt-1 border-t border-border/60 flex items-center justify-between gap-2">
        {activeBar ? (
          <>
            <span className="font-semibold text-foreground">{activeBar.label}</span>
            <span className="font-mono">
              {activeBar.score !== null
                ? `Score ${activeBar.score} · ${activeBar.tradeCount} trade${activeBar.tradeCount === 1 ? "" : "s"}${
                    activeBar.breaches > 0 ? ` · ${activeBar.breaches} breach` : ""
                  }`
                : "No trades"}
            </span>
          </>
        ) : (
          <span>
            {period === "7d"
              ? "Tap a bar to inspect that day's score."
              : "Tap a point on the graph to inspect that date."}
          </span>
        )}
      </div>
    </div>
  );
}

export function FocusForImprovementCard({
  focus,
  onAddCommitment,
  existingRules = [],
}: {
  focus?: FocusForImprovementData;
  onAddCommitment?: (text: string) => Promise<boolean | void> | boolean | void;
  existingRules?: Array<{ id: string; text: string }>;
}) {
  const [adding, setAdding] = useState(false);
  const [addedLocal, setAddedLocal] = useState(false);

  if (!focus) return null;

  const alreadyAdded =
    addedLocal ||
    existingRules.some(
      (r) => r.text.toLowerCase().trim() === focus.commitmentText.toLowerCase().trim()
    );

  const handleAdd = async () => {
    if (!onAddCommitment || alreadyAdded || adding) return;
    setAdding(true);
    try {
      const ok = await onAddCommitment(focus.commitmentText);
      if (ok !== false) setAddedLocal(true);
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="h-full rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-xs flex flex-col justify-between space-y-4">
      <div className="space-y-2.5">
        <div className="flex items-center gap-2">
          <span className="w-7 h-7 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Lightbulb size={15} />
          </span>
          <div>
            <h3 className="text-sm font-bold text-foreground leading-tight">
              Focus for improvement
            </h3>
            <p className="text-[11px] text-muted-foreground">Your biggest opportunity</p>
          </div>
        </div>

        <div className="space-y-1">
          <div className="text-sm font-bold text-foreground">{focus.title}</div>
          <p className="text-xs text-muted-foreground leading-relaxed">{focus.reason}</p>
        </div>

        <div className="rounded-xl bg-secondary/60 border border-border/70 p-3 space-y-1">
          <div className="text-[11px] font-bold text-foreground">Your next step</div>
          <p className="text-xs text-muted-foreground leading-relaxed">{focus.nextStep}</p>
        </div>
      </div>

      <div className="space-y-1.5">
        <button
          type="button"
          onClick={handleAdd}
          disabled={alreadyAdded || adding}
          className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold border inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
            alreadyAdded
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-400 cursor-default"
              : "bg-foreground hover:opacity-90 border-foreground text-background"
          }`}
        >
          {alreadyAdded ? (
            <>
              <CheckCircle2 size={14} />
              <span>Added to commitments</span>
            </>
          ) : (
            <>
              <Plus size={14} />
              <span>{adding ? "Adding..." : "Add to commitments"}</span>
            </>
          )}
        </button>
        <p className="text-[10px] text-muted-foreground truncate">
          Commitment: {focus.commitmentText}
        </p>
      </div>
    </div>
  );
}

export function TradingPatternsSection({
  patterns = [],
  patternCounts,
  formatAmount,
  onSelectPatternTrades,
  activePatternId,
  onAddCommitment,
  timeframeLabel,
}: {
  patterns: EnrichedPattern[];
  patternCounts?: { improve: number; positive: number; watch: number };
  formatAmount: (pnl: number, currency: string) => string;
  onSelectPatternTrades: (patId: string) => void;
  activePatternId: string | null;
  onAddCommitment?: (text: string) => Promise<boolean | void> | boolean | void;
  timeframeLabel: string;
}) {
  const [filter, setFilter] = useState<"all" | "improve" | "positive" | "watch">("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [addedIds, setAddedIds] = useState<Record<string, boolean>>({});

  const counts = patternCounts || {
    improve: patterns.filter((p) => p.category === "improve" && !p.awaitingData).length,
    positive: patterns.filter((p) => p.category === "positive" && !p.awaitingData).length,
    watch: patterns.filter((p) => p.category === "watch" && !p.awaitingData).length,
  };

  const filtered = patterns.filter((p) => {
    if (filter === "all") return true;
    const cat = p.category || (p.type === "working" ? "positive" : "improve");
    return cat === filter;
  });

  const topFocus = patterns.find((p) => p.category === "improve" && !p.awaitingData);

  return (
    <div className="space-y-4">
      {/* Header + Summary Counters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-foreground">Trading patterns</h2>
          <p className="text-xs text-muted-foreground">
            Discover what&apos;s helping you and what&apos;s holding you back.
          </p>
        </div>
        <span className="text-[11px] font-mono font-semibold px-2.5 py-1 rounded-xl border border-border bg-secondary/50 text-muted-foreground self-start sm:self-auto">
          {timeframeLabel}
        </span>
      </div>

      {/* Compact 3 Counter Cards + Your focus this week side-by-side on desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
        <div className={`${topFocus ? "lg:col-span-5" : "lg:col-span-12"} grid grid-cols-3 gap-2 sm:gap-2.5`}>
          <button
            type="button"
            onClick={() => setFilter("improve")}
            className={`rounded-xl border p-2.5 sm:p-3 text-left transition-all cursor-pointer flex flex-col justify-between ${
              filter === "improve" ? "border-rose-500/50 bg-rose-500/5" : "border-border bg-card hover:border-foreground/20"
            }`}
          >
            <TrendingDown size={13} className="text-rose-500 mb-1" />
            <div>
              <div className="text-lg sm:text-xl font-black font-mono text-rose-500 leading-none">
                {counts.improve}
              </div>
              <div className="text-[10px] sm:text-[11px] text-muted-foreground mt-1 leading-tight">
                Needs work
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setFilter("positive")}
            className={`rounded-xl border p-2.5 sm:p-3 text-left transition-all cursor-pointer flex flex-col justify-between ${
              filter === "positive" ? "border-emerald-500/50 bg-emerald-500/5" : "border-border bg-card hover:border-foreground/20"
            }`}
          >
            <TrendingUp size={13} className="text-emerald-500 mb-1" />
            <div>
              <div className="text-lg sm:text-xl font-black font-mono text-emerald-500 leading-none">
                {counts.positive}
              </div>
              <div className="text-[10px] sm:text-[11px] text-muted-foreground mt-1 leading-tight">
                Working well
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setFilter("watch")}
            className={`rounded-xl border p-2.5 sm:p-3 text-left transition-all cursor-pointer flex flex-col justify-between ${
              filter === "watch" ? "border-amber-500/50 bg-amber-500/5" : "border-border bg-card hover:border-foreground/20"
            }`}
          >
            <AlertTriangle size={13} className="text-amber-500 mb-1" />
            <div>
              <div className="text-lg sm:text-xl font-black font-mono text-amber-500 leading-none">
                {counts.watch}
              </div>
              <div className="text-[10px] sm:text-[11px] text-muted-foreground mt-1 leading-tight">
                Watch out
              </div>
            </div>
          </button>
        </div>

        {/* Your focus this week callout */}
        {topFocus && (
          <div className="lg:col-span-7 rounded-xl border border-border bg-card p-3 sm:p-3.5 shadow-xs flex flex-col justify-between gap-2">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-foreground">
                  <span className="w-5 h-5 rounded-md bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
                    <Lightbulb size={12} />
                  </span>
                  <span>Your focus this week</span>
                </div>
                <div className="text-xs sm:text-sm font-bold text-foreground truncate">
                  {topFocus.title}
                </div>
                <p className="text-[11px] text-muted-foreground leading-snug line-clamp-2">
                  {topFocus.desc}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setFilter("improve");
                  setExpandedId(topFocus.id);
                }}
                className="text-[11px] font-bold text-foreground hover:text-primary inline-flex items-center gap-0.5 cursor-pointer shrink-0 pt-0.5"
              >
                <span>Explore</span>
                <ArrowUpRight size={12} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 flex-wrap">
        {(
          [
            { id: "all", label: "All" },
            { id: "improve", label: "Improve" },
            { id: "positive", label: "Positive" },
            { id: "watch", label: "Watch out" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              filter === tab.id
                ? "bg-foreground text-background"
                : "bg-secondary/60 text-muted-foreground hover:text-foreground border border-border/60"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Pattern Cards */}
      {filtered.length === 0 ? (
        <div className="p-6 rounded-2xl border border-dashed border-border bg-card/50 text-center text-xs text-muted-foreground">
          No patterns detected in this filter yet. Keep logging trades to unlock real insights.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filtered.map((pat) => {
            const cat = pat.category || (pat.type === "working" ? "positive" : "improve");
            const isExpanded = expandedId === pat.id;
            const isSelected = activePatternId === pat.id;
            const isAwaiting = Boolean(pat.awaitingData);
            const wins = pat.wins ?? 0;
            const losses = pat.losses ?? 0;
            const lossPct = pat.tradeCount > 0 ? Math.round((losses / pat.tradeCount) * 100) : 0;

            const badgeCls = isAwaiting
              ? "bg-secondary border-border text-muted-foreground"
              : cat === "positive"
              ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-400"
              : cat === "watch"
              ? "bg-amber-500/10 border-amber-500/25 text-amber-700 dark:text-amber-400"
              : "bg-rose-500/10 border-rose-500/25 text-rose-700 dark:text-rose-400";

            const badgeLabel = isAwaiting
              ? "Awaiting data"
              : cat === "positive"
              ? "Working well"
              : cat === "watch"
              ? "Watch out"
              : "Needs improvement";

            return (
              <div
                key={pat.id}
                className={`rounded-2xl border bg-card p-4 space-y-3 shadow-xs transition-all ${
                  isSelected ? "border-primary ring-2 ring-primary/20" : "border-border"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 ${badgeCls}`}>
                      {isAwaiting ? (
                        <Target size={13} />
                      ) : cat === "positive" ? (
                        <TrendingUp size={13} />
                      ) : cat === "watch" ? (
                        <AlertTriangle size={13} />
                      ) : (
                        <Clock size={13} />
                      )}
                    </span>
                    <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${badgeCls}`}>
                      {badgeLabel}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : pat.id)}
                    className="p-1 rounded-lg hover:bg-secondary text-muted-foreground cursor-pointer"
                    aria-label="Toggle pattern details"
                  >
                    {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                  </button>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-foreground">{pat.title}</h3>
                  <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{pat.desc}</p>
                </div>

                <div className="flex items-end justify-between pt-2 border-t border-border/60">
                  <div>
                    <div className="text-[10px] text-muted-foreground">Combined P&amp;L</div>
                    <div
                      className={`text-lg font-black font-mono tabular-nums ${
                        isAwaiting
                          ? "text-muted-foreground"
                          : pat.pnl >= 0
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      {isAwaiting ? "—" : formatAmount(pat.pnl, pat.currency || "INR")}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] text-muted-foreground">Trades</div>
                    <div className="text-base font-black font-mono text-foreground">
                      {isAwaiting ? "—" : pat.tradeCount}
                    </div>
                  </div>
                </div>

                {isExpanded && !isAwaiting && (
                  <div className="space-y-3 pt-2 border-t border-border/60 text-xs">
                    <div className="space-y-1.5">
                      <div className="font-bold text-foreground">What we found</div>
                      <div className="flex justify-between text-muted-foreground">
                        <span>Winning trades</span>
                        <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                          {wins}
                        </span>
                      </div>
                      <div className="flex justify-between text-muted-foreground">
                        <span>Losing trades</span>
                        <span className="font-mono font-bold text-rose-600 dark:text-rose-400">
                          {losses}
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-emerald-500/25 overflow-hidden">
                        <div
                          className="h-full bg-rose-500 rounded-full"
                          style={{ width: `${lossPct}%` }}
                        />
                      </div>
                    </div>

                    {pat.tip && (
                      <div className="p-2.5 rounded-xl bg-secondary/60 border border-border/70">
                        <div className="font-bold text-foreground mb-0.5 flex items-center gap-1">
                          <Lightbulb size={12} className="text-amber-500" />
                          <span>What you can improve</span>
                        </div>
                        <p className="text-muted-foreground leading-relaxed">{pat.tip}</p>
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      {onAddCommitment && cat !== "positive" && (
                        <button
                          type="button"
                          disabled={addedIds[pat.id]}
                          onClick={async () => {
                            const ok = await onAddCommitment(`Improve: ${pat.title}`);
                            if (ok !== false) setAddedIds((prev) => ({ ...prev, [pat.id]: true }));
                          }}
                          className="flex-1 py-2 px-3 rounded-xl border border-border bg-secondary/70 hover:bg-secondary text-xs font-bold text-foreground inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-60"
                        >
                          {addedIds[pat.id] ? (
                            <>
                              <CheckCircle2 size={13} className="text-emerald-500" />
                              <span>Added</span>
                            </>
                          ) : (
                            <>
                              <Plus size={13} />
                              <span>Add to commitments</span>
                            </>
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onSelectPatternTrades(pat.id)}
                        className="py-2 px-3 rounded-xl border border-border hover:bg-secondary text-xs font-semibold text-muted-foreground hover:text-foreground inline-flex items-center gap-1 cursor-pointer"
                      >
                        <span>{isSelected ? "Clear" : `View trades (${pat.tradeCount})`}</span>
                        <ArrowUpRight size={12} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <p className="text-[11px] text-muted-foreground pt-1">
        Patterns may overlap. P&amp;L figures should not be added together. Past patterns do not guarantee future results.
      </p>
    </div>
  );
}
