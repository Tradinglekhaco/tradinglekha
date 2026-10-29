'use client';

import React, { useState, useMemo, useRef, useLayoutEffect, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { formatCompactNumber } from "@/lib/utils";
import { useExchangeRate, detectTradeCurrency, convertPnl } from "@/lib/exchange-rate";
import { 
  getTradeAccountCategory, 
  getUserProfiles, 
  getAccountName, 
  UserProfileAccount,
  DEFAULT_USER_PROFILES 
} from "@/lib/trade-accounts";
import { RefreshCw } from "lucide-react";
import { motion } from "framer-motion";

/* ---------- small pieces ---------- */
const NoteIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-label="Has journal note">
    <rect x="4.5" y="5" width="15" height="15" rx="3.5" />
    <path d="M8.5 3v4M15.5 3v4M8.5 11.5h7M8.5 15h4.5" />
  </svg>
);

function Equity({ trades, up }: { trades: any[]; up: boolean }) {
  let c = 0;
  const pts = [0, ...trades.map((t) => (c += t.pnl))];
  const lo = Math.min(...pts), hi = Math.max(...pts), span = hi - lo || 1;
  const xy = pts.map((p, i) => [8 + (i / (pts.length - 1 || 1)) * 224, 46 - ((p - lo) / span) * 36]);
  const line = xy.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");
  const col = up ? "#1faa5c" : "#e5484d";
  return (
    <svg viewBox="0 0 240 56" className="tc-eq" role="img" aria-label="Running P&L through the day">
      <path d={`${line} L232 56 L8 56 Z`} fill={col} opacity="0.1" />
      <path d={line} fill="none" stroke={col} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" pathLength="1" className="tc-eq-line" />
      {xy.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={i === xy.length - 1 ? 3.5 : 2} fill={col} />)}
    </svg>
  );
}

/* ---------- formatting ---------- */
const tone = (d: any) => (!d ? "none" : d.pnl > 0 ? "win" : d.pnl < 0 ? "loss" : "even");

function short(v: number, currency: 'USD' | 'INR' = 'USD') {
  const a = Math.abs(v), s = v < 0 ? "-" : "";
  const symbol = currency === 'INR' ? '\u20B9' : '$';
  if (a >= 1000) return `${s}${symbol}${formatCompactNumber(a, currency)}`;
  return `${s}${symbol}${Number.isInteger(a) ? a : a.toFixed(1)}`;
}

const money = (v: number, currency: 'USD' | 'INR' = 'USD') => {
  const symbol = currency === 'INR' ? '\u20B9' : '$';
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  return `${v < 0 ? "-" : v > 0 ? "+" : ""}${symbol}${Math.abs(v).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

const clock = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
const pct = (w: number, n: number) => `${+((w / n) * 100).toFixed(2)}%`;
const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const DOWS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function CalendarClient({ trades, initialAccounts }: { trades: any[]; initialAccounts?: any[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryDate = searchParams.get('date');

  const today = useMemo(() => new Date(), []);
  
  const [ym, setYm] = useState({ y: today.getFullYear(), m: today.getMonth() });
  const [selected, setSelected] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);

  // Dynamic user profile accounts state (synced with user's customized account names)
  const [profiles, setProfiles] = useState<UserProfileAccount[]>(() => {
    const fromStorage = getUserProfiles();
    if (initialAccounts && Array.isArray(initialAccounts) && initialAccounts.length > 0) {
      return fromStorage.map((p, idx) => {
        const matchingDb = initialAccounts[idx];
        return {
          ...p,
          name: p.name !== DEFAULT_USER_PROFILES[idx]?.name ? p.name : (matchingDb?.name || p.name),
        };
      });
    }
    return fromStorage;
  });

  // Listen to live account profile rename events
  useEffect(() => {
    const onProfilesUpdated = () => {
      setProfiles(getUserProfiles());
    };
    window.addEventListener("accountProfilesUpdated", onProfilesUpdated);
    window.addEventListener("accountChanged", onProfilesUpdated);
    return () => {
      window.removeEventListener("accountProfilesUpdated", onProfilesUpdated);
      window.removeEventListener("accountChanged", onProfilesUpdated);
    };
  }, []);

  const [tradeList, setTradeList] = useState<any[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("tradinglekha_trades");
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch {}
    }
    return trades || [];
  });

  // Currency State & Live Exchange Rate
  const [calendarCurrency, setCalendarCurrency] = useState<'USD' | 'INR'>('USD');
  const { rate, loading: rateLoading, lastUpdated, refreshRate } = useExchangeRate();

  // Load and listen to currency changes
  useEffect(() => {
    const cachedCurr = (localStorage.getItem('tradinglekha_currency') || 'USD') as 'USD' | 'INR';
    if (cachedCurr === 'USD' || cachedCurr === 'INR') {
      setCalendarCurrency(cachedCurr);
    }

    const onCurrencyChanged = (e: any) => {
      if (e.detail?.currency && (e.detail.currency === 'USD' || e.detail.currency === 'INR')) {
        setCalendarCurrency(e.detail.currency);
      }
    };

    window.addEventListener('currencyChanged', onCurrencyChanged);
    return () => window.removeEventListener('currencyChanged', onCurrencyChanged);
  }, []);

  const handleCurrencyToggle = (curr: 'USD' | 'INR') => {
    setCalendarCurrency(curr);
    if (typeof window !== 'undefined') {
      localStorage.setItem('tradinglekha_currency', curr);
      window.dispatchEvent(new CustomEvent('currencyChanged', { detail: { currency: curr } }));
    }
  };

  // Synchronize client trades with localStorage cache and live events
  useEffect(() => {
    const cached = localStorage.getItem('tradinglekha_trades');
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setTradeList(parsed);
        }
      } catch {}
    }

    const onTradeSaved = (e: any) => {
      if (e.detail) {
        setTradeList((prev) => {
          const idx = prev.findIndex((t) => t.id === e.detail.id);
          if (idx !== -1) {
            const next = [...prev];
            next[idx] = { ...next[idx], ...e.detail };
            return next;
          }
          return [e.detail, ...prev];
        });
      }
    };

    window.addEventListener('tradeSaved', onTradeSaved);
    window.addEventListener('globalTradeSaved', onTradeSaved);
    return () => {
      window.removeEventListener('tradeSaved', onTradeSaved);
      window.removeEventListener('globalTradeSaved', onTradeSaved);
    };
  }, []);

  // Parse query date
  useEffect(() => {
    if (queryDate) {
      const qd = new Date(queryDate);
      if (!isNaN(qd.getTime())) {
        setYm({ y: qd.getFullYear(), m: qd.getMonth() });
        setSelected(qd.getDate());
      }
    }
  }, [queryDate]);

  const [rect, setRect] = useState({ x: 0, y: 0, w: 0, h: 0, snap: true });
  const [tick, setTick] = useState(0);
  const gridRef = useRef<HTMLDivElement>(null);
  const cells = useRef<(HTMLButtonElement | null)[]>([]);
  const rootRef = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(false);

  useEffect(() => {
    const on = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);

  const toggleFull = () => {
    try {
      if (document.fullscreenElement) document.exitFullscreen();
      else rootRef.current?.requestFullscreen?.();
    } catch (e) { /* the preview frame may block fullscreen */ }
  };
  const wasShown = useRef(false);

  const { y, m } = ym;
  const data = useMemo(() => {
    const out: Record<number, any> = {};
    if (!tradeList) return out;

    tradeList.forEach((t) => {
      const dt = new Date(t.openedAt || t.closedAt);
      if (dt.getFullYear() === y && dt.getMonth() === m) {
        const d = dt.getDate();
        if (!out[d]) {
          out[d] = {
            trades: [],
            pnl: 0,
            wins: 0,
            note: false,
            hasRupeeTrades: false,
            hasUsdTrades: false,
            accountCategories: [],
            accountNames: [],
          };
        }

        const origCurr = detectTradeCurrency(t);
        const rawPnl = Number(
          t.originalPnl !== undefined && t.originalPnl !== null
            ? t.originalPnl
            : (t.realizedPnl !== undefined && t.realizedPnl !== null ? t.realizedPnl : (t.pnl || 0))
        );
        const convPnl = convertPnl(rawPnl, origCurr, calendarCurrency, rate);

        out[d].pnl += convPnl;
        if (convPnl > 0) out[d].wins += 1;
        if (origCurr === 'INR') out[d].hasRupeeTrades = true;
        if (origCurr === 'USD') out[d].hasUsdTrades = true;

        if (t.lessonLearned || t.tradeMetadata || t.psychology || t.notes || t.entryReason) {
          out[d].note = true;
        }

        const accCat = getTradeAccountCategory(t);
        const matchedProf = profiles.find((p) => p.id === accCat);
        const meta = t.tradeMetadata && typeof t.tradeMetadata === "object" ? t.tradeMetadata : {};
        const accountName =
          matchedProf?.name ||
          t.accountName ||
          meta.accountName ||
          t.account?.name ||
          getAccountName(accCat);

        if (!out[d].accountCategories.includes(accCat)) {
          out[d].accountCategories.push(accCat);
        }
        if (!out[d].accountNames.includes(accountName)) {
          out[d].accountNames.push(accountName);
        }

        const source = String(t.source || "").toLowerCase();
        const brokerName = t.brokerName || meta.brokerName || (source.startsWith("broker_") ? source.replace("broker_", "") : null);
        const isBroker = Boolean(t.brokerTradeId) || source.startsWith("broker_") || Boolean(brokerName);
        const isCsv = source === "csv_import" || source === "csv" || Boolean(meta.csvFileName);

        out[d].trades.push({
          id: t.id,
          sym: t.symbol || t.assetClass || 'Unknown',
          side: t.side || 'Long',
          accountCategory: accCat,
          accountName,
          brokerName: brokerName ? brokerName.toUpperCase() : null,
          isBroker,
          isCsv,
          pnl: convPnl,
          origPnl: rawPnl,
          origCurr,
          isConverted: origCurr !== calendarCurrency,
          mins: dt.getHours() * 60 + dt.getMinutes(),
        });
      }
    });

    // Sort daily trades by time
    Object.values(out).forEach((day: any) => {
      day.trades.sort((a: any, b: any) => a.mins - b.mins);
    });

    return out;
  }, [y, m, tradeList, calendarCurrency, rate, profiles]);

  const nDays = new Date(y, m + 1, 0).getDate();
  const offset = new Date(y, m, 1).getDay();
  const total = Math.ceil((offset + nDays) / 7) * 7;
  const dayAt = (i: number) => (i - offset + 1 >= 1 && i - offset + 1 <= nDays ? i - offset + 1 : null);

  const selIdx = selected ? selected + offset - 1 : null;
  const active = hover ?? selIdx;

  useLayoutEffect(() => {
    const el = active != null ? cells.current[active] : null;
    if (!el) { wasShown.current = false; return; }
    setRect({ x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight, snap: !wasShown.current });
    wasShown.current = true;
  }, [active, ym, tick]);

  useEffect(() => {
    if (!gridRef.current || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => setTick((t) => t + 1));
    ro.observe(gridRef.current);
    return () => ro.disconnect();
  }, []);

  const stats = useMemo(() => {
    const list = Object.values(data);
    const ts = list.reduce((s, d) => s + d.trades.length, 0);
    const ws = list.reduce((s, d) => s + d.wins, 0);
    return {
      net: list.reduce((s, d) => s + d.pnl, 0),
      days: list.length,
      green: list.filter((d) => d.pnl > 0).length,
      rate: ts ? (ws / ts) * 100 : 0,
    };
  }, [data]);

  const go = (delta: number) => {
    const d = new Date(y, m + delta, 1);
    setYm({ y: d.getFullYear(), m: d.getMonth() });
    setSelected(null); setHover(null);
  };

  const onKey = (e: React.KeyboardEvent, i: number) => {
    const step = ({"ArrowLeft": -1, "ArrowRight": 1, "ArrowUp": -7, "ArrowDown": 7} as any)[e.key];
    if (!step) return;
    e.preventDefault();
    const next = i + step;
    if (dayAt(next) && cells.current[next]) cells.current[next]?.focus();
  };

  const shownDay = active != null ? dayAt(active) : null;
  const shown = shownDay ? data[shownDay] : null;
  const shownDate = shownDay ? new Date(y, m, shownDay) : null;
  const glowTone = shown ? tone(shown) : "none";
  const isTodayDate = (d: number) => d === today.getDate() && m === today.getMonth() && y === today.getFullYear();

  return (
    <div className="tc-root" ref={rootRef}>
      <style>{css}</style>
      <div className="tc-board">
        <header className="tc-head">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="tc-title">{MONTHS[m]} <span>{y}</span></h1>
            </div>
            <dl className="tc-stats">
              <div><dt>Net P&amp;L</dt><dd className={stats.net >= 0 ? "up" : "down"}>{money(stats.net, calendarCurrency)}</dd></div>
              <div><dt>Win rate</dt><dd>{stats.rate.toFixed(1)}%</dd></div>
              <div><dt>Green days</dt><dd>{stats.green}<i> of {stats.days}</i></dd></div>
            </dl>
          </div>

          <nav className="tc-nav" aria-label="Month">
            {/* Live Exchange Rate Pill */}
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-secondary/80 border border-border text-xs font-mono">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-muted-foreground">1 USD ≈</span>
              <span className="font-bold text-foreground" suppressHydrationWarning>₹{rate.toFixed(2)}</span>
              <button 
                onClick={() => refreshRate()} 
                title={`Live exchange rate (Click to refresh). Last updated: ${lastUpdated || 'just now'}`}
                className="ml-1 p-0.5 rounded text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                aria-label="Refresh live rate"
              >
                <RefreshCw size={12} className={rateLoading ? "animate-spin" : ""} />
              </button>
            </div>

            {/* Currency Switcher */}
            <div className="flex items-center gap-1 bg-secondary p-1 rounded-xl border border-border relative">
              {(["USD", "INR"] as const).map((curr) => {
                const isActive = calendarCurrency === curr;
                return (
                  <button
                    key={curr}
                    type="button"
                    onClick={() => handleCurrencyToggle(curr)}
                    className={`relative px-3 py-1 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                      isActive
                        ? "text-foreground font-bold"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="calendar-currency-pill"
                        className="absolute inset-0 bg-card rounded-lg shadow-xs border border-border/50"
                        transition={{ type: "spring", stiffness: 450, damping: 32 }}
                      />
                    )}
                    <span className="relative z-10">{curr === 'USD' ? '$ USD' : '₹ INR'}</span>
                  </button>
                );
              })}
            </div>

            <button className="tc-today" onClick={() => { setYm({ y: today.getFullYear(), m: today.getMonth() }); setSelected(today.getDate()); }}>Today</button>
            <button className="tc-arrow" onClick={toggleFull} aria-label={full ? "Exit full screen" : "Enter full screen"} title={full ? "Exit full screen" : "Full screen"}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                {full ? <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" /> : <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />}
              </svg>
            </button>
            <button className="tc-arrow" onClick={() => go(-1)} aria-label="Previous month">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 5-7 7 7 7" /></svg>
            </button>
            <button className="tc-arrow" onClick={() => go(1)} aria-label="Next month">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 5 7 7-7 7" /></svg>
            </button>
          </nav>
        </header>

        <div className="tc-body">
          <section className="tc-cal">
            <div className="tc-dows">
              {DOWS.map((d) => <span key={d}>{d}</span>)}
            </div>
            <div
              className="tc-grid"
              ref={gridRef}
              onMouseLeave={() => setHover(null)}
              onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setHover(null); }}
            >
              <div
                className={`tc-glow t-${glowTone}`}
                style={{
                  transform: `translate(${rect.x - 4}px, ${rect.y - 4}px)`,
                  width: rect.w + 8, height: rect.h + 8,
                  opacity: active != null ? 1 : 0,
                  transition: rect.snap ? "opacity .3s" : undefined,
                }}
              />
              {Array.from({ length: total }, (_, i) => {
                const d = dayAt(i);
                const col = i % 7;
                if (!d) return <div key={`b${i}`} className="tc-blank" />;
                const info = data[d];
                const t = tone(info);
                const weekend = col === 0 || col === 6;
                const row = Math.floor(i / 7);
                const style = { animationDelay: `${(row + col) * 26}ms` };
                return (
                  <button
                    key={`${y}-${m}-${d}`}
                    ref={(el) => { cells.current[i] = el; }}
                    className={`tc-cell t-${t}${weekend ? " wk" : ""}${i === hover ? " hot" : ""}${selected === d ? " sel" : ""}${isTodayDate(d) ? " today" : ""}`}
                    style={style}
                    onMouseEnter={() => setHover(i)}
                    onFocus={() => setHover(i)}
                    onKeyDown={(e) => onKey(e, i)}
                    onClick={() => setSelected(selected === d ? null : d)}
                    aria-label={`${MONTHS[m]} ${d}${info ? `, ${money(info.pnl, calendarCurrency)}, ${info.trades.length} trades` : ""}`}
                    aria-pressed={selected === d}
                  >
                    <span className="tc-num">{isTodayDate(d) ? "Today" : d}</span>
                    {info && (
                      <>
                        {info.note && <span className="tc-note"><NoteIcon /></span>}
                        <span className="tc-pnl">{short(info.pnl, calendarCurrency)}</span>
                        <div className="flex items-center justify-end gap-1 mt-0.5">
                          {info.hasRupeeTrades && calendarCurrency === 'USD' && (
                            <span 
                              className="text-[8px] font-mono font-bold px-1 py-0.2 rounded bg-secondary text-muted-foreground border border-border"
                              title="Contains trades originally executed in INR (₹)"
                            >
                              ₹
                            </span>
                          )}
                          {info.hasUsdTrades && calendarCurrency === 'INR' && (
                            <span 
                              className="text-[8px] font-mono font-bold px-1 py-0.2 rounded bg-secondary text-muted-foreground border border-border"
                              title="Contains trades originally executed in USD ($)"
                            >
                              $
                            </span>
                          )}
                          {/* Distinct colored dots for accounts traded on this day */}
                          {info.accountCategories && info.accountCategories.length > 0 && (
                            <div className="flex items-center gap-0.5 shrink-0" title={`Traded in: ${info.accountNames?.join(', ')}`}>
                              {info.accountCategories.map((cat: string, ci: number) => {
                                const isP2 = cat === "profile_2" || cat === "secondary" || cat === "binary";
                                const isP3 = cat === "profile_3" || cat === "additional" || cat === "other";
                                return (
                                  <span
                                    key={ci}
                                    className={`w-1.5 h-1.5 rounded-full ${
                                      isP2 ? "bg-blue-500" : isP3 ? "bg-amber-500" : "bg-emerald-500"
                                    }`}
                                  />
                                );
                              })}
                            </div>
                          )}
                          <span className="tc-meta">{info.trades.length} {info.trades.length === 1 ? "trade" : "trades"}</span>
                        </div>
                        <span className="tc-rate">{pct(info.wins, info.trades.length)}</span>
                      </>
                    )}
                    {!weekend && !(info && info.note) && d <= (y === today.getFullYear() && m === today.getMonth() ? today.getDate() : 99) && (
                      <span className="tc-dot" title="No journal entry" />
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          <aside className="tc-panel" aria-live="polite">
            {!shownDate ? (
              <div className="tc-empty">
                <b>Pick a day</b>
                <p>Hover or select a date to see its trades and how the day moved.</p>
              </div>
            ) : (
              <div className="tc-detail" key={`${y}-${m}-${shownDay}`}>
                <p className="tc-when">{shownDate.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</p>
                {shown ? (
                  <>
                    <p className={`tc-big ${shown.pnl >= 0 ? "up" : "down"}`}>{money(shown.pnl, calendarCurrency)}</p>
                    <p className="tc-sub">{shown.trades.length} {shown.trades.length === 1 ? "trade" : "trades"}, {pct(shown.wins, shown.trades.length)} won</p>

                    {/* Account Breakdown Bar for the selected day */}
                    {(() => {
                      const accGroups = shown.trades.reduce((acc: any, tr: any) => {
                        const key = tr.accountName || "Account";
                        if (!acc[key]) {
                          acc[key] = { name: key, pnl: 0, count: 0, cat: tr.accountCategory };
                        }
                        acc[key].pnl += tr.pnl;
                        acc[key].count += 1;
                        return acc;
                      }, {});
                      const accList = Object.values(accGroups) as any[];
                      return (
                        <div className="flex flex-wrap gap-1.5 mt-2 mb-1">
                          {accList.map((acc: any, idx: number) => {
                            const isP2 = acc.cat === "profile_2" || acc.cat === "secondary" || acc.cat === "binary";
                            const isP3 = acc.cat === "profile_3" || acc.cat === "additional" || acc.cat === "other";
                            return (
                              <div
                                key={idx}
                                className={`flex items-center gap-1.5 text-[10px] font-mono px-2 py-0.5 rounded-md border ${
                                  isP2
                                    ? "bg-blue-500/10 text-blue-500 dark:text-blue-400 border-blue-500/25"
                                    : isP3
                                    ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25"
                                    : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25"
                                }`}
                              >
                                <span className={`w-1.5 h-1.5 rounded-full ${
                                  isP2 ? "bg-blue-500" : isP3 ? "bg-amber-500" : "bg-emerald-500"
                                }`} />
                                <span className="font-semibold text-foreground truncate max-w-[110px]">{acc.name}:</span>
                                <span className={acc.pnl >= 0 ? "text-emerald-500 font-bold" : "text-rose-500 font-bold"}>
                                  {money(acc.pnl, calendarCurrency)}
                                </span>
                                <span className="text-muted-foreground text-[9px]">({acc.count})</span>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })()}

                    <Equity trades={shown.trades} up={shown.pnl >= 0} />
                    <ul className="tc-trades">
                      {shown.trades.map((t: any, i: number) => {
                        const isP2 = t.accountCategory === "profile_2" || t.accountCategory === "secondary" || t.accountCategory === "binary";
                        const isP3 = t.accountCategory === "profile_3" || t.accountCategory === "additional" || t.accountCategory === "other";
                        return (
                          <li 
                            key={i} 
                            style={{ animationDelay: `${60 + i * 45}ms`, cursor: 'pointer', transition: 'background 0.2s', padding: '9px 8px', borderRadius: '8px' }} 
                            onClick={() => router.push(`/dashboard/journal?trade=${t.id}`)} 
                            className="hover:bg-black/5 dark:hover:bg-white/5 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="tm font-mono text-xs text-muted-foreground shrink-0">{clock(t.mins)}</span>
                              <div className="min-w-0 flex flex-col">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="sy truncate font-bold text-foreground text-sm">{t.sym}</span>
                                  <span className="text-[9px] font-mono font-bold px-1 py-0.2 rounded bg-secondary text-muted-foreground border border-border shrink-0">
                                    {t.origCurr}
                                  </span>

                                  {/* User's custom account name badge with color coding */}
                                  <span className={`text-[8.5px] font-bold px-1.5 py-0.2 rounded border font-mono shrink-0 flex items-center gap-1 ${
                                    isP2
                                      ? "bg-blue-500/10 text-blue-500 dark:text-blue-400 border-blue-500/25"
                                      : isP3
                                      ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25"
                                      : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25"
                                  }`}>
                                    <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                      isP2 ? "bg-blue-500" : isP3 ? "bg-amber-500" : "bg-emerald-500"
                                    }`} />
                                    <span className="truncate max-w-[130px]">{t.accountName}</span>
                                  </span>

                                  {/* Connected Broker Indicator Badge */}
                                  {t.isBroker && (
                                    <span className="text-[8px] font-bold px-1.5 py-0.2 rounded bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/25 font-mono shrink-0 flex items-center gap-0.5" title="Direct broker execution">
                                      <span>⚡</span>
                                      <span>{t.brokerName || "BROKER"}</span>
                                    </span>
                                  )}

                                  {/* CSV Import Indicator Badge */}
                                  {t.isCsv && (
                                    <span className="text-[8px] font-bold px-1.5 py-0.2 rounded bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/25 font-mono shrink-0" title="Imported from CSV">
                                      CSV
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-1 mt-0.5">
                                  <span className={`sd ${t.side === "Long" || t.side === "LONG" ? "l" : "s"}`}>{t.side}</span>
                                </div>
                              </div>
                            </div>

                            <div className="flex flex-col items-end shrink-0">
                              <span className={`pl ${t.pnl >= 0 ? "up" : "down"} font-bold text-sm`}>
                                {money(t.pnl, calendarCurrency)}
                              </span>
                              {t.isConverted && (
                                <span className="text-[10px] text-muted-foreground font-mono mt-0.5">
                                  Orig: {t.origCurr === 'INR' ? '₹' : '$'}{Math.abs(t.origPnl).toLocaleString(t.origCurr === 'INR' ? 'en-IN' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </span>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                    <p className="tc-foot">{shown.note ? "Journal entry written" : "No journal entry yet"}</p>
                  </>
                ) : (
                  <p className="tc-sub" style={{ marginTop: 10 }}>
                    {shownDate.getDay() % 6 === 0 ? "Markets were closed." : shownDate > today ? "This day hasn't happened yet." : "You didn't trade this day."}
                  </p>
                )}
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}

/* ---------- styles ---------- */
const css = `
@import url('https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700;800&display=swap');
.tc-root{display:flex;--ink:var(--foreground);--mute:var(--muted-foreground);--line:var(--border);--violet:#ea580c;--up:#10b981;--down:#f43f5e;
  font-family:'Figtree',ui-sans-serif,system-ui,sans-serif;color:var(--ink);background:transparent;width:100%;box-sizing:border-box;font-variant-numeric:tabular-nums}
.dark .tc-root{--ink:var(--foreground);--mute:var(--muted-foreground);--line:var(--border);--violet:#ea580c;--up:#10b981;--down:#f43f5e;background:transparent;color:var(--ink)}
.tc-root *{box-sizing:border-box}
.tc-board{width:100%;flex:1;display:flex;flex-direction:column;background:var(--card);border:1px solid var(--border);border-radius:28px;padding:16px clamp(16px,2.6vw,32px) clamp(16px,2.6vw,32px)}
.dark .tc-board{background:radial-gradient(ellipse at 50% 0%, rgba(30, 41, 59, 0.4) 0%, rgba(18, 18, 22, 0.95) 85%), var(--card);border:1px solid rgba(255, 255, 255, 0.08);box-shadow:0 20px 45px -15px rgba(0, 0, 0, 0.7), inset 0 1px 1px rgba(255, 255, 255, 0.06)}
.tc-head{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;flex-wrap:wrap;margin-bottom:24px}
.tc-title{margin:0;font-size:clamp(28px,4vw,36px);font-weight:800;letter-spacing:-.03em;line-height:1.05}
.tc-title span{color:var(--mute);font-weight:700}
.tc-stats{display:flex;gap:28px;margin:8px 0 0;flex-wrap:wrap}
.tc-stats div{display:flex;flex-direction:column;gap:2px}
.tc-stats dt{font-size:12.5px;color:var(--mute);font-weight:500}
.tc-stats dd{margin:0;font-size:17px;font-weight:700}
.tc-stats dd i{font-style:normal;color:var(--mute);font-weight:500;font-size:14px}
.up{color:var(--up)}.down{color:var(--down)}
.tc-nav{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.tc-arrow,.tc-today{border:1px solid var(--line);background:transparent;color:var(--ink);cursor:pointer;font:inherit;transition:transform .18s cubic-bezier(.3,1.5,.5,1),background .18s,border-color .18s,color .18s}
.tc-arrow{width:38px;height:38px;border-radius:12px;display:grid;place-items:center}
.tc-today{height:38px;padding:0 16px;border-radius:12px;font-weight:600;font-size:14px}
.tc-arrow:hover,.tc-today:hover{background:var(--primary);color:var(--primary-foreground);border-color:var(--primary)}
.tc-arrow:active,.tc-today:active{transform:scale(.92)}
.tc-arrow:first-of-type:hover svg{animation:nudgeL .35s}.tc-arrow:last-of-type:hover svg{animation:nudgeR .35s}
@keyframes nudgeL{50%{transform:translateX(-3px)}}@keyframes nudgeR{50%{transform:translateX(3px)}}
.tc-body{flex:1;display:grid;grid-template-columns:minmax(0,1fr) clamp(280px,24vw,360px);gap:clamp(18px,2vw,32px);align-items:start}
.tc-cal{display:flex;flex-direction:column;min-width:0;align-self:start;width:100%;border-radius:24px;padding:6px;transition:background .3s}
.dark .tc-cal{background:linear-gradient(180deg, rgba(255, 255, 255, 0.025) 0%, rgba(255, 255, 255, 0.01) 100%);border:1px solid rgba(255, 255, 255, 0.06);box-shadow:inset 0 1px 1px rgba(255, 255, 255, 0.04);padding:14px}
.tc-dows,.tc-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:8px}
.tc-grid{position:relative;grid-auto-rows:112px}
.tc-dows{margin-bottom:8px}.tc-dows span{font-size:12.5px;font-weight:600;color:var(--mute);text-align:right;padding-right:10px}
.tc-cell>.tc-num{margin-bottom:4px}
.tc-cell{--bg:#f4efe6;--bd:rgba(45,36,31,0.15);position:relative;z-index:1;min-height:112px;border-radius:16px;container-type:inline-size;border:1.5px solid var(--bd);background:var(--bg);padding:9px 11px;display:flex;flex-direction:column;align-items:flex-end;text-align:right;font:inherit;color:var(--ink);cursor:pointer;
  transition:transform .35s cubic-bezier(.2,.8,.2,1),filter .45s ease,opacity .45s ease,border-color .3s,box-shadow .3s,background .3s;animation:cellIn .5s cubic-bezier(.2,.8,.2,1) backwards}
.dark .tc-cell{--bg:linear-gradient(145deg, rgba(39, 39, 44, 0.6) 0%, rgba(24, 24, 27, 0.72) 100%);--bd:rgba(255, 255, 255, 0.09);box-shadow:inset 0 1px 1px rgba(255, 255, 255, 0.06)}
.dark .tc-cell:hover:not(.wk){--bg:linear-gradient(145deg, rgba(63, 63, 70, 0.75) 0%, rgba(39, 39, 42, 0.85) 100%);--bd:rgba(255, 255, 255, 0.2)}
.tc-cell.wk{cursor:default}
.tc-cell.t-win{--bg:#d3f5e0;--bd:#a4e3bd;box-shadow:0 3px 12px rgba(16, 185, 129, 0.12)}
.tc-cell.t-loss{--bg:#ffdcde;--bd:#f6adb3;box-shadow:0 3px 12px rgba(244, 63, 94, 0.12)}
.tc-cell.t-even{--bg:#dfe4ff;--bd:#b4bff6;box-shadow:0 3px 12px rgba(99, 102, 241, 0.12)}
.dark .tc-cell.t-win{--bg:linear-gradient(145deg, rgba(16, 185, 129, 0.28) 0%, rgba(5, 150, 105, 0.16) 100%);--bd:rgba(52, 211, 153, 0.55);box-shadow:0 6px 24px -2px rgba(16, 185, 129, 0.32), inset 0 1px 2px rgba(255, 255, 255, 0.22)}
.dark .tc-cell.t-win:hover{--bg:linear-gradient(145deg, rgba(16, 185, 129, 0.38) 0%, rgba(5, 150, 105, 0.24) 100%);--bd:rgba(52, 211, 153, 0.8);box-shadow:0 8px 32px -2px rgba(16, 185, 129, 0.48), inset 0 1px 2px rgba(255, 255, 255, 0.35)}
.dark .tc-cell.t-loss{--bg:linear-gradient(145deg, rgba(244, 63, 94, 0.28) 0%, rgba(225, 29, 72, 0.16) 100%);--bd:rgba(251, 113, 133, 0.55);box-shadow:0 6px 24px -2px rgba(244, 63, 94, 0.32), inset 0 1px 2px rgba(255, 255, 255, 0.22)}
.dark .tc-cell.t-loss:hover{--bg:linear-gradient(145deg, rgba(244, 63, 94, 0.38) 0%, rgba(225, 29, 72, 0.24) 100%);--bd:rgba(251, 113, 133, 0.8);box-shadow:0 8px 32px -2px rgba(244, 63, 94, 0.48), inset 0 1px 2px rgba(255, 255, 255, 0.35)}
.dark .tc-cell.t-even{--bg:linear-gradient(145deg, rgba(99, 102, 241, 0.28) 0%, rgba(79, 70, 229, 0.16) 100%);--bd:rgba(129, 140, 248, 0.55);box-shadow:0 6px 24px -2px rgba(99, 102, 241, 0.32), inset 0 1px 2px rgba(255, 255, 255, 0.22)}
.tc-cell.hot{transform:scale(1.03);z-index:2}
.tc-cell:active{transform:scale(.97)}
.tc-cell:focus-visible{outline:2px solid var(--violet);outline-offset:3px}
.tc-cell.today .tc-num{background:var(--primary);color:var(--primary-foreground);border-radius:99px;padding:1px 7px;margin:-1px -4px 0 0}
.tc-cell.sel .tc-num{background:var(--violet);color:#fff;border-radius:99px;padding:1px 7px;margin:-1px -4px 0 0}
.tc-num{font-size:clamp(12.5px,9cqw,15px);font-weight:600;color:#55527a;line-height:1.4}
.dark .tc-num{color:rgba(255, 255, 255, 0.75)}
.dark .tc-cell.t-win .tc-num{color:#d1fae5}
.dark .tc-cell.t-loss .tc-num{color:#ffe4e6}
.dark .tc-cell.t-even .tc-num{color:#e0e7ff}
.tc-pnl{margin-top:auto;font-size:clamp(14px,17cqw,28px);font-weight:800;letter-spacing:-.02em;line-height:1.1;white-space:nowrap}
.dark .tc-cell.t-win .tc-pnl{color:#4ade80;text-shadow:0 0 14px rgba(74, 222, 128, 0.38)}
.dark .tc-cell.t-loss .tc-pnl{color:#fb7185;text-shadow:0 0 14px rgba(251, 113, 133, 0.38)}
.dark .tc-cell.t-even .tc-pnl{color:#818cf8;text-shadow:0 0 14px rgba(129, 140, 248, 0.38)}
.tc-meta,.tc-rate{font-size:clamp(11px,8cqw,13.5px);white-space:nowrap;line-height:1.3;color:#5c5983}.tc-rate{color:#6574d9;font-weight:500}
.dark .tc-meta{color:var(--mute)}.dark .tc-rate{color:#818cf8}
.dark .tc-cell.t-win .tc-meta{color:#a7f3d0}.dark .tc-cell.t-win .tc-rate{color:#6ee7b7;font-weight:600}
.dark .tc-cell.t-loss .tc-meta{color:#fecdd3}.dark .tc-cell.t-loss .tc-rate{color:#fda4af;font-weight:600}
.dark .tc-cell.t-even .tc-meta{color:#c7d2fe}.dark .tc-cell.t-even .tc-rate{color:#a5b4fc;font-weight:600}
.tc-meta{margin-top:2px}
.tc-note{position:absolute;left:11px;top:9px;color:#3b3866;transition:transform .3s cubic-bezier(.3,1.6,.5,1)}
.dark .tc-note{color:var(--mute)}
.dark .tc-cell.t-win .tc-note{color:#4ade80}
.dark .tc-cell.t-loss .tc-note{color:#fb7185}
.dark .tc-cell.t-even .tc-note{color:#818cf8}
.tc-cell.hot .tc-note{transform:rotate(-10deg) scale(1.15)}
.tc-dot{position:absolute;left:12px;bottom:11px;width:6px;height:6px;border-radius:99px;background:#ff5a5f}
.tc-glow{position:absolute;left:0;top:0;z-index:0;pointer-events:none;border-radius:20px;filter:blur(14px);background:#8e8aa8;
  transition:transform .55s cubic-bezier(.16,1,.3,1),width .55s cubic-bezier(.16,1,.3,1),height .55s cubic-bezier(.16,1,.3,1),opacity .3s,background-color .45s}
.tc-glow.t-win{background:#2fc778}.tc-glow.t-loss{background:#ff5f6d}.tc-glow.t-even{background:#6d80f5}
@keyframes cellIn{from{opacity:0;transform:translateY(8px) scale(.95)}}
.tc-panel{position:sticky;top:20px;align-self:start;min-height:360px;max-height:620px;display:flex;flex-direction:column;border-radius:20px;background:var(--card);border:1px solid var(--line);padding:22px;box-sizing:border-box}
.dark .tc-panel{background:linear-gradient(180deg, rgba(255, 255, 255, 0.04) 0%, rgba(255, 255, 255, 0.015) 100%);border:1px solid rgba(255, 255, 255, 0.08);box-shadow:0 12px 30px -10px rgba(0, 0, 0, 0.5), inset 0 1px 1px rgba(255, 255, 255, 0.05);backdrop-filter:blur(12px)}
.tc-empty b{font-size:16px}.tc-empty p{margin:8px 0 0;color:var(--mute);font-size:14px;line-height:1.5;max-width:30ch}
.tc-detail{display:flex;flex-direction:column;min-height:0;flex:1;animation:fadeIn .28s ease}
@keyframes fadeIn{from{opacity:0;transform:translateY(5px)}}
.tc-when{margin:0;font-size:13.5px;font-weight:600;color:var(--mute);flex-shrink:0}
.tc-big{margin:6px 0 0;font-size:34px;font-weight:800;letter-spacing:-.03em;line-height:1;flex-shrink:0}
.tc-sub{margin:8px 0 0;font-size:14px;color:var(--mute);flex-shrink:0}
.tc-eq{width:100%;height:56px;margin:14px 0 6px;overflow:visible;flex-shrink:0}
.tc-eq-line{stroke-dasharray:1;stroke-dashoffset:1;animation:draw .7s .1s ease forwards}
@keyframes draw{to{stroke-dashoffset:0}}
.tc-trades{list-style:none;margin:8px 0 0;padding:0 4px 0 0;flex:1;min-height:0;max-height:320px;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:var(--line) transparent}
.tc-trades::-webkit-scrollbar{width:5px}
.tc-trades::-webkit-scrollbar-track{background:transparent}
.tc-trades::-webkit-scrollbar-thumb{background:var(--line);border-radius:99px}
.tc-trades::-webkit-scrollbar-thumb:hover{background:var(--mute)}
.tc-trades li{border-top:1px solid var(--line);animation:fadeIn .3s ease backwards}
.tm{color:var(--mute)}.sy{font-weight:700}
.sd{font-size:11.5px;font-weight:600;padding:2px 8px;border-radius:99px}.sd.l{background:#dcf5e6;color:#12783f}.sd.s{background:#ffe3e5;color:#b32a35}
.dark .sd.l{background:rgba(16, 185, 129, 0.22);color:#4ade80;border:1px solid rgba(52, 211, 153, 0.35)}
.dark .sd.s{background:rgba(244, 63, 94, 0.22);color:#fb7185;border:1px solid rgba(251, 113, 133, 0.35)}
.pl{font-weight:700;text-align:right}
.tc-foot{margin:14px 0 0;font-size:12.5px;color:var(--mute);flex-shrink:0}
@media (max-width:900px){.tc-body{grid-template-columns:1fr;align-items:stretch}.tc-panel{position:static;min-height:0;max-height:none}.tc-grid{grid-auto-rows:86px}.tc-trades{max-height:280px}}
@media (max-width:560px){.tc-grid{grid-auto-rows:60px;gap:5px}.tc-cell{min-height:60px;padding:6px}.tc-meta,.tc-rate,.tc-note{display:none}.tc-dows{gap:5px}.tc-pnl{font-size:13px}}
@media (prefers-reduced-motion:reduce){.tc-root *{animation:none!important;transition-duration:.01s!important}}
`;
