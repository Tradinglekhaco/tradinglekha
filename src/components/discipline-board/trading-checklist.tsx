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
  onAllChecked?: () => void;
  activeAccountId?: string;
}

const getChecklistKey = (acc: string, date: string) => `tradinglekha_pretrade_checklist_${acc || "profile_1"}_${date}`;

export function TradingChecklist({
  onChecklistComplete,
  onAllChecked,
  activeAccountId,
}: TradingChecklistProps) {
  const [activeAcc, setActiveAcc] = useState<string>(activeAccountId || "profile_1");
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [streak] = useState<number>(5);

  const playSuccess = () => playSound("success_save");

  useEffect(() => {
    if (activeAccountId) setActiveAcc(activeAccountId);
  }, [activeAccountId]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const updateAcc = (e: any) => {
      const id = e?.detail?.id || localStorage.getItem("tradinglekha_active_account") || "profile_1";
      setActiveAcc(id);
    };
    if (!activeAccountId) {
      const stored = localStorage.getItem("tradinglekha_active_account");
      if (stored) setActiveAcc(stored);
    }
    window.addEventListener("accountChanged", updateAcc);
    return () => window.removeEventListener("accountChanged", updateAcc);
  }, [activeAccountId]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const today = new Date().toISOString().split("T")[0];
      const scopedKey = getChecklistKey(activeAcc, today);
      let saved = localStorage.getItem(scopedKey);
      if (!saved && activeAcc === "profile_1") {
        saved = localStorage.getItem(`tradinglekha_pretrade_checklist_${today}`);
      }
      if (saved) {
        const parsed = JSON.parse(saved);
        setCheckedIds(Array.isArray(parsed) ? parsed : []);
      } else {
        setCheckedIds([]);
      }
    } catch {}
  }, [activeAcc]);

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
      const scopedKey = getChecklistKey(activeAcc, today);
      localStorage.setItem(scopedKey, JSON.stringify(updated));
      if (activeAcc === "profile_1") {
        localStorage.setItem(`tradinglekha_pretrade_checklist_${today}`, JSON.stringify(updated));
      }
    }

    if (updated.length === DEFAULT_PRETRADE_CHECKLIST.length) {
      toast.success("Pre-trade checklist 100% completed! Cleared to trade with institutional discipline.");
      playSuccess();
      if (onAllChecked) onAllChecked();
      if (onChecklistComplete) onChecklistComplete();
    }
  };

  const isAllDone = checkedIds.length === DEFAULT_PRETRADE_CHECKLIST.length;
  const progressPct = Math.round((checkedIds.length / DEFAULT_PRETRADE_CHECKLIST.length) * 100);

  const getChecklistIcon = (id: string) => {
    switch (id) {
      case "loss_limit":
        return <ShieldAlert size={14} strokeWidth={1.75} className="text-rose-500 dark:text-rose-400" />;
      case "setup_confirmed":
        return <Target size={14} strokeWidth={1.75} className="text-emerald-600 dark:text-emerald-400" />;
      case "risk_calculated":
        return <Calculator size={14} strokeWidth={1.75} className="text-cyan-600 dark:text-cyan-400" />;
      case "news_calendar":
        return <Calendar size={14} strokeWidth={1.75} className="text-amber-500 dark:text-amber-400" />;
      case "mindset_check":
        return <Brain size={14} strokeWidth={1.75} className="text-purple-600 dark:text-purple-400" />;
      default:
        return <CheckCircle2 size={14} strokeWidth={1.75} className="text-emerald-600 dark:text-emerald-400" />;
    }
  };

  return (
    <div className="p-6 rounded-2xl border border-border bg-card shadow-xs space-y-5 relative overflow-hidden">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              <ShieldCheck size={18} strokeWidth={1.75} />
            </span>
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-muted-foreground">
              Daily Trading Rules Checklist
            </span>
          </div>
          <h3 className="text-xl font-bold tracking-tight text-foreground">
            Pre-Trade Execution Protocol
          </h3>
          <p className="text-xs text-muted-foreground">
            Complete your pre-flight discipline checklist before executing trades in the market.
          </p>
        </div>

        {/* Unlock Status / Cleared to Trade */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl border font-mono text-xs font-bold transition-colors ${
              isAllDone
                ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
            }`}
          >
            {isAllDone ? (
              <Unlock size={14} strokeWidth={1.75} className="text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Lock size={14} strokeWidth={1.75} className="text-amber-600 dark:text-amber-400" />
            )}
            <span>{isAllDone ? "CLEARED TO TRADE" : "LOCKED · FINISH CHECKLIST"}</span>
          </div>

          <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 font-mono text-xs font-bold">
            <Flame size={14} strokeWidth={1.75} className="text-amber-500" />
            <span>{streak}d</span>
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs font-mono">
          <span className="text-muted-foreground font-semibold">Checklist Readiness</span>
          <span className="font-bold text-foreground">
            {checkedIds.length} of {DEFAULT_PRETRADE_CHECKLIST.length} Checked ({progressPct}%)
          </span>
        </div>
        <div className="h-2 w-full bg-secondary/60 dark:bg-muted/40 rounded-full overflow-hidden p-0.5 border border-border">
          <motion.div
            className={`h-full rounded-full transition-colors duration-300 ${
              isAllDone ? "bg-emerald-500" : "bg-emerald-500/80 dark:bg-emerald-400"
            }`}
            initial={{ width: 0 }}
            animate={{ width: `${progressPct}%` }}
            transition={{ type: "spring", stiffness: 300, damping: 28 }}
          />
        </div>
      </div>

      {/* Checklist Items */}
      <div className="space-y-2.5">
        {DEFAULT_PRETRADE_CHECKLIST.map((item, idx) => {
          const isChecked = checkedIds.includes(item.id);
          return (
            <motion.button
              key={item.id}
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={() => handleToggle(item.id)}
              className={`w-full flex items-center gap-3.5 p-4 rounded-xl border text-left transition-colors duration-150 cursor-pointer select-none ${
                isChecked
                  ? "bg-emerald-500/[0.06] border-emerald-500/30 text-foreground"
                  : "bg-card border-border hover:border-border/80 text-muted-foreground hover:text-foreground"
              }`}
            >
              {/* Checkbox state */}
              <div className="shrink-0">
                {isChecked ? (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 400, damping: 25 }}
                    className="w-5 h-5 rounded-md bg-emerald-500 text-white dark:text-zinc-950 flex items-center justify-center font-bold"
                  >
                    <Check size={13} strokeWidth={2.5} className="text-white dark:text-zinc-950" />
                  </motion.div>
                ) : (
                  <div className="w-5 h-5 rounded-md border border-border bg-muted/40 hover:border-muted-foreground/40 transition-colors" />
                )}
              </div>

              {/* Icon badge */}
              <div className="w-7 h-7 rounded-lg bg-secondary/60 dark:bg-muted/30 border border-border flex items-center justify-center shrink-0">
                {getChecklistIcon(item.id)}
              </div>

              <div className="space-y-0.5 flex-1 min-w-0">
                <span className={`text-xs font-bold block ${isChecked ? "text-foreground line-through opacity-80" : "text-foreground"}`}>
                  {idx + 1}. {item.title}
                </span>
                <span className="text-[11px] text-muted-foreground block line-clamp-1">
                  {item.desc}
                </span>
              </div>

              <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md border shrink-0 ${
                isChecked
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                  : "bg-secondary/60 dark:bg-muted/40 text-muted-foreground border-border"
              }`}>
                {isChecked ? "COMPLETED" : "REQUIRED"}
              </span>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
