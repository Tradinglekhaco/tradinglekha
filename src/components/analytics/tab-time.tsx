"use client";

import React, { useState, useMemo } from "react";
import { motion } from "framer-motion";
import {
  Clock,
  ChevronUp,
  ChevronDown,
  Globe,
  TrendingUp,
  TrendingDown,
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

interface TabTimeProps {
  trades: any[];
  currencySymbol: string;
  hidePnl: boolean;
  formatMoney: (val: number) => string;
}

type TimeZoneId =
  | "FOREX"
  | "ASIA"
  | "SYDNEY"
  | "LONDON"
  | "NEW_YORK"
  | "ASIA_LONDON"
  | "IST";

interface TimeZoneConfig {
  id: TimeZoneId;
  label: string;
  shortLabel: string;
  offsetHours: number;
  tzCode: string;
  marketLabel: string;
  /** UTC minute window [startMin, endMin) for filtering trades in this session when a specific session is selected */
  utcWindow?: { start: number; end: number };
}

const TIMEZONE_OPTIONS: TimeZoneConfig[] = [
  {
    id: "FOREX",
    label: "All Forex (UTC)",
    shortLabel: "All Sessions",
    offsetHours: 0,
    tzCode: "UTC",
    marketLabel: "Global 24H",
  },
  {
    id: "ASIA",
    label: "Asia / Tokyo",
    shortLabel: "Asia / Tokyo",
    offsetHours: 9,
    tzCode: "JST",
    marketLabel: "00:00 - 09:00 UTC",
    utcWindow: { start: 0, end: 540 },
  },
  {
    id: "SYDNEY",
    label: "Sydney",
    shortLabel: "Sydney",
    offsetHours: 10,
    tzCode: "AEST",
    marketLabel: "22:00 - 07:00 UTC",
    utcWindow: { start: 1320, end: 420 }, // wraps midnight UTC
  },
  {
    id: "ASIA_LONDON",
    label: "Asia–London",
    shortLabel: "Asia–London",
    offsetHours: 1,
    tzCode: "BST/UTC",
    marketLabel: "07:00 - 09:00 UTC",
    utcWindow: { start: 420, end: 540 },
  },
  {
    id: "LONDON",
    label: "London",
    shortLabel: "London",
    offsetHours: 0,
    tzCode: "GMT",
    marketLabel: "08:00 - 17:00 UTC",
    utcWindow: { start: 480, end: 1020 },
  },
  {
    id: "NEW_YORK",
    label: "New York",
    shortLabel: "New York",
    offsetHours: -5,
    tzCode: "EST",
    marketLabel: "13:00 - 22:00 UTC",
    utcWindow: { start: 780, end: 1320 },
  },
  {
    id: "IST",
    label: "India (IST)",
    shortLabel: "IST",
    offsetHours: 5.5,
    tzCode: "IST",
    marketLabel: "NSE/BSE 24H",
  },
];

interface SessionDef {
  id: string;
  name: string;
  time: string;
  minM: number;
  maxM: number;
  wrapsMidnight?: boolean;
}

const FOREX_SESSIONS_UTC: SessionDef[] = [
  { id: "sydney", name: "Sydney", time: "22:00 - 07:00 UTC", minM: 1320, maxM: 420, wrapsMidnight: true },
  { id: "tokyo", name: "Asia / Tokyo", time: "00:00 - 09:00 UTC", minM: 0, maxM: 540 },
  { id: "asia_london", name: "Asia–London Overlap", time: "07:00 - 09:00 UTC", minM: 420, maxM: 540 },
  { id: "london", name: "London", time: "08:00 - 17:00 UTC", minM: 480, maxM: 1020 },
  { id: "london_ny", name: "London–NY Overlap", time: "13:00 - 17:00 UTC", minM: 780, maxM: 1020 },
  { id: "new_york", name: "New York", time: "13:00 - 22:00 UTC", minM: 780, maxM: 1320 },
];

const IST_SESSIONS: SessionDef[] = [
  { id: "open", name: "Morning Open", time: "09:15 - 11:00 IST", minM: 555, maxM: 660 },
  { id: "midday", name: "Mid-Day Consolidation", time: "11:00 - 13:30 IST", minM: 660, maxM: 810 },
  { id: "closing", name: "Closing Power Hour", time: "13:30 - 15:30 IST", minM: 810, maxM: 930 },
  { id: "other", name: "Pre / Post Market", time: "15:30 - 09:15 IST", minM: 930, maxM: 555, wrapsMidnight: true },
];

function isInWindow(minuteOfDay: number, start: number, end: number, wraps?: boolean): boolean {
  if (wraps || start > end) {
    return minuteOfDay >= start || minuteOfDay < end;
  }
  return minuteOfDay >= start && minuteOfDay < end;
}

export function TabTime({
  trades,
  currencySymbol,
  hidePnl,
  formatMoney,
}: TabTimeProps) {
  const displayMoney = (val: number) => (hidePnl ? "••••••" : formatMoney(val));

  const [selectedTz, setSelectedTz] = useState<TimeZoneId>("FOREX");
  const tzConfig = useMemo(
    () => TIMEZONE_OPTIONS.find((t) => t.id === selectedTz) || TIMEZONE_OPTIONS[0],
    [selectedTz]
  );

  const getZonedDate = (dateVal: any, offsetHours: number): Date | null => {
    if (!dateVal) return null;
    const d = new Date(dateVal);
    if (isNaN(d.getTime())) return null;
    const utc = d.getTime() + d.getTimezoneOffset() * 60000;
    return new Date(utc + 3600000 * offsetHours);
  };

  // Trades that fall into the selected timezone/session window (or all profile trades if FOREX / IST)
  const sessionFilteredTrades = useMemo(() => {
    if (!tzConfig.utcWindow) return trades;
    const { start, end } = tzConfig.utcWindow;
    return trades.filter((t) => {
      const utcDate = getZonedDate(t.entryTime || t.openedAt || t.createdAt, 0);
      if (!utcDate) return false;
      const m = utcDate.getHours() * 60 + utcDate.getMinutes();
      return isInWindow(m, start, end, start > end);
    });
  }, [trades, tzConfig]);

  // 1. Session Clock & Half-Hour Data (100% Real Profile Trade Timestamps in Selected Timezone)
  const halfHourData = useMemo(() => {
    const slots: { slot: number; hour: number; min: number; pnl: number; count: number }[] = [];
    for (let i = 0; i < 48; i++) {
      slots.push({
        slot: i,
        hour: Math.floor(i / 2),
        min: (i % 2) * 30,
        pnl: 0,
        count: 0,
      });
    }

    sessionFilteredTrades.forEach((t) => {
      const zoned = getZonedDate(t.entryTime || t.openedAt || t.createdAt, tzConfig.offsetHours);
      if (zoned) {
        const h = zoned.getHours();
        const m = zoned.getMinutes();
        const slotIdx = h * 2 + (m >= 30 ? 1 : 0);
        if (slotIdx >= 0 && slotIdx < 48) {
          const pnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);
          slots[slotIdx].pnl += pnl;
          slots[slotIdx].count++;
        }
      }
    });

    const activeSlots = slots.filter((s) => s.count > 0);
    let best = activeSlots[0] || null;
    let worst = activeSlots[0] || null;
    activeSlots.forEach((s) => {
      if (best && s.pnl > best.pnl) best = s;
      if (worst && s.pnl < worst.pnl) worst = s;
    });

    const formatSlot = (s: typeof best) => {
      if (!s) return "No trades";
      const startH = String(s.hour).padStart(2, "0");
      const startM = String(s.min).padStart(2, "0");
      const endM = s.min === 0 ? "30" : "00";
      const endH = s.min === 0 ? startH : String((s.hour + 1) % 24).padStart(2, "0");
      return `${startH}:${startM} - ${endH}:${endM} ${tzConfig.tzCode}`;
    };

    return {
      slots,
      bestSlot: { label: formatSlot(best), pnl: best?.pnl ?? 0, count: best?.count ?? 0 },
      worstSlot: { label: formatSlot(worst), pnl: worst?.pnl ?? 0, count: worst?.count ?? 0 },
    };
  }, [sessionFilteredTrades, tzConfig]);

  // 2. Ranked Sessions (Forex Sessions in UTC or IST Sessions depending on selector)
  const rankedSessions = useMemo(() => {
    const defs = selectedTz === "IST" ? IST_SESSIONS : FOREX_SESSIONS_UTC;
    const evalOffset = selectedTz === "IST" ? 5.5 : 0;

    const sessionStats = defs.map((cfg) => {
      let pnl = 0;
      let wins = 0;
      let totalTrades = 0;
      let totalR = 0;
      let rCount = 0;

      trades.forEach((t) => {
        const dt = getZonedDate(t.entryTime || t.openedAt || t.createdAt, evalOffset);
        if (!dt) return;
        const timeVal = dt.getHours() * 60 + dt.getMinutes();
        if (isInWindow(timeVal, cfg.minM, cfg.maxM, cfg.wrapsMidnight)) {
          const tradePnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);
          pnl += tradePnl;
          totalTrades++;
          if (tradePnl > 0) wins++;
          const r = Number(t.riskReward ?? t.rMultiple ?? 0);
          if (r !== 0) {
            totalR += r;
            rCount++;
          }
        }
      });

      const winRate = totalTrades > 0 ? Math.round((wins / totalTrades) * 100) : 0;
      const avgR = rCount > 0 ? Number((totalR / rCount).toFixed(2)) : 0;

      return {
        id: cfg.id,
        name: cfg.name,
        time: cfg.time,
        pnl,
        winRate,
        trades: totalTrades,
        avgR,
      };
    });

    const sorted = [...sessionStats].sort((a, b) => b.pnl - a.pnl);
    return sorted.map((s, idx) => ({
      ...s,
      rank: `0${idx + 1}`,
    }));
  }, [trades, selectedTz]);

  const [activeSessionIndex, setActiveSessionIndex] = useState(0);
  const activeSession = rankedSessions[activeSessionIndex] || rankedSessions[0];

  // Summary for currently selected timezone/session trades
  const selectedSessionSummary = useMemo(() => {
    let pnl = 0;
    let wins = 0;
    sessionFilteredTrades.forEach((t) => {
      const p = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);
      pnl += p;
      if (p > 0) wins++;
    });
    const total = sessionFilteredTrades.length;
    const winRate = total > 0 ? Math.round((wins / total) * 100) : 0;
    return { total, wins, pnl, winRate };
  }, [sessionFilteredTrades]);

  // 3. Hour by Weekday Heatmap (Mon-Fri x 24h in Selected Timezone)
  const weekdayHeatmap = useMemo(() => {
    const days = [
      { name: "Mon", dayIdx: 1 },
      { name: "Tue", dayIdx: 2 },
      { name: "Wed", dayIdx: 3 },
      { name: "Thu", dayIdx: 4 },
      { name: "Fri", dayIdx: 5 },
    ];

    return days.map(({ name, dayIdx }) => {
      const hours = new Array(24).fill(0);
      let dayTotal = 0;

      sessionFilteredTrades.forEach((t) => {
        const zoned = getZonedDate(t.entryTime || t.openedAt || t.createdAt, tzConfig.offsetHours);
        if (zoned && zoned.getDay() === dayIdx) {
          const h = zoned.getHours();
          const pnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);
          hours[h] += pnl;
          dayTotal += pnl;
        }
      });

      return {
        day: name,
        hours,
        total: dayTotal,
      };
    });
  }, [sessionFilteredTrades, tzConfig]);

  // 4. Hold Time in Minutes (Real Winners vs Losers)
  const holdTimes = useMemo(() => {
    const buckets =
      selectedTz === "IST"
        ? [
            { label: "All trades", minFilter: () => true },
            {
              label: "Morning Open",
              minFilter: (t: any) => {
                const dt = getZonedDate(t.entryTime || t.openedAt || t.createdAt, 5.5);
                if (!dt) return false;
                const m = dt.getHours() * 60 + dt.getMinutes();
                return m >= 555 && m < 660;
              },
            },
            {
              label: "Mid-Day",
              minFilter: (t: any) => {
                const dt = getZonedDate(t.entryTime || t.openedAt || t.createdAt, 5.5);
                if (!dt) return false;
                const m = dt.getHours() * 60 + dt.getMinutes();
                return m >= 660 && m < 810;
              },
            },
            {
              label: "Closing Drive",
              minFilter: (t: any) => {
                const dt = getZonedDate(t.entryTime || t.openedAt || t.createdAt, 5.5);
                if (!dt) return false;
                const m = dt.getHours() * 60 + dt.getMinutes();
                return m >= 810 && m <= 930;
              },
            },
          ]
        : [
            { label: "All trades", minFilter: () => true },
            {
              label: "Asia / Tokyo",
              minFilter: (t: any) => {
                const dt = getZonedDate(t.entryTime || t.openedAt || t.createdAt, 0);
                if (!dt) return false;
                return isInWindow(dt.getHours() * 60 + dt.getMinutes(), 0, 540);
              },
            },
            {
              label: "London",
              minFilter: (t: any) => {
                const dt = getZonedDate(t.entryTime || t.openedAt || t.createdAt, 0);
                if (!dt) return false;
                return isInWindow(dt.getHours() * 60 + dt.getMinutes(), 480, 1020);
              },
            },
            {
              label: "New York",
              minFilter: (t: any) => {
                const dt = getZonedDate(t.entryTime || t.openedAt || t.createdAt, 0);
                if (!dt) return false;
                return isInWindow(dt.getHours() * 60 + dt.getMinutes(), 780, 1320);
              },
            },
          ];

    return buckets.map((b) => {
      let winHoldSum = 0;
      let winCount = 0;
      let lossHoldSum = 0;
      let lossCount = 0;

      sessionFilteredTrades.forEach((t) => {
        if (!b.minFilter(t)) return;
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
      });

      return {
        label: b.label,
        winHold: winCount > 0 ? Math.round(winHoldSum / winCount) : 0,
        lossHold: lossCount > 0 ? Math.round(lossHoldSum / lossCount) : 0,
        total: winCount + lossCount,
      };
    });
  }, [sessionFilteredTrades, selectedTz]);

  // 5. P&L by Hold Time Buckets (100% Real Trades)
  const pnlByHoldTime = useMemo(() => {
    const buckets = [
      { bucket: "1-5m", min: 0, max: 5, pnl: 0, count: 0 },
      { bucket: "5-15m", min: 5, max: 15, pnl: 0, count: 0 },
      { bucket: "15-60m", min: 15, max: 60, pnl: 0, count: 0 },
      { bucket: "1-4h", min: 60, max: 240, pnl: 0, count: 0 },
      { bucket: ">4h", min: 240, max: Infinity, pnl: 0, count: 0 },
    ];

    sessionFilteredTrades.forEach((t) => {
      let hold = Number(t.holdMinutes ?? 0);
      if (hold === 0 && t.entryTime && t.exitTime) {
        const diffMs = new Date(t.exitTime).getTime() - new Date(t.entryTime).getTime();
        hold = Math.max(0, Math.round(diffMs / 60000));
      }
      const pnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);

      const target = buckets.find((b) => hold >= b.min && hold < b.max) || buckets[0];
      target.pnl += pnl;
      target.count++;
    });

    return buckets.map((b) => ({
      bucket: b.bucket,
      pnl: b.pnl,
      count: b.count,
    }));
  }, [sessionFilteredTrades]);

  const offsetLabel =
    tzConfig.offsetHours >= 0
      ? `UTC+${tzConfig.offsetHours}`
      : `UTC${tzConfig.offsetHours}`;

  return (
    <div className="space-y-6 relative">
      {/* Timezone & Forex Session Switcher (Profile-Scoped) */}
      <div className="rounded-2xl border border-border bg-card p-3 sm:p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-8 h-8 rounded-xl bg-secondary flex items-center justify-center text-foreground">
            <Globe size={15} />
          </div>
          <div>
            <p className="text-xs font-bold text-foreground">Session & Timezone</p>
            <p className="text-[11px] text-muted-foreground">
              {selectedSessionSummary.total} trades • {selectedSessionSummary.winRate}% WR •{" "}
              <span className={selectedSessionSummary.pnl >= 0 ? "text-emerald-500 font-semibold" : "text-rose-500 font-semibold"}>
                {displayMoney(selectedSessionSummary.pnl)}
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 bg-secondary/70 p-1 rounded-xl border border-border overflow-x-auto no-scrollbar">
          {TIMEZONE_OPTIONS.map((opt) => {
            const active = selectedTz === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setSelectedTz(opt.id);
                  setActiveSessionIndex(0);
                }}
                className={`relative px-2.5 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  active ? "text-foreground font-bold" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="timeZonePill"
                    className="absolute inset-0 bg-card rounded-lg shadow-xs border border-border/60"
                    transition={{ type: "spring", stiffness: 450, damping: 35 }}
                  />
                )}
                <span className="relative z-10">{opt.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 1. Session Clock & Sessions Ranked */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Session clock in Selected Timezone */}
        <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-foreground">
              Session clock ({tzConfig.tzCode})
            </h3>
            <p className="text-xs text-muted-foreground">
              Every half hour in {tzConfig.label} ({offsetLabel}). Active profile trades only.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-6 py-4">
            {/* 24-Hour Circular Dial SVG */}
            <div className="relative w-44 h-44 sm:w-48 sm:h-48 shrink-0">
              <svg className="w-full h-full" viewBox="0 0 200 200">
                <circle cx="100" cy="100" r="75" fill="none" stroke="currentColor" strokeWidth="1" className="text-border/60" strokeDasharray="2 3" />
                <path d="M 170 115 A 80 80 0 0 1 145 168" fill="none" stroke="currentColor" strokeWidth="4" className="text-foreground" strokeLinecap="round" />
                <path d="M 140 172 A 80 80 0 0 1 75 178" fill="none" stroke="#888888" strokeWidth="3" strokeLinecap="round" />
                <path d="M 70 178 A 80 80 0 0 1 25 125" fill="none" stroke="currentColor" strokeWidth="4" className="text-emerald-500" strokeLinecap="round" />

                <text x="100" y="38" textAnchor="middle" fontSize="9" fill="#888888" fontFamily="monospace">00</text>
                <text x="162" y="103" textAnchor="middle" fontSize="9" fill="#888888" fontFamily="monospace">06</text>
                <text x="100" y="168" textAnchor="middle" fontSize="9" fill="#888888" fontFamily="monospace">12</text>
                <text x="38" y="103" textAnchor="middle" fontSize="9" fill="#888888" fontFamily="monospace">18</text>

                <text x="100" y="98" textAnchor="middle" fontSize="10" fontWeight="bold" fill="currentColor" className="text-foreground">
                  {tzConfig.tzCode} ({offsetLabel})
                </text>
                <text x="100" y="112" textAnchor="middle" fontSize="8" fill="#888888" fontFamily="monospace">
                  {tzConfig.marketLabel}
                </text>
              </svg>
            </div>

            {/* Session Legend & Best/Worst Half Hours */}
            <div className="space-y-4 text-xs flex-1 w-full">
              <div className="space-y-1.5 font-mono">
                <div className="flex items-center justify-between font-bold text-foreground">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-1 bg-foreground rounded-full" /> Asia / Tokyo
                  </span>
                  <span>00:00 - 09:00 UTC</span>
                </div>
                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-0.5 bg-muted-foreground rounded-full" /> Sydney
                  </span>
                  <span>22:00 - 07:00 UTC</span>
                </div>
                <div className="flex items-center justify-between text-emerald-500 font-bold">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-1 bg-emerald-500 rounded-full" /> London
                  </span>
                  <span>08:00 - 17:00 UTC</span>
                </div>
                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-0.5 bg-muted-foreground rounded-full" /> New York
                  </span>
                  <span>13:00 - 22:00 UTC</span>
                </div>
              </div>

              <div className="pt-3 border-t border-border/60 space-y-2">
                <div>
                  <span className="text-[10px] text-muted-foreground block">Best half hour ({tzConfig.tzCode})</span>
                  <div className="flex items-center justify-between font-mono">
                    <span className="font-semibold text-foreground">{halfHourData.bestSlot.label}</span>
                    <span className={`font-bold ${halfHourData.bestSlot.pnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                      {halfHourData.bestSlot.count > 0 ? displayMoney(halfHourData.bestSlot.pnl) : "—"}
                    </span>
                  </div>
                </div>
                <div>
                  <span className="text-[10px] text-muted-foreground block">Worst half hour ({tzConfig.tzCode})</span>
                  <div className="flex items-center justify-between font-mono">
                    <span className="font-semibold text-foreground">{halfHourData.worstSlot.label}</span>
                    <span className="font-bold text-rose-500">
                      {halfHourData.worstSlot.count > 0 ? displayMoney(halfHourData.worstSlot.pnl) : "—"}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Sessions, ranked */}
        <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs flex flex-col justify-between relative overflow-hidden">
          <div className="mb-2">
            <h3 className="text-sm font-bold text-foreground">Sessions, ranked</h3>
            <p className="text-xs text-muted-foreground">
              01 made the most net P&L in this profile. Tap or use steppers to inspect.
            </p>
          </div>

          <div className="flex items-center justify-between gap-6 py-4 flex-1">
            {/* Dial Index Spine */}
            <div className="flex flex-col items-center justify-center space-y-2.5 text-xs font-mono shrink-0 select-none">
              {rankedSessions.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setActiveSessionIndex(idx)}
                  className={`transition-all duration-200 cursor-pointer ${
                    activeSessionIndex === idx
                      ? "text-2xl sm:text-3xl font-extrabold text-foreground scale-110"
                      : "text-sm font-semibold text-muted-foreground/40 hover:text-muted-foreground"
                  }`}
                >
                  {s.rank}
                </button>
              ))}
            </div>

            {/* Session Card Info */}
            <div className="flex-1 space-y-3 min-w-0">
              <div>
                <h4 className="text-xl font-bold tracking-tight text-foreground truncate">
                  {activeSession.name}
                </h4>
                <div className="flex items-center gap-3 font-mono mt-1">
                  <span className={`text-base font-extrabold ${activeSession.pnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                    {displayMoney(activeSession.pnl)}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {activeSession.winRate}% win rate
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {activeSession.trades} trades • {activeSession.avgR}R avg
                </p>
                <span className="text-[11px] font-mono text-muted-foreground block mt-1">
                  {activeSession.time}
                </span>
              </div>
            </div>

            {/* Up / Down Arrow Steppers */}
            <div className="flex flex-col gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() =>
                  setActiveSessionIndex((prev) => (prev > 0 ? prev - 1 : rankedSessions.length - 1))
                }
                className="w-8 h-8 rounded-xl bg-secondary hover:bg-secondary/80 flex items-center justify-center text-foreground transition-all active:scale-95 border border-border cursor-pointer"
              >
                <ChevronUp size={15} />
              </button>
              <button
                type="button"
                onClick={() =>
                  setActiveSessionIndex((prev) => (prev < rankedSessions.length - 1 ? prev + 1 : 0))
                }
                className="w-8 h-8 rounded-xl bg-secondary hover:bg-secondary/80 flex items-center justify-center text-foreground transition-all active:scale-95 border border-border cursor-pointer"
              >
                <ChevronDown size={15} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Selected Session Trades Breakdown (When a specific Forex session/timezone is chosen) */}
      {tzConfig.utcWindow && (
        <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-foreground">
                {tzConfig.label} session trades
              </h3>
              <p className="text-xs text-muted-foreground">
                Trades in this profile executed during {tzConfig.marketLabel}
              </p>
            </div>
            <div className="flex items-center gap-3 font-mono text-xs">
              <span className="text-muted-foreground">{selectedSessionSummary.total} trades</span>
              <span className="font-bold text-foreground">{selectedSessionSummary.winRate}% WR</span>
              <span className={`font-bold ${selectedSessionSummary.pnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                {displayMoney(selectedSessionSummary.pnl)}
              </span>
            </div>
          </div>

          {sessionFilteredTrades.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {sessionFilteredTrades.slice(0, 9).map((t, idx) => {
                const pnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);
                const zoned = getZonedDate(t.entryTime || t.openedAt || t.createdAt, tzConfig.offsetHours);
                const timeStr = zoned
                  ? `${String(zoned.getHours()).padStart(2, "0")}:${String(zoned.getMinutes()).padStart(2, "0")} ${tzConfig.tzCode}`
                  : "—";
                return (
                  <div
                    key={t.id || idx}
                    className="px-3.5 py-2.5 rounded-xl bg-secondary/35 border border-border/70 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        {pnl >= 0 ? (
                          <TrendingUp size={12} className="text-emerald-500 shrink-0" />
                        ) : (
                          <TrendingDown size={12} className="text-rose-500 shrink-0" />
                        )}
                        <span className="font-bold text-foreground truncate">{t.symbol || "TRADE"}</span>
                      </div>
                      <span className="text-[10px] font-mono text-muted-foreground block mt-0.5">
                        {timeStr}
                      </span>
                    </div>
                    <span className={`font-mono font-bold shrink-0 ${pnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                      {displayMoney(pnl)}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-6 text-center text-xs text-muted-foreground border border-dashed border-border rounded-2xl">
              No trades executed in the {tzConfig.label} window for this profile yet.
            </div>
          )}
        </div>
      )}

      {/* 2. Hour by Weekday Heatmap (Real User Data in Selected Timezone) */}
      <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4">
        <div>
          <h3 className="text-sm font-bold text-foreground">Hour by weekday ({tzConfig.tzCode})</h3>
          <p className="text-xs text-muted-foreground">
            Distribution of trade performance across weekday trading hours in {tzConfig.label}
          </p>
        </div>

        <div className="overflow-x-auto no-scrollbar">
          <div className="min-w-[620px] space-y-2">
            {/* Hour index headers */}
            <div className="flex items-center text-[10px] font-mono text-muted-foreground pl-10 pr-24 justify-between">
              <span>00</span>
              <span>04</span>
              <span>08</span>
              <span>12</span>
              <span>16</span>
              <span>20</span>
              <span>23</span>
            </div>

            {/* Heatmap Rows */}
            {weekdayHeatmap.map((row) => (
              <div key={row.day} className="flex items-center gap-2">
                <span className="w-8 text-xs font-semibold text-muted-foreground">{row.day}</span>
                <div className="flex-1 grid grid-cols-24 gap-1">
                  {row.hours.map((val, hIdx) => {
                    const isZero = val === 0;
                    const isProfit = val > 0;
                    return (
                      <div
                        key={hIdx}
                        className={`h-7 rounded-sm transition-all ${
                          isZero
                            ? "bg-secondary/40"
                            : isProfit
                            ? "bg-emerald-500/80 shadow-2xs"
                            : "bg-rose-500/80 shadow-2xs"
                        }`}
                        title={`${row.day} ${String(hIdx).padStart(2, "0")}:00 ${tzConfig.tzCode} -> ${displayMoney(val)}`}
                      />
                    );
                  })}
                </div>
                <span className={`w-20 text-right font-mono font-bold text-xs shrink-0 ${row.total >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                  {displayMoney(row.total)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 3. Hold Time & P&L by Hold Time */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Hold Time whisker lines */}
        <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-foreground">Hold time</h3>
            <p className="text-xs text-muted-foreground">
              Average duration (minutes) for winners vs losers across trading sessions
            </p>
          </div>

          <div className="space-y-4">
            {holdTimes.map((ht) => (
              <div key={ht.label} className="flex items-center justify-between text-xs gap-4">
                <span className="w-28 font-medium text-foreground shrink-0">{ht.label}</span>
                <div className="flex-1 relative h-5 flex items-center">
                  <div className="w-full h-0.5 bg-border/60" />
                  <div
                    className="absolute w-2.5 h-2.5 rounded-full bg-foreground shadow-xs -translate-x-1"
                    style={{ left: `${Math.min(ht.winHold * 1.5, 95)}%` }}
                    title={`Winners avg hold: ${ht.winHold}m`}
                  />
                  <div
                    className="absolute w-2.5 h-2.5 rounded-full bg-muted-foreground -translate-x-1"
                    style={{ left: `${Math.min(ht.lossHold * 1.5, 95)}%` }}
                    title={`Losers avg hold: ${ht.lossHold}m`}
                  />
                </div>
                <div className="w-28 text-right font-mono text-[11px] shrink-0 text-muted-foreground">
                  <span className="text-foreground font-bold">{ht.winHold}m</span> / {ht.lossHold}m
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-4 text-[10px] text-muted-foreground pt-4 border-t border-border/40 mt-4">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-foreground" /> Winners
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-muted-foreground" /> Losers
            </span>
          </div>
        </div>

        {/* P&L by Hold Time Bar Chart */}
        <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-foreground">P&L by hold time</h3>
            <p className="text-xs text-muted-foreground">
              Profit distribution across execution duration intervals
            </p>
          </div>

          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pnlByHoldTime} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="bucket" stroke="#888888" fontSize={11} tickLine={false} />
                <YAxis stroke="#888888" fontSize={11} tickLine={false} tickFormatter={(val) => (hidePnl ? "•••" : `${val}`)} />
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
                  {pnlByHoldTime.map((entry, index) => (
                    <Cell key={`bar-${index}`} fill={entry.pnl >= 0 ? "currentColor" : "#888888"} className={entry.pnl >= 0 ? "text-foreground" : "text-muted-foreground"} />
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
