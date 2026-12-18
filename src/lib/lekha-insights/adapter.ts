import type { TradeInput } from './types';

/**
 * Maps a Tradinglekha DB or parsed-CSV trade into a lekha-insights TradeInput,
 * preserving exact timestamps, P&L values, and journal emotion/mistake tags.
 */
export function toTradeInput(t: any): TradeInput {
  const rawSide = String(t?.side ?? '').toLowerCase().trim();
  const side: 'long' | 'short' | undefined =
    rawSide === 'short' || rawSide === 'sell'
      ? 'short'
      : rawSide === 'long' || rawSide === 'buy'
      ? 'long'
      : undefined;

  const numOrUndef = (v: unknown): number | undefined => {
    if (v === null || v === undefined || v === '') return undefined;
    const n = Number(v);
    return Number.isFinite(n) ? n : undefined;
  };

  const rawTags: string[] = [];
  if (typeof t?.emotion === 'string' && t.emotion.trim()) rawTags.push(t.emotion);
  if (typeof t?.psychology?.emotion === 'string' && t.psychology.emotion.trim()) {
    rawTags.push(t.psychology.emotion);
  }
  if (typeof t?.psychology?.afterMood === 'string' && t.psychology.afterMood.trim()) {
    rawTags.push(t.psychology.afterMood);
  }
  if (typeof t?.psychology?.beforeMood === 'string' && t.psychology.beforeMood.trim()) {
    rawTags.push(t.psychology.beforeMood);
  }
  if (Array.isArray(t?.mistakes)) {
    for (const m of t.mistakes) {
      if (typeof m === 'string' && m.trim()) rawTags.push(m);
    }
  }
  if (Array.isArray(t?.tags)) {
    for (const tag of t.tags) {
      if (typeof tag === 'string' && tag.trim()) rawTags.push(tag);
      else if (tag && typeof tag === 'object' && typeof tag.name === 'string') rawTags.push(tag.name);
    }
  }

  return {
    id: String(t?.id ?? ''),
    symbol: String(t?.symbol ?? 'UNKNOWN'),
    side,
    openTime: t?.openedAt ?? t?.entryTime ?? t?.createdAt ?? Date.now(),
    closeTime: t?.closedAt ?? t?.exitTime ?? undefined,
    entryPrice: numOrUndef(t?.entryPrice),
    exitPrice: numOrUndef(t?.exitPrice),
    quantity: numOrUndef(t?.quantity ?? t?.size ?? t?.amount),
    pnl: Number(t?.netPnl ?? t?.realizedPnl ?? t?.pnl ?? 0),
    riskAmount: numOrUndef(t?.riskAmount),
    stopLoss: t?.stopLoss !== undefined && t?.stopLoss !== null && t?.stopLoss !== '' ? Number(t.stopLoss) : null,
    tags: Array.from(new Set(rawTags.map((s) => s.trim().toLowerCase()).filter(Boolean))),
  };
}
