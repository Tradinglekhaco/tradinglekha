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
  return next;
}
