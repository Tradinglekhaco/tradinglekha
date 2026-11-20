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
  ArrowUpRight,
} from "lucide-react";
import { toast } from "sonner";
import { formatNetPnl } from "@/lib/utils";
import { playSound } from "@/lib/sound";

export interface RuleViolationRecord {
  id: string;
  dateTime: string;
  violationType: string;
  relatedTrade: string;
  tradeId?: string;
  reason: string;
  lessonLearned: string;
  estimatedCost?: number;
  severity: "HIGH" | "MEDIUM" | "LOW";
  source?: "manual" | "trade";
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

const DEFAULT_SAMPLE_VIOLATIONS: RuleViolationRecord[] = [];

interface RuleViolationTrackerProps {
  activeAccountId?: string;
  currency?: "INR" | "USD";
  onViolationAdded?: () => void;
}

const getViolationsKey = (acc: string) => `tradinglekha_rule_violations_${acc || "profile_1"}`;

export function RuleViolationTracker(props: RuleViolationTrackerProps) {
  const {
    activeAccountId,
    currency = "INR",
    onViolationAdded,
  } = props;
  const [activeAcc, setActiveAcc] = useState<string>(activeAccountId || "profile_1");
  const [violations, setViolations] = useState<RuleViolationRecord[]>(DEFAULT_SAMPLE_VIOLATIONS);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [filterType, setFilterType] = useState<string>("ALL");

  useEffect(() => {
    queueMicrotask(() => {
      if (activeAccountId) setActiveAcc(activeAccountId);
    });
  }, [activeAccountId]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const updateAcc = (e: Event) => {
      const customEvent = e as CustomEvent<{ id?: string }>;
      const id = customEvent?.detail?.id || localStorage.getItem("tradinglekha_active_account") || "profile_1";
      setActiveAcc(id);
    };
    queueMicrotask(() => {
      if (!activeAccountId) {
        const stored = localStorage.getItem("tradinglekha_active_account");
        if (stored) setActiveAcc(stored);
      }
    });
    window.addEventListener("accountChanged", updateAcc);
    return () => window.removeEventListener("accountChanged", updateAcc);
  }, [activeAccountId]);

  // Form State
  const [violationType, setViolationType] = useState<string>(PRESET_VIOLATIONS[0]);
  const [customType, setCustomType] = useState<string>("");
  const [relatedTrade, setRelatedTrade] = useState<string>("");
  const [reason, setReason] = useState<string>("");
  const [lessonLearned, setLessonLearned] = useState<string>("");
  const [estimatedCost, setEstimatedCost] = useState<string>("2500");
  const [severity, setSeverity] = useState<"HIGH" | "MEDIUM" | "LOW">("HIGH");

  // Load violations: manual entries from localStorage + verified trade violations from journal
  useEffect(() => {
    let isCancelled = false;

    const loadData = async () => {
      // 1. Load manual violations
      let manualList: RuleViolationRecord[] = [];
      try {
        const scopedKey = getViolationsKey(activeAcc);
        let saved = localStorage.getItem(scopedKey);
        if (!saved && activeAcc === "profile_1") {
          saved = localStorage.getItem("tradinglekha_rule_violations");
        }
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) manualList = parsed;
        }
      } catch {}

      // 2. Fetch trades to extract verified trade violations only:
      // An anomaly is strictly when the user logged plan not followed (followedPlan === false),
      // explicit broken rules, explicit mistakes, or a losing casualty where rules were broken.
      const tradeViolations: RuleViolationRecord[] = [];
      try {
        const res = await fetch(`/api/trades?account=${activeAcc}`);
        if (res.ok) {
          const data = await res.json();
          const tradesList: Array<{
            id?: string;
            symbol?: string;
            side?: string;
            realizedPnl?: number;
            pnl?: number;
            mistakes?: string[];
            brokenRuleIds?: string[];
            followedPlan?: boolean;
            psychology?: { followedPlan?: boolean };
            emotion?: string;
            openedAt?: string;
            closedAt?: string;
            createdAt?: string;
            notes?: string;
            comment?: string;
            entryReason?: string;
            exitReason?: string;
            lessonLearned?: string;
            [key: string]: unknown;
          }> = Array.isArray(data) ? data : data.trades || [];
          
          tradesList.forEach((t) => {
            const pnl = Number(t.realizedPnl ?? t.pnl ?? 0);
            const hasExplicitMistake = Array.isArray(t.mistakes) && t.mistakes.length > 0;
            const hasBrokenRules = Array.isArray(t.brokenRuleIds) && t.brokenRuleIds.length > 0;
            const planBroken = t.followedPlan === false || (t.psychology && t.psychology.followedPlan === false);
            const isNegativeEmotion = t.emotion && /FOMO|REVENGE|ANGRY|FEAR|GREED|TILT/i.test(String(t.emotion));

            if (planBroken || hasBrokenRules || hasExplicitMistake || (pnl < 0 && isNegativeEmotion)) {
              let vType = "Rule Breach / Plan Deviation";
              if (planBroken) vType = "Plan Not Followed";
              else if (hasBrokenRules && t.brokenRuleIds) vType = `${t.brokenRuleIds.length} Rule(s) Broken`;
              else if (hasExplicitMistake && t.mistakes) vType = t.mistakes[0] || "Mistake Logged";
              else if (isNegativeEmotion) vType = `${t.emotion} Emotion on Loss`;

              tradeViolations.push({
                id: `trade-viol-${t.id}`,
                tradeId: t.id,
                dateTime: t.closedAt || t.openedAt || new Date().toISOString(),
                violationType: vType,
                relatedTrade: `${t.symbol} (${(t.side || "TRADE").toUpperCase()})`,
                reason: t.exitReason || t.notes || (pnl < 0 ? `Losing trade with plan deviation (${pnl < 0 ? '-' : ''}${currency === 'USD' ? '$' : '₹'}${Math.abs(pnl).toFixed(2)})` : "Checklist criteria not followed."),
                lessonLearned: t.lessonLearned || "Honor pre-trade entry rules and execution criteria.",
                estimatedCost: pnl < 0 ? pnl : 0,
                severity: pnl < 0 ? "HIGH" : "MEDIUM",
                source: "trade",
              });
            }
          });
        }
      } catch (e) {
        console.error("Failed to fetch trade violations", e);
      }

      if (!isCancelled) {
        const combined = [...manualList];
        tradeViolations.forEach((tv) => {
          if (!combined.some((c) => c.tradeId === tv.tradeId)) {
            combined.push(tv);
          }
        });
        combined.sort((a, b) => new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime());
        setViolations(combined);
      }
    };

    loadData();
    return () => {
      isCancelled = true;
    };
  }, [activeAcc, currency]);

  const saveViolations = (list: RuleViolationRecord[]) => {
    setViolations(list);
    if (typeof window !== "undefined") {
      const scopedKey = getViolationsKey(activeAcc);
      localStorage.setItem(scopedKey, JSON.stringify(list));
      if (activeAcc === "profile_1") {
        localStorage.setItem("tradinglekha_rule_violations", JSON.stringify(list));
      }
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
      <div className="p-6 rounded-2xl border border-border bg-card shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                <ShieldAlert size={18} strokeWidth={1.75} />
              </span>
              <span className="text-xs font-mono font-medium uppercase tracking-wider text-muted-foreground">
                Discipline Mistake Tracker
              </span>
            </div>
            <h3 className="text-xl font-bold text-foreground tracking-tight">
              Rule Violation & Mistake Logger
            </h3>
            <p className="text-xs text-muted-foreground">
              Document rule breaches, calculate avoidable financial drag, and institutionalize corrective habits to permanently eliminate recurring execution errors.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              playSound("click");
              setIsModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-700 dark:text-rose-400 border border-rose-500/20 font-bold active:scale-95 text-xs transition-all cursor-pointer self-start sm:self-auto shadow-2xs"
          >
            <Plus size={15} strokeWidth={2} />
            <span>Record Rule Violation</span>
          </button>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-secondary/50 border border-border shadow-2xs">
            <span className="text-[11px] font-mono text-muted-foreground block mb-1">Total Violations Logged</span>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold font-mono text-foreground">{violations.length}</span>
              <span className="text-xs text-muted-foreground">breaches recorded</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-secondary/50 border border-border shadow-2xs">
            <span className="text-[11px] font-mono text-muted-foreground block mb-1">Financial Leak (Cost of Mistakes)</span>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold font-mono text-rose-600 dark:text-rose-400">
                {formatNetPnl(totalCost, currency, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
              </span>
              <span className="text-xs text-muted-foreground">avoidable loss</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-secondary/50 border border-border shadow-2xs">
            <span className="text-[11px] font-mono text-muted-foreground block mb-1">Top Recurring Violation</span>
            <div className="text-xs font-semibold text-foreground truncate mt-1">
              {violations[0]?.violationType || "None logged yet"}
            </div>
          </div>
        </div>
      </div>

      {/* Filter Tabs with Magnetic Switcher */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-secondary/60 border border-border text-xs relative shrink-0">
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
                  isActive ? "text-foreground font-bold" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="discipline-violation-filter-magnetic-pill"
                    className="absolute inset-0 bg-card rounded-lg shadow-2xs border border-border"
                    transition={{ type: "spring", stiffness: 450, damping: 32 }}
                  />
                )}
                <span className="relative z-10">{f.label}</span>
              </button>
            );
          })}
        </div>
        <span className="text-xs font-mono text-muted-foreground">
          Showing {filteredViolations.length} records
        </span>
      </div>

      {/* Violation Feed Cards */}
      <div className="space-y-3">
        {filteredViolations.length === 0 ? (
          <div className="p-12 text-center rounded-xl border border-dashed border-border bg-secondary/20 space-y-2">
            <CheckCircle2 size={32} strokeWidth={1.75} className="mx-auto text-emerald-500 dark:text-emerald-400" />
            <h4 className="text-sm font-semibold text-foreground">Zero Violations Found</h4>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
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
                className="p-5 rounded-xl border border-border bg-card shadow-xs hover:border-foreground/20 transition-all space-y-3 group"
              >
                {/* Header Row */}
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-sm text-foreground">
                        {v.violationType}
                      </span>
                      <span
                        className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full border ${
                          v.severity === "HIGH"
                            ? "bg-rose-500/10 border-rose-500/20 text-rose-700 dark:text-rose-400"
                            : v.severity === "MEDIUM"
                            ? "bg-amber-500/10 border-amber-500/20 text-amber-800 dark:text-amber-300"
                            : "bg-secondary/70 border-border text-muted-foreground"
                        }`}
                      >
                        {v.severity} SEVERITY
                      </span>
                      {v.relatedTrade && (
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-secondary/60 text-muted-foreground border border-border">
                          {v.relatedTrade}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-muted-foreground font-mono">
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
                    {v.tradeId && (
                      <a
                        href={`/dashboard/journal?trade=${v.tradeId}&tradeId=${v.tradeId}&search=${encodeURIComponent(v.relatedTrade.split(" ")[0])}`}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 hover:text-emerald-500 bg-emerald-500/10 hover:bg-emerald-500/20 px-2.5 py-1 rounded-lg border border-emerald-500/20 transition-all cursor-pointer shadow-2xs"
                        title="Open trade in journal"
                      >
                        <span>Go to trade</span>
                        <ArrowUpRight size={12} strokeWidth={2} />
                      </a>
                    )}
                    {v.estimatedCost !== undefined && v.estimatedCost !== 0 && (
                      <span className="text-sm font-bold font-mono text-rose-600 dark:text-rose-400">
                        {formatNetPnl(v.estimatedCost, currency, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                      </span>
                    )}
                    {v.source !== "trade" && (
                      <button
                        type="button"
                        onClick={() => handleDeleteViolation(v.id)}
                        className="p-1 text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                        title="Delete violation entry"
                      >
                        <Trash2 size={14} strokeWidth={1.75} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Body: Reason & Lesson */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs">
                  <div className="p-3 rounded-lg bg-secondary/50 border border-border/50 text-foreground italic space-y-1">
                    <span className="text-[10px] font-mono font-medium uppercase tracking-wider text-muted-foreground block not-italic">
                      Why It Happened
                    </span>
                    <p className="text-foreground leading-relaxed italic">
                      &ldquo;{v.reason}&rdquo;
                    </p>
                  </div>

                  <div className="p-3 rounded-lg bg-emerald-500/[0.06] dark:bg-emerald-950/20 border border-emerald-500/20 text-emerald-900 dark:text-emerald-300 font-medium space-y-1">
                    <span className="text-[10px] font-mono font-medium uppercase tracking-wider text-emerald-700 dark:text-emerald-400 block flex items-center gap-1 font-mono">
                      <BookOpen size={11} strokeWidth={1.75} /> Rule / Lesson Learned
                    </span>
                    <p className="text-emerald-950 dark:text-emerald-200 leading-relaxed font-medium">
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
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 dark:bg-black/80 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ type: "spring", stiffness: 380, damping: 28 }}
              className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div className="flex items-center gap-2">
                  <span className="p-1.5 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                    <ShieldAlert size={18} strokeWidth={1.75} />
                  </span>
                  <h3 className="text-base font-bold text-foreground">Record Rule Violation</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="p-1 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                >
                  <X size={18} strokeWidth={1.75} />
                </button>
              </div>

              <form onSubmit={handleCreateViolation} className="space-y-4 text-xs">
                {/* Violation Type */}
                <div className="space-y-1.5">
                  <label className="font-semibold text-foreground">Violation Type</label>
                  <select
                    value={violationType}
                    onChange={(e) => setViolationType(e.target.value)}
                    className="w-full rounded-xl border border-border bg-background p-2.5 text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-colors cursor-pointer"
                  >
                    {PRESET_VIOLATIONS.map((preset) => (
                      <option key={preset} value={preset} className="bg-card text-foreground">
                        {preset}
                      </option>
                    ))}
                    <option value="CUSTOM" className="bg-card text-foreground">+ Custom Violation...</option>
                  </select>

                  {violationType === "CUSTOM" && (
                    <input
                      type="text"
                      value={customType}
                      onChange={(e) => setCustomType(e.target.value)}
                      placeholder="Describe the broken rule..."
                      className="w-full mt-2 rounded-xl border border-border bg-background p-2.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-colors"
                    />
                  )}
                </div>

                {/* Related Trade & Estimated Cost */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="font-semibold text-foreground">Related Trade / Symbol</label>
                    <input
                      type="text"
                      value={relatedTrade}
                      onChange={(e) => setRelatedTrade(e.target.value)}
                      placeholder="e.g. NIFTY 23500 CE"
                      className="w-full rounded-xl border border-border bg-background p-2.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-colors"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="font-semibold text-foreground">Avoidable Loss Cost ({currency === "INR" ? "₹" : "$"})</label>
                    <input
                      type="number"
                      value={estimatedCost}
                      onChange={(e) => setEstimatedCost(e.target.value)}
                      placeholder="e.g. 2500"
                      className="w-full rounded-xl border border-border bg-background p-2.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-colors font-mono"
                    />
                  </div>
                </div>

                {/* Reason for Violation */}
                <div className="space-y-1.5">
                  <label className="font-semibold text-foreground">Reason for Violation</label>
                  <textarea
                    rows={2}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Why did you break this rule? (e.g. Felt FOMO seeing big green candle, impatience, trying to recoup morning loss)"
                    className="w-full rounded-xl border border-border bg-background p-2.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-colors resize-none leading-relaxed"
                  />
                </div>

                {/* Lesson Learned */}
                <div className="space-y-1.5">
                  <label className="font-semibold text-foreground">Lesson Learned & Corrective Action</label>
                  <textarea
                    rows={2}
                    value={lessonLearned}
                    onChange={(e) => setLessonLearned(e.target.value)}
                    placeholder="What specific rule will you follow next time? (e.g. Mandatory 15m timeout after loss, never enter without confirmation candle)"
                    className="w-full rounded-xl border border-border bg-background p-2.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-colors resize-none leading-relaxed"
                  />
                </div>

                {/* Severity Level Switcher with Spring Physics */}
                <div className="space-y-1.5">
                  <label className="font-semibold text-foreground">Severity Level</label>
                  <div className="flex items-center gap-1 p-1 rounded-xl bg-secondary/60 border border-border relative">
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
                                ? "text-rose-600 dark:text-rose-400 font-bold"
                                : sev === "MEDIUM"
                                ? "text-amber-700 dark:text-amber-300 font-bold"
                                : "text-foreground font-bold"
                              : "text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          {isActive && (
                            <motion.div
                              layoutId="discipline-violation-modal-severity-pill"
                              className={`absolute inset-0 rounded-lg border ${
                                sev === "HIGH"
                                  ? "bg-rose-500/10 border-rose-500/30"
                                  : sev === "MEDIUM"
                                  ? "bg-amber-500/10 border-amber-500/30"
                                  : "bg-card border-border shadow-2xs"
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

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-border bg-secondary/60 hover:bg-secondary text-muted-foreground hover:text-foreground text-xs font-semibold cursor-pointer transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold shadow-xs active:scale-95 transition-all cursor-pointer"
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
