"use client";

import React, { useState } from "react";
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
} from "lucide-react";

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
}

export function AnalyticsFiltersModal({
  isOpen,
  onClose,
  filters: currentFilters,
  onApplyFilters,
  availableAccounts = [],
}: AnalyticsFiltersModalProps) {
  const [draft, setDraft] = useState<AnalyticsFilterState>(currentFilters);

  // Sync draft when opened
  React.useEffect(() => {
    if (isOpen) {
      setDraft(currentFilters);
    }
  }, [isOpen, currentFilters]);

  if (!isOpen) return null;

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

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl border border-border/80 bg-card text-card-foreground shadow-2xl p-5 sm:p-6 space-y-5"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-border/60">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                <SlidersHorizontal size={16} />
              </div>
              <div>
                <h3 className="text-base font-bold text-foreground">Filter Analytics</h3>
                <p className="text-xs text-muted-foreground">
                  Refine trades by date range, trade direction, and execution type
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
            >
              <X size={16} />
            </button>
          </div>

          {/* Section 1: Dates & Range */}
          <div className="space-y-2.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Calendar size={13} className="text-primary" /> Date Range
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              {[
                { id: "all", label: "All Time" },
                { id: "today", label: "Today" },
                { id: "week", label: "This Week" },
                { id: "month", label: "This Month" },
                { id: "last30", label: "Last 30D" },
                { id: "custom", label: "Custom" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      datePreset: opt.id as any,
                    }))
                  }
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-all text-center ${
                    draft.datePreset === opt.id
                      ? "bg-foreground text-background border-foreground shadow-xs font-bold"
                      : "bg-secondary/60 hover:bg-secondary text-muted-foreground hover:text-foreground border-border/60"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Custom Date Inputs */}
            {draft.datePreset === "custom" && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2"
              >
                <div>
                  <span className="text-[11px] font-medium text-muted-foreground block mb-1">
                    From (Start Date)
                  </span>
                  <input
                    type="date"
                    value={draft.customStartDate}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        customStartDate: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl text-xs bg-secondary/60 border border-border focus:border-primary focus:outline-hidden"
                  />
                </div>
                <div>
                  <span className="text-[11px] font-medium text-muted-foreground block mb-1">
                    To (End Date)
                  </span>
                  <input
                    type="date"
                    value={draft.customEndDate}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        customEndDate: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl text-xs bg-secondary/60 border border-border focus:border-primary focus:outline-hidden"
                  />
                </div>
              </motion.div>
            )}
          </div>

          {/* Section 2: Direction (Long / Short) */}
          <div className="space-y-2.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <TrendingUp size={13} className="text-emerald-500" /> Direction
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: "all", label: "All Directions" },
                { id: "long", label: "Long (Buy)" },
                { id: "short", label: "Short (Sell)" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      direction: opt.id as any,
                    }))
                  }
                  className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-all text-center ${
                    draft.direction === opt.id
                      ? "bg-foreground text-background border-foreground shadow-xs font-bold"
                      : "bg-secondary/60 hover:bg-secondary text-muted-foreground hover:text-foreground border-border/60"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Section 3: Trade Duration & Segment Type */}
          <div className="space-y-2.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Layers size={13} className="text-primary" /> Execution Style / Type
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { id: "all", label: "All Styles" },
                { id: "scalp", label: "Scalp (<5m)" },
                { id: "day", label: "Day Trade" },
                { id: "swing", label: "Swing / Pos." },
              ].map((opt) => (
                <button
                  key={opt.id}
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      tradeType: opt.id as any,
                    }))
                  }
                  className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-all text-center ${
                    draft.tradeType === opt.id
                      ? "bg-foreground text-background border-foreground shadow-xs font-bold"
                      : "bg-secondary/60 hover:bg-secondary text-muted-foreground hover:text-foreground border-border/60"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Section 4: Market / Asset Class */}
          <div className="space-y-2.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Market / Segment
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              {[
                { id: "all", label: "All" },
                { id: "futures", label: "Futures" },
                { id: "equity", label: "Equity" },
                { id: "options", label: "Options" },
                { id: "crypto", label: "Crypto" },
                { id: "forex", label: "Forex" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      assetClass: opt.id as any,
                    }))
                  }
                  className={`px-2 py-1.5 rounded-xl text-xs font-semibold border transition-all text-center ${
                    draft.assetClass === opt.id
                      ? "bg-foreground text-background border-foreground shadow-xs font-bold"
                      : "bg-secondary/60 hover:bg-secondary text-muted-foreground hover:text-foreground border-border/60"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Section 5: Outcome */}
          <div className="space-y-2.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Outcome
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[
                { id: "all", label: "All" },
                { id: "win", label: "Winners" },
                { id: "loss", label: "Losers" },
                { id: "breakeven", label: "Breakeven" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      outcome: opt.id as any,
                    }))
                  }
                  className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-all text-center ${
                    draft.outcome === opt.id
                      ? "bg-foreground text-background border-foreground shadow-xs font-bold"
                      : "bg-secondary/60 hover:bg-secondary text-muted-foreground hover:text-foreground border-border/60"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Section 6: Account Profile Selection (if multiple) */}
          {availableAccounts.length > 0 && (
            <div className="space-y-2.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Trading Account
              </label>
              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      accountId: "all",
                    }))
                  }
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                    draft.accountId === "all"
                      ? "bg-foreground text-background border-foreground font-bold"
                      : "bg-secondary/60 text-muted-foreground border-border/60"
                  }`}
                >
                  All Accounts
                </button>
                {availableAccounts.map((acc) => (
                  <button
                    key={acc.id}
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        accountId: acc.id,
                      }))
                    }
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                      draft.accountId === acc.id
                        ? "bg-foreground text-background border-foreground font-bold"
                        : "bg-secondary/60 text-muted-foreground border-border/60"
                    }`}
                  >
                    {acc.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Section 7: Emotion / Behavioral Mood */}
          <div className="space-y-2.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Emotional State / Mood
            </label>
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: "all", label: "All Moods" },
                { id: "calm", label: "Calm" },
                { id: "focused", label: "Focused" },
                { id: "anxious", label: "Anxious" },
                { id: "fomo", label: "FOMO" },
                { id: "revenge", label: "Revenge" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => setDraft((prev) => ({ ...prev, emotion: opt.id as any }))}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                    (draft.emotion ?? "all") === opt.id
                      ? "bg-foreground text-background border-foreground font-bold"
                      : "bg-secondary/60 text-muted-foreground border-border/60 hover:text-foreground"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Section 8: Plan Adherence & Setup Tag */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Plan Adherence
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: "all", label: "All" },
                  { id: "followed", label: "Followed" },
                  { id: "broke", label: "Broke Rule" },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => setDraft((prev) => ({ ...prev, planAdherence: opt.id as any }))}
                    className={`px-2 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                      (draft.planAdherence ?? "all") === opt.id
                        ? "bg-foreground text-background border-foreground font-bold"
                        : "bg-secondary/60 text-muted-foreground border-border/60"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Setup Tag
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: "all", label: "All" },
                  { id: "tagged", label: "Tagged" },
                  { id: "untagged", label: "Untagged" },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => setDraft((prev) => ({ ...prev, setupStatus: opt.id as any }))}
                    className={`px-2 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                      (draft.setupStatus ?? "all") === opt.id
                        ? "bg-foreground text-background border-foreground font-bold"
                        : "bg-secondary/60 text-muted-foreground border-border/60"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Section 9: Log Source */}
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Log Source
            </label>
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: "all", label: "All Sources" },
                { id: "manual", label: "Manual" },
                { id: "csv", label: "CSV Import" },
                { id: "ocr", label: "AI OCR" },
                { id: "broker", label: "Broker Sync" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => setDraft((prev) => ({ ...prev, source: opt.id as any }))}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                    (draft.source ?? "all") === opt.id
                      ? "bg-foreground text-background border-foreground font-bold"
                      : "bg-secondary/60 text-muted-foreground border-border/60"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-between pt-3 border-t border-border/60">
            <button
              onClick={handleReset}
              className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground px-3 py-2 rounded-xl hover:bg-secondary transition-colors"
            >
              <RotateCcw size={13} /> Reset Filters
            </button>
            <div className="flex items-center gap-2">
              <button
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleApply}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-primary text-primary-foreground hover:opacity-90 transition-all shadow-md active:scale-95 flex items-center gap-1.5"
              >
                Apply Filters {activeCount > 0 && `(${activeCount})`}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
