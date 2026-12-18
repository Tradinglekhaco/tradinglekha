import { ALL_DETECTORS, gettingStarted } from './detectors';
import { normalize } from './stats';
import { DEFAULT_CONFIG, EngineConfig, Insight, TradeInput } from './types';

const TONE_RANK = { danger: 0, warning: 1, success: 2, info: 3 } as const;

/**
 * Pure, synchronous, zero network. Call it on every trades change (it's O(n) per detector).
 * Returns insights ordered by importance: worst problems first, then positive reinforcement.
 */
export function analyzeTrades(input: TradeInput[], config: Partial<EngineConfig> = {}): Insight[] {
  const cfg = { ...DEFAULT_CONFIG, ...config };
  const ts = normalize(input);
  if (ts.length < cfg.minTrades) return [gettingStarted(ts.length, cfg)];

  const recentIds = new Set(ts.slice(-cfg.recentWindow).map((t) => t.id));
  const out: Insight[] = [];

  for (const d of ALL_DETECTORS) {
    try {
      const ins = d(ts, cfg);
      if (!ins) continue;
      ins.recent = ins.tradeIds.some((id) => recentIds.has(id));
      if (ins.tone === 'danger' || ins.tone === 'warning') {
        // Problems that happened recently matter more than old ones.
        ins.severity = Math.max(0, Math.min(100, ins.severity + (ins.recent ? 10 : -15)));
      }
      out.push(ins);
    } catch (e) {
      console.warn('[lekha-insights] detector failed', e); // one bad rule never breaks the bar
    }
  }

  return out
    .sort((a, b) => TONE_RANK[a.tone] - TONE_RANK[b.tone] || b.severity - a.severity)
    .slice(0, cfg.maxInsights);
}
