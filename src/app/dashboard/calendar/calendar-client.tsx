'use client';

import React, { useState, useMemo, useRef, useLayoutEffect, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import { formatCompactNumber } from "@/lib/utils";
import { useExchangeRate, detectTradeCurrency, convertPnl, getTradeFxRate } from "@/lib/exchange-rate";
import { 
  getTradeAccountCategory, 
  getUserProfiles, 
  syncUserProfilesFromApi,
  getAccountName, 
  UserProfileAccount,
  DEFAULT_USER_PROFILES,
  filterTradesByAccount,
} from "@/lib/trade-accounts";
import { RefreshCw } from "lucide-react";
import { motion } from "framer-motion";
const LogTradeModal = dynamic(
  () => import("@/components/log-trade-modal").then((m) => m.LogTradeModal),
  { ssr: false }
);
import { 
  dedupedFetch, 
  reconcileTrades, 
  getTradesFromMemory, 
  setTradesInMemory,
  hasUserChangePending,
  clearUserChangePending,
  isPageDataStale,
  markPageDataSynced,
  DB_SYNC_INTERVAL_MS,
  getStoredTrades,
  setStoredTrades,
} from "@/lib/client-cache";
import { getCurrencyBreakdown, getActiveCurrency, setActiveCurrency, syncDominantCurrency } from "@/lib/currency";
import { MobileBottomSheet } from "@/components/mobile/mobile-bottom-sheet";
import { playSound } from "@/lib/sound";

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
  const a = Math.abs(v);
  const s = v < 0 ? "-" : "";
  const symbol = currency === 'INR' ? '\u20B9' : '$';

  if (currency === 'USD') {
    if (a >= 1000000) {
      const m = a / 1000000;
      return `${s}${symbol}${m >= 10 ? Math.round(m) : m.toFixed(1)}M`;
    }
    if (a >= 100000) {
      // 100,000 to 999,999: integers only (e.g. $600K, $100K) so it fits into day blocks without overflowing
      return `${s}${symbol}${Math.round(a / 1000)}K`;
    }
    if (a >= 10000) {
      // 10,000 to 99,999: integers only (e.g. $12K, $50K)
      return `${s}${symbol}${Math.round(a / 1000)}K`;
    }
    if (a >= 1000) {
      // 1,000 to 9,999: e.g. $1.5K or $2K
      const k = a / 1000;
      return `${s}${symbol}${k % 1 === 0 ? k : k.toFixed(1)}K`;
    }
    return `${s}${symbol}${Math.round(a)}`;
  } else {
    // INR formatting
    if (a >= 10000000) {
      const cr = a / 10000000;
      return `${s}${symbol}${cr >= 10 ? Math.round(cr) : cr.toFixed(1)}Cr`;
    }
    if (a >= 100000) {
      const l = a / 100000;
      return `${s}${symbol}${l >= 10 ? Math.round(l) : l.toFixed(1)}L`;
    }
    if (a >= 1000) {
      const k = a / 1000;
      return `${s}${symbol}${k % 1 === 0 ? k : k.toFixed(1)}K`;
    }
    return `${s}${symbol}${Math.round(a)}`;
  }
}

const money = (v: number, currency: 'USD' | 'INR' = 'USD') => {
  const symbol = currency === 'INR' ? '\u20B9' : '$';
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  return `${v < 0 ? "-" : v > 0 ? "+" : ""}${symbol}${Math.abs(v).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

const clock = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
const pct = (w: number, n: number) => n > 0 ? `${+((w / n) * 100).toFixed(2)}%` : "0%";
const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const DOWS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

interface CalendarDayCellProps {
  d: number;
  i: number;
  info: any;
  t: string;
  weekend: boolean;
  isHot: boolean;
  isSelected: boolean;
  isToday: boolean;
  calendarCurrency: "USD" | "INR";
  monthName: string;
  style: React.CSSProperties;
  cellRef: (el: HTMLButtonElement | null) => void;
  onMouseEnter: () => void;
  onFocus: () => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
  onClick: () => void;
  showDot: boolean;
  dotTitle?: string;
}

const CalendarDayCell = React.memo(function CalendarDayCell({
  d,
  info,
  t,
  weekend,
  isHot,
  isSelected,
  isToday,
  calendarCurrency,
  monthName,
  style,
  cellRef,
  onMouseEnter,
  onFocus,
  onKeyDown,
  onClick,
  showDot,
  dotTitle = "No journal entry",
}: CalendarDayCellProps) {
  return (
    <button
      ref={cellRef}
      className={`tc-cell t-${t}${weekend ? " wk" : ""}${isHot ? " hot" : ""}${isSelected ? " sel" : ""}${isToday ? " today" : ""}`}
      style={style}
      onMouseEnter={onMouseEnter}
      onFocus={onFocus}
      onKeyDown={onKeyDown}
      onClick={onClick}
      aria-label={`${monthName} ${d}${info ? `, ${money(info.pnl, calendarCurrency)}, ${info.trades.length} trades` : ""}`}
      aria-pressed={isSelected}
    >
      <span className="tc-num">{isToday ? "Today" : d}</span>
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
                  const primaryDotColor = t === "loss" ? "bg-rose-500" : "bg-emerald-500";
                  return (
                    <span
                      key={ci}
                      className={`w-1.5 h-1.5 rounded-full ${
                        isP2 ? "bg-blue-500" : isP3 ? "bg-amber-500" : primaryDotColor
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
      {showDot && (
        <span className="tc-dot" title={dotTitle} />
      )}
    </button>
  );
});

function parseCalendarDateParts(dateVal: any): { year: number; month: number; day: number } | null {
  if (!dateVal) return null;
  if (typeof dateVal === "string") {
    // Only use literal YYYY-MM-DD for date-only strings (no time/timezone component)
    const dateOnlyMatch = dateVal.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (dateOnlyMatch) {
      return {
        year: parseInt(dateOnlyMatch[1], 10),
        month: parseInt(dateOnlyMatch[2], 10) - 1,
        day: parseInt(dateOnlyMatch[3], 10),
      };
    }
  }
  const dt = new Date(dateVal);
  if (isNaN(dt.getTime())) return null;
  return {
    year: dt.getFullYear(),
    month: dt.getMonth(),
    day: dt.getDate(),
  };
}

export function CalendarClient({
  trades = [],
  initialAccounts,
  demoMode = false,
}: {
  trades?: any[];
  initialAccounts?: any[];
  demoMode?: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryDate = searchParams.get('date');

  const today = useMemo(() => new Date(), []);
  
  const [ym, setYm] = useState({ y: today.getFullYear(), m: today.getMonth() });
  const [selected, setSelected] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [isLogTradeOpen, setIsLogTradeOpen] = useState(false);

  // Dynamic user profile accounts state (synced with user's customized account names)
  const [profiles, setProfiles] = useState<UserProfileAccount[]>(() => {
    if (initialAccounts && Array.isArray(initialAccounts) && initialAccounts.length > 0) {
      return DEFAULT_USER_PROFILES.map((p, idx) => ({
        ...p,
        name: initialAccounts[idx]?.name || p.name,
      }));
    }
    return DEFAULT_USER_PROFILES;
  });

  // Listen to live account profile rename events & sync from DB
  useEffect(() => {
    if (demoMode) return;
    setProfiles(getUserProfiles());
    syncUserProfilesFromApi().then((profs) => {
      if (Array.isArray(profs) && profs.length > 0) {
        setProfiles(profs);
      }
    });

    const onProfilesUpdated = () => {
      setProfiles(getUserProfiles());
    };
    window.addEventListener("accountProfilesUpdated", onProfilesUpdated);
    window.addEventListener("accountChanged", onProfilesUpdated);
    return () => {
      window.removeEventListener("accountProfilesUpdated", onProfilesUpdated);
      window.removeEventListener("accountChanged", onProfilesUpdated);
    };
  }, [demoMode]);

  const [tradeList, setTradeList] = useState<any[]>(trades || []);
  const [activeAccountId, setActiveAccountId] = useState<string>("profile_1");

  // Listen to active account change
  useEffect(() => {
    if (demoMode) {
      setActiveAccountId("profile_1");
      return;
    }
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("tradinglekha_active_account");
      if (stored) setActiveAccountId(stored);
    }
    const onAccountChanged = (e: any) => {
      const newAcc = e?.detail?.id || localStorage.getItem("tradinglekha_active_account") || "profile_1";
      setActiveAccountId(newAcc);
    };
    window.addEventListener("accountChanged", onAccountChanged);
    return () => window.removeEventListener("accountChanged", onAccountChanged);
  }, [demoMode]);

  // Filter trades strictly for the selected active account with deduplication protection
  const filteredTrades = useMemo(() => {
    // 1. Defensively deduplicate trades by unique id
    const seenIds = new Set<string>();
    const uniqueTrades = tradeList.filter((t) => {
      if (!t || !t.id) return false;
      if (seenIds.has(t.id)) return false;
      seenIds.add(t.id);
      return true;
    });

    const dbTrades = uniqueTrades.filter((t) => !t.id?.startsWith("temp-"));
    const dedupedList = uniqueTrades.filter((t) => {
      if (!t.id?.startsWith("temp-")) return true;
      // Suppress optimistic temp trade if matching confirmed DB trade is already present
      const hasDbMatch = dbTrades.some((dbT) => {
        if (t.brokerTradeId && dbT.brokerTradeId) {
          const t1 = String(t.brokerTradeId).trim().replace(/^[#\s]+/, "").toLowerCase();
          const t2 = String(dbT.brokerTradeId).trim().replace(/^[#\s]+/, "").toLowerCase();
          if (t1.length > 0 && t1 === t2) return true;
        }
        const sameSym = (t.symbol || "").toUpperCase().trim() === (dbT.symbol || "").toUpperCase().trim();
        const sameSide = (t.side || "LONG").toUpperCase() === (dbT.side || "LONG").toUpperCase();
        if (!sameSym || !sameSide) return false;
        const tTime = t.openedAt || t.entryTime ? new Date(t.openedAt || t.entryTime).getTime() : 0;
        const dbTime = dbT.openedAt || dbT.entryTime ? new Date(dbT.openedAt || dbT.entryTime).getTime() : 0;
        if (tTime > 0 && dbTime > 0 && Math.abs(tTime - dbTime) < 5 * 60 * 1000) return true;
        const tPrice = Number(t.entryPrice || 0);
        const dbPrice = Number(dbT.entryPrice || 0);
        return tPrice > 0 && dbPrice > 0 && Math.abs(tPrice - dbPrice) < Math.max(0.05, tPrice * 0.005);
      });
      return !hasDbMatch;
    });

    return filterTradesByAccount(dedupedList, activeAccountId);
  }, [tradeList, activeAccountId]);

  const activeProfileName = useMemo(() => {
    const match = profiles.find((p) => p.id === activeAccountId);
    return match?.name || (activeAccountId === "profile_2" ? "Secondary Account" : activeAccountId === "profile_3" ? "Additional Account" : "Primary Account");
  }, [profiles, activeAccountId]);

  // Currency State & Live Exchange Rate
  const [calendarCurrency, setCalendarCurrency] = useState<'USD' | 'INR'>('USD');
  const { rate, loading: rateLoading, lastUpdated, refreshRate } = useExchangeRate();
  const { orderedCurrencies } = useMemo(() => getCurrencyBreakdown(filteredTrades), [filteredTrades]);

  // Load and listen to currency changes & cache
  useEffect(() => {
    if (demoMode) return;
    const memTrades = getTradesFromMemory();
    if (memTrades && memTrades.length > 0) {
      setTradeList(memTrades);
    } else {
      const cached = getStoredTrades();
      if (cached && cached.length > 0) {
        setTradeList(cached);
        setTradesInMemory(cached);
      }
    }

    const activeCurr = getActiveCurrency();
    setCalendarCurrency(activeCurr);

    const onCurrencyChanged = (e: any) => {
      if (e.detail?.currency && (e.detail.currency === 'USD' || e.detail.currency === 'INR')) {
        setCalendarCurrency(e.detail.currency);
      }
    };

    window.addEventListener('currencyChanged', onCurrencyChanged);
    return () => window.removeEventListener('currencyChanged', onCurrencyChanged);
  }, []);

  const handleCurrencyToggle = (curr: 'USD' | 'INR') => {
    playSound("toggle");
    setCalendarCurrency(curr);
    if (!demoMode) {
      setActiveCurrency(curr, true);
    }
  };

  const lastFetchedRef = useRef<number>(Date.now());
  const AUTO_REFRESH_INTERVAL = DB_SYNC_INTERVAL_MS; // 2 minutes (120,000ms) background sync

  // Synchronize client trades with localStorage cache, background dedupedFetch, and live events
  useEffect(() => {
    if (demoMode) return;
    const cached = getStoredTrades();
    if (cached && cached.length > 0) {
      setTradeList(cached);
    }

    async function syncTrades() {
      lastFetchedRef.current = Date.now();
      const isStale = isPageDataStale("calendar");
      try {
        const data = await dedupedFetch<any[]>('/api/trades', { 
          tags: ["trades"],
          forceRefresh: isStale,
          cacheTtlMs: DB_SYNC_INTERVAL_MS,
        });
        if (Array.isArray(data)) {
          clearUserChangePending();
          markPageDataSynced("calendar");
          setTradeList((current) => {
            const { items, changed } = reconcileTrades(current, data);
            if (!changed && !isStale) return current;
            setStoredTrades(items);
            return items;
          });
        }
      } catch (err) {
        console.error("Failed to sync calendar trades", err);
      }
    }
    syncTrades();

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        const timeSince = Date.now() - lastFetchedRef.current;
        if (hasUserChangePending() || isPageDataStale("calendar") || timeSince >= AUTO_REFRESH_INTERVAL) {
          syncTrades();
        }
      }
    };

    // 2-Minute Smart Auto-Refresh: Only queries DB if user changes occurred or cache expired
    const autoRefreshTimer = setInterval(() => {
      const timeSince = Date.now() - lastFetchedRef.current;
      if (hasUserChangePending() || isPageDataStale("calendar") || timeSince >= AUTO_REFRESH_INTERVAL) {
        syncTrades();
      }
    }, AUTO_REFRESH_INTERVAL);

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

    const onTradeDeleted = (e: any) => {
      const delId = e?.detail?.id;
      if (delId) {
        setTradeList((prev) => {
          const next = prev.filter((t) => t.id !== delId);
          try {
            setStoredTrades(next);
          } catch {}
          return next;
        });
      }
    };

    const onTradesBatchDeleted = (e: any) => {
      const ids = e?.detail?.ids;
      if (Array.isArray(ids) && ids.length > 0) {
        const idSet = new Set(ids);
        setTradeList((prev) => {
          const next = prev.filter((t) => !idSet.has(t.id));
          try {
            setStoredTrades(next);
          } catch {}
          return next;
        });
      }
    };

    const onTradesBatchMoved = (e: any) => {
      const { ids, targetCategory, targetAccountName } = e?.detail || {};
      if (Array.isArray(ids) && ids.length > 0 && targetCategory) {
        const idSet = new Set(ids);
        setTradeList((prev) => {
          const next = prev.map((t) => {
            if (!idSet.has(t.id)) return t;
            const accName = targetAccountName || t.accountName || targetCategory;
            return {
              ...t,
              accountCategory: targetCategory,
              accountCategorySlot: targetCategory,
              accountId: targetCategory,
              accountName: accName,
              account: { id: targetCategory, name: accName },
              tradeMetadata: {
                ...(typeof t.tradeMetadata === "object" && t.tradeMetadata !== null ? t.tradeMetadata : {}),
                accountCategory: targetCategory,
                accountId: targetCategory,
                accountName: accName,
              },
            };
          });
          try {
            setStoredTrades(next);
          } catch {}
          return next;
        });
      }
    };

    const onTradesBatchLogged = (e: any) => {
      if (e?.detail?.trades && Array.isArray(e.detail.trades)) {
        setTradeList((prev) => {
          const existingIds = new Set(prev.map((t: any) => t.id));
          const newItems = e.detail.trades.filter((t: any) => !existingIds.has(t.id));
          const combined = [...newItems, ...prev];
          try {
            setStoredTrades(combined);
          } catch {}
          return combined;
        });
      }
    };

    const onTradesBatchConfirmed = (e: any) => {
      const { tempIds, confirmedTrades } = e?.detail || {};
      if (Array.isArray(tempIds)) {
        const tempSet = new Set(tempIds);
        setTradeList((prev) => {
          const withoutTemp = prev.filter((t) => !tempSet.has(t.id));
          const confirmedIds = new Set((confirmedTrades || []).map((c: any) => c.id));
          const preserved = withoutTemp.filter((t) => !confirmedIds.has(t.id));
          const combined = [...(confirmedTrades || []), ...preserved];
          try {
            setStoredTrades(combined);
          } catch {}
          return combined;
        });
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('tradeSaved', onTradeSaved);
    window.addEventListener('globalTradeSaved', onTradeSaved);
    window.addEventListener('tradeDeleted', onTradeDeleted);
    window.addEventListener('tradesBatchDeleted', onTradesBatchDeleted);
    window.addEventListener('tradesBatchMoved', onTradesBatchMoved);
    window.addEventListener('tradesBatchLogged', onTradesBatchLogged);
    window.addEventListener('tradesBatchConfirmed', onTradesBatchConfirmed);
    return () => {
      clearInterval(autoRefreshTimer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('tradeSaved', onTradeSaved);
      window.removeEventListener('globalTradeSaved', onTradeSaved);
      window.removeEventListener('tradeDeleted', onTradeDeleted);
      window.removeEventListener('tradesBatchDeleted', onTradesBatchDeleted);
      window.removeEventListener('tradesBatchMoved', onTradesBatchMoved);
      window.removeEventListener('tradesBatchLogged', onTradesBatchLogged);
      window.removeEventListener('tradesBatchConfirmed', onTradesBatchConfirmed);
    };
  }, []);

  // Parse query date
  useEffect(() => {
    if (queryDate) {
      const parts = parseCalendarDateParts(queryDate);
      if (parts) {
        setYm({ y: parts.year, m: parts.month });
        setSelected(parts.day);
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
    if (!filteredTrades) return out;

    filteredTrades.forEach((t) => {
      const parts = parseCalendarDateParts(t.closedAt || t.exitTime || t.entryTime || t.openedAt || t.createdAt);
      if (parts && parts.year === y && parts.month === m) {
        const d = parts.day;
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
        const convPnl = convertPnl(rawPnl, origCurr, calendarCurrency, getTradeFxRate(t, rate));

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

        const tradeDate = new Date(t.closedAt || t.exitTime || t.entryTime || t.openedAt || t.createdAt || 0);
        const tradeMinutes = !isNaN(tradeDate.getTime()) ? tradeDate.getHours() * 60 + tradeDate.getMinutes() : 0;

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
          mins: tradeMinutes,
        });
      }
    });

    // Sort daily trades by time
    Object.values(out).forEach((day: any) => {
      day.trades.sort((a: any, b: any) => a.mins - b.mins);
    });

    return out;
  }, [y, m, filteredTrades, calendarCurrency, rate, profiles]);

  const nDays = new Date(y, m + 1, 0).getDate();
  const offset = new Date(y, m, 1).getDay();
  const total = Math.ceil((offset + nDays) / 7) * 7;
  const dayAt = (i: number) => (i - offset + 1 >= 1 && i - offset + 1 <= nDays ? i - offset + 1 : null);

  const selIdx = selected ? selected + offset - 1 : null;
  const active = selected != null ? selIdx : hover;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && selected != null) {
        setSelected(null);
        setHover(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selected]);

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
            <div className="flex items-center gap-2.5">
              <h1 className="tc-title">{MONTHS[m]} <span>{y}</span></h1>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 shrink-0">
                {activeProfileName}
              </span>
            </div>
            <dl className="tc-stats">
              <div><dt>Net P&amp;L</dt><dd className={stats.net >= 0 ? "up" : "down"}>{money(stats.net, calendarCurrency)}</dd></div>
              <div><dt>Win rate</dt><dd>{stats.rate.toFixed(1)}%</dd></div>
              <div><dt>Green days</dt><dd>{stats.green}<i> of {stats.days}</i></dd></div>
            </dl>
          </div>

          <nav className="tc-nav" aria-label="Month">
            {/* Symbol-only Currency Switcher ($ / ₹) */}
            <div className="flex items-center gap-0.5 bg-secondary p-0.5 rounded-xl border border-border relative">
              {orderedCurrencies.map((curr) => {
                const isActive = calendarCurrency === curr;
                return (
                  <button
                    key={curr}
                    type="button"
                    onClick={() => handleCurrencyToggle(curr)}
                    title={curr}
                    aria-label={`Switch currency to ${curr}`}
                    className={`relative px-2.5 py-1 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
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
                    <span className="relative z-10">{curr === "USD" ? "$" : "₹"}</span>
                  </button>
                );
              })}
            </div>

            {!demoMode && (
              <button className="tc-today" onClick={() => { playSound("click"); setYm({ y: today.getFullYear(), m: today.getMonth() }); setSelected(today.getDate()); }}>Today</button>
            )}
            <button className="tc-arrow" onClick={toggleFull} aria-label={full ? "Exit full screen" : "Enter full screen"} title={full ? "Exit full screen" : "Full screen"}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                {full ? <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" /> : <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />}
              </svg>
            </button>
            <button className="tc-arrow" onClick={() => { playSound("click"); go(-1); }} aria-label="Previous month">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 5-7 7 7 7" /></svg>
            </button>
            <button className="tc-arrow" onClick={() => { playSound("click"); go(1); }} aria-label="Next month">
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
              className={`tc-grid${selected != null ? " has-selection" : ""}${demoMode ? " pointer-events-none md:pointer-events-auto" : ""}`}
              ref={gridRef}
              onMouseLeave={() => { if (selected == null) setHover(null); }}
              onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) { if (selected == null) setHover(null); } }}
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
                const isHot = selected == null && i === hover;
                const isSelected = selected === d;
                const isToday = !demoMode && isTodayDate(d);
                const hasTrades = Boolean(info && Array.isArray(info.trades) && info.trades.length > 0);
                const inPastOrToday = d <= (y === today.getFullYear() && m === today.getMonth() ? today.getDate() : 99);
                const showDot = demoMode
                  ? !weekend && !hasTrades && inPastOrToday
                  : !weekend && !hasTrades && !(info && info.note) && inPastOrToday;

                return (
                  <CalendarDayCell
                    key={`${y}-${m}-${d}`}
                    d={d}
                    i={i}
                    info={info}
                    t={t}
                    weekend={weekend}
                    isHot={isHot}
                    isSelected={isSelected}
                    isToday={isToday}
                    calendarCurrency={calendarCurrency}
                    monthName={MONTHS[m]}
                    style={style}
                    cellRef={(el) => { cells.current[i] = el; }}
                    onMouseEnter={() => { if (selected == null) setHover(i); }}
                    onFocus={() => { if (selected == null) setHover(i); }}
                    onKeyDown={(e) => onKey(e, i)}
                    onClick={() => {
                      if (demoMode && typeof window !== "undefined" && window.innerWidth < 768) return;
                      playSound("click");
                      setSelected(selected === d ? null : d);
                      if (selected === d) setHover(null);
                    }}
                    showDot={showDot}
                    dotTitle={demoMode ? "No trades on this day" : "No journal entry"}
                  />
                );
              })}
            </div>
          </section>

          <aside className="tc-panel hidden md:block" aria-live="polite">
            {!shownDate ? (
              <div className="tc-empty">
                <b>Pick a day</b>
                <p>Hover or select a date to see its trades and how the day moved.</p>
              </div>
            ) : (
              <div className="tc-detail" key={`${y}-${m}-${shownDay}`}>
                <div className="flex items-center justify-between gap-2">
                  <p className="tc-when">{shownDate.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</p>
                  {selected != null && (
                    <button
                      type="button"
                      onClick={() => { playSound("click"); setSelected(null); setHover(null); }}
                      className="text-[11px] font-medium text-muted-foreground hover:text-foreground px-2 py-0.5 rounded-md hover:bg-secondary border border-border/60 transition-colors flex items-center gap-1 cursor-pointer"
                      title="Undo selection (or press Esc)"
                    >
                      <span>✕</span>
                      <span>Deselect</span>
                    </button>
                  )}
                </div>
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
                                <span className={`whitespace-nowrap shrink-0 font-bold ${acc.pnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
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
                        const cat = t.accountCategory || (isP2 ? "profile_2" : isP3 ? "profile_3" : "profile_1");
                        return (
                          <li 
                            key={i} 
                            style={{ animationDelay: `${60 + i * 45}ms`, cursor: 'pointer', transition: 'background 0.2s', padding: '9px 8px', borderRadius: '8px' }} 
                            onClick={() => {
                              if (demoMode) {
                                router.push('/auth/signup');
                              } else {
                                router.push(`/dashboard/journal?trade=${t.id}&account=${cat}`);
                              }
                            }} 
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
                              <span className={`pl ${t.pnl >= 0 ? "up" : "down"} font-bold text-sm whitespace-nowrap`}>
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

          {/* Mobile Day Summary Bottom Sheet */}
          <MobileBottomSheet
            isOpen={selected !== null && Boolean(shownDate)}
            onClose={() => {
              playSound("click");
              setSelected(null);
              setHover(null);
            }}
            title={shownDate?.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
            description={shown ? `${shown.trades.length} trades • ${pct(shown.wins, shown.trades.length)} won` : undefined}
            maxHeight="max-h-[88dvh]"
          >
            {shownDate && (
              <div className="tc-detail pt-1 pb-4">
                {shown ? (
                  <>
                    <p className={`tc-big ${shown.pnl >= 0 ? "up" : "down"}`}>{money(shown.pnl, calendarCurrency)}</p>
                    <p className="tc-sub">{shown.trades.length} {shown.trades.length === 1 ? "trade" : "trades"}, {pct(shown.wins, shown.trades.length)} won</p>

                    {/* Account Breakdown Bar for the selected day (Stats of user's accounts) */}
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
                        <div className="flex flex-wrap gap-1.5 my-2.5">
                          {accList.map((acc: any, idx: number) => {
                            const isP2 = acc.cat === "profile_2" || acc.cat === "secondary" || acc.cat === "binary";
                            const isP3 = acc.cat === "profile_3" || acc.cat === "additional" || acc.cat === "other";
                            return (
                              <div
                                key={idx}
                                className={`flex items-center gap-1.5 text-[10px] font-mono px-2 py-1 rounded-lg border ${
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
                                <span className="font-semibold text-foreground truncate max-w-[120px]">{acc.name}:</span>
                                <span className={`whitespace-nowrap shrink-0 font-bold ${acc.pnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                                  {money(acc.pnl, calendarCurrency)}
                                </span>
                                <span className="text-muted-foreground text-[9px]">({acc.count})</span>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })()}

                    <div className="my-2.5">
                      <Equity trades={shown.trades} up={shown.pnl >= 0} />
                    </div>

                    <ul className="tc-trades space-y-2 mt-3">
                      {shown.trades.map((t: any, i: number) => {
                        const isP2 = t.accountCategory === "profile_2" || t.accountCategory === "secondary" || t.accountCategory === "binary";
                        const isP3 = t.accountCategory === "profile_3" || t.accountCategory === "additional" || t.accountCategory === "other";
                        const cat = t.accountCategory || (isP2 ? "profile_2" : isP3 ? "profile_3" : "profile_1");
                        return (
                          <li 
                            key={i} 
                            onClick={() => {
                              if (demoMode) {
                                router.push('/auth/signup');
                              } else {
                                router.push(`/dashboard/journal?trade=${t.id}&account=${cat}`);
                              }
                            }} 
                            className="p-3 rounded-xl border border-border bg-card hover:bg-secondary/60 flex items-center justify-between gap-3 cursor-pointer touch-manipulation active:scale-[0.98] transition-all"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="font-mono text-xs text-muted-foreground shrink-0">{clock(t.mins)}</span>
                              <div className="min-w-0 flex flex-col">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  {/* Trade Name / Symbol */}
                                  <span className="font-bold text-sm text-foreground truncate">{t.sym}</span>

                                  {/* Currency Tag */}
                                  <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-secondary text-muted-foreground border border-border shrink-0">
                                    {t.origCurr}
                                  </span>

                                  {/* User's custom account name badge with color coding */}
                                  <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded border font-mono shrink-0 flex items-center gap-1 ${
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

                                <div className="flex items-center gap-1.5 mt-1">
                                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                                    t.side === "Long" || t.side === "LONG" 
                                      ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30" 
                                      : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30"
                                  }`}>
                                    {t.side}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="flex flex-col items-end shrink-0">
                              <span className={`font-mono font-bold text-sm tabular-nums whitespace-nowrap ${t.pnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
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
                    <p className="tc-foot text-xs text-muted-foreground mt-4 text-center">{shown.note ? "Journal entry written" : "No journal entry yet"}</p>
                  </>
                ) : (
                  <p className="tc-sub py-6 text-center text-sm text-muted-foreground">
                    {shownDate.getDay() % 6 === 0 ? "Markets were closed." : shownDate > today ? "This day hasn't happened yet." : "You didn't trade this day."}
                  </p>
                )}
              </div>
            )}
          </MobileBottomSheet>
        </div>
      </div>

      <LogTradeModal
        isOpen={isLogTradeOpen}
        onClose={() => setIsLogTradeOpen(false)}
        customTrigger={<span className="hidden" />}
      />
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
.tc-board{width:100%;flex:1;display:flex;flex-direction:column;background:var(--card);border:1px solid var(--border);border-radius:24px;padding:clamp(12px,1.5dvh,18px) clamp(14px,2vw,28px)}
.dark .tc-board{background:var(--card);border:1px solid var(--border);border-radius:24px;box-shadow:0 12px 30px -10px rgba(0, 0, 0, 0.5)}
.tc-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:clamp(10px,1.4dvh,20px)}
.tc-title{margin:0;font-size:clamp(22px,3vw,32px);font-weight:800;letter-spacing:-.03em;line-height:1.05}
.tc-title span{color:var(--mute);font-weight:700}
.tc-stats{display:flex;gap:clamp(16px,2vw,28px);margin:6px 0 0;flex-wrap:wrap}
.tc-stats div{display:flex;flex-direction:column;gap:2px}
.tc-stats dt{font-size:12.5px;color:var(--mute);font-weight:500}
.tc-stats dd{margin:0;font-size:17px;font-weight:700;white-space:nowrap}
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
.tc-body{flex:1;display:grid;grid-template-columns:minmax(0,1fr) clamp(280px,24vw,360px);gap:clamp(16px,2vw,28px);align-items:stretch}
.tc-cal{display:flex;flex-direction:column;min-width:0;align-self:start;width:100%}
.dark .tc-cal{background:transparent;border:none;box-shadow:none;padding:0}
.tc-dows,.tc-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:clamp(5px,0.7dvh,8px)}
.tc-grid{position:relative;grid-auto-rows:clamp(58px,calc((100dvh - 280px) / 6),98px)}
.tc-dows{margin-bottom:6px}.tc-dows span{font-size:12px;font-weight:600;color:var(--mute);text-align:right;padding-right:10px}
.dark .tc-dows span{color:var(--mute)}
.tc-cell>.tc-num{margin-bottom:2px}
.tc-cell{--bg:#f4efe6;--bd:rgba(45,36,31,0.15);position:relative;z-index:1;min-height:0;height:100%;border-radius:14px;container-type:inline-size;border:1.5px solid var(--bd);background:var(--bg);padding:clamp(5px,0.75dvh,9px) clamp(7px,0.8vw,11px);display:flex;flex-direction:column;align-items:flex-end;text-align:right;font:inherit;color:#191917;cursor:pointer;
  box-shadow:0 2px 6px rgba(0,0,0,0.06);transition:transform .35s cubic-bezier(.2,.8,.2,1),filter .45s ease,opacity .45s ease,border-color .3s,box-shadow .3s,background .3s;animation:cellIn .5s cubic-bezier(.2,.8,.2,1) backwards}
.dark .tc-cell{--bg:#f4efe6;--bd:rgba(45,36,31,0.18);box-shadow:0 4px 14px rgba(0,0,0,0.45);color:#191917}
.dark .tc-cell:hover:not(.wk){--bg:#eee8dc;--bd:rgba(45,36,31,0.3);box-shadow:0 8px 22px rgba(0,0,0,0.6)}
.tc-cell.wk{cursor:default}
.tc-cell.t-win{--bg:#d3f5e0;--bd:#a4e3bd;box-shadow:0 3px 10px rgba(16, 185, 129, 0.16)}
.tc-cell.t-loss{--bg:#ffdcde;--bd:#f6adb3;box-shadow:0 3px 10px rgba(244, 63, 94, 0.16)}
.tc-cell.t-even{--bg:#dfe4ff;--bd:#b4bff6;box-shadow:0 3px 10px rgba(99, 102, 241, 0.16)}
.dark .tc-cell.t-win{--bg:#d3f5e0;--bd:#a4e3bd;box-shadow:0 4px 16px rgba(0,0,0,0.45)}
.dark .tc-cell.t-win:hover{--bg:#c2edd2;--bd:#8ee0ae;box-shadow:0 8px 24px rgba(0,0,0,0.6)}
.dark .tc-cell.t-loss{--bg:#ffdcde;--bd:#f6adb3;box-shadow:0 4px 16px rgba(0,0,0,0.45)}
.dark .tc-cell.t-loss:hover{--bg:#fcd0d3;--bd:#f49ea6;box-shadow:0 8px 24px rgba(0,0,0,0.6)}
.dark .tc-cell.t-even{--bg:#dfe4ff;--bd:#b4bff6;box-shadow:0 4px 16px rgba(0,0,0,0.45)}
.tc-cell.hot{transform:scale(1.03);z-index:2}
.tc-cell:active{transform:scale(.97)}
.tc-cell:focus-visible{outline:2px solid var(--violet);outline-offset:3px}
.tc-cell.today .tc-num{background:var(--primary);color:var(--primary-foreground);border-radius:99px;padding:1px 7px;margin:-1px -4px 0 0}
.dark .tc-cell.today .tc-num{background:#ea580c;color:#ffffff}
.tc-cell.sel{outline:none!important;z-index:2!important}
.dark .tc-cell.sel{outline:none!important;z-index:2!important}
.tc-cell.sel .tc-num{background:#ea580c;color:#fff;border-radius:99px;padding:1px 7px;margin:-1px -4px 0 0}
.dark .tc-cell.sel .tc-num{background:#ea580c;color:#ffffff}

/* When a specific day is clicked/selected: completely freeze and disable hover effects on all other tiles */
.has-selection .tc-cell:not(.sel):hover{transform:none!important;cursor:pointer}
.has-selection .tc-cell:not(.sel):hover .tc-note{transform:none!important}
.has-selection .tc-cell.t-win:hover:not(.sel){--bg:#d3f5e0!important;--bd:#a4e3bd!important;box-shadow:0 3px 10px rgba(16, 185, 129, 0.16)!important}
.has-selection .tc-cell.t-loss:hover:not(.sel){--bg:#ffdcde!important;--bd:#f6adb3!important;box-shadow:0 3px 10px rgba(244, 63, 94, 0.16)!important}
.has-selection .tc-cell.t-even:hover:not(.sel){--bg:#dfe4ff!important;--bd:#b4bff6!important;box-shadow:0 3px 10px rgba(99, 102, 241, 0.16)!important}
.has-selection .tc-cell:not(.t-win):not(.t-loss):not(.t-even):hover:not(.sel){--bg:#f4efe6!important;--bd:rgba(45,36,31,0.15)!important;box-shadow:0 2px 6px rgba(0,0,0,0.06)!important}
.dark .has-selection .tc-cell:not(.sel):hover{transform:none!important;cursor:pointer}
.dark .has-selection .tc-cell:not(.sel):hover .tc-note{transform:none!important}
.dark .has-selection .tc-cell.t-win:hover:not(.sel){--bg:#d3f5e0!important;--bd:#a4e3bd!important;box-shadow:0 4px 16px rgba(0,0,0,0.45)!important}
.dark .has-selection .tc-cell.t-loss:hover:not(.sel){--bg:#ffdcde!important;--bd:#f6adb3!important;box-shadow:0 4px 16px rgba(0,0,0,0.45)!important}
.dark .has-selection .tc-cell.t-even:hover:not(.sel){--bg:#dfe4ff!important;--bd:#b4bff6!important;box-shadow:0 4px 16px rgba(0,0,0,0.45)!important}
.dark .has-selection .tc-cell:not(.t-win):not(.t-loss):not(.t-even):hover:not(.sel){--bg:#f4efe6!important;--bd:rgba(45,36,31,0.18)!important;box-shadow:0 4px 14px rgba(0,0,0,0.45)!important}
.tc-num{font-size:clamp(12.5px,9cqw,15px);font-weight:600;color:#55527a;line-height:1.4}
.dark .tc-cell .tc-num{color:#55527a}
.tc-pnl{margin-top:auto;font-size:clamp(12px,15cqw,28px);font-weight:800;letter-spacing:-.03em;line-height:1.1;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:clip;color:#111827}
.dark .tc-cell .tc-pnl{color:#111827;text-shadow:none}
.tc-meta,.tc-rate{font-size:clamp(11px,8cqw,13.5px);white-space:nowrap;line-height:1.3;color:#5c5983}.tc-rate{color:#6574d9;font-weight:500}
.dark .tc-cell .tc-meta{color:#5c5983}
.dark .tc-cell .tc-rate{color:#6574d9}
.dark .tc-cell.t-win .tc-rate{color:#15803d;font-weight:600}
.dark .tc-cell.t-loss .tc-rate{color:#be123c;font-weight:600}
.dark .tc-cell.t-even .tc-rate{color:#4338ca;font-weight:600}
.tc-meta{margin-top:2px}
.tc-note{position:absolute;left:11px;top:9px;color:#3b3866;transition:transform .3s cubic-bezier(.3,1.6,.5,1)}
.dark .tc-cell .tc-note{color:#3b3866}
.tc-cell.hot .tc-note{transform:rotate(-10deg) scale(1.15)}
.tc-dot{position:absolute;left:12px;bottom:11px;width:6px;height:6px;border-radius:99px;background:#ff5a5f}
.dark .tc-cell .tc-dot{background:#ff5a5f}
.dark .tc-cell span.font-mono{background:rgba(45,36,31,0.08)!important;color:#4b5563!important;border-color:rgba(45,36,31,0.15)!important}
.tc-glow{position:absolute;left:0;top:0;z-index:0;pointer-events:none;border-radius:20px;filter:blur(14px);background:#8e8aa8;
  transition:transform .55s cubic-bezier(.16,1,.3,1),width .55s cubic-bezier(.16,1,.3,1),height .55s cubic-bezier(.16,1,.3,1),opacity .3s,background-color .45s}
.tc-glow.t-win{background:#2fc778}.tc-glow.t-loss{background:#ff5f6d}.tc-glow.t-even{background:#6d80f5}
@keyframes cellIn{from{opacity:0;transform:translateY(8px) scale(.95)}}
.tc-panel{position:relative;align-self:stretch;height:0;min-height:100%;max-height:none;overflow:hidden;display:flex;flex-direction:column;border-radius:20px;background:var(--card);border:1px solid var(--line);padding:clamp(14px,1.8dvh,20px);box-sizing:border-box}
.dark .tc-panel{background:var(--card);border:1px solid var(--border);border-radius:20px;box-shadow:0 12px 30px -10px rgba(0, 0, 0, 0.5)}
.tc-empty b{font-size:16px}.tc-empty p{margin:8px 0 0;color:var(--mute);font-size:14px;line-height:1.5;max-width:30ch}
.tc-detail{display:flex;flex-direction:column;min-height:0;flex:1;animation:fadeIn .28s ease}
@keyframes fadeIn{from{opacity:0;transform:translateY(5px)}}
.tc-when{margin:0;font-size:13.5px;font-weight:600;color:var(--mute);flex-shrink:0}
.tc-big{margin:6px 0 0;font-size:clamp(22px,5vw,34px);font-weight:800;letter-spacing:-.03em;line-height:1;flex-shrink:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tc-sub{margin:8px 0 0;font-size:14px;color:var(--mute);flex-shrink:0}
.tc-eq{width:100%;height:56px;margin:14px 0 6px;overflow:visible;flex-shrink:0}
.tc-eq-line{stroke-dasharray:1;stroke-dashoffset:1;animation:draw .7s .1s ease forwards}
@keyframes draw{to{stroke-dashoffset:0}}
.tc-trades{list-style:none;margin:8px 0 0;padding:0 4px 0 0;flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:var(--line) transparent}
.tc-trades::-webkit-scrollbar{width:5px}
.tc-trades::-webkit-scrollbar-track{background:transparent}
.tc-trades::-webkit-scrollbar-thumb{background:var(--line);border-radius:99px}
.tc-trades::-webkit-scrollbar-thumb:hover{background:var(--mute)}
.tc-trades li{border-top:1px solid var(--line);animation:fadeIn .3s ease backwards}
.tm{color:var(--mute)}.sy{font-weight:700}
.sd{font-size:11.5px;font-weight:600;padding:2px 8px;border-radius:99px}.sd.l{background:#dcf5e6;color:#12783f}.sd.s{background:#ffe3e5;color:#b32a35}
.dark .sd.l{background:rgba(16, 185, 129, 0.22);color:#4ade80;border:1px solid rgba(52, 211, 153, 0.35)}
.dark .sd.s{background:rgba(244, 63, 94, 0.22);color:#fb7185;border:1px solid rgba(251, 113, 133, 0.35)}
.pl{font-weight:700;text-align:right;white-space:nowrap}
.tc-foot{margin:14px 0 0;font-size:12.5px;color:var(--mute);flex-shrink:0}
@media (max-width:900px){.tc-body{grid-template-columns:1fr;align-items:stretch}.tc-panel{position:static;height:auto;min-height:0;max-height:none;overflow:visible}.tc-grid{grid-auto-rows:86px}.tc-trades{max-height:280px}}
@media (max-width:768px){.tc-board{padding:14px;border-radius:20px}.tc-head{gap:12px;margin-bottom:14px}.tc-title{font-size:24px}.tc-stats{gap:16px;margin:4px 0 0}.tc-stats dt{font-size:11px}.tc-stats dd{font-size:15px;white-space:nowrap}.tc-arrow{width:34px;height:34px;border-radius:10px}.tc-today{height:34px;padding:0 12px;font-size:12px;border-radius:10px}}
@media (max-width:560px){.tc-grid{grid-auto-rows:56px;gap:3px}.tc-cell{min-height:56px;padding:4px 3px;border-radius:10px;min-width:0;overflow:hidden}.tc-meta,.tc-rate,.tc-note{display:none}.tc-dows{gap:3px}.tc-dows span{font-size:11px;padding-right:2px}.tc-pnl{font-size:clamp(9px,2.6vw,11px);font-weight:700;letter-spacing:-.04em;max-width:100%;overflow:hidden}.tc-num{font-size:10.5px}}
@media (prefers-reduced-motion:reduce){.tc-root *{animation:none!important;transition-duration:.01s!important}}
`;
