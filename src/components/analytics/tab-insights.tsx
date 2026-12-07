"use client";

import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  TrendingUp,
  Clock,
  Brain,
  ShieldAlert,
  Flame,
  Award,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

interface TabInsightsProps {
  trades: any[];
  currencySymbol: string;
  hidePnl: boolean;
  formatMoney: (val: number) => string;
  timeframeLabel?: string;
}

interface InsightItem {
  id: string;
  title: string;
  headline: string;
  evidence: string;
  recommendation: string;
  gapText: string;
  sampleCount: number;
}

export function TabInsights({
  trades,
  currencySymbol,
  hidePnl,
  formatMoney,
  timeframeLabel = "All Time",
}: TabInsightsProps) {
  const displayMoney = (val: number) => (hidePnl ? "••••••" : formatMoney(val));

  const insightsList: InsightItem[] = useMemo(() => {
    if (!trades || trades.length === 0) {
      return [
        {
          id: "hold_times",
          title: "Hold times",
          headline: "Insufficient trade data to detect hold duration patterns",
          evidence: "Log at least 5 completed trades with entry and exit timestamps to unlock duration edge analysis.",
          recommendation: "Record accurate entry and exit times in your trade log.",
          gapText: "No data",
          sampleCount: 0,
        },
        {
          id: "emotions",
          title: "Discipline",
          headline: "Plan adherence tracking requires logged trade records",
          evidence: "Toggle 'Followed Plan' or tag emotions on your entries to analyze emotional leakage.",
          recommendation: "Always mark whether the trade execution aligned with your written rules.",
          gapText: "No data",
          sampleCount: 0,
        },
        {
          id: "time_of_day",
          title: "Time of day",
          headline: "Session performance will activate with IST trade timestamps",
          evidence: "Trade entries between 9:15 AM and 3:30 PM IST will be split into market open, midday, and closing sessions.",
          recommendation: "Execute during primary market liquidity windows.",
          gapText: "No data",
          sampleCount: 0,
        },
        {
          id: "best_setup",
          title: "Best setup",
          headline: "Setup alpha comparison requires logged strategy tags",
          evidence: "Assign playbooks or strategy tags to your trades to identify your highest expectancy edge.",
          recommendation: "Group your trades by strategy or setup in your journal.",
          gapText: "No data",
          sampleCount: 0,
        },
        {
          id: "win_streaks",
          title: "Win streaks",
          headline: "Streak sizing analysis activates with sequential trades",
          evidence: "We measure whether position sizing expands or contracts following consecutive wins.",
          recommendation: "Maintain fixed unit risk regardless of previous trade outcome.",
          gapText: "No data",
          sampleCount: 0,
        },
        {
          id: "grade_discipline",
          title: "Grade discipline",
          headline: "Setup grade performance requires trade quality tagging",
          evidence: "Rate your execution quality (A+, A, B, C, F) to identify where edge concentrates.",
          recommendation: "Focus capital exclusively on high-conviction A+ setups.",
          gapText: "No data",
          sampleCount: 0,
        },
      ];
    }

    // 1. Hold times calculation (< 15m vs >= 15m)
    let shortWins = 0;
    let shortTotal = 0;
    let shortPnl = 0;
    let longWins = 0;
    let longTotal = 0;
    let longPnl = 0;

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
          shortTotal++;
          shortPnl += pnl;
          if (pnl > 0) shortWins++;
        } else {
          longTotal++;
          longPnl += pnl;
          if (pnl > 0) longWins++;
        }
      }
    });

    const shortWr = shortTotal > 0 ? Math.round((shortWins / shortTotal) * 100) : 0;
    const longWr = longTotal > 0 ? Math.round((longWins / longTotal) * 100) : 0;
    const holdGap = Math.abs(longWr - shortWr);
    const holdFavorsLong = longWr >= shortWr;

    const holdInsight: InsightItem = {
      id: "hold_times",
      title: "Hold times",
      headline:
        shortTotal + longTotal > 0
          ? `You win ${shortWr}% of quick trades (<15m) vs ${longWr}% of longer holds (≥15m)`
          : `Trades held longer show distinct expectancy vs quick scalps`,
      evidence:
        shortTotal + longTotal > 0
          ? `Short trades (<15m): ${shortWr}% WR across ${shortTotal} trades (${displayMoney(shortPnl)}). Longer holds: ${longWr}% WR across ${longTotal} trades (${displayMoney(longPnl)}).`
          : `Record duration on your trades to calculate holding edge.`,
      recommendation: holdFavorsLong
        ? "You realize stronger expectancy when giving trades room to develop. Avoid cutting winners prematurely."
        : "Quick scalps show tighter risk control in your current playbook. Lock in gains methodically.",
      gapText: `${holdGap}pp win rate gap · ${holdFavorsLong ? "longer holds win more" : "scalps perform better"}`,
      sampleCount: shortTotal + longTotal || trades.length,
    };

    // 2. Emotions & Discipline (Followed Plan)
    let planWins = 0;
    let planTotal = 0;
    let planPnl = 0;
    let noPlanWins = 0;
    let noPlanTotal = 0;
    let noPlanPnl = 0;

    trades.forEach((t) => {
      const pnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);
      const isPlan = t.followedPlan === true || t.followedPlan === 1 || t.followedPlan === "true";
      const hasPlanField = t.followedPlan !== null && t.followedPlan !== undefined;

      if (hasPlanField) {
        if (isPlan) {
          planTotal++;
          planPnl += pnl;
          if (pnl > 0) planWins++;
        } else {
          noPlanTotal++;
          noPlanPnl += pnl;
          if (pnl > 0) noPlanWins++;
        }
      } else {
        // Fallback to emotion field if followedPlan is missing
        const emotion = String(t.emotion || "").toLowerCase();
        if (emotion === "disciplined" || emotion === "patient" || emotion === "calm") {
          planTotal++;
          planPnl += pnl;
          if (pnl > 0) planWins++;
        } else if (emotion === "fomo" || emotion === "revenge" || emotion === "impatient" || emotion === "fear") {
          noPlanTotal++;
          noPlanPnl += pnl;
          if (pnl > 0) noPlanWins++;
        }
      }
    });

    const planWr = planTotal > 0 ? Math.round((planWins / planTotal) * 100) : 0;
    const noPlanWr = noPlanTotal > 0 ? Math.round((noPlanWins / noPlanTotal) * 100) : 0;
    const planGap = Math.abs(planWr - noPlanWr);

    const emotionInsight: InsightItem = {
      id: "emotions",
      title: "Discipline",
      headline:
        planTotal + noPlanTotal > 0
          ? `Planned executions yield ${planWr}% win rate vs ${noPlanWr}% on impulsive trades`
          : `Following your written plan protects capital from emotional mistakes`,
      evidence:
        planTotal + noPlanTotal > 0
          ? `Planned trades: ${planWr}% WR across ${planTotal} trades (${displayMoney(planPnl)}). Off-plan/impulsive: ${noPlanWr}% WR across ${noPlanTotal} trades (${displayMoney(noPlanPnl)}).`
          : `Mark 'Followed Plan' on your entries to quantify your discipline edge.`,
      recommendation:
        planPnl >= noPlanPnl
          ? "Unplanned trades are your largest source of leakage. Refuse entries that lack clear setup criteria."
          : "Maintain written pre-market checklist before clicking execute.",
      gapText: `${planGap}pp discipline spread · ${displayMoney(planPnl - noPlanPnl)} net impact`,
      sampleCount: planTotal + noPlanTotal || trades.length,
    };

    // 3. Time of Day (IST Market Hours)
    const sessionBuckets: Record<string, { name: string; pnl: number; count: number; wins: number }> = {
      open: { name: "Morning Open (9:15 - 11:00)", pnl: 0, count: 0, wins: 0 },
      mid: { name: "Mid-Day (11:00 - 13:30)", pnl: 0, count: 0, wins: 0 },
      close: { name: "Closing Bell (13:30 - 15:30)", pnl: 0, count: 0, wins: 0 },
      other: { name: "Extended / Other", pnl: 0, count: 0, wins: 0 },
    };

    trades.forEach((t) => {
      const pnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);
      const dateStr = t.entryTime || t.openedAt || t.createdAt;
      if (!dateStr) return;
      const d = new Date(dateStr);
      // Convert to IST (UTC+5:30)
      const utc = d.getTime() + d.getTimezoneOffset() * 60000;
      const istDate = new Date(utc + 5.5 * 3600000);
      const h = istDate.getHours();
      const m = istDate.getMinutes();
      const timeNum = h * 60 + m;

      let key = "other";
      if (timeNum >= 555 && timeNum < 660) key = "open"; // 9:15 - 11:00
      else if (timeNum >= 660 && timeNum < 810) key = "mid"; // 11:00 - 13:30
      else if (timeNum >= 810 && timeNum <= 930) key = "close"; // 13:30 - 15:30

      sessionBuckets[key].pnl += pnl;
      sessionBuckets[key].count++;
      if (pnl > 0) sessionBuckets[key].wins++;
    });

    const activeSessions = Object.values(sessionBuckets).filter((s) => s.count > 0);
    activeSessions.sort((a, b) => b.pnl - a.pnl);

    const bestSession = activeSessions[0] || { name: "Morning Open", pnl: 0, count: 0, wins: 0 };
    const worstSession =
      activeSessions.length > 1 ? activeSessions[activeSessions.length - 1] : bestSession;
    const bestWr = bestSession.count > 0 ? Math.round((bestSession.wins / bestSession.count) * 100) : 0;
    const worstWr = worstSession.count > 0 ? Math.round((worstSession.wins / worstSession.count) * 100) : 0;

    const timeInsight: InsightItem = {
      id: "time_of_day",
      title: "Time of day",
      headline:
        activeSessions.length > 0
          ? `${bestSession.name} produces ${displayMoney(bestSession.pnl)} net gains`
          : `Trading edge varies significantly by Indian market session`,
      evidence:
        activeSessions.length > 0
          ? `Best window: ${bestSession.name} (${displayMoney(bestSession.pnl)}, ${bestWr}% WR, ${bestSession.count} trades). Lowest: ${worstSession.name} (${displayMoney(worstSession.pnl)}, ${worstWr}% WR, ${worstSession.count} trades).`
          : `IST trading timestamps will automatically break down session expectancy.`,
      recommendation:
        worstSession.pnl < 0
          ? `Consider halting trading during ${worstSession.name} to preserve capital generated during ${bestSession.name}.`
          : `Focus your execution size during high-expectancy windows like ${bestSession.name}.`,
      gapText: `${displayMoney(bestSession.pnl - worstSession.pnl)} session edge spread`,
      sampleCount: activeSessions.reduce((acc, s) => acc + s.count, 0) || trades.length,
    };

    // 4. Best Setup / Strategy Alpha
    const setupMap: Record<string, { pnl: number; count: number; wins: number }> = {};
    trades.forEach((t) => {
      const pnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);
      const name =
        t.strategy?.name ||
        t.strategyId ||
        t.setupId ||
        t.setupLegacy ||
        t.symbol ||
        "Discretionary";
      if (!setupMap[name]) setupMap[name] = { pnl: 0, count: 0, wins: 0 };
      setupMap[name].pnl += pnl;
      setupMap[name].count++;
      if (pnl > 0) setupMap[name].wins++;
    });

    const setupList = Object.entries(setupMap).map(([name, stat]) => ({
      name,
      ...stat,
      wr: Math.round((stat.wins / stat.count) * 100),
    }));
    setupList.sort((a, b) => b.pnl - a.pnl);

    const topSetup = setupList[0] || { name: "Main Setup", pnl: 0, count: 0, wins: 0, wr: 0 };
    const bottomSetup =
      setupList.length > 1 ? setupList[setupList.length - 1] : topSetup;

    const setupInsight: InsightItem = {
      id: "best_setup",
      title: "Best setup",
      headline:
        setupList.length > 0
          ? `${topSetup.name} leads with ${displayMoney(topSetup.pnl)} (${topSetup.wr}% WR)`
          : `Setup classification isolates your highest-expectancy playbook`,
      evidence:
        setupList.length > 0
          ? `Top performer: ${topSetup.name} generated ${displayMoney(topSetup.pnl)} over ${topSetup.count} trades. Lowest: ${bottomSetup.name} generated ${displayMoney(bottomSetup.pnl)} (${bottomSetup.wr}% WR, ${bottomSetup.count} trades).`
          : `Tag setups in your trade logs to rank their profitability.`,
      recommendation:
        topSetup.pnl > bottomSetup.pnl
          ? `Allocate primary risk units to ${topSetup.name} and review or pause ${bottomSetup.name}.`
          : `Maintain rigorous trade journals to filter out negative-expectancy patterns.`,
      gapText: `${displayMoney(topSetup.pnl - bottomSetup.pnl)} setup spread`,
      sampleCount: setupList.reduce((acc, s) => acc + s.count, 0) || trades.length,
    };

    // 5. Win Streaks & Sizing Drift
    const sortedTrades = [...trades].sort((a, b) => {
      const dA = new Date(a.entryTime || a.openedAt || a.createdAt || 0).getTime();
      const dB = new Date(b.entryTime || b.openedAt || b.createdAt || 0).getTime();
      return dA - dB;
    });

    let baselineSizes: number[] = [];
    let streakSizes: number[] = [];
    let consecutiveWins = 0;

    sortedTrades.forEach((t) => {
      const pnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);
      const size = Number(t.size ?? t.quantity ?? t.multiplier ?? 1);
      if (consecutiveWins >= 2) {
        streakSizes.push(size);
      } else {
        baselineSizes.push(size);
      }

      if (pnl > 0) {
        consecutiveWins++;
      } else {
        consecutiveWins = 0;
      }
    });

    const avgBaseline =
      baselineSizes.length > 0
        ? baselineSizes.reduce((a, b) => a + b, 0) / baselineSizes.length
        : 1;
    const avgStreak =
      streakSizes.length > 0
        ? streakSizes.reduce((a, b) => a + b, 0) / streakSizes.length
        : avgBaseline;
    const sizeDiffPct =
      avgBaseline > 0 ? Math.round(((avgStreak - avgBaseline) / avgBaseline) * 100) : 0;

    const streakInsight: InsightItem = {
      id: "win_streaks",
      title: "Win streaks",
      headline:
        streakSizes.length > 0
          ? `Position sizing ${sizeDiffPct >= 0 ? "expands" : "contracts"} by ${Math.abs(sizeDiffPct)}% following win streaks`
          : `Position sizing consistency protects against drawdown after streaks`,
      evidence:
        streakSizes.length > 0
          ? `Average size after 2+ wins: ${avgStreak.toFixed(1)} contracts. Baseline trade size: ${avgBaseline.toFixed(1)} contracts across ${sortedTrades.length} trades.`
          : `Fixed lot size discipline is maintained across your current sequence of trades.`,
      recommendation:
        sizeDiffPct > 20
          ? "Guard against euphoric over-sizing after a winning run. Lock fixed risk per trade."
          : "Consistent position sizing prevents one large loss from wiping out multiple wins.",
      gapText: `${Math.abs(sizeDiffPct)}% sizing drift detected`,
      sampleCount: sortedTrades.length,
    };

    // 6. Grade Discipline / High Conviction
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

      gradeMap[grade].pnl += pnl;
      gradeMap[grade].count++;
      if (pnl > 0) gradeMap[grade].wins++;
    });

    const aWr = gradeMap.A.count > 0 ? Math.round((gradeMap.A.wins / gradeMap.A.count) * 100) : 0;
    const cWr = gradeMap.C.count > 0 ? Math.round((gradeMap.C.wins / gradeMap.C.count) * 100) : 0;

    const gradeInsight: InsightItem = {
      id: "grade_discipline",
      title: "Grade discipline",
      headline:
        gradeMap.A.count > 0
          ? `Grade A/high-conviction setups produce ${displayMoney(gradeMap.A.pnl)} (${aWr}% WR)`
          : `Higher conviction setups consistently yield stronger risk-adjusted returns`,
      evidence: `Grade A setups: ${displayMoney(gradeMap.A.pnl)} across ${gradeMap.A.count} trades (${aWr}% WR). Lower conviction: ${displayMoney(gradeMap.C.pnl)} across ${gradeMap.C.count} trades (${cWr}% WR).`,
      recommendation:
        gradeMap.A.pnl > gradeMap.C.pnl
          ? "Refuse lower conviction Grade B/C setups entirely to protect capital."
          : "Ensure every entry has clear structural confirmation before execution.",
      gapText: `${displayMoney(gradeMap.A.pnl - gradeMap.C.pnl)} quality advantage`,
      sampleCount: trades.length,
    };

    return [
      holdInsight,
      emotionInsight,
      timeInsight,
      setupInsight,
      streakInsight,
      gradeInsight,
    ];
  }, [trades, hidePnl, formatMoney]);

  const [selectedId, setSelectedId] = useState<string>("hold_times");
  const [expandedMobileId, setExpandedMobileId] = useState<string | null>(null);
  const selectedInsight = insightsList.find((i) => i.id === selectedId) || insightsList[0];
  const [appliedIds, setAppliedIds] = useState<Record<string, boolean>>({});
  const applied = !!appliedIds[selectedInsight.id];

  return (
    <div className="space-y-4">
      {/* Mobile Inline Accordion Insights (< lg): Title + Timeframe + Short Real Summary + "See Insight" */}
      <div className="lg:hidden space-y-3">
        {insightsList.map((item) => {
          const isOpen = expandedMobileId === item.id;
          const isApplied = !!appliedIds[item.id];
          return (
            <div
              key={item.id}
              className="rounded-2xl border border-border bg-card overflow-hidden shadow-xs transition-colors"
            >
              <div className="p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-foreground truncate">{item.title}</span>
                  <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-secondary border border-border text-muted-foreground shrink-0">
                    {timeframeLabel}
                  </span>
                </div>

                <p className="text-xs text-muted-foreground leading-snug">
                  {item.gapText}
                </p>

                <button
                  type="button"
                  onClick={() => setExpandedMobileId(isOpen ? null : item.id)}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-secondary/70 hover:bg-secondary text-xs font-semibold text-foreground border border-border/70 transition-colors cursor-pointer"
                >
                  <span>{isOpen ? "Hide Insight" : "See Insight"}</span>
                  {isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </button>
              </div>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden border-t border-border/60 bg-secondary/20"
                  >
                    <div className="p-4 space-y-3">
                      <h4 className="text-sm font-bold text-foreground leading-snug">
                        {item.headline}
                      </h4>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {item.evidence}
                      </p>
                      <div className="p-3 rounded-xl bg-card border border-border/70 text-xs text-foreground flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                        <span>{item.recommendation}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="text-[11px] font-mono text-muted-foreground">
                          {item.sampleCount} trades
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setAppliedIds((prev) => ({ ...prev, [item.id]: true }))
                          }
                          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                            isApplied
                              ? "bg-emerald-500 text-white"
                              : "bg-foreground text-background hover:opacity-90"
                          }`}
                        >
                          {isApplied ? (
                            <>
                              <CheckCircle2 size={13} /> Applied
                            </>
                          ) : (
                            <>
                              Apply <ArrowRight size={12} />
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>

      {/* Desktop Master-Detail Layout (lg+) */}
      <div className="hidden lg:grid lg:grid-cols-12 gap-6">
        {/* Left Category Cards Grid */}
        <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-3 content-start">
          {insightsList.map((item) => {
            const isSelected = selectedId === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setSelectedId(item.id)}
                className={`p-5 rounded-2xl border text-left transition-all relative flex flex-col justify-between h-32 cursor-pointer ${
                  isSelected
                    ? "bg-foreground text-background border-foreground shadow-md font-bold scale-[1.02]"
                    : "bg-card text-foreground hover:bg-secondary/40 border-border/80 shadow-xs"
                }`}
              >
                <div className="space-y-1">
                  <span className="text-base sm:text-lg font-bold tracking-tight block">
                    {item.title}
                  </span>
                  <span className={`text-[11px] block truncate ${isSelected ? "text-background/80" : "text-muted-foreground"}`}>
                    {item.gapText}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 text-xs opacity-80 pt-2 border-t border-current/10">
                  <span>See insight</span>
                  <ArrowRight size={13} />
                </div>
              </button>
            );
          })}
        </div>

        {/* Right Insight Detail Card */}
        <div className="lg:col-span-7 rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-xs flex flex-col justify-between min-h-[380px]">
          <div className="space-y-4">
            <span className="text-xs uppercase font-bold tracking-wider text-muted-foreground block">
              {timeframeLabel} • {selectedInsight.title}
            </span>

            <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground leading-snug">
              {selectedInsight.headline}
            </h3>

            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              {selectedInsight.evidence}
            </p>

            {/* Recommendation pill */}
            <div className="p-3.5 rounded-2xl bg-secondary/60 border border-border/60 text-xs text-foreground flex items-center gap-2.5">
              <span className="w-2 h-2 rounded-full bg-foreground shrink-0" />
              <span>{selectedInsight.recommendation}</span>
            </div>
          </div>

          <div className="pt-6 border-t border-border/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <span className="text-xs font-mono text-muted-foreground">
              {selectedInsight.gapText} • {selectedInsight.sampleCount} trades
            </span>

            <button
              onClick={() =>
                setAppliedIds((prev) => ({ ...prev, [selectedInsight.id]: true }))
              }
              className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer ${
                applied
                  ? "bg-emerald-500 text-white"
                  : "bg-foreground text-background hover:opacity-90 active:scale-95"
              }`}
            >
              {applied ? (
                <>
                  <CheckCircle2 size={14} /> Rule Applied to Playbook
                </>
              ) : (
                <>
                  Apply this insight <ArrowRight size={13} />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
