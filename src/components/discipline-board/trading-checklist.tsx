"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Check,
  ShieldCheck,
  Lock,
  Unlock,
  Flame,
  CheckCircle2,
  Target,
  Calculator,
  Calendar,
  Brain,
  ShieldAlert,
} from "lucide-react";
import { toast } from "sonner";
import { playSound } from "@/lib/sound";

interface ChecklistItem {
  id: string;
  title: string;
  desc: string;
}

const DEFAULT_PRETRADE_CHECKLIST: ChecklistItem[] = [
  {
    id: "loss_limit",
    title: "Hard Daily Loss Limit Written Down",
    desc: "Fixed rupee/dollar threshold where I immediately shut the terminal.",
  },
  {
    id: "setup_confirmed",
    title: "Strategy Setup & Confirmation Candle Closed",
    desc: "Never enter mid-candle or anticipate triggers without chart confirmation.",
  },
  {
    id: "risk_calculated",
    title: "Hard Stop-Loss & Lot Size Pre-Calculated",
    desc: "Position size scaled to risk <= 1.5% capital; order set in terminal.",
  },
  {
    id: "news_calendar",
    title: "Economic News & Event Calendar Cleared",
    desc: "No high-impact central bank or CPI prints occurring during hold time.",
  },
  {
    id: "mindset_check",
    title: "Mindset Calm & Emotional State Logged",
    desc: "Zero revenge, FOMO, or urgency to make back previous session losses.",
  },
];

interface TradingChecklistProps {
  onChecklistComplete?: () => void;
}

export function TradingChecklist({
  onChecklistComplete,
}: TradingChecklistProps) {
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [streak] = useState<number>(5);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const today = new Date().toISOString().split("T")[0];
      const saved = localStorage.getItem(`tradinglekha_pretrade_checklist_${today}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        queueMicrotask(() => {
          setCheckedIds(parsed);
        });
      }
    } catch {}
  }, []);

  const handleToggle = (id: string) => {
    playSound("toggle");
    let updated: string[];
    if (checkedIds.includes(id)) {
      updated = checkedIds.filter((item) => item !== id);
    } else {
      updated = [...checkedIds, id];
    }
    setCheckedIds(updated);

    if (typeof window !== "undefined") {
      const today = new Date().toISOString().split("T")[0];
      localStorage.setItem(`tradinglekha_pretrade_checklist_${today}`, JSON.stringify(updated));
    }

    if (updated.length === DEFAULT_PRETRADE_CHECKLIST.length) {
      toast.success("Pre-trade checklist 100% completed! Cleared to trade with institutional discipline.");
      playSound("success_save");
      if (onChecklistComplete) onChecklistComplete();
    }
  };

  const isAllDone = checkedIds.length === DEFAULT_PRETRADE_CHECKLIST.length;
  const progressPct = Math.round((checkedIds.length / DEFAULT_PRETRADE_CHECKLIST.length) * 100);

  const getChecklistIcon = (id: string) => {
    switch (id) {
      case "loss_limit":
        return <ShieldAlert size={14} strokeWidth={1.75} className="text-rose-400" />;
      case "setup_confirmed":
        return <Target size={14} strokeWidth={1.75} className="text-emerald-400" />;
      case "risk_calculated":
        return <Calculator size={14} strokeWidth={1.75} className="text-cyan-400" />;
      case "news_calendar":
        return <Calendar size={14} strokeWidth={1.75} className="text-amber-400" />;
      case "mindset_check":
        return <Brain size={14} strokeWidth={1.75} className="text-purple-400" />;
      default:
        return <CheckCircle2 size={14} strokeWidth={1.75} className="text-emerald-400" />;
    }
  };

  return (
    <div className="p-6 rounded-2xl border border-[#262926] bg-[#191A19] space-y-5 relative overflow-hidden">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#262926] pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-[#13261a] text-[#4ade80] border border-[#1e3f2b]">
              <ShieldCheck size={18} strokeWidth={1.75} />
            </span>
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#71717A]">
              Daily Trading Rules Checklist
            </span>
          </div>
          <h3 className="text-xl font-black text-[#F4F4F2]">
            Trade Lene Se Pehle Checklist
          </h3>
          <p className="text-xs text-[#A1A1AA]">
            Complete your pre-flight discipline checklist before executing trades in the market.
          </p>
        </div>

        {/* Unlock Status / Cleared to Trade */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl border font-mono text-xs font-bold ${
              isAllDone
                ? "bg-[#13261a] text-[#4ade80] border-[#1e3f2b]"
                : "bg-[#141514] text-[#71717A] border-[#262926]"
            }`}
          >
            {isAllDone ? (
              <Unlock size={14} strokeWidth={1.75} className="text-[#4ade80]" />
            ) : (
              <Lock size={14} strokeWidth={1.75} />
            )}
            <span>{isAllDone ? "CLEARED TO TRADE" : "LOCKED · FINISH CHECKLIST"}</span>
          </div>

          <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#291e0f] border border-[#4a3518] text-[#fbbf24] font-mono text-xs font-bold">
            <Flame size={14} strokeWidth={1.75} className="text-[#fbbf24]" />
            <span>{streak}d</span>
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs font-mono">
          <span className="text-[#A1A1AA] font-semibold">Checklist Readiness</span>
          <span className="font-bold text-[#F4F4F2]">
            {checkedIds.length} of {DEFAULT_PRETRADE_CHECKLIST.length} Checked ({progressPct}%)
          </span>
        </div>
        <div className="h-2 w-full bg-[#141514] rounded-full overflow-hidden p-0.5 border border-[#262926]">
          <motion.div
            className={`h-full rounded-full transition-all duration-300 ${
              isAllDone ? "bg-emerald-500" : "bg-cyan-500"
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Checklist Items */}
      <div className="space-y-2.5">
        {DEFAULT_PRETRADE_CHECKLIST.map((item, idx) => {
          const isChecked = checkedIds.includes(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleToggle(item.id)}
              className={`w-full flex items-center gap-3.5 p-4 rounded-xl border text-left transition-colors duration-150 cursor-pointer ${
                isChecked
                  ? "bg-[#13261a] border-[#1e3f2b] text-[#F4F4F2]"
                  : "bg-[#141514] border-[#262926] hover:border-[#343834] text-[#A1A1AA] hover:text-[#F4F4F2]"
              }`}
            >
              {/* Checkbox state */}
              <div className="shrink-0">
                {isChecked ? (
                  <div className="w-5 h-5 rounded-md bg-[#22c55e] text-[#0c0d0c] flex items-center justify-center font-bold">
                    <Check size={13} strokeWidth={2.5} className="text-[#0c0d0c]" />
                  </div>
                ) : (
                  <div className="w-5 h-5 rounded-md border border-[#262926] bg-[#191A19] hover:border-[#343834] transition-colors" />
                )}
              </div>

              {/* Icon badge */}
              <div className="w-7 h-7 rounded-lg bg-[#191A19] border border-[#262926] flex items-center justify-center shrink-0">
                {getChecklistIcon(item.id)}
              </div>

              <div className="space-y-0.5 flex-1 min-w-0">
                <span className={`text-xs font-bold block ${isChecked ? "text-[#F4F4F2] line-through opacity-80" : "text-[#F4F4F2]"}`}>
                  {idx + 1}. {item.title}
                </span>
                <span className="text-[11px] text-[#A1A1AA] block line-clamp-1">
                  {item.desc}
                </span>
              </div>

              <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md border shrink-0 ${
                isChecked
                  ? "bg-[#13261a] text-[#4ade80] border-[#1e3f2b]"
                  : "bg-[#141514] text-[#71717A] border-[#262926]"
              }`}>
                {isChecked ? "COMPLETED" : "REQUIRED"}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
