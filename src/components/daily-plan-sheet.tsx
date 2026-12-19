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
  Copy,
  Sparkles,
  BookmarkCheck,
} from "lucide-react";
import { toast } from "sonner";
import { playSound } from "@/lib/sound";
import {
  DailyPlanData,
  DefaultDailyPlanData,
  getDailyPlan,
  saveDailyPlan,
  saveChecklistTemplates,
  getDefaultDailyPlan,
  saveDefaultDailyPlan,
  getPreviousDailyPlan,
  incrementPlanCopyCount,
  toDateKey,
} from "@/lib/daily-plan";

interface DailyPlanSheetProps {
  isOpen: boolean;
  onClose: () => void;
  date: Date;
  dayTrades?: any[];
  currencySymbol?: string;
  disciplineScore?: number | null;
  onPlanSaved?: () => void;
  onRequestLogTrade?: () => void;
  initialStep?: "plan" | "trades" | "review";
}

export function DailyPlanSheet({
  isOpen,
  onClose,
  date,
  dayTrades = [],
  currencySymbol = "$",
  disciplineScore = null,
  onPlanSaved,
  onRequestLogTrade,
  initialStep,
}: DailyPlanSheetProps) {
  const dateKey = toDateKey(date);
  const isToday = dateKey === toDateKey(new Date());

  const [plan, setPlan] = useState<DailyPlanData>(() => getDailyPlan(dateKey));
  const [step, setStep] = useState<"plan" | "trades" | "review">("plan");
  const [selectedTradeIds, setSelectedTradeIds] = useState<string[]>([]);
  const [reviewNote, setReviewNote] = useState("");
  const [isWritingPlan, setIsWritingPlan] = useState(false);
  const [draftPlanText, setDraftPlanText] = useState("");
  const [isEditingChecklist, setIsEditingChecklist] = useState(false);
  const [newCheckItem, setNewCheckItem] = useState("");
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editingItemText, setEditingItemText] = useState("");
  const [previousPlan, setPreviousPlan] = useState<DailyPlanData | null>(null);
  const [defaultPlan, setDefaultPlan] = useState<DefaultDailyPlanData | null>(null);
  const [isPrefilledFromDefault, setIsPrefilledFromDefault] = useState(false);
  const [defaultPromptReason, setDefaultPromptReason] = useState<"frequent_copy" | "first_save" | null>(null);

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
      const def = getDefaultDailyPlan();
      const prev = getPreviousDailyPlan(dateKey);
      setDefaultPlan(def);
      setPreviousPlan(prev);
      setDefaultPromptReason(null);
      setIsEditingChecklist(false);

      const allIds = dayTrades.map((t, i) => String(t.id || `trade-${i}`));
      const validSavedIds = Array.isArray(loaded.selectedTradeIds)
        ? loaded.selectedTradeIds.filter((id) => allIds.includes(String(id)))
        : [];
      setSelectedTradeIds(
        validSavedIds.length > 0 ? validSavedIds : allIds
      );

      const hasSavedPlan = Boolean(loaded.planText?.trim() || loaded.updatedAt);

      if (hasSavedPlan) {
        setPlan(loaded);
        setDraftPlanText(loaded.planText || "");
        setReviewNote(loaded.reviewNote || "");
        setIsWritingPlan(false);
        setIsPrefilledFromDefault(false);
        setStep(initialStep || "trades");
      } else if (def) {
        const prefilled: DailyPlanData = {
          ...loaded,
          planText: def.planText,
          bias: def.bias || "No bias",
          headScore: def.headScore ?? 7,
          checklist: def.checklist.map((text, idx) => ({
            id: `chk_${idx}`,
            text,
            done: false,
          })),
        };
        setPlan(prefilled);
        setDraftPlanText(def.planText);
        setReviewNote("");
        setIsWritingPlan(false);
        setIsPrefilledFromDefault(true);
        setStep("plan");
      } else {
        setPlan(loaded);
        setDraftPlanText("");
        setReviewNote(loaded.reviewNote || "");
        setIsWritingPlan(true);
        setIsPrefilledFromDefault(false);
        setStep("plan");
      }
    }
  }, [isOpen, dateKey, dayTrades.length, initialStep]);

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
  const isPlanSaved = Boolean(plan.planText?.trim() || plan.updatedAt);
  const hasDayTrades = dayTrades.length > 0;
  const canReview = isPlanSaved && hasDayTrades;

  const handleCopyPreviousPlan = () => {
    if (!previousPlan) return;
    playSound("click");
    const copied: DailyPlanData = {
      ...plan,
      planText: previousPlan.planText,
      bias: previousPlan.bias || "No bias",
      headScore: previousPlan.headScore ?? 7,
      checklist: previousPlan.checklist.map((item, idx) => ({
        id: `chk_${idx}_${Date.now()}`,
        text: item.text,
        done: false,
      })),
    };
    setPlan(copied);
    setDraftPlanText(previousPlan.planText);
    setIsWritingPlan(true);
    setOpenPlan(true);
    const copyCount = incrementPlanCopyCount();
    if (copyCount >= 2 && !defaultPlan) {
      setDefaultPromptReason("frequent_copy");
    }
    toast.success(`Copied plan from ${previousPlan.dateKey}`);
  };

  const handleSaveAsDefault = () => {
    const textToSave = (draftPlanText.trim() || plan.planText.trim());
    if (!textToSave) return;
    saveDefaultDailyPlan({
      planText: textToSave,
      bias: plan.bias || "No bias",
      headScore: plan.headScore ?? 7,
      checklist: plan.checklist.map((c) => c.text),
    });
    const updatedDefault = getDefaultDailyPlan();
    setDefaultPlan(updatedDefault);
    setDefaultPromptReason(null);
    playSound("success_save");
    toast.success("Saved as your default daily plan!");
  };

  const handleSavePlanText = () => {
    const updated: DailyPlanData = {
      ...plan,
      planText: draftPlanText.trim(),
    };
    setPlan(updated);
    saveDailyPlan(updated);
    setIsWritingPlan(false);
    setIsPrefilledFromDefault(false);
    playSound("success_save");
    toast.success("Plan saved — log or select trades next");
    if (!defaultPlan && updated.planText) {
      setDefaultPromptReason((prev) => prev || "first_save");
    }
    setStep("trades");
    onPlanSaved?.();
  };

  const handleCompleteReview = () => {
    if (!canReview) {
      toast.error("Save your plan and log at least one trade before completing review.");
      return;
    }
    const allDone =
      plan.checklist.length > 0 && plan.checklist.every((c) => c.done);
    const updated: DailyPlanData = {
      ...plan,
      selectedTradeIds,
      reviewNote: reviewNote.trim(),
      dayCompleted: allDone,
      reviewedAt: new Date().toISOString(),
    };
    setPlan(updated);
    saveDailyPlan(updated);
    playSound("success_save");
    toast.success(
      allDone
        ? "Day review completed! Disciplined session logged."
        : "Day review saved"
    );
    onClose();
  };

  const toggleChecklistItem = (id: string) => {
    if (!canReview || step !== "review") {
      toast.info(
        !isPlanSaved
          ? "Save your plan first, then log a trade to check off goals in Review."
          : "Log at least one trade today, then check off your goals in the Review stage."
      );
      return;
    }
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

  const saveEditedChecklistItem = (id: string) => {
    const trimmed = editingItemText.trim();
    if (!trimmed) {
      setEditingItemId(null);
      return;
    }
    playSound("click");
    const nextList = plan.checklist.map((c) =>
      c.id === id ? { ...c, text: trimmed } : c
    );
    const updated: DailyPlanData = { ...plan, checklist: nextList };
    setPlan(updated);
    saveDailyPlan(updated);
    saveChecklistTemplates(nextList.map((c) => c.text));
    setEditingItemId(null);
    setEditingItemText("");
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
            className="relative z-10 w-full md:max-w-[500px] md:min-h-[540px] max-h-[90dvh] flex flex-col bg-background dark:bg-[#111318] text-foreground border-t md:border border-border/80 rounded-t-[28px] md:rounded-3xl shadow-2xl overflow-hidden pb-[env(safe-area-inset-bottom,12px)] md:pb-0"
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

            {/* 3-Step Workflow Stepper: Plan -> Trades -> Review */}
            <div className="px-5 py-2.5 border-b border-border/50 bg-secondary/20">
              {(() => {
                const steps = [
                  { id: "plan", label: "1. Plan", unlocked: true },
                  { id: "trades", label: `2. Trades (${dayTrades.length})`, unlocked: isPlanSaved },
                  { id: "review", label: "3. Review", unlocked: canReview },
                ];
                const activeStepIdx = Math.max(0, steps.findIndex((s) => s.id === step));
                return (
                  <div className="relative grid grid-cols-3 p-1 rounded-xl bg-secondary/70 border border-border/60">
                    <motion.div
                      initial={false}
                      animate={{ x: `${activeStepIdx * 100}%` }}
                      transition={{ type: "spring", stiffness: 500, damping: 36 }}
                      style={{ width: "calc((100% - 8px) / 3)" }}
                      className="absolute top-1 bottom-1 left-1 rounded-lg bg-card border border-border/70 shadow-xs pointer-events-none"
                    />
                    {steps.map((s) => {
                      const active = step === s.id;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => {
                            if (!s.unlocked) {
                              toast.info(
                                s.id === "trades"
                                  ? "Save your plan in Step 1 first."
                                  : "Save your plan and log at least one trade before reviewing."
                              );
                              return;
                            }
                            playSound("click");
                            setStep(s.id as "plan" | "trades" | "review");
                          }}
                          className={`relative z-10 py-1.5 rounded-lg text-[11px] font-semibold transition-colors ${
                            !s.unlocked
                              ? "opacity-45 cursor-not-allowed text-muted-foreground"
                              : active
                              ? "text-foreground font-bold cursor-pointer"
                              : "text-muted-foreground hover:text-foreground cursor-pointer"
                          }`}
                        >
                          <span>{s.label}</span>
                        </button>
                      );
                    })}
                  </div>
                );
              })()}
            </div>

            {/* Body: scrollable on small phones, fits cleanly in viewport on desktop */}
            <div className="flex-1 overflow-y-auto md:overflow-visible px-5 py-3.5 space-y-3.5 custom-scrollbar">
              {defaultPromptReason && !defaultPlan && (
                <div className="p-3 rounded-2xl border border-primary/30 bg-primary/[0.06] space-y-2 animate-in fade-in">
                  <div className="flex items-start gap-2">
                    <Sparkles size={15} className="text-primary shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-foreground">
                        {defaultPromptReason === "frequent_copy"
                          ? "Seems like this is the plan you mostly follow."
                          : "Save this as your default plan?"}
                      </p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        {defaultPromptReason === "frequent_copy"
                          ? "Should we save it as your default plan so it loads automatically each day?"
                          : "Your default plan will pre-load on new days so you can continue right away."}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setDefaultPromptReason(null)}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-muted-foreground hover:text-foreground hover:bg-secondary cursor-pointer"
                    >
                      Not now
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveAsDefault}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-foreground text-background text-[11px] font-bold hover:opacity-90 cursor-pointer"
                    >
                      <BookmarkCheck size={12} />
                      <span>Save as Default</span>
                    </button>
                  </div>
                </div>
              )}
              {step === "trades" && (
                <section className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-foreground">
                        {dayTrades.length > 0 ? "Select trades to review" : "Log your trade"}
                      </h3>
                      <p className="text-[11px] text-muted-foreground">
                        {dayTrades.length > 0
                          ? "Choose all or specific trades from this session, or log a new one."
                          : "Plan saved! Log your trade for this session to review execution."}
                      </p>
                    </div>
                    {onRequestLogTrade && (
                      <button
                        type="button"
                        onClick={() => {
                          playSound("click");
                          onRequestLogTrade();
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-foreground text-background text-xs font-bold shrink-0 cursor-pointer hover:opacity-90 active:scale-95 transition-all"
                      >
                        <Plus size={13} />
                        <span>Log Trade</span>
                      </button>
                    )}
                  </div>

                  {dayTrades.length > 0 ? (
                    <>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-muted-foreground font-mono">
                          {selectedTradeIds.length}/{dayTrades.length} selected
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedTradeIds(
                                dayTrades.map((t, i) => String(t.id || `trade-${i}`))
                              )
                            }
                            className="font-semibold text-primary hover:underline cursor-pointer"
                          >
                            Select all
                          </button>
                          <span className="text-border">·</span>
                          <button
                            type="button"
                            onClick={() => setSelectedTradeIds([])}
                            className="font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
                          >
                            Clear
                          </button>
                        </div>
                      </div>

                      <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                        {dayTrades.map((t, idx) => {
                          const tid = String(t.id || `trade-${idx}`);
                          const checked = selectedTradeIds.includes(tid);
                          const pnl = Number(t.pnl ?? t.realizedPnl ?? 0);
                          const isWin = pnl >= 0;
                          return (
                            <button
                              key={tid}
                              type="button"
                              onClick={() => {
                                playSound("toggle");
                                setSelectedTradeIds((prev) =>
                                  prev.includes(tid)
                                    ? prev.filter((id) => id !== tid)
                                    : [...prev, tid]
                                );
                              }}
                              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl border text-xs transition-colors cursor-pointer ${
                                checked
                                  ? "bg-primary/5 border-primary/40"
                                  : "bg-secondary/30 border-border/60 opacity-75 hover:opacity-100"
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span
                                  className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ${
                                    checked
                                      ? "bg-foreground border-foreground text-background"
                                      : "border-muted-foreground/40"
                                  }`}
                                >
                                  {checked && <Check size={10} strokeWidth={3} />}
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
                            </button>
                          );
                        })}
                      </div>
                    </>
                  ) : (
                    <div className="py-6 text-center rounded-2xl border border-dashed border-border text-xs text-muted-foreground">
                      No trades logged for this date yet.
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/50">
                    <button
                      type="button"
                      onClick={() => {
                        playSound("click");
                        setStep("plan");
                      }}
                      className="px-3.5 py-2 rounded-xl border border-border bg-secondary/50 hover:bg-secondary text-xs font-semibold text-foreground cursor-pointer"
                    >
                      Back to Plan
                    </button>
                    <button
                      type="button"
                      disabled={!canReview}
                      onClick={() => {
                        if (!canReview) return;
                        playSound("click");
                        setStep("review");
                      }}
                      className="px-4 py-2 rounded-xl bg-foreground text-background text-xs font-bold cursor-pointer hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {canReview ? "Continue Reviewing Plan" : "Log a Trade to Review"}
                    </button>
                  </div>
                </section>
              )}

              {step === "review" && (
                <section className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-foreground">Post-trade checklist &amp; review</h3>
                      <p className="text-[11px] text-muted-foreground">
                        Reviewing {selectedTradeIds.length} trade{selectedTradeIds.length === 1 ? "" : "s"} against your plan
                      </p>
                    </div>
                    <span className="px-2 py-0.5 rounded-md bg-secondary border border-border text-[11px] font-mono font-bold">
                      {completedCount}/{totalCount}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {plan.checklist.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleChecklistItem(item.id)}
                        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border border-border/70 bg-secondary/30 hover:bg-secondary/50 text-left cursor-pointer transition-colors"
                      >
                        <span
                          className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                            item.done
                              ? "bg-emerald-500 border-emerald-500 text-white"
                              : "border-muted-foreground/40"
                          }`}
                        >
                          {item.done && <Check size={12} strokeWidth={3} />}
                        </span>
                        <span
                          className={`text-xs sm:text-sm ${
                            item.done ? "line-through text-muted-foreground" : "text-foreground"
                          }`}
                        >
                          {item.text}
                        </span>
                      </button>
                    ))}
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] font-mono font-semibold uppercase tracking-wider text-muted-foreground block">
                      Session Reflection (Optional)
                    </label>
                    <textarea
                      value={reviewNote}
                      onChange={(e) => setReviewNote(e.target.value)}
                      placeholder="What went well? What would you improve next session?"
                      rows={3}
                      className="w-full px-3 py-2.5 rounded-xl bg-secondary/40 border border-border text-xs sm:text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-primary resize-none"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/50">
                    <button
                      type="button"
                      onClick={() => {
                        playSound("click");
                        setStep("trades");
                      }}
                      className="px-3.5 py-2 rounded-xl border border-border bg-secondary/50 hover:bg-secondary text-xs font-semibold text-foreground cursor-pointer"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      onClick={handleCompleteReview}
                      className="px-4 py-2 rounded-xl bg-emerald-500 text-white text-xs font-bold cursor-pointer hover:opacity-90 flex items-center gap-1.5"
                    >
                      <Check size={13} strokeWidth={2.5} />
                      <span>Complete Review</span>
                    </button>
                  </div>
                </section>
              )}

              {step === "plan" && (
                <>
              {/* 1. MARKET BIAS & MINDSET */}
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
                    MARKET BIAS &amp; MINDSET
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

                        <div
                          className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-secondary/60 border border-border/70 text-[11px]"
                          title="Mental readiness & focus level (1–10)"
                        >
                          <span className="text-muted-foreground">Mindset</span>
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
                      title="Add checklist rule"
                      className={`w-7 h-7 rounded-full border flex items-center justify-center transition-all cursor-pointer ${
                        isEditingChecklist
                          ? "border-primary bg-primary/15 text-primary"
                          : "border-primary/40 text-primary hover:bg-primary/10"
                      }`}
                    >
                      <Plus size={13} />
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
                        {editingItemId === item.id ? (
                          <div className="flex-1 flex items-center gap-1.5">
                            <input
                              type="text"
                              value={editingItemText}
                              onChange={(e) => setEditingItemText(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  saveEditedChecklistItem(item.id);
                                } else if (e.key === "Escape") {
                                  setEditingItemId(null);
                                  setEditingItemText("");
                                }
                              }}
                              autoFocus
                              className="flex-1 px-2.5 py-1.5 rounded-xl bg-secondary/60 border border-primary/50 text-xs text-foreground focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => saveEditedChecklistItem(item.id)}
                              className="p-1.5 rounded-lg bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500/25 cursor-pointer"
                              aria-label="Save checklist item"
                            >
                              <Check size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingItemId(null);
                                setEditingItemText("");
                              }}
                              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
                              aria-label="Cancel edit"
                            >
                              <X size={13} />
                            </button>
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => toggleChecklistItem(item.id)}
                              className="flex-1 flex items-center gap-3 py-1.5 text-left cursor-pointer active:scale-[0.99] transition-transform min-w-0"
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
                                className={`text-sm transition-colors truncate ${
                                  item.done
                                    ? "line-through text-muted-foreground"
                                    : "text-foreground"
                                }`}
                              >
                                {item.text}
                              </span>
                            </button>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  playSound("click");
                                  setEditingItemId(item.id);
                                  setEditingItemText(item.text);
                                }}
                                className="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                                aria-label="Edit checklist item"
                                title="Edit rule"
                              >
                                <Pencil size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeChecklistItem(item.id)}
                                className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                                aria-label="Delete checklist item"
                                title="Delete rule"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </>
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

              <div className="pt-3 border-t border-border/50 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    const updated: DailyPlanData = {
                      ...plan,
                      updatedAt: new Date().toISOString(),
                    };
                    setPlan(updated);
                    saveDailyPlan(updated);
                    setIsPrefilledFromDefault(false);
                    playSound("success_save");
                    onPlanSaved?.();
                    if (dayTrades.length > 0) {
                      const allIds = dayTrades.map((t, i) => String(t.id || `trade-${i}`));
                      setSelectedTradeIds((prev) => (prev.length > 0 ? prev : allIds));
                      toast.success("Plan saved — review your logged trades next.");
                    } else {
                      toast.success("Plan saved — log or select trades next.");
                    }
                    setStep("trades");
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-foreground text-background text-xs font-bold hover:opacity-90 active:scale-95 transition-all cursor-pointer"
                >
                  <Check size={14} />
                  <span>{dayTrades.length > 0 ? "Save Plan & Review Trades" : "Save Plan"}</span>
                </button>
              </div>
                </>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
