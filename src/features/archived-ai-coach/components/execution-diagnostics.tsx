"use client";

import React, { useState, useEffect } from "react";
import {
  Calendar,
  Clock,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Filter,
  Layers,
  ArrowRight,
  Target,
  Activity,
  Search,
  ChevronDown,
  ExternalLink,
  ShieldAlert,
  Sparkles,
  BarChart2,
  Scale,
  Zap,
  SlidersHorizontal
} from "lucide-react";
import Link from "next/link";
import { formatNumberSystem, formatCompactNumber } from "@/lib/utils";
import { getActiveCurrency } from "@/lib/currency";
import { motion, AnimatePresence } from "framer-motion";

interface Finding {
  category: "LOSS_CAUSE" | "DISCIPLINE" | "EMOTION" | "EDGE";
  title: string;
  observation: string;
  impact: string;
  prescription: string;
  severity: "critical" | "warning" | "positive";
}

interface AnalyzedTrade {
  id: string;
  symbol: string;
  side: string;
  realizedPnl: number;
  originalPnl: number;
  currency: string;
  openedAt: string;
  closedAt: string;
  emotion: string;
  setup: string;
  followedPlan: boolean;
  holdMinutes: number | null;
  verdict: string;
  anomaly: string | null;
  entryReason?: string;
  notes?: string;
}

interface DayBreakdown {
  date: string;
  displayDate: string;
  totalPnl: number;
  tradeCount: number;
  wins: number;
  losses: number;
  winRate: number;
  planAdherenceRate: number;
  verdict: string;
  tradeIds: string[];
}

interface DiagnosticData {
  hasData: boolean;
  period: string;
  range?: string;
  currency: string;
  analyzedTradesCount: number;
  message?: string;
  metrics?: {
    totalPnl: number;
    winRate: number;
    profitFactor: number;
    avgWin: number;
    avgLoss: number;
    planAdherenceRate: number;
    avgHoldWin: number;
    avgHoldLoss: number;
  };
  verdict?: {
    grade: string;
    headline: string;
    summary: string;
  };
  findings?: Finding[];
  emotionBreakdown?: Record<string, { count: number; pnl: number; wins: number; losses: number }>;
  setupBreakdown?: Record<string, { count: number; pnl: number; wins: number; losses: number }>;
  dailyBreakdown?: DayBreakdown[];
  analyzedTrades?: AnalyzedTrade[];
  analyzedAt?: string;
}

export function ExecutionDiagnosticsSection() {
  const [period, setPeriod] = useState<"monthly" | "weekly" | "daily" | "sample">("monthly");
  const [sampleRange, setSampleRange] = useState<string>("10");
  const [selectedDay, setSelectedDay] = useState<string>("");
  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });

  const [viewMode, setViewMode] = useState<"summary" | "per-day" | "trades">("summary");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterAnomalyOnly, setFilterAnomalyOnly] = useState(false);
  const [expandedTradeId, setExpandedTradeId] = useState<string | null>(null);

  const [currency, setCurrency] = useState<"USD" | "INR">("USD");
  const [data, setData] = useState<DiagnosticData | null>(null);
  const [loading, setLoading] = useState(false);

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

  const fetchAnalysis = async () => {
    setLoading(true);
    try {
      const payload: any = {
        period,
        currency,
      };

      if (period === "sample") {
        payload.range = sampleRange;
      } else if (period === "monthly") {
        payload.month = selectedMonth;
      } else if (period === "daily") {
        payload.day = selectedDay || undefined;
      }

      const res = await fetch("/api/ai/coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (res.ok) {
        setData(json);
      }
    } catch (err) {
      console.error("Diagnostics fetch error", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalysis();
  }, [period, sampleRange, selectedMonth, selectedDay, currency]);

  const currSym = currency === "USD" ? "$" : "₹";

  // Filtered trades
  const filteredTrades = (data?.analyzedTrades || []).filter((t) => {
    if (filterAnomalyOnly && !t.anomaly) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        t.symbol.toLowerCase().includes(q) ||
        (Boolean(t.setup) && String(typeof t.setup === "object" && t.setup !== null ? (t.setup as any).name : t.setup).toLowerCase().includes(q)) ||
        t.emotion.toLowerCase().includes(q) ||
        (t.anomaly && t.anomaly.toLowerCase().includes(q)) ||
        (t.verdict && t.verdict.toLowerCase().includes(q))
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      
      {/* Horizon Controls Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-3.5 sm:p-4 rounded-2xl border border-border/70 bg-card shadow-xs">
        {/* Horizon Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 bg-secondary/60 p-1 rounded-xl border border-border/60 relative">
          {[
            { id: "monthly", label: "Monthly Horizon", icon: <Calendar size={13} /> },
            { id: "weekly", label: "Weekly Horizon", icon: <Layers size={13} /> },
            { id: "daily", label: "Daily Horizon", icon: <Clock size={13} /> },
            { id: "sample", label: "Sample Batch", icon: <Activity size={13} /> },
          ].map((tab) => {
            const isActive = period === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setPeriod(tab.id as any);
                  if (tab.id === "daily" && !selectedDay && data?.dailyBreakdown?.[0]?.date) {
                    setSelectedDay(data.dailyBreakdown[0].date);
                  }
                }}
                className={`relative flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  isActive
                    ? "text-foreground font-bold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="execution-horizon-pill"
                    className="absolute inset-0 bg-card rounded-lg shadow-xs border border-border"
                    transition={{ type: "spring", stiffness: 450, damping: 32 }}
                  />
                )}
                <span className="relative z-10 flex items-center gap-1.5">
                  {tab.icon}
                  <span>{tab.label}</span>
                </span>
              </button>
            );
          })}
        </div>

        {/* Dynamic Horizon Controls */}
        <div className="flex flex-wrap items-center gap-3">
          {period === "monthly" && (
            <div className="flex items-center gap-2 text-xs">
              <span className="text-muted-foreground font-medium">Month:</span>
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="px-2.5 py-1 text-xs rounded-lg border border-border bg-card text-foreground font-mono focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
          )}

          {period === "daily" && (
            <div className="flex items-center gap-2 text-xs">
              <span className="text-muted-foreground font-medium">Session:</span>
              <select
                value={selectedDay}
                onChange={(e) => setSelectedDay(e.target.value)}
                className="px-2.5 py-1 text-xs rounded-lg border border-border bg-card text-foreground font-medium focus:outline-none focus:ring-1 focus:ring-primary"
              >
                {data?.dailyBreakdown && data.dailyBreakdown.length > 0 ? (
                  data.dailyBreakdown.map((d) => (
                    <option key={d.date} value={d.date}>
                      {d.displayDate} ({d.tradeCount} trades, {d.totalPnl >= 0 ? "+" : ""}{currSym}{formatCompactNumber(d.totalPnl, currency)})
                    </option>
                  ))
                ) : (
                  <option value="">No daily sessions available</option>
                )}
              </select>
            </div>
          )}

          {period === "sample" && (
            <div className="flex items-center gap-2 text-xs">
              <span className="text-muted-foreground font-medium">Sample Size:</span>
              <select
                value={sampleRange}
                onChange={(e) => setSampleRange(e.target.value)}
                className="px-2.5 py-1 text-xs rounded-lg border border-border bg-card text-foreground font-medium focus:outline-none focus:ring-1 focus:ring-primary"
              >
                <option value="5">Last 5 Trades</option>
                <option value="10">Last 10 Trades</option>
                <option value="20">Last 20 Trades</option>
                <option value="30">Last 30 Trades</option>
              </select>
            </div>
          )}

          {/* View Mode Toggle */}
          <div className="flex items-center bg-secondary/80 p-0.5 rounded-lg border border-border/60 relative">
            {[
              { id: "summary", label: "Summary" },
              { id: "per-day", label: `Daily Sessions (${data?.dailyBreakdown?.length || 0})` },
              { id: "trades", label: `Specific Trades (${data?.analyzedTrades?.length || 0})` },
            ].map((tab) => {
              const isActive = viewMode === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setViewMode(tab.id as any)}
                  className={`relative px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    isActive ? "text-foreground font-bold" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="execution-viewmode-pill"
                      className="absolute inset-0 bg-card rounded-md shadow-xs border border-border"
                      transition={{ type: "spring", stiffness: 450, damping: 32 }}
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>

          <button
            onClick={fetchAnalysis}
            disabled={loading}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary border border-border transition-colors disabled:opacity-50"
            title="Refresh Diagnostics"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {/* Loading Skeleton */}
      {loading && !data && (
        <div className="flex flex-col items-center justify-center py-20 text-center rounded-2xl border border-border bg-card">
          <div className="w-8 h-8 border-2 border-border border-t-foreground rounded-full animate-spin mb-3" />
          <h3 className="font-semibold text-foreground text-sm">Evaluating Selected Trade Horizon...</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Running quantitative pattern matching across entry criteria, hold times, and rule deviations.
          </p>
        </div>
      )}

      {/* Empty State */}
      {data && !data.hasData && (
        <div className="bg-card border border-border rounded-2xl p-12 text-center max-w-lg mx-auto">
          <div className="w-10 h-10 bg-secondary rounded-full flex items-center justify-center mx-auto mb-3 text-muted-foreground">
            <Scale size={18} />
          </div>
          <h3 className="font-bold text-foreground text-sm mb-1">No Trades Found for this Horizon</h3>
          <p className="text-xs text-muted-foreground">{data.message}</p>
        </div>
      )}

      {/* Main Analysis Content */}
      {data && data.hasData && data.metrics && (
        <div className="space-y-6">
          
          {/* VIEW 1: EXECUTIVE DIAGNOSTIC SUMMARY */}
          {viewMode === "summary" && (
            <div className="space-y-6">
              
              {/* Executive Verdict Banner */}
              <div className="bg-card border border-border/80 rounded-2xl p-6 shadow-xs relative overflow-hidden">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div className="space-y-2 max-w-2xl">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-secondary text-muted-foreground border border-border">
                        {period.toUpperCase()} HORIZON • {data.analyzedTradesCount} TRADES
                      </span>
                      {data.analyzedAt && (
                        <span className="text-[10px] text-muted-foreground">
                          Synced at {new Date(data.analyzedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      )}
                    </div>
                    <h2 className="text-xl font-bold text-foreground tracking-tight">
                      {data.verdict?.headline}
                    </h2>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {data.verdict?.summary}
                    </p>
                  </div>

                  <div className="flex items-center gap-6 shrink-0 bg-secondary/40 border border-border px-5 py-3.5 rounded-xl self-start md:self-auto">
                    <div className="text-center">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-0.5">
                        Execution Grade
                      </span>
                      <span className={`text-3xl font-black font-mono tracking-tight ${
                        data.verdict?.grade?.startsWith("A") ? "text-emerald-500" :
                        data.verdict?.grade?.startsWith("B") ? "text-blue-500" :
                        data.verdict?.grade?.startsWith("C") ? "text-amber-500" : "text-rose-500"
                      }`}>
                        {data.verdict?.grade}
                      </span>
                    </div>
                    <div className="h-10 w-px bg-border" />
                    <div className="text-left">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-0.5">
                        Net P&L
                      </span>
                      <span className={`text-xl font-bold font-mono ${data.metrics.totalPnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                        {data.metrics.totalPnl >= 0 ? "+" : ""}{currSym}{formatNumberSystem(Math.abs(data.metrics.totalPnl), currency)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Quantitative Telemetry Bar */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                <div className="p-3.5 rounded-xl border border-border bg-card">
                  <span className="text-[11px] font-semibold text-muted-foreground block mb-1">Win Rate</span>
                  <div className="text-xl font-bold text-foreground font-mono">
                    {data.metrics.winRate}%
                  </div>
                  <div className="w-full bg-secondary h-1.5 rounded-full mt-2 overflow-hidden">
                    <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${data.metrics.winRate}%` }} />
                  </div>
                </div>

                <div className="p-3.5 rounded-xl border border-border bg-card">
                  <span className="text-[11px] font-semibold text-muted-foreground block mb-1">Profit Factor</span>
                  <div className="text-xl font-bold text-foreground font-mono">
                    {data.metrics.profitFactor}
                  </div>
                  <span className="text-[10px] text-muted-foreground mt-1 block">
                    {data.metrics.profitFactor >= 1.5 ? "Strong Edge" : data.metrics.profitFactor >= 1.0 ? "Breakeven" : "Loss Drag"}
                  </span>
                </div>

                <div className="p-3.5 rounded-xl border border-border bg-card">
                  <span className="text-[11px] font-semibold text-muted-foreground block mb-1">Plan Adherence</span>
                  <div className="text-xl font-bold text-foreground font-mono">
                    {data.metrics.planAdherenceRate}%
                  </div>
                  <span className="text-[10px] text-muted-foreground mt-1 block">
                    Checklist Discipline
                  </span>
                </div>

                <div className="p-3.5 rounded-xl border border-border bg-card">
                  <span className="text-[11px] font-semibold text-muted-foreground block mb-1">Avg Win</span>
                  <div className="text-xl font-bold text-emerald-500 font-mono">
                    +{currSym}{formatCompactNumber(data.metrics.avgWin, currency)}
                  </div>
                  <span className="text-[10px] text-muted-foreground mt-1 block">Per winning trade</span>
                </div>

                <div className="p-3.5 rounded-xl border border-border bg-card">
                  <span className="text-[11px] font-semibold text-muted-foreground block mb-1">Avg Loss</span>
                  <div className="text-xl font-bold text-rose-500 font-mono">
                    -{currSym}{formatCompactNumber(Math.abs(data.metrics.avgLoss), currency)}
                  </div>
                  <span className="text-[10px] text-muted-foreground mt-1 block">Per stopped trade</span>
                </div>

                <div className="p-3.5 rounded-xl border border-border bg-card">
                  <span className="text-[11px] font-semibold text-muted-foreground block mb-1">Hold Time Ratio</span>
                  <div className="text-xl font-bold text-foreground font-mono">
                    {data.metrics.avgHoldWin}m <span className="text-xs text-muted-foreground font-normal">vs</span> {data.metrics.avgHoldLoss}m
                  </div>
                  <span className={`text-[10px] font-semibold mt-1 block ${
                    data.metrics.avgHoldLoss > data.metrics.avgHoldWin * 1.5 ? "text-rose-400" : "text-emerald-400"
                  }`}>
                    {data.metrics.avgHoldLoss > data.metrics.avgHoldWin * 1.5 ? "Loss Holding Drag" : "Balanced Hold"}
                  </span>
                </div>
              </div>

              {/* Categorized Findings & Prescriptions */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                    <Scale size={14} className="text-primary" />
                    Behavioral Leaks & Edge Diagnostics ({data.findings?.length || 0})
                  </h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {data.findings && data.findings.length > 0 ? (
                    data.findings.map((finding, idx) => (
                      <div
                        key={idx}
                        className={`rounded-2xl border p-5 shadow-xs transition-all ${
                          finding.severity === "critical"
                            ? "border-rose-500/30 bg-rose-500/5 hover:border-rose-500/50"
                            : finding.severity === "warning"
                            ? "border-amber-500/30 bg-amber-500/5 hover:border-amber-500/50"
                            : "border-emerald-500/30 bg-emerald-500/5 hover:border-emerald-500/50"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span
                            className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-md ${
                              finding.severity === "critical"
                                ? "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                                : finding.severity === "warning"
                                ? "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                                : "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                            }`}
                          >
                            {finding.category.replace("_", " ")}
                          </span>
                          <span className="text-[11px] font-bold text-muted-foreground">
                            {finding.severity.toUpperCase()}
                          </span>
                        </div>

                        <h4 className="text-sm font-bold text-foreground mb-1">
                          {finding.title}
                        </h4>
                        <p className="text-xs text-muted-foreground leading-relaxed mb-3">
                          {finding.observation}
                        </p>

                        <div className="space-y-2 pt-3 border-t border-border/40">
                          <div className="text-[11px] flex items-start gap-1.5 text-rose-500/90 dark:text-rose-400">
                            <span className="font-bold shrink-0">Impact:</span>
                            <span>{finding.impact}</span>
                          </div>
                          <div className="text-[11px] flex items-start gap-1.5 text-foreground bg-card/60 p-2.5 rounded-lg border border-border/40">
                            <span className="font-bold shrink-0 text-emerald-500">Fix:</span>
                            <span className="text-muted-foreground">{finding.prescription}</span>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="col-span-2 p-8 text-center rounded-2xl border border-dashed border-border text-muted-foreground text-xs">
                      No critical behavioral leaks identified for this horizon. Maintain consistent risk parameters!
                    </div>
                  )}
                </div>
              </div>

            </div>
          )}

          {/* VIEW 2: PER-DAY SESSIONS BREAKDOWN */}
          {viewMode === "per-day" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                  <Calendar size={15} className="text-primary" />
                  Day-by-Day Session Breakdown ({data.dailyBreakdown?.length || 0} Sessions)
                </h3>
                <span className="text-xs text-muted-foreground">
                  Select a session to drill into individual trades
                </span>
              </div>

              {data.dailyBreakdown && data.dailyBreakdown.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {data.dailyBreakdown.map((day) => (
                    <div
                      key={day.date}
                      onClick={() => {
                        setSelectedDay(day.date);
                        setViewMode("trades");
                      }}
                      className="p-4 rounded-xl border border-border bg-card hover:border-primary/50 cursor-pointer transition-all hover:shadow-xs space-y-3 group"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="text-xs font-bold text-foreground group-hover:text-primary transition-colors">
                            {day.displayDate}
                          </span>
                          <span className="text-[11px] text-muted-foreground block mt-0.5">
                            {day.tradeCount} trade{day.tradeCount === 1 ? "" : "s"} ({day.wins}W - {day.losses}L)
                          </span>
                        </div>
                        <span className={`text-sm font-bold font-mono ${day.totalPnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                          {day.totalPnl >= 0 ? "+" : ""}{currSym}{formatNumberSystem(Math.abs(day.totalPnl), currency)}
                        </span>
                      </div>

                      <div className="space-y-1.5 pt-2 border-t border-border/50 text-xs">
                        <div className="flex justify-between text-muted-foreground text-[11px]">
                          <span>Win Rate: <strong className="text-foreground">{day.winRate}%</strong></span>
                          <span>Plan Adherence: <strong className="text-foreground">{day.planAdherenceRate}%</strong></span>
                        </div>
                        <div className="text-[11px] text-muted-foreground line-clamp-1 italic">
                          "{day.verdict}"
                        </div>
                      </div>

                      <div className="flex items-center justify-end text-[11px] font-semibold text-primary pt-1">
                        <span>Inspect Trades</span>
                        <ChevronRight size={12} className="group-hover:translate-x-1 transition-transform" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center rounded-2xl border border-dashed border-border text-muted-foreground text-xs">
                  No daily sessions available for this horizon.
                </div>
              )}
            </div>
          )}

          {/* VIEW 3: SPECIFIC TRADES AUDIT */}
          {viewMode === "trades" && (
            <div className="space-y-4">
              {/* Search & Filter Toolbar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl border border-border bg-card">
                <div className="relative flex-1 max-w-sm">
                  <Search size={14} className="absolute left-3 top-2.5 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="Search by symbol, setup, emotion, or leak tag..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-border bg-secondary/40 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setFilterAnomalyOnly(!filterAnomalyOnly)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all ${
                      filterAnomalyOnly
                        ? "bg-rose-500/10 border-rose-500/30 text-rose-400 font-bold"
                        : "border-border text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <AlertTriangle size={13} />
                    <span>Show Anomalies Only</span>
                  </button>
                  <span className="text-xs text-muted-foreground">
                    Showing {filteredTrades.length} of {data.analyzedTrades?.length || 0} trades
                  </span>
                </div>
              </div>

              {/* Trades List Table */}
              <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-border bg-secondary/40 text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                        <th className="py-3 px-4">Trade</th>
                        <th className="py-3 px-3">Side</th>
                        <th className="py-3 px-3">Realized P&L</th>
                        <th className="py-3 px-3">Hold Time</th>
                        <th className="py-3 px-3">Setup</th>
                        <th className="py-3 px-3">Mindset</th>
                        <th className="py-3 px-3">Process</th>
                        <th className="py-3 px-3">Diagnostic Status</th>
                        <th className="py-3 px-4 text-right">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60 font-sans">
                      {filteredTrades.map((trade) => {
                        const isExpanded = expandedTradeId === trade.id;
                        const isWin = trade.realizedPnl > 0;
                        return (
                          <React.Fragment key={trade.id}>
                            <tr
                              onClick={() => setExpandedTradeId(isExpanded ? null : trade.id)}
                              className="hover:bg-secondary/30 cursor-pointer transition-colors"
                            >
                              <td className="py-3 px-4 font-bold text-foreground">
                                <div className="flex items-center gap-2">
                                  <span>{trade.symbol}</span>
                                  {trade.anomaly && (
                                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" title="Anomaly Detected" />
                                  )}
                                </div>
                                <span className="text-[10px] text-muted-foreground block font-normal">
                                  {new Date(trade.openedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                                </span>
                              </td>

                              <td className="py-3 px-3">
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                  trade.side === "LONG"
                                    ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20"
                                    : "bg-rose-500/10 text-rose-500 border border-rose-500/20"
                                }`}>
                                  {trade.side}
                                </span>
                              </td>

                              <td className="py-3 px-3 font-mono font-bold">
                                <span className={isWin ? "text-emerald-500" : "text-rose-500"}>
                                  {isWin ? "+" : ""}{currSym}{formatNumberSystem(Math.abs(trade.realizedPnl), currency)}
                                </span>
                              </td>

                              <td className="py-3 px-3 text-muted-foreground font-mono">
                                {trade.holdMinutes !== null ? `${trade.holdMinutes}m` : "—"}
                              </td>

                              <td className="py-3 px-3">
                                <span className="px-2 py-0.5 rounded text-[10px] bg-secondary text-foreground font-medium border border-border">
                                  {(typeof trade.setup === "object" && trade.setup !== null ? (trade.setup as any).name : trade.setup) || "General"}
                                </span>
                              </td>

                              <td className="py-3 px-3 text-muted-foreground capitalize">
                                {trade.emotion || "Neutral"}
                              </td>

                              <td className="py-3 px-3">
                                {trade.followedPlan ? (
                                  <span className="inline-flex items-center gap-1 text-[11px] text-emerald-500 font-semibold">
                                    <CheckCircle2 size={12} /> Plan Followed
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-[11px] text-rose-500 font-semibold">
                                    <AlertTriangle size={12} /> Breached
                                  </span>
                                )}
                              </td>

                              <td className="py-3 px-3">
                                {trade.anomaly ? (
                                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20">
                                    {trade.anomaly}
                                  </span>
                                ) : (
                                  <span className="text-[11px] text-muted-foreground">
                                    {trade.verdict || "Normal Execution"}
                                  </span>
                                )}
                              </td>

                              <td className="py-3 px-4 text-right">
                                <button className="p-1 rounded text-muted-foreground hover:text-foreground">
                                  {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                                </button>
                              </td>
                            </tr>

                            {/* Expanded Trade Detail Drawer */}
                            {isExpanded && (
                              <tr className="bg-secondary/20">
                                <td colSpan={9} className="p-4">
                                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                                    <div className="space-y-1">
                                      <span className="font-bold text-muted-foreground uppercase text-[10px]">Diagnostic Notes</span>
                                      <p className="text-foreground leading-relaxed">
                                        {trade.notes || "No notes entered for this trade."}
                                      </p>
                                    </div>
                                    <div className="space-y-1">
                                      <span className="font-bold text-muted-foreground uppercase text-[10px]">Entry Rationale</span>
                                      <p className="text-foreground leading-relaxed">
                                        {trade.entryReason || "Standard setup entry."}
                                      </p>
                                    </div>
                                    <div className="flex flex-col justify-between items-start md:items-end">
                                      <span className="font-bold text-muted-foreground uppercase text-[10px]">Actions</span>
                                      <Link
                                        href={`/dashboard/journal?tradeId=${trade.id}`}
                                        className="text-xs text-primary font-bold hover:underline flex items-center gap-1 mt-1"
                                      >
                                        Open in Journal <ExternalLink size={12} />
                                      </Link>
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}

        </div>
      )}

    </div>
  );
}
