"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Cell,
  Tooltip as RechartsTooltip,
} from "recharts";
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
  timeframe?: string;
  customStartDate?: string;
  customEndDate?: string;
  onMoodSave?: (mood: string, notes: string) => void;
  onMoodLogged?: (mood: string) => void;
  trades?: PsychologyTrade[];
}

const getPsychKey = (acc: string, date: string, timing: string) => `tradinglekha_psych_${acc || "profile_1"}_${date}_${timing}`;

export function TradingPsychologyTracker(props: TradingPsychologyTrackerProps) {
  const {
    activeAccountId,
    currency = "INR",
    timeframe = "all",
    customStartDate,
    customEndDate,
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
  const [dailyTradeLimit, setDailyTradeLimit] = useState<number>(3);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const saved = Number(localStorage.getItem(`tradinglekha_daily_limit_${activeAcc || "profile_1"}`));
      if (Number.isFinite(saved) && saved >= 1 && saved <= 50) {
        setDailyTradeLimit(Math.round(saved));
      } else {
        setDailyTradeLimit(3);
      }
    } catch {}
  }, [activeAcc]);

  const handleDailyLimitChange = (nextVal: number) => {
    const clamped = Math.max(1, Math.min(50, Math.round(nextVal || 1)));
    setDailyTradeLimit(clamped);
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(`tradinglekha_daily_limit_${activeAcc || "profile_1"}`, String(clamped));
      } catch {}
    }
  };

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

  // Fast cache-first trade loader using dedupedFetch (avoids hammering DB on every switch)
  const fetchTrades = React.useCallback(async (force = false) => {
    try {
      const {
        getTradesFromMemory,
        getStoredTrades,
        setStoredTrades,
        dedupedFetch,
        DB_SYNC_INTERVAL_MS,
      } = await import("@/lib/client-cache");

      // 1. Instant hydration from RAM or localStorage (0ms UI latency)
      if (!force) {
        const mem = getTradesFromMemory();
        if (Array.isArray(mem) && mem.length > 0) {
          setInternalTrades(mem);
        } else {
          const local = getStoredTrades();
          if (Array.isArray(local) && local.length > 0) {
            setInternalTrades(local);
          }
        }
      }

      // 2. Single deduplicated background revalidation (respects cache TTL)
      const data = await dedupedFetch<any[]>("/api/trades?status=CLOSED", {
        tags: ["trades"],
        cacheTtlMs: DB_SYNC_INTERVAL_MS,
        forceRefresh: force,
      });
      if (Array.isArray(data)) {
        setInternalTrades(data);
        setStoredTrades(data);
      }
    } catch (e) {
      console.error("Failed to load trades for psychology tracker", e);
      try {
        const { getStoredTrades } = await import("@/lib/client-cache");
        const local = getStoredTrades();
        if (Array.isArray(local) && local.length > 0) {
          setInternalTrades(local);
        }
      } catch {}
    }
  }, []);

  useEffect(() => {
    if (propTrades && Array.isArray(propTrades) && propTrades.length > 0) {
      setInternalTrades(propTrades);
      return;
    }
    fetchTrades();
  }, [propTrades, fetchTrades]);

  // Real-time listener: refresh psychology calculations immediately when any trade is added, confirmed, or deleted
  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleTradeEvent = () => {
      fetchTrades();
    };

    window.addEventListener("tradeSaved", handleTradeEvent);
    window.addEventListener("tradeConfirmed", handleTradeEvent);
    window.addEventListener("tradesBatchConfirmed", handleTradeEvent);
    window.addEventListener("tradesBatchLogged", handleTradeEvent);
    window.addEventListener("tradeDeleted", handleTradeEvent);
    window.addEventListener("tradesBatchDeleted", handleTradeEvent);
    window.addEventListener("tradesUpdated", handleTradeEvent);
    window.addEventListener("moodLogged", handleTradeEvent);

    return () => {
      window.removeEventListener("tradeSaved", handleTradeEvent);
      window.removeEventListener("tradeConfirmed", handleTradeEvent);
      window.removeEventListener("tradesBatchConfirmed", handleTradeEvent);
      window.removeEventListener("tradesBatchLogged", handleTradeEvent);
      window.removeEventListener("tradeDeleted", handleTradeEvent);
      window.removeEventListener("tradesBatchDeleted", handleTradeEvent);
      window.removeEventListener("tradesUpdated", handleTradeEvent);
      window.removeEventListener("moodLogged", handleTradeEvent);
    };
  }, [fetchTrades]);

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
  const relevantTrades = useMemo(() => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    let startMs: number | null = null;
    let endMs: number | null = null;
    const tf = (timeframe || "all").toLowerCase();

    if (tf === "today" || tf === "1d") {
      startMs = todayStart;
      endMs = todayStart + 86400000 - 1;
    } else if (tf === "yesterday") {
      startMs = todayStart - 86400000;
      endMs = todayStart - 1;
    } else if (tf === "week" || tf === "this_week" || tf === "7d") {
      if (tf === "7d") {
        startMs = todayStart - 6 * 86400000;
      } else {
        const day = now.getDay();
        const diff = day === 0 ? 6 : day - 1;
        startMs = todayStart - diff * 86400000;
      }
      endMs = now.getTime();
    } else if (tf === "month" || tf === "this_month") {
      startMs = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
      endMs = now.getTime();
    } else if (tf === "30d") {
      startMs = todayStart - 29 * 86400000;
      endMs = now.getTime();
    } else if (tf === "90d") {
      startMs = todayStart - 89 * 86400000;
      endMs = now.getTime();
    } else if (tf === "1y") {
      const yrAgo = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate()).getTime();
      startMs = yrAgo;
      endMs = now.getTime();
    } else if (tf === "ytd") {
      startMs = new Date(now.getFullYear(), 0, 1).getTime();
      endMs = now.getTime();
    } else if (tf === "custom") {
      if (customStartDate) {
        const s = new Date(customStartDate);
        if (!isNaN(s.getTime())) startMs = new Date(s.getFullYear(), s.getMonth(), s.getDate()).getTime();
      }
      if (customEndDate) {
        const e = new Date(customEndDate);
        if (!isNaN(e.getTime())) endMs = new Date(e.getFullYear(), e.getMonth(), e.getDate(), 23, 59, 59, 999).getTime();
      }
    }

    return loadedTrades.filter((t: PsychologyTrade) => {
      if (activeAcc && activeAcc !== "profile_1" && activeAcc !== "all") {
        const cat = t.accountCategory || t.accountId || "";
        if (cat !== activeAcc) return false;
      }
      if (startMs !== null || endMs !== null) {
        const rawDate =
          (t as any).closedAt ||
          (t as any).openedAt ||
          (t as any).entryTime ||
          (t as any).entryDate ||
          (t as any).tradeDate ||
          (t as any).date ||
          (t as any).createdAt;
        if (!rawDate) return true;
        const ts = new Date(rawDate).getTime();
        if (isNaN(ts)) return true;
        if (startMs !== null && ts < startMs) return false;
        if (endMs !== null && ts > endMs) return false;
      }
      return true;
    });
  }, [loadedTrades, activeAcc, timeframe, customStartDate, customEndDate]);

  const totalTradesCount = relevantTrades.length;

  // Automated Cognitive State Derivation (Zero Manual Input Required)
  const telemetry = useMemo(() => {
    if (relevantTrades.length === 0) {
      return {
        cognitiveState: "NO DATA YET",
        stateColor: "slate" as const,
        score: null as number | null,
        revengeCount: 0,
        rapidTradeCount: 0,
        sizingDriftCount: 0,
        unprotectedCount: 0,
        compliancePct: null as number | null,
        avgIntervalMinutes: 0,
        description: "No closed trades logged yet. Log trades to calculate your live psychology score.",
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
    let stateColor: "emerald" | "amber" | "rose" | "slate" = "emerald";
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

  const mindsetWinProbability = useMemo(() => {
    const states = [
      { label: "Calm", keywords: ["calm", "disciplined"], color: "#10b981" },
      { label: "Focused", keywords: ["focused", "patient"], color: "#38bdf8" },
      { label: "Confident", keywords: ["confident", "motivated"], color: "#22c55e" },
      { label: "Anxious", keywords: ["anxious", "fearful", "hesitant"], color: "#f59e0b" },
      { label: "FOMO", keywords: ["fomo", "greedy"], color: "#fb923c" },
      { label: "Regret", keywords: ["regret", "frustrated"], color: "#818cf8" },
      { label: "Revenge", keywords: ["revenge", "angry", "tilt"], color: "#f43f5e" },
    ];

    const matchedIds = new Set<string>();
    const totalCount = relevantTrades.length;

    const rows = states
      .map((st) => {
        const matching = relevantTrades.filter((t: PsychologyTrade) => {
          const em = String(t.emotion || "").toLowerCase();
          const before = String((t as any).psychology?.beforeMood || "").toLowerCase();
          const after = String((t as any).psychology?.afterMood || "").toLowerCase();
          const hit = st.keywords.some((kw) => em.includes(kw) || before.includes(kw) || after.includes(kw));
          if (hit && t.id) matchedIds.add(String(t.id));
          return hit;
        });
        const count = matching.length;
        const wins = matching.filter((t: PsychologyTrade) => Number(t.realizedPnl ?? t.pnl ?? 0) > 0).length;
        const winProb = count > 0 ? Math.round((wins / count) * 100) : 0;
        const sharePct = totalCount > 0 ? Math.round((count / totalCount) * 100) : 0;
        const rawPnl = matching.reduce((sum: number, t: PsychologyTrade) => sum + Number(t.realizedPnl ?? t.pnl ?? 0), 0);
        const pnl = currency === "USD" ? Math.round(rawPnl / 83) : rawPnl;
        return {
          state: st.label,
          winProb,
          sharePct,
          trades: count,
          pnl,
          color: st.color,
        };
      })
      .filter((item) => item.trades > 0);

    // Explicitly account for trades where the user did not select any mood/discipline state
    const unselected = relevantTrades.filter((t: PsychologyTrade, idx: number) => {
      if (t.id && matchedIds.has(String(t.id))) return false;
      const em = String(t.emotion || "").toLowerCase();
      const before = String((t as any).psychology?.beforeMood || "").toLowerCase();
      const after = String((t as any).psychology?.afterMood || "").toLowerCase();
      return !states.some((st) => st.keywords.some((kw) => em.includes(kw) || before.includes(kw) || after.includes(kw)));
    });

    if (unselected.length > 0) {
      const wins = unselected.filter((t: PsychologyTrade) => Number(t.realizedPnl ?? t.pnl ?? 0) > 0).length;
      const rawPnl = unselected.reduce((sum: number, t: PsychologyTrade) => sum + Number(t.realizedPnl ?? t.pnl ?? 0), 0);
      rows.push({
        state: "Unselected",
        winProb: Math.round((wins / unselected.length) * 100),
        sharePct: totalCount > 0 ? Math.max(0, 100 - rows.reduce((s, r) => s + r.sharePct, 0)) : 0,
        trades: unselected.length,
        pnl: currency === "USD" ? Math.round(rawPnl / 83) : rawPnl,
        color: "#94a3b8",
      });
    }

    return rows;
  }, [relevantTrades, currency]);

  // Dynamic overall win rate baseline
  const overallWins = relevantTrades.filter(
    (t: any) => Number(t.realizedPnl ?? t.pnl ?? 0) > 0
  ).length;
  const overallWinRate =
    relevantTrades.length > 0
      ? Math.round((overallWins / relevantTrades.length) * 100)
      : 50;

  // Pre-calculate session and behavioral telemetry per trade for real dynamic attribution
  const tradeAttribution = useMemo(() => {
    const sorted = [...relevantTrades].sort((a: any, b: any) => {
      const tA = new Date(a.entryTime || a.openedAt || a.createdAt || 0).getTime();
      const tB = new Date(b.entryTime || b.openedAt || b.createdAt || 0).getTime();
      return tA - tB;
    });

    const sizes = sorted
      .map((t: any) => Math.abs(Number(t.size) || Number(t.riskAmount) || 1))
      .filter((s) => s > 0);
    const avgSize = sizes.length > 0 ? sizes.reduce((a, b) => a + b, 0) / sizes.length : 1;

    // Day counts for paced execution
    const dayCounts: Record<string, number> = {};
    sorted.forEach((t: any) => {
      const dStr = t.openedAt || t.entryTime || t.createdAt;
      if (dStr) {
        const key = new Date(dStr).toISOString().split("T")[0];
        dayCounts[key] = (dayCounts[key] || 0) + 1;
      }
    });

    return sorted.map((t: any, idx: number) => {
      const pnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);
      const isWin = pnl > 0;
      const em = String(t.emotion || "").toLowerCase();
      const psych = String(t.psychology || "").toLowerCase();
      const notes = String(t.entryReason || t.notes || t.lessonLearned || "").toLowerCase();
      const text = `${em} ${psych} ${notes}`;
      const tTime = new Date(t.entryTime || t.openedAt || t.createdAt || 0).getTime();
      const thisSize = Math.abs(Number(t.size) || Number(t.riskAmount) || 1);
      const hasExplicitStop = Boolean(t.stopLoss) || t.hasStop === true;
      const dStr = t.openedAt || t.entryTime || t.createdAt;
      const dateKey = dStr ? new Date(dStr).toISOString().split("T")[0] : "";
      const isPacedSession = dateKey ? (dayCounts[dateKey] || 0) <= 3 : true;

      let isRevengeCandidate = false;
      let isRapidEntry = false;
      if (idx > 0) {
        const prev = sorted[idx - 1] as any;
        const prevPnl = Number(prev.realizedPnl ?? prev.pnl ?? 0);
        const prevTime = new Date(prev.exitTime || prev.closedAt || prev.entryTime || prev.openedAt || 0).getTime();
        const diffMins = (tTime - prevTime) / 60000;
        if (prevPnl < 0 && diffMins >= 0 && diffMins <= 30) {
          isRevengeCandidate = true;
        }
        if (diffMins >= 0 && diffMins <= 10) {
          isRapidEntry = true;
        }
      }

      // Check positive categories
      const isPatient =
        text.includes("patient") ||
        text.includes("patience") ||
        text.includes("waited") ||
        text.includes("wait") ||
        text.includes("level") ||
        (Number(t.holdMinutes ?? 0) >= 12 || (isWin && t.followedPlan !== false));

      const isFocused =
        text.includes("focused") ||
        text.includes("focus") ||
        text.includes("alert") ||
        text.includes("deep focus") ||
        text.includes("plan") ||
        (isPacedSession && (Boolean(t.setupId) || Boolean(t.setupLegacy) || hasExplicitStop));

      const isConfident =
        text.includes("confident") ||
        text.includes("confidence") ||
        text.includes("conviction") ||
        (thisSize >= avgSize * 0.9 && t.followedPlan !== false);

      const isCalm =
        text.includes("calm") ||
        text.includes("relaxed") ||
        text.includes("peaceful") ||
        text.includes("detached") ||
        (!isRevengeCandidate && !isRapidEntry);

      const isDisciplined =
        text.includes("disciplined") ||
        text.includes("discipline") ||
        text.includes("rule") ||
        (t.followedPlan !== false && hasExplicitStop);

      // Check negative categories
      const isImpatient =
        text.includes("impatient") ||
        text.includes("impatience") ||
        text.includes("rushed") ||
        text.includes("early") ||
        isRapidEntry;

      const isFrustrated =
        text.includes("frustrated") ||
        text.includes("frustration") ||
        text.includes("annoyed") ||
        text.includes("angry") ||
        (isRevengeCandidate && !isWin);

      const isRevenge =
        text.includes("revenge") ||
        text.includes("tilt") ||
        text.includes("chasing") ||
        (isRevengeCandidate && thisSize >= avgSize * 1.2);

      const isFearful =
        text.includes("fearful") ||
        text.includes("fear") ||
        text.includes("anxious") ||
        text.includes("scared") ||
        (!hasExplicitStop && !isWin);

      const isGreedy =
        text.includes("greedy") ||
        text.includes("greed") ||
        text.includes("fomo") ||
        text.includes("oversized") ||
        thisSize > avgSize * 1.6;

      return {
        trade: t,
        pnl,
        isWin,
        tags: {
          Patient: isPatient,
          Focused: isFocused,
          Confident: isConfident,
          Calm: isCalm,
          Disciplined: isDisciplined,
          Impatient: isImpatient,
          Frustrated: isFrustrated,
          Revenge: isRevenge,
          Fearful: isFearful,
          Greedy: isGreedy,
        },
      };
    });
  }, [relevantTrades]);

  // 1. Dynamic Negative Emotions Gap from real trade data
  const negativeEmotionsGap = useMemo(() => {
    const emotionNames = ["Impatient", "Frustrated", "Revenge", "Fearful", "Greedy"] as const;

    return emotionNames.map((name) => {
      const withItems = tradeAttribution.filter((item) => item.tags[name]);
      const withoutItems = tradeAttribution.filter((item) => !item.tags[name]);

      const withCount = withItems.length;
      const withoutCount = withoutItems.length;

      const withWins = withItems.filter((i) => i.isWin).length;
      const withoutWins = withoutItems.filter((i) => i.isWin).length;

      const withWr = withCount > 0 ? Math.round((withWins / withCount) * 100) : 0;
      const withoutWr = withoutCount > 0 ? Math.round((withoutWins / withoutCount) * 100) : overallWinRate;

      return {
        name,
        withWr,
        withoutWr,
        trades: withCount,
      };
    });
  }, [tradeAttribution, overallWinRate]);

  // 2. Dynamic Positive Emotions Gap from real trade data (matching Screenshot 1)
  const positiveEmotionsGap = useMemo(() => {
    const emotionNames = ["Patient", "Focused", "Confident", "Calm", "Disciplined"] as const;

    return emotionNames.map((name) => {
      const withItems = tradeAttribution.filter((item) => item.tags[name]);
      const withoutItems = tradeAttribution.filter((item) => !item.tags[name]);

      const withCount = withItems.length;
      const withoutCount = withoutItems.length;

      const withWins = withItems.filter((i) => i.isWin).length;
      const withoutWins = withoutItems.filter((i) => i.isWin).length;

      const withWr = withCount > 0 ? Math.round((withWins / withCount) * 100) : 0;
      const withoutWr = withoutCount > 0 ? Math.round((withoutWins / withoutCount) * 100) : overallWinRate;

      return {
        name,
        withWr,
        withoutWr,
        trades: withCount,
      };
    });
  }, [tradeAttribution, overallWinRate]);

  // 3. Dynamic Life & Execution Habits Gap from real daily session tracking
  const lifeHabitsGap = useMemo(() => {
    const dayMap = new Map<string, any[]>();
    relevantTrades.forEach((t: any) => {
      const dStr = t.openedAt || t.closedAt || t.entryTime || t.createdAt;
      if (!dStr) return;
      const key = new Date(dStr).toISOString().split("T")[0];
      if (!dayMap.has(key)) dayMap.set(key, []);
      dayMap.get(key)!.push(t);
    });

    const days = Array.from(dayMap.entries()).map(([dateKey, dayTrades]) => {
      const totalPnl = dayTrades.reduce((sum, t) => sum + Number(t.realizedPnl ?? t.pnl ?? 0), 0);
      const convertedPnl = currency === "USD" ? Math.round(totalPnl / 83) : Math.round(totalPnl);
      const count = dayTrades.length;
      const hasPlan = dayTrades.every((t) => t.followedPlan !== false);
      const hasStop = dayTrades.every((t) => (t.stopLoss != null && Number(t.stopLoss) > 0) || t.hasStop === true);
      const hasNotes = dayTrades.some((t) => (t.entryReason && t.entryReason.length > 5) || (t.exitReason && t.exitReason.length > 5) || (t.lessonLearned && t.lessonLearned.length > 5));
      const isMorning = dayTrades.some((t) => {
        const d = new Date(t.openedAt || t.entryTime || 0);
        const utc = d.getTime() + d.getTimezoneOffset() * 60000;
        const ist = new Date(utc + 5.5 * 3600000);
        const min = ist.getHours() * 60 + ist.getMinutes();
        return min >= 555 && min < 690; // 9:15 - 11:30 AM IST
      });
      const hasCalmMood = dayTrades.some((t) => {
        const em = String(t.emotion || "").toLowerCase();
        return em.includes("calm") || em.includes("focused") || em.includes("patient") || em.includes("disciplined");
      });
      const isPaced = count <= dailyTradeLimit; // User-configurable daily trade limit

      return {
        dateKey,
        convertedPnl,
        hasPlan,
        hasStop,
        hasNotes,
        isMorning,
        hasCalmMood,
        isPaced,
      };
    });

    const totalDays = days.length;
    if (totalDays === 0) {
      return [
        { name: "Followed written plan", withPnl: 0, withoutPnl: 0, days: "0/0" },
        { name: "Hard stop-loss defined", withPnl: 0, withoutPnl: 0, days: "0/0" },
        { name: `Paced execution (≤${dailyTradeLimit}/day)`, withPnl: 0, withoutPnl: 0, days: "0/0" },
        { name: "Documented trade notes", withPnl: 0, withoutPnl: 0, days: "0/0" },
        { name: "Morning session focus", withPnl: 0, withoutPnl: 0, days: "0/0" },
        { name: "Focused & calm mindset", withPnl: 0, withoutPnl: 0, days: "0/0" },
      ];
    }

    const calcHabit = (name: string, predicate: (d: typeof days[0]) => boolean) => {
      const withDays = days.filter(predicate);
      const withoutDays = days.filter((d) => !predicate(d));

      const withAvg = withDays.length > 0
        ? Math.round(withDays.reduce((sum, d) => sum + d.convertedPnl, 0) / withDays.length)
        : 0;
      const withoutAvg = withoutDays.length > 0
        ? Math.round(withoutDays.reduce((sum, d) => sum + d.convertedPnl, 0) / withoutDays.length)
        : 0;

      return {
        name,
        withPnl: withAvg,
        withoutPnl: withoutAvg,
        days: `${withDays.length}/${withoutDays.length}`,
      };
    };

    return [
      calcHabit("Followed written plan", (d) => d.hasPlan),
      calcHabit("Hard stop-loss defined", (d) => d.hasStop),
      calcHabit(`Paced execution (≤${dailyTradeLimit}/day)`, (d) => d.isPaced),
      calcHabit("Documented trade notes", (d) => d.hasNotes),
      calcHabit("Morning session focus", (d) => d.isMorning),
      calcHabit("Focused & calm mindset", (d) => d.hasCalmMood),
    ];
  }, [relevantTrades, currency, dailyTradeLimit]);

  const sym = currency === "USD" ? "$" : "₹";

  return (
    <div className="space-y-6 relative">

      {/* Compact Highlighted Mindset Summary */}
      {(() => {
        const allEmos = [...positiveEmotionsGap, ...negativeEmotionsGap].filter((e) => e.trades > 0);
        const bestEmo = [...positiveEmotionsGap].filter((e) => e.trades > 0).sort((a, b) => b.withWr - a.withWr)[0];
        const worstEmo = [...negativeEmotionsGap].filter((e) => e.trades > 0).sort((a, b) => a.withWr - b.withWr)[0];
        const gapDiff = bestEmo && worstEmo ? bestEmo.withWr - worstEmo.withWr : null;

        return (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3.5 sm:p-4 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-500">
                  Best Mindset
                </span>
                {bestEmo && (
                  <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-500 text-[10px] font-mono font-bold">
                    {bestEmo.withWr}% WR
                  </span>
                )}
              </div>
              <div className="text-base sm:text-lg font-bold text-foreground truncate">
                {bestEmo ? bestEmo.name : "No mood data"}
              </div>
              <p className="text-[11px] text-muted-foreground truncate">
                {bestEmo
                  ? `${bestEmo.trades} trades vs ${bestEmo.withoutWr}% otherwise`
                  : "Tag emotions on trades to identify peak state"}
              </p>
            </div>

            <div className="rounded-xl border border-rose-500/30 bg-rose-500/5 p-3.5 sm:p-4 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-rose-500">
                  Highest Risk
                </span>
                {worstEmo && (
                  <span className="px-2 py-0.5 rounded-md bg-rose-500/15 text-rose-500 text-[10px] font-mono font-bold">
                    {worstEmo.withWr}% WR
                  </span>
                )}
              </div>
              <div className="text-base sm:text-lg font-bold text-foreground truncate">
                {worstEmo ? worstEmo.name : totalTradesCount === 0 ? "No data" : "No Tilt"}
              </div>
              <p className="text-[11px] text-muted-foreground truncate">
                {worstEmo
                  ? `Avoid trading when ${worstEmo.name.toLowerCase()} (${worstEmo.trades}t)`
                  : totalTradesCount === 0
                  ? "Log and tag trades to detect tilt patterns"
                  : "No FOMO or Revenge trades logged"}
              </p>
            </div>

            <div className="rounded-xl border border-primary/25 bg-primary/5 p-3.5 sm:p-4 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
                  Mindset Edge
                </span>
                <span className="px-2 py-0.5 rounded-md bg-primary/15 text-primary text-[10px] font-mono font-bold">
                  {allEmos.length} states
                </span>
              </div>
              <div className="text-base sm:text-lg font-bold text-foreground font-mono truncate">
                {gapDiff !== null ? `${gapDiff >= 0 ? "+" : ""}${gapDiff}% Win Rate` : "Baseline Active"}
              </div>
              <p className="text-[11px] text-muted-foreground truncate">
                {gapDiff !== null
                  ? `Best state beats worst by ${Math.abs(gapDiff)} pts`
                  : "Log mood check-ins to compare states"}
              </p>
            </div>
          </div>
        );
      })()}

      {/* Mindset Win Probability Visual (Compact, Desktop & Mobile Aligned) */}
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-foreground">Mindset win probability</h3>
            <p className="text-[11px] text-muted-foreground">
              Win rate &amp; P&amp;L across each logged emotional state
            </p>
          </div>
          <span className="text-[11px] font-mono text-muted-foreground px-2 py-0.5 rounded-md bg-secondary/70 border border-border/60">
            {mindsetWinProbability.reduce((acc, m) => acc + m.trades, 0)} tagged trades
          </span>
        </div>

        {mindsetWinProbability.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
            <div className="lg:col-span-7 h-36 sm:h-40 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={mindsetWinProbability} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                  <XAxis dataKey="state" stroke="#888888" fontSize={10} tickLine={false} />
                  <YAxis stroke="#888888" fontSize={10} tickLine={false} domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
                  <RechartsTooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const d = payload[0].payload;
                      return (
                        <div className="bg-popover border border-border p-2 rounded-xl text-xs font-mono shadow-md space-y-0.5">
                          <p className="font-bold text-foreground font-sans">{d.state}</p>
                          <p className="text-foreground font-bold">{d.winProb}% Win Rate</p>
                          <p className="text-muted-foreground">{d.trades} trades ({d.sharePct}% of total)</p>
                          <p className={d.pnl >= 0 ? "text-emerald-500 font-bold" : "text-rose-500 font-bold"}>
                            {formatNetPnl(d.pnl, currency)}
                          </p>
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="winProb" radius={[5, 5, 0, 0]} maxBarSize={30}>
                    {mindsetWinProbability.map((entry, idx) => (
                      <Cell key={`mind-${idx}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="lg:col-span-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2">
              {mindsetWinProbability.map((m) => (
                <div
                  key={m.state}
                  className="px-2.5 py-2 rounded-xl bg-secondary/35 border border-border/60 flex items-center justify-between gap-2 text-xs min-w-0"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: m.color }} />
                    <span className="font-semibold text-foreground truncate">{m.state}</span>
                  </div>
                  <span className="font-mono font-bold text-foreground shrink-0">
                    {m.winProb}% <span className="text-[10px] text-muted-foreground font-normal">({m.sharePct}%)</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="py-6 text-center text-xs text-muted-foreground border border-dashed border-border rounded-xl">
            No mood-tagged trades in this profile yet. Log your state in the check-in popup or trade modal to see win probability.
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 0. VISUAL EMOTION GAP & LIFE TRACKER                                      */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Negative Emotions Card */}
        <div className="rounded-2xl border border-border bg-card p-4 shadow-xs flex flex-col justify-between">
          <div className="mb-3">
            <h3 className="text-sm font-bold text-foreground">Negative emotions</h3>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Win rate under tilt or anxiety vs baseline
            </p>
          </div>

          <div className="space-y-2.5">
            {negativeEmotionsGap.map((emo) => {
              const gap = emo.withWr - emo.withoutWr;
              return (
                <div key={emo.name} className="space-y-1">
                  <div className="flex items-center justify-between text-xs gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-semibold text-foreground truncate">{emo.name}</span>
                      <span className="text-[10px] text-muted-foreground shrink-0">({emo.trades}t)</span>
                    </div>
                    <div className="flex items-center gap-1.5 font-mono shrink-0">
                      <span className="font-bold text-rose-500 text-[11px]">
                        {emo.trades > 0 ? `${emo.withWr}% WR` : "No data"}
                      </span>
                      {emo.trades > 0 && (
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                            gap < 0 ? "bg-rose-500/15 text-rose-500" : "bg-emerald-500/15 text-emerald-500"
                          }`}
                        >
                          {gap >= 0 ? `+${gap}%` : `${gap}%`}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-secondary overflow-hidden">
                    <div
                      className="h-full rounded-full bg-rose-500 transition-all duration-500"
                      style={{ width: `${emo.trades > 0 ? emo.withWr : 0}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Positive Emotions Card */}
        <div className="rounded-2xl border border-border bg-card p-4 shadow-xs flex flex-col justify-between">
          <div className="mb-3">
            <h3 className="text-sm font-bold text-foreground">Positive emotions</h3>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Win rate when calm, focused, or confident vs baseline
            </p>
          </div>

          <div className="space-y-2.5">
            {positiveEmotionsGap.map((emo) => {
              const gap = emo.withWr - emo.withoutWr;
              return (
                <div key={emo.name} className="space-y-1">
                  <div className="flex items-center justify-between text-xs gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-semibold text-foreground truncate">{emo.name}</span>
                      <span className="text-[10px] text-muted-foreground shrink-0">({emo.trades}t)</span>
                    </div>
                    <div className="flex items-center gap-1.5 font-mono shrink-0">
                      <span className="font-bold text-emerald-500 text-[11px]">
                        {emo.trades > 0 ? `${emo.withWr}% WR` : "No data"}
                      </span>
                      {emo.trades > 0 && (
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                            gap >= 0 ? "bg-emerald-500/15 text-emerald-500" : "bg-amber-500/15 text-amber-500"
                          }`}
                        >
                          {gap >= 0 ? `+${gap}%` : `${gap}%`}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-secondary overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                      style={{ width: `${emo.trades > 0 ? emo.withWr : 0}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Life and your trading (Clear Visual Comparison Chart + Mobile-friendly Rows) */}
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-foreground">Life and your trading</h3>
            <p className="text-[11px] text-muted-foreground">
              Average daily P&amp;L on days with each habit vs days without it
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-1.5 text-[11px] text-muted-foreground bg-secondary/70 border border-border rounded-lg px-2.5 py-1">
              <span>Max trades/day:</span>
              <input
                type="number"
                min={1}
                max={50}
                value={dailyTradeLimit}
                onChange={(e) => handleDailyLimitChange(Number(e.target.value))}
                className="w-11 bg-card border border-border rounded px-1.5 py-0.5 text-center font-mono font-bold text-foreground text-[11px] outline-none focus:border-primary"
                aria-label="Healthy daily trade limit"
              />
            </label>
            <div className="flex items-center gap-3 text-[10px] font-mono text-muted-foreground">
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-xs bg-emerald-500" /> With habit
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-xs bg-muted-foreground/40" /> Without
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-6 h-40 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={lifeHabitsGap.map((h) => ({
                  name: h.name.split(" ")[0],
                  fullName: h.name,
                  withPnl: h.withPnl,
                  withoutPnl: h.withoutPnl,
                }))}
                margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                barGap={4}
              >
                <XAxis dataKey="name" stroke="#888888" fontSize={10} tickLine={false} />
                <YAxis stroke="#888888" fontSize={10} tickLine={false} tickFormatter={(v) => `${sym}${v}`} />
                <RechartsTooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0].payload;
                    return (
                      <div className="bg-popover border border-border p-2 rounded-xl text-xs font-mono shadow-md space-y-0.5">
                        <p className="font-bold text-foreground font-sans">{d.fullName}</p>
                        <p className="text-emerald-500 font-bold">
                          With: {d.withPnl >= 0 ? `+${sym}${d.withPnl}` : `-${sym}${Math.abs(d.withPnl)}`}
                        </p>
                        <p className="text-muted-foreground">
                          Without: {d.withoutPnl >= 0 ? `+${sym}${d.withoutPnl}` : `-${sym}${Math.abs(d.withoutPnl)}`}
                        </p>
                      </div>
                    );
                  }}
                />
                <Bar dataKey="withoutPnl" fill="rgba(148,163,184,0.35)" radius={[4, 4, 0, 0]} maxBarSize={18} />
                <Bar dataKey="withPnl" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="lg:col-span-6 space-y-2">
            {lifeHabitsGap.map((h) => {
              const delta = h.withPnl - h.withoutPnl;
              return (
                <div
                  key={h.name}
                  className="px-3 py-2 rounded-xl bg-secondary/35 border border-border/60 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <span className="font-semibold text-foreground truncate block">{h.name}</span>
                    <span className="text-[10px] font-mono text-muted-foreground">
                      With {h.withPnl >= 0 ? `+${sym}${h.withPnl}` : `-${sym}${Math.abs(h.withPnl)}`} • Without{" "}
                      {h.withoutPnl >= 0 ? `+${sym}${h.withoutPnl}` : `-${sym}${Math.abs(h.withoutPnl)}`}
                    </span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-md font-mono text-[10px] font-bold shrink-0 ${
                      delta >= 0
                        ? "bg-emerald-500/15 text-emerald-500"
                        : "bg-rose-500/15 text-rose-500"
                    }`}
                  >
                    {delta >= 0 ? `+${sym}${delta}` : `-${sym}${Math.abs(delta)}`}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 1. AUTOMATED COGNITIVE TELEMETRY RADAR (SIMPLIFIED & CLEAN HEADER)        */}
      {/* ========================================================================= */}
      <div className="p-4 sm:p-5 rounded-2xl border border-border bg-card shadow-xs space-y-4 relative overflow-hidden">
        {/* Top Header Row (No Icon Clutter) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
          <div className="space-y-0.5">
            <h3 className="text-base sm:text-lg font-bold text-foreground tracking-tight">
              Psychology &amp; Cognitive Radar
            </h3>
            <p className="text-xs text-muted-foreground">
              Simple breakdown of your discipline, sizing consistency, and trading pace.
            </p>
          </div>

          {/* Real-time Cognitive State Badge */}
          <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
            <div className={`px-2.5 py-1 rounded-xl border text-xs font-mono font-bold flex items-center gap-1.5 ${
              telemetry.stateColor === "rose"
                ? "bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400"
                : telemetry.stateColor === "amber"
                ? "bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400"
                : telemetry.stateColor === "slate"
                ? "bg-secondary/80 border-border text-muted-foreground"
                : "bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400"
            }`}>
              <span className={`w-2 h-2 rounded-full ${
                telemetry.stateColor === "rose" ? "bg-rose-500" : telemetry.stateColor === "amber" ? "bg-amber-500" : telemetry.stateColor === "slate" ? "bg-muted-foreground" : "bg-emerald-500"
              }`} />
              <span>{telemetry.cognitiveState}</span>
            </div>
            <span className="text-xs font-mono px-2.5 py-1 rounded-xl bg-secondary/80 border border-border text-foreground font-bold">
              {telemetry.score !== null ? `${telemetry.score}/100` : "— / 100"}
            </span>
          </div>
        </div>

        {/* Visual Cognitive Radar Chart + Simplified Progress Bars */}
        {(() => {
          const hasTrades = totalTradesCount > 0;
          const revengeScore = hasTrades ? Math.max(0, 100 - telemetry.revengeCount * 22) : 0;
          const sizingScore = hasTrades ? Math.max(0, 100 - telemetry.sizingDriftCount * 20) : 0;
          const slScore = hasTrades && telemetry.compliancePct !== null ? Math.max(0, Math.min(100, telemetry.compliancePct)) : 0;
          const cadenceScore = hasTrades ? Math.max(0, 100 - telemetry.rapidTradeCount * 18) : 0;
          const composureScore = hasTrades && telemetry.score !== null ? Math.max(0, Math.min(100, telemetry.score)) : 0;

          const radarData = [
            { axis: "Calmness", value: composureScore },
            { axis: "No Revenge", value: revengeScore },
            { axis: "Size Control", value: sizingScore },
            { axis: "Stop-Loss", value: slScore },
            { axis: "Pace", value: cadenceScore },
          ];

          const visualBars = [
            {
              label: "No Revenge Trading",
              score: revengeScore,
              detail: !hasTrades ? "No trades logged" : telemetry.revengeCount === 0 ? "No revenge entries" : `${telemetry.revengeCount} quick re-entries`,
              color: !hasTrades ? "bg-muted-foreground/30" : revengeScore >= 75 ? "bg-emerald-500" : "bg-rose-500",
            },
            {
              label: "Consistent Position Size",
              score: sizingScore,
              detail: !hasTrades ? "No trades logged" : telemetry.sizingDriftCount === 0 ? "Steady lot size" : `${telemetry.sizingDriftCount} oversized trades`,
              color: !hasTrades ? "bg-muted-foreground/30" : sizingScore >= 75 ? "bg-emerald-500" : "bg-amber-500",
            },
            {
              label: "Stop-Loss Protection",
              score: slScore,
              detail: !hasTrades ? "No trades logged" : `${telemetry.compliancePct}% trades had a stop`,
              color: !hasTrades ? "bg-muted-foreground/30" : slScore >= 85 ? "bg-emerald-500" : "bg-rose-500",
            },
            {
              label: "Healthy Trading Pace",
              score: cadenceScore,
              detail: !hasTrades ? "No trades logged" : telemetry.avgIntervalMinutes > 0 ? `~${telemetry.avgIntervalMinutes}m between trades` : "Steady pace",
              color: !hasTrades ? "bg-muted-foreground/30" : cadenceScore >= 75 ? "bg-emerald-500" : "bg-amber-500",
            },
          ];

          return (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center pt-2">
              <div className="lg:col-span-6 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart cx="50%" cy="50%" outerRadius="72%" data={radarData}>
                    <PolarGrid stroke="currentColor" className="text-border" />
                    <PolarAngleAxis dataKey="axis" tick={{ fontSize: 11, fill: "currentColor" }} className="text-muted-foreground" />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                    <RechartsTooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        borderColor: "hsl(var(--border))",
                        borderRadius: "12px",
                        fontSize: "12px",
                      }}
                    />
                    <Radar
                      name="Cognitive Score"
                      dataKey="value"
                      stroke="#10b981"
                      strokeWidth={2}
                      fill="#10b981"
                      fillOpacity={0.25}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </div>

              <div className="lg:col-span-6 space-y-3.5">
                {visualBars.map((bar) => (
                  <div key={bar.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-foreground">{bar.label}</span>
                      <span className="font-mono text-muted-foreground">
                        {bar.detail} • <strong className="text-foreground">{totalTradesCount > 0 ? `${bar.score}/100` : "—"}</strong>
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-secondary overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${bar.color}`}
                        style={{ width: `${bar.score}%` }}
                      />
                    </div>
                  </div>
                ))}

                <div className="pt-2 flex items-center justify-between border-t border-border/50">
                  <span className="text-[11px] text-muted-foreground">
                    Computed automatically from your real trade cadence &amp; sizing.
                  </span>
                  <Link
                    href="/dashboard/support#psychology-engine"
                    className="inline-flex items-center gap-1 text-xs font-bold text-emerald-500 hover:underline shrink-0"
                  >
                    <span>See how it works</span>
                    <ArrowRight size={12} />
                  </Link>
                </div>
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
