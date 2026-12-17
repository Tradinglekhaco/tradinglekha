"use client";

import { getCacheUserId } from "@/lib/client-cache";

export interface TradeDraft {
  id: string;
  savedAt: number;
  targetAccount: string;
  tradeMode: "NORMAL" | "BINARY";
  tradeCurrency: "USD" | "INR";
  symbol: string;
  timeframe: string;
  setup: string;
  notes: string;
  positiveNotes: string;
  negativeNotes: string;
  selectedPositiveTags: string[];
  selectedNegativeTags: string[];
  activeNoteTab: "POSITIVE" | "NEGATIVE";
  entryTime: string;
  exitTime: string;
  fees: string;
  emotion: string;
  grade: string;
  followedPlan: boolean;
  multiplier: string;
  expiryDuration: string;
  side: "LONG" | "SHORT";
  entryPrice: string;
  exitPrice: string;
  size: string;
  stopLoss: string;
  target: string;
  riskAmount: string;
  plannedReward: string;
  riskReward: string;
  marketType: string;
  othersPnlMode: "manual" | "linear";
  manualGrossPnl: string;
  manualNetPnl: string;
  stakeAmount?: string;
  payoutPercent?: string;
  optionType?: string;
  binaryResult?: string;
  screenshotUrl?: string;
  // CSV batch draft state
  ingestionTab?: "CSV" | "MANUAL";
  csvFileName?: string;
  csvTrades?: any[];
  selectedCsvIndex?: number;
  csvDateOrder?: "dmy" | "mdy" | "iso" | "";
  csvDateOrderAmbiguous?: boolean;
  csvDateFormatNote?: string;
  csvParserWarnings?: string[];
}

const DRAFT_KEY_PREFIX = "tradinglekha_trade_drafts_";
export const TRADE_DRAFTS_EVENT = "tradeDraftsUpdated";

function getDraftStorageKey(userId?: string | null): string {
  const uid = userId ?? getCacheUserId() ?? "anon";
  return `${DRAFT_KEY_PREFIX}${uid}`;
}

export function getTradeDrafts(userId?: string | null): TradeDraft[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(getDraftStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveTradeDraft(draft: TradeDraft, userId?: string | null): TradeDraft[] {
  if (typeof window === "undefined") return [];
  const existing = getTradeDrafts(userId);
  const filtered = existing.filter((d) => d.id !== draft.id);
  const next = [draft, ...filtered].slice(0, 10);
  try {
    localStorage.setItem(getDraftStorageKey(userId), JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(TRADE_DRAFTS_EVENT, { detail: next }));
  } catch {}
  try {
    fetch("/api/trade-drafts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ draft }),
      keepalive: true,
    }).catch(() => {});
  } catch {}
  return next;
}

export function deleteTradeDraft(draftId: string, userId?: string | null): TradeDraft[] {
  if (typeof window === "undefined") return [];
  const existing = getTradeDrafts(userId);
  const next = existing.filter((d) => d.id !== draftId);
  try {
    localStorage.setItem(getDraftStorageKey(userId), JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(TRADE_DRAFTS_EVENT, { detail: next }));
  } catch {}
  try {
    fetch(`/api/trade-drafts?id=${encodeURIComponent(draftId)}`, {
      method: "DELETE",
      keepalive: true,
    }).catch(() => {});
  } catch {}
  return next;
}

export async function syncTradeDraftsFromServer(userId?: string | null): Promise<TradeDraft[]> {
  if (typeof window === "undefined") return [];
  try {
    const res = await fetch("/api/trade-drafts", { cache: "no-store" });
    if (!res.ok) return getTradeDrafts(userId);
    const data = await res.json();
    const serverDrafts: TradeDraft[] = Array.isArray(data?.drafts) ? data.drafts : [];
    localStorage.setItem(getDraftStorageKey(userId), JSON.stringify(serverDrafts));
    window.dispatchEvent(new CustomEvent(TRADE_DRAFTS_EVENT, { detail: serverDrafts }));
    return serverDrafts;
  } catch {
    return getTradeDrafts(userId);
  }
}

/** Formats a draft's savedAt timestamp with a relative day label ("Today", "Yesterday", or short date) and time. */
export function formatDraftTimestamp(savedAt: number): string {
  const date = new Date(savedAt);
  if (Number.isNaN(date.getTime())) return "";
  const timeStr = date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfDraftDay = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const diffDays = Math.round((startOfToday - startOfDraftDay) / 86400000);
  if (diffDays === 0) return `Today · ${timeStr}`;
  if (diffDays === 1) return `Yesterday · ${timeStr}`;
  const dateStr = date.toLocaleDateString([], { month: "short", day: "numeric" });
  return `${dateStr} · ${timeStr}`;
}
