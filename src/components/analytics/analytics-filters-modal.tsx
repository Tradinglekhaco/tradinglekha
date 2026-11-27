"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Calendar,
  Filter,
  X,
  Check,
  TrendingUp,
  TrendingDown,
  Layers,
  ArrowRight,
  RotateCcw,
  Sparkles,
  SlidersHorizontal,
  Bookmark,
} from "lucide-react";
import { toast } from "sonner";
import { playSound } from "@/lib/sound";

export interface AnalyticsFilterState {
  datePreset: "all" | "today" | "week" | "month" | "last30" | "ytd" | "custom";
  customStartDate: string;
  customEndDate: string;
  direction: "all" | "long" | "short";
  tradeType: "all" | "scalp" | "day" | "swing" | "positional";
  assetClass: "all" | "equity" | "futures" | "options" | "crypto" | "forex";
  outcome: "all" | "win" | "loss" | "breakeven";
  accountId: string; // "all" or specific account
  emotion?: "all" | "calm" | "focused" | "anxious" | "fomo" | "revenge";
  planAdherence?: "all" | "followed" | "broke";
  source?: "all" | "manual" | "csv" | "ocr" | "broker";
  setupStatus?: "all" | "tagged" | "untagged";
}

export const DEFAULT_FILTERS: AnalyticsFilterState = {
  datePreset: "all",
  customStartDate: "",
  customEndDate: "",
  direction: "all",
  tradeType: "all",
  assetClass: "all",
  outcome: "all",
  accountId: "all",
  emotion: "all",
  planAdherence: "all",
  source: "all",
  setupStatus: "all",
};

interface AnalyticsFiltersModalProps {
  isOpen: boolean;
  onClose: () => void;
  filters: AnalyticsFilterState;
  onApplyFilters: (filters: AnalyticsFilterState) => void;
  availableAccounts?: { id: string; name: string }[];
  matchingCount?: number;
}

export function AnalyticsFiltersModal({
  isOpen,
  onClose,
  filters: currentFilters,
  onApplyFilters,
  availableAccounts = [],
  matchingCount,
}: AnalyticsFiltersModalProps) {
  const [draft, setDraft] = useState<AnalyticsFilterState>(currentFilters);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Sync draft when opened
  useEffect(() => {
    if (isOpen) {
      setDraft(currentFilters);
    }
  }, [isOpen, currentFilters]);

  if (!isOpen || !mounted || typeof document === "undefined") return null;

  const handleReset = () => {
    setDraft(DEFAULT_FILTERS);
  };

  const handleApply = () => {
    onApplyFilters(draft);
    onClose();
  };

  const activeCount = [
    draft.datePreset !== "all",
    draft.direction !== "all",
    draft.tradeType !== "all",
    draft.assetClass !== "all",
    draft.outcome !== "all",
    draft.accountId !== "all",
    (draft.emotion ?? "all") !== "all",
    (draft.planAdherence ?? "all") !== "all",
    (draft.source ?? "all") !== "all",
    (draft.setupStatus ?? "all") !== "all",
  ].filter(Boolean).length;

  const handleSavePreset = () => {
    playSound("success_save");
    try {
      localStorage.setItem("tradinglekha_analytics_saved_filters", JSON.stringify(draft));
      toast.success("Filters saved as default");
    } catch {}
  };

  return createPortal(
    <AnimatePresence>
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            playSound("click");
            onClose();
          }
        }}
        className="fixed inset-0 z-[9999] flex items-end justify-center p-0 md:px-4 bg-black/60 dark:bg-black/75 backdrop-blur-[2px]"
      >
        {/* Bottom-to-Up Sheet on BOTH Mobile and Desktop */}
        <motion.div
          initial={{ opacity: 0, y: 60 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 50 }}
          transition={{ type: "spring", damping: 30, stiffness: 360, mass: 0.9 }}
          className="relative w-full md:max-w-lg max-h-[90dvh] flex flex-col bg-background dark:bg-[#111318] text-foreground border-t md:border-x border-border/80 rounded-t-[28px] shadow-2xl overflow-hidden pb-[env(safe-area-inset-bottom,12px)]"
        >
          {/* Drag Handle */}
          <div className="flex justify-center pt-2.5 pb-1">
            <div className="w-10 h-1 rounded-full bg-muted-foreground/25" />
          </div>

          {/* Header */}
          <div className="flex items-start justify-between px-5 pt-2 pb-4">
            <div>
              <p className="text-[10px] font-mono font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                FILTERS
              </p>
              <h3 className="text-xl font-bold tracking-tight text-foreground mt-0.5">
                Filter your analytics
              </h3>
            </div>
            <button
              type="button"
              onClick={() => {
                playSound("click");
                onClose();
              }}
              aria-label="Close filters"
              className="w-9 h-9 rounded-xl bg-secondary/90 dark:bg-white/[0.08] border border-border/60 flex items-center justify-center text-muted-foreground hover:text-foreground active:scale-95 transition-all cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-5 pb-5 space-y-5 custom-scrollbar">
            {/* DATES */}
            <div className="space-y-2">
              <p className="text-[10px] font-mono font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                DATES
              </p>
              <div className="p-1.5 rounded-2xl bg-secondary/45 dark:bg-white/[0.03] border border-border/70 grid grid-cols-4 gap-1 relative">
                {[
                  { id: "today", label: "Today" },
                  { id: "week", label: "Week" },
                  { id: "month", label: "Month" },
                  { id: "last30", label: "30d" },
                  { id: "ytd", label: "YTD" },
                  { id: "all", label: "All Time" },
                  { id: "custom", label: "Custom" },
                ].map((opt) => {
                  const selected = draft.datePreset === opt.id;
                  return (
                    <motion.button
                      key={opt.id}
                      type="button"
                      whileTap={{ scale: 0.95 }}
                      onClick={() => {
                        playSound("click");
                        setDraft((prev) => ({ ...prev, datePreset: opt.id as any }));
                      }}
                      className={`relative py-1.5 px-1.5 rounded-xl text-[11px] font-semibold transition-colors cursor-pointer text-center truncate ${
                        opt.id === "all" ? "col-span-1" : ""
                      } ${
                        selected
                          ? "text-background"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {selected && (
                        <motion.span
                          layoutId="analytics-filter-date-pill"
                          transition={{ type: "spring", stiffness: 420, damping: 30 }}
                          className="absolute inset-0 rounded-xl bg-foreground shadow-sm"
                        />
                      )}
                      <span className="relative z-10">{opt.label}</span>
                    </motion.button>
                  );
                })}
              </div>

              {draft.datePreset === "custom" && (
                <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 pt-1 w-full">
                  <input
                    type="date"
                    value={draft.customStartDate}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, customStartDate: e.target.value }))
                    }
                    aria-label="Start date"
                    className="w-full min-w-0 px-2.5 py-2 rounded-xl bg-secondary/45 dark:bg-white/[0.04] border border-border/80 text-[11px] sm:text-xs text-foreground focus:outline-none focus:border-primary"
                  />
                  <span className="text-muted-foreground text-xs shrink-0">—</span>
                  <input
                    type="date"
                    value={draft.customEndDate}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, customEndDate: e.target.value }))
                    }
                    aria-label="End date"
                    className="w-full min-w-0 px-2.5 py-2 rounded-xl bg-secondary/45 dark:bg-white/[0.04] border border-border/80 text-[11px] sm:text-xs text-foreground focus:outline-none focus:border-primary"
                  />
                </div>
              )}
            </div>

            {/* DIRECTION */}
            <div className="space-y-2">
              <p className="text-[10px] font-mono font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                DIRECTION
              </p>
              <div className="p-1 rounded-full bg-secondary/45 dark:bg-white/[0.03] border border-border/70 flex items-center gap-1 relative">
                {[
                  { id: "all", label: "Long & Short" },
                  { id: "long", label: "Long" },
                  { id: "short", label: "Short" },
                ].map((opt) => {
                  const selected = draft.direction === opt.id;
                  return (
                    <motion.button
                      key={opt.id}
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => {
                        playSound("click");
                        setDraft((prev) => ({ ...prev, direction: opt.id as any }));
                      }}
                      className={`relative flex-1 py-1.5 sm:py-2 px-3 rounded-full text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer ${
                        selected
                          ? "text-background"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {selected && (
                        <motion.span
                          layoutId="analytics-filter-direction-pill"
                          transition={{ type: "spring", stiffness: 420, damping: 30 }}
                          className="absolute inset-0 rounded-full bg-foreground shadow-sm"
                        />
                      )}
                      <span className="relative z-10">{opt.label}</span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* OUTCOME (Profit / Loss) */}
            <div className="space-y-2">
              <p className="text-[10px] font-mono font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                PROFIT / LOSS
              </p>
              <div className="p-1 rounded-full bg-secondary/45 dark:bg-white/[0.03] border border-border/70 flex items-center gap-1 relative">
                {[
                  { id: "all", label: "All" },
                  { id: "win", label: "Profit" },
                  { id: "loss", label: "Loss" },
                ].map((opt) => {
                  const selected = draft.outcome === opt.id;
                  return (
                    <motion.button
                      key={opt.id}
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => {
                        playSound("click");
                        setDraft((prev) => ({ ...prev, outcome: opt.id as any }));
                      }}
                      className={`relative flex-1 py-1.5 sm:py-2 px-3 rounded-full text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer ${
                        selected
                          ? "text-background"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {selected && (
                        <motion.span
                          layoutId="analytics-filter-outcome-pill"
                          transition={{ type: "spring", stiffness: 420, damping: 30 }}
                          className="absolute inset-0 rounded-full bg-foreground shadow-sm"
                        />
                      )}
                      <span className="relative z-10">{opt.label}</span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-border/60 pt-4 space-y-3">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleSavePreset}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-border bg-secondary/50 dark:bg-white/[0.04] text-xs font-semibold text-foreground hover:bg-secondary active:scale-95 transition-all cursor-pointer"
                >
                  <Bookmark size={13} />
                  Save current filters
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSound("click");
                    handleReset();
                  }}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl border border-border bg-secondary/50 dark:bg-white/[0.04] text-xs font-semibold text-foreground hover:bg-secondary active:scale-95 transition-all cursor-pointer"
                >
                  <X size={13} />
                  Clear
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  playSound("click");
                  handleApply();
                }}
                className="w-full py-3.5 rounded-2xl bg-foreground text-background text-sm font-bold hover:opacity-90 active:scale-[0.98] transition-all shadow-md cursor-pointer"
              >
                {typeof matchingCount === "number"
                  ? `Show ${matchingCount} ${matchingCount === 1 ? "trade" : "trades"}`
                  : `Apply Filters${activeCount > 0 ? ` (${activeCount})` : ""}`}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>,
    document.body
  );
}
