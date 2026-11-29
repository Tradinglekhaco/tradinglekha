"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { AnimatedCounter } from "@/components/ui/animated-counter";
import { resolveTradeTimeframe } from "@/lib/timeframe";
import {
  TrendingUp,
  TrendingDown,
  Layers,
  Award,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Clock,
  PieChart as PieIcon,
  BarChart3,
  Info,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  ReferenceLine,
} from "recharts";

interface TabPerformanceProps {
  trades: any[];
  currencySymbol: string;
  hidePnl: boolean;
  formatMoney: (val: number) => string;
}

export function TabPerformance({
  trades,
  currencySymbol,
  hidePnl,
  formatMoney,
}: TabPerformanceProps) {
  const displayMoney = (val: number) => (hidePnl ? "••••••" : formatMoney(val));

  // Fetch user's currently active playbooks/setups so deleted/unowned setups never appear
  const [activeSetups, setActiveSetups] = useState<{ ids: Set<string>; names: Set<string> } | null>(null);
  useEffect(() => {
    let mounted = true;
    fetch("/api/setups")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!mounted || !Array.isArray(data)) return;
        const ids = new Set<string>();
        const names = new Set<string>();
        data.forEach((s: any) => {
          if (s?.id) ids.add(String(s.id));
          const n = (s?.nameNormalized || s?.name || "").trim().toLowerCase();
          if (n) names.add(n);
        });
        setActiveSetups({ ids, names });
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  // 1. Strategies Performance (100% Real User Setups Only - No Dummy/Fallback Labels)
  const strategies = useMemo(() => {
    if (!activeSetups) return [];
    const map = new Map<string, { trades: number; wins: number; pnl: number }>();
    trades.forEach((t) => {
      const rawName =
        t.setup?.name ||
        t.setupLegacy ||
        (typeof t.setup === "string" ? t.setup : "") ||
        t.strategy?.name ||
        t.playbook?.name ||
        "";
      const name = String(rawName).trim();
      if (!name || name.toLowerCase() === "discretionary / general" || name.toLowerCase() === "discretionary / no setup") {
        return;
      }

      const setupId = t.setupId || t.setup?.id;
      const matchesId = setupId ? activeSetups.ids.has(String(setupId)) : false;
      const matchesName = activeSetups.names.has(name.toLowerCase());
      if (!matchesId && !matchesName) return;

      const pnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);
      const existing = map.get(name) || { trades: 0, wins: 0, pnl: 0 };
      map.set(name, {
        trades: existing.trades + 1,
        wins: existing.wins + (pnl > 0 ? 1 : 0),
        pnl: existing.pnl + pnl,
      });
    });

    return Array.from(map.entries())
      .map(([name, s]) => ({
        name,
        trades: s.trades,
        winRate: Math.round((s.wins / s.trades) * 100),
        pnl: s.pnl,
      }))
      .sort((a, b) => b.trades - a.trades);
  }, [trades, activeSetups]);

  // 2. Playbook Report Card (Active User Setups Only - Never Phantom or Deleted Setups)
  const reportCards = useMemo(() => {
    if (!activeSetups) return [];
    const map = new Map<string, { trades: number; wins: number; pnl: number }>();
    trades.forEach((t) => {
      const rawName =
        t.setup?.name ||
        t.setupLegacy ||
        (typeof t.setup === "string" ? t.setup : "") ||
        t.playbook?.name ||
        t.strategy?.name ||
        "";
      const name = String(rawName).trim();
      if (!name || name.toLowerCase() === "discretionary / general" || name.toLowerCase() === "discretionary / no setup") {
        return;
      }

      if (activeSetups) {
        const setupId = t.setupId || t.setup?.id;
        const matchesId = setupId ? activeSetups.ids.has(String(setupId)) : false;
        const matchesName = activeSetups.names.has(name.toLowerCase());
        if (!matchesId && !matchesName) return;
      }

      const pnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);
      const existing = map.get(name) || { trades: 0, wins: 0, pnl: 0 };
      map.set(name, {
        trades: existing.trades + 1,
        wins: existing.wins + (pnl > 0 ? 1 : 0),
        pnl: existing.pnl + pnl,
      });
    });

    return Array.from(map.entries())
      .map(([name, s]) => {
        const wr = Math.round((s.wins / s.trades) * 100);
        const avg = s.pnl / s.trades;
        let grade = "C";
        if (wr >= 65 && avg > 0) grade = "A+";
        else if (wr >= 50 && avg > 0) grade = "A";
        else if (wr >= 40) grade = "B";
        else if (wr >= 30) grade = "C";
        else grade = "F";

        return {
          grade,
          name,
          wr,
          avg,
          trades: s.trades,
          reliable: s.trades >= 15,
        };
      })
      .sort((a, b) => b.trades - a.trades);
  }, [trades, activeSetups]);

  // 3. What You Trade (Donut breakdowns for Market & Symbol)
  const whatYouTrade = useMemo(() => {
    const marketMap = new Map<string, { count: number; pnl: number; wins: number }>();
    const symbolMap = new Map<string, { count: number; pnl: number; wins: number }>();

    trades.forEach((t) => {
      const market = t.assetClass || "Primary";
      const symbol = t.symbol || "EQUITY";
      const pnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);

      const m = marketMap.get(market) || { count: 0, pnl: 0, wins: 0 };
      marketMap.set(market, {
        count: m.count + 1,
        pnl: m.pnl + pnl,
        wins: m.wins + (pnl > 0 ? 1 : 0),
      });

      const s = symbolMap.get(symbol) || { count: 0, pnl: 0, wins: 0 };
      symbolMap.set(symbol, {
        count: s.count + 1,
        pnl: s.pnl + pnl,
        wins: s.wins + (pnl > 0 ? 1 : 0),
      });
    });

    const total = trades.length || 1;
    const markets = Array.from(marketMap.entries()).map(([name, data]) => ({
      name,
      count: data.count,
      pct: Math.round((data.count / total) * 100),
      pnl: data.pnl,
      wr: Math.round((data.wins / (data.count || 1)) * 100),
    }));

    const symbols = Array.from(symbolMap.entries())
      .map(([name, data]) => ({
        name,
        count: data.count,
        pct: Math.round((data.count / total) * 100),
        pnl: data.pnl,
        wr: Math.round((data.wins / (data.count || 1)) * 100),
      }))
      .sort((a, b) => b.count - a.count);

    return {
      topMarket: markets[0] || { name: "No Trades", pct: 0, pnl: 0, count: 0, wr: 0 },
      markets,
      topSymbol: symbols[0] || { name: "No Trades", pct: 0, pnl: 0, count: 0, wr: 0 },
      symbols,
    };
  }, [trades]);

  // 4. P&L by Trade Grade (Execution discipline evaluation)
  const pnlByGrade = useMemo(() => {
    const grades = ["A+", "A", "B", "C", "F"];
    const map: Record<string, number> = { "A+": 0, A: 0, B: 0, C: 0, F: 0 };

    trades.forEach((t) => {
      const g = String(t.grade || "B").toUpperCase().trim();
      const pnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);
      if (map[g] !== undefined) {
        map[g] += pnl;
      } else {
        map["B"] += pnl;
      }
    });

    return grades.map((g) => ({ grade: g, pnl: map[g] }));
  }, [trades]);

  // 5. Win Rate by Trade Type (Scalp: <=5m, Day Trade: 5m-4h, Swing: >4h)
  const wrByTradeType = useMemo(() => {
    const map: Record<string, { wins: number; total: number; pnl: number }> = {
      Scalp: { wins: 0, total: 0, pnl: 0 },
      Day: { wins: 0, total: 0, pnl: 0 },
      Swing: { wins: 0, total: 0, pnl: 0 },
    };

    trades.forEach((t) => {
      let hold = Number(t.holdMinutes ?? 0);
      if (hold === 0 && t.entryTime && t.exitTime) {
        const diffMs = new Date(t.exitTime).getTime() - new Date(t.entryTime).getTime();
        hold = Math.max(0, Math.round(diffMs / 60000));
      }

      let cat = "Day";
      if (hold > 0 && hold <= 5) cat = "Scalp";
      else if (hold > 240) cat = "Swing";

      const pnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);
      map[cat].total++;
      if (pnl > 0) map[cat].wins++;
      map[cat].pnl += pnl;
    });

    return ["Scalp", "Day", "Swing"].map((k) => ({
      type: k,
      total: map[k].total,
      winRate: map[k].total > 0 ? Math.round((map[k].wins / map[k].total) * 100) : 0,
      pnl: map[k].pnl,
    }));
  }, [trades]);

  // 6. Setups by Session Matrix (Calculated from Real Trade Times in IST)
  const sessionMatrix = useMemo(() => {
    // Session buckets:
    // Morning Open (09:15 - 11:00 IST)
    // Mid-Day (11:00 - 13:30 IST)
    // Closing Session (13:30 - 15:30 IST)
    // After-Hours / Other (15:30 - 09:15 IST)
    const sessionLabels = ["Morning Open", "Mid-Day", "Closing", "Other"];

    const getSessionKey = (t: any): string => {
      const d = new Date(t.entryTime || t.openedAt || t.createdAt || 0);
      if (isNaN(d.getTime())) return "Other";
      // Convert to IST (UTC+5:30)
      const utc = d.getTime() + d.getTimezoneOffset() * 60000;
      const istDate = new Date(utc + 3600000 * 5.5);
      const hours = istDate.getHours();
      const minutes = istDate.getMinutes();
      const timeVal = hours * 60 + minutes;

      if (timeVal >= 555 && timeVal < 660) return "Morning Open"; // 09:15 - 11:00
      if (timeVal >= 660 && timeVal < 810) return "Mid-Day"; // 11:00 - 13:30
      if (timeVal >= 810 && timeVal <= 930) return "Closing"; // 13:30 - 15:30
      return "Other";
    };

    const stratMap = new Map<string, Record<string, number>>();
    const setupMap = new Map<string, Record<string, number>>();

    trades.forEach((t) => {
      const sName = t.setup?.name || t.setupLegacy || t.setup || t.strategy?.name || t.strategyId || "Discretionary";
      const uName = t.setup?.name || t.setupLegacy || t.setup || t.playbook?.name || "Discretionary";
      const sess = getSessionKey(t);
      const pnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);

      // Strategy aggregation
      if (!stratMap.has(sName)) {
        stratMap.set(sName, { "Morning Open": 0, "Mid-Day": 0, "Closing": 0, "Other": 0, Total: 0 });
      }
      const sRecord = stratMap.get(sName)!;
      sRecord[sess] = (sRecord[sess] || 0) + pnl;
      sRecord.Total += pnl;

      // Setup aggregation
      if (!setupMap.has(uName)) {
        setupMap.set(uName, { "Morning Open": 0, "Mid-Day": 0, "Closing": 0, "Other": 0, Total: 0 });
      }
      const uRecord = setupMap.get(uName)!;
      uRecord[sess] = (uRecord[sess] || 0) + pnl;
      uRecord.Total += pnl;
    });

    const strategiesRows = Array.from(stratMap.entries()).map(([name, rec]) => ({
      name,
      Total: rec.Total || 0,
      ...rec,
    }));

    const setupsRows = Array.from(setupMap.entries()).map(([name, rec]) => ({
      name,
      Total: rec.Total || 0,
      ...rec,
    }));

    return { sessionLabels, strategiesRows, setupsRows };
  }, [trades]);

  // 6b. Performance by Real Timeframe
  const timeframeRows = useMemo(() => {
    const tfMap = new Map<string, { pnl: number; wins: number; count: number }>();
    trades.forEach((t) => {
      const tf = resolveTradeTimeframe(t) || "Unspecified";
      const pnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);
      const existing = tfMap.get(tf) || { pnl: 0, wins: 0, count: 0 };
      tfMap.set(tf, {
        pnl: existing.pnl + pnl,
        wins: existing.wins + (pnl > 0 ? 1 : 0),
        count: existing.count + 1,
      });
    });

    return Array.from(tfMap.entries())
      .map(([timeframe, d]) => ({
        timeframe,
        pnl: d.pnl,
        count: d.count,
        winRate: d.count > 0 ? Math.round((d.wins / d.count) * 100) : 0,
      }))
      .sort((a, b) => b.pnl - a.pnl);
  }, [trades]);

  // 7. Confluences that pay (Real trade confluences, confirmations, checklist options)
  const [confluenceTab, setConfluenceTab] = useState<"confluences" | "confirmations" | "bonuses">("confluences");

  const confluencesData = useMemo(() => {
    // Extract real factors across trades
    const factorMap = new Map<string, { withWins: number; withCount: number; withPnl: number }>();
    let totalWins = 0;
    const totalTrades = trades.length || 1;

    trades.forEach((t) => {
      const pnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);
      const isWin = pnl > 0;
      if (isWin) totalWins++;

      let tagsToInspect: string[] = [];
      if (confluenceTab === "confluences") {
        if (Array.isArray(t.confluences)) tagsToInspect.push(...t.confluences);
        if (t.timeframe) tagsToInspect.push(`${t.timeframe} Structure`);
        if (t.side) tagsToInspect.push(`${t.side} Flow`);
        if (t.entryReason) tagsToInspect.push(t.entryReason);
      } else if (confluenceTab === "confirmations") {
        if (t.tradeMetadata?.passedChecks && Array.isArray(t.tradeMetadata.passedChecks)) {
          tagsToInspect.push(...t.tradeMetadata.passedChecks);
        }
        if (t.hasStop) tagsToInspect.push("Stop Loss Placed");
        if (t.hasTarget) tagsToInspect.push("Target Set");
        if (t.followedPlan) tagsToInspect.push("Plan Followed");
      } else {
        // bonuses / rules compliance
        if (t.emotion) tagsToInspect.push(`Emotion: ${t.emotion}`);
        if (t.riskReward && Number(t.riskReward) >= 1.5) tagsToInspect.push("RR >= 1.5");
        if (t.rMultiple && Number(t.rMultiple) >= 2) tagsToInspect.push("R >= 2");
      }

      // De-duplicate tags for this trade
      const uniqueTags = Array.from(new Set(tagsToInspect.filter(Boolean)));
      uniqueTags.forEach((tag) => {
        const clean = String(tag).trim();
        if (!clean) return;
        const existing = factorMap.get(clean) || { withWins: 0, withCount: 0, withPnl: 0 };
        factorMap.set(clean, {
          withWins: existing.withWins + (isWin ? 1 : 0),
          withCount: existing.withCount + 1,
          withPnl: existing.withPnl + pnl,
        });
      });
    });

    const baselineWr = Math.round((totalWins / totalTrades) * 100);

    return Array.from(factorMap.entries())
      .map(([name, data]) => {
        const withWr = Math.round((data.withWins / data.withCount) * 100);
        // Estimate withoutWr by subtracting impact
        const withoutCount = Math.max(1, totalTrades - data.withCount);
        const withoutWins = Math.max(0, totalWins - data.withWins);
        const withoutWr = Math.round((withoutWins / withoutCount) * 100);
        const avg = data.withPnl / data.withCount;

        return {
          name,
          trades: data.withCount,
          withWr,
          withoutWr,
          avg,
        };
      })
      .sort((a, b) => b.trades - a.trades)
      .slice(0, 10);
  }, [trades, confluenceTab]);

  return (
    <div className="space-y-6">
      {/* 1. Strategies Win Rate & Playbook Report Card */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Card: Win rate by strategy (Placed at top, no empty gaps) */}
        <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs flex flex-col justify-start space-y-4">
          <div>
            <h3 className="text-sm font-bold text-foreground">Win rate by strategy</h3>
            <p className="text-xs text-muted-foreground">
              The strategies in your trade logs: bar = win rate, colour = money
            </p>
          </div>

          {strategies.length > 0 ? (
            <div className="space-y-3.5">
              {strategies.map((strat) => (
                <div key={strat.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="font-semibold text-foreground truncate max-w-[200px] sm:max-w-[260px]">
                      {strat.name}
                    </div>
                    <div className="flex items-center font-mono shrink-0">
                      <span className="font-bold text-foreground">
                        <AnimatedCounter value={strat.winRate} suffix="%" />
                      </span>
                    </div>
                  </div>

                  {/* Range Bar */}
                  <div className="w-full h-2 rounded-full bg-secondary overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${strat.winRate}%` }}
                      transition={{ duration: 0.8, ease: "easeOut" }}
                      className={`h-full rounded-full ${
                        strat.pnl >= 0 ? "bg-emerald-500" : "bg-rose-500"
                      }`}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-10 text-center text-xs text-muted-foreground border border-dashed border-border rounded-2xl">
              No tagged strategies logged yet. Assign strategies in your trade logs to view attribution.
            </div>
          )}
        </div>

        {/* Right Card: Playbook report card (100% Real Setups) */}
        <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-foreground">Playbook report card</h3>
              <p className="text-xs text-muted-foreground">
                Quick setup grades & reliability from real trades
              </p>
            </div>
            <Link
              href="/dashboard/playbook"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-secondary/40 hover:bg-secondary text-xs font-semibold text-foreground transition-all shrink-0 hover:border-primary/40 cursor-pointer shadow-xs active:scale-95"
            >
              <span>Deep Analysis</span>
              <ArrowRight size={13} className="text-muted-foreground" />
            </Link>
          </div>

          {reportCards.length > 0 ? (
            <div className="space-y-3">
              {reportCards.slice(0, 4).map((rc, idx) => (
                <Link
                  key={idx}
                  href={`/dashboard/playbook?setup=${encodeURIComponent(rc.name)}`}
                  className="px-4 py-3.5 sm:px-5 sm:py-4 rounded-2xl bg-secondary/35 border border-border/70 flex items-center justify-between gap-3 hover:border-primary/40 hover:bg-secondary/60 transition-all cursor-pointer group"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div
                      className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center font-bold font-mono text-sm sm:text-base shrink-0 transition-transform group-hover:scale-105 ${
                        rc.grade.startsWith("A")
                          ? "bg-foreground text-background font-extrabold"
                          : rc.grade === "B"
                          ? "bg-secondary text-foreground border border-border"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {rc.grade}
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="text-sm font-bold text-foreground truncate block group-hover:text-primary transition-colors">
                        {rc.name}
                      </span>
                      <span className="text-[11px] text-muted-foreground font-mono truncate block whitespace-nowrap">
                        <AnimatedCounter value={rc.wr} suffix="% WR" /> • {rc.trades}t • {displayMoney(rc.avg)}
                      </span>
                    </div>
                  </div>

                  <div className="shrink-0 flex items-center gap-2 whitespace-nowrap">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border whitespace-nowrap ${
                        rc.reliable
                          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                          : "bg-secondary text-muted-foreground border-border/60"
                      }`}
                    >
                      {rc.reliable ? "Reliable" : "Low sample"}
                    </span>
                    <ArrowUpRight size={14} className="text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center text-xs text-muted-foreground border border-dashed border-border rounded-2xl space-y-2">
              <p>No playbook setups tagged in your trades yet.</p>
              <Link
                href="/dashboard/playbook"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
              >
                <span>Configure Setups in Playbook</span>
                <ArrowRight size={12} />
              </Link>
            </div>
          )}

          <div className="pt-2 border-t border-border/50 flex items-center justify-between text-[11px] text-muted-foreground">
            <span>Visual spider graphs & blueprints in Playbook</span>
            <Link
              href="/dashboard/playbook"
              className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
            >
              <span>View All Setups</span>
              <ArrowRight size={12} />
            </Link>
          </div>
        </div>
      </div>

      {/* 2. What you trade & P&L by Grade / Trade Type */}
      <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-6">
        <div>
          <h3 className="text-sm font-bold text-foreground">What you trade</h3>
          <p className="text-xs text-muted-foreground">Slice size = number of trades</p>
        </div>

        {/* Donut charts row (compact side-by-side) */}
        <div className="grid grid-cols-2 gap-3 sm:gap-6 py-2">
          {/* By Market */}
          <div className="flex flex-col items-center justify-center space-y-2">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              BY MARKET
            </span>
            <div className="relative w-24 h-24 sm:w-28 sm:h-28 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                <circle cx="18" cy="18" r="14" fill="none" stroke="currentColor" strokeWidth="3.5" className="text-secondary" />
                <circle
                  cx="18"
                  cy="18"
                  r="14"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3.5"
                  strokeDasharray="88"
                  strokeDashoffset={88 - (88 * whatYouTrade.topMarket.pct) / 100}
                  strokeLinecap="round"
                  className="text-foreground transition-all duration-700"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-1.5">
                <span className="text-sm sm:text-base font-bold font-mono text-foreground leading-none">
                  {whatYouTrade.topMarket.pct}%
                </span>
                <span className="text-[9px] sm:text-[10px] text-muted-foreground font-semibold mt-0.5 truncate max-w-[66px] sm:max-w-[82px]">
                  {whatYouTrade.topMarket.name}
                </span>
                <span className="text-[9px] sm:text-[10px] font-mono font-bold text-emerald-500">
                  {displayMoney(whatYouTrade.topMarket.pnl)}
                </span>
              </div>
            </div>
            <span className="text-[10px] sm:text-xs text-muted-foreground text-center truncate max-w-full">
              {whatYouTrade.topMarket.count} trades • {whatYouTrade.topMarket.wr}% WR
            </span>
          </div>

          {/* By Symbol */}
          <div className="flex flex-col items-center justify-center space-y-2">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              BY SYMBOL
            </span>
            <div className="relative w-24 h-24 sm:w-28 sm:h-28 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                <circle cx="18" cy="18" r="14" fill="none" stroke="currentColor" strokeWidth="3.5" className="text-secondary" />
                <circle
                  cx="18"
                  cy="18"
                  r="14"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3.5"
                  strokeDasharray="88"
                  strokeDashoffset={88 - (88 * whatYouTrade.topSymbol.pct) / 100}
                  strokeLinecap="round"
                  className="text-foreground transition-all duration-700"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-1.5">
                <span className="text-sm sm:text-base font-bold font-mono text-foreground leading-none">
                  {whatYouTrade.topSymbol.pct}%
                </span>
                <span className="text-[9px] sm:text-[10px] text-muted-foreground font-semibold mt-0.5 truncate max-w-[66px] sm:max-w-[82px]">
                  {whatYouTrade.topSymbol.name}
                </span>
                <span className="text-[9px] sm:text-[10px] font-mono font-bold text-emerald-500">
                  {displayMoney(whatYouTrade.topSymbol.pnl)}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 text-[10px] sm:text-xs text-muted-foreground flex-wrap justify-center">
              {whatYouTrade.symbols.slice(0, 2).map((sym) => (
                <span key={sym.name} className="flex items-center gap-1 font-mono truncate max-w-[90px]">
                  <span className="w-1.5 h-1.5 rounded-full bg-foreground shrink-0" />
                  <span className="truncate">{sym.name} ({sym.count})</span>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom split: P&L by trade grade & Win rate by trade type with Explanatory Info */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-border/60">
          {/* P&L by trade grade */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-foreground">P&L by trade grade</h4>
              <span className="text-[10px] text-muted-foreground">Execution discipline (A+ to F)</span>
            </div>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={pnlByGrade} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="grade" stroke="#888888" fontSize={11} tickLine={false} />
                  <YAxis stroke="#888888" fontSize={11} tickLine={false} tickFormatter={(val) => (hidePnl ? "•••" : `${val}`)} />
                  <ReferenceLine y={0} stroke="rgba(150,150,150,0.3)" />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const d = payload[0].payload;
                      return (
                        <div className="bg-popover border border-border p-2 rounded-xl text-xs font-mono shadow-md">
                          <p className="font-bold text-foreground font-sans">Grade {d.grade}</p>
                          <p className={d.pnl >= 0 ? "text-emerald-500 font-bold" : "text-rose-500 font-bold"}>
                            {displayMoney(d.pnl)}
                          </p>
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="pnl" radius={[4, 4, 0, 0]}>
                    {pnlByGrade.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={entry.pnl >= 0 ? "currentColor" : "#888888"}
                        className={entry.pnl >= 0 ? "text-foreground" : "text-muted-foreground"}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Win rate by trade type */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-foreground">Win rate by trade type</h4>
              <span className="text-[10px] text-muted-foreground">Scalp (≤5m), Day (5m-4h), Swing (&gt;4h)</span>
            </div>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={wrByTradeType} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="type" stroke="#888888" fontSize={11} tickLine={false} />
                  <YAxis stroke="#888888" fontSize={11} tickLine={false} tickFormatter={(val) => `${val}%`} />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const d = payload[0].payload;
                      return (
                        <div className="bg-popover border border-border p-2 rounded-xl text-xs font-mono shadow-md">
                          <p className="font-bold text-foreground font-sans">{d.type}</p>
                          <p className="text-foreground">{d.winRate}% Win Rate ({d.total} trades)</p>
                          <p className={d.pnl >= 0 ? "text-emerald-500 font-bold" : "text-rose-500 font-bold"}>
                            {displayMoney(d.pnl)}
                          </p>
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="winRate" radius={[4, 4, 0, 0]}>
                    {wrByTradeType.map((entry, index) => (
                      <Cell
                        key={`type-${index}`}
                        fill={entry.winRate >= 50 ? "currentColor" : "#888888"}
                        className={entry.winRate >= 50 ? "text-foreground" : "text-muted-foreground"}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Confluences that pay (100% Real Trade Checklist Telemetry) */}
      <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-foreground">Confluences that pay</h3>
            <p className="text-xs text-muted-foreground">
              Calculated from your trade checklist and entry factors: win rate with factor vs without it
            </p>
          </div>
          {/* Sub-tab switcher with Magnetic Pill Transition */}
          <div className="flex items-center gap-1 bg-secondary/80 p-1 rounded-xl border border-border self-start">
            {(["confluences", "confirmations", "bonuses"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setConfluenceTab(tab)}
                className={`relative px-3 py-1 text-xs font-semibold rounded-lg capitalize transition-all cursor-pointer ${
                  confluenceTab === tab
                    ? "text-foreground font-bold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {confluenceTab === tab && (
                  <motion.div
                    layoutId="confluenceSubTab"
                    className="absolute inset-0 bg-card rounded-lg shadow-xs border border-border/60"
                    transition={{ type: "spring", stiffness: 450, damping: 35 }}
                  />
                )}
                <span className="relative z-10">{tab}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Visual Confluences Graph + Consistent Height Container */}
        <div className="min-h-[290px] flex flex-col justify-between">
          {confluencesData.length > 0 ? (
            <motion.div
              key={confluenceTab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              className="space-y-4 pt-1"
            >
              {/* Grouped BarChart: With Factor vs Without Factor Win Rate */}
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={confluencesData}
                    margin={{ top: 10, right: 8, left: -24, bottom: 0 }}
                    barGap={4}
                  >
                    <XAxis
                      dataKey="name"
                      stroke="#888888"
                      fontSize={10}
                      tickLine={false}
                      interval={0}
                      tickFormatter={(v: string) => (v.length > 11 ? `${v.slice(0, 10)}…` : v)}
                    />
                    <YAxis
                      stroke="#888888"
                      fontSize={10}
                      tickLine={false}
                      domain={[0, 100]}
                      tickFormatter={(val) => `${val}%`}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const d = payload[0].payload;
                        const delta = d.withWr - d.withoutWr;
                        return (
                          <div className="bg-popover border border-border p-2.5 rounded-xl text-xs font-mono shadow-md space-y-0.5">
                            <p className="font-bold text-foreground font-sans">{d.name}</p>
                            <p className="text-emerald-500 font-bold">With: {d.withWr}% WR ({d.trades}t)</p>
                            <p className="text-muted-foreground">Without: {d.withoutWr}% WR</p>
                            <p className={delta >= 0 ? "text-emerald-500 font-semibold" : "text-rose-500 font-semibold"}>
                              Edge: {delta >= 0 ? `+${delta}%` : `${delta}%`} • Avg {displayMoney(d.avg)}
                            </p>
                          </div>
                        );
                      }}
                    />
                    <Bar dataKey="withoutWr" name="Without" fill="rgba(148,163,184,0.3)" radius={[4, 4, 0, 0]} maxBarSize={18} />
                    <Bar dataKey="withWr" name="With" radius={[4, 4, 0, 0]} maxBarSize={18}>
                      {confluencesData.map((entry, index) => (
                        <Cell
                          key={`conf-${index}`}
                          fill={entry.withWr >= entry.withoutWr ? "currentColor" : "#888888"}
                          className={entry.withWr >= entry.withoutWr ? "text-foreground" : "text-muted-foreground"}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Legend + Compact Factor Edge Pills */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-border/50">
                {confluencesData.map((chip) => {
                  const delta = chip.withWr - chip.withoutWr;
                  return (
                    <div
                      key={chip.name}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-secondary/35 border border-border/60 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <span className="font-semibold text-foreground truncate block">{chip.name}</span>
                        <span className="text-[10px] text-muted-foreground font-mono">
                          {chip.withWr}% WR • {chip.trades}t
                        </span>
                      </div>
                      <div className="shrink-0 flex items-center gap-2 font-mono">
                        <span
                          className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                            delta >= 0
                              ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                              : "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                          }`}
                        >
                          {delta >= 0 ? `+${delta}%` : `${delta}%`}
                        </span>
                        <span className={`text-[11px] font-bold ${chip.avg >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                          {displayMoney(chip.avg)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          ) : (
            <div className="flex-1 flex items-center justify-center py-12 text-center text-xs text-muted-foreground border border-dashed border-border rounded-2xl">
              No {confluenceTab} criteria tagged in your trades yet. Complete checklist options when logging trades to view edge attribution.
            </div>
          )}
        </div>
      </div>

      {/* 2b. Performance by Timeframe */}
      <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-foreground">Performance by Timeframe</h3>
            <p className="text-xs text-muted-foreground">
              Net P&amp;L and win rate broken down by each trade&apos;s actual timeframe
            </p>
          </div>
        </div>

        {timeframeRows.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {timeframeRows.map((row) => (
              <div
                key={row.timeframe}
                className="rounded-2xl bg-secondary/35 border border-border/60 p-3.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-card border border-border text-xs font-mono font-bold text-foreground">
                    <Clock size={11} className="text-muted-foreground" />
                    {row.timeframe}
                  </span>
                  <p className="text-[11px] font-mono text-muted-foreground mt-1.5">
                    {row.count} trades • {row.winRate}% WR
                  </p>
                </div>
                <span
                  className={`font-mono text-sm font-bold shrink-0 ${
                    row.pnl >= 0 ? "text-emerald-500" : "text-rose-500"
                  }`}
                >
                  {displayMoney(row.pnl)}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-8 text-center text-xs text-muted-foreground border border-dashed border-border rounded-2xl">
            No timeframe data available for the selected trades.
          </div>
        )}
      </div>
    </div>
  );
}
