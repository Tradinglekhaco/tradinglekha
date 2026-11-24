"use client";

import React, { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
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
  Flame,
  Check,
  ShieldCheck,
  Activity,
  Award,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
} from "recharts";
import { analyzeBehavioralHabits } from "@/lib/behavioral-audit";

interface TabHabitsProps {
  trades: any[];
  currencySymbol: string;
  hidePnl: boolean;
  formatMoney: (val: number) => string;
}

export function TabHabits({
  trades,
  currencySymbol,
  hidePnl,
  formatMoney,
}: TabHabitsProps) {
  const displayMoney = (val: number) => (hidePnl ? "••••••" : formatMoney(val));

  // Automated Behavioral Audit Scope
  const [auditScope, setAuditScope] = useState<"last10" | "7d" | "30d" | "all">("last10");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const scopeParam = params.get("scope");
      if (scopeParam === "all" || scopeParam === "last10" || scopeParam === "7d" || scopeParam === "30d") {
        setAuditScope(scopeParam);
      }
    }
  }, []);

  const isIndian = currencySymbol.includes("₹") || currencySymbol.toLowerCase().includes("inr");
  const auditResult = useMemo(() => {
    return analyzeBehavioralHabits(trades, isIndian ? "INR" : "USD", 95.0, auditScope);
  }, [trades, isIndian, auditScope]);

  const formatCompactAxis = (val: number) => {
    if (hidePnl) return "•••";
    const abs = Math.abs(val);
    const sign = val < 0 ? "-" : "";
    const isRupee = currencySymbol.includes("₹") || currencySymbol.toLowerCase().includes("rs");
    if (isRupee) {
      if (abs >= 10000000) return `${sign}${currencySymbol}${(abs / 10000000).toFixed(1)}Cr`;
      if (abs >= 100000) return `${sign}${currencySymbol}${(abs / 100000).toFixed(1)}L`;
      if (abs >= 1000) return `${sign}${currencySymbol}${(abs / 1000).toFixed(0)}k`;
      return `${sign}${currencySymbol}${abs}`;
    } else {
      if (abs >= 1000000) return `${sign}${currencySymbol}${(abs / 1000000).toFixed(1)}M`;
      if (abs >= 1000) return `${sign}${currencySymbol}${(abs / 1000).toFixed(0)}k`;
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
      const d = new Date(t.entryTime || t.openedAt || t.createdAt || Date.now());
      const dateStr = !isNaN(d.getTime()) ? d.toISOString().split("T")[0] : `day-${idx}`;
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
    const dates = trades.map((t) => new Date(t.entryTime || t.openedAt || t.createdAt || 0).getTime()).filter(Boolean);
    const minDate = Math.min(...dates);
    const maxDate = Math.max(...dates);
    const daySpan = Math.max(1, Math.round((maxDate - minDate) / 86400000));

    // Active trade dates
    const tradeDays = new Set(
      trades.map((t) => new Date(t.entryTime || t.openedAt || t.createdAt || 0).toISOString().split("T")[0])
    );

    const satOut = Math.max(0, daySpan - tradeDays.size);
    return {
      satOut,
      followedRules: tradeDays.size,
    };
  }, [trades]);

  return (
    <div className="space-y-6 relative">
      {/* 0. Automated Behavioral Audit & Recent Mistakes Engine */}
      <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-6">
        {/* Header & Scope Filter */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-foreground/5 text-foreground">
                <Activity size={18} />
              </span>
              <h2 className="text-base sm:text-lg font-bold text-foreground">
                Automated Behavioral Audit
              </h2>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Algorithmic detection of revenge trading, sizing spikes, overtrading, and risk leaks without manual tagging.
            </p>
          </div>

          {/* Scope Pills */}
          <div className="flex items-center gap-1 bg-secondary/60 p-1 rounded-2xl border border-border/60 self-start sm:self-auto shrink-0">
            {[
              { id: "last10", label: "Last 10 Trades" },
              { id: "7d", label: "Last 7 Days" },
              { id: "30d", label: "Last 30 Days" },
              { id: "all", label: "All Trades" },
            ].map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setAuditScope(s.id as any)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  auditScope === s.id
                    ? "bg-card text-foreground font-bold shadow-xs border border-border/70"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Top 4 Metrics Summary */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {/* 1. Discipline Score */}
          <div className="p-4 rounded-2xl bg-secondary/30 border border-border/60 space-y-2">
            <span className="text-xs text-muted-foreground font-medium block">Discipline Index</span>
            <div className="flex items-baseline gap-2">
              <span
                className={`text-2xl sm:text-3xl font-black font-mono ${
                  auditResult.planComplianceRate >= 80
                    ? "text-emerald-500"
                    : auditResult.planComplianceRate >= 60
                    ? "text-amber-500"
                    : "text-rose-500"
                }`}
              >
                {auditResult.planComplianceRate}%
              </span>
              <span className="text-[11px] text-muted-foreground">Adherence</span>
            </div>
            <div className="w-full bg-secondary rounded-full h-1.5 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  auditResult.planComplianceRate >= 80
                    ? "bg-emerald-500"
                    : auditResult.planComplianceRate >= 60
                    ? "bg-amber-500"
                    : "bg-rose-500"
                }`}
                style={{ width: `${auditResult.planComplianceRate}%` }}
              />
            </div>
            <p className="text-[10px] text-muted-foreground truncate">
              {auditResult.totalAnalyzed} trade{auditResult.totalAnalyzed !== 1 ? "s" : ""} audited in scope
            </p>
          </div>

          {/* 2. Total Leak Drag */}
          <div className="p-4 rounded-2xl bg-secondary/30 border border-border/60 space-y-2">
            <span className="text-xs text-muted-foreground font-medium block">Behavioral Leak Drag</span>
            <div className="flex items-baseline gap-2">
              <span
                className={`text-2xl sm:text-3xl font-black font-mono ${
                  auditResult.metrics.totalLeakCost > 0 ? "text-rose-500" : "text-emerald-500"
                }`}
              >
                {displayMoney(-auditResult.metrics.totalLeakCost)}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              {auditResult.detailedAnomalies.length > 0
                ? `${auditResult.detailedAnomalies.length} leak incidents identified`
                : "Zero behavioral leaks"}
            </p>
          </div>

          {/* 3. Disciplined Edge */}
          <div className="p-4 rounded-2xl bg-secondary/30 border border-border/60 space-y-2">
            <span className="text-xs text-muted-foreground font-medium block">Disciplined Execution P&L</span>
            <div className="flex items-baseline gap-2">
              <span
                className={`text-2xl sm:text-3xl font-black font-mono ${
                  auditResult.metrics.cleanTradesGain >= 0 ? "text-emerald-500" : "text-foreground"
                }`}
              >
                {displayMoney(auditResult.metrics.cleanTradesGain)}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              {auditResult.metrics.cleanTradesCount} clean trades with zero leaks
            </p>
          </div>

          {/* 4. Loss vs Win Hold Ratio */}
          <div className="p-4 rounded-2xl bg-secondary/30 border border-border/60 space-y-2">
            <span className="text-xs text-muted-foreground font-medium block">Loss Hold Asymmetry</span>
            <div className="flex items-baseline gap-2">
              <span
                className={`text-2xl sm:text-3xl font-black font-mono ${
                  auditResult.metrics.holdTimeRatio >= 2.0 ? "text-rose-500" : "text-foreground"
                }`}
              >
                {auditResult.metrics.holdTimeRatio}x
              </span>
              <span className="text-[11px] text-muted-foreground">
                {auditResult.metrics.holdTimeRatio >= 2.0 ? "High Drag" : "Balanced"}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Avg Loss: {auditResult.metrics.avgLoserHoldMinutes}m • Win: {auditResult.metrics.avgWinnerHoldMinutes}m
            </p>
          </div>
        </div>

        {/* 4 Core Diagnostic Categories */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Revenge Trading */}
          <div className="p-4 rounded-2xl bg-card border border-border/70 space-y-2 hover:border-border transition-colors">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                <Zap size={14} className="text-amber-500" /> Revenge Trading
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  auditResult.metrics.revengeCount > 0
                    ? "bg-rose-500/15 text-rose-500"
                    : "bg-emerald-500/15 text-emerald-500"
                }`}
              >
                {auditResult.metrics.revengeCount > 0
                  ? `${auditResult.metrics.revengeCount} Violations`
                  : "Clean"}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              Re-entering within 30m of a loss with increased lot size or emotional urgency.
            </p>
            <div className="pt-1 text-xs font-mono font-bold text-rose-500">
              {auditResult.metrics.revengeCost > 0
                ? `${displayMoney(-auditResult.metrics.revengeCost)} leaked`
                : "No revenge trades"}
            </div>
          </div>

          {/* Overtrading */}
          <div className="p-4 rounded-2xl bg-card border border-border/70 space-y-2 hover:border-border transition-colors">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                <Clock size={14} className="text-blue-500" /> Overtrading
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  auditResult.metrics.overtradingDaysCount > 0
                    ? "bg-rose-500/15 text-rose-500"
                    : "bg-emerald-500/15 text-emerald-500"
                }`}
              >
                {auditResult.metrics.overtradingDaysCount > 0
                  ? `${auditResult.metrics.overtradingDaysCount} Sessions`
                  : "Optimal Pace"}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              Days with &gt; 4 executions where win rate collapses and commission churn piles up.
            </p>
            <div className="pt-1 text-xs font-mono font-bold text-rose-500">
              {auditResult.metrics.overtradingCost > 0
                ? `${displayMoney(-auditResult.metrics.overtradingCost)} leaked`
                : "No overtrading"}
            </div>
          </div>

          {/* Position Sizing Spikes */}
          <div className="p-4 rounded-2xl bg-card border border-border/70 space-y-2 hover:border-border transition-colors">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                <Scale size={14} className="text-indigo-500" /> Sizing Tilt
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  auditResult.metrics.oversizeCount > 0
                    ? "bg-rose-500/15 text-rose-500"
                    : "bg-emerald-500/15 text-emerald-500"
                }`}
              >
                {auditResult.metrics.oversizeCount > 0
                  ? `${auditResult.metrics.oversizeCount} Outliers`
                  : "Consistent"}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              Position sizes exceeding 1.8x median lot allocation to recoup losses quickly.
            </p>
            <div className="pt-1 text-xs font-mono font-bold text-rose-500">
              {auditResult.metrics.oversizeCost > 0
                ? `${displayMoney(-auditResult.metrics.oversizeCost)} leaked`
                : "Zero sizing spikes"}
            </div>
          </div>

          {/* Missing Stop Loss */}
          <div className="p-4 rounded-2xl bg-card border border-border/70 space-y-2 hover:border-border transition-colors">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                <ShieldAlert size={14} className="text-purple-500" /> Stop Discipline
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  auditResult.metrics.noStopCount > 0
                    ? "bg-rose-500/15 text-rose-500"
                    : "bg-emerald-500/15 text-emerald-500"
                }`}
              >
                {auditResult.metrics.noStopCount > 0
                  ? `${auditResult.metrics.noStopCount} Unprotected`
                  : "100% Protected"}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              Market orders placed without predefined protective stop loss coordinates.
            </p>
            <div className="pt-1 text-xs font-mono font-bold text-rose-500">
              {auditResult.metrics.noStopCost > 0
                ? `${displayMoney(-auditResult.metrics.noStopCost)} leaked`
                : "100% stops placed"}
            </div>
          </div>
        </div>

        {/* Detailed Mistakes & Anomalies Feed (What you did wrong) */}
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
              <span>Detected Execution Mistakes</span>
              <span className="px-2 py-0.5 rounded-full bg-secondary text-[11px] font-mono text-muted-foreground font-normal">
                {auditResult.recentMistakes.length} found
              </span>
            </h3>
            <span className="text-[11px] text-muted-foreground">
              Scope: {auditScope === "last10" ? "Last 10 trades" : auditScope === "7d" ? "Last 7 days" : auditScope === "30d" ? "Last 30 days" : "All trades"}
            </span>
          </div>

          {auditResult.recentMistakes.length > 0 ? (
            <div className="space-y-2">
              {auditResult.recentMistakes.map((anomaly, idx) => (
                <div
                  key={`${anomaly.tradeId}-${idx}`}
                  className="p-3.5 sm:p-4 rounded-2xl bg-secondary/25 border border-border/70 hover:border-border transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          anomaly.category === "revenge"
                            ? "bg-rose-500/15 text-rose-500 border border-rose-500/20"
                            : anomaly.category === "oversize"
                            ? "bg-amber-500/15 text-amber-500 border border-amber-500/20"
                            : anomaly.category === "no_stop"
                            ? "bg-purple-500/15 text-purple-500 border border-purple-500/20"
                            : "bg-blue-500/15 text-blue-500 border border-blue-500/20"
                        }`}
                      >
                        {anomaly.badge}
                      </span>
                      <span className="font-bold text-xs text-foreground font-mono">
                        {anomaly.symbol}
                      </span>
                      {anomaly.side && (
                        <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-secondary text-muted-foreground">
                          {anomaly.side}
                        </span>
                      )}
                      {anomaly.time && (
                        <span className="text-[10px] text-muted-foreground font-mono">
                          {anomaly.time}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-foreground font-medium leading-snug">
                      {anomaly.reason}
                    </p>
                    {anomaly.details && (
                      <p className="text-[11px] text-muted-foreground">
                        {anomaly.details}
                      </p>
                    )}
                  </div>

                  {anomaly.cost > 0 && (
                    <div className="shrink-0 text-left sm:text-right">
                      <span className="text-xs font-mono font-bold text-rose-500 block">
                        {displayMoney(-anomaly.cost)}
                      </span>
                      <span className="text-[10px] text-muted-foreground font-mono">
                        leak impact
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="p-4 sm:p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 flex items-center gap-3">
              <CheckCircle2 size={20} className="text-emerald-500 shrink-0" />
              <div>
                <p className="text-xs font-bold text-emerald-500">
                  Clean Execution Streak
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  No revenge trading, sizing spikes, or unprotected entries detected in this window. Consistent discipline maintained.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Positive Habits & Strengths */}
        {auditResult.strengths.length > 0 && (
          <div className="pt-2 border-t border-border/60 space-y-2">
            <span className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
              <Award size={14} className="text-emerald-500" />
              <span>Confirmed Execution Strengths</span>
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {auditResult.strengths.map((str, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2 p-2.5 rounded-xl bg-secondary/30 border border-border/50 text-xs text-foreground"
                >
                  <Check size={14} className="text-emerald-500 shrink-0" />
                  <span>{str}</span>
                </div>
              ))}
            </div>
          </div>
        )}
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
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Trade number of the day */}
        <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-foreground">Trade number of the day</h3>
            <p className="text-xs text-muted-foreground">
              Your 1st trade of the day, your 2nd, and so on: the average P&L each one makes
            </p>
          </div>

          {/* Sequence blocks */}
          <div className="flex items-center justify-between gap-3 py-6">
            {tradeOrderStats.map((item) => (
              <React.Fragment key={item.order}>
                {item.stopAfter && (
                  <div className="flex flex-col items-center justify-center shrink-0 px-1 border-l border-dashed border-border/80 text-[10px] text-muted-foreground font-mono">
                    <span>Stop</span>
                    <span>here</span>
                  </div>
                )}
                <div className="flex items-start gap-2 min-w-0">
                  <span className={`text-4xl sm:text-5xl font-black font-mono leading-none ${item.order === "4+" ? "text-muted-foreground/40" : "text-foreground"}`}>
                    {item.order}
                  </span>
                  <div className="text-[11px] font-mono space-y-0.5 min-w-0">
                    <span className={`font-bold block ${item.avg >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                      {displayMoney(item.avg)}
                    </span>
                    <span className="text-muted-foreground block text-[10px]">avg a trade</span>
                    <span className="text-muted-foreground block text-[10px]">{item.wr}% win</span>
                    <span className="text-muted-foreground block text-[10px]">{item.trades} trades</span>
                  </div>
                </div>
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Right: Sizing ladder (Real position sizing) */}
        <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-foreground">Sizing ladder</h3>
            <p className="text-xs text-muted-foreground">
              Your average trade size by preceding outcome that day
            </p>
          </div>

          <div className="space-y-4 py-2">
            {sizingLadder.map((row) => (
              <div key={row.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-foreground">{row.label}</span>
                  <span className="font-bold font-mono text-foreground">{row.size}</span>
                </div>
                <div className="flex items-center justify-between text-[11px] font-mono text-muted-foreground">
                  <span className={row.avg >= 0 ? "text-emerald-500" : "text-rose-500"}>
                    {displayMoney(row.avg)}
                  </span>
                  <span>{row.wr}% win • {row.trades} trades</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 3. What your mistakes cost (Real Waterfall) */}
      <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4">
        <div>
          <h3 className="text-sm font-bold text-foreground">What your mistakes cost</h3>
          <p className="text-xs text-muted-foreground">
            Compliant trades, followed by exact rupee leakage from execution errors and fees
          </p>
        </div>

        <div className="space-y-2.5 pt-2">
          {mistakesWaterfall.items.map((item, idx) => {
            const isClean = item.name === "Clean trades";
            const isNet = item.name === "Net P&L";
            return (
              <div key={item.name} className="flex items-center justify-between gap-4 text-xs font-mono">
                <span className={`w-36 sm:w-44 font-sans shrink-0 truncate ${isClean || isNet ? "font-bold text-foreground" : "text-muted-foreground"}`}>
                  {item.name}
                </span>

                <div className="flex-1 relative h-4 bg-secondary/30 rounded-md overflow-hidden">
                  {isClean ? (
                    <div className="h-full bg-foreground rounded-md w-full" />
                  ) : isNet ? (
                    <div className="h-full bg-foreground rounded-md" style={{ width: "70%" }} />
                  ) : (
                    <div
                      className="h-full bg-rose-500/80 rounded-md"
                      style={{ width: "35%" }}
                    />
                  )}
                </div>

                <span className={`w-28 text-right font-bold shrink-0 ${isClean || isNet || item.amount >= 0 ? "text-foreground font-black" : "text-rose-500"}`}>
                  {displayMoney(item.amount)}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. Total Fees Paid & No-trade Days (Calculated Real Data) */}
      <div className="space-y-4">
        {/* Total fees paid */}
        <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs text-muted-foreground font-medium block">Total fees paid</span>
            <p className="text-[11px] text-muted-foreground">Commissions and exchange fees on trades in this range.</p>
          </div>
          <div className="flex items-baseline gap-3">
            <span className="text-2xl sm:text-3xl font-extrabold font-mono text-foreground">
              {displayMoney(-mistakesWaterfall.totalFees)}
            </span>
            <span className="text-xs font-mono text-muted-foreground">
              {trades.length} trades • {displayMoney(-mistakesWaterfall.totalFees / (trades.length || 1))} avg/trade
            </span>
          </div>
        </div>

        {/* No-trade days */}
        <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4">
          <div>
            <span className="text-xs text-muted-foreground font-medium block">No-trade days</span>
            <p className="text-[11px] text-muted-foreground">
              Discipline in sitting out when market conditions do not match your edge
            </p>
          </div>

          <div className="flex items-baseline gap-4 flex-wrap">
            <span className="text-3xl font-extrabold font-mono text-foreground">{noTradeDays.satOut}</span>
            <span className="text-xs font-medium text-foreground">days sat out</span>
            <div className="flex items-center gap-3 text-xs text-muted-foreground ml-2">
              <span className="flex items-center gap-1.5 font-mono">
                <span className="w-2 h-2 rounded-full bg-foreground" /> Traded {noTradeDays.followedRules} days
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
