"use client";

import React, { useState, useEffect } from "react";
import {
  Upload,
  Cpu,
  CheckCircle2,
  LayoutDashboard,
  Calendar,
  Trophy,
  Image as ImageIcon,
  Target,
} from "lucide-react";
import { motion } from "framer-motion";

const steps = [
  {
    id: 1,
    title: "Image Upload",
    icon: Upload,
    desc: "Drag & drop your broker screenshot.",
  },
  {
    id: 2,
    title: "AI Analysis",
    icon: Cpu,
    desc: "Extracting tickers, entry/exit, & P&L.",
  },
  {
    id: 3,
    title: "Manual Review",
    icon: CheckCircle2,
    desc: "Confirm data and add your tags.",
  },
  {
    id: 4,
    title: "Live Dashboard",
    icon: LayoutDashboard,
    desc: "Edge metrics automatically update.",
  },
  {
    id: 5,
    title: "Trade History",
    icon: Calendar,
    desc: "Seamlessly logged into your history.",
  },
  {
    id: 6,
    title: "Leaderboard",
    icon: Trophy,
    desc: "See your rank climb amongst peers.",
  },
];

export function AiAnalyzerFlow() {
  const [activeStep, setActiveStep] = useState(1);

  // Auto cycle steps for demo purposes
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveStep((prev) => (prev % 6) + 1);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  return (
    <section className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 py-12 sm:py-16 md:py-24 font-sans border-t border-border/50 mt-8 sm:mt-12 overflow-hidden">
      <div className="mb-8 sm:mb-16">
        <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-foreground">
          From screenshot <span className="text-emerald-500">to insights.</span>
        </h2>
        <p className="text-sm sm:text-base text-muted-foreground mt-3 sm:mt-4 max-w-2xl">
          No broker API? No problem. Just drop a screenshot of your execution
          platform and watch our AI instantly log your trade and update your
          edge profile.
        </p>
      </div>

      <div className="flex flex-col lg:flex-row gap-8 lg:gap-12 items-center">
        {/* Left Sidebar Steps */}
        <div className="w-full lg:w-1/3 flex flex-col gap-2.5 sm:gap-3 lg:gap-4 relative">
          {/* Vertical connection line */}
          <div className="absolute left-6 top-10 bottom-10 w-[2px] bg-border z-0 hidden lg:block" />

          {steps.map((step) => {
            const isActive = step.id === activeStep;
            const isPast = step.id < activeStep;

            return (
              <div
                key={step.id}
                onClick={() => setActiveStep(step.id)}
                className={`relative z-10 flex gap-3 lg:gap-4 p-2.5 sm:p-3 lg:p-4 rounded-xl sm:rounded-2xl cursor-pointer transition-all duration-300 ${isActive ? "bg-card shadow-lg border border-border scale-[1.02]" : "hover:bg-muted/30"}`}
              >
                <div
                  className={`w-9 h-9 sm:w-10 sm:h-10 lg:w-12 lg:h-12 rounded-full shrink-0 flex items-center justify-center border-2 transition-colors duration-300 ${
                    isActive
                      ? "bg-emerald-500 border-emerald-500 text-white"
                      : isPast
                        ? "bg-emerald-500/20 border-emerald-500 text-emerald-500"
                        : "bg-background border-border text-muted-foreground"
                  }`}
                >
                  <step.icon className="w-4 h-4 lg:w-5 lg:h-5" />
                </div>
                <div>
                  <h4
                    className={`font-bold text-sm sm:text-base lg:text-lg transition-colors ${isActive ? "text-foreground" : "text-muted-foreground"}`}
                  >
                    {step.title}
                  </h4>
                  <p className="text-xs lg:text-sm text-muted-foreground mt-0.5 sm:mt-1 leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Dynamic Visualization */}
        <div className="w-full lg:w-2/3 h-[320px] sm:h-[400px] lg:h-[450px] bg-card rounded-2xl sm:rounded-3xl lg:rounded-[2.5rem] border border-border shadow-[0_8px_30px_rgba(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.2)] p-4 lg:p-6 relative overflow-hidden flex items-center justify-center">
          {/* Subtle Grid Background */}
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]" />

          {/* STEP 1: Upload */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{
              opacity: activeStep === 1 ? 1 : 0,
              scale: activeStep === 1 ? 1 : 0.9,
              zIndex: activeStep === 1 ? 20 : 0,
            }}
            className="absolute flex flex-col items-center justify-center"
          >
            <div className="w-56 h-40 lg:w-64 lg:h-48 border-2 border-dashed border-border rounded-2xl flex flex-col items-center justify-center bg-muted/50 dark:bg-zinc-900/50">
              <ImageIcon className="w-10 h-10 lg:w-12 lg:h-12 text-muted-foreground mb-4" />
              <div className="text-sm font-bold text-muted-foreground dark:text-zinc-300">
                Drop screenshot here
              </div>
              <div className="text-xs text-muted-foreground mt-2">PNL.png</div>
            </div>
            <div className="mt-6 lg:mt-8">
              <div className="px-5 py-2 lg:px-6 lg:py-2 bg-emerald-500 text-white font-bold rounded-full text-xs lg:text-sm shadow-lg shadow-emerald-500/20">
                Processing Upload...
              </div>
            </div>
          </motion.div>

          {/* STEP 2: AI Analysis */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{
              opacity: activeStep === 2 ? 1 : 0,
              scale: activeStep === 2 ? 1 : 0.9,
              zIndex: activeStep === 2 ? 20 : 0,
            }}
            className="absolute w-full max-w-[280px] lg:max-w-sm px-4 lg:px-0"
          >
            <div className="bg-zinc-900 rounded-xl p-5 lg:p-6 border border-zinc-800 shadow-2xl overflow-hidden relative">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-emerald-500 to-transparent animate-[shimmer_2s_infinite]" />
              <div className="flex items-center gap-3 mb-4 lg:mb-6">
                <Cpu className="w-5 h-5 lg:w-6 lg:h-6 text-emerald-400 animate-pulse" />
                <span className="text-white font-mono text-xs lg:text-sm">
                  Vision AI Analyzing...
                </span>
              </div>
              <div className="space-y-2 lg:space-y-3 font-mono text-[10px] lg:text-xs">
                <div className="flex justify-between text-muted-foreground">
                  <span>Ticker found:</span>{" "}
                  <span className="text-emerald-400">NVDA</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Direction:</span>{" "}
                  <span className="text-emerald-400">LONG</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Entry Price:</span>{" "}
                  <span className="text-emerald-400">$118.50</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Exit Price:</span>{" "}
                  <span className="text-emerald-400">$121.20</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Net P&L:</span>{" "}
                  <span className="text-emerald-400">+$2,450.00</span>
                </div>
              </div>
            </div>
          </motion.div>

          {/* STEP 3: Manual Review */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{
              opacity: activeStep === 3 ? 1 : 0,
              scale: activeStep === 3 ? 1 : 0.9,
              zIndex: activeStep === 3 ? 20 : 0,
            }}
            className="absolute w-full max-w-[280px] lg:max-w-sm px-4 lg:px-0"
          >
            <div className="bg-card rounded-2xl p-4 lg:p-6 border border-border shadow-xl">
              <h4 className="font-bold text-foreground mb-3 lg:mb-4 flex items-center gap-2 text-sm lg:text-base">
                <CheckCircle2 className="w-4 h-4 lg:w-5 lg:h-5 text-emerald-500" />{" "}
                Review Trade Entry
              </h4>

              <div className="space-y-3 lg:space-y-4">
                <div className="flex gap-3 lg:gap-4">
                  <div className="w-1/2">
                    <label className="text-[10px] lg:text-xs font-semibold text-muted-foreground">
                      Ticker
                    </label>
                    <div className="w-full p-2 bg-muted/50 rounded-lg border border-border text-xs lg:text-sm font-bold text-foreground">
                      NVDA
                    </div>
                  </div>
                  <div className="w-1/2">
                    <label className="text-[10px] lg:text-xs font-semibold text-muted-foreground">
                      P&L
                    </label>
                    <div className="w-full p-2 bg-emerald-500/10 rounded-lg border border-emerald-500/20 text-xs lg:text-sm font-bold text-emerald-600 dark:text-emerald-400">
                      +$2,450.00
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-[10px] lg:text-xs font-semibold text-muted-foreground mb-1 block">
                    Add Custom Tags
                  </label>
                  <div className="flex gap-2">
                    <span className="text-[9px] lg:text-[10px] px-2 py-1 rounded bg-muted border border-border text-foreground font-medium">
                      Earnings Play
                    </span>
                    <span className="text-[9px] lg:text-[10px] px-2 py-1 rounded bg-muted border border-border text-foreground font-medium">
                      + Add Tag
                    </span>
                  </div>
                </div>

                <button className="w-full py-2 lg:py-3 bg-foreground text-background font-bold rounded-xl text-xs lg:text-sm mt-1 lg:mt-2 hover:opacity-90">
                  Save to Journal
                </button>
              </div>
            </div>
          </motion.div>

          {/* STEP 4: Dashboard Update */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{
              opacity: activeStep === 4 ? 1 : 0,
              scale: activeStep === 4 ? 1 : 0.9,
              zIndex: activeStep === 4 ? 20 : 0,
            }}
            className="absolute w-full max-w-[300px] lg:max-w-lg px-2 lg:px-0"
          >
            <div className="bg-card rounded-2xl p-4 lg:p-6 border border-border shadow-2xl">
              <div className="flex items-center justify-between mb-4 lg:mb-6 border-b border-border pb-3 lg:pb-4">
                <div className="font-serif text-lg lg:text-xl text-foreground">
                  Dashboard
                </div>
                <div className="text-[10px] lg:text-xs text-emerald-500 font-bold bg-emerald-500/10 px-2 py-1 rounded">
                  Live Update
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 lg:gap-4">
                <div className="p-3 lg:p-4 bg-muted/30 rounded-xl border border-border/50 relative overflow-hidden">
                  <div className="text-[10px] lg:text-xs text-muted-foreground mb-1">
                    Total Net P&L
                  </div>
                  <div className="text-lg lg:text-2xl font-bold text-foreground relative">
                    <motion.span
                      key="pnl"
                      initial={{ y: 20, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      className="inline-block text-emerald-500"
                    >
                      $45,200
                    </motion.span>
                  </div>
                </div>
                <div className="p-3 lg:p-4 bg-muted/30 rounded-xl border border-border/50">
                  <div className="text-[10px] lg:text-xs text-muted-foreground mb-1">
                    Win Rate
                  </div>
                  <div className="text-lg lg:text-2xl font-bold text-foreground">
                    68%
                  </div>
                </div>
              </div>

              <div className="mt-3 lg:mt-4 p-2 lg:p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-lg flex items-center gap-2 lg:gap-3">
                <div className="w-6 h-6 lg:w-8 lg:h-8 rounded-full bg-emerald-500/20 flex items-center justify-center shrink-0">
                  <Target className="w-3 h-3 lg:w-4 lg:h-4 text-emerald-600" />
                </div>
                <div>
                  <div className="text-[10px] lg:text-xs font-bold text-emerald-700 dark:text-emerald-400">
                    New Edge Discovered!
                  </div>
                  <div className="text-[9px] lg:text-[10px] text-emerald-600/70 dark:text-emerald-400/70">
                    NVDA plays are highly profitable.
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
          {/* STEP 5: Trade History */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{
              opacity: activeStep === 5 ? 1 : 0,
              scale: activeStep === 5 ? 1 : 0.9,
              zIndex: activeStep === 5 ? 20 : -10,
            }}
            className="absolute w-full max-w-[300px] lg:max-w-lg px-2 lg:px-0 pointer-events-none"
          >
            <div className="bg-card rounded-2xl p-4 lg:p-6 border border-border shadow-2xl">
              <div className="flex items-center gap-2 mb-4 border-b border-border pb-2">
                <Calendar className="w-5 h-5 text-emerald-500" />
                <h4 className="font-bold text-foreground">Trade Log</h4>
              </div>
              <div className="space-y-2">
                {[1, 2, 3].map((_, i) => (
                  <div
                    key={i}
                    className="flex justify-between items-center p-2 lg:p-3 bg-muted/30 rounded-lg border border-border/50"
                  >
                    <div>
                      <div className="font-bold text-xs lg:text-sm">
                        {i === 0 ? "NVDA" : i === 1 ? "TSLA" : "AAPL"}
                      </div>
                      <div className="text-[9px] lg:text-[10px] text-muted-foreground">
                        {i === 0
                          ? "Just now"
                          : i === 1
                            ? "2 hours ago"
                            : "Yesterday"}
                      </div>
                    </div>
                    <div
                      className={
                        i === 1
                          ? "text-rose-500 font-bold text-xs lg:text-sm"
                          : "text-emerald-500 font-bold text-xs lg:text-sm"
                      }
                    >
                      {i === 0 ? "+$2,450" : i === 1 ? "-$340" : "+$1,200"}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>

          {/* STEP 6: Leaderboard */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{
              opacity: activeStep === 6 ? 1 : 0,
              scale: activeStep === 6 ? 1 : 0.9,
              zIndex: activeStep === 6 ? 20 : -10,
            }}
            className="absolute w-full max-w-[300px] lg:max-w-lg px-2 lg:px-0 pointer-events-none"
          >
            <div className="bg-card rounded-2xl p-4 lg:p-6 border border-border shadow-2xl relative overflow-hidden">
              <div className="absolute -right-4 -top-4 w-24 h-24 bg-emerald-500/10 rounded-full blur-2xl" />
              <div className="flex items-center justify-between mb-4 border-b border-border pb-2">
                <div className="flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-yellow-500" />
                  <h4 className="font-bold text-foreground">Global Rank</h4>
                </div>
                <div className="text-xs font-bold text-emerald-500">Top 5%</div>
              </div>
              <div className="space-y-2">
                {[
                  { rank: 42, name: "AlphaTrader", score: "94.2" },
                  {
                    rank: 43,
                    name: "You (Rank Up!)",
                    score: "92.8",
                    highlight: true,
                  },
                  { rank: 44, name: "BearSlayer", score: "91.5" },
                ].map((user, i) => (
                  <div
                    key={i}
                    className={`flex justify-between items-center p-2 lg:p-3 rounded-lg border ${user.highlight ? "bg-emerald-500/10 border-emerald-500/30 shadow-[0_0_15px_rgba(16,185,129,0.15)]" : "bg-muted/30 border-border/50"}`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`font-mono font-bold text-xs lg:text-sm ${user.highlight ? "text-emerald-500" : "text-muted-foreground"}`}
                      >
                        #{user.rank}
                      </span>
                      <span
                        className={`font-bold text-xs lg:text-sm ${user.highlight ? "text-foreground" : "text-muted-foreground"}`}
                      >
                        {user.name}
                      </span>
                    </div>
                    <div
                      className={`font-mono text-xs lg:text-sm ${user.highlight ? "text-emerald-500 font-bold" : "text-muted-foreground"}`}
                    >
                      {user.score}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
