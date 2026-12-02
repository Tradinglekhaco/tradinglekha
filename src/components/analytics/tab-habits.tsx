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
import { LazyViewportSection } from "@/components/ui/lazy-viewport-section";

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
  const [auditScope, setAuditScope] = useState<"last10" | "last20" | "last30" | "all">("last10");
  const [showAllMistakes, setShowAllMistakes] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const scopeParam = params.get("scope");
      if (scopeParam === "all" || scopeParam === "last10" || scopeParam === "last20" || scopeParam === "last30") {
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

      {/* 0. Automated Behavioral Audit & Recent Mistakes Engine */}
      <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-5 overflow-hidden">
        {/* Header & Scope Filter (No icon before title, concise subtitle) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-foreground truncate">
              Automated Behavioral Audit
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5 truncate">
              Visual breakdown of execution discipline and behavioral leaks
            </p>
          </div>

          {/* Magnetic Scope Slider (Last 10 / Last 20 / Last 30 / All) */}
          <div className="flex items-center gap-0.5 bg-secondary/70 p-1 rounded-xl border border-border/60 self-start sm:self-auto shrink-0 relative">
            {[
              { id: "last10", label: "Last 10" },
              { id: "last20", label: "Last 20" },
              { id: "last30", label: "Last 30" },
              { id: "all", label: "All" },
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

        {/* Top 4 Metrics Summary (Overflow-safe) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {/* 1. Discipline Score */}
          <div className="p-3.5 sm:p-4 rounded-2xl bg-secondary/30 border border-border/60 space-y-2 min-w-0 overflow-hidden">
            <span className="text-[11px] sm:text-xs text-muted-foreground font-medium block truncate">Discipline Index</span>
            <div className="flex items-baseline gap-1.5 min-w-0">
              <span
                className={`text-lg sm:text-2xl font-black font-mono tabular-nums truncate ${
                  auditResult.planComplianceRate >= 80
                    ? "text-emerald-500"
                    : auditResult.planComplianceRate >= 60
                    ? "text-amber-500"
                    : "text-rose-500"
                }`}
              >
                <AnimatedCounter value={Math.round(auditResult.planComplianceRate)} suffix="%" />
              </span>
              <span className="text-[10px] text-muted-foreground shrink-0">Adherence</span>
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
              {auditResult.totalAnalyzed} trade{auditResult.totalAnalyzed !== 1 ? "s" : ""} audited
            </p>
          </div>

          {/* 2. Total Leak Drag */}
          <div className="p-3.5 sm:p-4 rounded-2xl bg-secondary/30 border border-border/60 space-y-1.5 min-w-0 overflow-hidden">
            <span className="text-[11px] sm:text-xs text-muted-foreground font-medium block truncate">Behavioral Leak Drag</span>
            <div className="flex items-baseline gap-2 min-w-0">
              <span
                className={`text-lg sm:text-2xl font-black font-mono tabular-nums truncate block ${
                  auditResult.metrics.totalLeakCost > 0 ? "text-rose-500" : "text-emerald-500"
                }`}
              >
                {hidePnl ? (
                  "••••••"
                ) : (
                  <AnimatedCounter
                    value={Math.abs(auditResult.metrics.totalLeakCost)}
                    prefix={`${auditResult.metrics.totalLeakCost > 0 ? "-" : ""}${currencySymbol}`}
                    decimals={2}
                    currency={currencySymbol === "₹" ? "INR" : "USD"}
                  />
                )}
              </span>
            </div>
            <p className="text-[10px] sm:text-[11px] text-muted-foreground truncate">
              {auditResult.detailedAnomalies.length > 0
                ? `${auditResult.detailedAnomalies.length} leak incidents`
                : "Zero leaks"}
            </p>
          </div>

          {/* 3. Disciplined Edge */}
          <div className="p-3.5 sm:p-4 rounded-2xl bg-secondary/30 border border-border/60 space-y-1.5 min-w-0 overflow-hidden">
            <span className="text-[11px] sm:text-xs text-muted-foreground font-medium block truncate">Disciplined Edge P&amp;L</span>
            <div className="flex items-baseline gap-2 min-w-0">
              <span
                className={`text-lg sm:text-2xl font-black font-mono tabular-nums truncate block ${
                  auditResult.metrics.cleanTradesGain >= 0 ? "text-emerald-500" : "text-foreground"
                }`}
              >
                {hidePnl ? (
                  "••••••"
                ) : (
                  <AnimatedCounter
                    value={Math.abs(auditResult.metrics.cleanTradesGain)}
                    prefix={`${auditResult.metrics.cleanTradesGain >= 0 ? "+" : "-"}${currencySymbol}`}
                    decimals={2}
                    currency={currencySymbol === "₹" ? "INR" : "USD"}
                  />
                )}
              </span>
            </div>
            <p className="text-[10px] sm:text-[11px] text-muted-foreground truncate">
              {auditResult.metrics.cleanTradesCount} clean trades
            </p>
          </div>

          {/* 4. Loss vs Win Hold Ratio */}
          <div className="p-3.5 sm:p-4 rounded-2xl bg-secondary/30 border border-border/60 space-y-1.5 min-w-0 overflow-hidden">
            <span className="text-[11px] sm:text-xs text-muted-foreground font-medium block truncate">Hold Asymmetry</span>
            <div className="flex items-baseline gap-1.5 min-w-0">
              <span
                className={`text-lg sm:text-2xl font-black font-mono tabular-nums truncate ${
                  auditResult.metrics.holdTimeRatio >= 2.0 ? "text-rose-500" : "text-foreground"
                }`}
              >
                <AnimatedCounter value={auditResult.metrics.holdTimeRatio} decimals={2} suffix="x" />
              </span>
              <span className="text-[10px] text-muted-foreground shrink-0">
                {auditResult.metrics.holdTimeRatio >= 2.0 ? "High Drag" : "Balanced"}
              </span>
            </div>
            <p className="text-[10px] sm:text-[11px] text-muted-foreground truncate">
              Loss {auditResult.metrics.avgLoserHoldMinutes}m • Win {auditResult.metrics.avgWinnerHoldMinutes}m
            </p>
          </div>
        </div>

        {/* Visual Behavioral Leak Breakdown (Graph + Compact Status Bars) */}
        {(() => {
          const categories = [
            {
              name: "Revenge",
              count: auditResult.metrics.revengeCount,
              cost: auditResult.metrics.revengeCost,
              status: auditResult.metrics.revengeCount > 0 ? `${auditResult.metrics.revengeCount}x` : "Clean",
              color: "#f43f5e",
            },
            {
              name: "Overtrading",
              count: auditResult.metrics.overtradingDaysCount,
              cost: auditResult.metrics.overtradingCost,
              status: auditResult.metrics.overtradingDaysCount > 0 ? `${auditResult.metrics.overtradingDaysCount}d` : "Optimal",
              color: "#3b82f6",
            },
            {
              name: "Sizing Tilt",
              count: auditResult.metrics.oversizeCount,
              cost: auditResult.metrics.oversizeCost,
              status: auditResult.metrics.oversizeCount > 0 ? `${auditResult.metrics.oversizeCount}x` : "Consistent",
              color: "#8b5cf6",
            },
            {
              name: "No Stop",
              count: auditResult.metrics.noStopCount,
              cost: auditResult.metrics.noStopCost,
              status: auditResult.metrics.noStopCount > 0 ? `${auditResult.metrics.noStopCount}x` : "Protected",
              color: "#f59e0b",
            },
          ];
          const maxCost = Math.max(1, ...categories.map((c) => c.cost));
          const hasAnyLeak = categories.some((c) => c.cost > 0 || c.count > 0);

          return (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
              {/* Visual Bar Chart */}
              <div className="lg:col-span-5 rounded-2xl bg-secondary/20 border border-border/60 p-3.5">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-bold text-foreground">Leak Impact Chart</span>
                  <span className="text-[10px] font-mono text-muted-foreground">
                    {hasAnyLeak ? "Cost by category" : "All clear"}
                  </span>
                </div>
                <div className="h-36 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={categories} margin={{ top: 6, right: 6, left: -24, bottom: 0 }}>
                      <XAxis dataKey="name" stroke="#888888" fontSize={10} tickLine={false} />
                      <YAxis stroke="#888888" fontSize={10} tickLine={false} tickFormatter={(v) => formatCompactAxis(v)} />
                      <Tooltip
                        content={({ active, payload }) => {
                          if (!active || !payload?.length) return null;
                          const d = payload[0].payload;
                          return (
                            <div className="bg-popover border border-border p-2 rounded-xl text-xs font-mono shadow-md">
                              <p className="font-bold text-foreground font-sans">{d.name}</p>
                              <p className="text-rose-500 font-bold">{d.cost > 0 ? displayMoney(-d.cost) : "Clean"}</p>
                              <p className="text-[10px] text-muted-foreground">{d.count} incidents</p>
                            </div>
                          );
                        }}
                      />
                      <Bar dataKey="cost" radius={[5, 5, 0, 0]} maxBarSize={32}>
                        {categories.map((entry, i) => (
                          <Cell
                            key={`leak-${i}`}
                            fill={entry.cost > 0 ? "currentColor" : "rgba(148,163,184,0.25)"}
                            className={entry.cost > 0 ? "text-foreground" : "text-muted-foreground"}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* 4 Compact Visual Progress Tiles (Zero overflowing text) */}
              <div className="lg:col-span-7 grid grid-cols-2 gap-2.5 sm:gap-3">
                {categories.map((cat) => {
                  const pct = cat.cost > 0 ? Math.max(12, Math.round((cat.cost / maxCost) * 100)) : 0;
                  const clean = cat.count === 0;
                  return (
                    <div
                      key={cat.name}
                      className="p-3 sm:p-3.5 rounded-2xl bg-card border border-border/70 space-y-2 min-w-0 overflow-hidden"
                    >
                      <div className="flex items-center justify-between gap-1.5 min-w-0">
                        <span className="text-xs font-bold text-foreground truncate">{cat.name}</span>
                        <span
                          className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md shrink-0 whitespace-nowrap ${
                            clean ? "bg-emerald-500/15 text-emerald-500" : "bg-rose-500/15 text-rose-500"
                          }`}
                        >
                          {cat.status}
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-secondary overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${clean ? 100 : pct}%`,
                            backgroundColor: clean ? "#10b981" : cat.color,
                            opacity: clean ? 0.35 : 1,
                          }}
                        />
                      </div>
                      <div className="text-[11px] font-mono font-bold truncate">
                        {cat.cost > 0 ? (
                          <span className="text-rose-500">{displayMoney(-cat.cost)} leaked</span>
                        ) : (
                          <span className="text-muted-foreground font-medium">No leak</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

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
              Scope: {auditScope === "last10" ? "Last 10" : auditScope === "last20" ? "Last 20" : auditScope === "last30" ? "Last 30" : "All"}
            </span>
          </div>

          {auditResult.recentMistakes.length > 0 ? (
            <div className="space-y-2">
              {(showAllMistakes
                ? auditResult.recentMistakes
                : auditResult.recentMistakes.slice(0, 2)
              ).map((anomaly, idx) => (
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

              {auditResult.recentMistakes.length > 2 && (
                <button
                  type="button"
                  onClick={() => setShowAllMistakes((prev) => !prev)}
                  className="w-full py-2.5 px-4 rounded-xl border border-border bg-secondary/40 hover:bg-secondary text-xs font-semibold text-foreground transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                >
                  {showAllMistakes
                    ? "Show fewer execution mistakes"
                    : `Show more (${auditResult.recentMistakes.length - 2} more detected)`}
                </button>
              )}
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
      <LazyViewportSection minHeight="220px">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Trade number of the day */}
        <div className="rounded-3xl border border-border bg-card p-4 sm:p-6 shadow-xs flex flex-col justify-between space-y-4">
          <h3 className="text-sm font-bold text-foreground">Trade number of the day</h3>

          {/* Responsive Sequence Grid (2x2 on narrow phones, 4 cols on sm+) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {tradeOrderStats.map((item) => (
              <div
                key={item.order}
                className={`p-3 rounded-2xl border min-w-0 overflow-hidden flex flex-col justify-between gap-1.5 ${
                  item.order === "4+"
                    ? "bg-secondary/20 border-border/50"
                    : "bg-secondary/40 border-border/70"
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`text-2xl sm:text-3xl font-black font-mono leading-none ${
                      item.order === "4+" ? "text-muted-foreground/60" : "text-foreground"
                    }`}
                  >
                    {item.order}
                  </span>
                  {item.stopAfter && (
                    <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/20 shrink-0">
                      Stop here
                    </span>
                  )}
                </div>

                <div className="font-mono space-y-0.5 min-w-0">
                  <span
                    className={`text-xs sm:text-sm font-bold tabular-nums truncate block ${
                      item.avg >= 0 ? "text-emerald-500" : "text-rose-500"
                    }`}
                  >
                    {displayMoney(item.avg)}
                  </span>
                  <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                    <span>{item.wr}% win</span>
                    <span>{item.trades}t</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Sizing ladder (Real position sizing) */}
        <div className="rounded-3xl border border-border bg-card p-4 sm:p-6 shadow-xs flex flex-col justify-between space-y-4">
          <h3 className="text-sm font-bold text-foreground">Sizing ladder</h3>

          <div className="space-y-4 py-1">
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
      </LazyViewportSection>

      {/* 3. What your mistakes cost (Real Waterfall) */}
      <LazyViewportSection minHeight="200px">
      <div className="rounded-3xl border border-border bg-card p-4 sm:p-6 shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-foreground">What your mistakes cost</h3>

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
      </LazyViewportSection>

      {/* 4. Total Fees Paid & No-trade Days (Calculated Real Data) */}
      <LazyViewportSection minHeight="220px">
      <div className="space-y-4">
        {/* Total fees paid */}
        <div className="rounded-3xl border border-border bg-card p-4 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-xs text-muted-foreground font-medium block">Total fees paid</span>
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

        {/* 5. Mistakes Cost Report (Visual Recharts Breakdown) */}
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
            .slice(0, 8);
          const cleanWr = cleanCount > 0 ? Math.round((cleanWins / cleanCount) * 100) : 0;
          const mistakeWr = mistakeTradeCount > 0 ? Math.round((mistakeWins / mistakeTradeCount) * 100) : 0;

          return (
            <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-foreground">Mistakes Cost Report</h3>
                  <p className="text-xs text-muted-foreground">
                    Exact capital drained by each tagged execution mistake (FOMO, Revenge, Early Exit, etc.)
                  </p>
                </div>
                <div className="flex items-center gap-3 text-xs font-mono">
                  <span className="px-2.5 py-1 rounded-xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 font-bold">
                    Clean WR: {cleanWr}% ({cleanCount})
                  </span>
                  <span className="px-2.5 py-1 rounded-xl bg-rose-500/10 text-rose-500 border border-rose-500/20 font-bold">
                    Mistake WR: {mistakeWr}% ({mistakeTradeCount})
                  </span>
                </div>
              </div>

              {mistakeRows.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted-foreground border border-dashed border-border rounded-2xl">
                  Tag mistakes (FOMO, Revenge Trade, Early Exit) when logging trades to see your visual cost breakdown.
                </div>
              ) : (
                <div className="h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={mistakeRows} layout="vertical" margin={{ top: 4, right: 20, left: 16, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-border/40" horizontal={false} />
                      <XAxis
                        type="number"
                        tick={{ fontSize: 11, fill: "currentColor" }}
                        className="text-muted-foreground"
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(v) => (hidePnl ? "••" : `${currencySymbol}${Math.round(v)}`)}
                      />
                      <YAxis
                        type="category"
                        dataKey="name"
                        width={110}
                        tick={{ fontSize: 11, fill: "currentColor" }}
                        className="text-foreground"
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        cursor={{ fill: "currentColor", opacity: 0.05 }}
                        content={({ active, payload }) => {
                          if (!active || !payload?.length) return null;
                          const d = payload[0].payload;
                          return (
                            <div className="bg-popover border border-border p-2.5 rounded-xl text-xs font-mono shadow-md space-y-1">
                              <p className="font-bold text-foreground font-sans">{d.name}</p>
                              <p className="text-muted-foreground">{d.count} trade{d.count === 1 ? "" : "s"}</p>
                              <p className="text-rose-500 font-bold">Cost: {displayMoney(-d.cost)}</p>
                            </div>
                          );
                        }}
                      />
                      <Bar dataKey="cost" radius={[0, 8, 8, 0]} barSize={22}>
                        {mistakeRows.map((_, idx) => (
                          <Cell
                            key={`mistake-bar-${idx}`}
                            fill={idx === 0 ? "currentColor" : "#888888"}
                            className={idx === 0 ? "text-foreground" : "text-muted-foreground"}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          );
        })()}

        {/* 6. Before & After Mood vs. P&L Correlation Analytics */}
        {(() => {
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
            const isPositiveMood = ["calm", "focused", "confident", "neutral"].includes(before.toLowerCase());

            const verdict =
              pnl > 0 && isPositiveMood
                ? { label: "Disciplined Profit", badgeClass: "bg-emerald-500/15 text-emerald-500 border-emerald-500/25" }
                : pnl > 0
                ? { label: "Impulsive Win", badgeClass: "bg-amber-500/15 text-amber-500 border-amber-500/25" }
                : pnl < 0 && isPositiveMood
                ? { label: "Controlled Loss", badgeClass: "bg-blue-500/15 text-blue-500 border-blue-500/25" }
                : { label: "Tilt Loss", badgeClass: "bg-rose-500/15 text-rose-500 border-rose-500/25" };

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
                ? { label: "Trade (Edge)", badgeClass: "bg-emerald-500/15 text-emerald-500 border-emerald-500/30" }
                : r.pnl < 0 && winRate < 45
                ? { label: "Retreat (Stop)", badgeClass: "bg-rose-500/15 text-rose-500 border-rose-500/30" }
                : { label: "Caution (Reduce Size)", badgeClass: "bg-amber-500/15 text-amber-500 border-amber-500/30" };
            return {
              ...r,
              winRate,
              lossRate,
              suggestion,
            };
          });

          return (
            <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-5">
              <div>
                <h3 className="text-sm font-bold text-foreground">Emotion vs. Trading Results &amp; Mindset Log</h3>
                <p className="text-xs text-muted-foreground">
                  Win %, Loss %, Net P&amp;L, and whether our engine recommends you Trade or Retreat in each mental state.
                </p>
              </div>

              {moodRows.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted-foreground border border-dashed border-border rounded-2xl">
                  Use the daily or post-trade Mood Check-In slider to see how your mindset impacts your P&amp;L.
                </div>
              ) : (
                <>
                  {/* Emotion Summary: Mobile compact cards + Desktop table */}
                  {chartRows.length > 0 && (
                    <>
                      <div className="sm:hidden space-y-2">
                        {chartRows.map((row) => (
                          <div
                            key={`mob-sum-${row.mood}`}
                            className="p-3 rounded-2xl border border-border/60 bg-secondary/20 flex items-center justify-between gap-2 min-w-0"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-bold text-foreground truncate">{row.mood}</span>
                                <span className="text-[10px] font-mono text-muted-foreground">{row.count}t</span>
                              </div>
                              <div className="text-[10px] font-mono text-muted-foreground mt-0.5">
                                <span className="text-emerald-500 font-semibold">{row.winRate}% W</span>
                                {" · "}
                                <span className="text-rose-500 font-semibold">{row.lossRate}% L</span>
                              </div>
                            </div>
                            <div className="text-right shrink-0 space-y-1">
                              <span className={`text-xs font-mono font-bold block ${row.pnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                                {displayMoney(row.pnl)}
                              </span>
                              <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border inline-block ${row.suggestion.badgeClass}`}>
                                {row.suggestion.label}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="hidden sm:block overflow-x-auto rounded-2xl border border-border/60">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="border-b border-border/60 bg-secondary/50 text-[11px] uppercase tracking-wider text-muted-foreground">
                              <th className="py-2.5 px-3 font-semibold">Feeling</th>
                              <th className="py-2.5 px-3 font-semibold">Trades</th>
                              <th className="py-2.5 px-3 font-semibold">Win %</th>
                              <th className="py-2.5 px-3 font-semibold">Loss %</th>
                              <th className="py-2.5 px-3 font-semibold text-right">Net P&amp;L</th>
                              <th className="py-2.5 px-3 font-semibold text-right">Engine Suggestion</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border/40">
                            {chartRows.map((row) => (
                              <tr key={row.mood} className="hover:bg-secondary/20 transition-colors">
                                <td className="py-2.5 px-3 font-bold text-foreground">{row.mood}</td>
                                <td className="py-2.5 px-3 font-mono text-muted-foreground">{row.count}</td>
                                <td className="py-2.5 px-3 font-mono font-bold text-emerald-500">{row.winRate}%</td>
                                <td className="py-2.5 px-3 font-mono font-bold text-rose-500">{row.lossRate}%</td>
                                <td className={`py-2.5 px-3 font-mono font-bold text-right whitespace-nowrap ${row.pnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                                  {displayMoney(row.pnl)}
                                </td>
                                <td className="py-2.5 px-3 text-right">
                                  <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border whitespace-nowrap ${row.suggestion.badgeClass}`}>
                                    {row.suggestion.label}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </>
                  )}

                  {chartRows.length > 0 && (
                    <div className="h-48 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartRows} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-border/40" vertical={false} />
                          <XAxis dataKey="mood" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                          <YAxis
                            tick={{ fontSize: 11 }}
                            axisLine={false}
                            tickLine={false}
                            tickFormatter={(v) => (hidePnl ? "••" : `${currencySymbol}${Math.round(v)}`)}
                          />
                          <ReferenceLine y={0} stroke="currentColor" className="text-border" />
                          <Tooltip
                            content={({ active, payload }) => {
                              if (!active || !payload?.length) return null;
                              const d = payload[0].payload;
                              return (
                                <div className="bg-popover border border-border p-2.5 rounded-xl text-xs font-mono shadow-md space-y-1">
                                  <p className="font-bold text-foreground font-sans">{d.mood} ({d.count} trades)</p>
                                  <p className="text-muted-foreground">Win Rate: {d.winRate}%</p>
                                  <p className={d.pnl >= 0 ? "text-emerald-500 font-bold" : "text-rose-500 font-bold"}>
                                    Net: {displayMoney(d.pnl)}
                                  </p>
                                </div>
                              );
                            }}
                          />
                          <Bar dataKey="pnl" radius={[6, 6, 0, 0]} barSize={32}>
                            {chartRows.map((entry, idx) => (
                              <Cell
                                key={`mood-pnl-${idx}`}
                                fill={entry.pnl >= 0 ? "currentColor" : "#888888"}
                                className={entry.pnl >= 0 ? "text-foreground" : "text-muted-foreground"}
                              />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}

                  {/* Mood Rows: Mobile compact cards + Desktop table */}
                  <div className="sm:hidden space-y-2">
                    {moodRows.slice(0, 8).map((row) => (
                      <div
                        key={`mob-row-${row.id}`}
                        className="p-3 rounded-2xl border border-border/60 bg-secondary/20 flex items-center justify-between gap-2 min-w-0"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold font-mono text-foreground truncate">{row.symbol}</span>
                            <span className="text-[10px] font-mono text-muted-foreground">{row.date}</span>
                          </div>
                          <div className="text-[11px] text-muted-foreground truncate">
                            {row.before} → {row.after}
                          </div>
                        </div>
                        <div className="text-right shrink-0 space-y-1">
                          <span
                            className={`text-xs font-mono font-bold block ${
                              row.pnl >= 0 ? "text-emerald-500" : "text-rose-500"
                            }`}
                          >
                            {displayMoney(row.pnl)}
                          </span>
                          <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border inline-block ${row.verdict.badgeClass}`}>
                            {row.verdict.label}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="hidden sm:block overflow-x-auto rounded-2xl border border-border/60">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-border/60 bg-secondary/40 text-[11px] uppercase tracking-wider text-muted-foreground">
                          <th className="py-2.5 px-3 font-semibold">Date</th>
                          <th className="py-2.5 px-3 font-semibold">Symbol</th>
                          <th className="py-2.5 px-3 font-semibold">Before</th>
                          <th className="py-2.5 px-3 font-semibold">After</th>
                          <th className="py-2.5 px-3 font-semibold text-right">Profit / Loss</th>
                          <th className="py-2.5 px-3 font-semibold text-right">Verdict</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/40">
                        {moodRows.slice(0, 8).map((row) => (
                          <tr key={row.id} className="hover:bg-secondary/20 transition-colors">
                            <td className="py-2.5 px-3 font-mono text-muted-foreground whitespace-nowrap">{row.date}</td>
                            <td className="py-2.5 px-3 font-bold text-foreground font-mono">{row.symbol}</td>
                            <td className="py-2.5 px-3 font-medium text-foreground">{row.before}</td>
                            <td className="py-2.5 px-3 font-medium text-foreground">{row.after}</td>
                            <td
                              className={`py-2.5 px-3 font-mono font-bold text-right whitespace-nowrap ${
                                row.pnl >= 0 ? "text-emerald-500" : "text-rose-500"
                              }`}
                            >
                              {displayMoney(row.pnl)}
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border whitespace-nowrap ${row.verdict.badgeClass}`}>
                                {row.verdict.label}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          );
        })()}
      </div>
      </LazyViewportSection>
    </div>
  );
}
