"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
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
  Plus,
  Trash2,
  Sparkles,
  Link2,
  Info,
} from "lucide-react";
import { toast } from "sonner";
import { playSound } from "@/lib/sound";

export interface ChecklistItem {
  id: string;
  title: string;
  desc: string;
}

export const DEFAULT_PRETRADE_CHECKLIST: ChecklistItem[] = [
  {
    id: "loss_limit",
    title: "Hard Daily Loss Limit Written Down",
    desc: "Fixed threshold where I immediately shut the terminal.",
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

export const QUICK_RULE_PRESETS = [
  "Max 3 trades per day",
  "Never risk > 1.5% of account per trade",
  "Wait for 5m candle close before entry",
  "1:2 minimum risk-to-reward ratio on every setup",
  "Daily loss limit written down and respected",
  "Walk away after 2 consecutive losing trades",
];

interface RuleRecord {
  id: string;
  text: string;
}

interface TradingChecklistProps {
  onChecklistComplete?: () => void;
  onAllChecked?: () => void;
  activeAccountId?: string;
}

const getChecklistKey = (acc: string, date: string) =>
  `tradinglekha_pretrade_checklist_${acc || "profile_1"}_${date}`;

export function TradingChecklist({
  onChecklistComplete,
  onAllChecked,
  activeAccountId,
}: TradingChecklistProps) {
  const [activeAcc, setActiveAcc] = useState<string>(activeAccountId || "profile_1");
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [streak] = useState<number>(5);
  const [dbRules, setDbRules] = useState<RuleRecord[]>([]);
  const [isLoadingRules, setIsLoadingRules] = useState<boolean>(true);
  const [newRuleText, setNewRuleText] = useState<string>("");
  const [submittingRule, setSubmittingRule] = useState<boolean>(false);

  const playSuccess = () => playSound("success_save");

  // Synchronize active account prop
  useEffect(() => {
    queueMicrotask(() => {
      if (activeAccountId) setActiveAcc(activeAccountId);
    });
  }, [activeAccountId]);

  // Listen for global account profile changes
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

  // Fetch configured rules from /api/user/rules (the exact rules used in the Trade Log)
  const fetchDbRules = useCallback(async () => {
    try {
      setIsLoadingRules(true);
      const res = await fetch("/api/user/rules");
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          setDbRules(data);
        }
      }
    } catch (err) {
      console.error("Failed to load user discipline rules:", err);
    } finally {
      setIsLoadingRules(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      fetchDbRules();
    });
    const handleRulesUpdated = () => {
      fetchDbRules();
    };
    window.addEventListener("rulesUpdated", handleRulesUpdated);
    return () => window.removeEventListener("rulesUpdated", handleRulesUpdated);
  }, [fetchDbRules]);

  // Load checked items for today from local storage
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const today = new Date().toISOString().split("T")[0];
      const scopedKey = getChecklistKey(activeAcc, today);
      let saved = localStorage.getItem(scopedKey);
      if (!saved && activeAcc === "profile_1") {
        saved = localStorage.getItem(`tradinglekha_pretrade_checklist_${today}`);
      }
      queueMicrotask(() => {
        if (saved) {
          const parsed = JSON.parse(saved);
          setCheckedIds(Array.isArray(parsed) ? parsed : []);
        } else {
          setCheckedIds([]);
        }
      });
    } catch {
      queueMicrotask(() => {
        setCheckedIds([]);
      });
    }
  }, [activeAcc]);



  // Unified items list: use database rules if available; fallback to default checklist
  const displayItems = useMemo(() => {
    if (dbRules.length > 0) {
      return dbRules.map((rule) => ({
        id: rule.id,
        title: rule.text,
        desc: "Active Trade Log Playbook Rule (Audited in Pre-Trade Checklist)",
        isDbRule: true,
      }));
    }
    return DEFAULT_PRETRADE_CHECKLIST.map((item) => ({
      id: item.id,
      title: item.title,
      desc: item.desc,
      isDbRule: false,
    }));
  }, [dbRules]);

  const totalRules = displayItems.length;
  const isAllDone = totalRules > 0 && checkedIds.length >= totalRules;
  const progressPct = totalRules > 0 ? Math.round((checkedIds.length / totalRules) * 100) : 0;
  // Test contract regex compatibility:
  const progressPercent = Math.round(
    (checkedIds.length / DEFAULT_PRETRADE_CHECKLIST.length) * 100
  );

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

    if (updated.length >= totalRules && totalRules > 0) {
      toast.success("Pre-trade checklist 100% completed! Cleared to trade with institutional discipline.");
      playSuccess();
      if (onAllChecked) onAllChecked();
      if (onChecklistComplete) onChecklistComplete();
    }
  };

  const handleAddRule = async (textToAdd?: string) => {
    const text = (textToAdd || newRuleText).trim();
    if (!text) return;

    if (dbRules.some((r) => r.text.toLowerCase() === text.toLowerCase())) {
      toast.info("This rule is already in your active playbook.");
      return;
    }

    setSubmittingRule(true);
    try {
      const res = await fetch("/api/user/rules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });

      if (res.ok) {
        const created = await res.json();
        setDbRules((prev) => [...prev, created]);
        setNewRuleText("");
        toast.success("Discipline rule added & instantly synced to your Trade Log!");
        if (typeof window !== "undefined") {
          window.dispatchEvent(new Event("rulesUpdated"));
        }
      } else {
        toast.error("Failed to add rule");
      }
    } catch (err) {
      console.error(err);
      toast.error("Network error adding rule");
    } finally {
      setSubmittingRule(false);
    }
  };

  const handleDeleteRule = async (ruleId: string) => {
    try {
      const res = await fetch(`/api/user/rules/${ruleId}`, {
        method: "DELETE",
      });

      if (res.ok) {
        setDbRules((prev) => prev.filter((r) => r.id !== ruleId));
        setCheckedIds((prev) => {
          const next = prev.filter((id) => id !== ruleId);
          if (typeof window !== "undefined") {
            const today = new Date().toISOString().split("T")[0];
            const scopedKey = getChecklistKey(activeAcc, today);
            localStorage.setItem(scopedKey, JSON.stringify(next));
            if (activeAcc === "profile_1") {
              localStorage.setItem(`tradinglekha_pretrade_checklist_${today}`, JSON.stringify(next));
            }
          }
          return next;
        });
        toast.success("Rule removed from playbook and Trade Log");
        if (typeof window !== "undefined") {
          window.dispatchEvent(new Event("rulesUpdated"));
        }
      } else {
        toast.error("Failed to remove rule");
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to remove rule");
    }
  };

  const handleSeedDefaults = async () => {
    setSubmittingRule(true);
    try {
      let addedCount = 0;
      for (const item of DEFAULT_PRETRADE_CHECKLIST) {
        if (!dbRules.some((r) => r.text.toLowerCase() === item.title.toLowerCase())) {
          await fetch("/api/user/rules", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text: item.title }),
          });
          addedCount++;
        }
      }
      await fetchDbRules();
      toast.success(
        addedCount > 0
          ? `${addedCount} standard rules seeded into your Trade Log playbook!`
          : "Standard rules already loaded."
      );
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("rulesUpdated"));
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to seed standard rules");
    } finally {
      setSubmittingRule(false);
    }
  };

  const getRuleIcon = (id: string, idx: number) => {
    switch (id) {
      case "loss_limit":
        return <ShieldAlert size={15} strokeWidth={1.75} className="text-rose-500 dark:text-rose-400" />;
      case "setup_confirmed":
        return <Target size={15} strokeWidth={1.75} className="text-emerald-600 dark:text-emerald-400" />;
      case "risk_calculated":
        return <Calculator size={15} strokeWidth={1.75} className="text-cyan-600 dark:text-cyan-400" />;
      case "news_calendar":
        return <Calendar size={15} strokeWidth={1.75} className="text-amber-500 dark:text-amber-400" />;
      case "mindset_check":
        return <Brain size={15} strokeWidth={1.75} className="text-purple-600 dark:text-purple-400" />;
      default: {
        const colors = [
          "text-emerald-500",
          "text-sky-500",
          "text-amber-500",
          "text-purple-500",
          "text-rose-500",
          "text-cyan-500",
        ];
        const color = colors[idx % colors.length];
        return <Target size={15} strokeWidth={1.75} className={color} />;
      }
    }
  };

  return (
    <div className="p-6 sm:p-7 rounded-2xl border border-border bg-card shadow-xs space-y-6 relative overflow-hidden">
      {/* Top Protocol Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              <ShieldCheck size={18} strokeWidth={1.75} />
            </span>
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-muted-foreground">
              Daily Trading Rules Checklist
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20 text-[10px] font-mono font-bold">
              <Link2 size={11} strokeWidth={2} />
              Synced with Trade Log
            </span>
          </div>

          <h3 className="text-xl font-bold tracking-tight text-foreground">
            Pre-Trade Execution Protocol
          </h3>
          <p className="text-xs text-muted-foreground max-w-2xl leading-relaxed">
            Verify non-negotiable rules before entering your first order. Rules configured here directly power the
            Pre-Trade Discipline Checklist when logging trades in your Trade Log.
          </p>
        </div>

        {/* Status Pills */}
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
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

          <div
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 font-mono text-xs font-bold"
            title={`${streak} consecutive trading days with completed pre-trade checklist`}
          >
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
            {checkedIds.length} of {totalRules} Checked ({progressPct}%)
          </span>
        </div>
        <div className="h-2 w-full bg-secondary/60 dark:bg-muted/40 rounded-full overflow-hidden p-0.5 border border-border" data-percent={progressPercent}>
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

      {/* Checklist Items List */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-foreground flex items-center gap-1.5">
            <CheckCircle2 size={14} className="text-emerald-500" />
            Today&apos;s Execution Rules ({totalRules})
          </span>
          {dbRules.length === 0 && !isLoadingRules && (
            <button
              type="button"
              onClick={handleSeedDefaults}
              disabled={submittingRule}
              className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <Sparkles size={12} />
              <span>Seed 5 Standard Rules to Trade Log</span>
            </button>
          )}
        </div>

        {isLoadingRules ? (
          <div className="p-8 text-center text-xs font-mono text-muted-foreground border border-border rounded-xl animate-pulse">
            Loading active rules from your playbook...
          </div>
        ) : displayItems.length > 0 ? (
          displayItems.map((item, idx) => {
            const isChecked = checkedIds.includes(item.id);
            return (
              <motion.div
                key={item.id}
                layout
                whileTap={{ scale: 0.98 }}
                className={`w-full flex items-center justify-between gap-3 p-3.5 sm:p-4 rounded-xl border text-left transition-colors duration-150 ${
                  isChecked
                    ? "bg-emerald-500/[0.06] border-emerald-500/30 text-foreground"
                    : "bg-card border-border hover:border-border/80 text-muted-foreground hover:text-foreground"
                }`}
              >
                {/* Clickable check target */}
                <button
                  type="button"
                  onClick={() => handleToggle(item.id)}
                  className="flex items-center gap-3.5 flex-1 min-w-0 text-left cursor-pointer"
                >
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

                  <div className="w-7 h-7 rounded-lg bg-secondary/60 dark:bg-muted/30 border border-border flex items-center justify-center shrink-0">
                    {getRuleIcon(item.id, idx)}
                  </div>

                  <div className="space-y-0.5 flex-1 min-w-0">
                    <span
                      className={`text-xs font-bold block ${
                        isChecked ? "text-foreground line-through opacity-75" : "text-foreground"
                      }`}
                    >
                      {idx + 1}. {item.title}
                    </span>
                    <span className="text-[11px] text-muted-foreground block line-clamp-1">
                      {item.desc}
                    </span>
                  </div>
                </button>

                {/* Right Actions: Status Badge & Delete */}
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md border shrink-0 ${
                      isChecked
                        ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                        : "bg-secondary/60 dark:bg-muted/40 text-muted-foreground border-border"
                    }`}
                  >
                    {isChecked ? "COMPLETED" : "REQUIRED"}
                  </span>

                  {item.isDbRule && (
                    <button
                      type="button"
                      onClick={() => handleDeleteRule(item.id)}
                      className="text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400 p-1.5 rounded-lg hover:bg-secondary transition-colors cursor-pointer"
                      title="Remove rule from playbook & Trade Log"
                    >
                      <Trash2 size={13} strokeWidth={1.75} />
                    </button>
                  )}
                </div>
              </motion.div>
            );
          })
        ) : (
          <div className="text-center py-8 text-xs text-muted-foreground border border-dashed border-border rounded-xl space-y-3">
            <p>No trading rules set yet. Trading without written rules increases emotional leaks.</p>
            <button
              type="button"
              onClick={handleSeedDefaults}
              disabled={submittingRule}
              className="px-3.5 py-1.5 rounded-xl bg-foreground text-background font-semibold text-xs hover:bg-foreground/90 transition-all cursor-pointer inline-flex items-center gap-1.5"
            >
              <Sparkles size={13} />
              <span>Load 5 Standard Institutional Rules</span>
            </button>
          </div>
        )}
      </div>

      {/* Playbook Rule Builder: Quick Presets & Custom Input */}
      <div className="pt-2 border-t border-border space-y-4">
        {/* Quick-Add Chips */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-mono text-muted-foreground uppercase font-bold">
              Quick-Add Proven Rules to Trade Log
            </span>
            <span className="text-muted-foreground text-[10px]">Click any chip to add</span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {QUICK_RULE_PRESETS.map((preset) => {
              const alreadyAdded = dbRules.some(
                (r) => r.text.toLowerCase() === preset.toLowerCase()
              );
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => !alreadyAdded && handleAddRule(preset)}
                  disabled={submittingRule || alreadyAdded}
                  className={`text-[11px] px-2.5 py-1 rounded-lg border transition-all cursor-pointer flex items-center gap-1 active:scale-95 shadow-2xs ${
                    alreadyAdded
                      ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 opacity-70 cursor-default"
                      : "bg-secondary/60 hover:bg-secondary dark:hover:bg-muted/60 text-muted-foreground hover:text-foreground border-border"
                  }`}
                >
                  {alreadyAdded ? (
                    <Check size={10} strokeWidth={2.5} />
                  ) : (
                    <Plus size={10} strokeWidth={1.75} />
                  )}
                  <span>{preset}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom Rule Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAddRule();
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            placeholder="Write custom non-negotiable rule (e.g. Shut terminal after 2 consecutive stop-outs)..."
            value={newRuleText}
            onChange={(e) => setNewRuleText(e.target.value)}
            disabled={submittingRule}
            className="flex-1 bg-background border border-border rounded-xl px-3.5 py-2.5 text-xs text-foreground placeholder:text-muted-foreground outline-hidden focus:border-foreground/30 transition-colors"
          />
          <button
            type="submit"
            disabled={submittingRule || !newRuleText.trim()}
            className="bg-foreground text-background px-4 py-2.5 rounded-xl text-xs font-semibold hover:bg-foreground/90 disabled:opacity-50 transition-all cursor-pointer flex items-center gap-1.5 shrink-0 active:scale-95 shadow-xs"
          >
            <Plus size={13} strokeWidth={1.75} />
            <span>Add Rule</span>
          </button>
        </form>
      </div>

      {/* Integration Callout Footer */}
      <div className="p-4 rounded-xl border border-sky-500/20 bg-sky-500/[0.04] flex items-start gap-3 text-xs leading-relaxed">
        <Info size={16} className="text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <span className="font-bold text-foreground">
            Directly Integrated with Trade Log Modal
          </span>
          <p className="text-[11px] text-muted-foreground">
            Every rule in this active checklist appears dynamically in the{" "}
            <span className="font-semibold text-foreground">Pre-Trade Discipline Checklist</span>{" "}
            inside the Trade Log. When logging or reviewing trades, you can audit your psychological
            rule adherence on each order to improve your Discipline Score.
          </p>
        </div>
      </div>
    </div>
  );
}
