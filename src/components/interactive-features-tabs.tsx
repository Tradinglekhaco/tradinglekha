"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  Target,
  BrainCircuit,
  LineChart,
  Layers,
  CheckCircle2,
  TrendingUp,
  TrendingDown,
  ShieldCheck,
  Clock,
  Sparkles,
  Flame,
  Activity,
  Zap,
} from "lucide-react";

const tabs = [
  {
    id: "journal",
    icon: BookOpen,
    label: "Smart Journal",
    tagline: "SMART JOURNALING",
    title: "Every fill, organized in seconds.",
    description: "Import broker CSV statements with 1 click or log trades manually. Trades are mapped to your rules, tagged with setups, and ready to review.",
    bullets: [
      "Zerodha, Angel One, Groww, Upstox & Dhan CSV support",
      "Fast CSV import without tedious data re-entry",
      "Setup categorization & mistake tagging",
      "Notes, tags, and execution screenshots"
    ]
  },
  {
    id: "discipline",
    icon: Target,
    label: "Discipline Tracker",
    tagline: "DISCIPLINE & HABITS",
    title: "Master your psychology and rules.",
    description: "Trading success is 90% discipline. Track daily rule adherence, habit streak scoring, and eliminate unforced behavioral errors before they compound.",
    bullets: [
      "Custom non-negotiable rule checklist",
      "Daily discipline score (9.4 / 10)",
      "Cost of indiscipline dollar calculator",
      "14-day consistency streak tracker"
    ]
  },
  {
    id: "psychology",
    icon: BrainCircuit,
    label: "Psychology & Tilt",
    tagline: "BEHAVIORAL JOURNAL",
    title: "Systematic emotion & tilt tracking.",
    description: "Pinpoint recurring loss causes, revenge trading triggers, and strategy leakages across all market regimes without guessing.",
    bullets: [
      "Multi-range evaluation (Last 10, 25, 50 trades)",
      "Root-cause recurring loss detection",
      "Psychological tilt & emotion attribution",
      "Execution grade scoring (A+ through F)"
    ]
  },
  {
    id: "analytics",
    icon: LineChart,
    label: "Analytics & P&L",
    tagline: "PERFORMANCE METRICS",
    title: "Institutional grade analytics.",
    description: "Understand your statistical edge with real-time profit factor gauges, drawdown recovery tracking, and cumulative equity curve visualizations.",
    bullets: [
      "Cumulative P&L curve with drawdown watermarks",
      "Dynamic Profit Factor & Win/Loss ratio",
      "Average hold time disparity tracking",
      "Multi-currency support (USD & INR)"
    ]
  },
  {
    id: "backtesting",
    icon: Layers,
    label: "Backtesting",
    tagline: "PLAYBOOK & STRATEGY",
    title: "Prove your edge before risking capital.",
    description: "Test your playbook setups against historical market sessions. Discover expected value (EV) and verify your statistical edge tick-by-tick.",
    bullets: [
      "Strategy playbook categorization",
      "Historical setup win rate attribution",
      "Expected Value (EV) per trade calculation",
      "Maximum consecutive loss projections"
    ]
  }
];

export function InteractiveFeaturesTabs() {
  const [activeTab, setActiveTab] = useState(tabs[0].id);
  const [isPaused, setIsPaused] = useState(false);

  // Auto-cycle through tabs every 6 seconds, pausing on hover
  useEffect(() => {
    if (isPaused) return;
    const interval = setInterval(() => {
      setActiveTab((current) => {
        const currentIndex = tabs.findIndex((t) => t.id === current);
        const nextIndex = (currentIndex + 1) % tabs.length;
        return tabs[nextIndex].id;
      });
    }, 6000);

    return () => clearInterval(interval);
  }, [isPaused]);

  const activeContent = tabs.find((t) => t.id === activeTab) || tabs[0];

  return (
    <section className="w-full max-w-[1240px] mx-auto px-6 py-24 font-sans">
      {/* Top Tab Pill Navigation */}
      <div className="flex flex-wrap items-center justify-center gap-2.5 mb-12">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              onMouseEnter={() => setIsPaused(true)}
              onMouseLeave={() => setIsPaused(false)}
              className={`relative flex items-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-all overflow-hidden ${
                isActive
                  ? "bg-white text-emerald-600 shadow-[0_0_0_2px_rgba(16,185,129,1)] dark:bg-zinc-900 dark:text-emerald-400 dark:shadow-[0_0_0_2px_rgba(52,211,153,1)]"
                  : "bg-white text-zinc-600 hover:text-zinc-900 border border-zinc-200 shadow-sm dark:bg-zinc-900 dark:text-zinc-400 dark:border-zinc-800 dark:hover:text-zinc-100"
              }`}
            >
              <Icon size={16} className={isActive ? "text-emerald-500 dark:text-emerald-400" : "text-zinc-400"} />
              <span>{tab.label}</span>
              {isActive && (
                <motion.div
                  key={activeTab + "-progress"}
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-emerald-500"
                  initial={{ width: "0%" }}
                  animate={{ width: "100%" }}
                  transition={{ duration: 6, ease: "linear" }}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Main Interactive Showcase Card */}
      <div 
        className="w-full bg-secondary dark:bg-zinc-900 rounded-[24px] border border-border p-2 shadow-sm"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        <div className="relative bg-card rounded-[20px] border border-border overflow-hidden min-h-[580px] flex flex-col justify-center p-6 md:p-12 shadow-sm">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
              className="relative z-10 w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center"
            >
              {/* Left Column: Descriptive Content */}
              <div className="lg:col-span-5 flex flex-col">
                <span className="text-emerald-500 dark:text-emerald-400 font-bold tracking-wider text-xs uppercase mb-3 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  {activeContent.tagline}
                </span>
                <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground mb-4 leading-tight">
                  {activeContent.title}
                </h2>
                <p className="text-sm md:text-base text-muted-foreground mb-6 leading-relaxed">
                  {activeContent.description}
                </p>
                <ul className="space-y-3 mb-8">
                  {activeContent.bullets.map((bullet, i) => (
                    <li key={i} className="flex items-center gap-2.5 text-xs sm:text-sm text-foreground/90 font-medium">
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 shrink-0" />
                      {bullet}
                    </li>
                  ))}
                </ul>
                <div className="flex items-center gap-2 text-emerald-500 dark:text-emerald-400 font-bold text-sm hover:gap-3 transition-all self-start cursor-pointer group">
                  <span>Explore in live dashboard</span>
                  <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
                </div>
              </div>

              {/* Right Column: Simulated Live Dashboard Window */}
              <div className="lg:col-span-7 w-full">
                <div className="relative w-full rounded-2xl bg-zinc-950 border border-zinc-800 shadow-2xl overflow-hidden flex flex-col">
                  {/* Window Browser Header Bar */}
                  <div className="px-4 py-3 bg-zinc-900/90 border-b border-zinc-800 flex items-center justify-between text-xs text-zinc-400 select-none">
                    <div className="flex items-center gap-2">
                      <div className="flex gap-1.5">
                        <div className="w-3 h-3 rounded-full bg-rose-500/80" />
                        <div className="w-3 h-3 rounded-full bg-amber-500/80" />
                        <div className="w-3 h-3 rounded-full bg-emerald-500/80" />
                      </div>
                      <div className="hidden sm:flex items-center gap-1 ml-3 px-2 py-0.5 rounded bg-zinc-800/80 text-[11px] font-mono text-zinc-300 border border-zinc-700/50">
                        <span>tradinglekha.com/dashboard/{activeTab}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] font-mono">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                      <span className="text-emerald-400 font-semibold">LIVE SIMULATION</span>
                    </div>
                  </div>

                  {/* Window Content Area (Dynamic per Tab) */}
                  <div className="p-5 sm:p-6 bg-zinc-950 text-zinc-100 flex flex-col min-h-[380px] justify-between">
                    {activeTab === "journal" && <JournalSimulation />}
                    {activeTab === "discipline" && <DisciplineSimulation />}
                    {activeTab === "psychology" && <PsychologySimulation />}
                    {activeTab === "analytics" && <AnalyticsSimulation />}
                    {activeTab === "backtesting" && <BacktestSimulation />}
                  </div>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}

/* =========================================================================
   1. AUTOMATED JOURNAL SIMULATION (Copies Trade Journal from Dashboard)
   ========================================================================= */
function JournalSimulation() {
  return (
    <div className="space-y-4">
      {/* Top Filter & Day Summary */}
      <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-zinc-200">Today's Executions</span>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-semibold">
            3 Winners • 1 Loser
          </span>
        </div>
        <div className="text-right">
          <span className="text-[10px] text-zinc-400 block font-mono">Day Net P&L</span>
          <span className="text-sm font-mono font-bold text-emerald-400">+$1,840.50</span>
        </div>
      </div>

      {/* Simulated Journal Entries */}
      <div className="space-y-2.5">
        {/* Entry 1 */}
        <div className="p-3.5 rounded-xl bg-zinc-900/80 border border-zinc-800 flex items-center justify-between hover:border-zinc-700 transition-colors">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/20">
              <TrendingUp size={16} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-zinc-100 font-mono">NIFTY 24400 CE</span>
                <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-semibold">
                  LONG
                </span>
              </div>
              <div className="text-[10px] text-zinc-400 mt-0.5 flex items-center gap-2">
                <span>15m Breakout</span>
                <span>•</span>
                <span className="text-emerald-400">100% Plan Adherence</span>
                <span>•</span>
                <span>Hold: 18m</span>
              </div>
            </div>
          </div>
          <div className="text-right font-mono">
            <span className="text-xs font-bold text-emerald-400">+$1,240.00</span>
            <span className="text-[10px] text-zinc-500 block">Exit @ 142.50</span>
          </div>
        </div>

        {/* Entry 2 */}
        <div className="p-3.5 rounded-xl bg-zinc-900/80 border border-zinc-800 flex items-center justify-between hover:border-zinc-700 transition-colors">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/20">
              <TrendingUp size={16} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-zinc-100 font-mono">RELIANCE</span>
                <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 font-semibold">
                  SHORT
                </span>
              </div>
              <div className="text-[10px] text-zinc-400 mt-0.5 flex items-center gap-2">
                <span>VWAP Reversal</span>
                <span>•</span>
                <span className="text-zinc-300">Calm Mindset</span>
                <span>•</span>
                <span>Hold: 36m</span>
              </div>
            </div>
          </div>
          <div className="text-right font-mono">
            <span className="text-xs font-bold text-emerald-400">+$850.50</span>
            <span className="text-[10px] text-zinc-500 block">Exit @ 2,890.00</span>
          </div>
        </div>

        {/* Entry 3 (Disciplined Loss) */}
        <div className="p-3.5 rounded-xl bg-zinc-900/80 border border-zinc-800 flex items-center justify-between hover:border-zinc-700 transition-colors">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-rose-500/10 text-rose-400 flex items-center justify-center shrink-0 border border-rose-500/20">
              <TrendingDown size={16} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-zinc-100 font-mono">BANKNIFTY 51200 PE</span>
                <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-semibold">
                  LONG
                </span>
              </div>
              <div className="text-[10px] text-zinc-400 mt-0.5 flex items-center gap-2">
                <span>Pullback Continuation</span>
                <span>•</span>
                <span className="text-zinc-400">Mechanical SL Exit</span>
              </div>
            </div>
          </div>
          <div className="text-right font-mono">
            <span className="text-xs font-bold text-rose-400">-$250.00</span>
            <span className="text-[10px] text-zinc-500 block">-1.0R Risk</span>
          </div>
        </div>
      </div>

      {/* Real-time sync confirmation bar */}
      <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-between text-[11px]">
        <span className="text-emerald-400 font-medium flex items-center gap-1.5">
          <Zap size={13} /> Verified CSV Statement Import (Zerodha, Angel One, Groww, Dhan)
        </span>
        <span className="text-zinc-400 font-mono text-[10px]">1-Click Import &amp; Tag</span>
      </div>
    </div>
  );
}

/* =========================================================================
   2. Discipline Tracker SIMULATION (Copies Discipline Tracker from Dashboard)
   ========================================================================= */
function DisciplineSimulation() {
  return (
    <div className="space-y-4">
      {/* Top Discipline Score Card */}
      <div className="p-4 rounded-xl bg-zinc-900/90 border border-zinc-800 flex items-center justify-between">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-emerald-500/10 text-emerald-400 font-black flex flex-col items-center justify-center border border-emerald-500/20 leading-none">
            <span className="text-sm font-mono">9.4</span>
            <span className="text-[8px] uppercase tracking-wider text-zinc-400 mt-0.5">/ 10</span>
          </div>
          <div>
            <div className="text-xs font-bold text-zinc-100 flex items-center gap-2">
              <span>Discipline Habit Score</span>
              <span className="text-[10px] font-mono px-2 py-0.2 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center gap-1">
                <Flame size={11} /> 14-Day Streak
              </span>
            </div>
            <div className="text-[11px] text-zinc-400 mt-0.5">
              Zero unforced errors or emotional deviations today.
            </div>
          </div>
        </div>
        <div className="text-right font-mono">
          <span className="text-[10px] text-zinc-500 uppercase block">Leak Cost</span>
          <span className="text-xs font-bold text-emerald-400">$0.00</span>
        </div>
      </div>

      {/* Rules Checklist */}
      <div className="space-y-2">
        <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 block px-1">
          Active Session Rules Checklist
        </span>
        <div className="space-y-1.5">
          {[
            { text: "Never risk more than 1.5% of total capital per trade", status: "Followed", pass: true },
            { text: "No entries during high-impact market news releases", status: "Followed", pass: true },
            { text: "Cut losers mechanically at pre-defined Stop Loss (no hoping)", status: "Followed", pass: true },
            { text: "Max 3 trades per session limit (Current: 3/3 executions)", status: "Limit Met", pass: true },
          ].map((rule, idx) => (
            <div
              key={idx}
              className="p-2.5 rounded-lg bg-zinc-900/60 border border-zinc-800/80 flex items-center justify-between text-xs"
            >
              <div className="flex items-center gap-2 text-zinc-200">
                <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
                <span className="text-[11px]">{rule.text}</span>
              </div>
              <span className="text-[10px] font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 shrink-0 ml-2">
                {rule.status}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* 5-Day Consistency Heatmap Strip */}
      <div className="flex items-center justify-between p-2.5 rounded-lg bg-zinc-900/40 border border-zinc-800 text-[10px] font-mono text-zinc-400">
        <span>WEEKLY ADHERENCE:</span>
        <div className="flex gap-2 font-bold">
          <span className="text-emerald-400">MON 100%</span>
          <span className="text-emerald-400">TUE 100%</span>
          <span className="text-emerald-400">WED 100%</span>
          <span className="text-amber-400">THU 85%</span>
          <span className="text-emerald-400">FRI 100%</span>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   3. PSYCHOLOGY & TILT SIMULATION (Replaces AI Coach)
   ========================================================================= */
function PsychologySimulation() {
  return (
    <div className="space-y-4">
      {/* Top Coach Verdict Card */}
      <div className="p-4 rounded-xl bg-zinc-900/90 border border-zinc-800 flex items-center justify-between">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-400 font-black flex items-center justify-center border border-indigo-500/20 text-base font-mono">
            A+
          </div>
          <div>
            <div className="text-xs font-bold text-zinc-100 flex items-center gap-2">
              <span>Disciplined Execution Edge</span>
              <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 border border-zinc-700">
                Last 10 Trades Evaluated
              </span>
            </div>
            <p className="text-[11px] text-zinc-400 mt-0.5">
              8 of your last 10 trades strictly adhered to rules. Positive expectancy confirmed.
            </p>
          </div>
        </div>
      </div>

      {/* Two Quantitative Behavioral KPI Cards */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="p-3 rounded-lg bg-zinc-900/60 border border-zinc-800">
          <span className="text-[10px] font-mono uppercase text-zinc-400 block mb-0.5">Plan Adherence Rate</span>
          <span className="text-sm font-mono font-bold text-emerald-400">80% (8/10 Followed)</span>
          <span className="text-[10px] text-zinc-500 block mt-0.5">+$2,450 net on disciplined entries</span>
        </div>
        <div className="p-3 rounded-lg bg-zinc-900/60 border border-zinc-800">
          <span className="text-[10px] font-mono uppercase text-zinc-400 block mb-0.5">Optimal Mindset State</span>
          <span className="text-sm font-mono font-bold text-indigo-400">Confident (+$1,850 P&L)</span>
          <span className="text-[10px] text-zinc-500 block mt-0.5">75% win rate when calm & focused</span>
        </div>
      </div>

      {/* Behavioral Pattern Finding */}
      <div className="p-3.5 rounded-xl bg-zinc-900/70 border border-zinc-800 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[9px] uppercase font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            EDGE DRIVER CONFIRMED
          </span>
          <span className="text-[10px] font-mono font-bold text-emerald-400">+$2,100 Profit</span>
        </div>
        <h4 className="text-xs font-bold text-zinc-100">Setup Expectancy: 15m Breakout Continuation</h4>
        <p className="text-[11px] text-zinc-400 leading-relaxed">
          Zero unforced errors detected on Breakout setups executed after 10:15 AM. Holding losers longer than winners eliminated across the sample.
        </p>
        <div className="pt-2 border-t border-zinc-800/80 text-[10px] text-zinc-300 font-medium flex items-center gap-1.5">
          <span className="text-emerald-400 font-bold">DISCIPLINE RULE:</span>
          <span>Size scaling permitted on A+ confirmed Breakout formations.</span>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   4. ANALYTICS & P&L SIMULATION (Copies Cumulative Analytics from Dashboard)
   ========================================================================= */
function AnalyticsSimulation() {
  return (
    <div className="space-y-4">
      {/* Header Stat & Equity Trajectory */}
      <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] uppercase font-mono tracking-wider text-zinc-400 block">Net Cumulative P&L</span>
            <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 border border-zinc-700">Verified Sample Dataset</span>
          </div>
          <span className="text-xl font-bold font-mono text-zinc-100">+$38,940.00</span>
        </div>
        <div className="text-right">
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold">
            +24.6% This Month
          </span>
        </div>
      </div>

      {/* Mini SVG Equity Curve with Gradient */}
      <div className="relative w-full h-24 bg-zinc-900/40 rounded-xl p-2 border border-zinc-800/80 overflow-hidden">
        <svg className="w-full h-full overflow-visible" viewBox="0 0 100 40" preserveAspectRatio="none">
          <defs>
            <linearGradient id="equitySimGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
            </linearGradient>
          </defs>
          {/* Shaded Area */}
          <path
            d="M0,36 C15,34 25,37 40,24 C55,18 65,26 80,10 C90,4 95,8 100,2 L100,40 L0,40 Z"
            fill="url(#equitySimGradient)"
          />
          {/* Curve Stroke */}
          <path
            d="M0,36 C15,34 25,37 40,24 C55,18 65,26 80,10 C90,4 95,8 100,2"
            fill="none"
            stroke="#10b981"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {/* 4 Performance Metric Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
        <div className="p-2.5 rounded-lg bg-zinc-900/60 border border-zinc-800">
          <span className="text-[9px] uppercase font-mono text-zinc-400 block">Win Rate</span>
          <span className="text-xs font-mono font-bold text-zinc-100">68.4%</span>
          <span className="text-[9px] text-zinc-500 block">48W / 22L</span>
        </div>
        <div className="p-2.5 rounded-lg bg-zinc-900/60 border border-zinc-800">
          <span className="text-[9px] uppercase font-mono text-zinc-400 block">Profit Factor</span>
          <span className="text-xs font-mono font-bold text-emerald-400">2.42</span>
          <span className="text-[9px] text-zinc-500 block">Institutional</span>
        </div>
        <div className="p-2.5 rounded-lg bg-zinc-900/60 border border-zinc-800">
          <span className="text-[9px] uppercase font-mono text-zinc-400 block">Avg Win / Loss</span>
          <span className="text-xs font-mono font-bold text-zinc-100">2.9x</span>
          <span className="text-[9px] text-zinc-500 block">$620 vs $210</span>
        </div>
        <div className="p-2.5 rounded-lg bg-zinc-900/60 border border-zinc-800">
          <span className="text-[9px] uppercase font-mono text-zinc-400 block">Max Drawdown</span>
          <span className="text-xs font-mono font-bold text-zinc-100">-3.8%</span>
          <span className="text-[9px] text-emerald-400 block">Recovered</span>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   5. BACKTESTING SIMULATION (Copies Playbook / Strategy Validation)
   ========================================================================= */
function BacktestSimulation() {
  return (
    <div className="space-y-4">
      {/* Strategy Header */}
      <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3">
        <div>
          <span className="text-[10px] uppercase font-mono tracking-wider text-zinc-400 block">Strategy Playbook</span>
          <span className="text-sm font-bold font-mono text-zinc-100">15m Liquidity Sweep Reversal</span>
        </div>
        <div className="text-right">
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 border border-zinc-700 font-semibold">
            240 Historical Sessions
          </span>
        </div>
      </div>

      {/* Backtest Statistics Matrix */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
        <div className="p-2.5 rounded-lg bg-zinc-900/60 border border-zinc-800">
          <span className="text-[9px] uppercase font-mono text-zinc-400 block">Expected Value</span>
          <span className="text-xs font-mono font-bold text-emerald-400">+$340 / trade</span>
          <span className="text-[9px] text-zinc-500 block">Net edge</span>
        </div>
        <div className="p-2.5 rounded-lg bg-zinc-900/60 border border-zinc-800">
          <span className="text-[9px] uppercase font-mono text-zinc-400 block">Sim Win Rate</span>
          <span className="text-xs font-mono font-bold text-zinc-100">64.2%</span>
          <span className="text-[9px] text-zinc-500 block">154 / 240 trades</span>
        </div>
        <div className="p-2.5 rounded-lg bg-zinc-900/60 border border-zinc-800">
          <span className="text-[9px] uppercase font-mono text-zinc-400 block">Sharpe Ratio</span>
          <span className="text-xs font-mono font-bold text-indigo-400">2.18</span>
          <span className="text-[9px] text-zinc-500 block">High risk-adj</span>
        </div>
        <div className="p-2.5 rounded-lg bg-zinc-900/60 border border-zinc-800">
          <span className="text-[9px] uppercase font-mono text-zinc-400 block">Max Consec Losses</span>
          <span className="text-xs font-mono font-bold text-zinc-100">3 trades</span>
          <span className="text-[9px] text-zinc-500 block">Low variance</span>
        </div>
      </div>

      {/* Visual Replay Candle & Execution Representation */}
      <div className="p-3.5 rounded-xl bg-zinc-900/70 border border-zinc-800 space-y-2">
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-zinc-300 font-mono font-semibold flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            Execution Replay: Entry @ 24,180 • SL @ 24,140 • TP @ 24,280 (1:2.5 R:R)
          </span>
          <span className="text-emerald-400 font-mono font-bold text-[10px]">+2.5R HIT</span>
        </div>
        <div className="h-2 w-full bg-zinc-800 rounded-full overflow-hidden flex">
          <div className="h-full bg-rose-500/80 w-[28%]" title="Stop Loss Distance" />
          <div className="h-full bg-emerald-500 w-[72%]" title="Take Profit Reached" />
        </div>
        <div className="flex justify-between text-[10px] font-mono text-zinc-500 pt-0.5">
          <span>Risk: 40 pts</span>
          <span className="text-emerald-400">Target Reached: 100 pts gain</span>
        </div>
      </div>

      {/* Playbook Edge Tag */}
      <div className="p-2 rounded-lg bg-zinc-900/50 border border-zinc-800 flex items-center justify-between text-[11px] font-mono text-zinc-400">
        <span>STATISTICAL SIGNIFICANCE:</span>
        <span className="text-emerald-400 font-bold">p &lt; 0.01 (High Conviction Edge)</span>
      </div>
    </div>
  );
}
