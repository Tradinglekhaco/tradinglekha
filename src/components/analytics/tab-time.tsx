"use client";

import React, { useState, useMemo } from "react";
import { motion } from "framer-motion";
import {
  Clock,
  ChevronUp,
  ChevronDown,
  Calendar,
  ArrowUpRight,
  ArrowDownRight,
  TrendingUp,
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

export function TabTime({
  trades,
  currencySymbol,
  hidePnl,
  formatMoney,
}: TabTimeProps) {
  const displayMoney = (val: number) => (hidePnl ? "••••••" : formatMoney(val));

  // Helper: Convert any timestamp string to Indian Standard Time (IST - UTC+5:30)
  const getISTDate = (dateVal: any): Date | null => {
    if (!dateVal) return null;
    const d = new Date(dateVal);
    if (isNaN(d.getTime())) return null;
    const utc = d.getTime() + d.getTimezoneOffset() * 60000;
    return new Date(utc + 3600000 * 5.5);
  };

  // 1. Session Clock & Half-Hour Data (100% Real Trade Timestamps in IST)
  const halfHourData = useMemo(() => {
    // 48 half-hour slots (00:00 to 23:30 IST)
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

    trades.forEach((t) => {
      const ist = getISTDate(t.entryTime || t.openedAt || t.createdAt);
      if (ist) {
        const h = ist.getHours();
        const m = ist.getMinutes();
        const slotIdx = h * 2 + (m >= 30 ? 1 : 0);
        if (slotIdx >= 0 && slotIdx < 48) {
          const pnl = Number(t.netPnl ?? t.realizedPnl ?? t.pnl ?? 0);
          slots[slotIdx].pnl += pnl;
          slots[slotIdx].count++;
        }
      }
    });

    let best = slots[0];
    let worst = slots[0];
    slots.forEach((s) => {
      if (s.pnl > best.pnl) best = s;
      if (s.pnl < worst.pnl) worst = s;
    });

    const formatSlot = (s: typeof best) => {
      const startH = String(s.hour).padStart(2, "0");
      const startM = String(s.min).padStart(2, "0");
      const endM = s.min === 0 ? "30" : "00";
      const endH = s.min === 0 ? startH : String((s.hour + 1) % 24).padStart(2, "0");
      return `${startH}:${startM} - ${endH}:${endM} IST`;
    };

    return {
      slots,
      bestSlot: { label: formatSlot(best), pnl: best.pnl, count: best.count },
      worstSlot: { label: formatSlot(worst), pnl: worst.pnl, count: worst.count },
    };
  }, [trades]);

  // 2. Ranked Indian Market Sessions in IST (100% Real Trade Calculations)
  const rankedSessions = useMemo(() => {
    const sessionConfigs = [
      {
        id: "open",
        name: "Morning Open",
        time: "09:15 - 11:00 IST",
        minM: 555,
        maxM: 660,
      },
      {
        id: "midday",
        name: "Mid-Day Consolidation",
        time: "11:00 - 13:30 IST",
        minM: 660,
        maxM: 810,
      },
      {
        id: "closing",
        name: "Closing Power Hour",
        time: "13:30 - 15:30 IST",
        minM: 810,
        maxM: 930,
      },
      {
        id: "other",
        name: "Pre / Post Market",
        time: "15:30 - 09:15 IST",
        minM: 0,
        maxM: 1440,
      },
    ];

    const sessionStats = sessionConfigs.map((cfg) => {
      let pnl = 0;
      let wins = 0;
      let totalTrades = 0;
      let totalR = 0;
      let rCount = 0;

      trades.forEach((t) => {
        const ist = getISTDate(t.entryTime || t.openedAt || t.createdAt);
        if (!ist) return;
        const timeVal = ist.getHours() * 60 + ist.getMinutes();

        let matches = false;
        if (cfg.id === "other") {
          matches = timeVal < 555 || timeVal > 930;
        } else {
          matches = timeVal >= cfg.minM && timeVal < cfg.maxM;
        }

        if (matches) {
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

    // Rank sessions by net P&L descending
    const sorted = [...sessionStats].sort((a, b) => b.pnl - a.pnl);

    return sorted.map((s, idx) => ({
      ...s,
      rank: `0${idx + 1}`,
    }));
  }, [trades]);

  const [activeSessionIndex, setActiveSessionIndex] = useState(0);
  const activeSession = rankedSessions[activeSessionIndex] || rankedSessions[0];

  // 3. Hour by Weekday Heatmap (Mon-Fri x 24h in IST)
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

      trades.forEach((t) => {
        const ist = getISTDate(t.entryTime || t.openedAt || t.createdAt);
        if (ist && ist.getDay() === dayIdx) {
          const h = ist.getHours();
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
  }, [trades]);

  // 4. Hold Time in Minutes (Real Winners vs Losers)
  const holdTimes = useMemo(() => {
    const buckets = [
      { label: "All trades", minFilter: () => true },
      { label: "Morning Open", minFilter: (t: any) => {
        const ist = getISTDate(t.entryTime || t.openedAt || t.createdAt);
        if (!ist) return false;
        const m = ist.getHours() * 60 + ist.getMinutes();
        return m >= 555 && m < 660;
      }},
      { label: "Mid-Day", minFilter: (t: any) => {
        const ist = getISTDate(t.entryTime || t.openedAt || t.createdAt);
        if (!ist) return false;
        const m = ist.getHours() * 60 + ist.getMinutes();
        return m >= 660 && m < 810;
      }},
      { label: "Closing Drive", minFilter: (t: any) => {
        const ist = getISTDate(t.entryTime || t.openedAt || t.createdAt);
        if (!ist) return false;
        const m = ist.getHours() * 60 + ist.getMinutes();
        return m >= 810 && m <= 930;
      }},
    ];

    return buckets.map((b) => {
      let winHoldSum = 0;
      let winCount = 0;
      let lossHoldSum = 0;
      let lossCount = 0;

      trades.forEach((t) => {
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
  }, [trades]);

  // 5. P&L by Hold Time Buckets (100% Real Trades)
  const pnlByHoldTime = useMemo(() => {
    const buckets = [
      { bucket: "1-5m", min: 0, max: 5, pnl: 0, count: 0 },
      { bucket: "5-15m", min: 5, max: 15, pnl: 0, count: 0 },
      { bucket: "15-60m", min: 15, max: 60, pnl: 0, count: 0 },
      { bucket: "1-4h", min: 60, max: 240, pnl: 0, count: 0 },
      { bucket: ">4h", min: 240, max: Infinity, pnl: 0, count: 0 },
    ];

    trades.forEach((t) => {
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
  }, [trades]);

  return (
    <div className="space-y-6 relative">
      {/* 1. Indian Session Clock & Sessions Ranked */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Session clock in IST */}
        <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-foreground">Session clock (IST)</h3>
            <p className="text-xs text-muted-foreground">
              Every half hour in Indian Standard Time. The NSE/BSE session sits on the outer rim.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-6 py-4">
            {/* 24-Hour Circular Dial SVG */}
            <div className="relative w-48 h-48 sm:w-52 sm:h-52 shrink-0">
              <svg className="w-full h-full" viewBox="0 0 200 200">
                {/* Outer Track Ring */}
                <circle cx="100" cy="100" r="75" fill="none" stroke="currentColor" strokeWidth="1" className="text-border/60" strokeDasharray="2 3" />

                {/* Indian Market Session Outer Rim Arcs */}
                {/* Morning Open (09:15 - 11:00 IST -> ~138deg to 165deg) */}
                <path d="M 170 115 A 80 80 0 0 1 145 168" fill="none" stroke="currentColor" strokeWidth="4" className="text-foreground" strokeLinecap="round" />
                {/* Mid-Day (11:00 - 13:30 IST) */}
                <path d="M 140 172 A 80 80 0 0 1 75 178" fill="none" stroke="#888888" strokeWidth="3" strokeLinecap="round" />
                {/* Closing Drive (13:30 - 15:30 IST) */}
                <path d="M 70 178 A 80 80 0 0 1 25 125" fill="none" stroke="currentColor" strokeWidth="4" className="text-emerald-500" strokeLinecap="round" />

                {/* Hour Labels */}
                <text x="100" y="38" textAnchor="middle" fontSize="9" fill="#888888" fontFamily="monospace">00</text>
                <text x="162" y="103" textAnchor="middle" fontSize="9" fill="#888888" fontFamily="monospace">06</text>
                <text x="100" y="168" textAnchor="middle" fontSize="9" fill="#888888" fontFamily="monospace">12</text>
                <text x="38" y="103" textAnchor="middle" fontSize="9" fill="#888888" fontFamily="monospace">18</text>

                {/* Center Timezone text */}
                <text x="100" y="98" textAnchor="middle" fontSize="10" fontWeight="bold" fill="currentColor" className="text-foreground">
                  IST (UTC+5:30)
                </text>
                <text x="100" y="112" textAnchor="middle" fontSize="8" fill="#888888" fontFamily="monospace">
                  NSE/BSE 24H
                </text>
              </svg>
            </div>

            {/* Session Legend & Best/Worst Half Hours */}
            <div className="space-y-4 text-xs flex-1">
              <div className="space-y-1.5 font-mono">
                <div className="flex items-center justify-between font-bold text-foreground">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-1 bg-foreground rounded-full" /> Morning Open
                  </span>
                  <span>09:15 - 11:00</span>
                </div>
                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-0.5 bg-muted-foreground rounded-full" /> Mid-Day
                  </span>
                  <span>11:00 - 13:30</span>
                </div>
                <div className="flex items-center justify-between text-emerald-500 font-bold">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-1 bg-emerald-500 rounded-full" /> Closing Drive
                  </span>
                  <span>13:30 - 15:30</span>
                </div>
                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-0.5 bg-muted-foreground rounded-full" /> Pre / Post
                  </span>
                  <span>15:30 - 09:15</span>
                </div>
              </div>

              <div className="pt-3 border-t border-border/60 space-y-2">
                <div>
                  <span className="text-[10px] text-muted-foreground block">Best half hour (IST)</span>
                  <div className="flex items-center justify-between font-mono">
                    <span className="font-semibold text-foreground">{halfHourData.bestSlot.label}</span>
                    <span className={`font-bold ${halfHourData.bestSlot.pnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                      {displayMoney(halfHourData.bestSlot.pnl)}
                    </span>
                  </div>
                </div>
                <div>
                  <span className="text-[10px] text-muted-foreground block">Worst half hour (IST)</span>
                  <div className="flex items-center justify-between font-mono">
                    <span className="font-semibold text-foreground">{halfHourData.worstSlot.label}</span>
                    <span className="font-bold text-rose-500">{displayMoney(halfHourData.worstSlot.pnl)}</span>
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
              01 made the most net P&L. Tap or use steppers to inspect session breakdowns.
            </p>
          </div>

          <div className="flex items-center justify-between gap-6 py-4 flex-1">
            {/* Dial Index Spine */}
            <div className="flex flex-col items-center justify-center space-y-3 text-xs font-mono shrink-0 select-none">
              {rankedSessions.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setActiveSessionIndex(idx)}
                  className={`transition-all duration-200 cursor-pointer ${
                    activeSessionIndex === idx
                      ? "text-3xl sm:text-4xl font-extrabold text-foreground scale-110"
                      : "text-base font-semibold text-muted-foreground/40 hover:text-muted-foreground"
                  }`}
                >
                  {s.rank}
                </button>
              ))}
            </div>

            {/* Session Card Info */}
            <div className="flex-1 space-y-3">
              <div>
                <h4 className="text-xl font-bold tracking-tight text-foreground">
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

      {/* 2. Hour by Weekday Heatmap (Real User Data in IST) */}
      <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4">
        <div>
          <h3 className="text-sm font-bold text-foreground">Hour by weekday (IST)</h3>
          <p className="text-xs text-muted-foreground">
            Distribution of trade performance across weekday trading hours in Indian Standard Time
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
                    const isLoss = val < 0;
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
                        title={`${row.day} ${String(hIdx).padStart(2, "0")}:00 IST -> ${displayMoney(val)}`}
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
                  {/* Winner Dot */}
                  <div
                    className="absolute w-2.5 h-2.5 rounded-full bg-foreground shadow-xs -translate-x-1"
                    style={{ left: `${Math.min(ht.winHold * 1.5, 95)}%` }}
                    title={`Winners avg hold: ${ht.winHold}m`}
                  />
                  {/* Loser Dot */}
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
