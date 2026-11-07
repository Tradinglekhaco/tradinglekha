"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  Trash2,
  Calendar,
  Clock,
  BookOpen,
  ShieldAlert,
  CheckCircle2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { formatNetPnl } from "@/lib/utils";
import { playSound } from "@/lib/sound";

export interface RuleViolationRecord {
  id: string;
  dateTime: string;
  violationType: string;
  relatedTrade: string;
  reason: string;
  lessonLearned: string;
  estimatedCost?: number;
  severity: "HIGH" | "MEDIUM" | "LOW";
}

const PRESET_VIOLATIONS = [
  "Took trade without confirmation",
  "Traded without stop loss",
  "Increased lot size emotionally",
  "Took revenge trade after a loss",
  "Exceeded daily loss limit",
  "Took trade outside trading hours",
  "Moved stop loss further away",
  "FOMO chasing extended candle",
];

const DEFAULT_SAMPLE_VIOLATIONS: RuleViolationRecord[] = [
  {
    id: "viol-1",
    dateTime: new Date(Date.now() - 1000 * 60 * 60 * 22).toISOString(),
    violationType: "Took revenge trade after a loss",
    relatedTrade: "BANKNIFTY 48200 CE (Long)",
    reason: "Lost ₹3,500 on morning short and immediately tried to make it back on a 1-minute impulse breakout.",
    lessonLearned: "Mandatory 15-minute screen walk-away rule after any stop-out. Do not touch keyboard.",
    estimatedCost: -4800,
    severity: "HIGH",
  },
  {
    id: "viol-2",
    dateTime: new Date(Date.now() - 1000 * 60 * 60 * 54).toISOString(),
    violationType: "Traded without stop loss",
    relatedTrade: "NIFTY 23500 PE (Short)",
    reason: "Expected market to reverse at VWAP and didn't put a hard order in the system to avoid getting wicked.",
    lessonLearned: "Never enter without hard stop-loss trigger in the broker terminal. Mental stops always fail.",
    estimatedCost: -7200,
    severity: "HIGH",
  },
  {
    id: "viol-3",
    dateTime: new Date(Date.now() - 1000 * 60 * 60 * 96).toISOString(),
    violationType: "Took trade without confirmation",
    relatedTrade: "RELIANCE EQ (Long)",
    reason: "Jumped the gun 2 minutes before the 15-minute candle closed above key resistance.",
    lessonLearned: "Candle close is non-negotiable. Anticipating breakouts without volume is gambling.",
    estimatedCost: -2100,
    severity: "MEDIUM",
  },
];

interface RuleViolationTrackerProps {
  currency?: "INR" | "USD";
  onViolationAdded?: () => void;
}

export function RuleViolationTracker({
  currency = "INR",
  onViolationAdded,
}: RuleViolationTrackerProps) {
  const [violations, setViolations] = useState<RuleViolationRecord[]>(DEFAULT_SAMPLE_VIOLATIONS);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [filterType, setFilterType] = useState<string>("ALL");

  // Form State
  const [violationType, setViolationType] = useState<string>(PRESET_VIOLATIONS[0]);
  const [customType, setCustomType] = useState<string>("");
  const [relatedTrade, setRelatedTrade] = useState<string>("");
  const [reason, setReason] = useState<string>("");
  const [lessonLearned, setLessonLearned] = useState<string>("");
  const [estimatedCost, setEstimatedCost] = useState<string>("2500");
  const [severity, setSeverity] = useState<"HIGH" | "MEDIUM" | "LOW">("HIGH");

  // Load from localStorage on client
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const saved = localStorage.getItem("tradinglekha_rule_violations");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          queueMicrotask(() => {
            setViolations(parsed);
          });
        }
      }
    } catch {}
  }, []);

  const saveViolations = (list: RuleViolationRecord[]) => {
    setViolations(list);
    if (typeof window !== "undefined") {
      localStorage.setItem("tradinglekha_rule_violations", JSON.stringify(list));
    }
  };

  const handleCreateViolation = (e: React.FormEvent) => {
    e.preventDefault();
    const finalType = violationType === "CUSTOM" ? customType.trim() : violationType;
    if (!finalType || !reason.trim() || !lessonLearned.trim()) {
      toast.error("Please fill in violation type, reason, and lesson learned.");
      return;
    }

    const newRecord: RuleViolationRecord = {
      id: `viol-${Date.now()}`,
      dateTime: new Date().toISOString(),
      violationType: finalType,
      relatedTrade: relatedTrade.trim() || "Unspecified Setup",
      reason: reason.trim(),
      lessonLearned: lessonLearned.trim(),
      estimatedCost: estimatedCost ? -Math.abs(Number(estimatedCost)) : 0,
      severity,
    };

    const updated = [newRecord, ...violations];
    saveViolations(updated);
    playSound("success_save");
    toast.success("Rule breach logged. Keep lessons front of mind!");
    setIsModalOpen(false);

    // Reset Form
    setCustomType("");
    setRelatedTrade("");
    setReason("");
    setLessonLearned("");

    if (onViolationAdded) onViolationAdded();
  };

  const handleDeleteViolation = (id: string) => {
    playSound("click");
    const updated = violations.filter((v) => v.id !== id);
    saveViolations(updated);
    toast.success("Record removed.");
  };

  const filteredViolations = violations.filter((v) => {
    if (filterType === "ALL") return true;
    return v.severity === filterType;
  });

  const totalCost = violations.reduce((acc, v) => acc + (v.estimatedCost || 0), 0);

  return (
    <div className="space-y-6">
      {/* Top Banner & Summary Card */}
      <div className="p-6 rounded-2xl border border-[#262926] bg-[#191A19] space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#262926] pb-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-[#2b1418] text-[#f87171] border border-[#4d2027]">
                <ShieldAlert size={18} strokeWidth={1.75} />
              </span>
              <span className="text-xs font-mono font-medium uppercase tracking-wider text-[#71717A]">
                Discipline Mistake Tracker
              </span>
            </div>
            <h3 className="text-xl font-bold text-[#F4F4F2] tracking-tight">
              Rule Violation & Mistake Logger
            </h3>
            <p className="text-xs text-[#A1A1AA]">
              Ye feature bahut important hai. Jab trader apna koi rule break kare, toh woh violation record kar sake aur dobara wahi galti na kare.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              playSound("click");
              setIsModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2b1418] border border-[#4d2027] hover:bg-[#3b1c21] text-[#f87171] text-xs font-semibold transition-colors cursor-pointer self-start sm:self-auto"
          >
            <Plus size={15} strokeWidth={2} />
            <span>Record Rule Violation</span>
          </button>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-[#141514] border border-[#262926]">
            <span className="text-[11px] font-mono text-[#71717A] block mb-1">Total Violations Logged</span>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold font-mono text-[#F4F4F2]">{violations.length}</span>
              <span className="text-xs text-[#71717A]">breaches recorded</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#141514] border border-[#262926]">
            <span className="text-[11px] font-mono text-[#71717A] block mb-1">Financial Leak (Cost of Mistakes)</span>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold font-mono text-[#f87171]">
                {formatNetPnl(totalCost, currency, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
              </span>
              <span className="text-xs text-[#71717A]">avoidable loss</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#141514] border border-[#262926]">
            <span className="text-[11px] font-mono text-[#71717A] block mb-1">Top Recurring Violation</span>
            <div className="text-xs font-semibold text-[#F4F4F2] truncate mt-1">
              {violations[0]?.violationType || "None logged yet"}
            </div>
          </div>
        </div>
      </div>

      {/* Filter Tabs with Magnetic Switcher */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#141514] border border-[#262926] text-xs relative shrink-0">
          {[
            { id: "ALL", label: "All Violations" },
            { id: "HIGH", label: "High Severity" },
            { id: "MEDIUM", label: "Medium" },
          ].map((f) => {
            const isActive = filterType === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  playSound("click");
                  setFilterType(f.id);
                }}
                className={`relative px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 cursor-pointer select-none ${
                  isActive ? "text-[#F4F4F2]" : "text-[#71717A] hover:text-[#A1A1AA]"
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="discipline-violation-filter-magnetic-pill"
                    className="absolute inset-0 bg-[#191A19] rounded-lg border border-[#262926]"
                    transition={{ type: "spring", stiffness: 450, damping: 32 }}
                  />
                )}
                <span className="relative z-10">{f.label}</span>
              </button>
            );
          })}
        </div>
        <span className="text-xs font-mono text-[#71717A]">
          Showing {filteredViolations.length} records
        </span>
      </div>

      {/* Violation Feed Cards */}
      <div className="space-y-3">
        {filteredViolations.length === 0 ? (
          <div className="p-12 text-center rounded-xl border border-dashed border-[#262926] bg-[#141514] space-y-2">
            <CheckCircle2 size={32} strokeWidth={1.75} className="mx-auto text-[#4ade80]" />
            <h4 className="text-sm font-semibold text-[#F4F4F2]">Zero Violations Found</h4>
            <p className="text-xs text-[#A1A1AA] max-w-sm mx-auto">
              You haven&apos;t recorded any rule breaches in this category. Keep adhering to your trading plan!
            </p>
          </div>
        ) : (
          filteredViolations.map((v) => {
            const dateStr = new Date(v.dateTime).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            });
            const timeStr = new Date(v.dateTime).toLocaleTimeString("en-US", {
              hour: "2-digit",
              minute: "2-digit",
            });

            return (
              <div
                key={v.id}
                className="p-5 rounded-xl border border-[#262926] bg-[#191A19] hover:border-[#343834] transition-colors space-y-3 group"
              >
                {/* Header Row */}
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-sm text-[#F4F4F2]">
                        {v.violationType}
                      </span>
                      <span
                        className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full border ${
                          v.severity === "HIGH"
                            ? "bg-[#2b1418] border-[#4d2027] text-[#f87171]"
                            : v.severity === "MEDIUM"
                            ? "bg-[#291e0f] border-[#4a3518] text-[#fbbf24]"
                            : "bg-[#141514] border-[#262926] text-[#A1A1AA]"
                        }`}
                      >
                        {v.severity} SEVERITY
                      </span>
                      {v.relatedTrade && (
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-[#141514] text-[#A1A1AA] border border-[#262926]">
                          {v.relatedTrade}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-[#71717A] font-mono">
                      <span className="flex items-center gap-1">
                        <Calendar size={11} strokeWidth={1.75} /> {dateStr}
                      </span>
                      <span>·</span>
                      <span className="flex items-center gap-1">
                        <Clock size={11} strokeWidth={1.75} /> {timeStr}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {v.estimatedCost !== undefined && v.estimatedCost !== 0 && (
                      <span className="text-sm font-bold font-mono text-[#f87171]">
                        {formatNetPnl(v.estimatedCost, currency, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteViolation(v.id)}
                      className="p-1 text-[#71717A] hover:text-[#f87171] transition-colors cursor-pointer"
                      title="Delete violation entry"
                    >
                      <Trash2 size={14} strokeWidth={1.75} />
                    </button>
                  </div>
                </div>

                {/* Body: Reason & Lesson */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs">
                  <div className="p-3 rounded-lg bg-[#141514] border border-[#262926] space-y-1">
                    <span className="text-[10px] font-mono font-medium uppercase tracking-wider text-[#71717A] block">
                      Why It Happened
                    </span>
                    <p className="text-[#F4F4F2] leading-relaxed italic">
                      &ldquo;{v.reason}&rdquo;
                    </p>
                  </div>

                  <div className="p-3 rounded-lg bg-[#13261a] border border-[#1e3f2b] space-y-1">
                    <span className="text-[10px] font-mono font-medium uppercase tracking-wider text-[#4ade80] block flex items-center gap-1">
                      <BookOpen size={11} strokeWidth={1.75} /> Rule / Lesson Learned
                    </span>
                    <p className="text-[#F4F4F2] leading-relaxed font-medium">
                      {v.lessonLearned}
                    </p>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Modal / Dialog for recording violation */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.98, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: 8 }}
              className="w-full max-w-lg rounded-2xl border border-[#262926] bg-[#191A19] p-6 space-y-4 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-[#262926] pb-3">
                <div className="flex items-center gap-2">
                  <span className="p-1.5 rounded-lg bg-[#2b1418] text-[#f87171] border border-[#4d2027]">
                    <ShieldAlert size={18} strokeWidth={1.75} />
                  </span>
                  <h3 className="text-base font-bold text-[#F4F4F2]">Record Rule Violation</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="p-1 rounded-lg hover:bg-[#202220] text-[#71717A] hover:text-[#F4F4F2] transition-colors cursor-pointer"
                >
                  <X size={18} strokeWidth={1.75} />
                </button>
              </div>

              <form onSubmit={handleCreateViolation} className="space-y-4 text-xs">
                {/* Violation Type */}
                <div className="space-y-1.5">
                  <label className="font-semibold text-[#F4F4F2]">Violation Type</label>
                  <select
                    value={violationType}
                    onChange={(e) => setViolationType(e.target.value)}
                    className="w-full rounded-xl border border-[#262926] bg-[#141514] p-2.5 text-xs text-[#F4F4F2] focus:outline-hidden focus:border-[#4ade80] transition-colors cursor-pointer"
                  >
                    {PRESET_VIOLATIONS.map((preset) => (
                      <option key={preset} value={preset} className="bg-[#191A19] text-[#F4F4F2]">
                        {preset}
                      </option>
                    ))}
                    <option value="CUSTOM" className="bg-[#191A19] text-[#F4F4F2]">+ Custom Violation...</option>
                  </select>

                  {violationType === "CUSTOM" && (
                    <input
                      type="text"
                      value={customType}
                      onChange={(e) => setCustomType(e.target.value)}
                      placeholder="Describe the broken rule..."
                      className="w-full mt-2 rounded-xl border border-[#262926] bg-[#141514] p-2.5 text-xs text-[#F4F4F2] placeholder:text-[#71717A] focus:outline-hidden focus:border-[#4ade80] transition-colors"
                    />
                  )}
                </div>

                {/* Related Trade & Estimated Cost */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="font-semibold text-[#F4F4F2]">Related Trade / Symbol</label>
                    <input
                      type="text"
                      value={relatedTrade}
                      onChange={(e) => setRelatedTrade(e.target.value)}
                      placeholder="e.g. NIFTY 23500 CE"
                      className="w-full rounded-xl border border-[#262926] bg-[#141514] p-2.5 text-xs text-[#F4F4F2] placeholder:text-[#71717A] focus:outline-hidden focus:border-[#4ade80] transition-colors"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="font-semibold text-[#F4F4F2]">Avoidable Loss Cost ({currency === "INR" ? "₹" : "$"})</label>
                    <input
                      type="number"
                      value={estimatedCost}
                      onChange={(e) => setEstimatedCost(e.target.value)}
                      placeholder="e.g. 2500"
                      className="w-full rounded-xl border border-[#262926] bg-[#141514] p-2.5 text-xs text-[#F4F4F2] placeholder:text-[#71717A] focus:outline-hidden focus:border-[#4ade80] transition-colors font-mono"
                    />
                  </div>
                </div>

                {/* Reason for Violation */}
                <div className="space-y-1.5">
                  <label className="font-semibold text-[#F4F4F2]">Reason for Violation</label>
                  <textarea
                    rows={2}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Why did you break this rule? (e.g. Felt FOMO seeing big green candle, impatience, trying to recoup morning loss)"
                    className="w-full rounded-xl border border-[#262926] bg-[#141514] p-2.5 text-xs text-[#F4F4F2] placeholder:text-[#71717A] focus:outline-hidden focus:border-[#4ade80] transition-colors resize-none leading-relaxed"
                  />
                </div>

                {/* Lesson Learned */}
                <div className="space-y-1.5">
                  <label className="font-semibold text-[#F4F4F2]">Lesson Learned & Corrective Action</label>
                  <textarea
                    rows={2}
                    value={lessonLearned}
                    onChange={(e) => setLessonLearned(e.target.value)}
                    placeholder="What specific rule will you follow next time? (e.g. Mandatory 15m timeout after loss, never enter without confirmation candle)"
                    className="w-full rounded-xl border border-[#262926] bg-[#141514] p-2.5 text-xs text-[#F4F4F2] placeholder:text-[#71717A] focus:outline-hidden focus:border-[#4ade80] transition-colors resize-none leading-relaxed"
                  />
                </div>

                {/* Severity Level Switcher with Spring Physics */}
                <div className="space-y-1.5">
                  <label className="font-semibold text-[#F4F4F2]">Severity Level</label>
                  <div className="flex items-center gap-1 p-1 rounded-xl bg-[#141514] border border-[#262926] relative">
                    {(["HIGH", "MEDIUM", "LOW"] as const).map((sev) => {
                      const isActive = severity === sev;
                      return (
                        <button
                          key={sev}
                          type="button"
                          onClick={() => setSeverity(sev)}
                          className={`relative flex-1 py-1.5 text-xs font-semibold rounded-lg transition-colors duration-150 cursor-pointer select-none ${
                            isActive
                              ? sev === "HIGH"
                                ? "text-[#f87171]"
                                : sev === "MEDIUM"
                                ? "text-[#fbbf24]"
                                : "text-[#F4F4F2]"
                              : "text-[#71717A] hover:text-[#A1A1AA]"
                          }`}
                        >
                          {isActive && (
                            <motion.div
                              layoutId="discipline-violation-modal-severity-pill"
                              className={`absolute inset-0 rounded-lg border ${
                                sev === "HIGH"
                                  ? "bg-[#2b1418] border-[#4d2027]"
                                  : sev === "MEDIUM"
                                  ? "bg-[#291e0f] border-[#4a3518]"
                                  : "bg-[#191A19] border-[#262926]"
                              }`}
                              transition={{ type: "spring", stiffness: 450, damping: 32 }}
                            />
                          )}
                          <span className="relative z-10">{sev}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#262926]">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-[#262926] bg-[#141514] hover:bg-[#202220] hover:border-[#343834] text-[#A1A1AA] hover:text-[#F4F4F2] text-xs font-semibold cursor-pointer transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-[#2b1418] border border-[#4d2027] hover:bg-[#3b1c21] text-[#f87171] text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Save Violation
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
