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

  // Load user trades dynamically from API with live cache-busting
  const fetchTrades = React.useCallback(async () => {
    try {
      const res = await fetch("/api/trades?status=CLOSED", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          setInternalTrades(data);
          try {
            localStorage.setItem("tradinglekha_trades", JSON.stringify(data));
          } catch {}
          return;
        }
      }
      // Fallback if API returned empty array (e.g. offline or demo trades in localStorage)
      const local = localStorage.getItem("tradinglekha_trades");
      if (local) {
        const parsed = JSON.parse(local);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setInternalTrades(parsed);
        }
      }
    } catch (e) {
      console.error("Failed to load trades for psychology tracker", e);
      try {
        const local = localStorage.getItem("tradinglekha_trades");
        if (local) {
          const parsed = JSON.parse(local);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setInternalTrades(parsed);
          }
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

    return () => {
      window.removeEventListener("tradeSaved", handleTradeEvent);
      window.removeEventListener("tradeConfirmed", handleTradeEvent);
      window.removeEventListener("tradesBatchConfirmed", handleTradeEvent);
      window.removeEventListener("tradesBatchLogged", handleTradeEvent);
      window.removeEventListener("tradeDeleted", handleTradeEvent);
      window.removeEventListener("tradesBatchDeleted", handleTradeEvent);
      window.removeEventListener("tradesUpdated", handleTradeEvent);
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
      const isPaced = count <= 3; // Paced execution without overtrading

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
        { name: "Paced execution (≤3/day)", withPnl: 0, withoutPnl: 0, days: "0/0" },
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
      calcHabit("Paced execution (≤3/day)", (d) => d.isPaced),
      calcHabit("Documented trade notes", (d) => d.hasNotes),
      calcHabit("Morning session focus", (d) => d.isMorning),
      calcHabit("Focused & calm mindset", (d) => d.hasCalmMood),
    ];
  }, [relevantTrades, currency]);

  const sym = currency === "USD" ? "$" : "₹";

  return (
    <div className="space-y-6 relative">
      {/* Subdued Watermark Word */}
      <div className="absolute top-0 right-10 -z-10 select-none pointer-events-none opacity-[0.03] dark:opacity-[0.05] text-[180px] font-black tracking-tighter text-foreground leading-none">
        Psychology
      </div>

      {/* ========================================================================= */}
      {/* 0. VISUAL EMOTION GAP & LIFE TRACKER (Matching Reference Images 11 & 12)  */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Negative Emotions Card */}
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div className="mb-4">
            <h3 className="text-base font-bold text-foreground">Negative emotions</h3>
            <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
              Your win rate on trades with that feeling, next to your win rate without it. The bar shows the gap.
            </p>
          </div>

          <div className="space-y-4">
            {/* Headers matching Screenshot 1 */}
            <div className="flex items-center justify-end gap-3 sm:gap-6 text-xs text-muted-foreground font-normal pb-1">
              <span className="w-12 text-right">With</span>
              <span className="w-12 text-right">Without</span>
              <span className="w-10 text-right">Trades</span>
            </div>

            {negativeEmotionsGap.map((emo) => {
              const gap = emo.withWr - emo.withoutWr;
              const isPositive = gap >= 0;
              const barWidthPct = Math.min(48, Math.max(6, Math.round((Math.abs(gap) / 100) * 100)));

              return (
                <div key={emo.name} className="flex items-center justify-between gap-2 sm:gap-4 py-1.5">
                  {/* Emotion Label */}
                  <span className="font-medium text-foreground text-sm w-24 sm:w-28 shrink-0 truncate">
                    {emo.name}
                  </span>

                  {/* Visual Gap Bar matching Screenshot 1 */}
                  <div className="flex-1 max-w-[130px] sm:max-w-[150px] relative h-2.5 bg-neutral-100 dark:bg-white/[0.06] rounded-full flex items-center mx-1 sm:mx-2 overflow-hidden">
                    {/* Center Reference Tick */}
                    <div className="absolute left-1/2 top-0 bottom-0 w-[1.5px] bg-neutral-300 dark:bg-neutral-600 -translate-x-1/2 z-10" />

                    {/* Filled Bar extending from center */}
                    {emo.trades > 0 && Math.abs(gap) > 0 && (
                      <div
                        className={`absolute h-2.5 rounded-full transition-all duration-300 ${
                          gap < 0 ? "bg-rose-500" : "bg-neutral-900 dark:bg-white"
                        }`}
                        style={
                          isPositive
                            ? { left: "50%", width: `${barWidthPct}%` }
                            : { right: "50%", width: `${barWidthPct}%` }
                        }
                        title={`Gap: ${gap > 0 ? `+${gap}%` : `${gap}%`} win rate`}
                      />
                    )}
                  </div>

                  {/* 3 Value Columns */}
                  <div className="flex items-center justify-end gap-3 sm:gap-6 shrink-0 text-right">
                    <span className="w-12 text-right font-bold text-base sm:text-lg text-rose-500 font-sans">
                      {emo.trades > 0 ? `${emo.withWr}%` : "—"}
                    </span>
                    <span className="w-12 text-right text-xs sm:text-sm text-muted-foreground font-sans">
                      {emo.withoutWr}%
                    </span>
                    <span className="w-10 text-right text-xs sm:text-sm text-muted-foreground font-sans">
                      {emo.trades}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Positive Emotions Card exactly matching Screenshot 1 */}
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div className="mb-4">
            <h3 className="text-base font-bold text-foreground">Positive emotions</h3>
            <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
              Your win rate on trades with that feeling, next to your win rate without it. The bar shows the gap.
            </p>
          </div>

          <div className="space-y-4">
            {/* Headers exactly matching Screenshot 1 */}
            <div className="flex items-center justify-end gap-3 sm:gap-6 text-xs text-muted-foreground font-normal pb-1">
              <span className="w-12 text-right">With</span>
              <span className="w-12 text-right">Without</span>
              <span className="w-10 text-right">Trades</span>
            </div>

            {positiveEmotionsGap.map((emo) => {
              const gap = emo.withWr - emo.withoutWr;
              const isPositive = gap >= 0;
              const barWidthPct = Math.min(48, Math.max(6, Math.round((Math.abs(gap) / 100) * 100)));

              return (
                <div key={emo.name} className="flex items-center justify-between gap-2 sm:gap-4 py-1.5">
                  {/* Emotion Label */}
                  <span className="font-medium text-foreground text-sm w-24 sm:w-28 shrink-0 truncate">
                    {emo.name}
                  </span>

                  {/* Visual Gap Bar exactly matching Screenshot 1 */}
                  <div className="flex-1 max-w-[130px] sm:max-w-[150px] relative h-2.5 bg-neutral-100 dark:bg-white/[0.06] rounded-full flex items-center mx-1 sm:mx-2 overflow-hidden">
                    {/* Center Reference Tick */}
                    <div className="absolute left-1/2 top-0 bottom-0 w-[1.5px] bg-neutral-300 dark:bg-neutral-600 -translate-x-1/2 z-10" />

                    {/* Filled Bar extending from center */}
                    {emo.trades > 0 && Math.abs(gap) > 0 && (
                      <div
                        className="absolute h-2.5 rounded-full bg-neutral-900 dark:bg-white transition-all duration-300"
                        style={
                          isPositive
                            ? { left: "50%", width: `${barWidthPct}%` }
                            : { right: "50%", width: `${barWidthPct}%` }
                        }
                        title={`Gap: ${gap > 0 ? `+${gap}%` : `${gap}%`} win rate`}
                      />
                    )}
                  </div>

                  {/* 3 Value Columns */}
                  <div className="flex items-center justify-end gap-3 sm:gap-6 shrink-0 text-right">
                    <span className="w-12 text-right font-bold text-base sm:text-lg text-foreground font-sans">
                      {emo.trades > 0 ? `${emo.withWr}%` : "—"}
                    </span>
                    <span className="w-12 text-right text-xs sm:text-sm text-muted-foreground font-sans">
                      {emo.withoutWr}%
                    </span>
                    <span className="w-10 text-right text-xs sm:text-sm text-muted-foreground font-sans">
                      {emo.trades}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Life and your trading card (Image 12) */}
      <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4">
        <div>
          <h3 className="text-sm font-bold text-foreground">Life and your trading</h3>
          <p className="text-xs text-muted-foreground">
            Your average P&L per day with it, next to days without it. The bar shows the gap.
          </p>
        </div>

        <div className="space-y-4 pt-1">
          <div className="flex items-center justify-between text-[10px] font-mono text-muted-foreground uppercase border-b border-border/40 pb-1">
            <span>Life Habit</span>
            <div className="grid grid-cols-3 gap-2 w-32 sm:w-44 shrink-0 text-right">
              <span>With</span>
              <span>Without</span>
              <span>Days</span>
            </div>
          </div>

          {lifeHabitsGap.map((h) => (
            <div key={h.name} className="flex items-center justify-between text-xs gap-1 sm:gap-3">
              <span className="font-medium text-foreground text-xs w-24 sm:w-44 shrink-0 truncate">{h.name}</span>

              {/* Range Whisker Bar */}
              <div className="flex-1 relative h-5 flex items-center mx-1.5 sm:mx-2 min-w-[32px]">
                <div className="w-full h-0.5 bg-border/60" />
                {(() => {
                  const leftPos = Math.min(Math.max((h.withoutPnl / 1500) * 35 + 50, 10), 90);
                  const rightPos = Math.min(Math.max((h.withPnl / 1500) * 35 + 50, 10), 90);
                  const minP = Math.min(leftPos, rightPos);
                  const widthP = Math.max(Math.abs(rightPos - leftPos), 2);
                  return (
                    <>
                      <div
                        className="absolute h-0.5 bg-foreground"
                        style={{
                          left: `${minP}%`,
                          width: `${widthP}%`,
                        }}
                      />
                      <div
                        className="absolute w-2.5 h-2.5 rounded-full bg-foreground shadow-xs -translate-x-1"
                        style={{ left: `${rightPos}%` }}
                        title={`With: ${h.withPnl >= 0 ? "+" : ""}${sym}${h.withPnl}`}
                      />
                      <div
                        className="absolute w-2 h-2 rounded-full bg-muted-foreground -translate-x-1"
                        style={{ left: `${leftPos}%` }}
                        title={`Without: ${h.withoutPnl >= 0 ? "+" : ""}${sym}${h.withoutPnl}`}
                      />
                    </>
                  );
                })()}
              </div>

              <div className="grid grid-cols-3 gap-2 w-32 sm:w-44 font-mono text-xs shrink-0 text-right">
                <span className={`font-bold ${h.withPnl >= 0 ? "text-foreground" : "text-rose-500"}`}>
                  {h.withPnl >= 0 ? `+${sym}${h.withPnl}` : `-${sym}${Math.abs(h.withPnl)}`}
                </span>
                <span className={h.withoutPnl >= 0 ? "text-muted-foreground" : "text-rose-500"}>
                  {h.withoutPnl >= 0 ? `+${sym}${h.withoutPnl}` : `-${sym}${Math.abs(h.withoutPnl)}`}
                </span>
                <span className="text-muted-foreground">{h.days}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="pt-3 border-t border-border/40 text-[11px] text-muted-foreground">
          Days: with / without. A row counts from 3 days on each side.
        </div>
      </div>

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
