"use client";

import React, { useState, useMemo, useEffect } from "react";
import { motion } from "framer-motion";
import { Clock, Globe, TrendingUp, TrendingDown, ArrowRight, Sparkles } from "lucide-react";
import { formatCompactCurrencyBySystem } from "@/lib/utils";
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

interface TabTimeProps {
  trades: any[];
  currencySymbol: string;
  hidePnl: boolean;
  formatMoney: (val: number) => string;
}

type MarketTzId = "IST" | "NEW_YORK" | "LONDON" | "TOKYO";

interface MarketTzOption {
  id: MarketTzId;
  label: string;
  marketNote: string;
  iana: string;
}

const MARKET_TIMEZONES: MarketTzOption[] = [
  { id: "IST", label: "India (IST)", marketNote: "NSE / BSE", iana: "Asia/Kolkata" },
  { id: "NEW_YORK", label: "New York", marketNote: "NYSE / US Futures / NY Forex", iana: "America/New_York" },
  { id: "LONDON", label: "London", marketNote: "LSE / London Forex", iana: "Europe/London" },
  { id: "TOKYO", label: "Tokyo", marketNote: "TSE / Asia Forex", iana: "Asia/Tokyo" },
];

interface PopularSessionDef {
  id: string;
  name: string;
  startUtcMin: number;
  endUtcMin: number;
}

const POPULAR_SESSIONS: PopularSessionDef[] = [
  { id: "india", name: "India (NSE / BSE)", startUtcMin: 3 * 60 + 45, endUtcMin: 10 * 60 },
  { id: "tokyo", name: "Tokyo / Asia", startUtcMin: 0, endUtcMin: 9 * 60 },
  { id: "london", name: "London Session", startUtcMin: 8 * 60, endUtcMin: 17 * 60 },
  { id: "london_ny", name: "London–NY Overlap", startUtcMin: 13 * 60, endUtcMin: 17 * 60 },
  { id: "new_york", name: "New York Session", startUtcMin: 13 * 60, endUtcMin: 22 * 60 },
  { id: "sydney", name: "Sydney Session", startUtcMin: 22 * 60, endUtcMin: 7 * 60 },
];

function isInUtcWindow(utcMin: number, startMin: number, endMin: number): boolean {
  if (startMin > endMin) return utcMin >= startMin || utcMin < endMin;
  return utcMin >= startMin && utcMin < endMin;
}

function formatUtcMinuteInOffset(utcMin: number, offsetMinutes: number): string {
  const shifted = ((utcMin + offsetMinutes) % 1440 + 1440) % 1440;
  return `${String(Math.floor(shifted / 60)).padStart(2, "0")}:${String(shifted % 60).padStart(2, "0")}`;
}

function getTzInfo(iana: string): { code: string; offsetLabel: string; offsetMinutes: number } {
  try {
    const now = new Date();
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: iana,
      timeZoneName: "shortOffset",
    }).formatToParts(now);
    const shortParts = new Intl.DateTimeFormat("en-US", {
      timeZone: iana,
      timeZoneName: "short",
    }).formatToParts(now);

    const offsetRaw = parts.find((p) => p.type === "timeZoneName")?.value || "GMT";
    const codeRaw = shortParts.find((p) => p.type === "timeZoneName")?.value || "UTC";

    const offsetLabel = offsetRaw === "GMT" ? "UTC+0" : offsetRaw.replace("GMT", "UTC");
    let offsetMinutes = 0;
    const match = offsetRaw.match(/GMT([+-])(\d{1,2})(?::(\d{2}))?/);
    if (match) {
      const sign = match[1] === "-" ? -1 : 1;
      const hrs = parseInt(match[2], 10);
      const mins = parseInt(match[3] || "0", 10);
      offsetMinutes = sign * (hrs * 60 + mins);
    }

    const code = codeRaw.startsWith("GMT+") || codeRaw.startsWith("GMT-") ? offsetLabel : codeRaw;
    return { code, offsetLabel, offsetMinutes };
  } catch {
    return { code: "UTC", offsetLabel: "UTC+0", offsetMinutes: 0 };
  }
}

function formatHourRangeInOffset(hourInMarket: number, diffMinutes: number): string {
  const startMin = ((hourInMarket * 60 + diffMinutes) % 1440 + 1440) % 1440;
  const endMin = (startMin + 60) % 1440;
  const fmt = (m: number) =>
    `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  return `${fmt(startMin)} – ${fmt(endMin)}`;
}

function getZonedParts(dateVal: any, iana: string): { hour: number; weekday: string } | null {
  if (!dateVal) return null;
  const d = new Date(dateVal);
  if (isNaN(d.getTime())) return null;

  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: iana,
      hour12: false,
      weekday: "short",
      hour: "2-digit",
    }).formatToParts(d);

    const rawHour = parseInt(parts.find((p) => p.type === "hour")?.value || "0", 10);
    const hour = rawHour === 24 ? 0 : rawHour;
    const weekday = parts.find((p) => p.type === "weekday")?.value || "";
    return { hour, weekday };
  } catch {
    return { hour: d.getUTCHours(), weekday: "" };
  }
}

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export function TabTime({ trades, currencySymbol, hidePnl, formatMoney }: TabTimeProps) {
  const displayMoney = (val: number) => (hidePnl ? "••••••" : formatMoney(val));
  const currencyCode =
    currencySymbol.includes("₹") || currencySymbol.toLowerCase().includes("inr")
      ? "INR"
      : "USD";
  const displayCompactMoney = (val: number) =>
    hidePnl
      ? "••••"
      : formatCompactCurrencyBySystem(val, currencyCode, {
          compactFromThousand: true,
        });

  const [selectedTz, setSelectedTz] = useState<MarketTzId>("IST");
  const [localIana, setLocalIana] = useState<string>("Asia/Kolkata");
  const [marketClock, setMarketClock] = useState<string>("");
  const [localClock, setLocalClock] = useState<string>("");

  useEffect(() => {
    try {
      const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (detected) {
        setLocalIana(detected);
        const match = MARKET_TIMEZONES.find((m) => m.iana === detected);
        if (match) setSelectedTz(match.id);
      }
    } catch {}
  }, []);

  const marketConfig = useMemo(
    () => MARKET_TIMEZONES.find((t) => t.id === selectedTz) || MARKET_TIMEZONES[0],
    [selectedTz]
  );

  const marketInfo = useMemo(() => getTzInfo(marketConfig.iana), [marketConfig.iana]);
  const localInfo = useMemo(() => getTzInfo(localIana), [localIana]);
  const isSameAsLocal = marketInfo.offsetMinutes === localInfo.offsetMinutes;
  const offsetDiffMinutes = localInfo.offsetMinutes - marketInfo.offsetMinutes;

  useEffect(() => {
    const updateClocks = () => {
      try {
        setMarketClock(
          new Intl.DateTimeFormat("en-GB", {
            timeZone: marketConfig.iana,
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
          }).format(new Date())
        );
        setLocalClock(
          new Intl.DateTimeFormat("en-GB", {
            timeZone: localIana,
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
          }).format(new Date())
        );
      } catch {}
    };
    updateClocks();
    const id = setInterval(updateClocks, 30000);
    return () => clearInterval(id);
  }, [marketConfig.iana, localIana]);

  // 1. 24-Hour P&L in Selected Market Timezone + Local Conversion
  const hourlyStats = useMemo(() => {
    const hours = Array.from({ length: 24 }, (_, h) => ({
      hour: h,
      marketRange: `${String(h).padStart(2, "0")}:00 – ${String((h + 1) % 24).padStart(2, "0")}:00`,
      localRange: formatHourRangeInOffset(h, offsetDiffMinutes),
      pnl: 0,
      count: 0,
      wins: 0,
    }));

    trades.forEach((t) => {
      const parts = getZonedParts(t.entryTime || t.openedAt || t.createdAt, marketConfig.iana);
      if (!parts) return;
      const pnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);
      const bucket = hours[parts.hour];
      if (!bucket) return;
      bucket.pnl += pnl;
      bucket.count++;
      if (pnl > 0) bucket.wins++;
    });

    const active = hours.filter((h) => h.count > 0);
    const bestHour = active.length
      ? active.reduce((a, b) => (b.pnl > a.pnl ? b : a), active[0])
      : null;
    const worstHour = active.length
      ? active.reduce((a, b) => (b.pnl < a.pnl ? b : a), active[0])
      : null;

    return { hours, bestHour, worstHour };
  }, [trades, marketConfig.iana, offsetDiffMinutes]);

  // 1b. Best Popular Trading Session for You (based on real trade timestamps)
  const sessionAnalysis = useMemo(() => {
    const rows = POPULAR_SESSIONS.map((s) => {
      let pnl = 0;
      let count = 0;
      let wins = 0;

      trades.forEach((t) => {
        const raw = t.entryTime || t.openedAt || t.createdAt;
        if (!raw) return;
        const d = new Date(raw);
        if (isNaN(d.getTime())) return;
        const utcMin = d.getUTCHours() * 60 + d.getUTCMinutes();
        if (isInUtcWindow(utcMin, s.startUtcMin, s.endUtcMin)) {
          const tradePnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);
          pnl += tradePnl;
          count++;
          if (tradePnl > 0) wins++;
        }
      });

      const winRate = count > 0 ? Math.round((wins / count) * 100) : 0;
      const marketHours = `${formatUtcMinuteInOffset(s.startUtcMin, marketInfo.offsetMinutes)} – ${formatUtcMinuteInOffset(s.endUtcMin, marketInfo.offsetMinutes)} ${marketInfo.code}`;
      const localHours = `${formatUtcMinuteInOffset(s.startUtcMin, localInfo.offsetMinutes)} – ${formatUtcMinuteInOffset(s.endUtcMin, localInfo.offsetMinutes)} ${localInfo.code}`;

      return {
        id: s.id,
        name: s.name,
        pnl,
        count,
        winRate,
        marketHours,
        localHours,
      };
    });

    const active = rows.filter((r) => r.count > 0);
    const bestSession = active.length
      ? [...active].sort((a, b) => b.pnl - a.pnl)[0]
      : null;

    return { rows: [...rows].sort((a, b) => b.pnl - a.pnl), bestSession };
  }, [trades, marketInfo, localInfo]);

  // 2. Weekday × Hour Heatmap (Mon–Fri in Selected Market Timezone)
  const weekdayHeatmap = useMemo(() => {
    const days = ["Mon", "Tue", "Wed", "Thu", "Fri"];
    return days.map((day) => {
      const hours = Array.from({ length: 24 }, () => ({ pnl: 0, count: 0 }));
      let dayTotal = 0;

      trades.forEach((t) => {
        const parts = getZonedParts(t.entryTime || t.openedAt || t.createdAt, marketConfig.iana);
        if (!parts || parts.weekday !== day) return;
        const pnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);
        hours[parts.hour].pnl += pnl;
        hours[parts.hour].count++;
        dayTotal += pnl;
      });

      return { day, hours, total: dayTotal };
    });
  }, [trades, marketConfig.iana]);

  // 3. Hold Duration Breakdown
  const holdStats = useMemo(() => {
    const buckets = [
      { bucket: "< 5m", min: 0, max: 5, pnl: 0, count: 0 },
      { bucket: "5–15m", min: 5, max: 15, pnl: 0, count: 0 },
      { bucket: "15–60m", min: 15, max: 60, pnl: 0, count: 0 },
      { bucket: "1–4h", min: 60, max: 240, pnl: 0, count: 0 },
      { bucket: "> 4h", min: 240, max: Infinity, pnl: 0, count: 0 },
    ];

    let winHoldSum = 0;
    let winCount = 0;
    let lossHoldSum = 0;
    let lossCount = 0;

    trades.forEach((t) => {
      let hold = Number(t.holdMinutes ?? 0);
      if (hold === 0 && t.entryTime && t.exitTime) {
        const diffMs = new Date(t.exitTime).getTime() - new Date(t.entryTime).getTime();
        hold = Math.max(0, Math.round(diffMs / 60000));
      }
      const pnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);

      if (pnl > 0) {
        winHoldSum += hold;
        winCount++;
      } else if (pnl < 0) {
        lossHoldSum += hold;
        lossCount++;
      }

      const target = buckets.find((b) => hold >= b.min && hold < b.max) || buckets[0];
      target.pnl += pnl;
      target.count++;
    });

    return {
      buckets,
      avgWinHold: winCount > 0 ? Math.round(winHoldSum / winCount) : 0,
      avgLossHold: lossCount > 0 ? Math.round(lossHoldSum / lossCount) : 0,
    };
  }, [trades]);

  return (
    <div className="space-y-6">
      {/* Simple Market Timezone Switcher + Your Local Time */}
      <div className="rounded-2xl border border-border bg-card p-3.5 sm:p-4 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-secondary flex items-center justify-center text-foreground shrink-0">
            <Globe size={16} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <p className="text-xs font-bold text-foreground">
                {marketConfig.label} ({marketInfo.offsetLabel})
              </p>
              {marketClock && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-secondary text-[10px] font-mono font-semibold text-foreground">
                  <Clock size={10} />
                  {marketClock} {marketInfo.code}
                </span>
              )}
              {!isSameAsLocal && localClock && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-secondary/60 text-[10px] font-mono text-muted-foreground">
                  Your local: {localClock} {localInfo.code}
                </span>
              )}
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {marketConfig.marketNote} • Pick the market timezone you trade in to see your best &amp; worst hours
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 bg-secondary/70 p-1 rounded-xl border border-border overflow-x-auto no-scrollbar">
          {MARKET_TIMEZONES.map((opt) => {
            const active = selectedTz === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSelectedTz(opt.id)}
                className={`relative px-3 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  active ? "text-foreground font-bold" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="marketTzPill"
                    className="absolute inset-0 bg-card rounded-lg shadow-xs border border-border/60"
                    transition={{ type: "spring", stiffness: 450, damping: 35 }}
                  />
                )}
                <span className="relative z-10">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 1. Best & Worst Hour (Market Time + Converted Local Time) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Best Hour */}
        <div className="rounded-2xl border border-border bg-card p-5 shadow-xs flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">
              Best Hour in {marketConfig.label}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-500">
              <TrendingUp size={13} /> Most Earned
            </span>
          </div>

          {hourlyStats.bestHour ? (
            <>
              <div className="flex items-baseline justify-between gap-3 flex-wrap">
                <p className="text-xl sm:text-2xl font-bold font-mono text-foreground">
                  {hourlyStats.bestHour.marketRange}{" "}
                  <span className="text-xs font-semibold text-muted-foreground">{marketInfo.code}</span>
                </p>
                <p className={`text-lg font-bold font-mono ${hourlyStats.bestHour.pnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                  {displayMoney(hourlyStats.bestHour.pnl)}
                </p>
              </div>

              <div className="pt-2.5 border-t border-border/60 flex items-center justify-between gap-2 text-xs">
                {isSameAsLocal ? (
                  <span className="text-muted-foreground">
                    Same as your local time ({localInfo.code})
                  </span>
                ) : (
                  <span className="text-muted-foreground flex items-center gap-1.5 flex-wrap">
                    <span>In your local time ({localInfo.code}):</span>
                    <ArrowRight size={11} className="text-muted-foreground/70" />
                    <strong className="font-mono text-foreground">
                      {hourlyStats.bestHour.localRange} {localInfo.code}
                    </strong>
                  </span>
                )}
                <span className="font-mono text-[11px] text-muted-foreground shrink-0">
                  {hourlyStats.bestHour.count} trades
                </span>
              </div>
            </>
          ) : (
            <p className="text-sm text-muted-foreground py-2">No trades logged yet.</p>
          )}
        </div>

        {/* Worst Hour */}
        <div className="rounded-2xl border border-border bg-card p-5 shadow-xs flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">
              Worst Hour in {marketConfig.label}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-500">
              <TrendingDown size={13} /> Most Lost
            </span>
          </div>

          {hourlyStats.worstHour ? (
            <>
              <div className="flex items-baseline justify-between gap-3 flex-wrap">
                <p className="text-xl sm:text-2xl font-bold font-mono text-foreground">
                  {hourlyStats.worstHour.marketRange}{" "}
                  <span className="text-xs font-semibold text-muted-foreground">{marketInfo.code}</span>
                </p>
                <p className={`text-lg font-bold font-mono ${hourlyStats.worstHour.pnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                  {displayMoney(hourlyStats.worstHour.pnl)}
                </p>
              </div>

              <div className="pt-2.5 border-t border-border/60 flex items-center justify-between gap-2 text-xs">
                {isSameAsLocal ? (
                  <span className="text-muted-foreground">
                    Same as your local time ({localInfo.code})
                  </span>
                ) : (
                  <span className="text-muted-foreground flex items-center gap-1.5 flex-wrap">
                    <span>In your local time ({localInfo.code}):</span>
                    <ArrowRight size={11} className="text-muted-foreground/70" />
                    <strong className="font-mono text-foreground">
                      {hourlyStats.worstHour.localRange} {localInfo.code}
                    </strong>
                  </span>
                )}
                <span className="font-mono text-[11px] text-muted-foreground shrink-0">
                  {hourlyStats.worstHour.count} trades
                </span>
              </div>
            </>
          ) : (
            <p className="text-sm text-muted-foreground py-2">No trades logged yet.</p>
          )}
        </div>
      </div>

      {/* 1b. Best Trading Session for You */}
      <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles size={15} className="text-emerald-500" />
              <h3 className="text-sm font-bold text-foreground">
                Best Trading Session for You
              </h3>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Based on your actual trade timing across popular global sessions
            </p>
          </div>

          {sessionAnalysis.bestSession && (
            <div className="px-3.5 py-2 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 flex items-center gap-3 shrink-0">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  Most Valuable Session for You
                </p>
                <p className="text-sm font-bold text-foreground">
                  {sessionAnalysis.bestSession.name}
                </p>
              </div>
              <div className="text-right font-mono pl-2 border-l border-emerald-500/20">
                <p className={`text-sm font-bold ${sessionAnalysis.bestSession.pnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                  {displayMoney(sessionAnalysis.bestSession.pnl)}
                </p>
                <p className="text-[10px] text-muted-foreground">
                  {sessionAnalysis.bestSession.winRate}% WR • {sessionAnalysis.bestSession.count}t
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {sessionAnalysis.rows.map((s, idx) => {
            const isBest = sessionAnalysis.bestSession?.id === s.id;
            const rankNum = `0${idx + 1}`;
            return (
              <div
                key={s.id}
                className={`rounded-2xl p-3.5 border flex items-center justify-between gap-3 ${
                  isBest
                    ? "bg-emerald-500/[0.06] border-emerald-500/30"
                    : "bg-secondary/35 border-border/60"
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${
                        isBest
                          ? "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400"
                          : "bg-secondary text-muted-foreground"
                      }`}
                    >
                      #{rankNum}
                    </span>
                    <p className="text-xs font-bold text-foreground truncate">{s.name}</p>
                  </div>
                  <p className="text-[10px] font-mono text-muted-foreground mt-1">
                    {s.marketHours}
                  </p>
                  {!isSameAsLocal && (
                    <p className="text-[10px] font-mono text-muted-foreground/80">
                      Local: {s.localHours}
                    </p>
                  )}
                </div>
                <div className="text-right font-mono shrink-0">
                  <p className={`text-xs font-bold ${s.count === 0 ? "text-muted-foreground" : s.pnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                    {s.count > 0 ? displayMoney(s.pnl) : "—"}
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    {s.count}t{s.count > 0 ? ` • ${s.winRate}%` : ""}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. 24-Hour Timeline Bar Chart */}
      <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-sm font-bold text-foreground">
              Your 24-Hour Timeline ({marketInfo.code})
            </h3>
            <p className="text-xs text-muted-foreground">
              Net P&amp;L by hour in {marketConfig.label}
              {!isSameAsLocal && ` — hover any bar to see your local ${localInfo.code} time`}
            </p>
          </div>
        </div>

        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={hourlyStats.hours} margin={{ top: 8, right: 8, left: 2, bottom: 0 }}>
              <XAxis
                dataKey="hour"
                stroke="#888888"
                fontSize={10}
                tickLine={false}
                tickFormatter={(h) => (h % 3 === 0 ? `${String(h).padStart(2, "0")}:00` : "")}
              />
              <YAxis
                stroke="#888888"
                fontSize={10}
                tickLine={false}
                width={58}
                tickFormatter={(val) => displayCompactMoney(Number(val))}
              />
              <ReferenceLine y={0} stroke="rgba(150,150,150,0.3)" />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const d = payload[0].payload;
                  const wr = d.count > 0 ? Math.round((d.wins / d.count) * 100) : 0;
                  return (
                    <div className="bg-popover border border-border p-2.5 rounded-xl text-xs font-mono shadow-md space-y-0.5">
                      <p className="font-bold text-foreground">
                        {d.marketRange} {marketInfo.code}
                      </p>
                      {!isSameAsLocal && (
                        <p className="text-[10px] text-muted-foreground">
                          Local ({localInfo.code}): {d.localRange}
                        </p>
                      )}
                      <p className={d.pnl >= 0 ? "text-emerald-500 font-bold pt-0.5" : "text-rose-500 font-bold pt-0.5"}>
                        {displayMoney(d.pnl)}
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        {d.count} trades • {wr}% WR
                      </p>
                    </div>
                  );
                }}
              />
              <Bar dataKey="pnl" radius={[4, 4, 0, 0]}>
                {hourlyStats.hours.map((entry, idx) => (
                  <Cell
                    key={`hr-${idx}`}
                    fill={
                      entry.count === 0
                        ? "rgba(148, 163, 184, 0.18)"
                        : entry.pnl >= 0
                        ? "#10b981"
                        : "#f43f5e"
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 3. Weekday × Hour Heatmap + Hold Duration */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-foreground">
                Weekday × Hour ({marketInfo.code})
              </h3>
              <p className="text-xs text-muted-foreground">
                Best and worst days by hour in {marketConfig.label}
              </p>
            </div>
            <div className="flex items-center gap-2 text-[10px] text-muted-foreground shrink-0">
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-xs bg-emerald-500/85" /> Win
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-xs bg-rose-500/85" /> Loss
              </span>
            </div>
          </div>

          <div className="overflow-x-auto no-scrollbar">
            <div className="min-w-[460px] space-y-2">
              <div className="flex items-center text-[10px] font-mono text-muted-foreground pl-10 pr-20 justify-between">
                <span>00</span>
                <span>04</span>
                <span>08</span>
                <span>12</span>
                <span>16</span>
                <span>20</span>
                <span>23</span>
              </div>

              {weekdayHeatmap.map((row) => (
                <div key={row.day} className="flex items-center gap-2">
                  <span className="w-8 text-xs font-semibold text-muted-foreground">{row.day}</span>
                  <div className="flex-1 grid grid-cols-24 gap-1">
                    {row.hours.map((cell, hIdx) => (
                      <div
                        key={hIdx}
                        className={`h-6 rounded-sm transition-colors ${
                          cell.count === 0
                            ? "bg-secondary/45"
                            : cell.pnl >= 0
                            ? "bg-emerald-500/80"
                            : "bg-rose-500/80"
                        }`}
                        title={`${row.day} ${String(hIdx).padStart(2, "0")}:00 ${marketInfo.code} • ${cell.count} trades • ${displayMoney(cell.pnl)}`}
                      />
                    ))}
                  </div>
                  <span
                    title={hidePnl ? undefined : formatMoney(row.total)}
                    className={`min-w-[4.75rem] text-right font-mono font-bold text-xs tabular-nums whitespace-nowrap shrink-0 ${
                      row.total >= 0 ? "text-emerald-500" : "text-rose-500"
                    }`}
                  >
                    {displayCompactMoney(row.total)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-sm font-bold text-foreground">P&amp;L by Hold Duration</h3>
              <p className="text-xs text-muted-foreground">
                How long you hold winning vs losing trades
              </p>
            </div>
            <div className="flex items-center gap-2 text-[11px] font-mono bg-secondary/60 px-2.5 py-1 rounded-lg border border-border/60 shrink-0">
              <span className="text-emerald-500 font-bold">
                Win avg: {formatDuration(holdStats.avgWinHold)}
              </span>
              <span className="text-muted-foreground">•</span>
              <span className="text-rose-500 font-bold">
                Loss avg: {formatDuration(holdStats.avgLossHold)}
              </span>
            </div>
          </div>

          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={holdStats.buckets} margin={{ top: 10, right: 10, left: 2, bottom: 0 }}>
                <XAxis dataKey="bucket" stroke="#888888" fontSize={11} tickLine={false} />
                <YAxis
                  stroke="#888888"
                  fontSize={11}
                  tickLine={false}
                  width={58}
                  tickFormatter={(val) => displayCompactMoney(Number(val))}
                />
                <ReferenceLine y={0} stroke="rgba(150,150,150,0.3)" />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0].payload;
                    return (
                      <div className="bg-popover border border-border p-2 rounded-xl text-xs font-mono shadow-md">
                        <p className="font-bold text-foreground font-sans">{d.bucket}</p>
                        <p className={d.pnl >= 0 ? "text-emerald-500 font-bold" : "text-rose-500 font-bold"}>
                          {displayMoney(d.pnl)}
                        </p>
                        <p className="text-[10px] text-muted-foreground">{d.count} trades</p>
                      </div>
                    );
                  }}
                />
                <Bar dataKey="pnl" radius={[4, 4, 0, 0]}>
                  {holdStats.buckets.map((entry, index) => (
                    <Cell
                      key={`bar-${index}`}
                      fill={
                        entry.count === 0
                          ? "rgba(148, 163, 184, 0.18)"
                          : entry.pnl >= 0
                          ? "#10b981"
                          : "#f43f5e"
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
