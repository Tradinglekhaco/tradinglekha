"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  BrainCircuit,
  AlertCircle,
  CheckCircle2,
  TrendingUp,
  TrendingDown,
  RefreshCw,
  Clock,
  Sparkles,
  ShieldAlert,
  ArrowRight,
  Filter,
  Activity,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { formatNumberSystem } from "@/lib/utils";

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
  openedAt: string;
  emotion: string;
  setup: string;
  followedPlan: boolean;
  holdMinutes: number | null;
  verdict: string;
}

interface AnalysisData {
  hasData: boolean;
  range: string;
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
  analyzedTrades?: AnalyzedTrade[];
  analyzedAt?: string;
}

const RANGE_OPTIONS = [
  { id: "10", label: "Last 10 Trades", desc: "Immediate session feedback" },
  { id: "25", label: "Last 25 Trades", desc: "Short-term habit trend" },
  { id: "50", label: "Last 50 Trades", desc: "Medium-term pattern analysis" },
  { id: "all", label: "All Trades", desc: "Complete account history" },
];

export function CoachClient() {
  const [selectedRange, setSelectedRange] = useState<string>("10");
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<AnalysisData | null>(null);

  const fetchAnalysis = async (range: string) => {
    setLoading(true);
    try {
      const res = await fetch("/api/ai/coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ range }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Analysis failed");
      setData(json);
    } catch (err: any) {
      toast.error("Analysis Failed", { description: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalysis(selectedRange);
  }, [selectedRange]);

  const handleRangeChange = (newRange: string) => {
    if (newRange === selectedRange) return;
    setSelectedRange(newRange);
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-16 animate-in fade-in duration-300">
      {/* Header & Range Selector */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 border-b border-border pb-6">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              AI Behavioral Coach
            </h1>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-secondary text-muted-foreground border border-border">
              Pattern Diagnostics
            </span>
          </div>
          <p className="text-muted-foreground text-sm mt-1">
            Analyzing recurring loss causes, psychological friction, and rule adherence across selected trade samples.
          </p>
        </div>

        {/* Range Selection Pills */}
        <div className="flex flex-wrap items-center gap-1.5 bg-secondary/50 p-1.5 rounded-xl border border-border relative">
          {RANGE_OPTIONS.map((opt) => {
            const isActive = selectedRange === opt.id;
            return (
              <button
                key={opt.id}
                onClick={() => handleRangeChange(opt.id)}
                disabled={loading}
                className={`relative px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-50 ${
                  isActive
                    ? "text-foreground font-bold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="coach-range-pill"
                    className="absolute inset-0 bg-card rounded-lg shadow-xs border border-border"
                    transition={{ type: "spring", stiffness: 450, damping: 32 }}
                  />
                )}
                <span className="relative z-10">{opt.label}</span>
              </button>
            );
          })}
          <button
            onClick={() => fetchAnalysis(selectedRange)}
            disabled={loading}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-card transition-colors disabled:opacity-50 ml-1"
            title="Refresh Analysis"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {loading && !data && (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-10 h-10 border-2 border-border border-t-foreground rounded-full animate-spin mb-4" />
          <h3 className="font-semibold text-foreground text-base">Evaluating Selected Trades...</h3>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm">
            Scanning entry/exit timestamps, plan checklist violations, and emotional correlations.
          </p>
        </div>
      )}

      {data && !data.hasData && (
        <div className="bg-card border border-border rounded-xl p-12 text-center max-w-md mx-auto">
          <div className="w-12 h-12 bg-secondary rounded-full flex items-center justify-center mx-auto mb-4 text-muted-foreground">
            <Sparkles size={20} />
          </div>
          <h3 className="font-bold text-foreground text-base mb-1">No Trades Found</h3>
          <p className="text-xs text-muted-foreground mb-4">{data.message}</p>
        </div>
      )}

      {data && data.hasData && data.metrics && (
        <>
          {/* Executive Verdict Banner */}
          <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-1.5 max-w-2xl">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                    Sample Verdict • {data.analyzedTradesCount} Trades Analyzed
                  </span>
                  {data.analyzedAt && (
                    <span className="text-[10px] text-muted-foreground">
                      ({new Date(data.analyzedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })})
                    </span>
                  )}
                </div>
                <h2 className="text-xl font-bold text-foreground">
                  {data.verdict?.headline}
                </h2>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {data.verdict?.summary}
                </p>
              </div>

              <div className="flex items-center gap-6 shrink-0 bg-secondary/30 border border-border px-5 py-3.5 rounded-xl self-start md:self-auto">
                <div className="text-center">
                  <span className="text-[10px] font-semibold text-muted-foreground uppercase block">Execution Grade</span>
                  <span className="text-3xl font-black text-foreground tracking-tight">{data.verdict?.grade}</span>
                </div>
                <div className="h-8 w-px bg-border" />
                <div className="text-center">
                  <span className="text-[10px] font-semibold text-muted-foreground uppercase block">Plan Adherence</span>
                  <span className="text-xl font-bold text-foreground">{data.metrics.planAdherenceRate}%</span>
                </div>
              </div>
            </div>
          </div>

          {/* Sample Metrics Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <div className="p-4 rounded-xl border border-border bg-card">
              <span className="text-[11px] font-semibold text-muted-foreground block mb-1">Sample P&L</span>
              <span className={`text-lg font-bold font-mono ${data.metrics.totalPnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                {data.metrics.totalPnl >= 0 ? "+" : ""}${formatNumberSystem(Math.abs(data.metrics.totalPnl), "USD")}
              </span>
            </div>
            <div className="p-4 rounded-xl border border-border bg-card">
              <span className="text-[11px] font-semibold text-muted-foreground block mb-1">Win Rate</span>
              <span className="text-lg font-bold font-mono text-foreground">{data.metrics.winRate}%</span>
            </div>
            <div className="p-4 rounded-xl border border-border bg-card">
              <span className="text-[11px] font-semibold text-muted-foreground block mb-1">Profit Factor</span>
              <span className="text-lg font-bold font-mono text-foreground">{data.metrics.profitFactor}</span>
            </div>
            <div className="p-4 rounded-xl border border-border bg-card">
              <span className="text-[11px] font-semibold text-muted-foreground block mb-1">Avg Hold (Loss vs Win)</span>
              <span className="text-xs font-mono font-medium text-foreground">
                <span className="text-muted-foreground">Loss:</span> {data.metrics.avgHoldLoss}m • <span className="text-muted-foreground">Win:</span> {data.metrics.avgHoldWin}m
              </span>
            </div>
          </div>

          {/* SECTION: WHAT THE AI FOUND IN THESE TRADES */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-foreground">
                  What the AI Found in These Trades
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Algorithmic breakdown of recurring failure modes, cognitive biases, and proven edge points.
                </p>
              </div>
              <span className="text-xs font-mono text-muted-foreground">
                {data.findings?.length || 0} Key Observations
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {data.findings && data.findings.length > 0 ? (
                data.findings.map((f, idx) => (
                  <div
                    key={idx}
                    className="p-5 rounded-xl border border-border bg-card space-y-3 relative overflow-hidden flex flex-col justify-between"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span
                          className={`text-[9px] uppercase font-mono font-bold px-2 py-0.5 rounded border ${
                            f.category === "LOSS_CAUSE"
                              ? "bg-rose-500/10 text-rose-500 border-rose-500/20"
                              : f.category === "DISCIPLINE"
                              ? "bg-amber-500/10 text-amber-500 border-amber-500/20"
                              : f.category === "EMOTION"
                              ? "bg-sky-500/10 text-sky-500 border-sky-500/20"
                              : "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                          }`}
                        >
                          {f.category.replace("_", " ")}
                        </span>
                        <span className="text-xs font-mono font-bold text-foreground">
                          {f.impact}
                        </span>
                      </div>

                      <h4 className="text-sm font-bold text-foreground leading-snug">
                        {f.title}
                      </h4>

                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {f.observation}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-border/60 bg-secondary/20 -mx-5 -mb-5 px-5 py-3 rounded-b-xl">
                      <div className="text-[11px] text-foreground font-medium flex items-start gap-1.5">
                        <span className="text-muted-foreground shrink-0 font-mono text-[10px] uppercase">Prescription:</span>
                        <span>{f.prescription}</span>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="col-span-2 p-8 rounded-xl border border-border bg-card text-center text-xs text-muted-foreground">
                  No critical leak patterns detected across this sample. Continue executing according to your trade plan.
                </div>
              )}
            </div>
          </div>

          {/* SECTION: TRADE TIMELINE IN THIS SAMPLE */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-foreground">
                  Sample Trade-by-Trade Breakdown
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Individual executions analyzed in the {data.range === "all" ? "full" : `last ${data.range}`} trade sample.
                </p>
              </div>
            </div>

            <div className="border border-border rounded-xl bg-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-secondary/40 border-b border-border text-[10px] uppercase font-mono text-muted-foreground">
                    <tr>
                      <th className="py-2.5 px-4">Date</th>
                      <th className="py-2.5 px-4">Symbol</th>
                      <th className="py-2.5 px-4">Side</th>
                      <th className="py-2.5 px-4">Setup</th>
                      <th className="py-2.5 px-4">State</th>
                      <th className="py-2.5 px-4">Plan Followed</th>
                      <th className="py-2.5 px-4 text-right">Realized P&L</th>
                      <th className="py-2.5 px-4">AI Verdict</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {data.analyzedTrades && data.analyzedTrades.length > 0 ? (
                      data.analyzedTrades.map((t) => (
                        <tr key={t.id} className="hover:bg-secondary/20 transition-colors">
                          <td className="py-3 px-4 font-mono text-[11px] text-muted-foreground">
                            {new Date(t.openedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                          </td>
                          <td className="py-3 px-4 font-bold text-foreground">{t.symbol}</td>
                          <td className="py-3 px-4">
                            <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-secondary text-muted-foreground border border-border">
                              {t.side}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-muted-foreground">{typeof t.setup === "object" && t.setup !== null ? (t.setup as any).name : t.setup}</td>
                          <td className="py-3 px-4 text-muted-foreground">{t.emotion}</td>
                          <td className="py-3 px-4">
                            <span
                              className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${
                                t.followedPlan
                                  ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                                  : "bg-rose-500/10 text-rose-500 border-rose-500/20"
                              }`}
                            >
                              {t.followedPlan ? "Followed" : "Broken"}
                            </span>
                          </td>
                          <td className={`py-3 px-4 text-right font-mono font-bold ${t.realizedPnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                            {t.realizedPnl >= 0 ? "+" : ""}${formatNumberSystem(Math.abs(t.realizedPnl), "USD")}
                          </td>
                          <td className="py-3 px-4">
                            <span className="text-[11px] font-medium text-foreground">
                              {t.verdict}
                            </span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={8} className="py-6 text-center text-xs text-muted-foreground">
                          No trades found in this range.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
