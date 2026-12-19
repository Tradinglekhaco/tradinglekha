"use client";

import React, { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AnimatedCounter } from "@/components/ui/animated-counter";
import {
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CheckCircle2,
  Sliders,
  DollarSign,
  Minus,
  Plus,
  ArrowRight,
  ShieldAlert,
  Zap,
  Clock,
  Scale,
  Target,
  Sparkles,
  ChevronRight,
  ChevronDown,
  Flame,
  Check,
  ShieldCheck,
  Activity,
  Award,
  Trash2,
  ListChecks,
  Lock,
  XCircle,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  Cell,
  CartesianGrid,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
} from "recharts";
import { analyzeBehavioralHabits } from "@/lib/behavioral-audit";
import { analyzeTrades } from "@/lib/lekha-insights/engine";
import { toTradeInput } from "@/lib/lekha-insights/adapter";
import { LazyViewportSection } from "@/components/ui/lazy-viewport-section";

interface TabHabitsProps {
  trades: any[];
  currencySymbol: string;
  hidePnl: boolean;
  formatMoney: (val: number) => string;
  isPro?: boolean;
}

export function TabHabits({
  trades,
  currencySymbol,
  hidePnl,
  formatMoney,
  isPro = true,
}: TabHabitsProps) {
  const displayMoney = (val: number) => (hidePnl ? "••••••" : formatMoney(val));

  // LekhaAlert Audit Date Scope (Today, 3D, 7D, 1M, All, Custom)
  const [auditScope, setAuditScope] = useState<"1d" | "3d" | "7d" | "30d" | "all" | "custom">("30d");
  const [customFrom, setCustomFrom] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return d.toISOString().slice(0, 10);
  });
  const [customTo, setCustomTo] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [showAllMistakes, setShowAllMistakes] = useState(false);
  const [expandedAuditKeys, setExpandedAuditKeys] = useState<Record<string, boolean>>({});
  const toggleAuditKey = (key: string) =>
    setExpandedAuditKeys((prev) => ({ ...prev, [key]: !prev[key] }));

  // Pre-Trade Discipline Checklist state (Pro & Premium)
  const [checklistRules, setChecklistRules] = useState<Array<{ id: string; text: string }>>([]);
  const [newChecklistRule, setNewChecklistRule] = useState("");
  const [isSavingRule, setIsSavingRule] = useState(false);
  const [tickedRuleIds, setTickedRuleIds] = useState<string[]>([]);
  const [showAllChecklist, setShowAllChecklist] = useState(false);

  useEffect(() => {
    if (!isPro) return;
    const todayKey = new Date().toISOString().slice(0, 10);
    const storageKey = `tradinglekha_analytics_pretrade_ticks_${todayKey}`;
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setTickedRuleIds(parsed);
      }
    } catch {}

    const loadRules = () => {
      fetch("/api/user/rules")
        .then((r) => (r.ok ? r.json() : []))
        .then((data) => {
          if (Array.isArray(data)) setChecklistRules(data);
        })
        .catch(() => {});
    };
    loadRules();
    window.addEventListener("rulesUpdated", loadRules);
    return () => window.removeEventListener("rulesUpdated", loadRules);
  }, [isPro]);

  const toggleChecklistTick = (ruleId: string) => {
    const todayKey = new Date().toISOString().slice(0, 10);
    const storageKey = `tradinglekha_analytics_pretrade_ticks_${todayKey}`;
    setTickedRuleIds((prev) => {
      const next = prev.includes(ruleId) ? prev.filter((id) => id !== ruleId) : [...prev, ruleId];
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const handleAddChecklistRule = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newChecklistRule.trim();
    if (!trimmed || isSavingRule) return;
    setIsSavingRule(true);
    try {
      const res = await fetch("/api/user/rules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: trimmed }),
      });
      if (res.ok) {
        const created = await res.json();
        setChecklistRules((prev) => [...prev, created]);
        setNewChecklistRule("");
        window.dispatchEvent(new Event("rulesUpdated"));
      }
    } finally {
      setIsSavingRule(false);
    }
  };

  const handleDeleteChecklistRule = async (ruleId: string) => {
    setChecklistRules((prev) => prev.filter((r) => r.id !== ruleId));
    setTickedRuleIds((prev) => prev.filter((id) => id !== ruleId));
    try {
      await fetch(`/api/user/rules/${ruleId}`, { method: "DELETE" });
      window.dispatchEvent(new Event("rulesUpdated"));
    } catch {}
  };

  const checklistStats = useMemo(() => {
    const total = trades.length;
    if (total === 0) {
      return {
        total: 0,
        compliantCount: 0,
        brokenCount: 0,
        complianceRate: 0,
        compliantWinRate: 0,
        brokenWinRate: 0,
        compliantPnl: 0,
        brokenPnl: 0,
        brokenRuleCounts: [] as Array<{ id: string; text: string; count: number }>,
      };
    }
    const compliant = trades.filter(
      (t) =>
        t.followedPlan !== false &&
        t.psychology?.followedPlan !== false &&
        (!Array.isArray(t.brokenRuleIds) || t.brokenRuleIds.length === 0)
    );
    const broken = trades.filter(
      (t) =>
        t.followedPlan === false ||
        t.psychology?.followedPlan === false ||
        (Array.isArray(t.brokenRuleIds) && t.brokenRuleIds.length > 0)
    );
    const cWins = compliant.filter((t) => (t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0) > 0).length;
    const bWins = broken.filter((t) => (t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0) > 0).length;
    const compliantPnl = compliant.reduce((s, t) => s + (t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0), 0);
    const brokenPnl = broken.reduce((s, t) => s + (t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0), 0);

    const ruleCountMap: Record<string, number> = {};
    for (const t of trades) {
      if (Array.isArray(t.brokenRuleIds)) {
        for (const rid of t.brokenRuleIds) {
          ruleCountMap[rid] = (ruleCountMap[rid] || 0) + 1;
        }
      }
    }
    const brokenRuleCounts = Object.entries(ruleCountMap)
      .map(([id, count]) => ({
        id,
        text: checklistRules.find((r) => r.id === id)?.text || "Custom Rule",
        count,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 4);

    return {
      total,
      compliantCount: compliant.length,
      brokenCount: broken.length,
      complianceRate: Math.round((compliant.length / total) * 100),
      compliantWinRate: compliant.length > 0 ? Math.round((cWins / compliant.length) * 100) : 0,
      brokenWinRate: broken.length > 0 ? Math.round((bWins / broken.length) * 100) : 0,
      compliantPnl,
      brokenPnl,
      brokenRuleCounts,
    };
  }, [trades, checklistRules]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const scopeParam = params.get("scope");
      if (
        scopeParam === "1d" ||
        scopeParam === "3d" ||
        scopeParam === "7d" ||
        scopeParam === "30d" ||
        scopeParam === "all" ||
        scopeParam === "custom"
      ) {
        setAuditScope(scopeParam);
      }
      const sectionParam = params.get("section");
      if (sectionParam === "behavioral-audit" || scopeParam === "last10") {
        setTimeout(() => {
          document.getElementById("automated-behavioral-audit")?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        }, 260);
      }
    }
  }, []);

  const scopedTrades = useMemo(() => {
    if (auditScope === "all") return trades;
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

    let startMs = 0;
    let endMs = endOfToday.getTime();

    if (auditScope === "1d") {
      startMs = startOfToday.getTime();
    } else if (auditScope === "3d") {
      const d = new Date(startOfToday);
      d.setDate(d.getDate() - 2);
      startMs = d.getTime();
    } else if (auditScope === "7d") {
      const d = new Date(startOfToday);
      d.setDate(d.getDate() - 6);
      startMs = d.getTime();
    } else if (auditScope === "30d") {
      const d = new Date(startOfToday);
      d.setDate(d.getDate() - 29);
      startMs = d.getTime();
    } else if (auditScope === "custom") {
      if (customFrom) {
        const [y, m, day] = customFrom.split("-").map(Number);
        if (y && m && day) startMs = new Date(y, m - 1, day, 0, 0, 0, 0).getTime();
      }
      if (customTo) {
        const [y, m, day] = customTo.split("-").map(Number);
        if (y && m && day) endMs = new Date(y, m - 1, day, 23, 59, 59, 999).getTime();
      }
    }

    return trades.filter((t: any) => {
      const raw = t?.openedAt || t?.entryTime || t?.createdAt;
      if (!raw) return false;
      const ms = new Date(raw).getTime();
      return Number.isFinite(ms) && ms >= startMs && ms <= endMs;
    });
  }, [trades, auditScope, customFrom, customTo]);

  const isIndian = currencySymbol.includes("₹") || currencySymbol.toLowerCase().includes("inr");
  const auditResult = useMemo(() => {
    return analyzeBehavioralHabits(scopedTrades, isIndian ? "INR" : "USD", 95.0, "all");
  }, [scopedTrades, isIndian]);

  const engineInsights = useMemo(() => {
    return analyzeTrades(scopedTrades.map(toTradeInput), {
      currencySymbol: isIndian ? "₹" : "$",
      locale: isIndian ? "en-IN" : "en-US",
    });
  }, [scopedTrades, isIndian]);

  // LekhaAlert Audit: Post-loss win rates (Pro & Premium) + per-category win rate & checklist (>=50% green, <50% red)
  const lekhaAuditStats = useMemo(() => {
    const scoped = [...scopedTrades].sort((a, b) => {
      const dA = new Date(a.entryTime || a.openedAt || a.createdAt || 0).getTime();
      const dB = new Date(b.entryTime || b.openedAt || b.createdAt || 0).getTime();
      return dA - dB;
    });

    let consecutiveLosses = 0;
    let after1LossTotal = 0;
    let after1LossWins = 0;
    let after2LossesTotal = 0;
    let after2LossesWins = 0;

    // Exclusive Pro & Premium: Tilt Cooldown Window (win rate & P&L by time gap after a loss)
    const cooldownBuckets = {
      revenge: { key: "revenge", label: "Under 15 min", tag: "Revenge Zone", total: 0, wins: 0, pnl: 0 },
      reset: { key: "reset", label: "15–60 min", tag: "Reset Zone", total: 0, wins: 0, pnl: 0 },
      composed: { key: "composed", label: "60+ min / Next day", tag: "Composed Zone", total: 0, wins: 0, pnl: 0 },
    };
    let lastLossExitMs = 0;

    for (const t of scoped) {
      const pnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);
      const entryMs = new Date(t.entryTime || t.openedAt || t.createdAt || 0).getTime();
      const exitMs = new Date(t.exitTime || t.closedAt || t.entryTime || t.openedAt || t.createdAt || 0).getTime();

      if (lastLossExitMs > 0 && Number.isFinite(entryMs) && entryMs >= lastLossExitMs) {
        const gapMin = (entryMs - lastLossExitMs) / 60000;
        const target =
          gapMin < 15
            ? cooldownBuckets.revenge
            : gapMin <= 60
            ? cooldownBuckets.reset
            : cooldownBuckets.composed;
        target.total++;
        if (pnl > 0) target.wins++;
        target.pnl += pnl;
        lastLossExitMs = 0;
      }

      if (consecutiveLosses === 1) {
        after1LossTotal++;
        if (pnl > 0) after1LossWins++;
      } else if (consecutiveLosses >= 2) {
        after2LossesTotal++;
        if (pnl > 0) after2LossesWins++;
      }
      if (pnl < 0) {
        consecutiveLosses++;
        lastLossExitMs = Number.isFinite(exitMs) && exitMs > 0 ? exitMs : entryMs;
      } else if (pnl > 0) {
        consecutiveLosses = 0;
        lastLossExitMs = 0;
      }
    }

    const cooldownWindows = [
      cooldownBuckets.revenge,
      cooldownBuckets.reset,
      cooldownBuckets.composed,
    ].map((b) => ({
      ...b,
      winRate: b.total > 0 ? Math.round((b.wins / b.total) * 100) : null,
    }));

    const activeCooldowns = cooldownWindows.filter((w) => w.total > 0 && w.winRate !== null);
    const bestCooldown =
      activeCooldowns.length > 0
        ? [...activeCooldowns].sort((a, b) => (b.winRate ?? 0) - (a.winRate ?? 0))[0]
        : null;
    const revengeWindow = cooldownWindows[0];
    const cooldownRecommendation =
      revengeWindow.total > 0 && (revengeWindow.winRate ?? 100) < 50
        ? `Avoid re-entering within 15 min of a loss (${revengeWindow.winRate}% WR). Wait ${
            bestCooldown && bestCooldown.key !== "revenge" ? bestCooldown.label.toLowerCase() : "at least 15–60 min"
          } to reset.`
        : bestCooldown
        ? `Strongest post-loss recovery is in the ${bestCooldown.label} window (${bestCooldown.winRate}% WR).`
        : "Log sequential trades with timestamps after a loss to discover your safest cooldown window.";

    const tradeMap = new Map<string, any>();
    for (const t of trades) {
      if (t?.id) tradeMap.set(t.id, t);
    }

    const getCategoryStats = (catKey: string, fallbackCount: number) => {
      const matchedIds = Array.from(
        new Set(
          auditResult.detailedAnomalies
            .filter((a) => a.category === catKey && a.tradeId)
            .map((a) => a.tradeId)
        )
      );
      if (matchedIds.length === 0) {
        return {
          total: fallbackCount,
          wins: 0,
          winRate: fallbackCount === 0 ? 100 : 0,
          isGreen: fallbackCount === 0,
        };
      }
      let wins = 0;
      for (const id of matchedIds) {
        const t = tradeMap.get(id);
        const pnl = Number(t?.netPnl ?? t?.realizedPnl ?? t?.pnl ?? 0);
        if (pnl > 0) wins++;
      }
      const total = matchedIds.length;
      const winRate = Math.round((wins / total) * 100);
      return {
        total,
        wins,
        winRate,
        isGreen: winRate >= 50,
      };
    };

    return {
      after1Loss: {
        total: after1LossTotal,
        wins: after1LossWins,
        winRate: after1LossTotal > 0 ? Math.round((after1LossWins / after1LossTotal) * 100) : null,
      },
      after2Losses: {
        total: after2LossesTotal,
        wins: after2LossesWins,
        winRate: after2LossesTotal > 0 ? Math.round((after2LossesWins / after2LossesTotal) * 100) : null,
      },
      cooldownWindows,
      cooldownRecommendation,
      getCategoryStats,
    };
  }, [scopedTrades, trades, auditResult.detailedAnomalies]);

  const formatCompactAxis = (val: number) => {
    if (hidePnl) return "•••";
    const abs = Math.abs(val);
    const sign = val < 0 ? "-" : "";
    const isRupee = currencySymbol.includes("₹") || currencySymbol.toLowerCase().includes("rs");
    if (isRupee) {
      if (abs >= 10000000) return `${sign}${currencySymbol}${(abs / 10000000).toFixed(1)}Cr`;
      if (abs >= 100000) return `${sign}${currencySymbol}${(abs / 100000).toFixed(1)}L`;
      if (abs >= 1000) return `${sign}${currencySymbol}${(abs / 1000).toFixed(0)}K`;
      return `${sign}${currencySymbol}${abs}`;
    } else {
      if (abs >= 1000000000) return `${sign}${currencySymbol}${(abs / 1000000000).toFixed(1)}B`;
      if (abs >= 1000000) return `${sign}${currencySymbol}${(abs / 1000000).toFixed(1)}M`;
      if (abs >= 1000) return `${sign}${currencySymbol}${(abs / 1000).toFixed(0)}K`;
      return `${sign}${currencySymbol}${abs}`;
    }
  };

  // 1. "What if you had rules?" Interactive Simulation (Real Trade Replay)
  const [maxTradesPerDay, setMaxTradesPerDay] = useState<number>(3);
  const [enableMaxTrades, setEnableMaxTrades] = useState<boolean>(true);
  const [stopAfterLossStreak, setStopAfterLossStreak] = useState<boolean>(true);
  const [enableDailyLossLimit, setEnableDailyLossLimit] = useState<boolean>(false);

  const simulation = useMemo(() => {
    // Sort trades chronologically
    const sorted = [...trades].sort((a, b) => {
      const dA = new Date(a.entryTime || a.openedAt || a.createdAt || 0).getTime();
      const dB = new Date(b.entryTime || b.openedAt || b.createdAt || 0).getTime();
      return dA - dB;
    });

    let actualRunning = 0;
    let ruleRunning = 0;
    let skippedTradesCount = 0;
    const skippedDays = new Set<string>();

    const dayTradeCounts: Record<string, number> = {};
    const dayLossStreaks: Record<string, number> = {};
    const dayPnl: Record<string, number> = {};

    const curveData = sorted.map((t, idx) => {
      const rawDate = t.entryTime || t.openedAt || t.createdAt;
      const d = rawDate ? new Date(rawDate) : null;
      const dateStr = d && !isNaN(d.getTime()) ? d.toISOString().split("T")[0] : `day-${idx}`;
      const pnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);

      actualRunning += pnl;

      // Group by day for rule execution
      dayTradeCounts[dateStr] = (dayTradeCounts[dateStr] || 0) + 1;
      const currentStreak = dayLossStreaks[dateStr] || 0;
      const currentDailyPnl = dayPnl[dateStr] || 0;

      let skipThis = false;

      // Rule 1: Max Trades Per Day
      if (enableMaxTrades && dayTradeCounts[dateStr] > maxTradesPerDay) {
        skipThis = true;
      }

      // Rule 2: Stop after 2 losses in a row that day
      if (stopAfterLossStreak && currentStreak >= 2) {
        skipThis = true;
      }

      // Rule 3: Daily loss limit (stop if day is down > 1500)
      if (enableDailyLossLimit && currentDailyPnl < -1500) {
        skipThis = true;
      }

      if (skipThis) {
        skippedTradesCount++;
        skippedDays.add(dateStr);
      } else {
        ruleRunning += pnl;
        dayPnl[dateStr] = currentDailyPnl + pnl;
        if (pnl < 0) {
          dayLossStreaks[dateStr] = currentStreak + 1;
        } else {
          dayLossStreaks[dateStr] = 0;
        }
      }

      return {
        tradeIndex: idx + 1,
        actualPnl: actualRunning,
        rulePnl: ruleRunning,
      };
    });

    const diff = ruleRunning - actualRunning;

    return {
      actualPnl: actualRunning,
      rulePnl: ruleRunning,
      difference: diff,
      skippedTrades: skippedTradesCount,
      skippedDays: skippedDays.size,
      curveData,
    };
  }, [trades, enableMaxTrades, maxTradesPerDay, stopAfterLossStreak, enableDailyLossLimit]);

  // 2. Day Shape (Calculated from Real Trades per Calendar Day)
  const dayShapes = useMemo(() => {
    // Group trades by date
    const dayMap = new Map<string, number[]>();
    trades.forEach((t) => {
      const d = new Date(t.entryTime || t.openedAt || t.createdAt || 0);
      if (isNaN(d.getTime())) return;
      const key = d.toISOString().split("T")[0];
      const pnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);
      const list = dayMap.get(key) || [];
      list.push(pnl);
      dayMap.set(key, list);
    });

    let greenAllDay = { days: 0, pnl: 0 };
    let gaveItBack = { days: 0, pnl: 0 };
    let cameBack = { days: 0, pnl: 0 };
    let redAllDay = { days: 0, pnl: 0 };

    dayMap.forEach((pnlList) => {
      let run = 0;
      let peak = 0;
      let trough = 0;
      let hadProfit = false;
      let hadLoss = false;

      pnlList.forEach((pnl) => {
        run += pnl;
        if (run > 0) hadProfit = true;
        if (run < 0) hadLoss = true;
        if (run > peak) peak = run;
        if (run < trough) trough = run;
      });

      const dayNet = run;
      if (pnlList.length >= 1) {
        if (!hadLoss && dayNet > 0) {
          greenAllDay.days++;
          greenAllDay.pnl += dayNet;
        } else if (hadProfit && dayNet <= 0) {
          gaveItBack.days++;
          gaveItBack.pnl += dayNet;
        } else if (hadLoss && dayNet > 0) {
          cameBack.days++;
          cameBack.pnl += dayNet;
        } else {
          redAllDay.days++;
          redAllDay.pnl += dayNet;
        }
      }
    });

    return [
      {
        id: "green_all_day",
        title: "Green all day",
        days: greenAllDay.days,
        pnl: greenAllDay.pnl,
        points: "M 0 25 L 30 20 L 60 14 L 100 5",
      },
      {
        id: "gave_it_back",
        title: "Gave it back",
        days: gaveItBack.days,
        pnl: gaveItBack.pnl,
        points: "M 0 25 L 45 8 L 70 18 L 100 28",
      },
      {
        id: "came_back",
        title: "Came back",
        days: cameBack.days,
        pnl: cameBack.pnl,
        points: "M 0 15 L 40 28 L 75 22 L 100 8",
      },
      {
        id: "red_all_day",
        title: "Red all day",
        days: redAllDay.days,
        pnl: redAllDay.pnl,
        points: "M 0 5 L 40 14 L 70 20 L 100 28",
      },
    ];
  }, [trades]);

  // 3. Trade Number of the Day (Sequence Decay from Real Trades)
  const tradeOrderStats = useMemo(() => {
    // Group trades by date and sort each day's trades chronologically
    const dayMap = new Map<string, any[]>();
    trades.forEach((t) => {
      const d = new Date(t.entryTime || t.openedAt || t.createdAt || 0);
      if (isNaN(d.getTime())) return;
      const key = d.toISOString().split("T")[0];
      const list = dayMap.get(key) || [];
      list.push(t);
      dayMap.set(key, list);
    });

    // Buckets for trade 1, 2, 3, 4+
    const orderBuckets = [
      { order: "1", pnlSum: 0, wins: 0, count: 0 },
      { order: "2", pnlSum: 0, wins: 0, count: 0 },
      { order: "3", pnlSum: 0, wins: 0, count: 0 },
      { order: "4+", pnlSum: 0, wins: 0, count: 0 },
    ];

    dayMap.forEach((dayTrades) => {
      dayTrades.sort((a, b) => {
        const dA = new Date(a.entryTime || a.openedAt || a.createdAt || 0).getTime();
        const dB = new Date(b.entryTime || b.openedAt || b.createdAt || 0).getTime();
        return dA - dB;
      });

      dayTrades.forEach((t, idx) => {
        const bucketIdx = Math.min(idx, 3);
        const pnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);
        orderBuckets[bucketIdx].pnlSum += pnl;
        orderBuckets[bucketIdx].count++;
        if (pnl > 0) orderBuckets[bucketIdx].wins++;
      });
    });

    return orderBuckets.map((b, idx) => {
      const avg = b.count > 0 ? b.pnlSum / b.count : 0;
      const wr = b.count > 0 ? Math.round((b.wins / b.count) * 100) : 0;
      return {
        order: b.order,
        avg,
        wr,
        trades: b.count,
        stopAfter: idx === 3 && (avg < 0 || wr < 40),
      };
    });
  }, [trades]);

  // 4. Sizing Ladder (Position Sizing & Discipline from Real Trades)
  const sizingLadder = useMemo(() => {
    let firstTradeSize = 0, firstTradeCount = 0, firstWins = 0, firstPnl = 0;
    let afterWinSize = 0, afterWinCount = 0, afterWinWins = 0, afterWinPnl = 0;
    let afterLossSize = 0, afterLossCount = 0, afterLossWins = 0, afterLossPnl = 0;
    let after2LossSize = 0, after2LossCount = 0, after2LossWins = 0, after2LossPnl = 0;

    // Group by day
    const dayMap = new Map<string, any[]>();
    trades.forEach((t) => {
      const d = new Date(t.entryTime || t.openedAt || t.createdAt || 0);
      if (isNaN(d.getTime())) return;
      const key = d.toISOString().split("T")[0];
      const list = dayMap.get(key) || [];
      list.push(t);
      dayMap.set(key, list);
    });

    dayMap.forEach((dayTrades) => {
      dayTrades.sort((a, b) => {
        const dA = new Date(a.entryTime || a.openedAt || a.createdAt || 0).getTime();
        const dB = new Date(b.entryTime || b.openedAt || b.createdAt || 0).getTime();
        return dA - dB;
      });

      let consecutiveLosses = 0;
      let prevResult: "win" | "loss" | null = null;

      dayTrades.forEach((t, idx) => {
        const pnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);
        const isWin = pnl > 0;
        const size = Math.max(1, Number(t.size ?? t.amount ?? 1));

        if (idx === 0) {
          firstTradeSize += size;
          firstTradeCount++;
          firstPnl += pnl;
          if (isWin) firstWins++;
        } else {
          if (prevResult === "win") {
            afterWinSize += size;
            afterWinCount++;
            afterWinPnl += pnl;
            if (isWin) afterWinWins++;
          } else if (prevResult === "loss") {
            afterLossSize += size;
            afterLossCount++;
            afterLossPnl += pnl;
            if (isWin) afterLossWins++;
          }

          if (consecutiveLosses >= 2) {
            after2LossSize += size;
            after2LossCount++;
            after2LossPnl += pnl;
            if (isWin) after2LossWins++;
          }
        }

        if (pnl < 0) {
          consecutiveLosses++;
          prevResult = "loss";
        } else if (pnl > 0) {
          consecutiveLosses = 0;
          prevResult = "win";
        }
      });
    });

    return [
      {
        label: "First trade of the day",
        size: `${firstTradeCount > 0 ? (firstTradeSize / firstTradeCount).toFixed(1) : "1.0"} units`,
        avg: firstTradeCount > 0 ? firstPnl / firstTradeCount : 0,
        wr: firstTradeCount > 0 ? Math.round((firstWins / firstTradeCount) * 100) : 0,
        trades: firstTradeCount,
      },
      {
        label: "After a win",
        size: `${afterWinCount > 0 ? (afterWinSize / afterWinCount).toFixed(1) : "1.0"} units`,
        avg: afterWinCount > 0 ? afterWinPnl / afterWinCount : 0,
        wr: afterWinCount > 0 ? Math.round((afterWinWins / afterWinCount) * 100) : 0,
        trades: afterWinCount,
      },
      {
        label: "After a loss",
        size: `${afterLossCount > 0 ? (afterLossSize / afterLossCount).toFixed(1) : "1.0"} units`,
        avg: afterLossCount > 0 ? afterLossPnl / afterLossCount : 0,
        wr: afterLossCount > 0 ? Math.round((afterLossWins / afterLossCount) * 100) : 0,
        trades: afterLossCount,
      },
      {
        label: "After 2 losses in a row",
        size: `${after2LossCount > 0 ? (after2LossSize / after2LossCount).toFixed(1) : "1.0"} units`,
        avg: after2LossCount > 0 ? after2LossPnl / after2LossCount : 0,
        wr: after2LossCount > 0 ? Math.round((after2LossWins / after2LossCount) * 100) : 0,
        trades: after2LossCount,
      },
    ];
  }, [trades]);

  // 5. What your mistakes cost (Waterfall Bridge from Real User Mistakes & Fees)
  const mistakesWaterfall = useMemo(() => {
    let cleanPnl = 0;
    let notInPlanPnl = 0;
    let fomoPnl = 0;
    let revengePnl = 0;
    let earlyExitPnl = 0;
    let totalFees = 0;
    let netTotal = 0;

    trades.forEach((t) => {
      const pnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);
      const fee = Number(t.fees || (t as any).brokerage || 0);
      totalFees += fee;
      netTotal += pnl;

      const mistakesList = Array.isArray(t.mistakes) ? t.mistakes : [];
      const hasPlanBreach = t.followedPlan === false || mistakesList.some((m: string) => m.toLowerCase().includes("plan"));
      const isFomo = mistakesList.some((m: string) => m.toLowerCase().includes("fomo"));
      const isRevenge = mistakesList.some((m: string) => m.toLowerCase().includes("revenge"));
      const isEarly = mistakesList.some((m: string) => m.toLowerCase().includes("early") || m.toLowerCase().includes("chase"));

      if (hasPlanBreach && pnl < 0) {
        notInPlanPnl += pnl;
      } else if (isFomo && pnl < 0) {
        fomoPnl += pnl;
      } else if (isRevenge && pnl < 0) {
        revengePnl += pnl;
      } else if (isEarly && pnl < 0) {
        earlyExitPnl += pnl;
      } else {
        cleanPnl += pnl;
      }
    });

    const items = [
      { name: "Clean trades", amount: cleanPnl, isTotal: true },
    ];

    if (notInPlanPnl !== 0) items.push({ name: "Not in plan", amount: notInPlanPnl, isTotal: false });
    if (fomoPnl !== 0) items.push({ name: "FOMO entries", amount: fomoPnl, isTotal: false });
    if (revengePnl !== 0) items.push({ name: "Revenge trades", amount: revengePnl, isTotal: false });
    if (earlyExitPnl !== 0) items.push({ name: "Early exit / Chased", amount: earlyExitPnl, isTotal: false });
    if (totalFees > 0) items.push({ name: "Brokerage & Fees", amount: -totalFees, isTotal: false });

    items.push({ name: "Net P&L", amount: netTotal, isTotal: true });

    return { items, totalFees };
  }, [trades]);

  // 6. No-trade days calculated from user's calendar date span
  const noTradeDays = useMemo(() => {
    if (trades.length === 0) return { satOut: 0, followedRules: 0 };
    const dates = trades
      .map((t) => {
        const raw = t.entryTime || t.openedAt || t.createdAt;
        return raw ? new Date(raw).getTime() : 0;
      })
      .filter((ts) => ts > 0 && !isNaN(ts));
    if (dates.length === 0) return { satOut: 0, followedRules: 0 };
    const minDate = Math.min(...dates);
    const maxDate = Math.max(...dates);
    const daySpan = Math.max(1, Math.round((maxDate - minDate) / 86400000));

    // Active trade dates
    const tradeDays = new Set(
      trades
        .map((t) => {
          const raw = t.entryTime || t.openedAt || t.createdAt;
          if (!raw) return null;
          const d = new Date(raw);
          return !isNaN(d.getTime()) ? d.toISOString().split("T")[0] : null;
        })
        .filter(Boolean)
    );

    const satOut = Math.max(0, daySpan - tradeDays.size);
    return {
      satOut,
      followedRules: tradeDays.size,
    };
  }, [trades]);

  // 7. Top Highlight Cards: "Your best setup" & "Your costliest habit" (100% Real Trades)
  const { bestSetup, costliestHabit } = useMemo(() => {
    const setupMap = new Map<string, { pnl: number; wins: number; count: number }>();
    const habitMap = new Map<string, { pnl: number; wins: number; count: number }>();

    trades.forEach((t) => {
      const pnl = Number(t.pnl ?? t.netPnl ?? t.realizedPnl ?? 0);
      const isWin = pnl > 0;

      // Group by setup
      const rawSetup =
        (typeof t.setup === "object" && t.setup !== null ? t.setup.name : t.setup) ||
        t.setupLegacy ||
        t.strategy ||
        t.tradeMetadata?.setup;
      const setupKey = rawSetup ? String(rawSetup).trim() : "";
      if (setupKey && !["none", "n/a", "null", "undefined"].includes(setupKey.toLowerCase())) {
        const cur = setupMap.get(setupKey) || { pnl: 0, wins: 0, count: 0 };
        setupMap.set(setupKey, {
          pnl: cur.pnl + pnl,
          wins: cur.wins + (isWin ? 1 : 0),
          count: cur.count + 1,
        });
      }

      // Group by habit / mistake / plan break
      const habitsForTrade: string[] = [];
      if (t.followedPlan === false) habitsForTrade.push("Breaking your plan");
      if (Array.isArray(t.mistakes)) {
        t.mistakes.forEach((m: any) => {
          if (m && String(m).trim()) habitsForTrade.push(String(m).trim());
        });
      }
      if (
        t.emotion &&
        ["anxious", "fomo", "regret", "revenge", "tilted", "greedy", "fearful"].includes(
          String(t.emotion).trim().toLowerCase()
        )
      ) {
        habitsForTrade.push(String(t.emotion).trim());
      }

      Array.from(new Set(habitsForTrade)).forEach((h) => {
        const cur = habitMap.get(h) || { pnl: 0, wins: 0, count: 0 };
        habitMap.set(h, {
          pnl: cur.pnl + pnl,
          wins: cur.wins + (isWin ? 1 : 0),
          count: cur.count + 1,
        });
      });
    });

    const setupsArr = Array.from(setupMap.entries())
      .map(([name, d]) => {
        const winRate = d.count > 0 ? Math.round((d.wins / d.count) * 100) : 0;
        const grade = winRate >= 70 ? "A+" : winRate >= 55 ? "A" : winRate >= 45 ? "B" : "C";
        return { name, pnl: d.pnl, count: d.count, winRate, grade };
      })
      .sort((a, b) => b.pnl - a.pnl);

    const habitsArr = Array.from(habitMap.entries())
      .filter(([, d]) => d.pnl < 0)
      .map(([name, d]) => ({
        name,
        pnl: d.pnl,
        count: d.count,
        winRate: d.count > 0 ? Math.round((d.wins / d.count) * 100) : 0,
      }))
      .sort((a, b) => a.pnl - b.pnl);

    let resolvedCostliest = habitsArr[0] || null;
    if (!resolvedCostliest && auditResult.recentMistakes.length > 0) {
      const detectedMap = new Map<string, { cost: number; count: number }>();
      auditResult.recentMistakes.forEach((m) => {
        const label = m.badge || m.reason;
        if (!label) return;
        const cur = detectedMap.get(label) || { cost: 0, count: 0 };
        detectedMap.set(label, {
          cost: cur.cost + Math.abs(Number(m.cost || 0)),
          count: cur.count + 1,
        });
      });
      const worstDetected = Array.from(detectedMap.entries())
        .filter(([, d]) => d.cost > 0)
        .sort((a, b) => b[1].cost - a[1].cost)[0];
      if (worstDetected) {
        resolvedCostliest = {
          name: worstDetected[0],
          pnl: -worstDetected[1].cost,
          count: worstDetected[1].count,
          winRate: 0,
        };
      }
    }

    return {
      bestSetup: setupsArr[0] || null,
      costliestHabit: resolvedCostliest,
    };
  }, [trades, auditResult.recentMistakes]);

  return (
    <div className="space-y-6 relative">
      {/* ========================================================================= */}
      {/* STANDALONE PRE-TRADE DISCIPLINE CHECKLIST CARD (Pro & Premium Only)       */}
      {/* ========================================================================= */}
      <div>
        {!isPro ? (
          <div className="rounded-3xl border border-border/80 bg-card p-6 sm:p-10 flex flex-col items-center justify-center text-center space-y-3 shadow-xs">
            <div className="w-12 h-12 rounded-2xl bg-secondary border border-border/70 flex items-center justify-center">
              <Lock className="w-5 h-5 text-foreground" />
            </div>
            <span className="text-[10px] font-mono font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-secondary text-muted-foreground border border-border/70">
              Pro &amp; Premium Feature
            </span>
            <h3 className="text-base sm:text-lg font-bold text-foreground">Pre-Trade Discipline Checklist</h3>
            <p className="text-xs sm:text-sm text-muted-foreground max-w-md leading-relaxed">
              Create your own pre-trade checklist, tick items before entering trades, and measure compliance vs. win rate. Upgrade to Pro to unlock.
            </p>
            <a
              href="/pricing"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-foreground text-background text-xs font-bold hover:opacity-90 transition-opacity"
            >
              <Sparkles size={13} />
              <span>Upgrade to Pro</span>
            </a>
          </div>
        ) : (
          <div className="rounded-3xl border border-border/80 bg-card p-5 sm:p-6 shadow-xs space-y-6">
            {(() => {
              const readyCount = tickedRuleIds.filter((id) => checklistRules.some((r) => r.id === id)).length;
              const readyPct = checklistRules.length > 0 ? Math.round((readyCount / checklistRules.length) * 100) : 0;
              const compliantPct = checklistStats.total > 0 ? checklistStats.complianceRate : 0;
              return (
                <>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            checklistStats.complianceRate >= 70 || checklistStats.total === 0
                              ? "bg-emerald-500"
                              : "bg-amber-500"
                          }`}
                        />
                        <h3 className="text-base sm:text-lg font-bold tracking-tight text-foreground">
                          Pre-Trade Discipline Checklist
                        </h3>
                      </div>
                      <p className="text-xs text-muted-foreground pl-4 leading-relaxed">
                        Tick items before entering a trade and compare rule-following outcomes against skipped setups.
                      </p>
                    </div>
                    <div className="flex items-center flex-wrap gap-2 shrink-0">
                      <span className="text-[11px] font-mono font-semibold px-2.5 py-1 rounded-full bg-secondary/80 text-foreground border border-border/70">
                        <span className={checklistStats.complianceRate >= 70 ? "text-emerald-500 font-bold" : "text-foreground font-bold"}>
                          {checklistStats.complianceRate}%
                        </span>{" "}
                        Compliance
                      </span>
                      {checklistRules.length > 0 && (
                        <span className="text-[11px] font-mono font-semibold px-2.5 py-1 rounded-full bg-foreground text-background">
                          {readyCount}/{checklistRules.length} Ready
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* Left 5 Cols: Head-to-Head Compliance Breakdown */}
                    <div className="lg:col-span-5 space-y-4">
                      <div className="rounded-2xl border border-border/60 bg-secondary/20 p-4 space-y-4">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-[11px] font-mono">
                            <span className="uppercase tracking-wider text-muted-foreground font-semibold">
                              Execution Split
                            </span>
                            <span className="text-foreground font-bold tabular-nums">
                              {checklistStats.total} trade{checklistStats.total === 1 ? "" : "s"}
                            </span>
                          </div>
                          {/* Split compliance bar */}
                          <div className="h-2 w-full rounded-full bg-border/60 overflow-hidden flex">
                            <div
                              className="h-full bg-emerald-500 transition-all duration-500"
                              style={{ width: `${checklistStats.total > 0 ? compliantPct : 0}%` }}
                            />
                            <div
                              className="h-full bg-rose-500/80 transition-all duration-500"
                              style={{ width: `${checklistStats.total > 0 ? Math.max(0, 100 - compliantPct) : 0}%` }}
                            />
                          </div>
                        </div>

                        <div className="divide-y divide-border/50">
                          <div className="py-3 first:pt-0 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-foreground truncate">Followed Checklist</p>
                                <p className="text-[11px] font-mono text-muted-foreground tabular-nums">
                                  {checklistStats.compliantCount} trade{checklistStats.compliantCount === 1 ? "" : "s"}
                                </p>
                              </div>
                            </div>
                            <div className="text-right font-mono tabular-nums shrink-0">
                              <p className="text-sm font-bold text-foreground">{checklistStats.compliantWinRate}% WR</p>
                              <p className={`text-[11px] font-semibold ${checklistStats.compliantPnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                                {displayMoney(checklistStats.compliantPnl)}
                              </p>
                            </div>
                          </div>

                          <div className="py-3 last:pb-0 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-foreground truncate">Broke / Skipped</p>
                                <p className="text-[11px] font-mono text-muted-foreground tabular-nums">
                                  {checklistStats.brokenCount} trade{checklistStats.brokenCount === 1 ? "" : "s"}
                                </p>
                              </div>
                            </div>
                            <div className="text-right font-mono tabular-nums shrink-0">
                              <p className="text-sm font-bold text-foreground">{checklistStats.brokenWinRate}% WR</p>
                              <p className={`text-[11px] font-semibold ${checklistStats.brokenPnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                                {displayMoney(checklistStats.brokenPnl)}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>

                      {checklistStats.brokenRuleCounts.length > 0 && (
                        <div className="rounded-2xl border border-border/60 bg-secondary/20 p-4 space-y-2.5">
                          <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground font-bold block">
                            Most Violated Rules
                          </span>
                          <div className="divide-y divide-border/50">
                            {checklistStats.brokenRuleCounts.map((item) => (
                              <div key={item.id} className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-xs">
                                <span className="text-foreground truncate">{item.text}</span>
                                <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-md bg-rose-500/10 text-rose-500 shrink-0">
                                  {item.count}x
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Right 7 Cols: Create & Tick Pre-Trade Checklist */}
                    <div className="lg:col-span-7 space-y-3.5">
                      <form onSubmit={handleAddChecklistRule} className="flex items-center gap-2">
                        <input
                          type="text"
                          maxLength={160}
                          value={newChecklistRule}
                          onChange={(e) => setNewChecklistRule(e.target.value)}
                          placeholder="Add a pre-trade rule (e.g. Confirm HTF bias & stop-loss)..."
                          className="flex-1 min-w-0 h-10 px-3.5 rounded-xl border border-border/80 bg-background text-xs sm:text-sm text-foreground placeholder:text-muted-foreground/70 outline-none focus:border-foreground transition-colors"
                        />
                        <button
                          type="submit"
                          disabled={isSavingRule || !newChecklistRule.trim()}
                          className="h-10 px-4 rounded-xl bg-foreground text-background text-xs font-bold hover:opacity-90 disabled:opacity-40 cursor-pointer shrink-0 flex items-center gap-1.5 transition-opacity"
                        >
                          <Plus size={14} />
                          <span>Add</span>
                        </button>
                      </form>

                      {checklistRules.length === 0 ? (
                        <div className="p-6 rounded-2xl border border-dashed border-border bg-secondary/15 text-center space-y-1.5">
                          <ListChecks size={20} className="mx-auto text-muted-foreground/70" />
                          <p className="text-xs font-medium text-foreground">No pre-trade rules yet</p>
                          <p className="text-[11px] text-muted-foreground leading-relaxed max-w-sm mx-auto">
                            Add your first rule above and it will automatically sync into the Log Trade modal.
                          </p>
                        </div>
                      ) : (
                        <div className="rounded-2xl border border-border/70 bg-background/40 overflow-hidden">
                          {/* Session readiness progress bar */}
                          <div className="px-4 py-2.5 border-b border-border/50 bg-secondary/25 flex items-center justify-between gap-3">
                            <span className="text-[11px] font-medium text-muted-foreground">
                              Today&apos;s readiness
                            </span>
                            <div className="flex items-center gap-2.5">
                              <div className="w-24 h-1.5 rounded-full bg-border/60 overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                                  style={{ width: `${readyPct}%` }}
                                />
                              </div>
                              <span className="text-[11px] font-mono font-bold text-foreground tabular-nums">
                                {readyPct}%
                              </span>
                            </div>
                          </div>

                          <div
                            className={`divide-y divide-border/50 ${
                              showAllChecklist
                                ? "max-h-[232px] overflow-y-auto custom-scrollbar"
                                : ""
                            }`}
                          >
                            {(showAllChecklist ? checklistRules : checklistRules.slice(0, 2)).map((rule) => {
                              const isTicked = tickedRuleIds.includes(rule.id);
                              return (
                                <div
                                  key={rule.id}
                                  className={`group flex items-center justify-between gap-3 px-4 py-3 transition-colors ${
                                    isTicked ? "bg-emerald-500/[0.04]" : "hover:bg-secondary/25"
                                  }`}
                                >
                                  <button
                                    type="button"
                                    onClick={() => toggleChecklistTick(rule.id)}
                                    className="flex items-start sm:items-center gap-3 flex-1 min-w-0 text-left cursor-pointer"
                                  >
                                    <span
                                      className={`w-5 h-5 mt-0.5 sm:mt-0 rounded-full border flex items-center justify-center shrink-0 transition-all ${
                                        isTicked
                                          ? "bg-emerald-500 border-emerald-500 text-white"
                                          : "border-muted-foreground/40 bg-background group-hover:border-foreground/60"
                                      }`}
                                    >
                                      {isTicked && <Check size={11} strokeWidth={3} />}
                                    </span>
                                    <span
                                      className={`text-xs sm:text-sm font-medium leading-snug break-words transition-colors ${
                                        isTicked ? "line-through text-muted-foreground" : "text-foreground"
                                      }`}
                                    >
                                      {rule.text}
                                    </span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteChecklistRule(rule.id)}
                                    title="Delete rule"
                                    className="p-1.5 rounded-lg text-muted-foreground/60 sm:opacity-0 sm:group-hover:opacity-100 hover:text-rose-500 hover:bg-rose-500/10 transition-all cursor-pointer shrink-0"
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                              );
                            })}
                          </div>

                          {checklistRules.length > 2 && (
                            <button
                              type="button"
                              onClick={() => setShowAllChecklist((prev) => !prev)}
                              className="w-full px-4 py-2 border-t border-border/50 bg-secondary/15 hover:bg-secondary/35 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <span>
                                {showAllChecklist
                                  ? "Show less"
                                  : `Show more (${checklistRules.length - 2} more)`}
                              </span>
                              <ChevronDown
                                size={14}
                                className={`transition-transform duration-200 ${
                                  showAllChecklist ? "rotate-180" : ""
                                }`}
                              />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </>
              );
            })()}
          </div>
        )}
      </div>

      {/* Top Highlight Cards: Your best setup & Your costliest habit */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-3xl border border-border/80 bg-card p-5 sm:p-6 shadow-xs flex flex-col justify-between gap-4">
          <div>
            <h3 className="text-lg sm:text-xl font-semibold tracking-tight text-foreground">
              Your best setup
            </h3>
            <p className="text-sm text-muted-foreground mt-1">
              {bestSetup
                ? `${bestSetup.name}, ${bestSetup.winRate}% won over ${bestSetup.count} ${
                    bestSetup.count === 1 ? "trade" : "trades"
                  }`
                : "Tag setups on your trades to see your top setup."}
            </p>
          </div>
          {bestSetup && (
            <div className="flex items-center gap-3">
              <span className="px-3 py-1 rounded-full bg-secondary text-foreground text-xs font-semibold border border-border/70">
                {bestSetup.grade}
              </span>
              <span className="text-base sm:text-lg font-semibold font-mono text-foreground">
                {displayMoney(bestSetup.pnl)}
              </span>
            </div>
          )}
        </div>

        <div className="rounded-3xl border border-border/80 bg-card p-5 sm:p-6 shadow-xs flex flex-col justify-between gap-4">
          <div>
            <h3 className="text-lg sm:text-xl font-semibold tracking-tight text-foreground">
              Your costliest habit
            </h3>
            <p className="text-sm text-muted-foreground mt-1">
              {costliestHabit
                ? `${costliestHabit.name}, ${costliestHabit.winRate}% won over ${costliestHabit.count} ${
                    costliestHabit.count === 1 ? "trade" : "trades"
                  }`
                : "No costly habits or plan breaks detected yet."}
            </p>
          </div>
          {costliestHabit && (
            <div className="flex items-center gap-3">
              <span className="px-3.5 py-1 rounded-full bg-secondary text-foreground text-sm font-semibold font-mono border border-border/70">
                {displayMoney(costliestHabit.pnl)}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* 1. What if you had rules? & Day Shape */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Interactive Simulation */}
        <div className="lg:col-span-7 rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-foreground">What if you had rules?</h3>
            <p className="text-xs text-muted-foreground">
              The solid line is what you made. The dashed line replays every trade applying the rules you turn on.
            </p>

            {/* Interactive Rule Toggles */}
            <div className="flex flex-wrap items-center gap-2 pt-3">
              {/* Max Trades / Day counter */}
              <div
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                  enableMaxTrades
                    ? "bg-foreground text-background border-foreground font-bold shadow-xs"
                    : "bg-secondary text-muted-foreground border-border/60"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setEnableMaxTrades(!enableMaxTrades)}
                  className="cursor-pointer"
                >
                  Max {maxTradesPerDay} trades a day
                </button>
                <div className="flex items-center gap-1 border-l border-border/40 pl-1.5 ml-1">
                  <button
                    type="button"
                    onClick={() => setMaxTradesPerDay((prev) => Math.max(1, prev - 1))}
                    className="hover:opacity-75 cursor-pointer"
                  >
                    <Minus size={11} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setMaxTradesPerDay((prev) => prev + 1)}
                    className="hover:opacity-75 cursor-pointer"
                  >
                    <Plus size={11} />
                  </button>
                </div>
              </div>

              {/* Stop after 2 losses in a row */}
              <button
                type="button"
                onClick={() => setStopAfterLossStreak(!stopAfterLossStreak)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                  stopAfterLossStreak
                    ? "bg-foreground text-background border-foreground font-bold shadow-xs"
                    : "bg-secondary text-muted-foreground hover:text-foreground border-border/60"
                }`}
              >
                Stop after 2 losses
              </button>

              {/* Daily loss limit */}
              <button
                type="button"
                onClick={() => setEnableDailyLossLimit(!enableDailyLossLimit)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                  enableDailyLossLimit
                    ? "bg-foreground text-background border-foreground font-bold shadow-xs"
                    : "bg-secondary text-muted-foreground hover:text-foreground border-border/60"
                }`}
              >
                Daily loss limit
              </button>
            </div>
          </div>

          {/* Dual Line Chart */}
          <div className="h-56 sm:h-64 w-full py-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={simulation.curveData} margin={{ top: 10, right: 15, left: 5, bottom: 0 }}>
                <XAxis dataKey="tradeIndex" stroke="#888888" fontSize={11} tickLine={false} />
                <YAxis
                  stroke="#888888"
                  fontSize={10}
                  tickLine={false}
                  width={52}
                  tickFormatter={formatCompactAxis}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0].payload;
                    return (
                      <div className="bg-popover border border-border p-2.5 rounded-xl text-xs font-mono shadow-md space-y-1">
                        <p className="text-muted-foreground font-sans">Trade #{d.tradeIndex}</p>
                        <p className="text-foreground">Actual: {displayMoney(d.actualPnl)}</p>
                        <p className="text-emerald-500 font-bold">With Rules: {displayMoney(d.rulePnl)}</p>
                      </div>
                    );
                  }}
                />
                <Line type="monotone" dataKey="actualPnl" stroke="currentColor" strokeWidth={2} dot={false} className="text-foreground" />
                <Line type="monotone" dataKey="rulePnl" stroke="currentColor" strokeWidth={2} strokeDasharray="4 4" dot={false} className="text-muted-foreground" />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Simulation Footer Stats (Single-Sign Money) */}
          <div className="pt-3 border-t border-border/60 flex flex-wrap items-center justify-between text-xs font-mono gap-2">
            <div>
              <span className="text-muted-foreground">You made </span>
              <span className="font-bold text-foreground">{displayMoney(simulation.actualPnl)}</span>
            </div>
            <div>
              <span className="text-muted-foreground">With rules </span>
              <span className="font-bold text-emerald-500">{displayMoney(simulation.rulePnl)}</span>
            </div>
            <div>
              <span className={`font-bold ${simulation.difference >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                {displayMoney(simulation.difference)} difference
              </span>
            </div>
            <span className="text-[11px] text-muted-foreground">
              {simulation.skippedTrades} trade{simulation.skippedTrades !== 1 ? "s" : ""} skipped on {simulation.skippedDays} day{simulation.skippedDays !== 1 ? "s" : ""}
            </span>
          </div>
        </div>

        {/* Right: Day Shape (4 Real Quadrants) */}
        <div className="lg:col-span-5 rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-foreground">Day shape</h3>
            <p className="text-xs text-muted-foreground">
              How your trading days unfolded, trade by trade, based on your real logs
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 flex-1 content-start">
            {dayShapes.map((shape) => (
              <div
                key={shape.id}
                className="p-3.5 rounded-2xl bg-secondary/30 border border-border/60 space-y-2 hover:border-border transition-colors flex flex-col justify-between"
              >
                <div>
                  <span className="text-xs font-bold text-foreground block">{shape.title}</span>
                  <div className="w-full h-8 py-1">
                    <svg className="w-full h-full" viewBox="0 0 100 30" preserveAspectRatio="none">
                      <path d={shape.points} fill="none" stroke="currentColor" strokeWidth="2" className="text-foreground" strokeLinecap="round" />
                    </svg>
                  </div>
                </div>
                <div className="pt-1 text-[11px] font-mono flex items-center justify-between">
                  <span className="text-muted-foreground">{shape.days} days</span>
                  <span className={`font-bold ${shape.pnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                    {displayMoney(shape.pnl)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 2. Trade number of the day & Sizing ladder */}
      <LazyViewportSection minHeight="220px">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Trade number of the day */}
        <div className="rounded-3xl border border-border bg-card p-4 sm:p-6 shadow-xs flex flex-col justify-between space-y-5">
          <div className="space-y-0.5">
            <h3 className="text-sm font-bold text-foreground">Trade number of the day</h3>
            <p className="text-xs text-muted-foreground">Your edge fades after the third trade</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-border/60">
            {tradeOrderStats.map((item) => (
              <div
                key={item.order}
                className="px-3 sm:px-4 first:pl-0 last:pr-0 py-3 sm:py-0 min-w-0 flex flex-col justify-between space-y-1.5"
              >
                <span
                  className={`text-2xl sm:text-3xl font-bold font-mono leading-none ${
                    item.order === "4+" ? "text-muted-foreground/70" : "text-foreground"
                  }`}
                >
                  {item.order}
                </span>

                <div className="font-mono space-y-0.5 min-w-0 pt-1">
                  <span
                    className={`text-xs sm:text-sm font-bold tabular-nums truncate block ${
                      item.avg >= 0 ? "text-emerald-500" : "text-rose-500"
                    }`}
                  >
                    {displayMoney(item.avg)}
                  </span>
                  <span className="text-[11px] text-muted-foreground block tabular-nums">
                    {item.wr}% · {item.trades}t
                  </span>
                </div>

                {item.stopAfter && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/20 w-fit">
                    Stop here
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Right: Sizing ladder (Real position sizing) */}
        <div className="rounded-3xl border border-border bg-card p-4 sm:p-6 shadow-xs flex flex-col justify-between space-y-4">
          <div className="space-y-0.5">
            <h3 className="text-sm font-bold text-foreground">Sizing ladder</h3>
            <p className="text-xs text-muted-foreground">Position size by situation</p>
          </div>

          <div className="divide-y divide-border/60">
            {sizingLadder.map((row) => (
              <div key={row.label} className="py-2.5 first:pt-1 last:pb-0 flex items-center justify-between gap-3 text-xs">
                <span className="font-medium text-foreground truncate">{row.label}</span>
                <div className="flex items-center gap-4 sm:gap-5 shrink-0 font-mono tabular-nums">
                  <span className="text-[11px] text-muted-foreground text-right">
                    {row.wr}% · {row.trades}t
                  </span>
                  <span className="font-bold text-foreground text-right min-w-[4.25rem]">{row.size}</span>
                  <span className={`font-bold text-right min-w-[4.5rem] ${row.avg >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                    {displayMoney(row.avg)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      </LazyViewportSection>

      {/* Automated Behavioral Audit (7 Practical Habits — Shifted below Rules & Sizing Ladder) */}
      <div
        id="automated-behavioral-audit"
        className="scroll-mt-24 rounded-3xl border border-border/80 bg-card p-5 sm:p-6 shadow-xs space-y-6 overflow-hidden"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-2">
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  auditResult.detailedAnomalies.length > 0 ? "bg-rose-500 animate-pulse" : "bg-emerald-500"
                }`}
              />
              <h2 className="text-base sm:text-lg font-bold tracking-tight text-foreground truncate">
                LekhaAlert Audit
              </h2>
              {isPro ? (
                <span className="text-[10px] font-mono font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 shrink-0">
                  Exclusive
                </span>
              ) : (
                <span className="text-[10px] font-mono font-medium uppercase tracking-wider px-2 py-0.5 rounded-full bg-secondary text-muted-foreground border border-border/60 shrink-0">
                  Basic
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground pl-4 truncate">
              Practical habit check across Revenge, Overtrading, Martingale, FOMO, Impulse, Emotional &amp; Overconfidence
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-0.5 bg-secondary/70 p-1 rounded-xl border border-border/60 self-start sm:self-auto shrink-0 relative">
            {[
              { id: "1d", label: "Today" },
              { id: "3d", label: "3D" },
              { id: "7d", label: "7D" },
              { id: "30d", label: "1M" },
              { id: "all", label: "All" },
              { id: "custom", label: "Custom" },
            ].map((s) => {
              const isActive = auditScope === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setAuditScope(s.id as any)}
                  className={`relative px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? "text-foreground font-bold"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="habits-audit-scope-pill"
                      className="absolute inset-0 bg-card rounded-lg shadow-xs border border-border/70"
                      transition={{ type: "spring", stiffness: 450, damping: 32 }}
                    />
                  )}
                  <span className="relative z-10">{s.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {auditScope === "custom" && (
          <div className="flex flex-wrap items-center gap-3 p-3 rounded-2xl bg-secondary/30 border border-border/60 text-xs">
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground font-semibold">From</span>
              <input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="bg-card border border-border rounded-lg px-2.5 py-1 text-xs text-foreground outline-none focus:border-foreground"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground font-semibold">To</span>
              <input
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="bg-card border border-border rounded-lg px-2.5 py-1 text-xs text-foreground outline-none focus:border-foreground"
              />
            </div>
            <span className="text-[11px] text-muted-foreground font-mono ml-auto">
              {scopedTrades.length} trade{scopedTrades.length === 1 ? "" : "s"} in range
            </span>
          </div>
        )}

        {/* Top Summary KPI Strip (Clean hairline-divided layout matching Habits tab) */}
        <div className="rounded-2xl border border-border/60 bg-secondary/20 grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-border/60 overflow-hidden">
          <div className="p-4 space-y-2 min-w-0">
            <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium block truncate">
              Discipline Index
            </span>
            <div className="flex items-baseline gap-1.5">
              <span
                className={`text-2xl sm:text-[26px] font-bold font-mono tabular-nums leading-none ${
                  auditResult.planComplianceRate >= 80
                    ? "text-emerald-500"
                    : auditResult.planComplianceRate >= 60
                    ? "text-amber-500"
                    : "text-rose-500"
                }`}
              >
                <AnimatedCounter value={Math.round(auditResult.planComplianceRate)} suffix="%" />
              </span>
              <span className="text-[10px] font-mono text-muted-foreground">
                / {auditResult.totalAnalyzed}t
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-border/60 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  auditResult.planComplianceRate >= 80
                    ? "bg-emerald-500"
                    : auditResult.planComplianceRate >= 60
                    ? "bg-amber-500"
                    : "bg-rose-500"
                }`}
                style={{ width: `${Math.max(0, Math.min(100, Math.round(auditResult.planComplianceRate)))}%` }}
              />
            </div>
          </div>

          <div className="p-4 space-y-1.5 min-w-0 border-l border-border/60 lg:border-l-0">
            <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium block truncate">
              Flagged Habits
            </span>
            <div className="flex items-center gap-2">
              <span
                className={`text-2xl sm:text-[26px] font-bold font-mono tabular-nums leading-none ${
                  auditResult.detailedAnomalies.length > 0 ? "text-rose-500" : "text-emerald-500"
                }`}
              >
                {auditResult.detailedAnomalies.length}
              </span>
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  auditResult.detailedAnomalies.length > 0 ? "bg-rose-500" : "bg-emerald-500"
                }`}
              />
            </div>
            <p className="text-[11px] text-muted-foreground truncate">
              {auditResult.detailedAnomalies.length > 0 ? "Needs attention" : "All 7 habits clean"}
            </p>
          </div>

          <div className="p-4 space-y-1.5 min-w-0">
            <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium block truncate">
              Clean Executions
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl sm:text-[26px] font-bold font-mono tabular-nums leading-none text-foreground">
                {auditResult.metrics.cleanTradesCount}
              </span>
              <span className="text-[11px] font-mono text-muted-foreground">
                of {auditResult.totalAnalyzed}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground truncate">
              Zero behavioral flags
            </p>
          </div>

          <div className="p-4 space-y-1.5 min-w-0 border-l border-border/60 lg:border-l-0">
            <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium block truncate">
              Hold Asymmetry
            </span>
            <div className="flex items-baseline gap-2">
              <span
                className={`text-2xl sm:text-[26px] font-bold font-mono tabular-nums leading-none ${
                  auditResult.metrics.holdTimeRatio >= 2.0 ? "text-rose-500" : "text-foreground"
                }`}
              >
                <AnimatedCounter value={auditResult.metrics.holdTimeRatio} decimals={2} suffix="x" />
              </span>
              <span
                className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md ${
                  auditResult.metrics.holdTimeRatio >= 2.0
                    ? "bg-rose-500/10 text-rose-500"
                    : "bg-secondary text-muted-foreground"
                }`}
              >
                {auditResult.metrics.holdTimeRatio >= 2.0 ? "High" : "Balanced"}
              </span>
            </div>
            <p className="text-[11px] font-mono text-muted-foreground truncate">
              Loss {auditResult.metrics.avgLoserHoldMinutes}m · Win {auditResult.metrics.avgWinnerHoldMinutes}m
            </p>
          </div>
        </div>

        {/* Key Insights (Basic: 1 headline teaser; Pro/Premium: Top 4 with full coaching & sample size) */}
        {engineInsights.length > 0 && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                Key Insights
              </h3>
              <span className="text-[11px] font-mono text-muted-foreground">
                {isPro ? `${Math.min(4, engineInsights.length)} active` : "1 preview · Upgrade for all"}
              </span>
            </div>
            <div className="rounded-2xl border border-border/70 bg-background/40 divide-y divide-border/60 overflow-hidden">
              {(isPro ? engineInsights.slice(0, 4) : engineInsights.slice(0, 1)).map((ins) => {
                const k = `ins:${ins.id}`;
                const isOpen = isPro && Boolean(expandedAuditKeys[k]);
                const isDanger = ins.tone === "danger";
                const isWarn = ins.tone === "warning";
                const isSuccess = ins.tone === "success";
                const dotColor = isDanger
                  ? "bg-rose-500"
                  : isWarn
                  ? "bg-amber-500"
                  : isSuccess
                  ? "bg-emerald-500"
                  : "bg-blue-500";
                const tonePill = isDanger
                  ? "bg-rose-500/10 text-rose-500 border-rose-500/20"
                  : isWarn
                  ? "bg-amber-500/10 text-amber-500 border-amber-500/20"
                  : isSuccess
                  ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                  : "bg-blue-500/10 text-blue-500 border-blue-500/20";

                return (
                  <div key={ins.id} className="transition-colors hover:bg-secondary/20">
                    {isPro ? (
                      <button
                        type="button"
                        onClick={() => toggleAuditKey(k)}
                        aria-expanded={isOpen}
                        className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <span className={`w-2 h-2 rounded-full shrink-0 ${dotColor}${isDanger ? " animate-pulse" : ""}`} />
                          <span className="text-xs sm:text-sm font-semibold text-foreground truncate">
                            {ins.headline}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className={`text-[10px] sm:text-[11px] font-mono font-semibold px-2 py-0.5 rounded-full border ${tonePill}`}>
                            {ins.metric}
                          </span>
                          <ChevronDown
                            size={14}
                            className={`text-muted-foreground transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
                          />
                        </div>
                      </button>
                    ) : (
                      <div className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left">
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <span className={`w-2 h-2 rounded-full shrink-0 ${dotColor}`} />
                          <span className="text-xs sm:text-sm font-semibold text-foreground truncate">
                            {ins.headline}
                          </span>
                        </div>
                        <span className={`text-[10px] sm:text-[11px] font-mono font-semibold px-2 py-0.5 rounded-full border shrink-0 ${tonePill}`}>
                          {ins.metric}
                        </span>
                      </div>
                    )}
                    {isPro && (
                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                            className="overflow-hidden"
                          >
                            <div className="px-4 pb-4 pl-9 space-y-2.5 text-xs">
                              <p className="text-muted-foreground leading-relaxed">{ins.message}</p>
                              {ins.action && (
                                <p className="font-medium text-foreground bg-secondary/40 border border-border/60 rounded-xl px-3 py-2">
                                  {ins.action}
                                </p>
                              )}
                              <p className="text-[11px] text-muted-foreground font-mono">
                                Evaluated across {ins.sampleSize} trade{ins.sampleSize === 1 ? "" : "s"}
                                {ins.recent ? " · includes your recent trades" : ""}
                              </p>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 7 Practical Habit Categories (Clean cards with dots, mini WR bar & smooth dropdown) */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
              Habit &amp; Risk Breakdown
            </h3>
            <span className="text-[11px] font-mono text-muted-foreground">7 checks</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 items-start">
            {[
              {
                key: "revenge",
                name: "Revenge Trading",
                count: auditResult.metrics.revengeCount,
                definition:
                  "Re-entering the market quickly after a losing trade in an attempt to win back lost money instead of waiting for a valid setup.",
              },
              {
                key: "overtrading",
                name: "Overtrading",
                count: auditResult.metrics.overtradingDaysCount,
                definition:
                  "Taking too many trades in a single session (5 or more), which increases transaction costs, mental fatigue, and low-quality entries.",
              },
              {
                key: "martingale",
                name: "Martingale Sizing",
                count: auditResult.metrics.martingaleCount,
                definition:
                  "Increasing your position size or risk immediately after a loss. A losing streak under martingale sizing can quickly wipe out weeks of profit.",
              },
              {
                key: "fomo",
                name: "FOMO Trading",
                count: auditResult.metrics.fomoCount,
                definition:
                  "Fear of missing out: chasing a move after price has already run away from your planned entry level, leaving you with poor risk-to-reward.",
              },
              {
                key: "impulse",
                name: "Impulse Trading",
                count: auditResult.metrics.impulseCount,
                definition:
                  "Entering a trade outside your written rules, without a stop-loss, or without waiting for your pre-trade checklist confirmation.",
              },
              {
                key: "emotional",
                name: "Emotional Trading",
                count: auditResult.metrics.emotionalCount,
                definition:
                  "Placing orders while frustrated, anxious, greedy, or on tilt rather than executing from a calm, objective plan.",
              },
              {
                key: "overconfidence",
                name: "Overconfidence",
                count: auditResult.metrics.overconfidenceCount,
                definition:
                  "Raising position size aggressively after a winning streak, which often turns a normal pullback into a large give-back.",
              },
            ].map((cat) => {
              const stats = lekhaAuditStats.getCategoryStats(cat.key, cat.count);
              const clean = cat.count === 0;
              const isGreen = clean || stats.isGreen;
              const k = `habit:${cat.key}`;
              const isOpen = Boolean(expandedAuditKeys[k]);
              const barPct = clean ? 100 : Math.max(0, Math.min(100, stats.winRate));
              if (!isPro) {
                return (
                  <div
                    key={cat.key}
                    className="rounded-2xl border border-border/60 bg-secondary/20 px-3.5 py-3 flex items-center justify-between gap-2 min-w-0"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          isGreen ? "bg-emerald-500" : "bg-rose-500"
                        }`}
                      />
                      <span className="text-xs font-semibold text-foreground truncate">
                        {cat.name}
                      </span>
                    </div>
                    <span
                      className={`text-[11px] font-mono font-semibold shrink-0 ${
                        isGreen ? "text-emerald-500" : "text-rose-500"
                      }`}
                    >
                      {clean ? "Clean" : "Flagged"}
                    </span>
                  </div>
                );
              }
              return (
                <div
                  key={cat.key}
                  className={`rounded-2xl border transition-colors min-w-0 bg-secondary/20 hover:bg-secondary/35 ${
                    isOpen ? "border-border" : "border-border/60"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleAuditKey(k)}
                    aria-expanded={isOpen}
                    className="w-full p-3.5 text-left cursor-pointer space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            isGreen ? "bg-emerald-500" : "bg-rose-500"
                          }`}
                        />
                        <span className="text-xs font-semibold text-foreground truncate">
                          {cat.name}
                        </span>
                      </div>
                      <ChevronDown
                        size={13}
                        className={`text-muted-foreground shrink-0 transition-transform duration-200 ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                        <span className={isGreen ? "text-emerald-500 font-semibold" : "text-rose-500 font-semibold"}>
                          {clean ? "Clean" : `${stats.winRate}% WR`}
                        </span>
                        <span className="text-muted-foreground">
                          {clean ? "0 flagged" : `${stats.wins}/${stats.total} won`}
                        </span>
                      </div>
                      <div className="h-1 w-full rounded-full bg-border/60 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            isGreen ? "bg-emerald-500" : "bg-rose-500"
                          }`}
                          style={{ width: `${barPct}%` }}
                        />
                      </div>
                    </div>
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="px-3.5 pb-3.5 pt-2 border-t border-border/50 text-xs space-y-1.5">
                          <p className="text-muted-foreground leading-relaxed">{cat.definition}</p>
                          <p className={`font-medium ${isGreen ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
                            {clean
                              ? "No issues detected in this category for the selected date range."
                              : isGreen
                              ? `Win rate is ${stats.winRate}% across ${stats.total} flagged trade${stats.total === 1 ? "" : "s"} (at or above 50%).`
                              : `Win rate is ${stats.winRate}% across ${stats.total} flagged trade${stats.total === 1 ? "" : "s"} (below 50%). Needs immediate correction.`}
                          </p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>

        {/* Pro & Premium Exclusive: Post-Loss Recovery & Tilt Cooldown Window */}
        {isPro ? (
          <div className="space-y-5">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                  Post-Loss Recovery
                </h3>
                <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400">
                  Exclusive
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-start">
                {[
                  {
                    key: "after1",
                    title: "After 1 Loss",
                    stat: lekhaAuditStats.after1Loss,
                    definition:
                      "Measures your win rate on the very next trade you take immediately after a losing trade.",
                    redMsg:
                      "Your win rate after a single loss is below 50%. Do not jump into the next trade right away. Take a short break and review your setup first.",
                    greenMsg:
                      "You are handling single losses well, with a win rate of 50% or higher on the following trade.",
                  },
                  {
                    key: "after2",
                    title: "After 2 Consecutive Losses",
                    stat: lekhaAuditStats.after2Losses,
                    definition:
                      "Measures your win rate on trades taken after two losing trades in a row, where emotional tilt and revenge risk are highest.",
                    redMsg:
                      "This is a serious risk to your capital. Your win rate after two losses in a row is below 50%. Stop trading for the session once you hit two consecutive losses.",
                    greenMsg:
                      "You are staying disciplined after two consecutive losses, maintaining a win rate of 50% or higher.",
                  },
                ].map((item) => {
                  const hasData = item.stat.total > 0 && item.stat.winRate !== null;
                  const wr = hasData ? (item.stat.winRate ?? 0) : 0;
                  const isGreen = !hasData || wr >= 50;
                  const k = `postloss:${item.key}`;
                  const isOpen = Boolean(expandedAuditKeys[k]);
                  return (
                    <div
                      key={item.title}
                      className={`rounded-2xl border bg-secondary/20 transition-colors ${
                        isOpen ? "border-border" : "border-border/60"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleAuditKey(k)}
                        aria-expanded={isOpen}
                        className="w-full p-4 text-left cursor-pointer space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`w-2 h-2 rounded-full shrink-0 ${
                                !hasData ? "bg-muted-foreground/50" : isGreen ? "bg-emerald-500" : "bg-rose-500 animate-pulse"
                              }`}
                            />
                            <span className="text-xs font-semibold text-foreground truncate">{item.title}</span>
                          </div>
                          <ChevronDown
                            size={14}
                            className={`text-muted-foreground shrink-0 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
                          />
                        </div>

                        <div className="flex items-baseline justify-between gap-2">
                          <span
                            className={`text-xl font-bold font-mono tabular-nums ${
                              !hasData ? "text-muted-foreground" : isGreen ? "text-emerald-500" : "text-rose-500"
                            }`}
                          >
                            {hasData ? `${wr}% WR` : "—"}
                          </span>
                          <span className="text-[11px] font-mono text-muted-foreground tabular-nums">
                            {hasData ? `${item.stat.wins}/${item.stat.total} trades won` : "No data yet"}
                          </span>
                        </div>

                        {/* Gauge bar with 50% benchmark marker */}
                        <div className="relative h-1.5 w-full rounded-full bg-border/60 overflow-visible">
                          {hasData && (
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                isGreen ? "bg-emerald-500" : "bg-rose-500"
                              }`}
                              style={{ width: `${Math.max(2, Math.min(100, wr))}%` }}
                            />
                          )}
                          <span
                            className="absolute -top-0.5 bottom-[-2px] left-1/2 w-[1.5px] bg-foreground/30 rounded-full"
                            title="50% benchmark"
                          />
                        </div>
                      </button>

                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                            className="overflow-hidden"
                          >
                            <div className="px-4 pb-4 pt-2 border-t border-border/50 space-y-1.5 text-xs">
                              <p className="text-muted-foreground leading-relaxed">{item.definition}</p>
                              <p
                                className={`leading-snug ${
                                  !hasData
                                    ? "text-muted-foreground"
                                    : isGreen
                                    ? "text-emerald-600 dark:text-emerald-400 font-medium"
                                    : "text-rose-600 dark:text-rose-400 font-semibold"
                                }`}
                              >
                                {!hasData
                                  ? "No trades taken in this post-loss state within the selected date range."
                                  : isGreen
                                  ? item.greenMsg
                                  : item.redMsg}
                              </p>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* NEW Exclusive Pro & Premium Analysis: Tilt Cooldown Window */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                  Tilt Cooldown Window
                </h3>
                <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400">
                  Exclusive
                </span>
              </div>
              <div className="rounded-2xl border border-border/60 bg-secondary/20 p-4 space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {lekhaAuditStats.cooldownWindows.map((w) => {
                    const hasData = w.total > 0 && w.winRate !== null;
                    const wr = hasData ? (w.winRate ?? 0) : 0;
                    const isGreen = !hasData || wr >= 50;
                    return (
                      <div
                        key={w.key}
                        className="rounded-xl border border-border/60 bg-card/70 p-3 space-y-2 min-w-0"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold text-foreground truncate">
                            {w.label}
                          </span>
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              !hasData
                                ? "bg-muted-foreground/40"
                                : isGreen
                                ? "bg-emerald-500"
                                : "bg-rose-500"
                            }`}
                          />
                        </div>
                        <div className="flex items-baseline justify-between gap-2 font-mono tabular-nums">
                          <span
                            className={`text-lg font-bold ${
                              !hasData
                                ? "text-muted-foreground"
                                : isGreen
                                ? "text-emerald-500"
                                : "text-rose-500"
                            }`}
                          >
                            {hasData ? `${wr}% WR` : "—"}
                          </span>
                          <span className="text-[10px] text-muted-foreground whitespace-nowrap">
                            {hasData ? `${w.wins}/${w.total}t` : "0t"}
                          </span>
                        </div>
                        <div className="relative h-1.5 w-full rounded-full bg-border/60 overflow-visible">
                          {hasData && (
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                isGreen ? "bg-emerald-500" : "bg-rose-500"
                              }`}
                              style={{ width: `${Math.max(2, Math.min(100, wr))}%` }}
                            />
                          )}
                          <span
                            className="absolute -top-0.5 bottom-[-2px] left-1/2 w-[1.5px] bg-foreground/30 rounded-full"
                            title="50% benchmark"
                          />
                        </div>
                        <div className="flex items-center justify-between text-[10px] font-mono gap-2">
                          <span className="text-muted-foreground truncate">{w.tag}</span>
                          {hasData && (
                            <span
                              className={`font-semibold tabular-nums shrink-0 ${
                                w.pnl >= 0 ? "text-emerald-500" : "text-rose-500"
                              }`}
                            >
                              {formatCompactAxis(w.pnl)}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed pt-1 border-t border-border/50">
                  {lekhaAuditStats.cooldownRecommendation}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-border/70 bg-secondary/20 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2">
                <Lock size={14} className="text-foreground shrink-0" />
                <h3 className="text-xs sm:text-sm font-bold text-foreground">
                  Exclusive LekhaAlert Analysis
                </h3>
                <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full bg-secondary border border-border/70 text-muted-foreground shrink-0">
                  Pro &amp; Premium
                </span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed max-w-xl">
                Unlock full Key Insights with exact trade counts &amp; coaching playbooks, Post-Loss Recovery (after 1 &amp; 2 consecutive losses), deep habit win-rate breakdowns, and your personal Tilt Cooldown Window.
              </p>
            </div>
            <a
              href="/pricing"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-foreground text-background text-xs font-bold hover:opacity-90 transition-opacity shrink-0 whitespace-nowrap"
            >
              <Sparkles size={13} />
              <span>Upgrade to Pro</span>
            </a>
          </div>
        )}
      </div>

      {/* 3. What mistakes cost & Emotion and results */}
      <LazyViewportSection minHeight="260px">
      {(() => {
        const mistakeMap = new Map<string, { name: string; cost: number; count: number; netPnl: number }>();
        let cleanCount = 0;
        let cleanWins = 0;
        let mistakeTradeCount = 0;
        let mistakeWins = 0;

        trades.forEach((t: any) => {
          const pnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);
          const tags: string[] = Array.isArray(t.mistakes) ? t.mistakes.filter(Boolean) : [];
          const emo = String(t.emotion || t.psychology?.afterMood || "").toLowerCase();
          if (tags.length === 0 && (emo === "fomo" || emo === "revenge")) {
            tags.push(emo === "fomo" ? "FOMO Entry" : "Revenge Trade");
          }

          if (tags.length === 0) {
            cleanCount++;
            if (pnl > 0) cleanWins++;
          } else {
            mistakeTradeCount++;
            if (pnl > 0) mistakeWins++;
            tags.forEach((tag) => {
              const label = String(tag).trim();
              const curr = mistakeMap.get(label) || { name: label, cost: 0, count: 0, netPnl: 0 };
              curr.count += 1;
              curr.netPnl += pnl;
              if (pnl < 0) curr.cost += Math.abs(pnl);
              mistakeMap.set(label, curr);
            });
          }
        });

        const mistakeRows = Array.from(mistakeMap.values())
          .sort((a, b) => b.cost - a.cost)
          .slice(0, 5);
        const cleanWr = cleanCount > 0 ? Math.round((cleanWins / cleanCount) * 100) : 0;
        const mistakeWr = mistakeTradeCount > 0 ? Math.round((mistakeWins / mistakeTradeCount) * 100) : 0;

        const waterfallBars = mistakesWaterfall.items.filter((item) => item.name !== "Net P&L");
        const maxAbsWaterfall = Math.max(
          ...waterfallBars.map((item) => Math.abs(item.amount)),
          1
        );

        const moodRows: {
          id: string;
          date: string;
          symbol: string;
          before: string;
          after: string;
          pnl: number;
          verdict: { label: string; badgeClass: string };
        }[] = [];

        const moodAgg = new Map<string, { mood: string; pnl: number; wins: number; count: number }>();

        let localMoodLogs: any[] = [];
        if (typeof window !== "undefined") {
          try {
            const uid = localStorage.getItem("tradinglekha_active_user_id");
            const rawLogs = uid ? localStorage.getItem(`tradinglekha_mood_logs_${uid}`) : null;
            if (rawLogs) localMoodLogs = JSON.parse(rawLogs);
          } catch {}
        }

        const dailyMoodByDate = new Map<string, string>();
        const tradeMoodById = new Map<string, { before: string; after: string }>();
        localMoodLogs.forEach((m: any) => {
          if (m.type === "daily" && m.date && m.label) {
            dailyMoodByDate.set(m.date, m.label);
          } else if (m.type === "trade" && m.tradeId) {
            tradeMoodById.set(m.tradeId, { before: m.beforeLabel, after: m.afterLabel });
          }
        });

        trades.forEach((t: any, idx: number) => {
          const d = new Date(t.closedAt || t.openedAt || t.entryTime || t.createdAt || 0);
          const dateStr = !isNaN(d.getTime()) ? d.toISOString().slice(0, 10) : "—";
          const localMatch = t.id ? tradeMoodById.get(t.id) : undefined;
          const before =
            t.psychology?.beforeMood ||
            localMatch?.before ||
            dailyMoodByDate.get(dateStr) ||
            t.emotion ||
            "Calm";
          const after =
            t.psychology?.afterMood ||
            localMatch?.after ||
            t.emotion ||
            before;

          const hasExplicitMood = Boolean(
            t.psychology?.beforeMood || t.psychology?.afterMood || t.emotion || localMatch || dailyMoodByDate.get(dateStr)
          );
          if (!hasExplicitMood) return;

          const pnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);
          const isPositiveMood = ["calm", "focused", "confident", "neutral", "disciplined"].includes(before.toLowerCase());

          const verdict =
            pnl > 0 && isPositiveMood
              ? { label: "Disciplined profit", badgeClass: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/25" }
              : pnl > 0
              ? { label: "Impulsive win", badgeClass: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/25" }
              : pnl < 0 && isPositiveMood
              ? { label: "Controlled loss", badgeClass: "bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/25" }
              : { label: "Tilt loss", badgeClass: "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/25" };

          moodRows.push({
            id: t.id || `mood-${idx}`,
            date: dateStr,
            symbol: t.symbol || "TRADE",
            before,
            after,
            pnl,
            verdict,
          });

          const curr = moodAgg.get(before) || { mood: before, pnl: 0, wins: 0, count: 0 };
          curr.count += 1;
          curr.pnl += pnl;
          if (pnl > 0) curr.wins += 1;
          moodAgg.set(before, curr);
        });

        const chartRows = Array.from(moodAgg.values()).map((r) => {
          const winRate = r.count > 0 ? Math.round((r.wins / r.count) * 100) : 0;
          const lossRate = r.count > 0 ? 100 - winRate : 0;
          const suggestion =
            r.pnl > 0 && winRate >= 50
              ? { label: "Trade · edge", badgeClass: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/25" }
              : r.pnl < 0 && winRate < 45
              ? { label: "Retreat · stop", badgeClass: "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/25" }
              : { label: "Caution", badgeClass: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/25" };
          return {
            ...r,
            winRate,
            lossRate,
            suggestion,
          };
        });

        const waterfallChartData = mistakesWaterfall.items.map((item) => ({
          name:
            item.name === "Clean trades"
              ? "Clean"
              : item.name === "Brokerage & Fees"
              ? "Fees"
              : item.name === "Early exit / Chased"
              ? "Early"
              : item.name.length > 10
              ? `${item.name.slice(0, 9)}…`
              : item.name,
          fullName: item.name,
          amount: Number(item.amount || 0),
        }));
        const totalCheckedTrades = Math.max(1, cleanCount + mistakeTradeCount);
        const cleanSharePct = Math.round((cleanCount / totalCheckedTrades) * 100);
        const totalSpanDays = Math.max(1, noTradeDays.satOut + noTradeDays.followedRules);
        const tradedDaysPct = Math.round((noTradeDays.followedRules / totalSpanDays) * 100);

        return (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Left (4 cols): What mistakes cost */}
            <div className="lg:col-span-4 rounded-3xl border border-border/80 bg-card p-5 sm:p-6 shadow-xs flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="space-y-0.5">
                  <h3 className="text-sm font-bold text-foreground">What mistakes cost</h3>
                  <p className="text-xs text-muted-foreground">
                    Clean trades against fees and tagged mistakes
                  </p>
                </div>

                {/* Waterfall Bar Chart (fills vertical space cleanly with real trade data) */}
                {waterfallChartData.length > 0 && (
                  <div className="h-44 sm:h-48 w-full pt-1">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={waterfallChartData}
                        margin={{ top: 8, right: 6, left: -12, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" opacity={0.45} />
                        <XAxis
                          dataKey="name"
                          tick={{ fontSize: 10, fill: "#888888" }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          tick={{ fontSize: 10, fill: "#888888" }}
                          axisLine={false}
                          tickLine={false}
                          width={52}
                          tickFormatter={formatCompactAxis}
                        />
                        <ReferenceLine y={0} stroke="hsl(var(--border))" strokeWidth={1.2} />
                        <Tooltip
                          cursor={{ fill: "rgba(148,163,184,0.08)" }}
                          content={({ active, payload }) => {
                            if (!active || !payload?.length) return null;
                            const d = payload[0].payload;
                            return (
                              <div className="bg-popover border border-border px-2.5 py-1.5 rounded-xl text-xs font-mono shadow-md">
                                <p className="text-muted-foreground font-sans text-[11px]">{d.fullName}</p>
                                <p className={`font-bold ${d.amount >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                                  {displayMoney(d.amount)}
                                </p>
                              </div>
                            );
                          }}
                        />
                        <Bar dataKey="amount" radius={[6, 6, 4, 4]} maxBarSize={38}>
                          {waterfallChartData.map((entry, idx) => (
                            <Cell
                              key={`wf-${entry.fullName}-${idx}`}
                              fill={
                                entry.fullName === "Net P&L"
                                  ? entry.amount >= 0
                                    ? "#10b981"
                                    : "#f43f5e"
                                  : entry.amount >= 0
                                  ? "currentColor"
                                  : "#f43f5e"
                              }
                              className={entry.fullName !== "Net P&L" && entry.amount >= 0 ? "text-foreground/85" : ""}
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}

                <div className="space-y-3 pt-1">
                  {waterfallBars.map((item) => {
                    const isClean = item.name === "Clean trades";
                    const pct = isClean
                      ? 100
                      : Math.max(2, Math.min(100, Math.round((Math.abs(item.amount) / maxAbsWaterfall) * 100)));
                    return (
                      <div key={item.name} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs gap-2">
                          <span className="font-medium text-foreground truncate">{item.name}</span>
                          <span
                            className={`font-mono font-bold tabular-nums shrink-0 ${
                              isClean || item.amount >= 0 ? "text-foreground" : "text-rose-500"
                            }`}
                          >
                            {displayMoney(item.amount)}
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-secondary/50 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              isClean || item.amount >= 0 ? "bg-foreground" : "bg-rose-500"
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Clean vs Mistake Win Rate Visual Split */}
                <div className="border-t border-border/60 pt-4 space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-mono">
                      <span className="uppercase tracking-wider text-muted-foreground font-medium">
                        Trade quality mix
                      </span>
                      <span className="text-muted-foreground tabular-nums">
                        {cleanSharePct}% clean
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-secondary/60 overflow-hidden flex">
                      <div
                        className="h-full bg-emerald-500 transition-all duration-500"
                        style={{ width: `${cleanSharePct}%` }}
                      />
                      <div
                        className="h-full bg-rose-500/80 transition-all duration-500"
                        style={{ width: `${Math.max(0, 100 - cleanSharePct)}%` }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="rounded-xl bg-secondary/25 border border-border/50 px-3 py-2 space-y-0.5">
                      <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        Clean WR
                      </span>
                      <span className="font-mono font-bold text-foreground tabular-nums block">
                        {cleanWr}% · {cleanCount}t
                      </span>
                    </div>
                    <div className="rounded-xl bg-secondary/25 border border-border/50 px-3 py-2 space-y-0.5">
                      <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                        Mistake WR
                      </span>
                      <span className="font-mono font-bold text-foreground tabular-nums block">
                        {mistakeWr}% · {mistakeTradeCount}t
                      </span>
                    </div>
                  </div>
                </div>

                {mistakeRows.length === 0 ? (
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Tag mistakes when logging trades to see a visual cost breakdown.
                  </p>
                ) : (
                  <div className="space-y-1.5 pt-2 border-t border-border/60">
                    {mistakeRows.map((m) => (
                      <div key={m.name} className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground truncate">
                          {m.name} ({m.count})
                        </span>
                        <span className="font-mono font-semibold text-rose-500 tabular-nums shrink-0">
                          {displayMoney(-m.cost)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="border-t border-border/60 pt-4 space-y-2">
                <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium block">
                  No-trade days
                </span>
                <div className="flex items-baseline justify-between gap-2 flex-wrap">
                  <span className="text-2xl sm:text-3xl font-extrabold font-mono text-foreground tabular-nums">
                    {noTradeDays.satOut}
                  </span>
                  <span className="text-xs text-muted-foreground font-mono">
                    sat out · traded {noTradeDays.followedRules}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-secondary/60 overflow-hidden flex">
                  <div
                    className="h-full bg-foreground/80 transition-all duration-500"
                    style={{ width: `${tradedDaysPct}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Right (8 cols): Emotion and results */}
            <div className="lg:col-span-8 rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-5">
              <div className="space-y-0.5">
                <h3 className="text-sm font-bold text-foreground">Emotion and results</h3>
                <p className="text-xs text-muted-foreground">
                  Win rate, loss rate and net P&amp;L in each mental state
                </p>
              </div>

              {moodRows.length === 0 ? (
                <div className="py-10 text-center text-xs text-muted-foreground border border-dashed border-border rounded-2xl">
                  Use the daily or post-trade Mood Check-In slider to see how your mindset impacts your P&amp;L.
                </div>
              ) : (
                <div className="space-y-5">
                  {chartRows.length > 0 && (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-border/60 text-[11px] uppercase tracking-wider text-muted-foreground">
                            <th className="py-2 pr-3 font-medium">Feeling</th>
                            <th className="py-2 px-3 font-medium">Trades</th>
                            <th className="py-2 px-3 font-medium">Win</th>
                            <th className="py-2 px-3 font-medium">Loss</th>
                            <th className="py-2 px-3 font-medium text-right">Net P&amp;L</th>
                            <th className="py-2 pl-3 font-medium text-right">Engine</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/50">
                          {chartRows.map((row) => (
                            <tr key={row.mood}>
                              <td className="py-2.5 pr-3 font-medium text-foreground">{row.mood}</td>
                              <td className="py-2.5 px-3 font-mono text-foreground tabular-nums">{row.count}</td>
                              <td className="py-2.5 px-3 font-mono font-semibold text-emerald-500 tabular-nums">{row.winRate}%</td>
                              <td className="py-2.5 px-3 font-mono font-semibold text-rose-500 tabular-nums">{row.lossRate}%</td>
                              <td className={`py-2.5 px-3 font-mono font-bold text-right whitespace-nowrap tabular-nums ${row.pnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                                {displayMoney(row.pnl)}
                              </td>
                              <td className="py-2.5 pl-3 text-right">
                                <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-md border whitespace-nowrap ${row.suggestion.badgeClass}`}>
                                  {row.suggestion.label}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  <div className="space-y-1">
                    <div className="pb-2 border-b border-border/60 flex items-center justify-between text-[11px] uppercase tracking-wider text-muted-foreground font-medium">
                      <span>
                        Recent trades{moodRows[0]?.date && moodRows[0].date !== "—" ? ` · ${moodRows[0].date}` : ""}
                      </span>
                      <span className="font-mono normal-case tabular-nums">
                        {moodRows.length} total
                      </span>
                    </div>
                    <div className="divide-y divide-border/50 max-h-[248px] overflow-y-auto custom-scrollbar pr-1">
                      {moodRows.map((row) => (
                        <div key={row.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                          <span className="font-medium text-foreground truncate min-w-0 flex-1">{row.symbol}</span>
                          <span
                            className={`font-mono font-bold whitespace-nowrap tabular-nums ${
                              row.pnl >= 0 ? "text-emerald-500" : "text-rose-500"
                            }`}
                          >
                            {displayMoney(row.pnl)}
                          </span>
                          <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-md border whitespace-nowrap shrink-0 ${row.verdict.badgeClass}`}>
                            {row.verdict.label}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })()}
      </LazyViewportSection>
    </div>
  );
}
