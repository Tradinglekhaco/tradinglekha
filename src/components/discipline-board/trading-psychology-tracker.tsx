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
    color: "#4ade80",
    icon: <Target size={16} strokeWidth={1.75} />,
    bgActive: "bg-[#13261a]",
    borderActive: "border-[#1e3f2b] text-[#4ade80]",
    badgeClass: "bg-[#13261a] border-[#1e3f2b] text-[#4ade80]",
  },
  {
    id: "confident",
    label: "Confident",
    desc: "Clear thesis, accepting risk",
    category: "positive",
    color: "#4ade80",
    icon: <Zap size={16} strokeWidth={1.75} />,
    bgActive: "bg-[#13261a]",
    borderActive: "border-[#1e3f2b] text-[#4ade80]",
    badgeClass: "bg-[#13261a] border-[#1e3f2b] text-[#4ade80]",
  },
  {
    id: "neutral",
    label: "Neutral",
    desc: "Detached, objective observer",
    category: "neutral",
    color: "#94a3b8",
    icon: <Scale size={16} strokeWidth={1.75} />,
    bgActive: "bg-[#161a24]",
    borderActive: "border-[#263147] text-[#94a3b8]",
    badgeClass: "bg-[#161a24] border-[#263147] text-[#94a3b8]",
  },
  {
    id: "fearful",
    label: "Fearful",
    desc: "Hesitant, afraid of losses",
    category: "negative",
    color: "#fbbf24",
    icon: <ShieldAlert size={16} strokeWidth={1.75} />,
    bgActive: "bg-[#291e0f]",
    borderActive: "border-[#4a3518] text-[#fbbf24]",
    badgeClass: "bg-[#291e0f] border-[#4a3518] text-[#fbbf24]",
  },
  {
    id: "greedy",
    label: "Greedy",
    desc: "Oversizing, chasing pumps",
    category: "negative",
    color: "#f87171",
    icon: <TrendingUp size={16} strokeWidth={1.75} />,
    bgActive: "bg-[#2b1418]",
    borderActive: "border-[#4d2027] text-[#f87171]",
    badgeClass: "bg-[#2b1418] border-[#4d2027] text-[#f87171]",
  },
  {
    id: "frustrated",
    label: "Frustrated",
    desc: "Angry at market, revenge tilt",
    category: "negative",
    color: "#f87171",
    icon: <AlertTriangle size={16} strokeWidth={1.75} />,
    bgActive: "bg-[#2b1418]",
    borderActive: "border-[#4d2027] text-[#f87171]",
    badgeClass: "bg-[#2b1418] border-[#4d2027] text-[#f87171]",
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

interface TradingPsychologyTrackerProps {
  currency?: "INR" | "USD";
  onMoodSave?: (mood: string, notes: string) => void;
}

export function TradingPsychologyTracker({
  currency = "INR",
  onMoodSave,
}: TradingPsychologyTrackerProps) {
  const [selectedMood, setSelectedMood] = useState<string>("focused");
  const [sessionTiming, setSessionTiming] = useState<"before" | "after">("before");
  const [mindsetNote, setMindsetNote] = useState<string>("Normal trading day");
  const [isSaved, setIsSaved] = useState<boolean>(false);

  // Sync state with localStorage for persistence
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const today = new Date().toISOString().split("T")[0];
      const saved = localStorage.getItem(`tradinglekha_psych_${today}_${sessionTiming}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        queueMicrotask(() => {
          if (parsed.mood) setSelectedMood(parsed.mood);
          if (parsed.note) setMindsetNote(parsed.note);
        });
      }
    } catch {}
  }, [sessionTiming]);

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
      localStorage.setItem(
        `tradinglekha_psych_${today}_${sessionTiming}`,
        JSON.stringify({ mood: selectedMood, note: mindsetNote, timestamp: new Date().toISOString() })
      );
    }
    playSound("success_save");
    setIsSaved(true);
    toast.success("Mental condition saved! Psychology index synchronized.");
    if (onMoodSave) onMoodSave(selectedMood, mindsetNote);
    setTimeout(() => setIsSaved(false), 2000);
  };

  const currentEmotionObj = EMOTIONS.find((e) => e.id === selectedMood) || EMOTIONS[0];

  // Correlation matrix
  const emotionStats = [
    {
      mood: "Focused",
      icon: <Target size={14} strokeWidth={1.75} className="text-[#4ade80]" />,
      trades: 18,
      winRate: 78,
      pnl: currency === "INR" ? 42500 : 510,
      verdict: "Optimal Edge",
      verdictClass: "text-[#4ade80] bg-[#13261a] border-[#1e3f2b]",
    },
    {
      mood: "Confident",
      icon: <Zap size={14} strokeWidth={1.75} className="text-[#4ade80]" />,
      trades: 12,
      winRate: 75,
      pnl: currency === "INR" ? 28400 : 340,
      verdict: "High Edge",
      verdictClass: "text-[#4ade80] bg-[#13261a] border-[#1e3f2b]",
    },
    {
      mood: "Neutral",
      icon: <Scale size={14} strokeWidth={1.75} className="text-[#94a3b8]" />,
      trades: 10,
      winRate: 60,
      pnl: currency === "INR" ? 8200 : 98,
      verdict: "Acceptable",
      verdictClass: "text-[#A1A1AA] bg-[#141514] border-[#262926]",
    },
    {
      mood: "Fearful",
      icon: <ShieldAlert size={14} strokeWidth={1.75} className="text-[#fbbf24]" />,
      trades: 6,
      winRate: 33,
      pnl: currency === "INR" ? -9800 : -118,
      verdict: "Premature Exits",
      verdictClass: "text-[#fbbf24] bg-[#291e0f] border-[#4a3518]",
    },
    {
      mood: "Greedy / Frustrated",
      icon: <AlertTriangle size={14} strokeWidth={1.75} className="text-[#f87171]" />,
      trades: 8,
      winRate: 25,
      pnl: currency === "INR" ? -34200 : -410,
      verdict: "Tilt Risk Leak",
      verdictClass: "text-[#f87171] bg-[#2b1418] border-[#4d2027]",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Main Psychology Input Card */}
      <div className="p-6 rounded-2xl border border-[#262926] bg-[#191A19] space-y-6 relative overflow-hidden">
        {/* Section Header with Magnetic Timing Switcher */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#262926] pb-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-[#141514] text-[#A1A1AA] border border-[#262926]">
                <Brain size={18} strokeWidth={1.75} />
              </span>
              <span className="text-xs font-mono font-medium text-[#71717A] uppercase tracking-wider">
                Trading Psychology Tracker
              </span>
            </div>
            <h3 className="text-xl font-bold text-[#F4F4F2] tracking-tight">
              Trader Ko Apni Mental Condition Track Karne Do
            </h3>
            <p className="text-xs text-[#A1A1AA]">
              Record emotional state before and after market execution to analyze cognitive biases and tilt patterns.
            </p>
          </div>

          {/* Magnetic Timing Switcher (Before Trade vs After Trade) */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#141514] border border-[#262926] text-xs self-start sm:self-auto relative shrink-0">
            {(["before", "after"] as const).map((mode) => {
              const isActive = sessionTiming === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => handleSelectTiming(mode)}
                  className={`relative px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 cursor-pointer select-none ${
                    isActive ? "text-[#F4F4F2]" : "text-[#71717A] hover:text-[#A1A1AA]"
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="psychology-session-timing-magnetic-pill"
                      className="absolute inset-0 bg-[#191A19] rounded-lg border border-[#262926]"
                      transition={{ type: "spring", stiffness: 450, damping: 32 }}
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-1.5">
                    <Clock
                      size={12}
                      strokeWidth={1.75}
                      className={isActive ? "text-[#F4F4F2]" : "text-[#71717A]"}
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
            <label className="text-sm font-semibold text-[#F4F4F2] flex items-center gap-2">
              <span>How are you feeling {sessionTiming === "before" ? "before taking a trade" : "after closing your trades"}?</span>
            </label>
            <div className="flex items-center gap-1.5 text-xs font-mono">
              <span className="text-[#71717A]">Current:</span>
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
                      : "bg-[#141514] border-[#262926] text-[#A1A1AA] hover:text-[#F4F4F2] hover:border-[#343834] hover:bg-[#202220]"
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
                        ? "bg-[#191A19] border-current"
                        : "bg-[#191A19] border-[#262926] text-[#A1A1AA]"
                    }`}
                  >
                    {emo.icon}
                  </div>

                  <span className="text-xs font-semibold block text-[#F4F4F2] mb-0.5">
                    {emo.label}
                  </span>
                  <span className="text-[10px] text-[#A1A1AA] line-clamp-1 leading-tight">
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
            <label className="text-sm font-semibold text-[#F4F4F2]">
              What is affecting your mindset?
            </label>
            <span className="text-[11px] font-mono text-[#71717A]">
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
                className={`text-[11px] font-mono px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
                  mindsetNote === tag
                    ? "bg-[#202220] text-[#F4F4F2] font-semibold border-[#343834]"
                    : "bg-[#141514] text-[#A1A1AA] border-[#262926] hover:text-[#F4F4F2] hover:border-[#343834] hover:bg-[#202220]"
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
              className="w-full rounded-xl border border-[#262926] bg-[#141514] p-3.5 text-xs text-[#F4F4F2] placeholder:text-[#71717A] focus:outline-hidden focus:border-[#4ade80] transition-colors resize-none leading-relaxed"
            />
          </div>

          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-2 text-xs font-mono text-[#71717A]">
              <span>Mood:</span>
              <span className="font-semibold text-[#F4F4F2] flex items-center gap-1.5">
                {currentEmotionObj.icon}
                <span>{currentEmotionObj.label}</span>
              </span>
            </div>

            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F4F4F2] text-[#0c0d0c] text-xs font-semibold hover:bg-white transition-colors cursor-pointer"
            >
              {isSaved ? <Check size={14} strokeWidth={2} /> : <Save size={14} strokeWidth={1.75} />}
              <span>{isSaved ? "Saved" : "Save Mindset"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Relationship Analysis: Emotions vs Trading Results */}
      <div className="p-6 rounded-2xl border border-[#262926] bg-[#191A19] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#262926] pb-3.5">
          <div className="space-y-0.5">
            <h4 className="text-base font-semibold text-[#F4F4F2]">
              Emotion vs Trading Results Analysis
            </h4>
            <p className="text-xs text-[#A1A1AA]">
              Isse trader apni emotions aur trading results ke beech relationship analyse kar sakega.
            </p>
          </div>
          <span className="text-[11px] font-mono px-2.5 py-1 rounded-lg bg-[#141514] text-[#A1A1AA] border border-[#262926] self-start sm:self-auto">
            Correlated with 54 Closed Trades
          </span>
        </div>

        {/* Performance Correlation Table */}
        <div className="overflow-x-auto no-scrollbar">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-[#262926] text-[10px] text-[#71717A] font-mono uppercase tracking-wider">
                <th className="py-2.5 px-3">Logged Mental State</th>
                <th className="py-2.5 px-3">Sample Trades</th>
                <th className="py-2.5 px-3">Win Rate</th>
                <th className="py-2.5 px-3">Net Realized PnL</th>
                <th className="py-2.5 px-3">Discipline Verdict</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#262926]">
              {emotionStats.map((row) => (
                <tr key={row.mood} className="hover:bg-[#202220] transition-colors duration-150">
                  <td className="py-3 px-3 font-semibold text-[#F4F4F2]">
                    <div className="flex items-center gap-2">
                      <span className="p-1 rounded-lg bg-[#141514] border border-[#262926]">
                        {row.icon}
                      </span>
                      <span>{row.mood}</span>
                    </div>
                  </td>
                  <td className="py-3 px-3 font-mono text-[#A1A1AA]">{row.trades} trades</td>
                  <td className="py-3 px-3 font-mono font-semibold text-[#F4F4F2]">{row.winRate}%</td>
                  <td className="py-3 px-3 font-mono font-semibold">
                    <span className={row.pnl >= 0 ? "text-[#4ade80]" : "text-[#f87171]"}>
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
