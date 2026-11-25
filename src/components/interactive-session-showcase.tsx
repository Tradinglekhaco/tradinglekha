"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useTheme } from "next-themes";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  BookOpen,
  LineChart,
  Trophy,
  GraduationCap,
  Layers,
  ShieldCheck,
  Maximize2,
  X,
  Lock,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";

export type ShowcasePart =
  | "dashboard"
  | "journal"
  | "analytics"
  | "leaderboard"
  | "study"
  | "playbook"
  | "discipline";

interface ShowcaseItem {
  id: ShowcasePart;
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string; strokeWidth?: number }>;
  url: string;
  imageBase: string;
  headline: string;
  description: string;
  bullets: string[];
}

const SHOWCASE_ITEMS: ShowcaseItem[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    url: "tradinglekha.com/dashboard",
    imageBase: "/screenshots/showcase/dashboard",
    headline: "Real-time trading telemetry, active streaks, and discipline.",
    description:
      "Inspect your active trading streak, win rate trajectory, live account buffers, and daily discipline score on one unified screen.",
    bullets: [
      "Live Net P&L with brokerage and exchange fees deducted",
      "Dynamic 0–100 execution quality dial auditing your process",
      "Isolated multi-account switching without data mixing",
      "Daily execution streak calendar and tilt protection flags",
    ],
  },
  {
    id: "journal",
    label: "Journal",
    icon: BookOpen,
    url: "tradinglekha.com/dashboard/journal",
    imageBase: "/screenshots/showcase/journal",
    headline: "Verified audit trail with true Net P&L and setup tags.",
    description:
      "Filter trades across Indian F&O, Equity, Forex, and Crypto accounts with automatic fee subtraction and screenshot attachments.",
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
    imageBase: "/screenshots/showcase/analytics",
    headline: "Deep diagnostics uncovering where your edge actually lies.",
    description:
      "Analyze cumulative equity curves, weekday performance edges, and behavioral habit leak audits to eliminate unforced errors.",
    bullets: [
      "Cumulative equity trajectory with run-up and drawdown metrics",
      "Behavioral leak audit quantifying cost of FOMO and revenge trades",
      "Win rate and expectancy segmented by time-of-day and weekday",
      "Market and symbol exposure breakdowns with grade distributions",
    ],
  },
  {
    id: "leaderboard",
    label: "Leaderboard",
    icon: Trophy,
    url: "tradinglekha.com/dashboard/leaderboard",
    imageBase: "/screenshots/showcase/leaderboard",
    headline: "Compete on verified discipline, risk control, and consistency.",
    description:
      "Verified trader rankings weighted by execution discipline, profit factor, and drawdown control rather than reckless leverage.",
    bullets: [
      "Admin-verified trader profiles with tamper-proof metrics",
      "Daily, weekly, monthly, and all-time discipline rankings",
      "Transparent return %, win rate, and consistency scoring",
      "Privacy controls to compete publicly or anonymously",
    ],
  },
  {
    id: "study",
    label: "Study",
    icon: GraduationCap,
    url: "tradinglekha.com/dashboard/notes",
    imageBase: "/screenshots/showcase/study",
    headline: "Structured trading notebooks and session review folders.",
    description:
      "Organize market observations, post-session reflections, and psychology notes into dedicated folders linked to your trades.",
    bullets: [
      "Dedicated folders (London, General Study, Psychology)",
      "Unified view of trade-linked notes and personal study entries",
      "Sentiment tagging to spot emotional patterns over time",
      "Fast search and filtering across every market session",
    ],
  },
  {
    id: "playbook",
    label: "Playbook",
    icon: Layers,
    url: "tradinglekha.com/dashboard/playbook",
    imageBase: "/screenshots/showcase/playbook",
    headline: "Document your setups and verify their statistical expectancy.",
    description:
      "Define systematic setups, track rule adherence against live trades, and cut out the setups that silently drain your account.",
    bullets: [
      "Win rate, profit factor, and expectancy per named setup",
      "Rule adherence meters to separate bad luck from bad execution",
      "Automatic grouping of live trades by playbook tag",
      "Clean statistics calculated strictly from real logged trades",
    ],
  },
  {
    id: "discipline",
    label: "Discipline",
    icon: ShieldCheck,
    url: "tradinglekha.com/dashboard/discipline-board",
    imageBase: "/screenshots/showcase/discipline",
    headline: "6-pillar discipline engine and risk guardrail monitor.",
    description:
      "Track strategy adherence, risk management, stop-loss discipline, and psychology across every session with real-time alerts.",
    bullets: [
      "6-pillar weighted execution score (0–100) updated live",
      "Daily commitment tracker for your personal trading rules",
      "Tilt & overtrading detection across weekday market windows",
      "Process-over-profit coaching insights from your own data",
    ],
  },
];

export function InteractiveSessionShowcase() {
  const [activePart, setActivePart] = useState<ShowcasePart>("dashboard");
  const [zoomedOpen, setZoomedOpen] = useState(false);
  const { resolvedTheme } = useTheme();
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    setIsMobile(mq.matches);
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  const activeItem = SHOWCASE_ITEMS.find((item) => item.id === activePart) || SHOWCASE_ITEMS[0];

  const zoomedSrc = `${activeItem.imageBase}-${isMobile ? "mobile" : "desktop"}-${
    resolvedTheme === "dark" ? "dark" : "light"
  }.png`;

  return (
    <section className="w-full max-w-[1240px] mx-auto px-4 sm:px-6 py-10 md:py-20 font-sans relative">
      {/* Minimal Header */}
      <div className="flex flex-col items-center text-center max-w-2xl mx-auto mb-8 sm:mb-10">
        <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-foreground mb-3">
          Built for real traders.{" "}
          <span className="text-emerald-500">Every feature is live.</span>
        </h2>
      </div>

      {/* Mobile Part Selector */}
      <div className="md:hidden mb-6">
        <div className="grid grid-cols-4 gap-2 max-w-md mx-auto">
          {SHOWCASE_ITEMS.map((item) => {
            const isActive = activePart === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActivePart(item.id)}
                className={`flex flex-col items-center justify-center p-2.5 rounded-2xl transition-all cursor-pointer ${
                  isActive
                    ? "bg-card border-2 border-emerald-500 ring-2 ring-emerald-500/20 shadow-md"
                    : "bg-secondary/40 border border-border/80 hover:bg-secondary/70 text-muted-foreground"
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center mb-1 transition-colors ${
                    isActive
                      ? "bg-foreground text-background shadow-xs"
                      : "bg-card text-foreground border border-border"
                  }`}
                >
                  <Icon size={17} strokeWidth={2.2} />
                </div>
                <span
                  className={`text-[10px] font-bold truncate max-w-full ${
                    isActive ? "text-foreground" : "text-muted-foreground"
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Desktop Part Selector */}
      <div className="hidden md:flex items-center justify-center gap-2 mb-8">
        <div className="flex bg-secondary/80 p-1.5 rounded-2xl border border-border shadow-xs gap-1">
          {SHOWCASE_ITEMS.map((item) => {
            const isActive = activePart === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActivePart(item.id)}
                className={`relative px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 cursor-pointer select-none ${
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
                  <Icon size={15} className={isActive ? "text-emerald-500" : ""} />
                  <span>{item.label}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Screenshot Display Window (Theme + Viewport Aware) */}
      <div className="w-full max-w-5xl mx-auto rounded-2xl sm:rounded-3xl border border-border bg-card shadow-2xl overflow-hidden relative group">
        <div className="h-10 bg-secondary/60 border-b border-border/80 px-4 sm:px-6 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground">
            <Lock size={12} className="text-emerald-500" />
            <span className="truncate max-w-[200px] sm:max-w-none">{activeItem.url}</span>
          </div>

          <button
            type="button"
            onClick={() => setZoomedOpen(true)}
            className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
            title="View full resolution"
          >
            <Maximize2 size={14} />
          </button>
        </div>

        <div
          onClick={() => setZoomedOpen(true)}
          className="relative w-full aspect-[9/16] max-h-[620px] md:max-h-none md:aspect-[16/10] bg-muted/20 cursor-zoom-in overflow-hidden mx-auto"
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={activeItem.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="relative w-full h-full"
            >
              {/* Desktop Light */}
              <Image
                src={`${activeItem.imageBase}-desktop-light.png`}
                alt={`${activeItem.label} desktop light screenshot`}
                fill
                priority
                sizes="(max-width: 768px) 100vw, 1024px"
                className="object-contain object-top hidden md:block dark:hidden"
              />
              {/* Desktop Dark */}
              <Image
                src={`${activeItem.imageBase}-desktop-dark.png`}
                alt={`${activeItem.label} desktop dark screenshot`}
                fill
                priority
                sizes="(max-width: 768px) 100vw, 1024px"
                className="object-contain object-top hidden md:dark:block"
              />
              {/* Mobile Light */}
              <Image
                src={`${activeItem.imageBase}-mobile-light.png`}
                alt={`${activeItem.label} mobile light screenshot`}
                fill
                priority
                sizes="390px"
                className="object-contain object-top block md:hidden dark:hidden"
              />
              {/* Mobile Dark */}
              <Image
                src={`${activeItem.imageBase}-mobile-dark.png`}
                alt={`${activeItem.label} mobile dark screenshot`}
                fill
                priority
                sizes="390px"
                className="object-contain object-top hidden dark:block md:dark:hidden"
              />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Feature Capability Card */}
      <div className="w-full max-w-5xl mx-auto mt-6 bg-card rounded-2xl border border-border p-6 sm:p-8 shadow-xs">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          <div className="md:col-span-7 space-y-3">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-mono">
                {activeItem.label}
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

      {/* Full-Resolution Lightbox Modal */}
      {zoomedOpen && (
        <div
          className="fixed inset-0 z-[150] bg-black/90 backdrop-blur-md flex items-center justify-center p-4 cursor-zoom-out"
          onClick={() => setZoomedOpen(false)}
        >
          <button
            type="button"
            onClick={() => setZoomedOpen(false)}
            className="absolute top-6 right-6 z-10 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Close zoom"
          >
            <X size={20} />
          </button>
          <div className="relative w-full max-w-6xl aspect-[16/10] max-h-[85vh]">
            <Image
              src={zoomedSrc}
              alt={`${activeItem.label} full resolution capture`}
              fill
              className="object-contain"
            />
          </div>
        </div>
      )}
    </section>
  );
}
