import { EngineConfig, Trade, TradeInput } from './types';

export const MIN = 60_000;
export const isWin = (t: Trade) => t.pnl > 0;
export const isLoss = (t: Trade) => t.pnl < 0;
export const sum = (n: number[]) => n.reduce((a, b) => a + b, 0);
export const avg = (n: number[]) => (n.length ? sum(n) / n.length : 0);
export const pct = (x: number) => Math.round(x * 100);
export const clamp = (x: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, x));

export function median(n: number[]) {
  if (!n.length) return 0;
  const s = [...n].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/** Win rate over decided trades (breakeven trades ignored). */
export function winRate(ts: Trade[]) {
  const d = ts.filter((t) => t.pnl !== 0);
  return d.length ? d.filter(isWin).length / d.length : 0;
}

/** Best available "how big was this trade" number. */
export function sizeOf(t: Trade) {
  if (t.riskAmount && t.riskAmount > 0) return t.riskAmount;
  if (t.entryPrice && t.quantity) return Math.abs(t.entryPrice * t.quantity);
  return Math.abs(t.quantity ?? 0);
}

/** Minutes between previous trade closing and this one opening (never negative). */
export const gapMin = (prev: Trade, next: Trade) => Math.max(0, (next.openTime - prev.closeTime) / MIN);
export const holdMin = (t: Trade) => Math.max(0, (t.closeTime - t.openTime) / MIN);

export function dayKey(ms: number) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

export function groupBy<T>(xs: T[], key: (x: T) => string) {
  const m = new Map<string, T[]>();
  for (const x of xs) {
    const k = key(x);
    (m.get(k) ?? m.set(k, []).get(k)!).push(x);
  }
  return m;
}

export const hasTag = (t: Trade, names: string[]) => t.tags.some((x) => names.includes(x));

export function money(n: number, cfg: EngineConfig) {
  const sign = n < 0 ? '-' : n > 0 ? '+' : '';
  return `${sign}${cfg.currencySymbol}${Math.abs(Math.round(n)).toLocaleString(cfg.locale)}`;
}

export function fmtDur(min: number) {
  if (min < 60) return `${Math.max(1, Math.round(min))} min`;
  if (min < 1440) return `${(min / 60).toFixed(1)} h`;
  return `${(min / 1440).toFixed(1)} days`;
}

function toMs(v: number | string | Date): number {
  if (v instanceof Date) return v.getTime();
  if (typeof v === 'number') return v < 1e11 ? v * 1000 : v; // seconds -> ms
  return new Date(v).getTime();
}

export function normalize(input: TradeInput[]): Trade[] {
  const out: Trade[] = [];
  for (const t of input) {
    const open = toMs(t.openTime);
    if (!Number.isFinite(open) || !Number.isFinite(t.pnl)) continue;
    let close = t.closeTime != null ? toMs(t.closeTime) : open;
    if (!Number.isFinite(close) || close < open) close = open;
    out.push({
      ...t, openTime: open, closeTime: close,
      tags: (t.tags ?? []).map((x) => String(x).trim().toLowerCase()).filter(Boolean),
    });
  }
  return out.sort((a, b) => a.openTime - b.openTime || a.id.localeCompare(b.id));
}
