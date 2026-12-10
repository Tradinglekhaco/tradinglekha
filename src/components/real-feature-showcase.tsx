"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShieldAlert,
  BookOpen,
  LineChart,
  Calendar,
  Layers,
  CheckCircle2,
  Maximize2,
  ArrowRight,
  Activity,
  Award,
} from "lucide-react";

interface FeatureTab {
  id: string;
  label: string;
  badge?: string;
  icon: React.ReactNode;
  url: string;
  image: string;
  headline: string;
  description: string;
  keyPoints: { title: string; desc: string }[];
}

const FEATURE_TABS: FeatureTab[] = [
  {
    id: "discipline",
    label: "Discipline Tracker",
    badge: "Core Feature",
    icon: <Activity className="w-4 h-4 text-emerald-500" />,
    url: "tradinglekha.com/dashboard/discipline-board",
    image: "/screenshots/real/discipline-board.png?v=20261210",
    headline: "6-Pillar Execution Discipline Engine",
    description: "Compete on execution discipline and risk management rather than raw gambling leverage. Process over random profit.",
    keyPoints: [
      {
        title: "Execution Quality Dial (0-100)",
        desc: "Weighted algorithm audits strategy adherence, risk limits, stop-loss compliance, and psychology in real-time.",
      },
      {
        title: "Active Risk Guardrail Alert",
        desc: "Live protection detects max daily trade breaches and emotional tilt, enforcing mandatory cooldown resets.",
      },
      {
        title: "Discipline Tape & Streak Tracker",
        desc: "Inspect every executed trade chronologically with green/red compliance bars and daily rule streaks.",
      },
    ],
  },
  {
    id: "journal",
    label: "Trade Journal & Logs",
    icon: <BookOpen className="w-4 h-4 text-emerald-500" />,
    url: "tradinglekha.com/dashboard/journal",
    image: "/screenshots/real/trade-logs.png?v=20261210",
    headline: "Multi-Account Trade Log & Audit Trail",
    description: "Every trade is tracked with true Net P&L, fees, broker verification status, entry/exit prices, and playbook tags.",
    keyPoints: [
      {
        title: "Multi-Account Segregation",
        desc: "Easily switch between Primary F&O, Secondary Swing, and Tertiary Prop accounts without data pollution.",
      },
      {
        title: "Exact Net P&L Breakdown",
        desc: "Accurately subtracts brokerage fees, exchange turnover, and STT so you never mistake gross gain for net return.",
      },
      {
        title: "Instant Batch Operations",
        desc: "Shift trades across account slots, export CA-ready CSV statements, or filter by setup in milliseconds.",
      },
    ],
  },
  {
    id: "analytics",
    label: "Analytics & Trajectory",
    icon: <LineChart className="w-4 h-4 text-emerald-500" />,
    url: "tradinglekha.com/dashboard/analytics",
    image: "/screenshots/real/analytics-view.png?v=20261210",
    headline: "Institutional Performance Diagnostics",
    description: "Deep analytics that uncover your edge, calculate true profit factors, and map your behavioral consistency.",
    keyPoints: [
      {
        title: "Cumulative P&L Trajectory",
        desc: "Interactive visual curve tracking equity drawdowns, run-ups, and recovery trajectories.",
      },
      {
        title: "Behavioral Habit Audit",
        desc: "Measures % plan compliance and tags expensive mistakes (FOMO, chasing, moving stop loss).",
      },
      {
        title: "Daily Net Distribution",
        desc: "Daily profit and loss distribution bars identifying which market sessions generate your real alpha.",
      },
    ],
  },
  {
    id: "calendar",
    label: "Calendar Heatmap",
    icon: <Calendar className="w-4 h-4 text-emerald-500" />,
    url: "tradinglekha.com/dashboard/calendar",
    image: "/screenshots/real/calendar-view.png?v=20261210",
    headline: "Day-by-Day P&L Heatmap",
    description: "Visualize your trading rhythm across monthly horizons. Identify green consistency and cut out tilt days.",
    keyPoints: [
      {
        title: "Monthly Day Heatmap",
        desc: "Color-coded daily cards displaying net P&L, trade counts, and daily win rates at a single glance.",
      },
      {
        title: "Inspect Single Sessions",
        desc: "Click any date to inspect the exact trades taken, holding times, and rule compliance for that session.",
      },
      {
        title: "Currency Toggle (USD / INR)",
        desc: "Instant live conversion between USD and INR with real-time exchange rates for global & Indian traders.",
      },
    ],
  },
  {
    id: "playbook",
    label: "Strategy Playbook",
    icon: <Layers className="w-4 h-4 text-emerald-500" />,
    url: "tradinglekha.com/dashboard/playbook",
    image: "/screenshots/real/playbook-view.png?v=20261210",
    headline: "Systematic Setup Expectancy",
    description: "Define systematic setups, test rules against live trades, and eliminate the setups that silently drain your account.",
    keyPoints: [
      {
        title: "Setup Win Rates & Profit Factor",
        desc: "Real statistical performance tracking for Breakout, Pullback, and customized trader setups.",
      },
      {
        title: "Rule Adherence Meters",
        desc: "Track execution fidelity on every setup so you know whether a loss was bad luck or bad discipline.",
      },
      {
        title: "Clean Zero-Data Empty States",
        desc: "Authentic tracking strictly calculated from genuine trade logs with zero fake mock statistics.",
      },
    ],
  },
];

export function RealFeatureShowcase() {
  const [activeTabId, setActiveTabId] = useState<string>("discipline");
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);

  const activeTab = FEATURE_TABS.find((t) => t.id === activeTabId) || FEATURE_TABS[0];

  return (
    <section className="w-full max-w-[1240px] mx-auto px-4 sm:px-6 py-12 md:py-24 font-sans relative">
      {/* Header */}
      <div className="flex flex-col items-center text-center max-w-3xl mx-auto mb-10 sm:mb-14">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-bold uppercase tracking-wider mb-4 shadow-sm">
          <Award size={13} />
          <span>Real Software • Live Platform</span>
        </div>
        <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-foreground mb-4">
          Built for real traders. <br />
          <span className="text-emerald-500">Every feature is live.</span>
        </h2>
        <p className="text-sm sm:text-base md:text-lg text-muted-foreground leading-relaxed">
          Explore actual screenshots captured directly from our live web application. See exactly how Tradinglekha turns execution discipline, risk limits, and journal audits into a compounding edge.
        </p>
      </div>

      {/* Feature Selector Tabs */}
      <div className="flex items-center justify-start sm:justify-center gap-2 overflow-x-auto pb-4 mb-8 sm:mb-12 no-scrollbar">
        <div className="flex bg-secondary/80 p-1.5 rounded-2xl border border-border shadow-xs gap-1.5 shrink-0">
          {FEATURE_TABS.map((tab) => {
            const isActive = tab.id === activeTabId;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTabId(tab.id)}
                className={`relative px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 cursor-pointer select-none ${
                  isActive
                    ? "text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground hover:bg-card/50"
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="real-feature-tab-active"
                    className="absolute inset-0 bg-card rounded-xl border border-border shadow-xs"
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  />
                )}
                <span className="relative z-10 flex items-center gap-2">
                  {tab.icon}
                  <span>{tab.label}</span>
                  {tab.badge && (
                    <span className="hidden sm:inline text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-bold">
                      {tab.badge}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Interactive Showcase Card */}
      <div className="bg-card/70 border border-border rounded-2xl sm:rounded-[2.5rem] p-4 sm:p-6 md:p-8 shadow-[0_16px_50px_rgba(0,0,0,0.08)] dark:shadow-[0_16px_50px_rgba(0,0,0,0.3)]">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab.id}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            className="flex flex-col gap-8"
          >
            {/* Top Browser Frame Mockup */}
            <div className="rounded-xl sm:rounded-2xl border border-border/80 bg-zinc-950 overflow-hidden shadow-2xl relative group">
              {/* Browser Header Bar */}
              <div className="h-10 bg-zinc-900 border-b border-white/10 flex items-center justify-between px-4">
                <div className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
                  <div className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
                </div>
                <div className="mx-auto flex items-center gap-2 bg-zinc-950 px-4 sm:px-12 py-1 rounded-md border border-white/5">
                  <span className="text-[11px] font-mono text-zinc-400 truncate max-w-[260px] sm:max-w-none">
                    {activeTab.url}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setZoomedImage(activeTab.image)}
                  className="text-zinc-400 hover:text-white transition-colors p-1"
                  title="Click to view full resolution"
                >
                  <Maximize2 size={13} />
                </button>
              </div>

              {/* Real Screenshot Preview: 16:9 aspect ratio and object-contain to eliminate any side cropping */}
              <div
                onClick={() => setZoomedImage(activeTab.image)}
                className="relative aspect-[16/9] w-full overflow-hidden cursor-zoom-in bg-zinc-950"
              >
                <Image
                  src={activeTab.image}
                  alt={`Tradinglekha Real Screenshot: ${activeTab.headline}`}
                  fill
                  sizes="(max-width: 1240px) 100vw, 1200px"
                  className="object-contain object-top transition-transform duration-700 group-hover:scale-[1.01]"
                  priority
                />
                <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/60 via-transparent to-transparent pointer-events-none" />

                {/* Bottom Verified Badge Overlay */}
                <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between pointer-events-none">
                  <div className="bg-zinc-950/85 backdrop-blur-md border border-white/10 rounded-xl px-3 py-1.5 text-xs font-mono font-bold text-emerald-400 flex items-center gap-2 shadow-lg">
                    <CheckCircle2 size={14} className="text-emerald-500" />
                    <span>Real screenshot captured from live web app</span>
                  </div>
                  <span className="hidden sm:inline-block text-[11px] font-mono text-zinc-400 bg-zinc-950/80 px-2.5 py-1 rounded-lg border border-white/10">
                    Click image to inspect high-res
                  </span>
                </div>
              </div>
            </div>

            {/* Bottom Content Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start pt-2">
              <div className="lg:col-span-5 space-y-3">
                <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                  {activeTab.headline}
                </h3>
                <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                  {activeTab.description}
                </p>
                <div className="pt-2">
                  <Link
                    href="/dashboard"
                    className="inline-flex items-center gap-2 text-sm font-bold text-emerald-600 dark:text-emerald-400 hover:text-emerald-500 transition-colors group"
                  >
                    <span>Try {activeTab.label} in Dashboard</span>
                    <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                {activeTab.keyPoints.map((pt, i) => (
                  <div
                    key={i}
                    className="p-4 rounded-xl border border-border/80 bg-secondary/40 hover:bg-secondary/70 transition-colors space-y-1.5"
                  >
                    <span className="text-[10px] font-mono font-bold text-emerald-500 uppercase tracking-wider block">
                      Feature 0{i + 1}
                    </span>
                    <h4 className="font-bold text-foreground text-sm leading-snug">
                      {pt.title}
                    </h4>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {pt.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* High-Resolution Zoom Lightbox */}
      <AnimatePresence>
        {zoomedImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setZoomedImage(null)}
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 sm:p-8 cursor-zoom-out"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative max-w-6xl w-full aspect-[16/10] rounded-2xl overflow-hidden border border-white/20 shadow-2xl bg-zinc-950"
            >
              <Image
                src={zoomedImage}
                alt="High-resolution live platform feature screenshot"
                fill
                className="object-contain"
                priority
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
