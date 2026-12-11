'use client';

import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { X, ArrowRight, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

export interface MoodStep {
  value: number;
  label: "Calm" | "Focused" | "Anxious" | "FOMO";
  description: string;
  dotClass: string;
}

export const MOOD_STEPS: MoodStep[] = [
  {
    value: 0,
    label: "Calm",
    description: "Balanced, objective, and unhurried.",
    dotClass: "bg-emerald-500",
  },
  {
    value: 1,
    label: "Focused",
    description: "Sharp, patient, waiting for A+ setups.",
    dotClass: "bg-sky-500",
  },
  {
    value: 2,
    label: "Anxious",
    description: "Slightly tense, hesitant, or rushing entries.",
    dotClass: "bg-amber-500",
  },
  {
    value: 3,
    label: "FOMO",
    description: "Chasing moves or afraid of missing out.",
    dotClass: "bg-rose-500",
  },
];

function getLocalDateStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getTodayKey(userId: string) {
  return `tradinglekha_daily_mood_${userId}_${getLocalDateStr()}`;
}

function MoodButtonSelector({
  value,
  onChange,
}: {
  value: number;
  onChange: (val: number) => void;
}) {
  const activeStep = MOOD_STEPS[value] || MOOD_STEPS[0];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= "1" && e.key <= "4") {
        onChange(Number(e.key) - 1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onChange]);

  return (
    <div className="space-y-4">
      {/* Mobile UI: Compact 2x2 tactile grid */}
      <div className="grid grid-cols-2 gap-2.5 sm:hidden">
        {MOOD_STEPS.map((step) => {
          const isSelected = value === step.value;
          return (
            <button
              key={step.label}
              type="button"
              onClick={() => onChange(step.value)}
              className={`flex items-center gap-2.5 px-3.5 py-3 rounded-xl border text-left transition-colors cursor-pointer ${
                isSelected
                  ? "bg-foreground text-background border-foreground"
                  : "bg-secondary/40 text-foreground border-border hover:bg-secondary/80"
              }`}
            >
              <span className={`w-2 h-2 rounded-full shrink-0 ${step.dotClass}`} />
              <span className="text-sm font-medium">{step.label}</span>
            </button>
          );
        })}
      </div>

      {/* Desktop UI: Editorial 4-column segmented selector with keyboard shortcuts */}
      <div className="hidden sm:grid sm:grid-cols-4 gap-2">
        {MOOD_STEPS.map((step, idx) => {
          const isSelected = value === step.value;
          return (
            <button
              key={step.label}
              type="button"
              onClick={() => onChange(step.value)}
              className={`flex flex-col justify-between gap-3 p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                isSelected
                  ? "bg-foreground text-background border-foreground"
                  : "bg-card text-foreground border-border hover:border-foreground/30 hover:bg-secondary/40"
              }`}
            >
              <div className="flex items-center justify-between w-full">
                <span className={`w-2 h-2 rounded-full ${step.dotClass}`} />
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${
                    isSelected
                      ? "border-background/25 text-background/75"
                      : "border-border text-muted-foreground"
                  }`}
                >
                  {idx + 1}
                </span>
              </div>
              <span className="text-sm font-medium tracking-tight">{step.label}</span>
            </button>
          );
        })}
      </div>

      {/* Selected feeling description */}
      <p className="text-xs text-muted-foreground min-h-[18px]">
        {activeStep.description}
      </p>
    </div>
  );
}

export function MoodCheckinModal({
  userId,
  initialMoodCheckinDate,
}: {
  userId?: string;
  initialMoodCheckinDate?: string | null;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState<"daily" | "trade">("daily");
  const [tradeStep, setTradeStep] = useState<"before" | "after">("before");
  const [hasPriorDailyMood, setHasPriorDailyMood] = useState(false);
  const [tradeSymbol, setTradeSymbol] = useState<string>("");
  const [tradeId, setTradeId] = useState<string>("");
  const [batchTradeIds, setBatchTradeIds] = useState<string[]>([]);

  const [dailyMood, setDailyMood] = useState<number>(0);
  const [beforeMood, setBeforeMood] = useState<number>(0);
  const [afterMood, setAfterMood] = useState<number>(0);
  const [saving, setSaving] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const getDismissedKey = (uid: string) => {
    return `tradinglekha_mood_dismissed_${uid}_${getLocalDateStr()}`;
  };

  const persistDailyCheckinServer = (dateStr: string, label: string) => {
    try {
      const raw = localStorage.getItem("tradinglekha_user");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.id) {
          parsed.publicProfileConfig = {
            ...(parsed.publicProfileConfig || {}),
            moodCheckinDate: dateStr,
            moodCheckinLabel: label,
          };
          localStorage.setItem("tradinglekha_user", JSON.stringify(parsed));
        }
      }
    } catch {}
    fetch("/api/user/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        moodCheckinDate: dateStr,
        moodCheckinLabel: label,
      }),
    }).catch(() => {});
  };

  const handleDismiss = () => {
    if (userId && typeof window !== "undefined" && mode === "daily") {
      const today = getLocalDateStr();
      localStorage.setItem(getDismissedKey(userId), "1");
      persistDailyCheckinServer(today, "SKIPPED");
    }
    setIsOpen(false);
  };

  // 1. Trigger once per day across all devices (unless logged or dismissed today)
  useEffect(() => {
    if (!userId || typeof window === "undefined") return;
    const today = getLocalDateStr();
    if (initialMoodCheckinDate === today) return;
    const key = getTodayKey(userId);
    const dismissedKey = getDismissedKey(userId);
    if (!localStorage.getItem(key) && !localStorage.getItem(dismissedKey)) {
      const timer = setTimeout(() => {
        setMode("daily");
        setDailyMood(0);
        setIsOpen(true);
      }, 900);
      return () => clearTimeout(timer);
    }
  }, [userId, initialMoodCheckinDate]);

  const saveMoodLog = async () => {
    if (!userId) return;
    setSaving(true);
    try {
      const today = getLocalDateStr();
      const logsKey = `tradinglekha_mood_logs_${userId}`;
      const existingRaw = localStorage.getItem(logsKey);
      const logs = existingRaw ? JSON.parse(existingRaw) : [];

      if (mode === "daily") {
        const step = MOOD_STEPS[dailyMood];
        const entry = {
          type: "daily",
          date: today,
          value: step.value,
          label: step.label,
          timestamp: Date.now(),
        };
        localStorage.setItem(getTodayKey(userId), JSON.stringify(entry));
        localStorage.setItem(logsKey, JSON.stringify([entry, ...logs].slice(0, 200)));
        persistDailyCheckinServer(today, step.label);
        window.dispatchEvent(new CustomEvent("moodLogged", { detail: entry }));
        toast.success(`Daily mindset logged: ${step.label}`);
      } else {
        const beforeStep = MOOD_STEPS[beforeMood];
        const afterStep = MOOD_STEPS[afterMood];
        const entry = {
          type: "trade",
          date: today,
          tradeId,
          symbol: tradeSymbol,
          beforeValue: beforeStep.value,
          beforeLabel: beforeStep.label,
          afterValue: afterStep.value,
          afterLabel: afterStep.label,
          timestamp: Date.now(),
        };
        localStorage.setItem(logsKey, JSON.stringify([entry, ...logs].slice(0, 200)));
        window.dispatchEvent(new CustomEvent("moodLogged", { detail: entry }));

        const targetIds = tradeId ? [tradeId] : batchTradeIds;
        targetIds
          .filter((id) => id && !String(id).startsWith("temp-"))
          .slice(0, 25)
          .forEach((id) => {
            fetch(`/api/trades/${id}`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                emotion: afterStep.label,
                psychology: {
                  beforeMood: beforeStep.label,
                  afterMood: afterStep.label,
                  beforeScore: beforeStep.value,
                  afterScore: afterStep.value,
                },
              }),
            }).catch(() => {});
          });

        if (!localStorage.getItem(getTodayKey(userId))) {
          localStorage.setItem(
            getTodayKey(userId),
            JSON.stringify({
              type: "daily",
              date: today,
              value: beforeStep.value,
              label: beforeStep.label,
              timestamp: Date.now(),
            })
          );
        }
        toast.success(`Trade mood logged: ${beforeStep.label} → ${afterStep.label}`);
      }

      setIsOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const currentValue =
    mode === "daily" ? dailyMood : tradeStep === "before" ? beforeMood : afterMood;
  const activeColor = MOOD_STEPS[currentValue] || MOOD_STEPS[0];

  if (!mounted || typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/30 backdrop-blur-[3px] p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 6 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            className="relative w-full max-w-[360px] sm:max-w-[480px] rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xl overflow-hidden"
          >
            <div className="relative z-10 space-y-5">
              {/* Minimal Header */}
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-base font-semibold tracking-tight text-foreground">
                  How are you feeling today?
                </h3>
                <button
                  type="button"
                  onClick={handleDismiss}
                  className="p-1.5 text-muted-foreground hover:text-foreground rounded-lg hover:bg-secondary/80 transition-colors cursor-pointer"
                  aria-label="Close mood check-in"
                >
                  <X size={15} />
                </button>
              </div>

              {/* 4 Main Feelings Button Selector (Mobile 2x2 vs Desktop 4-col) */}
              <MoodButtonSelector value={dailyMood} onChange={setDailyMood} />

              {/* Minimal Footer */}
              <div className="flex items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleDismiss}
                  className="px-3 py-2 rounded-xl text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-colors cursor-pointer"
                >
                  Skip
                </button>
                <button
                  type="button"
                  onClick={saveMoodLog}
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-foreground text-background hover:opacity-90 text-xs font-semibold transition-opacity cursor-pointer disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save"}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
