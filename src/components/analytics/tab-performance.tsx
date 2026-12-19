"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { resolveTradeTimeframe } from "@/lib/timeframe";
import { normalizeMarketType } from "@/lib/trade-math";
import { formatCompactCurrencyBySystem } from "@/lib/utils";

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
  const currencyCode =
    currencySymbol.includes("₹") || currencySymbol.toLowerCase().includes("inr") || currencySymbol.toLowerCase().includes("rs")
      ? "INR"
      : "USD";

  const displayCompactMoney = (val: number) =>
    hidePnl
      ? "••••••"
      : formatCompactCurrencyBySystem(val, currencyCode, {
          compactFromThousand: true,
          showPlus: true,
        });

  // Fetch user's currently active playbooks/setups so deleted/unowned setups never appear
  const [activeSetups, setActiveSetups] = useState<{
    ids: Set<string>;
    names: Set<string>;
  } | null>(null);

  useEffect(() => {
    let mounted = true;
    const loadAccountSetups = () => {
      const acc =
        (typeof window !== "undefined" ? localStorage.getItem("tradinglekha_active_account") : null) ||
        "profile_1";
      fetch(`/api/setups?account=${encodeURIComponent(acc)}`, { cache: "no-store" })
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
    };

    loadAccountSetups();
    window.addEventListener("accountChanged", loadAccountSetups);
    return () => {
      mounted = false;
      window.removeEventListener("accountChanged", loadAccountSetups);
    };
  }, []);

  // 1. Most Profitable Playbook Setup (picks highest Net P&L setup across all active setups)
  const mostProfitableSetup = useMemo(() => {
    if (!activeSetups) return null;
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
      if (
        !name ||
        name.toLowerCase() === "discretionary / general" ||
        name.toLowerCase() === "discretionary / no setup"
      ) {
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

    const cards = Array.from(map.entries())
      .map(([name, s]) => {
        const wr = Math.round((s.wins / (s.trades || 1)) * 100);
        const avg = s.pnl / (s.trades || 1);
        let grade = "C";
        if (wr >= 60 && s.pnl > 0) grade = "A";
        else if (wr >= 50 && s.pnl > 0) grade = "B";
        else if (wr >= 30) grade = "C";
        else grade = "F";

        return {
          grade,
          name,
          wr,
          avg,
          pnl: s.pnl,
          trades: s.trades,
          reliable: s.trades >= 15,
        };
      })
      .sort((a, b) => b.pnl - a.pnl || b.trades - a.trades);

    return cards[0] || null;
  }, [trades, activeSetups]);

  // 2. What You Trade (Market & Symbol breakdown)
  const whatYouTrade = useMemo(() => {
    const marketMap = new Map<
      string,
      { count: number; pnl: number; wins: number }
    >();
    const symbolMap = new Map<
      string,
      { count: number; pnl: number; wins: number }
    >();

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
    const markets = Array.from(marketMap.entries())
      .map(([name, data]) => ({
        name,
        count: data.count,
        pct: Math.round((data.count / total) * 100),
        pnl: data.pnl,
        wr: Math.round((data.wins / (data.count || 1)) * 100),
      }))
      .sort((a, b) => b.count - a.count);

    const symbols = Array.from(symbolMap.entries())
      .map(([name, data]) => ({
        name,
        count: data.count,
        pct: Math.round((data.count / total) * 100),
        pnl: data.pnl,
        wr: Math.round((data.wins / (data.count || 1)) * 100),
      }))
      .sort((a, b) => b.count - a.count);

    const topSymbol = symbols[0] || {
      name: "No Trades",
      pct: 0,
      pnl: 0,
      count: 0,
      wr: 0,
    };
    const restSymbols = symbols.slice(1);
    const restCount = restSymbols.reduce((acc, s) => acc + s.count, 0);
    const restPnl = restSymbols.reduce((acc, s) => acc + s.pnl, 0);
    const restPct = Math.max(0, 100 - topSymbol.pct);

    return {
      topMarket: markets[0] || {
        name: "No Trades",
        pct: 0,
        pnl: 0,
        count: 0,
        wr: 0,
      },
      topSymbol,
      secondSymbolName: restSymbols[0]?.name || null,
      restCount,
      restPnl,
      restPct,
      hasMultipleSymbols: restSymbols.length > 0,
    };
  }, [trades]);

  // 3. P&L by Trade Grade (A+ to F)
  const pnlByGrade = useMemo(() => {
    const grades = ["A+", "A", "B", "C", "F"];
    const map: Record<string, { pnl: number; count: number }> = {
      "A+": { pnl: 0, count: 0 },
      A: { pnl: 0, count: 0 },
      B: { pnl: 0, count: 0 },
      C: { pnl: 0, count: 0 },
      F: { pnl: 0, count: 0 },
    };

    trades.forEach((t) => {
      const g = String(t.grade || "B").toUpperCase().trim();
      const pnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);
      if (map[g]) {
        map[g].pnl += pnl;
        map[g].count += 1;
      } else {
        map["B"].pnl += pnl;
        map["B"].count += 1;
      }
    });

    const maxAbs = Math.max(
      1,
      ...grades.map((g) => Math.abs(map[g].pnl))
    );

    return grades.map((g) => ({
      grade: g,
      pnl: map[g].pnl,
      count: map[g].count,
      barPct:
        map[g].count > 0
          ? Math.max(8, Math.round((Math.abs(map[g].pnl) / maxAbs) * 100))
          : 0,
    }));
  }, [trades]);

  // 4. Win Rate & P&L by Trade Type (Explicit Trade Type first, fallback to hold time)
  const wrByTradeType = useMemo(() => {
    const map: Record<string, { wins: number; total: number; pnl: number }> = {
      Scalp: { wins: 0, total: 0, pnl: 0 },
      Day: { wins: 0, total: 0, pnl: 0 },
      Swing: { wins: 0, total: 0, pnl: 0 },
      Positional: { wins: 0, total: 0, pnl: 0 },
    };

    trades.forEach((t) => {
      const explicitType = String(t.tradeMetadata?.tradeType || t.tradeType || "").trim();
      let cat = "";
      if (explicitType === "Scalp" || explicitType === "Day" || explicitType === "Swing" || explicitType === "Positional") {
        cat = explicitType;
      } else {
        let hold = Number(t.holdMinutes ?? 0);
        if (hold === 0 && t.entryTime && t.exitTime) {
          const diffMs =
            new Date(t.exitTime).getTime() - new Date(t.entryTime).getTime();
          hold = Math.max(0, Math.round(diffMs / 60000));
        }

        cat = "Day";
        if (hold > 0 && hold <= 5) cat = "Scalp";
        else if (hold > 240) cat = "Swing";
      }

      const pnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);
      map[cat].total++;
      map[cat].pnl += pnl;
      if (pnl > 0) map[cat].wins++;
    });

    const keys = map.Positional.total > 0 ? ["Scalp", "Day", "Swing", "Positional"] : ["Scalp", "Day", "Swing"];
    return keys.map((k) => ({
      type: k,
      total: map[k].total,
      pnl: map[k].pnl,
      winRate:
        map[k].total > 0
          ? Math.round((map[k].wins / map[k].total) * 100)
          : 0,
    }));
  }, [trades]);

  // 5. Performance by Timeframe
  const timeframeRows = useMemo(() => {
    const tfMap = new Map<
      string,
      { pnl: number; wins: number; count: number }
    >();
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
      .sort((a, b) => b.count - a.count || b.pnl - a.pnl);
  }, [trades]);

  // 6. Confluences that pay (Top 4 factors from checklist & entry factors)
  const confluencesData = useMemo(() => {
    const factorMap = new Map<
      string,
      { withWins: number; withCount: number; withPnl: number }
    >();
    let totalWins = 0;
    const totalTrades = trades.length || 1;

    trades.forEach((t) => {
      const pnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);
      const isWin = pnl > 0;
      if (isWin) totalWins++;

      const tagsToInspect: string[] = [];
      if (Array.isArray(t.confluences)) tagsToInspect.push(...t.confluences);
      if (t.timeframe) tagsToInspect.push(`${t.timeframe} Structure`);
      if (t.side) tagsToInspect.push(`${String(t.side).toUpperCase()} Flow`);
      if (t.entryReason) tagsToInspect.push(t.entryReason);

      const uniqueTags = Array.from(new Set(tagsToInspect.filter(Boolean)));
      uniqueTags.forEach((tag) => {
        const clean = String(tag).trim();
        if (!clean) return;
        const existing = factorMap.get(clean) || {
          withWins: 0,
          withCount: 0,
          withPnl: 0,
        };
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
        const delta = withWr - baselineWr;
        return {
          name,
          trades: data.withCount,
          withWr,
          delta: delta === 0 ? withWr : delta,
          pnl: data.withPnl,
        };
      })
      .sort((a, b) => b.trades - a.trades || b.pnl - a.pnl)
      .slice(0, 4);
  }, [trades]);

  const marketBreakdown = useMemo(() => {
    const map = new Map<string, { market: string; count: number; wins: number; pnl: number }>();
    trades.forEach((t) => {
      const m = normalizeMarketType(t.assetClass || t.tradeMetadata?.marketType);
      const pnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);
      const cur = map.get(m) || { market: m, count: 0, wins: 0, pnl: 0 };
      cur.count += 1;
      if (pnl > 0) cur.wins += 1;
      cur.pnl += pnl;
      map.set(m, cur);
    });
    return Array.from(map.values())
      .map((item) => ({
        ...item,
        winRate: item.count > 0 ? Math.round((item.wins / item.count) * 100) : 0,
      }))
      .sort((a, b) => b.pnl - a.pnl);
  }, [trades]);

  return (
    <div className="space-y-4">
      {/* ===================================================================== */}
      {/* ROW 1: Strategy & Playbook (Most Profitable) + What You Trade         */}
      {/* ===================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Strategy & Playbook (5 cols) */}
        <div className="lg:col-span-5 rounded-2xl border border-border bg-card p-5 shadow-xs flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-foreground">
                Strategy &amp; playbook
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Most profitable setup with grade &amp; win rate
              </p>
            </div>
            <Link
              href="/dashboard/playbook"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-border bg-secondary/50 hover:bg-secondary text-xs font-semibold text-foreground transition-colors shrink-0"
            >
              <span>Deep analysis</span>
              <ArrowRight size={12} />
            </Link>
          </div>

          {mostProfitableSetup ? (
            <Link
              href={`/dashboard/playbook?setup=${encodeURIComponent(mostProfitableSetup.name)}`}
              className="block rounded-xl border border-border/80 bg-secondary/25 hover:bg-secondary/45 p-3.5 space-y-3 transition-colors group"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-secondary border border-border flex items-center justify-center font-bold font-mono text-sm text-foreground shrink-0">
                    {mostProfitableSetup.grade}
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs sm:text-sm font-bold text-foreground truncate block group-hover:text-primary transition-colors">
                      {mostProfitableSetup.name}
                    </span>
                    <span className="text-[11px] font-mono text-muted-foreground block truncate">
                      {mostProfitableSetup.wr}% WR · {mostProfitableSetup.trades}t ·{" "}
                      <span
                        className={
                          mostProfitableSetup.pnl >= 0
                            ? "text-emerald-600 dark:text-emerald-400 font-semibold"
                            : "text-rose-600 dark:text-rose-400 font-semibold"
                        }
                      >
                        {displayMoney(mostProfitableSetup.pnl)}
                      </span>
                    </span>
                  </div>
                </div>

                <span
                  className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border shrink-0 ${
                    mostProfitableSetup.reliable
                      ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                      : "bg-secondary text-muted-foreground border-border"
                  }`}
                >
                  {mostProfitableSetup.reliable ? "Reliable" : "Low sample"}
                </span>
              </div>

              <div className="space-y-1.5">
                <div className="w-full h-1.5 rounded-full bg-secondary overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${mostProfitableSetup.wr}%` }}
                    transition={{ duration: 0.6, ease: "easeOut" }}
                    className={`h-full rounded-full ${
                      mostProfitableSetup.pnl >= 0
                        ? "bg-emerald-500"
                        : "bg-rose-500"
                    }`}
                  />
                </div>
                <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                  <span>Bar = win rate · colour = money</span>
                  <span className="font-mono font-semibold text-foreground">
                    {mostProfitableSetup.wr}%
                  </span>
                </div>
              </div>
            </Link>
          ) : (
            <div className="py-7 text-center text-xs text-muted-foreground border border-dashed border-border rounded-xl">
              No playbook setups tagged in your trades yet.
            </div>
          )}

          <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground pt-1">
            <span>Spider graphs &amp; blueprints in Playbook</span>
            <Link
              href="/dashboard/playbook"
              className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400 hover:underline shrink-0"
            >
              <span>View all setups</span>
              <ArrowRight size={11} />
            </Link>
          </div>
        </div>

        {/* What You Trade (7 cols) */}
        <div className="lg:col-span-7 rounded-2xl border border-border bg-card p-5 shadow-xs flex flex-col justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-foreground">What you trade</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Share of trades by market and symbol
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
            {/* BY MARKET */}
            <div className="rounded-xl border border-border/80 bg-secondary/20 p-4 flex flex-col justify-between gap-3">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-muted-foreground">
                BY MARKET
              </span>
              <div className="space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-bold text-foreground truncate">
                    {whatYouTrade.topMarket.name}
                  </span>
                  <span className="text-xs font-mono font-bold text-foreground shrink-0">
                    {whatYouTrade.topMarket.pct}%
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-secondary overflow-hidden">
                  <div
                    className="h-full rounded-full bg-foreground"
                    style={{ width: `${whatYouTrade.topMarket.pct}%` }}
                  />
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                <span className="text-muted-foreground">
                  {whatYouTrade.topMarket.count} trades · {whatYouTrade.topMarket.wr}% WR
                </span>
                <span
                  className={`font-bold ${
                    whatYouTrade.topMarket.pnl >= 0
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-rose-600 dark:text-rose-400"
                  }`}
                >
                  {displayMoney(whatYouTrade.topMarket.pnl)}
                </span>
              </div>
            </div>

            {/* BY SYMBOL */}
            <div className="rounded-xl border border-border/80 bg-secondary/20 p-4 flex flex-col justify-between gap-3">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-muted-foreground">
                BY SYMBOL
              </span>
              <div className="space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-bold text-foreground truncate">
                    {whatYouTrade.topSymbol.name}
                  </span>
                  <span className="text-xs font-mono font-bold text-foreground shrink-0">
                    {whatYouTrade.topSymbol.pct}%
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-secondary overflow-hidden">
                  <div
                    className="h-full rounded-full bg-foreground"
                    style={{ width: `${whatYouTrade.topSymbol.pct}%` }}
                  />
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-muted-foreground">
                <span className="truncate">
                  {whatYouTrade.secondSymbolName
                    ? `${whatYouTrade.secondSymbolName} + others`
                    : `${whatYouTrade.topSymbol.count} trades`}
                </span>
                <span className="shrink-0">
                  {whatYouTrade.hasMultipleSymbols ? `${whatYouTrade.restPct}%` : `${whatYouTrade.topSymbol.wr}% WR`}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* ROW 2: P&L by Trade Grade | Win Rate by Trade Type | Perf by Timeframe */}
      {/* ===================================================================== */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* P&L by trade grade */}
        <div className="rounded-2xl border border-border bg-card p-5 shadow-xs flex flex-col gap-4 overflow-hidden">
          <div>
            <h3 className="text-sm font-bold text-foreground">
              P&amp;L by trade grade
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Execution discipline, A+ to F
            </p>
          </div>

          <div className="space-y-3 flex-1 flex flex-col justify-center">
            {pnlByGrade.map((g) => (
              <div key={g.grade} className="flex items-center gap-3 text-xs min-w-0">
                <span className="w-5 font-mono font-semibold text-muted-foreground shrink-0">
                  {g.grade}
                </span>
                <div className="flex-1 min-w-0 h-1.5 rounded-full bg-secondary overflow-hidden">
                  {g.count > 0 && (
                    <div
                      className={`h-full rounded-full ${
                        g.pnl >= 0 ? "bg-foreground" : "bg-rose-500"
                      }`}
                      style={{ width: `${g.barPct}%` }}
                    />
                  )}
                </div>
                <span
                  title={g.count === 0 || hidePnl ? undefined : formatMoney(g.pnl)}
                  className={`min-w-[4.75rem] max-w-[6.25rem] text-right font-mono font-semibold tabular-nums whitespace-nowrap truncate shrink-0 ${
                    g.count === 0
                      ? "text-muted-foreground"
                      : g.pnl >= 0
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-rose-600 dark:text-rose-400"
                  }`}
                >
                  {g.count === 0 ? "—" : displayCompactMoney(g.pnl)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Win rate by trade type */}
        <div className="rounded-2xl border border-border bg-card p-5 shadow-xs flex flex-col gap-4">
          <div>
            <h3 className="text-sm font-bold text-foreground">
              Win rate by trade type
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Scalp ≤5m · Day 5m–4h · Swing &gt;4h
            </p>
          </div>

          <div className="space-y-2.5 flex-1 flex flex-col justify-center">
            {wrByTradeType.map((item) => (
              <div
                key={item.type}
                className="rounded-xl border border-border/70 bg-secondary/20 px-3.5 py-2.5 space-y-2"
              >
                <div className="flex items-center justify-between text-xs gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-bold text-foreground">{item.type}</span>
                    {item.total > 0 && (
                      <span className="text-[11px] font-mono text-muted-foreground">
                        {item.total}t ·{" "}
                        <span
                          title={hidePnl ? undefined : formatMoney(item.pnl)}
                          className={item.pnl >= 0 ? "text-emerald-600 dark:text-emerald-400 font-semibold" : "text-rose-600 dark:text-rose-400 font-semibold"}
                        >
                          {displayCompactMoney(item.pnl)}
                        </span>
                      </span>
                    )}
                  </div>
                  <span className="font-mono font-bold text-foreground shrink-0">
                    {item.total > 0 ? `${item.winRate}%` : "—"}
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-secondary overflow-hidden">
                  {item.total > 0 && (
                    <div
                      className="h-full rounded-full bg-foreground"
                      style={{ width: `${item.winRate}%` }}
                    />
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Performance by timeframe */}
        <div className="rounded-2xl border border-border bg-card p-5 shadow-xs flex flex-col gap-4">
          <div>
            <h3 className="text-sm font-bold text-foreground">
              Performance by timeframe
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Net P&amp;L and win rate per trade timeframe
            </p>
          </div>

          <div className="space-y-2.5 flex-1 flex flex-col justify-center">
            {timeframeRows.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground">
                No timeframe data recorded
              </div>
            ) : (
              timeframeRows.slice(0, 3).map((tf) => (
                <div
                  key={tf.timeframe}
                  className="rounded-xl border border-border/70 bg-secondary/20 px-3.5 py-3 flex items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <span className="inline-block px-2 py-0.5 rounded-md bg-secondary border border-border text-[11px] font-mono font-bold text-foreground">
                      {tf.timeframe}
                    </span>
                    <span className="block text-[11px] font-mono text-muted-foreground">
                      {tf.count} {tf.count === 1 ? "trade" : "trades"} · {tf.winRate}% WR
                    </span>
                  </div>
                  <span
                    title={hidePnl ? undefined : formatMoney(tf.pnl)}
                    className={`text-sm sm:text-base font-black font-mono tabular-nums whitespace-nowrap shrink-0 ${
                      tf.pnl >= 0
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-rose-600 dark:text-rose-400"
                    }`}
                  >
                    {displayCompactMoney(tf.pnl)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* ROW 3: Confluences That Pay + Performance by Symbol                   */}
      {/* ===================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Confluences that pay (7 cols) */}
        <div className="lg:col-span-7 rounded-2xl border border-border bg-card p-5 shadow-xs flex flex-col gap-4">
          <div>
            <h3 className="text-sm font-bold text-foreground">
              Confluences that pay
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Win rate with each factor, from your checklist and entry factors
            </p>
          </div>

          {confluencesData.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground border border-dashed border-border rounded-xl">
              Log trade confluences or entry reasons to see factor impact.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {confluencesData.map((cf) => {
                const isPos = cf.delta >= 0;
                return (
                  <div
                    key={cf.name}
                    className="rounded-xl border border-border/70 bg-secondary/20 p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-foreground truncate">
                        {cf.name}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold shrink-0 ${
                          isPos
                            ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                            : "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        {isPos ? `+${cf.delta}%` : `${cf.delta}%`}
                      </span>
                    </div>

                    <div className="w-full h-1.5 rounded-full bg-secondary overflow-hidden">
                      <div
                        className="h-full rounded-full bg-foreground"
                        style={{ width: `${cf.withWr}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[11px] font-mono">
                      <span className="text-muted-foreground">
                        {cf.withWr}% WR · {cf.trades}t
                      </span>
                      <span
                        className={`font-bold ${
                          cf.pnl >= 0
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        {displayMoney(cf.pnl)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Performance by symbol (5 cols) */}
        <div className="lg:col-span-5 rounded-2xl border border-border bg-card p-5 shadow-xs flex flex-col gap-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-foreground">
                Performance by symbol
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Net P&amp;L and share of trades per symbol
              </p>
            </div>
            <span className="px-2 py-0.5 rounded-md bg-secondary border border-border text-[10px] font-semibold text-muted-foreground shrink-0">
              New
            </span>
          </div>

          <div className="space-y-3 flex-1 flex flex-col justify-center">
            {trades.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground">
                No symbol data recorded
              </div>
            ) : (
              <>
                <div className="rounded-xl border border-border/70 bg-secondary/20 p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-foreground truncate">
                      {whatYouTrade.topSymbol.name}
                    </span>
                    <span
                      className={`text-sm font-black font-mono shrink-0 ${
                        whatYouTrade.topSymbol.pnl >= 0
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      {displayMoney(whatYouTrade.topSymbol.pnl)}
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-secondary overflow-hidden">
                    <div
                      className="h-full rounded-full bg-foreground"
                      style={{ width: `${whatYouTrade.topSymbol.pct}%` }}
                    />
                  </div>
                  <span className="block text-[11px] font-mono text-muted-foreground">
                    {whatYouTrade.topSymbol.pct}% of trades
                  </span>
                </div>

                {whatYouTrade.hasMultipleSymbols && (
                  <div className="rounded-xl border border-border/70 bg-secondary/20 p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-foreground truncate">
                        Rest of symbols{" "}
                        {whatYouTrade.secondSymbolName && (
                          <span className="font-normal text-muted-foreground">
                            (incl. {whatYouTrade.secondSymbolName})
                          </span>
                        )}
                      </span>
                      <span
                        className={`text-sm font-black font-mono shrink-0 ${
                          whatYouTrade.restPnl >= 0
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        {displayMoney(whatYouTrade.restPnl)}
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-secondary overflow-hidden">
                      <div
                        className="h-full rounded-full bg-foreground"
                        style={{ width: `${whatYouTrade.restPct}%` }}
                      />
                    </div>
                    <span className="block text-[11px] font-mono text-muted-foreground">
                      {whatYouTrade.restPct}% of trades
                    </span>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Performance by Market Type */}
      {marketBreakdown.length > 0 && (
        <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-3">
          <div>
            <h3 className="text-sm font-bold text-foreground">Performance by market type</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Net P&amp;L and win rate segmented across each market category you trade
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {marketBreakdown.map((m) => (
              <div
                key={m.market}
                className="rounded-xl border border-border bg-secondary/20 p-3.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <span className="text-xs font-bold text-foreground block truncate">{m.market}</span>
                  <span className="text-[11px] font-mono text-muted-foreground">
                    {m.winRate}% WR · {m.count}t
                  </span>
                </div>
                <span
                  className={`text-sm font-black font-mono shrink-0 ${
                    m.pnl >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                  }`}
                >
                  {displayMoney(m.pnl)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
