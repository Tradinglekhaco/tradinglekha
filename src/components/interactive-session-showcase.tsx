"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  BookOpen,
  LineChart,
  Briefcase,
  GraduationCap,
  ShieldCheck,
  Award,
  Maximize2,
  X,
  ExternalLink,
  Lock,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";

export type ShowcasePart = "dashboard" | "journal" | "analytics" | "prop" | "study" | "coach";

interface ShowcaseItem {
  id: ShowcasePart;
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string; strokeWidth?: number }>;
  url: string;
  image: string;
  headline: string;
  subheadline: string;
  description: string;
  bullets: string[];
}

const SHOWCASE_ITEMS: ShowcaseItem[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    url: "tradinglekha.com/dashboard",
    image: "/images/dashboard-dark.png",
    headline: "Real-time trading telemetry, active streaks, and discipline.",
    subheadline: "Daily telemetry across all verified accounts.",
    description: "Inspect active trading streak, win rate trajectory, live account buffers, and daily discipline score in a unified single screen.",
    bullets: [
      "Live Net P&L with brokerage and exchange fees deducted",
      "Dynamic 0-100 execution quality dial auditing your process",
      "Immediate alert status across multi-account trading profiles",
      "Daily execution streak calendar and tilt protection flags",
    ],
  },
  {
    id: "journal",
    label: "Journal",
    icon: BookOpen,
    url: "tradinglekha.com/dashboard/journal",
    image: "/screenshots/real/trade-logs.png",
    headline: "Verified audit trail with true Net P&L and setup tags.",
    subheadline: "Every trade logged, categorized, and audited.",
    description: "Filter trades across Indian F&O, Forex, and Crypto slots. Automatic STT and brokerage subtraction prevents mistaking turnover for profit.",
    bullets: [
      "Exact net returns with exchange turnover and STT accounted for",
      "Broker sync status and verified tamper-proof audit trail",
      "Setup tags, emotional checklist notes, and execution grades",
      "Clean CA-ready CSV exports and instant batch operations",
    ],
  },
  {
    id: "analytics",
    label: "Analytics",
    icon: LineChart,
    url: "tradinglekha.com/dashboard/analytics",
    image: "/screenshots/real/analytics-view.png",
    headline: "The same trades, asked harder questions.",
    subheadline: "Deep diagnostics uncovering where your edge actually lies.",
    description: "Analyze interactive cumulative equity curves, monthly P&L calendars, and behavioral habit leak audits to eliminate unforced errors.",
    bullets: [
      "Cumulative equity trajectory with run-up and drawdown metrics",
      "Behavioral leak waterfall quantifying cost of FOMO and revenge trades",
      "Volume, win rate, and expectancy segmented by time-of-day and weekday",
      "Market and symbol exposure breakdowns with grade distributions",
    ],
  },
  {
    id: "prop",
    label: "Prop desk",
    icon: Briefcase,
    url: "tradinglekha.com/dashboard/settings",
    image: "/screenshots/p-settings.png",
    headline: "Every account and prop firm on one single desk.",
    subheadline: "Apex, Topstep, FundedNext drawdown buffer monitoring.",
    description: "Manage multiple evaluation and funded accounts simultaneously with isolated profiles, strict drawdown guards, and payout logs.",
    bullets: [
      "Futures and CFD prop firms: evals and funded accounts in one place",
      "Blown, start, passed: live distance to trailing max drawdown",
      "Payouts logged with certificate generation for passed milestones",
      "Strict account isolation preventing cross-account data contamination",
    ],
  },
  {
    id: "study",
    label: "Study",
    icon: GraduationCap,
    url: "tradinglekha.com/dashboard/playbook",
    image: "/screenshots/real/playbook-view.png",
    headline: "Minimal strategy notebooks, folders, and playbook setups.",
    subheadline: "Document your models and verify their statistical expectancy.",
    description: "Organize setup notes into minimalist folders (London, NY Breakout) with word counts, rule adherence meters, and trade recaps.",
    bullets: [
      "Minimalist folder hierarchy (London, General, Setups) with on-the-fly folder creation",
      "Rule adherence tracking to identify if losses were bad luck or bad discipline",
      "Historical win rate and profit factor calculated exclusively from real trades",
      "Fast note entry with tags, snippets, and review dates",
    ],
  },
  {
    id: "coach",
    label: "Coach",
    icon: ShieldCheck,
    url: "tradinglekha.com/dashboard/discipline-board",
    image: "/screenshots/real/discipline-board.png",
    headline: "Concentric discipline rings and psychological habit tracking.",
    subheadline: "Process over random profit: compete on risk adherence.",
    description: "Track execution discipline through Apple Fitness-style concentric rings (Strategy, Risk, Composure) and behavioral slip heatmaps.",
    bullets: [
      "Concentric rings tracking execution fidelity, stop loss, and sizing limits",
      "Behavioral slip heatmap highlighting peak emotional tilt windows",
      "Mandatory cooldown resets when max daily risk parameters are breached",
      "Verified discipline leaderboard ranking traders on consistency",
    ],
  },
];

export function InteractiveSessionShowcase() {
  const [activePart, setActivePart] = useState<ShowcasePart>("analytics");
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);

  const activeItem = SHOWCASE_ITEMS.find((item) => item.id === activePart) || SHOWCASE_ITEMS[0];

  return (
    <section className="w-full max-w-[1240px] mx-auto px-4 sm:px-6 py-12 md:py-24 font-sans relative">
      {/* ========================================================================= */}
      {/* 1. ORIGINAL AUTHENTIC WEBSITE HEADER (Built for real traders...)          */}
      {/* ========================================================================= */}
      <div className="flex flex-col items-center text-center max-w-3xl mx-auto mb-8 sm:mb-12">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-bold uppercase tracking-wider mb-4 shadow-sm">
          <Award size={13} />
          <span>Real Software • Live Platform</span>
        </div>
        <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-foreground mb-4">
          Built for real traders. <br />
          <span className="text-emerald-500">Every feature is live.</span>
        </h2>
        <p className="text-sm sm:text-base md:text-lg text-muted-foreground leading-relaxed">
          Pick a part to explore actual screenshots captured directly from our live web application. See exactly how Tradinglekha turns execution discipline, risk limits, and journal audits into a compounding edge.
        </p>
      </div>

      {/* ========================================================================= */}
      {/* 2. MOBILE PART SELECTOR: 2x3 GRID (Matching reference image exactly)      */}
      {/* ========================================================================= */}
      <div className="md:hidden space-y-3 mb-6">
        <p className="text-xs font-semibold text-muted-foreground text-center">
          Pick a part to see it in the app.
        </p>
        <div className="grid grid-cols-3 gap-2.5 max-w-sm mx-auto">
          {SHOWCASE_ITEMS.map((item) => {
            const isActive = activePart === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActivePart(item.id)}
                className={`flex flex-col items-center justify-center p-3 rounded-2xl transition-all cursor-pointer ${
                  isActive
                    ? "bg-card border-2 border-emerald-500 ring-2 ring-emerald-500/20 shadow-md scale-102"
                    : "bg-secondary/40 border border-border/80 hover:bg-secondary/70 text-muted-foreground"
                }`}
              >
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center mb-1.5 transition-colors ${
                  isActive ? "bg-foreground text-background shadow-xs" : "bg-card text-foreground border border-border"
                }`}>
                  <Icon size={20} strokeWidth={2.2} />
                </div>
                <span className={`text-[11px] font-bold truncate max-w-full ${
                  isActive ? "text-foreground" : "text-muted-foreground"
                }`}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. DESKTOP PART SELECTOR: SLEEK INSTITUTIONAL TABS                        */}
      {/* ========================================================================= */}
      <div className="hidden md:flex items-center justify-center gap-2 mb-8">
        <div className="flex bg-secondary/80 p-1.5 rounded-2xl border border-border shadow-xs gap-1.5">
          {SHOWCASE_ITEMS.map((item) => {
            const isActive = activePart === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActivePart(item.id)}
                className={`relative px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 cursor-pointer select-none ${
                  isActive
                    ? "text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground hover:bg-card/50"
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="showcase-nav-active-pill"
                    className="absolute inset-0 bg-card rounded-xl border border-border shadow-xs"
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  />
                )}
                <span className="relative z-10 flex items-center gap-2">
                  <Icon size={16} className={isActive ? "text-emerald-500" : ""} />
                  <span>{item.label}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 4. REAL SCREENSHOT DISPLAY WINDOW (Clean, NO mountains, NO mac buttons)   */}
      {/* ========================================================================= */}
      <div className="w-full max-w-5xl mx-auto rounded-2xl sm:rounded-3xl border border-border bg-card shadow-2xl overflow-hidden relative group">
        {/* Minimal Institutional URL Bar (No Mac Dots) */}
        <div className="h-11 bg-secondary/60 border-b border-border/80 px-4 sm:px-6 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground">
            <Lock size={12} className="text-emerald-500" />
            <span className="truncate max-w-[200px] sm:max-w-none">{activeItem.url}</span>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>Live Application Capture</span>
            </span>

            <button
              type="button"
              onClick={() => setZoomedImage(activeItem.image)}
              className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
              title="Click to view full resolution"
            >
              <Maximize2 size={14} />
            </button>
          </div>
        </div>

        {/* Real Screenshot Image Container */}
        <div
          onClick={() => setZoomedImage(activeItem.image)}
          className="relative w-full aspect-[16/10] bg-muted/20 cursor-zoom-in overflow-hidden"
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={activeItem.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="relative w-full h-full"
            >
              <Image
                src={activeItem.image}
                alt={`${activeItem.label} live screenshot`}
                fill
                priority
                sizes="(max-width: 768px) 100vw, 1024px"
                className="object-contain object-top"
              />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 5. FEATURE SPECIFICATION & CAPABILITY CARD                                */}
      {/* ========================================================================= */}
      <div className="w-full max-w-5xl mx-auto mt-6 bg-card rounded-2xl border border-border p-6 sm:p-8 shadow-xs">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          <div className="md:col-span-7 space-y-3">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-mono">
                {activeItem.label} Architecture
              </span>
            </div>
            <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground leading-snug">
              {activeItem.headline}
            </h3>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              {activeItem.description}
            </p>
          </div>

          <div className="md:col-span-5 space-y-2.5 border-t md:border-t-0 md:border-l border-border/80 pt-4 md:pt-0 md:pl-6">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-muted-foreground block mb-1">
              Core Capabilities
            </span>
            {activeItem.bullets.map((b, idx) => (
              <div key={idx} className="flex items-start gap-2.5 text-xs text-foreground/90 leading-snug">
                <CheckCircle2 size={13} className="text-emerald-500 shrink-0 mt-0.5" />
                <span>{b}</span>
              </div>
            ))}

            <div className="pt-2">
              <Link
                href="/auth/signup"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline pt-1"
              >
                <span>Sign up to try {activeItem.label.toLowerCase()}</span>
                <ArrowRight size={12} />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 6. FULL-RESOLUTION LIGHTBOX MODAL                                         */}
      {/* ========================================================================= */}
      {zoomedImage && (
        <div
          className="fixed inset-0 z-[150] bg-black/90 backdrop-blur-md flex items-center justify-center p-4 cursor-zoom-out"
          onClick={() => setZoomedImage(null)}
        >
          <button
            type="button"
            onClick={() => setZoomedImage(null)}
            className="absolute top-6 right-6 z-10 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Close zoom"
          >
            <X size={20} />
          </button>
          <div className="relative w-full max-w-6xl aspect-[16/10] max-h-[85vh]">
            <Image
              src={zoomedImage}
              alt="Full resolution showcase capture"
              fill
              className="object-contain"
            />
          </div>
        </div>
      )}
    </section>
  );
}