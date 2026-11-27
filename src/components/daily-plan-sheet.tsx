"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  ChevronDown,
  Pencil,
  Check,
  Plus,
  Trash2,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import { toast } from "sonner";
import { playSound } from "@/lib/sound";
import {
  DailyPlanData,
  getDailyPlan,
  saveDailyPlan,
  saveChecklistTemplates,
  toDateKey,
} from "@/lib/daily-plan";

interface DailyPlanSheetProps {
  isOpen: boolean;
  onClose: () => void;
  date: Date;
  dayTrades?: any[];
  currencySymbol?: string;
  disciplineScore?: number | null;
}

export function DailyPlanSheet({
  isOpen,
  onClose,
  date,
  dayTrades = [],
  currencySymbol = "$",
  disciplineScore = null,
}: DailyPlanSheetProps) {
  const dateKey = toDateKey(date);
  const isToday = dateKey === toDateKey(new Date());

  const [plan, setPlan] = useState<DailyPlanData>(() => getDailyPlan(dateKey));
  const [isWritingPlan, setIsWritingPlan] = useState(false);
  const [draftPlanText, setDraftPlanText] = useState("");
  const [isEditingChecklist, setIsEditingChecklist] = useState(false);
  const [newCheckItem, setNewCheckItem] = useState("");

  // Collapsible sections
  const [openPlan, setOpenPlan] = useState(true);
  const [openChecklist, setOpenChecklist] = useState(true);
  const [openSession, setOpenSession] = useState(true);
  const [openTrades, setOpenTrades] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isOpen) {
      const loaded = getDailyPlan(dateKey);
      setPlan(loaded);
      setDraftPlanText(loaded.planText);
      setIsWritingPlan(false);
      setIsEditingChecklist(false);
    }
  }, [isOpen, dateKey]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  const completedCount = plan.checklist.filter((c) => c.done).length;
  const totalCount = plan.checklist.length;

  const handleSavePlanText = () => {
    const updated: DailyPlanData = {
      ...plan,
      planText: draftPlanText.trim(),
    };
    setPlan(updated);
    saveDailyPlan(updated);
    setIsWritingPlan(false);
    playSound("success_save");
    toast.success("Daily plan saved");
  };

  const toggleChecklistItem = (id: string) => {
    playSound("toggle");
    const updated: DailyPlanData = {
      ...plan,
      checklist: plan.checklist.map((item) =>
        item.id === id ? { ...item, done: !item.done } : item
      ),
    };
    setPlan(updated);
    saveDailyPlan(updated);
  };

  const addChecklistItem = () => {
    const text = newCheckItem.trim();
    if (!text) return;
    playSound("click");
    const nextList = [
      ...plan.checklist,
      { id: `chk_${Date.now()}`, text, done: false },
    ];
    const updated: DailyPlanData = { ...plan, checklist: nextList };
    setPlan(updated);
    saveDailyPlan(updated);
    saveChecklistTemplates(nextList.map((c) => c.text));
    setNewCheckItem("");
  };

  const removeChecklistItem = (id: string) => {
    playSound("click");
    const nextList = plan.checklist.filter((c) => c.id !== id);
    const updated: DailyPlanData = { ...plan, checklist: nextList };
    setPlan(updated);
    saveDailyPlan(updated);
    if (nextList.length > 0) {
      saveChecklistTemplates(nextList.map((c) => c.text));
    }
  };

  const formattedTitle = isToday
    ? "Your plan for today"
    : `Plan for ${date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      })}`;

  const dayNetPnl = dayTrades.reduce(
    (acc, t) => acc + Number(t.pnl ?? t.realizedPnl ?? 0),
    0
  );

  if (!mounted || typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={formattedTitle}
          className="fixed inset-0 z-[9999] flex items-end md:items-center justify-center p-0 md:p-4"
        >
          {/* Scrim */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => {
              playSound("click");
              onClose();
            }}
            className="fixed inset-0 bg-black/60 dark:bg-black/75 backdrop-blur-[2px] cursor-pointer"
          />

          {/* Sheet */}
          <motion.div
            initial={{ opacity: 0, y: 44 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 36 }}
            transition={{ type: "spring", damping: 32, stiffness: 360, mass: 0.9 }}
            className="relative z-10 w-full md:max-w-[480px] max-h-[90dvh] flex flex-col bg-background dark:bg-[#111318] text-foreground border-t md:border border-border/80 rounded-t-[28px] md:rounded-3xl shadow-2xl overflow-hidden pb-[env(safe-area-inset-bottom,12px)]"
          >
            {/* Mobile Drag Pill */}
            <div className="md:hidden flex justify-center pt-2.5 pb-1">
              <div className="w-10 h-1 rounded-full bg-muted-foreground/25" />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-border/60">
              <h2 className="text-[17px] font-bold tracking-tight text-foreground">
                {formattedTitle}
              </h2>
              <button
                type="button"
                onClick={() => {
                  playSound("click");
                  onClose();
                }}
                aria-label="Close plan sheet"
                className="w-8 h-8 rounded-full bg-secondary/90 dark:bg-white/[0.08] hover:bg-secondary flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors active:scale-95 cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5 custom-scrollbar">
              {/* 1. THE PLAN */}
              <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setOpenPlan(!openPlan)}
                    className="flex items-center gap-1.5 text-[11px] font-mono font-semibold uppercase tracking-[0.12em] text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <ChevronDown
                      size={13}
                      className={`transition-transform duration-150 ${
                        openPlan ? "" : "-rotate-90"
                      }`}
                    />
                    THE PLAN
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSound("click");
                      setDraftPlanText(plan.planText);
                      setIsWritingPlan(!isWritingPlan);
                      setOpenPlan(true);
                    }}
                    className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                  >
                    {isWritingPlan ? "Cancel" : plan.planText ? "Edit" : "Write"}
                  </button>
                </div>

                <AnimatePresence initial={false}>
                  {openPlan && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.18 }}
                      className="overflow-hidden space-y-2.5"
                    >
                      {/* Bias & Mindset Pills */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1 bg-secondary/60 p-0.5 rounded-full border border-border/70">
                          {(["No bias", "Bullish", "Bearish"] as const).map((b) => {
                            const active = (plan.bias || "No bias") === b;
                            return (
                              <button
                                key={b}
                                type="button"
                                onClick={() => {
                                  playSound("click");
                                  const updated = { ...plan, bias: b };
                                  setPlan(updated);
                                  saveDailyPlan(updated);
                                }}
                                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${
                                  active
                                    ? "bg-foreground text-background shadow-2xs"
                                    : "text-muted-foreground hover:text-foreground"
                                }`}
                              >
                                {b}
                              </button>
                            );
                          })}
                        </div>

                        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-secondary/60 border border-border/70 text-[11px]">
                          <span className="text-muted-foreground">Head</span>
                          <input
                            type="range"
                            min={1}
                            max={10}
                            value={plan.headScore ?? 7}
                            onChange={(e) => {
                              const next = Number(e.target.value);
                              const updated = { ...plan, headScore: next };
                              setPlan(updated);
                              saveDailyPlan(updated);
                            }}
                            className="w-14 accent-primary cursor-pointer"
                            aria-label="Mindset score"
                          />
                          <span className="font-mono font-bold text-foreground">
                            {plan.headScore ?? 7}/10
                          </span>
                        </div>
                      </div>
                      {isWritingPlan ? (
                        <div className="space-y-2">
                          <textarea
                            value={draftPlanText}
                            onChange={(e) => setDraftPlanText(e.target.value)}
                            placeholder="Write your pre-market bias, key levels, max risk, and execution triggers for today..."
                            rows={4}
                            autoFocus
                            className="w-full px-3.5 py-3 rounded-2xl bg-secondary/50 dark:bg-white/[0.03] border border-primary/40 text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/25 resize-none"
                          />
                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={handleSavePlanText}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-foreground text-background text-xs font-semibold hover:opacity-90 active:scale-95 transition-all cursor-pointer"
                            >
                              <Check size={13} />
                              Save Plan
                            </button>
                          </div>
                        </div>
                      ) : plan.planText ? (
                        <div
                          onClick={() => {
                            setDraftPlanText(plan.planText);
                            setIsWritingPlan(true);
                          }}
                          className="p-3.5 rounded-2xl border border-border/80 bg-secondary/35 dark:bg-white/[0.03] text-xs sm:text-sm text-foreground whitespace-pre-wrap leading-relaxed cursor-pointer hover:border-border transition-colors"
                        >
                          {plan.planText}
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            playSound("click");
                            setIsWritingPlan(true);
                          }}
                          className="w-full py-5 px-4 rounded-2xl border border-dashed border-border/80 bg-secondary/20 dark:bg-white/[0.02] text-xs text-muted-foreground hover:text-foreground hover:border-border transition-all text-center cursor-pointer"
                        >
                          No pre-market plan yet — tap to write
                        </button>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </section>

              {/* 2. CHECKLIST */}
              <section className="space-y-2.5 pt-2 border-t border-border/50">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setOpenChecklist(!openChecklist)}
                    className="flex items-center gap-1.5 text-[11px] font-mono font-semibold uppercase tracking-[0.12em] text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <ChevronDown
                      size={13}
                      className={`transition-transform duration-150 ${
                        openChecklist ? "" : "-rotate-90"
                      }`}
                    />
                    CHECKLIST
                  </button>

                  <div className="flex items-center gap-2">
                    {/* Segmented progress dashes */}
                    <div className="flex items-center gap-1">
                      {plan.checklist.map((c) => (
                        <span
                          key={c.id}
                          className={`h-1 w-3.5 rounded-full transition-colors duration-200 ${
                            c.done ? "bg-emerald-500" : "bg-muted-foreground/25"
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-xs font-mono text-muted-foreground">
                      {completedCount}/{totalCount}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        playSound("click");
                        setIsEditingChecklist(!isEditingChecklist);
                        setOpenChecklist(true);
                      }}
                      title="Edit checklist"
                      className={`w-7 h-7 rounded-full border flex items-center justify-center transition-all cursor-pointer ${
                        isEditingChecklist
                          ? "border-primary bg-primary/15 text-primary"
                          : "border-primary/40 text-primary hover:bg-primary/10"
                      }`}
                    >
                      <Pencil size={12} />
                    </button>
                  </div>
                </div>

                {openChecklist && (
                  <div className="space-y-2">
                    {plan.checklist.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 group"
                      >
                        <button
                          type="button"
                          onClick={() => toggleChecklistItem(item.id)}
                          className="flex-1 flex items-center gap-3 py-1.5 text-left cursor-pointer active:scale-[0.99] transition-transform"
                        >
                          <span
                            className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition-all ${
                              item.done
                                ? "bg-emerald-500 border-emerald-500 text-white"
                                : "border-muted-foreground/40 group-hover:border-foreground/70"
                            }`}
                          >
                            {item.done && <Check size={12} strokeWidth={3} />}
                          </span>
                          <span
                            className={`text-sm transition-colors ${
                              item.done
                                ? "line-through text-muted-foreground"
                                : "text-foreground"
                            }`}
                          >
                            {item.text}
                          </span>
                        </button>
                        {isEditingChecklist && (
                          <button
                            type="button"
                            onClick={() => removeChecklistItem(item.id)}
                            className="p-1 text-muted-foreground hover:text-rose-500 transition-colors cursor-pointer"
                            aria-label="Remove checklist item"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    ))}

                    {isEditingChecklist && (
                      <div className="flex items-center gap-2 pt-1">
                        <input
                          type="text"
                          value={newCheckItem}
                          onChange={(e) => setNewCheckItem(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              addChecklistItem();
                            }
                          }}
                          placeholder="Add checklist rule..."
                          className="flex-1 px-3 py-2 rounded-xl bg-secondary/50 border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary"
                        />
                        <button
                          type="button"
                          onClick={addChecklistItem}
                          className="p-2 rounded-xl bg-foreground text-background hover:opacity-90 cursor-pointer"
                          aria-label="Add item"
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </section>

              {/* 3. SESSION */}
              <section className="space-y-2 pt-2 border-t border-border/50">
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setOpenSession(!openSession)}
                    className="flex items-center gap-1.5 text-[11px] font-mono font-semibold uppercase tracking-[0.12em] text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <ChevronDown
                      size={13}
                      className={`transition-transform duration-150 ${
                        openSession ? "" : "-rotate-90"
                      }`}
                    />
                    SESSION
                  </button>
                  <span className="text-xs font-mono text-muted-foreground">
                    {dayTrades.length > 0
                      ? `${dayNetPnl >= 0 ? "+" : "-"}${currencySymbol}${Math.abs(dayNetPnl).toFixed(2)}`
                      : "—"}
                  </span>
                </div>

                {openSession && (
                  <div className="flex items-center justify-between py-1 text-xs">
                    <span className="text-muted-foreground">Rules kept</span>
                    <span className="font-mono font-semibold text-foreground">
                      {disciplineScore != null
                        ? `${disciplineScore}%`
                        : totalCount > 0 && completedCount > 0
                        ? `${completedCount}/${totalCount} checked`
                        : "—"}
                    </span>
                  </div>
                )}
              </section>

              {/* 4. RECENT TRADES / EXECUTIONS */}
              <section className="space-y-2 pt-2 border-t border-border/50">
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setOpenTrades(!openTrades)}
                    className="flex items-center gap-1.5 text-[11px] font-mono font-semibold uppercase tracking-[0.12em] text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <ChevronDown
                      size={13}
                      className={`transition-transform duration-150 ${
                        openTrades ? "" : "-rotate-90"
                      }`}
                    />
                    RECENT TRADES
                  </button>
                  <Link
                    href="/dashboard/journal"
                    onClick={onClose}
                    className="text-xs font-semibold text-primary hover:underline"
                  >
                    All
                  </Link>
                </div>

                {openTrades && (
                  <div>
                    {dayTrades.length === 0 ? (
                      <p className="text-xs text-muted-foreground py-1">
                        Nothing logged yet.
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        {dayTrades.slice(0, 5).map((t, idx) => {
                          const pnl = Number(t.pnl ?? t.realizedPnl ?? 0);
                          const isWin = pnl >= 0;
                          return (
                            <div
                              key={t.id || idx}
                              className="flex items-center justify-between px-3 py-2 rounded-xl bg-secondary/40 dark:bg-white/[0.03] border border-border/60 text-xs"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className={`w-5 h-5 rounded-md flex items-center justify-center ${
                                    isWin
                                      ? "bg-emerald-500/15 text-emerald-500"
                                      : "bg-rose-500/15 text-rose-500"
                                  }`}
                                >
                                  {isWin ? (
                                    <ArrowUpRight size={12} />
                                  ) : (
                                    <ArrowDownRight size={12} />
                                  )}
                                </span>
                                <span className="font-semibold text-foreground truncate">
                                  {t.symbol || t.ticker || "Trade"}
                                </span>
                                <span className="text-[10px] font-mono uppercase text-muted-foreground">
                                  {t.direction || t.side || ""}
                                </span>
                              </div>
                              <span
                                className={`font-mono font-bold ${
                                  isWin ? "text-emerald-500" : "text-rose-500"
                                }`}
                              >
                                {isWin ? "+" : "-"}
                                {currencySymbol}
                                {Math.abs(pnl).toFixed(2)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </section>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
