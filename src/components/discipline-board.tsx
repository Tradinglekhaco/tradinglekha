"use client";

/**
 * DisciplineBoard
 *
 * A plan-adherence dashboard for a trading journal. It scores each day on one
 * question (did you follow your own rules?) and keeps that separate from P&L.
 *
 * Usage
 *   <DisciplineBoard />                         // renders sample data
 *   <DisciplineBoard data={boardData} currency="INR" locale="en-IN" />
 *
 * Fonts: the design uses Geist and Geist Mono. Load them once in your app
 * (next/font/google, or a <link> to Google Fonts). Without them it falls back
 * to the system sans-serif.
 *
 * Theme: follows the OS by default. Pass theme="light" | "dark" to force one.
 * No external dependencies besides React.
 */

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent, PointerEvent, RefObject } from "react";

/* ------------------------------------------------------------------ types */

export type RuleData = {
  id: string;
  text: string;
  /** One entry per trading day, oldest first. true = rule followed. */
  followed: boolean[];
  /** Money lost on each day the rule was broken (0 when followed). */
  cost: number[];
};

export type DayData = {
  date: Date;
  /** Plan score for the day, 0 to 100. Share of rules followed. */
  score: number;
  /** Net P&L for the day. */
  pnl: number;
};

export type HabitData = { name: string; score: number; previous: number };

export type InsightData = {
  key: string;
  headline: string;
  what: string;
  instead: string;
  /** Money these trades cost over the sample. */
  cost: number;
  /** Number of trades the pattern was measured on. */
  sample: number;
};

export type BoardData = {
  /** days[i] lines up with rules[x].followed[i] and rules[x].cost[i]. */
  rules: RuleData[];
  days: DayData[];
  habits: HabitData[];
  insights: InsightData[];
  /** Pre-session checklist items. */
  pledge: string[];
};

export type DisciplineBoardProps = {
  data?: BoardData;
  currency?: string;
  locale?: string;
  theme?: "light" | "dark" | "system";
  showThemeToggle?: boolean;
  onFocusRule?: (ruleId: string | null) => void;
  onPledgeChange?: (done: boolean[]) => void;
};

type Range = 7 | 30 | 90;
type Sort = "cost" | "rate";

/* ------------------------------------------------------------ sample data */

const SAMPLE_RULES = [
  "My stop is set before I enter",
  "Risk stays under 1% of the account",
  "Two losses in a row and I step away",
  "No entries in the first five minutes",
  "Three trades a day, no more",
  "I write the journal note before the next trade",
];
const SAMPLE_HABITS = ["Setup quality", "Risk control", "Entry discipline", "Exit discipline", "Emotional control"];
const SAMPLE_PLEDGE = [
  "Daily loss limit is written down",
  "Levels for today are marked",
  "I know the time I stop trading",
  "Size for the first trade is set",
  "News calendar checked, phone away",
];

function rng(seed: number) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const mean = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);

function makeSample(): BoardData {
  const r = rng(91);
  const N = 180;
  const dates: Date[] = [];
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  while (dates.length < N) {
    const wd = d.getDay();
    if (wd !== 0 && wd !== 6) dates.unshift(new Date(d));
    d.setDate(d.getDate() - 1);
  }
  const base = [0.93, 0.86, 0.74, 0.81, 0.69, 0.9];
  const rules: RuleData[] = SAMPLE_RULES.map((text, i) => {
    const followed = dates.map((_, k) => r() < base[i] + (k / N) * 0.06);
    const cost = followed.map((f) => (f ? 0 : Math.round(140 + r() * 260)));
    return { id: `r${i + 1}`, text, followed, cost };
  });
  const days: DayData[] = dates.map((date, k) => {
    const passed = rules.filter((x) => x.followed[k]).length;
    const score = clamp(Math.round((passed / rules.length) * 100 + (r() - 0.5) * 8), 30, 100);
    return { date, score, pnl: Math.round((score - 72) * 14 + (r() - 0.5) * 900) };
  });
  const habits: HabitData[] = SAMPLE_HABITS.map((name) => {
    const score = Math.round((6 + r() * 3.1) * 10) / 10;
    return { name, score, previous: clamp(Math.round((score + (r() - 0.5) * 1.4) * 10) / 10, 0, 10) };
  });
  const insights: InsightData[] = [
    {
      key: "no_stop_loss",
      headline: "No stop loss on 38% of trades",
      what: "13 of your last 34 trades had no stop loss, and they hold most of your largest losses.",
      instead: "Place the stop before you click buy. If you can't, skip the trade.",
      cost: 8400,
      sample: 34,
    },
    {
      key: "revenge_trading",
      headline: "Re-entering within 15 minutes of a loss",
      what: "9 trades opened inside 15 minutes of a losing exit. Together they lost more than twice your average trade.",
      instead: "After a loss, wait 30 minutes and write one line on why the next trade qualifies.",
      cost: 5100,
      sample: 34,
    },
    {
      key: "oversizing_after_loss",
      headline: "Size goes up after a loss",
      what: "After a loss your position size averages 1.7 times your median. Those trades have a lower win rate.",
      instead: "Keep size fixed for the rest of the day once a loss has happened.",
      cost: 3200,
      sample: 34,
    },
  ];
  return { rules, days, habits, insights, pledge: SAMPLE_PLEDGE };
}

/* ---------------------------------------------------------------- metrics */

function computeMetrics(data: BoardData, n: number) {
  const total = data.days.length;
  const start = Math.max(0, total - n);
  const days = data.days.slice(start);
  const prevStart = start - n;
  const hasPrev = prevStart >= 0;

  const sliceStats = (a: number, b: number) => {
    let breaks = 0;
    let lost = 0;
    data.rules.forEach((rule) => {
      for (let i = a; i < b; i++) {
        if (!rule.followed[i]) {
          breaks++;
          lost += rule.cost[i] || 0;
        }
      }
    });
    return { breaks, lost };
  };
  const cur = sliceStats(start, total);
  const prev = hasPrev ? sliceStats(prevStart, start) : null;

  const rules = data.rules.map((rule) => {
    const trail = rule.followed.slice(start);
    const costs = rule.cost.slice(start);
    const breaks = trail.filter((x) => !x).length;
    const lost = costs.reduce((a, b) => a + b, 0);
    const recent: Date[] = [];
    for (let i = days.length - 1; i >= 0 && recent.length < 3; i--) if (!trail[i]) recent.push(days[i].date);
    return { id: rule.id, text: rule.text, trail, breaks, lost, rate: 1 - breaks / (trail.length || 1), recent };
  });

  const score = mean(days.map((d) => d.score));
  const prevScore = hasPrev ? mean(data.days.slice(prevStart, start).map((d) => d.score)) : null;

  let streak = 0;
  for (let i = total - 1; i >= 0 && data.days[i].score >= 80; i--) streak++;

  const quad = { earned: { n: 0, pnl: 0 }, variance: { n: 0, pnl: 0 }, lucky: { n: 0, pnl: 0 }, deserved: { n: 0, pnl: 0 } };
  days.forEach((x) => {
    const k = x.score >= 75 ? (x.pnl > 0 ? "earned" : "variance") : x.pnl > 0 ? "lucky" : "deserved";
    quad[k].n++;
    quad[k].pnl += x.pnl;
  });

  const ms = mean(days.map((d) => d.score));
  const mp = mean(days.map((d) => d.pnl));
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  days.forEach((d) => {
    sxy += (d.score - ms) * (d.pnl - mp);
    sxx += (d.score - ms) ** 2;
    syy += (d.pnl - mp) ** 2;
  });
  const slope = sxy / (sxx || 1);
  const icpt = mp - slope * ms;
  const r = sxy / (Math.sqrt(sxx * syy) || 1);

  const avg = days.map((_, i) => mean(days.slice(Math.max(0, i - 4), i + 1).map((d) => d.score)));
  const worst = rules.reduce((a, x) => (x.lost > a.lost ? x : a), rules[0]);

  return { days, rules, score, prevScore, streak, cur, prev, quad, slope, icpt, r, avg, worst, reliable: days.length >= 10 };
}

/* ---------------------------------------------------------------- helpers */

function useWidth(ref: RefObject<HTMLElement | null>) {
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const set = () => setW(el.clientWidth);
    set();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return w;
}

function nice(lo: number, hi: number, count = 5) {
  const span = hi - lo || 1;
  const raw = span / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const f = raw / mag;
  const step = (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * mag;
  const min = Math.floor(lo / step) * step;
  const max = Math.ceil(hi / step) * step;
  const ticks: number[] = [];
  for (let v = min; v <= max + step / 2; v += step) ticks.push(Math.round(v * 1e6) / 1e6);
  return { min, max, ticks };
}

type Fmt = { money: (v: number, signed?: boolean) => string; compact: (v: number) => string; date: (d: Date) => string; weekday: (d: Date) => string };

/* ------------------------------------------------------------- small bits */

function Delta({ diff, fmt, goodWhen, label }: { diff: number | null; fmt: (n: number) => string; goodWhen: "up" | "down"; label: string }) {
  if (diff === null) return null;
  if (Math.abs(diff) < 1e-9) return <span className="delta flat">No change {label}</span>;
  const up = diff > 0;
  const good = (goodWhen === "up") === up;
  return (
    <span className={`delta ${good ? "good" : "bad"}`}>
      <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true">
        <path d={up ? "M6 1.5 11 10H1z" : "M6 10.5 1 2h10z"} fill="currentColor" />
      </svg>
      {fmt(Math.abs(diff))} <span className="dl">{label}</span>
      <span className="sr">{good ? ", better" : ", worse"}</span>
    </span>
  );
}

const CheckIcon = () => (
  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);
const CrossIcon = () => (
  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <path d="M4 4l8 8M12 4l-8 8" />
  </svg>
);

/* ------------------------------------------------------------------ charts */

function Trend({ days, avg, hover, setHover, fmt }: { days: DayData[]; avg: number[]; hover: number | null; setHover: (i: number | null) => void; fmt: Fmt }) {
  const box = useRef<HTMLDivElement>(null);
  const w = useWidth(box);
  const H = 230;
  const m = { l: 38, r: 10, t: 14, b: 28 };
  const n = days.length;
  const lo = Math.max(0, Math.floor(Math.min(...days.map((d) => d.score), 80) / 20) * 20);
  const iw = Math.max(w - m.l - m.r, 1);
  const x = (i: number) => m.l + (n > 1 ? (i * iw) / (n - 1) : iw / 2);
  const y = (v: number) => m.t + ((100 - v) / (100 - lo)) * (H - m.t - m.b);
  const ticks: number[] = [];
  for (let v = lo; v <= 100; v += 20) ticks.push(v);
  const k = Math.min(w < 480 ? 3 : 5, n);
  const labelIdx = Array.from({ length: k }, (_, j) => Math.round((j * (n - 1)) / (k - 1 || 1)));

  const move = (e: PointerEvent<SVGSVGElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    const i = Math.round(((e.clientX - b.left - m.l) / iw) * (n - 1));
    setHover(clamp(i, 0, n - 1));
  };
  const key = (e: KeyboardEvent<SVGSVGElement>) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      setHover(clamp((hover ?? n - 1) + (e.key === "ArrowRight" ? 1 : -1), 0, n - 1));
    } else if (e.key === "Escape") setHover(null);
  };
  const path = avg.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");

  return (
    <div ref={box} className="chart">
      {w > 0 && (
        <svg
          width={w}
          height={H}
          role="img"
          tabIndex={0}
          aria-label={`Daily plan score over ${n} trading days. Use the left and right arrow keys to read each day.`}
          onPointerMove={move}
          onPointerLeave={() => setHover(null)}
          onKeyDown={key}
          onBlur={() => setHover(null)}
        >
          {ticks.map((t) => (
            <g key={t}>
              <line x1={m.l} x2={w - m.r} y1={y(t)} y2={y(t)} className="gl" />
              <text x={m.l - 10} y={y(t) + 4} textAnchor="end" className="axt">{t}</text>
            </g>
          ))}
          <line x1={m.l} x2={w - m.r} y1={y(80)} y2={y(80)} className="target" />
          <text x={w - m.r} y={y(80) - 6} textAnchor="end" className="axt">Target 80</text>
          {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={m.t} y2={H - m.b} className="cross" />}
          {days.map((d, i) => (
            <circle key={i} cx={x(i)} cy={y(d.score)} r={hover === i ? 5 : n > 60 ? 1.6 : 2.6} className={hover === i ? "dot hot" : "dot"} />
          ))}
          <path d={path} className="avgl" />
          {labelIdx.map((idx, j) => (
            <text key={idx} x={x(idx)} y={H - 8} textAnchor={j === 0 ? "start" : j === k - 1 ? "end" : "middle"} className="axt">
              {fmt.date(days[idx].date)}
            </text>
          ))}
        </svg>
      )}
    </div>
  );
}

function Pay({ days, slope, icpt, reliable, hover, setHover, fmt }: { days: DayData[]; slope: number; icpt: number; reliable: boolean; hover: number | null; setHover: (i: number | null) => void; fmt: Fmt }) {
  const box = useRef<HTMLDivElement>(null);
  const w = useWidth(box);
  const clip = useId().replace(/:/g, "");
  const H = 300;
  const m = { l: 58, r: 12, t: 16, b: 34 };
  const X0 = 30;
  const iw = Math.max(w - m.l - m.r, 1);
  const x = (v: number) => m.l + ((v - X0) / (100 - X0)) * iw;
  const pn = days.map((d) => d.pnl);
  const ny = nice(Math.min(...pn, 0), Math.max(...pn, 0), 5);
  const y = (v: number) => m.t + ((ny.max - v) / (ny.max - ny.min)) * (H - m.t - m.b);

  const move = (e: PointerEvent<SVGSVGElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - b.left;
    const py = e.clientY - b.top;
    let best = -1;
    let bd = 28;
    days.forEach((d, i) => {
      const dd = Math.hypot(x(d.score) - px, y(d.pnl) - py);
      if (dd < bd) {
        bd = dd;
        best = i;
      }
    });
    setHover(best >= 0 ? best : null);
  };

  return (
    <div ref={box} className="chart">
      {w > 0 && (
        <svg width={w} height={H} role="img" aria-label="Each day plotted by plan score and profit or loss." onPointerMove={move} onPointerLeave={() => setHover(null)}>
          <defs>
            <clipPath id={clip}>
              <rect x={m.l} y={m.t} width={iw} height={H - m.t - m.b} />
            </clipPath>
          </defs>
          <rect x={x(75)} y={m.t} width={x(100) - x(75)} height={H - m.t - m.b} className="zone" />
          {ny.ticks.map((t) => (
            <g key={t}>
              <line x1={m.l} x2={w - m.r} y1={y(t)} y2={y(t)} className={t === 0 ? "zero" : "gl"} />
              <text x={m.l - 10} y={y(t) + 4} textAnchor="end" className="axt">{t === 0 ? fmt.compact(0) : fmt.compact(t)}</text>
            </g>
          ))}
          {[40, 60, 80, 100].map((t) => (
            <text key={t} x={x(t)} y={H - 12} textAnchor={t === 100 ? "end" : "middle"} className="axt">{t}</text>
          ))}
          <text x={x(75) - 8} y={m.t + 14} textAnchor="end" className="axt">Off plan</text>
          <text x={x(75) + 8} y={m.t + 14} className="axt">On plan</text>
          {reliable && <line x1={x(X0)} y1={y(slope * X0 + icpt)} x2={x(100)} y2={y(slope * 100 + icpt)} className="fit" clipPath={`url(#${clip})`} />}
          {hover !== null && (
            <>
              <line x1={x(days[hover].score)} x2={x(days[hover].score)} y1={m.t} y2={H - m.b} className="cross" />
              <line x1={m.l} x2={w - m.r} y1={y(days[hover].pnl)} y2={y(days[hover].pnl)} className="cross" />
            </>
          )}
          {days.map((d, i) => (
            <circle key={i} cx={x(d.score)} cy={y(d.pnl)} r={hover === i ? 8 : 5} className={d.pnl >= 0 ? "pw" : "pl"}>
              <title>{`${fmt.date(d.date)}: score ${d.score}, ${fmt.money(d.pnl, true)}`}</title>
            </circle>
          ))}
        </svg>
      )}
    </div>
  );
}

/* -------------------------------------------------------------- component */

export default function DisciplineBoard({ data: dataProp, currency = "USD", locale = "en-US", theme = "system", showThemeToggle = true, onFocusRule, onPledgeChange }: DisciplineBoardProps) {
  const uid = useId();
  const sample = useMemo(() => makeSample(), []);
  const data = dataProp ?? sample;
  const isSample = !dataProp;

  const [mode, setMode] = useState(theme);
  useEffect(() => setMode(theme), [theme]);
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);
  const [range, setRange] = useState<Range>(30);
  const [sort, setSort] = useState<Sort>("cost");
  const [open, setOpen] = useState<string | null>(null);
  const [focus, setFocus] = useState<string | null>(() => {
    const t = data.days.length;
    let best: string | null = null;
    let bl = -1;
    data.rules.forEach((rule) => {
      let lost = 0;
      for (let i = Math.max(0, t - 30); i < t; i++) if (!rule.followed[i]) lost += rule.cost[i] || 0;
      if (lost > bl) {
        bl = lost;
        best = rule.id;
      }
    });
    return best;
  });
  const [done, setDone] = useState<boolean[]>(() => data.pledge.map((_, i) => i === 0 || i === 1));
  const [hoverT, setHoverT] = useState<number | null>(null);
  const [hoverP, setHoverP] = useState<number | null>(null);

  const fmt: Fmt = useMemo(() => {
    const cur = new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: 0 });
    const cmp = new Intl.NumberFormat(locale, { style: "currency", currency, notation: "compact", maximumFractionDigits: 1 });
    const dt = new Intl.DateTimeFormat(locale, { month: "short", day: "numeric" });
    const wd = new Intl.DateTimeFormat(locale, { weekday: "narrow" });
    return {
      money: (v, signed) => `${signed && v > 0 ? "+" : ""}${cur.format(Math.round(v))}`,
      compact: (v) => cmp.format(v),
      date: (d) => dt.format(d),
      weekday: (d) => wd.format(d),
    };
  }, [currency, locale]);

  const M = useMemo(() => computeMetrics(data, range), [data, range]);
  useEffect(() => {
    setHoverT(null);
    setHoverP(null);
  }, [range]);

  const sorted = useMemo(() => [...M.rules].sort((a, b) => (sort === "cost" ? b.lost - a.lost || a.rate - b.rate : a.rate - b.rate)), [M.rules, sort]);

  if (!data.days.length || !data.rules.length) {
    return (
      <div className="db" data-theme={mode === "system" ? undefined : mode}>
        <style>{css}</style>
        <div className="wrap"><p>No journal days yet. Log a few trades and your plan score will appear here.</p></div>
      </div>
    );
  }

  const isDark = mounted && (mode === "dark" || (mode === "system" && typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches));
  const setFocusRule = (id: string | null) => {
    setFocus(id);
    onFocusRule?.(id);
  };
  const tick = (i: number) => {
    const next = done.map((x, j) => (j === i ? !x : x));
    setDone(next);
    onPledgeChange?.(next);
  };

  const k = done.filter(Boolean).length;
  const ready = k === data.pledge.length;
  const label = `vs previous ${range} days`;
  const hd = hoverT !== null ? M.days[hoverT] : null;
  const hp = hoverP !== null ? M.days[hoverP] : null;
  const focusRule = focus ? data.rules.find((x) => x.id === focus) : undefined;
  const lastN = data.days.slice(-7);
  const weakest = data.habits.reduce((a, h, i, arr) => (h.score < arr[a].score ? i : a), 0);
  const quad = [
    { k: "lucky" as const, name: "Got lucky", desc: "You broke the plan and still won. Don't count this one.", tone: "q-lucky" },
    { k: "earned" as const, name: "Earned it", desc: "You followed the plan and it paid. The pattern to repeat.", tone: "q-earned" },
    { k: "deserved" as const, name: "Paid for it", desc: "You broke the plan and lost. Review these days first.", tone: "q-paid" },
    { k: "variance" as const, name: "Fair loss", desc: "You followed the plan and the market disagreed. Nothing to fix.", tone: "q-fair" },
  ];

  return (
    <div className="db" data-theme={mode === "system" ? undefined : mode}>
      <style>{css}</style>
      <div className="wrap">
        <header className="top">
          <div>
            <h1>Discipline</h1>
            <p>Plan score asks one question: did you do what you wrote down? It ignores whether the trade made money.</p>
          </div>
          <div className="ctl">
            <div className="seg" role="group" aria-label="Date range">
              {([7, 30, 90] as Range[]).map((r) => (
                <button key={r} type="button" aria-pressed={range === r} onClick={() => setRange(r)}>{r} days</button>
              ))}
            </div>
            {showThemeToggle && (
              <button
                type="button"
                className="ibtn"
                aria-label={!mounted ? "Switch to dark theme" : isDark ? "Switch to light theme" : "Switch to dark theme"}
                onClick={() => setMode(isDark ? "light" : "dark")}
              >
                {!mounted ? (
                  <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
                    <path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z" />
                  </svg>
                ) : isDark ? (
                  <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="4" />
                    <path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3 7 7M17 17l1.7 1.7M5.3 18.7 7 17M17 7l1.7-1.7" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
                    <path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z" />
                  </svg>
                )}
              </button>
            )}
          </div>
        </header>

        <div className="grid">
          {/* plan score */}
          <section className="panel s8" aria-labelledby={`${uid}-score`}>
            <div className="ph">
              <div>
                <h2 id={`${uid}-score`}>Plan score</h2>
                <p>Average daily score over your last {range} trading days.</p>
              </div>
              <div className="readout" aria-live="polite">
                {hd ? <><b>{fmt.date(hd.date)}</b> · score {hd.score} · {fmt.money(hd.pnl, true)}</> : "Hover a day to read it"}
              </div>
            </div>
            <div className="score">
              <b>{Math.round(M.score)}</b>
              <small>out of 100</small>
              <Delta diff={M.prevScore === null ? null : Math.round(M.score) - Math.round(M.prevScore)} fmt={(n) => `${n} pts`} goodWhen="up" label={label} />
            </div>
            <Trend days={M.days} avg={M.avg} hover={hoverT} setHover={setHoverT} fmt={fmt} />
            <div className="legend">
              <span><i className="lg dot" />Daily score</span>
              <span><i className="lg line" />5-day average</span>
              <span><i className="lg dash" />Target 80</span>
            </div>
            <dl className="stats">
              <div className="st">
                <dt>Clean-day streak</dt>
                <dd>{M.streak} <small>{M.streak === 1 ? "day" : "days"}</small></dd>
                <span className="sub">days scoring 80 or more</span>
              </div>
              <div className="st">
                <dt>Rule breaks</dt>
                <dd>{M.cur.breaks}</dd>
                <Delta diff={M.prev ? M.cur.breaks - M.prev.breaks : null} fmt={(n) => `${n}`} goodWhen="down" label={label} />
              </div>
              <div className="st">
                <dt>Cost of breaks</dt>
                <dd className="loss">{M.cur.lost ? fmt.money(-M.cur.lost) : fmt.money(0)}</dd>
                <Delta diff={M.prev ? M.cur.lost - M.prev.lost : null} fmt={(n) => fmt.money(n)} goodWhen="down" label={label} />
              </div>
              <div className="st">
                <dt>Costliest rule</dt>
                <dd className="txt">{M.worst.lost > 0 ? M.worst.text : "No breaks"}</dd>
                {M.worst.lost > 0 && <span className="sub">{M.worst.breaks} breaks, {fmt.money(-M.worst.lost)}</span>}
              </div>
            </dl>
          </section>

          {/* pre-session */}
          <section className="panel s4" aria-labelledby={`${uid}-pledge`}>
            <div className="ph">
              <div>
                <h2 id={`${uid}-pledge`}>Before the open</h2>
                <p>Five checks before your first trade.</p>
              </div>
              <span className="count"><b>{k}</b>/{data.pledge.length}</span>
            </div>
            <ul className="pl">
              {data.pledge.map((t, i) => (
                <li key={t}>
                  <button type="button" role="checkbox" aria-checked={done[i]} className={done[i] ? "on" : ""} onClick={() => tick(i)}>
                    <span className="bx"><CheckIcon /></span>
                    <span className="tx">{t}</span>
                  </button>
                </li>
              ))}
            </ul>
            <div className={`pf${ready ? " ready" : ""}`}>
              <span className="bar"><i style={{ width: `${(k / data.pledge.length) * 100}%` }} /></span>
              <b>{ready ? "Cleared to trade" : `${data.pledge.length - k} to go`}</b>
            </div>
          </section>

          {/* rules */}
          <section className="panel s12" aria-labelledby={`${uid}-rules`}>
            <div className="ph">
              <div>
                <h2 id={`${uid}-rules`}>Your rules</h2>
                <p>Adherence over the last {range} trading days. Open a rule to see the days it broke.</p>
              </div>
              <div className="seg sm" role="group" aria-label="Sort rules">
                <button type="button" aria-pressed={sort === "cost"} onClick={() => setSort("cost")}>Biggest cost</button>
                <button type="button" aria-pressed={sort === "rate"} onClick={() => setSort("rate")}>Lowest adherence</button>
              </div>
            </div>
            <div className="rcols" aria-hidden="true">
              <span>Rule</span><span className="c-bar">Adherence</span><span className="num">Kept</span><span className="num c-brk">Breaks</span><span className="num">Cost</span><span />
            </div>
            <ul className="rl">
              {sorted.map((r) => {
                const isOpen = open === r.id;
                const pct = Math.round(r.rate * 100);
                const n = r.trail.length;
                return (
                  <li key={r.id} className={`ri${isOpen ? " open" : ""}`}>
                    <button type="button" className="rhead" aria-expanded={isOpen} aria-controls={`${uid}-${r.id}`} onClick={() => setOpen(isOpen ? null : r.id)}>
                      <span className="rname">{r.text}{focus === r.id && <em className="tag">Focus</em>}</span>
                      <span className="meter c-bar" aria-hidden="true"><i className={pct < 75 ? "low" : ""} style={{ width: `${pct}%` }} /></span>
                      <span className="num strong">{pct}%</span>
                      <span className="num c-brk">{r.breaks}</span>
                      <span className={`num${r.lost ? " loss" : ""}`}>{r.lost ? fmt.money(-r.lost) : "—"}</span>
                      <svg className="chev" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 6l4 4 4-4" /></svg>
                    </button>
                    <div className="rx" id={`${uid}-${r.id}`}>
                      <div>
                        <div className="rxi">
                          <div className="trail" style={{ "--n": n, "--tg": n > 45 ? "1px" : n > 20 ? "2px" : "4px" } as CSSProperties}>
                            {r.trail.map((p, i) => (
                              <i key={i} className={p ? "ok" : "brk"} title={`${fmt.date(M.days[i].date)}: ${p ? "followed" : "broken"}`} />
                            ))}
                          </div>
                          <div className="tdates"><span>{fmt.date(M.days[0].date)}</span><span>{fmt.date(M.days[n - 1].date)}</span></div>
                          <div className="rfoot">
                            <p>
                              {r.breaks === 0 ? "Not broken in this period." : <>Broken <b>{r.breaks}</b> {r.breaks === 1 ? "time" : "times"}, costing <b>{fmt.money(-r.lost)}</b>. Most recent: {r.recent.map((d) => fmt.date(d)).join(", ")}.</>}
                            </p>
                            <button type="button" className={`btn${focus === r.id ? " on" : ""}`} aria-pressed={focus === r.id} onClick={() => setFocusRule(focus === r.id ? null : r.id)}>
                              {focus === r.id ? "This is my focus" : "Make this my focus"}
                            </button>
                          </div>
                          <div className="legend"><span><i className="lg ok" />Followed</span><span><i className="lg brk" />Broken</span></div>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* process vs result */}
          <section className="panel s5" aria-labelledby={`${uid}-quad`}>
            <div className="ph">
              <div>
                <h2 id={`${uid}-quad`}>Process against result</h2>
                <p>Every day sorted by whether you followed the plan, then by whether you made money.</p>
              </div>
            </div>
            <div className="qg">
              <span />
              <span className="qh">Off plan</span>
              <span className="qh">On plan</span>
              <span className="qr">Won</span>
              {quad.slice(0, 2).map((q) => <QuadCell key={q.k} q={q} d={M.quad[q.k]} fmt={fmt} />)}
              <span className="qr">Lost</span>
              {quad.slice(2).map((q) => <QuadCell key={q.k} q={q} d={M.quad[q.k]} fmt={fmt} />)}
            </div>
          </section>

          {/* does it pay */}
          <section className="panel s7" aria-labelledby={`${uid}-pay`}>
            <div className="ph">
              <div>
                <h2 id={`${uid}-pay`}>Does discipline pay?</h2>
                <p>
                  {M.reliable
                    ? <>Each 10 points of plan score goes with <b className={M.slope >= 0 ? "win" : "loss"}>{fmt.money(M.slope * 10, true)}</b> a day.</>
                    : "Not enough days in this range to say. Try 30 or 90 days."}
                </p>
              </div>
              <div className="readout" aria-live="polite">
                {hp ? <><b>{fmt.date(hp.date)}</b> · score {hp.score} · {fmt.money(hp.pnl, true)}</> : "Hover a dot to read it"}
              </div>
            </div>
            <Pay days={M.days} slope={M.slope} icpt={M.icpt} reliable={M.reliable} hover={hoverP} setHover={setHoverP} fmt={fmt} />
            <div className="legend">
              <span><i className="lg win" />Profit day</span>
              <span><i className="lg ring" />Loss day</span>
              {M.reliable && <span><i className="lg fitl" />Trend</span>}
              <span className="grow">Across {M.days.length} days, correlation r = {M.r.toFixed(2)}. A link, not proof.</span>
            </div>
          </section>

          {/* insights */}
          <section className="panel s12" aria-labelledby={`${uid}-ins`}>
            <div className="ph">
              <div>
                <h2 id={`${uid}-ins`}>Patterns in your trades</h2>
                <p>The most expensive repeat mistakes in your last {data.insights[0]?.sample ?? 0} trades, with one change for each.</p>
              </div>
            </div>
            <ul className="ins">
              {data.insights.map((s) => (
                <li key={s.key} className="in">
                  <div className="in-l">
                    <h3>{s.headline}</h3>
                    <p>{s.what}</p>
                    <p className="instead"><b>Do this instead.</b> {s.instead}</p>
                  </div>
                  <div className="in-r">
                    <span className="loss">{fmt.money(-s.cost)}</span>
                    <small>over {s.sample} trades</small>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {/* focus */}
          <section className="panel s5" aria-labelledby={`${uid}-focus`}>
            <div className="ph">
              <div>
                <h2 id={`${uid}-focus`}>Your focus this week</h2>
                <p>Hold one rule for a week. Pin it from the list above.</p>
              </div>
            </div>
            {focusRule ? (
              <>
                <p className="fr">{focusRule.text}</p>
                <div className="wk">
                  {lastN.map((d, i) => {
                    const ok = focusRule.followed[focusRule.followed.length - lastN.length + i];
                    return (
                      <div key={i} className="wcol">
                        <span className="wl">{fmt.weekday(d.date)}</span>
                        <span className={`wc ${ok ? "ok" : "brk"}`} title={`${fmt.date(d.date)}: ${ok ? "followed" : "broken"}`}>
                          {ok ? <CheckIcon /> : <CrossIcon />}
                          <span className="sr">{ok ? "Followed" : "Broken"}</span>
                        </span>
                      </div>
                    );
                  })}
                </div>
                <p className="runline">
                  Current run: <b>{(() => { let c = 0; for (let i = focusRule.followed.length - 1; i >= 0 && focusRule.followed[i]; i--) c++; return c; })()}</b> days kept.
                </p>
              </>
            ) : (
              <p className="fr mute">No rule pinned. Open a rule above and pin the one that costs you most.</p>
            )}
          </section>

          {/* habits */}
          <section className="panel s7" aria-labelledby={`${uid}-habits`}>
            <div className="ph">
              <div>
                <h2 id={`${uid}-habits`}>Five habits</h2>
                <p>Scored out of 10. The tick marks the previous period.</p>
              </div>
            </div>
            <ul className="hl">
              {data.habits.map((h, i) => {
                const diff = Math.round((h.score - h.previous) * 10) / 10;
                return (
                  <li key={h.name} className="hb">
                    <span className="hn">{h.name}{i === weakest && <em className="tag">Weakest</em>}</span>
                    <span className="track" aria-hidden="true">
                      <i className={i === weakest ? "weak" : ""} style={{ width: `${h.score * 10}%` }} />
                      <u style={{ left: `${h.previous * 10}%` }} />
                    </span>
                    <b className="hv">{h.score.toFixed(1)}</b>
                    <span className={`hd ${diff > 0 ? "up" : diff < 0 ? "down" : ""}`}>{diff > 0 ? `+${diff}` : diff === 0 ? "0.0" : diff}</span>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        {isSample && <p className="note">Showing sample data. Pass your journal through the data prop to replace it.</p>}
      </div>
    </div>
  );
}

function QuadCell({ q, d, fmt }: { q: { name: string; desc: string; tone: string }; d: { n: number; pnl: number }; fmt: Fmt }) {
  return (
    <div className={`qc ${q.tone}`}>
      <span className="qn">{q.name}</span>
      <b>{d.n}</b>
      <span className="qm">{d.n === 1 ? "day" : "days"} · {fmt.money(d.pnl, true)}</span>
      <span className="qd">{q.desc}</span>
    </div>
  );
}

/* ----------------------------------------------------------------- styles */

const DARK_TOKENS = `--bg:#121210;--surface:#1A1A17;--surface-2:rgba(255,255,255,0.06);--ink:#ECEAE4;--mut:#9E9C94;--faint:#6F6D66;--line:#2A2924;--line-strong:#3D3B34;--accent:#F59E0B;--accent-soft:rgba(245,158,11,0.22);--win:#34D399;--win-soft:rgba(16,185,129,0.22);--loss:#FB7185;--loss-soft:rgba(244,63,94,0.22);color-scheme:dark;`;

const css = `
.db{--bg:#F4F4F1;--surface:#FFFFFF;--surface-2:#F9F9F7;--ink:#191917;--mut:#6A6963;--faint:#9A9992;--line:#E4E3DE;--line-strong:#CFCDC6;--accent:#7A5C1E;--accent-soft:#F1EBDA;--win:#27704D;--win-soft:#E3F0E9;--loss:#A63E2F;--loss-soft:#F6E4E0;
  --font:"Geist",ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;--mono:"Geist Mono",ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;
  --pad:clamp(16px,3vw,40px);color:var(--ink);background:transparent;font-family:var(--font);font-size:14px;line-height:1.5;font-variant-numeric:tabular-nums;-webkit-font-smoothing:antialiased}
.dark .db {\$\{DARK_TOKENS\}}
.db *{box-sizing:border-box}.db button{font:inherit;color:inherit;cursor:pointer}.db h1,.db h2,.db h3,.db p,.db ul,.db dl,.db dd{margin:0}.db ul{list-style:none;padding:0}
.db :focus-visible{outline:2px solid var(--accent);outline-offset:2px;border-radius:6px}
.db .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.db b{font-weight:600}
.wrap{padding-block:16px 32px}
.top{display:flex;justify-content:space-between;align-items:flex-end;gap:20px;flex-wrap:wrap}
.top h1{font-size:28px;font-weight:600;letter-spacing:-.02em;line-height:1.15}.top p{margin-top:6px;color:var(--mut);max-width:58ch;text-wrap:pretty}
.ctl{display:flex;align-items:center;gap:10px}
.seg{display:inline-flex;padding:3px;border:1px solid var(--line);border-radius:10px;background:var(--surface)}
.seg button{border:0;background:none;padding:6px 14px;border-radius:7px;font-size:13px;font-weight:500;color:var(--mut);transition:background .2s,color .2s}
.seg button:hover{color:var(--ink)}.seg button[aria-pressed="true"]{background:var(--ink);color:var(--bg)}.seg.sm button{padding:5px 11px;font-size:12.5px}
.ibtn{width:38px;height:38px;border:1px solid var(--line);background:var(--surface);border-radius:10px;display:grid;place-items:center;transition:border-color .2s}.ibtn:hover{border-color:var(--line-strong)}
.grid{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:16px;margin-top:28px}
.s4{grid-column:span 4}.s5{grid-column:span 5}.s7{grid-column:span 7}.s8{grid-column:span 8}.s12{grid-column:span 12}
.panel{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:22px 24px;min-width:0}
.ph{display:flex;justify-content:space-between;align-items:flex-start;gap:12px 24px;flex-wrap:wrap;margin-bottom:18px}
.ph h2{font-size:15px;font-weight:600;letter-spacing:-.005em}.ph p{margin-top:4px;color:var(--mut);font-size:13px;max-width:62ch;text-wrap:pretty}.ph p b.win{color:var(--win)}.ph p b.loss{color:var(--loss)}
.readout{font-family:var(--mono);font-size:12px;color:var(--mut);min-height:18px;padding-top:2px}.readout b{color:var(--ink);font-weight:500}
.count{font-size:13px;color:var(--mut)}.count b{font-size:20px;color:var(--ink);font-weight:500}
.score{display:flex;align-items:baseline;gap:6px 12px;flex-wrap:wrap;margin-bottom:6px}
.score b{font-size:56px;line-height:1;font-weight:500;letter-spacing:-.035em}.score small{font-size:14px;color:var(--mut)}.score .delta{align-self:center;margin-left:6px}
.delta{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:500;padding:3px 10px;border-radius:99px;white-space:nowrap;width:max-content}
.delta.good{background:var(--win-soft);color:var(--win)}.delta.bad{background:var(--loss-soft);color:var(--loss)}.delta.flat{background:var(--surface-2);color:var(--mut);border:1px solid var(--line)}.delta .dl{font-weight:400;opacity:.85}
.chart{width:100%;min-height:1px}.chart svg{display:block;overflow:visible;max-width:100%}
.axt{font-family:var(--mono);font-size:11px;fill:var(--mut)}.gl{stroke:var(--line)}.zero{stroke:var(--line-strong)}
.target{stroke:var(--faint);stroke-dasharray:4 5}.cross{stroke:var(--faint);stroke-dasharray:2 4}
.dot{fill:var(--faint);opacity:.65}.dot.hot{fill:var(--ink);opacity:1}.avgl{fill:none;stroke:var(--ink);stroke-width:2;stroke-linejoin:round;stroke-linecap:round}
.zone{fill:var(--accent-soft)}.fit{stroke:var(--accent);stroke-width:2;fill:none}
.pw{fill:var(--win);stroke:var(--surface);stroke-width:1.5;transition:r .15s}.pl{fill:var(--surface);stroke:var(--loss);stroke-width:2;transition:r .15s}
.legend{display:flex;flex-wrap:wrap;gap:6px 18px;margin-top:12px;font-size:12px;color:var(--mut)}.legend span{display:inline-flex;align-items:center;gap:7px}.legend .grow{margin-left:auto}
.lg{display:inline-block;flex:none}.lg.dot{width:7px;height:7px;border-radius:50%;background:var(--faint);opacity:.8}.lg.line{width:16px;height:2px;background:var(--ink)}.lg.dash{width:16px;height:0;border-top:1.5px dashed var(--faint)}
.lg.win{width:9px;height:9px;border-radius:50%;background:var(--win)}.lg.ring{width:9px;height:9px;border-radius:50%;border:2px solid var(--loss)}.lg.fitl{width:16px;height:2px;background:var(--accent)}
.lg.ok{width:6px;height:10px;border-radius:2px;background:var(--win);opacity:.7}.lg.brk{width:6px;height:14px;border-radius:2px;background:var(--loss)}
.stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:20px 28px;margin-top:22px;padding-top:20px;border-top:1px solid var(--line)}
.st{display:flex;flex-direction:column;align-items:flex-start;gap:6px;min-width:0}.st dt{font-size:12.5px;color:var(--mut)}
.st dd{font-size:26px;font-weight:500;letter-spacing:-.02em;line-height:1.1}.st dd small{font-size:13px;font-weight:400;color:var(--mut);letter-spacing:0}.st dd.loss{color:var(--loss)}.st dd.txt{font-size:15px;font-weight:500;line-height:1.35;letter-spacing:-.005em}
.st .sub{font-size:12.5px;color:var(--mut)}
.pl li button{display:flex;align-items:center;gap:12px;width:100%;text-align:left;border:0;background:none;padding:12px 0;border-top:1px solid var(--line)}
.pl li:first-child button{border-top:0;padding-top:4px}
.bx{flex:none;width:20px;height:20px;border-radius:6px;border:1.5px solid var(--line-strong);display:grid;place-items:center;color:var(--bg);transition:background .2s,border-color .2s}.bx svg{width:12px;height:12px;opacity:0;transition:opacity .15s}
.pl li button:hover .bx{border-color:var(--ink)}.pl li button.on .bx{background:var(--ink);border-color:var(--ink)}.pl li button.on .bx svg{opacity:1}
.tx{font-size:14px;transition:color .2s}.pl li button.on .tx{color:var(--mut);text-decoration:line-through;text-decoration-color:var(--faint)}
.pf{display:flex;align-items:center;gap:14px;margin-top:6px;padding-top:16px;border-top:1px solid var(--line)}.pf b{font-size:13px;white-space:nowrap}
.bar{flex:1;height:6px;border-radius:9px;background:var(--line);overflow:hidden}.bar i{display:block;height:100%;background:var(--ink);border-radius:9px;transition:width .4s ease,background .3s}.pf.ready b{color:var(--win)}.pf.ready .bar i{background:var(--win)}
.rcols,.rhead{display:grid;grid-template-columns:minmax(0,1fr) 170px 56px 64px 92px 16px;gap:16px;align-items:center}
.rcols{padding:0 8px 10px;font-size:12px;color:var(--mut)}.num{text-align:right;font-variant-numeric:tabular-nums}.num.strong{font-weight:600}.num.loss{color:var(--loss)}
.ri{border-top:1px solid var(--line)}
.rhead{width:100%;border:0;background:none;text-align:left;padding:14px 8px;border-radius:8px;transition:background .2s}.rhead:hover{background:var(--surface-2)}
.rname{font-size:15px;font-weight:500;letter-spacing:-.005em;min-width:0}
.tag{font-style:normal;font-size:11px;font-weight:600;letter-spacing:.02em;padding:2px 8px;border-radius:99px;margin-left:10px;background:var(--accent-soft);color:var(--accent);white-space:nowrap;vertical-align:1px}
.meter{height:6px;border-radius:9px;background:var(--line);overflow:hidden}.meter i{display:block;height:100%;background:var(--ink);border-radius:9px;transition:width .4s ease}.meter i.low{background:var(--loss)}
.chev{color:var(--mut);transition:transform .3s ease}.ri.open .chev{transform:rotate(180deg)}
.rx{display:grid;grid-template-rows:0fr;transition:grid-template-rows .3s ease}.ri.open .rx{grid-template-rows:1fr}
.rx>div{overflow:hidden;min-height:0;visibility:hidden;transition:visibility 0s .3s}.ri.open .rx>div{visibility:visible;transition-delay:0s}
.rxi{padding:6px 8px 22px}
.trail{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:var(--tg,3px);align-items:end;height:34px}.trail i{display:block;border-radius:2px;min-width:1px}
.trail i.ok{height:55%;background:var(--win);opacity:.7}.trail i.brk{height:100%;background:var(--loss)}
.tdates{display:flex;justify-content:space-between;margin-top:6px;font-family:var(--mono);font-size:11px;color:var(--mut)}
.rfoot{display:flex;justify-content:space-between;align-items:center;gap:12px 24px;flex-wrap:wrap;margin-top:16px}.rfoot p{font-size:14px;max-width:60ch;color:var(--mut)}.rfoot p b{color:var(--ink)}
.btn{border:1px solid var(--line-strong);background:var(--surface);color:var(--ink);padding:8px 14px;border-radius:9px;font-size:13px;font-weight:500;transition:border-color .2s,background .2s}.btn:hover{border-color:var(--ink)}
.btn.on{background:var(--accent-soft);border-color:var(--accent);color:var(--accent)}
.qg{display:grid;grid-template-columns:44px minmax(0,1fr) minmax(0,1fr);gap:8px}.qh{font-size:12px;color:var(--mut);padding:0 2px 2px}.qr{font-size:12px;color:var(--mut);align-self:center}
.qc{display:flex;flex-direction:column;gap:4px;min-height:164px;padding:14px;border-radius:10px;min-width:0}
.qn{font-size:13px;font-weight:600}.qc b{margin-top:auto;font-size:40px;line-height:1;font-weight:500;letter-spacing:-.03em}.qm{font-family:var(--mono);font-size:11.5px;color:var(--mut)}.qd{font-size:12.5px;line-height:1.4;color:var(--mut);margin-top:6px;text-wrap:pretty}
.q-earned{background:var(--win-soft)}.q-paid{background:var(--loss-soft)}.q-lucky{background:var(--accent-soft)}.q-fair{background:var(--surface-2);border:1px solid var(--line)}
.ins .in{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px 40px;padding:18px 0;border-top:1px solid var(--line)}
.in h3{font-size:16px;font-weight:600;letter-spacing:-.01em}.in p{margin-top:4px;color:var(--mut);max-width:64ch;text-wrap:pretty}.in p.instead{margin-top:10px;color:var(--ink)}
.in-r{display:flex;flex-direction:column;align-items:flex-end;gap:2px}.in-r .loss{font-size:22px;font-weight:500;letter-spacing:-.02em;color:var(--loss)}.in-r small{font-size:12.5px;color:var(--mut)}
.fr{font-size:20px;font-weight:600;letter-spacing:-.01em;line-height:1.3;max-width:24ch;text-wrap:balance}.fr.mute{font-size:15px;font-weight:400;color:var(--mut);letter-spacing:0;max-width:40ch}
.wk{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;margin-top:22px}.wcol{display:flex;flex-direction:column;gap:6px;align-items:stretch}.wl{font-family:var(--mono);font-size:11px;color:var(--mut);text-align:center}
.wc{height:44px;border-radius:9px;display:grid;place-items:center}.wc.ok{background:var(--win-soft);color:var(--win)}.wc.brk{background:var(--loss-soft);color:var(--loss)}
.runline{margin-top:18px;color:var(--mut)}.runline b{color:var(--ink)}
.hb{display:grid;grid-template-columns:170px minmax(0,1fr) 40px 48px;gap:14px;align-items:center;padding:12px 0;border-top:1px solid var(--line)}.hb:first-child{border-top:0;padding-top:0}
.hn{font-size:14px;font-weight:500;min-width:0}.track{position:relative;height:8px;border-radius:9px;background:var(--line)}.track i{display:block;height:100%;border-radius:9px;background:var(--ink);transition:width .4s ease}.track i.weak{background:var(--accent)}
.track u{position:absolute;top:-3px;width:2px;height:14px;background:var(--faint);border-radius:2px;text-decoration:none}
.hv{font-size:15px;font-weight:600;text-align:right}.hd{font-family:var(--mono);font-size:12px;text-align:right;color:var(--mut)}.hd.up{color:var(--win)}.hd.down{color:var(--loss)}
.note{margin-top:20px;font-family:var(--mono);font-size:12px;color:var(--mut)}
@media (max-width:1000px){.s4,.s5,.s7,.s8{grid-column:span 12}.stats{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:720px){.panel{padding:18px 16px}.rcols{display:none}.rhead{grid-template-columns:minmax(0,1fr) 48px 84px 14px;gap:10px}.c-bar,.c-brk{display:none}
  .in{grid-template-columns:1fr}.in-r{flex-direction:row;align-items:baseline;gap:10px}.hb{grid-template-columns:minmax(0,1fr) 40px 44px;row-gap:8px}.hb .track{grid-column:1/-1;order:3}
  .qg{grid-template-columns:34px minmax(0,1fr) minmax(0,1fr);gap:6px}.qc{padding:10px;min-height:150px}.qc b{font-size:34px}.score b{font-size:48px}.legend .grow{margin-left:0;flex-basis:100%}}
@media (prefers-reduced-motion:reduce){.db *{transition-duration:.01s!important;animation:none!important}}
`;
