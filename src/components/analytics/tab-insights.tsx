"use client";

import React, { useState, useMemo } from "react";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  TrendingUp,
  Clock,
  Brain,
  ShieldAlert,
  Flame,
  Award,
  Sparkles,
  ArrowUpDown,
  AlertTriangle,
  Plus,
  ChevronDown,
} from "lucide-react";
import { toast } from "sonner";

interface TabInsightsProps {
  trades: any[];
  currencySymbol: string;
  hidePnl: boolean;
  formatMoney: (val: number) => string;
  timeframeLabel?: string;
}

type InsightCategory = "edge" | "leak" | "timing" | "sizing";

interface InsightComparison {
  leftLabel: string;
  leftValue: string;
  leftPct: number;
  rightLabel: string;
  rightValue: string;
  rightPct: number;
}

interface InsightItem {
  id: string;
  title: string;
  category: InsightCategory;
  status: "edge" | "leak" | "neutral";
  headline: string;
  evidence: string;
  recommendation: string;
  gapText: string;
  sampleCount: number;
  comparison?: InsightComparison;
}

export function TabInsights({
  trades,
  currencySymbol,
  hidePnl,
  formatMoney,
  timeframeLabel = "All Time",
}: TabInsightsProps) {
  const displayMoney = (val: number) => (hidePnl ? "••••••" : formatMoney(val));
  const [activeFilter, setActiveFilter] = useState<"all" | InsightCategory>("all");
  const [savedRuleIds, setSavedRuleIds] = useState<Record<string, boolean>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});

  const insightsList: InsightItem[] = useMemo(() => {
    if (!trades || trades.length === 0) {
      return [
        {
          id: "hold_times",
          title: "Hold Duration Edge",
          category: "timing",
          status: "neutral",
          headline: "Log 5+ trades with timestamps to unlock hold duration edge",
          evidence: "We compare quick scalps (<15m) against longer holds (≥15m) to show where your expectancy concentrates.",
          recommendation: "Record entry and exit times in your trade log.",
          gapText: "Awaiting trade timestamps",
          sampleCount: 0,
        },
        {
          id: "emotions",
          title: "Plan Discipline Edge",
          category: "leak",
          status: "neutral",
          headline: "Track Followed Plan vs. Broke Plan win rates",
          evidence: "Use the Pre-Trade Discipline Checklist when logging trades to quantify how much rule breaks cost you.",
          recommendation: "Mark checklist adherence on every trade entry.",
          gapText: "Awaiting checklist data",
          sampleCount: 0,
        },
        {
          id: "time_of_day",
          title: "Session Window Edge",
          category: "timing",
          status: "neutral",
          headline: "Discover your most profitable market session",
          evidence: "Trades are grouped into Morning Open, Midday, and Closing sessions to isolate peak liquidity edge.",
          recommendation: "Execute during your highest-expectancy session.",
          gapText: "Awaiting session timestamps",
          sampleCount: 0,
        },
        {
          id: "best_setup",
          title: "Playbook Alpha",
          category: "edge",
          status: "neutral",
          headline: "Identify your #1 highest-expectancy setup",
          evidence: "Tag your trades with a strategy or setup name to rank setups by net P&L and win rate.",
          recommendation: "Tag every trade with its setup in the Trade Log.",
          gapText: "Awaiting setup tags",
          sampleCount: 0,
        },
        {
          id: "directional_bias",
          title: "Long vs. Short Bias",
          category: "edge",
          status: "neutral",
          headline: "See whether Longs or Shorts drive your returns",
          evidence: "Compare win rate and net P&L across Long and Short executions.",
          recommendation: "Lean into your stronger directional side.",
          gapText: "Awaiting trade history",
          sampleCount: 0,
        },
        {
          id: "post_loss_revenge",
          title: "Post-Loss Tilt Check",
          category: "leak",
          status: "neutral",
          headline: "Detect revenge trading immediately after losses",
          evidence: "Measures win rate and sizing on trades taken right after a losing trade.",
          recommendation: "Take a 15-minute cooldown after any stop-loss.",
          gapText: "Awaiting sequential trades",
          sampleCount: 0,
        },
      ];
    }

    // 1. Hold times calculation (< 15m vs >= 15m)
    let shortWins = 0, shortTotal = 0, shortPnl = 0;
    let longWins = 0, longTotal = 0, longPnl = 0;
    trades.forEach((t) => {
      const pnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);
      let holdMins = Number(t.holdMinutes ?? 0);
      if (!holdMins && (t.entryTime || t.openedAt) && (t.exitTime || t.closedAt)) {
        const start = new Date(t.entryTime || t.openedAt).getTime();
        const end = new Date(t.exitTime || t.closedAt).getTime();
        if (end > start) holdMins = Math.round((end - start) / 60000);
      }
      if (holdMins > 0) {
        if (holdMins < 15) {
          shortTotal++; shortPnl += pnl; if (pnl > 0) shortWins++;
        } else {
          longTotal++; longPnl += pnl; if (pnl > 0) longWins++;
        }
      }
    });
    const shortWr = shortTotal > 0 ? Math.round((shortWins / shortTotal) * 100) : 0;
    const longWr = longTotal > 0 ? Math.round((longWins / longTotal) * 100) : 0;
    const holdGap = Math.abs(longWr - shortWr);
    const holdFavorsLong = longWr >= shortWr;

    const holdInsight: InsightItem = {
      id: "hold_times",
      title: "Hold Duration Edge",
      category: "timing",
      status: shortTotal + longTotal > 0 ? "edge" : "neutral",
      headline:
        shortTotal + longTotal > 0
          ? `${holdFavorsLong ? "Longer holds (≥15m)" : "Quick scalps (<15m)"} lead by ${holdGap}pp win rate`
          : "Record entry & exit times to measure hold duration edge",
      evidence:
        shortTotal + longTotal > 0
          ? `<15m scalps: ${shortWr}% WR (${shortTotal} trades, ${displayMoney(shortPnl)}). ≥15m holds: ${longWr}% WR (${longTotal} trades, ${displayMoney(longPnl)}).`
          : "No duration timestamps found on current trades.",
      recommendation: holdFavorsLong
        ? "Give winning trades room to hit targets instead of cutting early."
        : "Keep scalps tight and lock gains methodically on quick momentum.",
      gapText: `${holdGap}pp win rate gap`,
      sampleCount: shortTotal + longTotal || trades.length,
      comparison: shortTotal + longTotal > 0 ? {
        leftLabel: `Scalps <15m (${shortTotal})`,
        leftValue: `${shortWr}% WR`,
        leftPct: shortWr,
        rightLabel: `Holds ≥15m (${longTotal})`,
        rightValue: `${longWr}% WR`,
        rightPct: longWr,
      } : undefined,
    };

    // 2. Plan Discipline (Followed Plan vs Broke Plan)
    let planWins = 0, planTotal = 0, planPnl = 0;
    let brokeWins = 0, brokeTotal = 0, brokePnl = 0;
    trades.forEach((t) => {
      const pnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);
      const isBroke =
        t.followedPlan === false ||
        t.psychology?.followedPlan === false ||
        (Array.isArray(t.brokenRuleIds) && t.brokenRuleIds.length > 0);
      if (isBroke) {
        brokeTotal++; brokePnl += pnl; if (pnl > 0) brokeWins++;
      } else {
        planTotal++; planPnl += pnl; if (pnl > 0) planWins++;
      }
    });
    const planWr = planTotal > 0 ? Math.round((planWins / planTotal) * 100) : 0;
    const brokeWr = brokeTotal > 0 ? Math.round((brokeWins / brokeTotal) * 100) : 0;

    const emotionInsight: InsightItem = {
      id: "emotions",
      title: "Plan Discipline Edge",
      category: "leak",
      status: brokeTotal > 0 && brokePnl < 0 ? "leak" : "edge",
      headline:
        brokeTotal > 0
          ? `Following your plan wins ${planWr}% vs ${brokeWr}% when breaking rules`
          : `100% plan adherence across ${planTotal} logged trades (${planWr}% WR)`,
      evidence: `Followed plan: ${displayMoney(planPnl)} (${planTotal} trades). Rule breaks: ${displayMoney(brokePnl)} (${brokeTotal} trades).`,
      recommendation:
        brokeTotal > 0
          ? "Never enter a trade unless all Pre-Trade Discipline Checklist items are ticked."
          : "Maintain your pre-trade checklist discipline before every execution.",
      gapText: brokeTotal > 0 ? `${Math.abs(planWr - brokeWr)}pp discipline edge` : "Zero rule breaks",
      sampleCount: trades.length,
      comparison: {
        leftLabel: `Followed Plan (${planTotal})`,
        leftValue: `${planWr}% WR`,
        leftPct: planWr,
        rightLabel: `Broke Plan (${brokeTotal})`,
        rightValue: `${brokeWr}% WR`,
        rightPct: brokeWr,
      },
    };

    // 3. Time of Day
    const sessions = {
      morning: { label: "Morning", pnl: 0, count: 0, wins: 0 },
      midday: { label: "Midday", pnl: 0, count: 0, wins: 0 },
      closing: { label: "Closing", pnl: 0, count: 0, wins: 0 },
    };
    trades.forEach((t) => {
      const pnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);
      const dt = new Date(t.entryTime || t.openedAt || t.createdAt);
      const istTime = new Date(dt.toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
      const totalMins = istTime.getHours() * 60 + istTime.getMinutes();
      if (totalMins < 11 * 60 + 30) {
        sessions.morning.pnl += pnl; sessions.morning.count++; if (pnl > 0) sessions.morning.wins++;
      } else if (totalMins < 14 * 60) {
        sessions.midday.pnl += pnl; sessions.midday.count++; if (pnl > 0) sessions.midday.wins++;
      } else {
        sessions.closing.pnl += pnl; sessions.closing.count++; if (pnl > 0) sessions.closing.wins++;
      }
    });
    const sessionArr = Object.values(sessions).filter((s) => s.count > 0);
    const bestSession = sessionArr.length > 0 ? [...sessionArr].sort((a, b) => b.pnl - a.pnl)[0] : sessions.morning;
    const worstSession = sessionArr.length > 1 ? [...sessionArr].sort((a, b) => a.pnl - b.pnl)[0] : null;
    const bestSessWr = bestSession.count > 0 ? Math.round((bestSession.wins / bestSession.count) * 100) : 0;
    const worstSessWr = worstSession && worstSession.count > 0 ? Math.round((worstSession.wins / worstSession.count) * 100) : 0;

    const timeInsight: InsightItem = {
      id: "time_of_day",
      title: "Session Window Edge",
      category: "timing",
      status: worstSession && worstSession.pnl < 0 ? "leak" : "edge",
      headline: `${bestSession.label} is your strongest session (${displayMoney(bestSession.pnl)})`,
      evidence: worstSession
        ? `${bestSession.label}: ${bestSessWr}% WR (${bestSession.count}t). ${worstSession.label}: ${worstSessWr}% WR (${worstSession.count}t, ${displayMoney(worstSession.pnl)}).`
        : `${bestSession.label} session generated ${displayMoney(bestSession.pnl)} across ${bestSession.count} trades.`,
      recommendation:
        worstSession && worstSession.pnl < 0
          ? `Avoid overtrading during the ${worstSession.label} session where expectancy drops.`
          : `Prioritize your A+ setups during the ${bestSession.label} window.`,
      gapText: worstSession ? `${displayMoney(bestSession.pnl - worstSession.pnl)} session spread` : `${bestSessWr}% WR`,
      sampleCount: trades.length,
      comparison: worstSession ? {
        leftLabel: `${bestSession.label} (${bestSession.count})`,
        leftValue: `${bestSessWr}% WR`,
        leftPct: bestSessWr,
        rightLabel: `${worstSession.label} (${worstSession.count})`,
        rightValue: `${worstSessWr}% WR`,
        rightPct: worstSessWr,
      } : undefined,
    };

    // 4. Best Setup
    const setupMap = new Map<string, { pnl: number; count: number; wins: number }>();
    trades.forEach((t) => {
      const setupName = (t.setup || "Untagged").trim();
      const pnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);
      const cur = setupMap.get(setupName) || { pnl: 0, count: 0, wins: 0 };
      cur.pnl += pnl; cur.count++; if (pnl > 0) cur.wins++;
      setupMap.set(setupName, cur);
    });
    const sortedSetups = Array.from(setupMap.entries())
      .map(([name, d]) => ({ name, ...d, wr: d.count > 0 ? Math.round((d.wins / d.count) * 100) : 0 }))
      .sort((a, b) => b.pnl - a.pnl);
    const topSetup = sortedSetups[0] || { name: "Untagged", pnl: 0, count: 0, wr: 0 };
    const bottomSetup = sortedSetups.length > 1 ? sortedSetups[sortedSetups.length - 1] : null;

    const setupInsight: InsightItem = {
      id: "best_setup",
      title: "Playbook Alpha",
      category: "edge",
      status: topSetup.pnl >= 0 ? "edge" : "leak",
      headline: `"${topSetup.name}" leads your playbook at ${displayMoney(topSetup.pnl)}`,
      evidence: `${topSetup.name}: ${topSetup.wr}% WR across ${topSetup.count} trades.${
        bottomSetup ? ` Lowest: "${bottomSetup.name}" (${displayMoney(bottomSetup.pnl)}, ${bottomSetup.wr}% WR).` : ""
      }`,
      recommendation: `Allocate primary risk to "${topSetup.name}" setups${bottomSetup && bottomSetup.pnl < 0 ? ` and cut "${bottomSetup.name}"` : ""}.`,
      gapText: `${topSetup.wr}% WR on top setup`,
      sampleCount: trades.length,
      comparison: bottomSetup ? {
        leftLabel: `${topSetup.name} (${topSetup.count})`,
        leftValue: `${topSetup.wr}% WR`,
        leftPct: topSetup.wr,
        rightLabel: `${bottomSetup.name} (${bottomSetup.count})`,
        rightValue: `${bottomSetup.wr}% WR`,
        rightPct: bottomSetup.wr,
      } : undefined,
    };

    // 5. Directional Bias (Long vs Short)
    let longDirWins = 0, longDirTotal = 0, longDirPnl = 0;
    let shortDirWins = 0, shortDirTotal = 0, shortDirPnl = 0;
    trades.forEach((t) => {
      const pnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);
      const side = String(t.side || "LONG").toUpperCase();
      if (side === "SHORT" || side === "SELL") {
        shortDirTotal++; shortDirPnl += pnl; if (pnl > 0) shortDirWins++;
      } else {
        longDirTotal++; longDirPnl += pnl; if (pnl > 0) longDirWins++;
      }
    });
    const longDirWr = longDirTotal > 0 ? Math.round((longDirWins / longDirTotal) * 100) : 0;
    const shortDirWr = shortDirTotal > 0 ? Math.round((shortDirWins / shortDirTotal) * 100) : 0;
    const favorsLongDir = longDirPnl >= shortDirPnl;

    const directionalInsight: InsightItem = {
      id: "directional_bias",
      title: "Long vs. Short Bias",
      category: "edge",
      status: longDirPnl < 0 || shortDirPnl < 0 ? "leak" : "edge",
      headline: `${favorsLongDir ? "Long" : "Short"} trades outperform (${displayMoney(favorsLongDir ? longDirPnl : shortDirPnl)})`,
      evidence: `Longs: ${longDirWr}% WR (${longDirTotal}t, ${displayMoney(longDirPnl)}). Shorts: ${shortDirWr}% WR (${shortDirTotal}t, ${displayMoney(shortDirPnl)}).`,
      recommendation: `Trade selectively on ${favorsLongDir ? "Short" : "Long"} setups until directional edge stabilizes.`,
      gapText: `${Math.abs(longDirWr - shortDirWr)}pp side gap`,
      sampleCount: trades.length,
      comparison: {
        leftLabel: `Long (${longDirTotal})`,
        leftValue: `${longDirWr}% WR`,
        leftPct: longDirWr,
        rightLabel: `Short (${shortDirTotal})`,
        rightValue: `${shortDirWr}% WR`,
        rightPct: shortDirWr,
      },
    };

    // 6. Win Streaks & Sizing Drift
    const sortedTrades = [...trades].sort(
      (a, b) => new Date(a.openedAt || a.createdAt).getTime() - new Date(b.openedAt || b.createdAt).getTime()
    );
    let winStreak = 0;
    const streakSizes: number[] = [];
    const baselineSizes: number[] = [];
    let afterLossWins = 0, afterLossTotal = 0, afterLossPnl = 0;
    let prevWasLoss = false;

    sortedTrades.forEach((t) => {
      const pnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);
      const sz = Number(t.size ?? 1);
      if (winStreak >= 2) streakSizes.push(sz);
      else baselineSizes.push(sz);

      if (prevWasLoss) {
        afterLossTotal++;
        afterLossPnl += pnl;
        if (pnl > 0) afterLossWins++;
      }

      if (pnl > 0) { winStreak++; prevWasLoss = false; }
      else if (pnl < 0) { winStreak = 0; prevWasLoss = true; }
      else { prevWasLoss = false; }
    });

    const avgBaseline = baselineSizes.length > 0 ? baselineSizes.reduce((a, b) => a + b, 0) / baselineSizes.length : 1;
    const avgStreak = streakSizes.length > 0 ? streakSizes.reduce((a, b) => a + b, 0) / streakSizes.length : avgBaseline;
    const sizeDiffPct = avgBaseline > 0 ? Math.round(((avgStreak - avgBaseline) / avgBaseline) * 100) : 0;

    const streakInsight: InsightItem = {
      id: "win_streaks",
      title: "Win-Streak Sizing",
      category: "sizing",
      status: sizeDiffPct > 25 ? "leak" : "edge",
      headline:
        streakSizes.length > 0
          ? `Position size ${sizeDiffPct >= 0 ? "expands" : "contracts"} ${Math.abs(sizeDiffPct)}% after 2+ wins`
          : "Position sizing remains steady across winning streaks",
      evidence: `After 2+ wins: ${avgStreak.toFixed(1)} avg size vs ${avgBaseline.toFixed(1)} baseline.`,
      recommendation:
        sizeDiffPct > 25
          ? "Guard against overconfidence sizing after win streaks; keep fixed risk %."
          : "Consistent sizing protects your equity curve from sudden givebacks.",
      gapText: `${Math.abs(sizeDiffPct)}% sizing drift`,
      sampleCount: sortedTrades.length,
    };

    // 7. Post-Loss Tilt Check
    const overallWins = trades.filter((t) => Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0) > 0).length;
    const overallWr = Math.round((overallWins / trades.length) * 100);
    const afterLossWr = afterLossTotal > 0 ? Math.round((afterLossWins / afterLossTotal) * 100) : overallWr;
    const tiltGap = overallWr - afterLossWr;

    const postLossInsight: InsightItem = {
      id: "post_loss_revenge",
      title: "Post-Loss Tilt Check",
      category: "leak",
      status: tiltGap > 10 && afterLossPnl < 0 ? "leak" : "edge",
      headline:
        afterLossTotal > 0
          ? `Win rate is ${afterLossWr}% right after a loss vs ${overallWr}% overall`
          : "No post-loss sequence detected yet",
      evidence:
        afterLossTotal > 0
          ? `${afterLossTotal} trades taken immediately after a loss netted ${displayMoney(afterLossPnl)} (${afterLossWr}% WR).`
          : "Log sequential trades to track post-loss execution quality.",
      recommendation:
        tiltGap > 10
          ? "Enforce a 15-minute reset timer after any losing trade before re-entering."
          : "You maintain strong emotional composure following red trades.",
      gapText: `${Math.abs(tiltGap)}pp post-loss delta`,
      sampleCount: afterLossTotal || trades.length,
      comparison: afterLossTotal > 0 ? {
        leftLabel: `Overall (${trades.length})`,
        leftValue: `${overallWr}% WR`,
        leftPct: overallWr,
        rightLabel: `After Loss (${afterLossTotal})`,
        rightValue: `${afterLossWr}% WR`,
        rightPct: afterLossWr,
      } : undefined,
    };

    // 8. Grade Discipline
    const gradeMap: Record<string, { pnl: number; count: number; wins: number }> = {
      A: { pnl: 0, count: 0, wins: 0 },
      B: { pnl: 0, count: 0, wins: 0 },
      C: { pnl: 0, count: 0, wins: 0 },
    };
    trades.forEach((t) => {
      const pnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);
      const rr = Number(t.rMultiple ?? t.riskReward ?? t.plannedRr ?? 0);
      const hasPlan = t.followedPlan === true;
      let grade = "B";
      if (t.grade) {
        const g = String(t.grade).toUpperCase();
        if (g.includes("A")) grade = "A";
        else if (g.includes("B")) grade = "B";
        else grade = "C";
      } else {
        if (hasPlan && rr >= 2.0) grade = "A";
        else if (hasPlan) grade = "B";
        else grade = "C";
      }
      gradeMap[grade].pnl += pnl; gradeMap[grade].count++; if (pnl > 0) gradeMap[grade].wins++;
    });
    const aWr = gradeMap.A.count > 0 ? Math.round((gradeMap.A.wins / gradeMap.A.count) * 100) : 0;
    const cWr = gradeMap.C.count > 0 ? Math.round((gradeMap.C.wins / gradeMap.C.count) * 100) : 0;

    const gradeInsight: InsightItem = {
      id: "grade_discipline",
      title: "Setup Grade Quality",
      category: "edge",
      status: gradeMap.A.pnl >= gradeMap.C.pnl ? "edge" : "leak",
      headline: `Grade A setups yield ${displayMoney(gradeMap.A.pnl)} (${aWr}% WR)`,
      evidence: `Grade A: ${gradeMap.A.count}t (${aWr}% WR, ${displayMoney(gradeMap.A.pnl)}). Grade C: ${gradeMap.C.count}t (${cWr}% WR, ${displayMoney(gradeMap.C.pnl)}).`,
      recommendation: "Filter out Grade C impulse trades and focus exclusively on A/A+ setups.",
      gapText: `${displayMoney(gradeMap.A.pnl - gradeMap.C.pnl)} quality edge`,
      sampleCount: trades.length,
      comparison: {
        leftLabel: `Grade A (${gradeMap.A.count})`,
        leftValue: `${aWr}% WR`,
        leftPct: aWr,
        rightLabel: `Grade C (${gradeMap.C.count})`,
        rightValue: `${cWr}% WR`,
        rightPct: cWr,
      },
    };

    return [
      emotionInsight,
      setupInsight,
      timeInsight,
      holdInsight,
      directionalInsight,
      postLossInsight,
      gradeInsight,
      streakInsight,
    ];
  }, [trades, hidePnl, formatMoney]);

  const filteredInsights = useMemo(() => {
    if (activeFilter === "all") return insightsList;
    return insightsList.filter((i) => i.category === activeFilter);
  }, [insightsList, activeFilter]);

  const handleSaveAsRule = async (item: InsightItem) => {
    if (savedRuleIds[item.id] || savingId === item.id) return;
    setSavingId(item.id);
    try {
      const res = await fetch("/api/user/rules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: item.recommendation }),
      });
      if (res.ok) {
        setSavedRuleIds((prev) => ({ ...prev, [item.id]: true }));
        window.dispatchEvent(new Event("rulesUpdated"));
        toast.success("Added to your Pre-Trade Discipline Checklist!");
      } else {
        toast.error("Unable to save rule. Please try again.");
      }
    } catch {
      toast.error("Network error while saving rule.");
    } finally {
      setSavingId(null);
    }
  };

  const getCategoryIcon = (id: string) => {
    switch (id) {
      case "emotions": return <Brain size={15} />;
      case "best_setup": return <Award size={15} />;
      case "time_of_day": return <Clock size={15} />;
      case "hold_times": return <TrendingUp size={15} />;
      case "directional_bias": return <ArrowUpDown size={15} />;
      case "post_loss_revenge": return <ShieldAlert size={15} />;
      case "win_streaks": return <Flame size={15} />;
      default: return <Sparkles size={15} />;
    }
  };

  const edgeCount = insightsList.filter((i) => i.status === "edge").length;
  const leakCount = insightsList.filter((i) => i.status === "leak").length;

  return (
    <div className="space-y-5">
      {/* Top Snapshot Header & Filter Pills */}
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-base sm:text-lg font-bold text-foreground tracking-tight">
              Trading Edge &amp; Behavioral Insights
            </h3>
            <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-secondary border border-border text-muted-foreground">
              {timeframeLabel} · {trades.length} trades
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            {edgeCount} strengths identified · {leakCount} {leakCount === 1 ? "leak" : "leaks"} detected. Save any recommendation directly to your Pre-Trade Checklist.
          </p>
        </div>

        {/* Category Filters (single-line scrollable on mobile) */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:pb-0 sm:flex-wrap">
          {(
            [
              { id: "all", label: "All" },
              { id: "edge", label: "Edges" },
              { id: "leak", label: "Leaks" },
              { id: "timing", label: "Timing" },
              { id: "sizing", label: "Sizing" },
            ] as const
          ).map((tab) => {
            const active = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveFilter(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer shrink-0 ${
                  active
                    ? "bg-foreground text-background border-foreground shadow-xs"
                    : "bg-secondary/60 text-muted-foreground border-border hover:text-foreground"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Modern 2-Column Insights Card Grid (collapsible details on mobile) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
        {filteredInsights.map((item, idx) => {
          const isSaved = !!savedRuleIds[item.id];
          const isSaving = savingId === item.id;
          const isExpanded = !!expandedCards[item.id];
          const statusStyle =
            item.status === "edge"
              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25"
              : item.status === "leak"
              ? "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25"
              : "bg-secondary text-muted-foreground border-border";

          return (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, delay: idx * 0.03 }}
              className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-xs flex flex-col justify-between gap-3 sm:gap-4 hover:border-border/90 transition-colors"
            >
              <div className="space-y-2.5 sm:space-y-3.5">
                {/* Card Header (clickable dropdown toggle on mobile) */}
                <div
                  onClick={() => setExpandedCards((p) => ({ ...p, [item.id]: !p[item.id] }))}
                  className="flex items-center justify-between gap-2 cursor-pointer sm:cursor-default"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`p-1.5 rounded-lg border shrink-0 ${statusStyle}`}>
                      {getCategoryIcon(item.id)}
                    </span>
                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground truncate">
                      {item.title}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border shrink-0 ${statusStyle}`}>
                      {item.status === "edge" ? "EDGE" : item.status === "leak" ? "LEAK" : "INFO"} · {item.gapText}
                    </span>
                    <ChevronDown
                      size={15}
                      className={`sm:hidden text-muted-foreground transition-transform duration-200 ${
                        isExpanded ? "rotate-180" : ""
                      }`}
                    />
                  </div>
                </div>

                {/* Headline */}
                <h4 className="text-sm sm:text-base font-bold text-foreground leading-snug">
                  {item.headline}
                </h4>

                {/* Evidence + Visual Comparison Bars (collapsible on mobile, always visible on sm+) */}
                <div className={`${isExpanded ? "block" : "hidden"} sm:block space-y-3`}>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {item.evidence}
                  </p>

                  {item.comparison && (
                    <div className="p-3 rounded-xl bg-secondary/35 border border-border/60 space-y-2">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px] font-mono gap-2">
                          <span className="text-foreground font-semibold truncate">{item.comparison.leftLabel}</span>
                          <span className="text-emerald-600 dark:text-emerald-400 font-bold shrink-0">{item.comparison.leftValue}</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-secondary overflow-hidden">
                          <div
                            className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                            style={{ width: `${Math.min(100, Math.max(4, item.comparison.leftPct))}%` }}
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px] font-mono gap-2">
                          <span className="text-muted-foreground truncate">{item.comparison.rightLabel}</span>
                          <span className="text-foreground font-semibold shrink-0">{item.comparison.rightValue}</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-secondary overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              item.status === "leak" ? "bg-rose-500" : "bg-muted-foreground/50"
                            }`}
                            style={{ width: `${Math.min(100, Math.max(4, item.comparison.rightPct))}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Actionable Recommendation + Save to Checklist */}
              <div className={`${isExpanded ? "flex" : "hidden"} sm:flex pt-3 border-t border-border/60 flex-col sm:flex-row sm:items-center justify-between gap-3`}>
                <div className="flex items-start gap-2 text-xs text-foreground/90 min-w-0">
                  {item.status === "leak" ? (
                    <AlertTriangle size={14} className="text-amber-500 shrink-0 mt-0.5" />
                  ) : (
                    <Sparkles size={14} className="text-emerald-500 shrink-0 mt-0.5" />
                  )}
                  <span className="leading-snug">{item.recommendation}</span>
                </div>

                {trades.length > 0 && (
                  <button
                    type="button"
                    disabled={isSaved || isSaving}
                    onClick={() => handleSaveAsRule(item)}
                    className={`w-full sm:w-auto px-3 py-2 sm:py-1.5 rounded-xl text-[11px] font-bold transition-all flex items-center justify-center gap-1.5 shrink-0 cursor-pointer ${
                      isSaved
                        ? "bg-emerald-500 text-white"
                        : "bg-secondary hover:bg-foreground hover:text-background text-foreground border border-border"
                    }`}
                  >
                    {isSaved ? (
                      <>
                        <CheckCircle2 size={13} />
                        <span>Added to Checklist</span>
                      </>
                    ) : (
                      <>
                        <Plus size={13} />
                        <span>{isSaving ? "Saving..." : "Save as Rule"}</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
