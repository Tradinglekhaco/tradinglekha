"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Brain,
  Target,
  Zap,
  Scale,
  ShieldAlert,
  TrendingUp,
  AlertTriangle,
  Save,
  Check,
  Clock,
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
      {/* Main Psychology Input Card */}
      <div className="p-6 rounded-2xl border border-border bg-card shadow-xs space-y-6 relative overflow-hidden">
        {/* Section Header with Magnetic Timing Switcher */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-secondary/60 text-muted-foreground border border-border">
                <Brain size={18} strokeWidth={1.75} />
              </span>
              <span className="text-xs font-mono font-medium text-muted-foreground uppercase tracking-wider">
                Trading Psychology Tracker
              </span>
            </div>
            <h3 className="text-xl font-bold text-foreground tracking-tight">
              Cognitive State & Mental Conditioning
            </h3>
            <p className="text-xs text-muted-foreground">
              Record emotional state before and after market execution to analyze cognitive biases and tilt patterns.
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
