'use client';

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ArrowRight, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

export interface MoodStep {
  value: number;
  label: "Calm" | "Focused" | "Anxious" | "FOMO" | "Regret" | "Revenge";
  description: string;
  hex: string;
  glow: string;
  textClass: string;
}

export const MOOD_STEPS: MoodStep[] = [
  {
    value: 0,
    label: "Calm",
    description: "Balanced, objective, and unhurried.",
    hex: "#10b981",
    glow: "rgba(16, 185, 129, 0.35)",
    textClass: "text-emerald-400",
  },
  {
    value: 1,
    label: "Focused",
    description: "Sharp, patient, waiting for A+ setups.",
    hex: "#38bdf8",
    glow: "rgba(56, 189, 248, 0.35)",
    textClass: "text-sky-400",
  },
  {
    value: 2,
    label: "Anxious",
    description: "Slightly tense, hesitant, or rushing entries.",
    hex: "#f59e0b",
    glow: "rgba(245, 158, 11, 0.35)",
    textClass: "text-amber-400",
  },
  {
    value: 3,
    label: "FOMO",
    description: "Chasing moves or afraid of missing out.",
    hex: "#fb923c",
    glow: "rgba(251, 146, 60, 0.38)",
    textClass: "text-orange-400",
  },
  {
    value: 4,
    label: "Regret",
    description: "Second-guessing exits or dwelling on missed moves.",
    hex: "#818cf8",
    glow: "rgba(129, 140, 248, 0.4)",
    textClass: "text-indigo-400",
  },
  {
    value: 5,
    label: "Revenge",
    description: "Tilted, forcing trades to recover losses.",
    hex: "#e879f9",
    glow: "rgba(232, 121, 249, 0.45)",
    textClass: "text-fuchsia-400",
  },
];

const TRACK_DOTS = 11; // 11 discrete visual dots across 0..5

function getTodayKey(userId: string) {
  const today = new Date().toISOString().slice(0, 10);
  return `tradinglekha_daily_mood_${userId}_${today}`;
}

function DottedOrbSlider({
  title,
  value,
  onChange,
}: {
  title?: string;
  value: number;
  onChange: (val: number) => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const activeStep = MOOD_STEPS[value] || MOOD_STEPS[0];
  const progress = value / (MOOD_STEPS.length - 1); // 0 .. 1

  const updateFromClientX = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const nextIdx = Math.round(ratio * (MOOD_STEPS.length - 1));
    if (nextIdx !== value) {
      onChange(nextIdx);
    }
  };

  return (
    <div className="space-y-4">
      {title && (
        <div className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
          {title}
        </div>
      )}

      {/* Animated Large Emotion Word */}
      <div className="min-h-[44px] flex flex-col justify-center">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeStep.label}
            initial={{ opacity: 0, y: 6, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -6, filter: "blur(4px)" }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            className="text-3xl sm:text-4xl font-bold tracking-tight"
            style={{ color: activeStep.hex }}
          >
            {activeStep.label}
          </motion.div>
        </AnimatePresence>
        <p className="text-xs text-muted-foreground mt-1">{activeStep.description}</p>
      </div>

      {/* Custom Dotted Track + Glowing Orb Thumb */}
      <div className="pt-3 pb-1 select-none">
        <div
          ref={trackRef}
          role="slider"
          aria-valuemin={0}
          aria-valuemax={MOOD_STEPS.length - 1}
          aria-valuenow={value}
          aria-valuetext={activeStep.label}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight" || e.key === "ArrowUp") {
              e.preventDefault();
              onChange(Math.min(MOOD_STEPS.length - 1, value + 1));
            } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
              e.preventDefault();
              onChange(Math.max(0, value - 1));
            }
          }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setIsDragging(true);
            updateFromClientX(e.clientX);
          }}
          onPointerMove={(e) => {
            if (isDragging) updateFromClientX(e.clientX);
          }}
          onPointerUp={() => setIsDragging(false)}
          onPointerCancel={() => setIsDragging(false)}
          className="relative h-10 flex items-center justify-between cursor-pointer touch-none px-1"
        >
          {/* Subtle connecting rail */}
          <div className="absolute left-2 right-2 h-[2px] rounded-full bg-border/50" />
          <motion.div
            className="absolute left-2 h-[2px] rounded-full"
            animate={{
              width: `calc(${progress * 100}% - ${progress * 16}px)`,
              backgroundColor: activeStep.hex,
            }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
          />

          {/* Track Dots */}
          {Array.from({ length: TRACK_DOTS }).map((_, idx) => {
            const dotRatio = idx / (TRACK_DOTS - 1);
            const dist = Math.abs(dotRatio - progress);
            const isPassed = dotRatio <= progress + 0.01;
            const dotColor =
              MOOD_STEPS[Math.round(dotRatio * (MOOD_STEPS.length - 1))]?.hex || activeStep.hex;

            return (
              <motion.span
                key={idx}
                animate={{
                  scale: dist < 0.09 ? 1.35 : isPassed ? 1 : 0.85,
                  opacity: isPassed ? 0.95 : 0.35,
                  backgroundColor: isPassed ? dotColor : "currentColor",
                }}
                transition={{ type: "spring", stiffness: 500, damping: 30 }}
                className="relative z-10 w-1.5 h-1.5 rounded-full text-muted-foreground pointer-events-none"
              />
            );
          })}

          {/* Crisp Solid Orb Thumb (No Gradients) */}
          <motion.div
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 z-20 pointer-events-none"
            animate={{
              left: `calc(${progress * 100}% + ${8 - progress * 16}px)`,
              scale: isDragging ? 1.15 : 1,
            }}
            transition={{ type: "spring", stiffness: 450, damping: 30 }}
          >
            <div
              className="w-6 h-6 rounded-full flex items-center justify-center border-2 border-card shadow-md transition-colors duration-200"
              style={{
                backgroundColor: activeStep.hex,
              }}
            >
              <div className="w-2 h-2 rounded-full bg-white" />
            </div>
          </motion.div>
        </div>

        {/* Calm <-> Revenge End Labels */}
        <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground mt-1 px-0.5">
          <span>Calm</span>
          <span>Revenge</span>
        </div>
      </div>
    </div>
  );
}

export function MoodCheckinModal({ userId }: { userId?: string }) {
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

  // 1. Trigger once per day on first dashboard visit
  useEffect(() => {
    if (!userId || typeof window === "undefined") return;
    const key = getTodayKey(userId);
    if (!localStorage.getItem(key)) {
      const timer = setTimeout(() => {
        setMode("daily");
        setDailyMood(0);
        setIsOpen(true);
      }, 900);
      return () => clearTimeout(timer);
    }
  }, [userId]);

  // 2. Trigger after adding a trade
  useEffect(() => {
    if (!userId || typeof window === "undefined") return;

    const handleTradeSaved = (e: any) => {
      const t = e?.detail;
      if (!t) return;
      setMode("trade");
      setTradeSymbol(t.symbol || "Trade");
      setTradeId(t.id || "");
      setBatchTradeIds([]);
      const savedDailyRaw = localStorage.getItem(getTodayKey(userId));
      let defaultBefore = 0;
      let hadPrior = false;
      if (savedDailyRaw) {
        try {
          defaultBefore = Math.min(MOOD_STEPS.length - 1, JSON.parse(savedDailyRaw).value ?? 0);
          hadPrior = true;
        } catch {}
      }
      setHasPriorDailyMood(hadPrior);
      setTradeStep(hadPrior ? "after" : "before");
      setBeforeMood(defaultBefore);
      setAfterMood(defaultBefore);
      setTimeout(() => setIsOpen(true), 600);
    };

    const handleBatchLogged = (e: any) => {
      const trades = e?.detail?.trades;
      if (Array.isArray(trades) && trades.length > 0) {
        setMode("trade");
        setTradeSymbol(`${trades.length} CSV trades`);
        setTradeId("");
        setBatchTradeIds(trades.map((tr: any) => tr.id).filter(Boolean));
        const savedDailyRaw = localStorage.getItem(getTodayKey(userId));
        let defaultBefore = 0;
        let hadPrior = false;
        if (savedDailyRaw) {
          try {
            defaultBefore = Math.min(MOOD_STEPS.length - 1, JSON.parse(savedDailyRaw).value ?? 0);
            hadPrior = true;
          } catch {}
        }
        setHasPriorDailyMood(hadPrior);
        setTradeStep(hadPrior ? "after" : "before");
        setBeforeMood(defaultBefore);
        setAfterMood(defaultBefore);
        setTimeout(() => setIsOpen(true), 600);
      }
    };

    window.addEventListener("tradeSaved", handleTradeSaved);
    window.addEventListener("tradesBatchLogged", handleBatchLogged);
    return () => {
      window.removeEventListener("tradeSaved", handleTradeSaved);
      window.removeEventListener("tradesBatchLogged", handleBatchLogged);
    };
  }, [userId]);

  const saveMoodLog = async () => {
    if (!userId) return;
    setSaving(true);
    try {
      const today = new Date().toISOString().slice(0, 10);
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

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/65 backdrop-blur-md p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
            className="relative w-full max-w-[420px] rounded-xl border border-border bg-card p-5 sm:p-6 shadow-2xl overflow-hidden"
          >
            <div className="relative z-10 space-y-5">
              {/* Top Header */}
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-muted-foreground">
                    {mode === "daily"
                      ? "Log your state"
                      : hasPriorDailyMood
                      ? `Post-trade check-in • ${tradeSymbol}`
                      : tradeStep === "before"
                      ? `Step 1 of 2 • ${tradeSymbol}`
                      : `Step 2 of 2 • ${tradeSymbol}`}
                  </span>
                  <h3 className="text-sm font-medium text-foreground mt-1">
                    {mode === "daily"
                      ? "What are you feeling right now?"
                      : tradeStep === "before"
                      ? "How did you feel before this trade?"
                      : "How are you feeling now?"}
                  </h3>
                  {mode === "trade" && hasPriorDailyMood && (
                    <span className="inline-flex items-center gap-1.5 mt-2 px-2 py-0.5 rounded-md bg-secondary border border-border text-[11px] font-mono text-muted-foreground">
                      Before trade: <strong className="text-foreground">{MOOD_STEPS[beforeMood]?.label}</strong>
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 text-muted-foreground hover:text-foreground rounded-lg hover:bg-secondary/80 transition-colors cursor-pointer"
                  aria-label="Close mood check-in"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Dotted Slider */}
              {mode === "daily" ? (
                <DottedOrbSlider value={dailyMood} onChange={setDailyMood} />
              ) : tradeStep === "before" ? (
                <DottedOrbSlider value={beforeMood} onChange={setBeforeMood} />
              ) : (
                <DottedOrbSlider value={afterMood} onChange={setAfterMood} />
              )}

              {/* Footer Button */}
              <div className="flex items-center justify-between gap-3 pt-1">
                {mode === "trade" && tradeStep === "after" && !hasPriorDailyMood ? (
                  <button
                    type="button"
                    onClick={() => setTradeStep("before")}
                    className="px-4 py-2 rounded-lg text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-secondary/70 transition-colors cursor-pointer"
                  >
                    Back
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="px-4 py-2 rounded-lg text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-secondary/70 transition-colors cursor-pointer"
                  >
                    Skip
                  </button>
                )}

                {mode === "trade" && tradeStep === "before" ? (
                  <button
                    type="button"
                    onClick={() => setTradeStep("after")}
                    className="flex-1 max-w-[180px] py-2 px-5 rounded-lg bg-foreground text-background hover:opacity-90 text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs active:scale-95"
                  >
                    <span>Next</span>
                    <ArrowRight size={14} />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={saveMoodLog}
                    disabled={saving}
                    className="flex-1 max-w-[180px] py-2 px-5 rounded-lg bg-foreground text-background hover:opacity-90 text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs active:scale-95 disabled:opacity-50"
                  >
                    <CheckCircle2 size={14} />
                    <span>{saving ? "Saving..." : "Save State"}</span>
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
