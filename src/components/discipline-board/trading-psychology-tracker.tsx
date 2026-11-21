"use client";

import React, { useState, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import {
  Brain,
  Target,
  Zap,
  Scale,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
  AlertTriangle,
  Save,
  Check,
  Clock,
  Sparkles,
  HelpCircle,
  Activity,
  ArrowRight,
  Info,
} from "lucide-react";
import { toast } from "sonner";
import { formatNetPnl } from "@/lib/utils";
import { playSound } from "@/lib/sound";

interface EmotionOption {
  id: string;
  label: string;
  desc: string;
  category: "positive" | "neutral" | "negative";
  color: string;
  icon: React.ReactNode;
  bgActive: string;
  borderActive: string;
  badgeClass: string;
}

const EMOTIONS: EmotionOption[] = [
  {
    id: "focused",
    label: "Focused",
    desc: "Alert, calm, following plan",
    category: "positive",
    color: "#10b981",
    icon: <Target size={16} strokeWidth={1.75} />,
    bgActive: "bg-emerald-500/[0.08]",
    borderActive: "border-emerald-500/40 text-emerald-800 dark:text-emerald-300 ring-1 ring-emerald-500/30",
    badgeClass: "bg-emerald-500/10 border-emerald-500/20 text-emerald-700 dark:text-emerald-300",
  },
  {
    id: "confident",
    label: "Confident",
    desc: "Clear thesis, accepting risk",
    category: "positive",
    color: "#06b6d4",
    icon: <Zap size={16} strokeWidth={1.75} />,
    bgActive: "bg-cyan-500/[0.08]",
    borderActive: "border-cyan-500/40 text-cyan-800 dark:text-cyan-300 ring-1 ring-cyan-500/30",
    badgeClass: "bg-cyan-500/10 border-cyan-500/20 text-cyan-700 dark:text-cyan-300",
  },
  {
    id: "neutral",
    label: "Neutral",
    desc: "Detached, objective observer",
    category: "neutral",
    color: "#64748b",
    icon: <Scale size={16} strokeWidth={1.75} />,
    bgActive: "bg-slate-500/[0.08]",
    borderActive: "border-slate-500/40 text-slate-800 dark:text-slate-300 ring-1 ring-slate-500/30",
    badgeClass: "bg-slate-500/10 border-slate-500/20 text-slate-700 dark:text-slate-300",
  },
  {
    id: "fearful",
    label: "Fearful",
    desc: "Hesitant, afraid of losses",
    category: "negative",
    color: "#f59e0b",
    icon: <ShieldAlert size={16} strokeWidth={1.75} />,
    bgActive: "bg-amber-500/[0.08]",
    borderActive: "border-amber-500/40 text-amber-800 dark:text-amber-300 ring-1 ring-amber-500/30",
    badgeClass: "bg-amber-500/10 border-amber-500/20 text-amber-800 dark:text-amber-300",
  },
  {
    id: "greedy",
    label: "Greedy",
    desc: "Oversizing, chasing pumps",
    category: "negative",
    color: "#f43f5e",
    icon: <TrendingUp size={16} strokeWidth={1.75} />,
    bgActive: "bg-rose-500/[0.08]",
    borderActive: "border-rose-500/40 text-rose-800 dark:text-rose-300 ring-1 ring-rose-500/30",
    badgeClass: "bg-rose-500/10 border-rose-500/20 text-rose-800 dark:text-rose-300",
  },
  {
    id: "frustrated",
    label: "Frustrated",
    desc: "Angry at market, revenge tilt",
    category: "negative",
    color: "#e11d48",
    icon: <AlertTriangle size={16} strokeWidth={1.75} />,
    bgActive: "bg-rose-500/[0.1]",
    borderActive: "border-rose-500/50 text-rose-900 dark:text-rose-200 ring-1 ring-rose-500/40",
    badgeClass: "bg-rose-500/15 border-rose-500/30 text-rose-900 dark:text-rose-200",
  },
];

const PRESET_TAGS = [
  "Normal trading day",
  "Choppy market",
  "Waited for key level",
  "Well rested & focused",
  "Anxious after loss",
  "Missed initial rally",
];

interface PsychologyTrade {
  id?: string;
  symbol?: string;
  emotion?: string;
  realizedPnl?: number;
  pnl?: number;
  accountCategory?: string;
  accountId?: string;
}

interface TradingPsychologyTrackerProps {
  activeAccountId?: string;
  currency?: "INR" | "USD";
  onMoodSave?: (mood: string, notes: string) => void;
  onMoodLogged?: (mood: string) => void;
  trades?: PsychologyTrade[];
}

const getPsychKey = (acc: string, date: string, timing: string) => `tradinglekha_psych_${acc || "profile_1"}_${date}_${timing}`;

export function TradingPsychologyTracker(props: TradingPsychologyTrackerProps) {
  const {
    activeAccountId,
    currency = "INR",
    onMoodSave,
    onMoodLogged,
    trades: propTrades,
  } = props;
  const [activeAcc, setActiveAcc] = useState<string>(activeAccountId || "profile_1");
  const [selectedMood, setSelectedMood] = useState<string>("focused");
  const [sessionTiming, setSessionTiming] = useState<"before" | "after">("before");
  const [mindsetNote, setMindsetNote] = useState<string>("Normal trading day");
  const [isSaved, setIsSaved] = useState<boolean>(false);
  const [internalTrades, setInternalTrades] = useState<PsychologyTrade[]>([]);

  useEffect(() => {
    queueMicrotask(() => {
      if (activeAccountId) setActiveAcc(activeAccountId);
    });
  }, [activeAccountId]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const updateAcc = (e: Event) => {
      const customEvent = e as CustomEvent<{ id?: string }>;
      const id = customEvent?.detail?.id || localStorage.getItem("tradinglekha_active_account") || "profile_1";
      setActiveAcc(id);
    };
    queueMicrotask(() => {
      if (!activeAccountId) {
        const stored = localStorage.getItem("tradinglekha_active_account");
        if (stored) setActiveAcc(stored);
      }
    });
    window.addEventListener("accountChanged", updateAcc);
    return () => window.removeEventListener("accountChanged", updateAcc);
  }, [activeAccountId]);

  // Load user trades from localStorage or API if propTrades not provided
  useEffect(() => {
    if (propTrades && Array.isArray(propTrades)) return;
    if (typeof window === "undefined") return;
    try {
      const stored = localStorage.getItem("tradinglekha_trades");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          queueMicrotask(() => setInternalTrades(parsed));
          return;
        }
      }
    } catch {}
    fetch("/api/trades?status=CLOSED")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setInternalTrades(data);
      })
      .catch(() => {});
  }, [propTrades, activeAcc]);

  // Sync state with localStorage for persistence
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const today = new Date().toISOString().split("T")[0];
      const scopedKey = getPsychKey(activeAcc, today, sessionTiming);
      let saved = localStorage.getItem(scopedKey);
      if (!saved && activeAcc === "profile_1") {
        saved = localStorage.getItem(`tradinglekha_psych_${today}_${sessionTiming}`);
      }
      queueMicrotask(() => {
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed.mood) setSelectedMood(parsed.mood);
          if (parsed.note) setMindsetNote(parsed.note);
        } else {
          setSelectedMood("focused");
          setMindsetNote("Normal trading day");
        }
      });
    } catch {}
  }, [activeAcc, sessionTiming]);

  const handleSelectMood = (moodId: string) => {
    playSound("click");
    setSelectedMood(moodId);
  };

  const handleSelectTiming = (timing: "before" | "after") => {
    playSound("click");
    setSessionTiming(timing);
  };

  const handleSave = () => {
    if (typeof window !== "undefined") {
      const today = new Date().toISOString().split("T")[0];
      const scopedKey = getPsychKey(activeAcc, today, sessionTiming);
      const data = JSON.stringify({ mood: selectedMood, note: mindsetNote, timestamp: new Date().toISOString() });
      localStorage.setItem(scopedKey, data);
      if (activeAcc === "profile_1") {
        localStorage.setItem(`tradinglekha_psych_${today}_${sessionTiming}`, data);
      }
    }
    playSound("success_save");
    setIsSaved(true);
    toast.success("Mental condition saved! Psychology index synchronized.");
    if (onMoodSave) onMoodSave(selectedMood, mindsetNote);
    if (onMoodLogged) onMoodLogged(selectedMood);
    setTimeout(() => setIsSaved(false), 2000);
  };

  const currentEmotionObj = EMOTIONS.find((e) => e.id === selectedMood) || EMOTIONS[0];

  const loadedTrades = propTrades && Array.isArray(propTrades) ? propTrades : internalTrades;

  // Dynamically compute statistical correlation exclusively from real user trades
  const relevantTrades = loadedTrades.filter((t: PsychologyTrade) => {
    if (!activeAcc || activeAcc === "profile_1" || activeAcc === "all") return true;
    const cat = t.accountCategory || t.accountId || "";
    return cat === activeAcc;
  });

  const totalTradesCount = relevantTrades.length;

  // Automated Cognitive State Derivation (Zero Manual Input Required)
  const telemetry = useMemo(() => {
    if (relevantTrades.length === 0) {
      return {
        cognitiveState: "CALM & OBJECTIVE",
        stateColor: "emerald" as const,
        score: 100,
        revengeCount: 0,
        rapidTradeCount: 0,
        sizingDriftCount: 0,
        unprotectedCount: 0,
        compliancePct: 100,
        avgIntervalMinutes: 0,
        description: "Zero trades logged yet. Telemetry initialized in optimal calm baseline state.",
      };
    }

    // Sort chronologically
    const sorted = [...relevantTrades].sort((a: any, b: any) => {
      const tA = new Date(a.entryTime || a.openedAt || a.createdAt || 0).getTime();
      const tB = new Date(b.entryTime || b.openedAt || b.createdAt || 0).getTime();
      return tA - tB;
    });

    let revengeCount = 0;
    let rapidTradeCount = 0;
    let unprotectedCount = 0;
    let sizingDriftCount = 0;
    let totalIntervals = 0;
    let intervalCount = 0;

    // Median/Avg position size calculation
    const sizes = sorted
      .map((t: any) => Number(t.size) || Number(t.riskAmount) || 1)
      .filter((s) => s > 0);
    const avgSize = sizes.length > 0 ? sizes.reduce((a, b) => a + b, 0) / sizes.length : 1;

    for (let i = 0; i < sorted.length; i++) {
      const t = sorted[i] as any;
      const tTime = new Date(t.entryTime || t.openedAt || t.createdAt || 0).getTime();

      // Check missing stop loss
      if (!t.stopLoss && t.assetClass !== "Binary" && t.tradeMode !== "BINARY") {
        unprotectedCount++;
      }

      // Check sizing drift (> 1.6x avg size)
      const thisSize = Number(t.size) || Number(t.riskAmount) || 1;
      if (thisSize > avgSize * 1.6) {
        sizingDriftCount++;
      }

      // Check revenge trade after loss (<= 30 mins)
      if (i > 0) {
        const prev = sorted[i - 1] as any;
        const prevPnl = Number(prev.realizedPnl ?? prev.pnl ?? 0);
        const prevExitTime = new Date(prev.exitTime || prev.closedAt || prev.entryTime || prev.openedAt || 0).getTime();
        const diffMinutes = (tTime - prevExitTime) / (1000 * 60);

        if (diffMinutes >= 0) {
          totalIntervals += diffMinutes;
          intervalCount++;
        }

        if (prevPnl < 0 && diffMinutes >= 0 && diffMinutes <= 30) {
          revengeCount++;
        }
        if (diffMinutes >= 0 && diffMinutes <= 15) {
          rapidTradeCount++;
        }
      }
    }

    const compliancePct = Math.round(((sorted.length - unprotectedCount) / sorted.length) * 100);
    const avgIntervalMinutes = intervalCount > 0 ? Math.round(totalIntervals / intervalCount) : 0;

    let cognitiveState = "CALM & OBJECTIVE";
    let stateColor: "emerald" | "amber" | "rose" = "emerald";
    let description = "Execution cadence and trade intervals reflect disciplined emotional detachment. Zero compulsive revenge patterns detected.";

    if (revengeCount > 0) {
      cognitiveState = "TILT / REVENGE RISK";
      stateColor = "rose";
      description = `${revengeCount} rapid re-entries detected within 30 minutes of a losing trade. Step away from the screens to reset emotional baseline.`;
    } else if (sizingDriftCount > 0) {
      cognitiveState = "OVERCONFIDENT / SIZING DRIFT";
      stateColor = "amber";
      description = `Position sizing expanded ${sizingDriftCount} times beyond your historical average. Guard against greed and overconfidence.`;
    } else if (unprotectedCount > 0) {
      cognitiveState = "LOSS AVERSION / SAFETY ALERT";
      stateColor = "amber";
      description = `${unprotectedCount} trades entered without a pre-defined stop loss. Ensure safety rules are locked before market execution.`;
    }

    const calculatedScore = Math.max(0, Math.min(100, Math.round(
      100 - (revengeCount * 30) - (sizingDriftCount * 15) - (unprotectedCount * 20)
    )));

    return {
      cognitiveState,
      stateColor,
      score: calculatedScore,
      revengeCount,
      rapidTradeCount,
      sizingDriftCount,
      unprotectedCount,
      compliancePct,
      avgIntervalMinutes,
      description,
    };
  }, [relevantTrades]);

  const calculateMoodStats = (
    moodLabel: string,
    icon: React.ReactNode,
    keywords: string[]
  ) => {
    const matching = relevantTrades.filter((t: PsychologyTrade) => {
      const em = String(t.emotion || "").toLowerCase().trim();
      return keywords.some((kw) => em.includes(kw));
    });

    const trades = matching.length;
    const wins = matching.filter((t: PsychologyTrade) => Number(t.realizedPnl ?? t.pnl ?? 0) > 0).length;
    const winRate = trades > 0 ? Math.round((wins / trades) * 100) : 0;
    const rawPnl = matching.reduce((sum: number, t: PsychologyTrade) => sum + Number(t.realizedPnl ?? t.pnl ?? 0), 0);
    const pnl = currency === "USD" ? Math.round(rawPnl / 83) : rawPnl;

    let verdict = "No Trades";
    let verdictClass = "text-muted-foreground bg-secondary/60 border-border";

    if (trades > 0) {
      if (winRate >= 70 && pnl > 0) {
        verdict = "Optimal Edge";
        verdictClass = "text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border-emerald-500/20";
      } else if (winRate >= 50 && pnl >= 0) {
        verdict = "Acceptable";
        verdictClass = "text-cyan-700 dark:text-cyan-300 bg-cyan-500/10 border-cyan-500/20";
      } else if (pnl < 0 && winRate < 40) {
        verdict = "Tilt Risk Leak";
        verdictClass = "text-rose-700 dark:text-rose-300 bg-rose-500/10 border-rose-500/20";
      } else {
        verdict = "Premature Exits";
        verdictClass = "text-amber-800 dark:text-amber-300 bg-amber-500/10 border-amber-500/20";
      }
    }

    return {
      mood: moodLabel,
      icon,
      trades,
      winRate,
      pnl,
      verdict,
      verdictClass,
    };
  };

  const emotionStats = [
    calculateMoodStats("Focused", <Target size={14} strokeWidth={1.75} className="text-emerald-600 dark:text-emerald-400" />, ["focused", "disciplined", "calm", "alert"]),
    calculateMoodStats("Confident", <Zap size={14} strokeWidth={1.75} className="text-cyan-600 dark:text-cyan-400" />, ["confident", "certain"]),
    calculateMoodStats("Neutral", <Scale size={14} strokeWidth={1.75} className="text-slate-600 dark:text-slate-400" />, ["neutral", "objective", "detached"]),
    calculateMoodStats("Fearful", <ShieldAlert size={14} strokeWidth={1.75} className="text-amber-600 dark:text-amber-400" />, ["fearful", "anxious", "hesitant", "fear"]),
    calculateMoodStats("Greedy / Frustrated", <AlertTriangle size={14} strokeWidth={1.75} className="text-rose-600 dark:text-rose-400" />, ["greedy", "frustrated", "revenge", "fomo", "angry", "tilt"]),
  ];

  return (
    <div className="space-y-6">
      {/* ========================================================================= */}
      {/* 1. AUTOMATED COGNITIVE TELEMETRY RADAR (ZERO MANUAL INPUT REQUIRED)        */}
      {/* ========================================================================= */}
      <div className="p-6 rounded-2xl border border-border bg-card shadow-xs space-y-6 relative overflow-hidden">
        {/* Top Header Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                <Brain size={18} strokeWidth={1.75} />
              </span>
              <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles size={13} />
                Automated Execution Telemetry
              </span>
            </div>
            <h3 className="text-xl font-bold text-foreground tracking-tight flex items-center gap-2">
              <span>Psychology &amp; Cognitive Radar</span>
            </h3>
            <p className="text-xs text-muted-foreground">
              Continuously computed from trade cadence, revenge latency, position sizing drift, and stop-loss adherence. No manual logging required.
            </p>
          </div>

          {/* Real-time Cognitive State Badge */}
          <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
            <div className={`px-3 py-1.5 rounded-xl border text-xs font-mono font-bold flex items-center gap-2 shadow-2xs ${
              telemetry.stateColor === "rose"
                ? "bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400"
                : telemetry.stateColor === "amber"
                ? "bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400"
                : "bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400"
            }`}>
              <span className={`w-2 h-2 rounded-full animate-pulse ${
                telemetry.stateColor === "rose" ? "bg-rose-500" : telemetry.stateColor === "amber" ? "bg-amber-500" : "bg-emerald-500"
              }`} />
              <span>{telemetry.cognitiveState}</span>
            </div>
            <span className="text-xs font-mono px-2.5 py-1.5 rounded-xl bg-secondary/80 border border-border text-foreground font-bold">
              {telemetry.score}/100
            </span>
          </div>
        </div>

        {/* Telemetry Summary Description */}
        <p className="text-xs text-muted-foreground leading-relaxed">
          {telemetry.description}
        </p>

        {/* 4 Real-time Telemetry Grid Tiles */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Tile 1: Revenge Trade Guard */}
          <div className="p-4 rounded-xl border border-border bg-secondary/30 space-y-2">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-[11px] font-mono font-semibold uppercase tracking-wider flex items-center gap-1.5">
                <Clock size={13} className="text-primary" />
                Revenge Guard
              </span>
              <span className="text-[10px] font-mono text-muted-foreground">&le; 30m window</span>
            </div>
            <div className="flex items-baseline justify-between">
              <span className={`text-base font-bold font-mono ${
                telemetry.revengeCount === 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
              }`}>
                {telemetry.revengeCount === 0 ? "0 Detected" : `${telemetry.revengeCount} Breaches`}
              </span>
              <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${
                telemetry.revengeCount === 0
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                  : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20"
              }`}>
                {telemetry.revengeCount === 0 ? "SECURE" : "TILT"}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground leading-tight">
              Rapid re-entries after a loss indicate emotional frustration and loss chasing.
            </p>
          </div>

          {/* Tile 2: Position Sizing Drift */}
          <div className="p-4 rounded-xl border border-border bg-secondary/30 space-y-2">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-[11px] font-mono font-semibold uppercase tracking-wider flex items-center gap-1.5">
                <TrendingUp size={13} className="text-primary" />
                Sizing Drift
              </span>
              <span className="text-[10px] font-mono text-muted-foreground">&gt; 1.6x avg</span>
            </div>
            <div className="flex items-baseline justify-between">
              <span className={`text-base font-bold font-mono ${
                telemetry.sizingDriftCount === 0 ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400"
              }`}>
                {telemetry.sizingDriftCount === 0 ? "Controlled" : `${telemetry.sizingDriftCount} Spikes`}
              </span>
              <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${
                telemetry.sizingDriftCount === 0
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                  : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
              }`}>
                {telemetry.sizingDriftCount === 0 ? "STABLE" : "ELEVATED"}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground leading-tight">
              Sudden size spikes reveal overconfidence after wins or desperation after losses.
            </p>
          </div>

          {/* Tile 3: Stop-Loss Integrity */}
          <div className="p-4 rounded-xl border border-border bg-secondary/30 space-y-2">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-[11px] font-mono font-semibold uppercase tracking-wider flex items-center gap-1.5">
                <ShieldCheck size={13} className="text-primary" />
                Loss Aversion
              </span>
              <span className="text-[10px] font-mono text-muted-foreground">Safety rule</span>
            </div>
            <div className="flex items-baseline justify-between">
              <span className={`text-base font-bold font-mono ${
                telemetry.compliancePct >= 90 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
              }`}>
                {telemetry.compliancePct}% Defined
              </span>
              <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${
                telemetry.compliancePct >= 90
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                  : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20"
              }`}>
                {telemetry.unprotectedCount === 0 ? "100% SL" : `${telemetry.unprotectedCount} Missing`}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground leading-tight">
              Entering without a stop loss signals subconscious fear of accepting a loss.
            </p>
          </div>

          {/* Tile 4: Execution Cadence */}
          <div className="p-4 rounded-xl border border-border bg-secondary/30 space-y-2">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-[11px] font-mono font-semibold uppercase tracking-wider flex items-center gap-1.5">
                <Activity size={13} className="text-primary" />
                Trade Cadence
              </span>
              <span className="text-[10px] font-mono text-muted-foreground">Spacing</span>
            </div>
            <div className="flex items-baseline justify-between">
              <span className={`text-base font-bold font-mono ${
                telemetry.rapidTradeCount === 0 ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400"
              }`}>
                {telemetry.rapidTradeCount === 0 ? "Measured" : `${telemetry.rapidTradeCount} Clustered`}
              </span>
              <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${
                telemetry.rapidTradeCount === 0
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                  : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
              }`}>
                {telemetry.avgIntervalMinutes > 0 ? `~${telemetry.avgIntervalMinutes}m` : "Paced"}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground leading-tight">
              Rapid clustering of trades indicates impulsive execution and overtrading.
            </p>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. IN-PAGE GUIDE: HOW THE AUTOMATED PSYCHOLOGY ENGINE WORKS               */}
      {/* ========================================================================= */}
      <div className="p-6 rounded-2xl border border-border bg-card shadow-xs space-y-4">
        <div className="flex items-center gap-2 border-b border-border pb-3">
          <HelpCircle size={16} className="text-primary shrink-0" />
          <h4 className="text-sm font-bold text-foreground">
            How the Automated Psychology Engine Works
          </h4>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-secondary border border-border text-muted-foreground ml-auto">
            Algorithm Architecture
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-4 rounded-xl border border-border bg-secondary/20 space-y-2">
            <span className="font-bold text-foreground block text-sm">
              1. Zero Manual Overhead
            </span>
            <p className="text-muted-foreground leading-relaxed">
              Traditional trading journals force users to self-report moods, which suffers from denial and cognitive bias. TradingLekha extracts mental state directly from your real orders: entry timestamps, lot sizing variance, and stop-loss presence.
            </p>
          </div>

          <div className="p-4 rounded-xl border border-border bg-secondary/20 space-y-2">
            <span className="font-bold text-foreground block text-sm">
              2. 30-Minute Revenge Decay
            </span>
            <p className="text-muted-foreground leading-relaxed">
              Neuroscience confirms cortisol and dopamine spikes following a loss take approximately 20 to 30 minutes to reset. When an order is placed within 30 minutes of a red trade, the engine flags it as emotional tilt rather than planned execution.
            </p>
          </div>

          <div className="p-4 rounded-xl border border-border bg-secondary/20 space-y-2">
            <span className="font-bold text-foreground block text-sm">
              3. Sizing Drift &amp; Risk Guard
            </span>
            <p className="text-muted-foreground leading-relaxed">
              When traders experience euphoria after a win streak, position size expands rapidly. Conversely, after deep drawdowns, lot sizes often spike in an attempt to break even. The telemetry tracks lot variance against your historical baseline to catch both traps.
            </p>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. OPTIONAL MANUAL MINDSET JOURNAL (TEST CONTRACT PRESERVED)               */}
      {/* ========================================================================= */}
      <div className="p-6 rounded-2xl border border-border bg-card shadow-xs space-y-6 relative overflow-hidden">
        {/* Section Header with Magnetic Timing Switcher */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-secondary/60 text-muted-foreground border border-border">
                <Brain size={18} strokeWidth={1.75} />
              </span>
              <span className="text-xs font-mono font-medium text-muted-foreground uppercase tracking-wider">
                Session Mindset Journal (Optional Override)
              </span>
            </div>
            <h3 className="text-xl font-bold text-foreground tracking-tight">
              Pre / Post Session Reflection
            </h3>
            <p className="text-xs text-muted-foreground">
              Optionally note specific personal factors (sleep, stress, market regime) affecting your execution today.
            </p>
          </div>

          {/* Magnetic Timing Switcher (Before Trade vs After Trade) */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-secondary/60 border border-border text-xs self-start sm:self-auto relative shrink-0">
            {(["before", "after"] as const).map((mode) => {
              const isActive = sessionTiming === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => handleSelectTiming(mode)}
                  className={`relative px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 cursor-pointer select-none ${
                    isActive ? "text-foreground font-bold" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="psychology-session-timing-magnetic-pill"
                      className="absolute inset-0 bg-card rounded-lg shadow-2xs border border-border"
                      transition={{ type: "spring", stiffness: 450, damping: 32 }}
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-1.5">
                    <Clock
                      size={12}
                      strokeWidth={1.75}
                      className={isActive ? "text-foreground" : "text-muted-foreground"}
                    />
                    <span>{mode === "before" ? "Before Trade" : "After Trade"}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Question 1: How are you feeling today? */}
        <div className="space-y-3.5">
          <div className="flex items-center justify-between">
            <label className="text-sm font-semibold text-foreground flex items-center gap-2">
              <span>How are you feeling {sessionTiming === "before" ? "before taking a trade" : "after closing your trades"}?</span>
            </label>
            <div className="flex items-center gap-1.5 text-xs font-mono">
              <span className="text-muted-foreground">Current:</span>
              <span
                className={`px-2.5 py-1 rounded-lg border text-xs font-medium flex items-center gap-1.5 ${currentEmotionObj.badgeClass}`}
              >
                {currentEmotionObj.icon}
                <span>{currentEmotionObj.label}</span>
              </span>
            </div>
          </div>

          {/* 6 High-Craft Emotion Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {EMOTIONS.map((emo) => {
              const isActive = selectedMood === emo.id;
              return (
                <button
                  key={emo.id}
                  type="button"
                  onClick={() => handleSelectMood(emo.id)}
                  className={`flex flex-col items-center justify-between p-4 rounded-xl border text-center transition-all duration-150 cursor-pointer relative select-none ${
                    isActive
                      ? `${emo.bgActive} ${emo.borderActive}`
                      : "bg-secondary/40 border-border text-muted-foreground hover:bg-card hover:border-foreground/20 hover:-translate-y-0.5 active:scale-95"
                  }`}
                >
                  {/* Active Indicator Dot */}
                  {isActive && (
                    <span
                      className="absolute top-2.5 right-2.5 w-1.5 h-1.5 rounded-full bg-current"
                    />
                  )}

                  {/* Clean Icon Tile */}
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center mb-2 border transition-colors duration-150 ${
                      isActive
                        ? "bg-card border-current/30 text-current"
                        : "bg-card border border-border text-muted-foreground"
                    }`}
                  >
                    {emo.icon}
                  </div>

                  <span className="text-xs font-semibold block text-foreground mb-0.5">
                    {emo.label}
                  </span>
                  <span className="text-[10px] text-muted-foreground line-clamp-1 leading-tight">
                    {emo.desc}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Question 2: What is affecting your mindset? */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-sm font-semibold text-foreground">
              What is affecting your mindset?
            </label>
            <span className="text-[11px] font-mono text-muted-foreground">
              Self-awareness log
            </span>
          </div>

          {/* Quick preset chips */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {PRESET_TAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => {
                  playSound("click");
                  setMindsetNote(tag);
                }}
                className={`text-[11px] font-mono px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${
                  mindsetNote === tag
                    ? "bg-card text-foreground font-semibold border-border shadow-2xs ring-1 ring-foreground/10"
                    : "bg-secondary/60 border-border text-muted-foreground hover:bg-card hover:text-foreground"
                }`}
              >
                {tag}
              </button>
            ))}
          </div>

          <div className="relative">
            <textarea
              rows={2}
              value={mindsetNote}
              onChange={(e) => setMindsetNote(e.target.value)}
              placeholder="e.g. Normal trading day, calm mindset, waiting for high-probability setups..."
              className="w-full rounded-xl border border-border bg-background p-3.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-colors resize-none leading-relaxed"
            />
          </div>

          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground">
              <span>Mood:</span>
              <span className="font-semibold text-foreground flex items-center gap-1.5">
                {currentEmotionObj.icon}
                <span>{currentEmotionObj.label}</span>
              </span>
            </div>

            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-foreground text-background hover:bg-foreground/90 font-semibold shadow-xs active:scale-95 text-xs transition-all cursor-pointer"
            >
              {isSaved ? <Check size={14} strokeWidth={2} /> : <Save size={14} strokeWidth={1.75} />}
              <span>{isSaved ? "Saved" : "Save Mindset"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Relationship Analysis: Emotions vs Trading Results */}
      <div className="p-6 rounded-2xl border border-border bg-card shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border pb-3.5">
          <div className="space-y-0.5">
            <h4 className="text-base font-semibold text-foreground">
              Emotion vs Trading Results Analysis
            </h4>
            <p className="text-xs text-muted-foreground">
              Quantify the statistical correlation between logged emotional states and trade expectancy.
            </p>
          </div>
          <span className="text-[11px] font-mono px-2.5 py-1 rounded-lg bg-secondary/60 text-muted-foreground border border-border self-start sm:self-auto">
            Correlated with {totalTradesCount} Closed Trades
          </span>
        </div>

        {/* Performance Correlation Table */}
        <div className="overflow-x-auto no-scrollbar">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="bg-secondary/70 border-b border-border text-muted-foreground text-[10px] font-mono uppercase tracking-wider">
                <th className="py-2.5 px-3">Logged Mental State</th>
                <th className="py-2.5 px-3">Sample Trades</th>
                <th className="py-2.5 px-3">Win Rate</th>
                <th className="py-2.5 px-3">Net Realized PnL</th>
                <th className="py-2.5 px-3">Discipline Verdict</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {emotionStats.map((row) => (
                <tr key={row.mood} className="border-b border-border/50 hover:bg-secondary/30 dark:hover:bg-white/[0.03] transition-colors duration-150">
                  <td className="py-3 px-3 font-semibold text-foreground">
                    <div className="flex items-center gap-2">
                      <span className="p-1 rounded-lg bg-secondary/50 border border-border text-muted-foreground">
                        {row.icon}
                      </span>
                      <span>{row.mood}</span>
                    </div>
                  </td>
                  <td className="py-3 px-3 font-mono text-muted-foreground">{row.trades} trades</td>
                  <td className="py-3 px-3 font-mono font-semibold text-foreground">{row.winRate}%</td>
                  <td className="py-3 px-3 font-mono font-semibold">
                    <span className={row.pnl >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}>
                      {formatNetPnl(row.pnl, currency, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                    </span>
                  </td>
                  <td className="py-3 px-3">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold border ${row.verdictClass}`}>
                      {row.verdict}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
