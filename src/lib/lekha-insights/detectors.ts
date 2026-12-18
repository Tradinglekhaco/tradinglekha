import { Category, Detector, EngineConfig, Insight, Tone, Trade } from './types';
import {
  avg, clamp, dayKey, fmtDur, gapMin, groupBy, hasTag, holdMin, isLoss, isWin,
  median, money, pct, sizeOf, sum, winRate,
} from './stats';
import { render } from './messages';

function build(p: {
  category: Category; key: string; severity: number; trades: Trade[];
  metric: string; sampleSize: number; vars: Record<string, string | number>;
  tone?: Tone;
}): Insight {
  const good = p.key.endsWith('.good');
  const info = p.key.endsWith('.info');
  const severity = clamp(p.severity);
  const tone: Tone = p.tone ?? (info ? 'info' : good ? 'success' : severity >= 70 ? 'danger' : 'warning');
  const m = render(p.key, p.vars, p.sampleSize + p.trades.length);
  return {
    id: `${p.category}:${good ? 'good' : info ? 'info' : 'bad'}`,
    category: p.category, tone, headline: m.headline, message: m.body, action: m.action,
    metric: p.metric, severity, sampleSize: p.sampleSize,
    tradeIds: [...new Set(p.trades.map((t) => t.id))], recent: false,
  };
}

const hurting = (ts: Trade[]) => winRate(ts) < 0.5 || sum(ts.map((t) => t.pnl)) < 0;

/** 1. Win rate on the trade right after a loss. <50% red, >=50% green. */
export const afterLoss: Detector = (ts, cfg) => {
  const after = ts.filter((_, i) => i > 0 && isLoss(ts[i - 1]));
  const decided = after.filter((t) => t.pnl !== 0);
  if (decided.length < cfg.minSample) return null;
  const wr = winRate(after), base = winRate(ts);
  const wrP = pct(wr), baseP = pct(base), diff = Math.abs(wrP - baseP);
  const bad = wr < 0.5;
  const cmp = diff === 0 ? 'level with' : `${diff} points ${wrP > baseP ? 'above' : 'below'}`;
  return build({
    category: 'after-loss', key: bad ? 'after-loss.bad' : 'after-loss.good',
    tone: bad ? 'danger' : 'success',
    severity: bad ? 55 + (0.5 - wr) * 90 : 15 + (wr - 0.5) * 30,
    trades: bad ? decided : [], sampleSize: decided.length, metric: `${wrP}% win after a loss`,
    vars: { wr: wrP, base: baseP, n: decided.length, wins: decided.filter(isWin).length, cmp },
  });
};

/** 2. Quick, bigger or same-symbol re-entry after a loss. */
export const revenge: Detector = (ts, cfg) => {
  const hits: Trade[] = [];
  for (let i = 0; i < ts.length; i++) {
    const t = ts[i];
    if (hasTag(t, ['revenge', 'revenge trade', 'revenge trading'])) { hits.push(t); continue; }
    if (i === 0) continue;
    const p = ts[i - 1];
    if (!isLoss(p)) continue;
    const gap = gapMin(p, t);
    if (gap > cfg.revengeWindowMin) continue;
    const bigger = sizeOf(p) > 0 && sizeOf(t) / sizeOf(p) >= cfg.revengeSizeUp;
    const reentry = t.symbol === p.symbol && gap <= 5;
    if (bigger || reentry) hits.push(t);
  }
  const losses = ts.filter(isLoss).length;
  if (hits.length >= 3 && hurting(hits)) {
    const net = sum(hits.map((t) => t.pnl));
    return build({
      category: 'revenge', key: 'revenge.bad', trades: hits, sampleSize: hits.length,
      severity: 55 + Math.min(35, hits.length * 4) + (net < 0 ? 5 : 0),
      metric: `${hits.length} revenge trades`,
      vars: { n: hits.length, wr: pct(winRate(hits)), pnl: money(net, cfg), window: cfg.revengeWindowMin },
    });
  }
  if (losses >= 8 && hits.length === 0) {
    return build({ category: 'revenge', key: 'revenge.good', severity: 15, trades: [], sampleSize: losses,
      metric: 'no revenge trades', vars: { losses } });
  }
  return null;
};

/** 3. Days with far more trades than the user's norm. */
export const overtrading: Detector = (ts, cfg) => {
  const days = [...groupBy(ts, (t) => dayKey(t.openTime)).values()];
  if (days.length < 5) return null;
  const med = median(days.map((d) => d.length));
  const limit = Math.max(cfg.overtradeMinTrades, Math.ceil(med * cfg.overtradeMultiplier));
  const heavy = days.filter((d) => d.length >= limit);
  const normal = days.filter((d) => d.length < limit);
  if (heavy.length >= 2 && normal.length >= 3) {
    const h = heavy.flat(), n = normal.flat();
    const havg = avg(h.map((t) => t.pnl)), navg = avg(n.map((t) => t.pnl));
    if (havg < navg || winRate(h) < winRate(n)) {
      return build({
        category: 'overtrading', key: 'overtrading.bad', trades: h, sampleSize: h.length,
        severity: 50 + Math.min(40, heavy.length * 6),
        metric: `${heavy.length} overtrading days`,
        vars: { heavyDays: heavy.length, limit, med: Math.round(med), hwr: pct(winRate(h)),
          nwr: pct(winRate(n)), havg: money(havg, cfg), navg: money(navg, cfg) },
      });
    }
    return null;
  }
  if (days.length >= 10 && heavy.length === 0) {
    return build({ category: 'overtrading', key: 'overtrading.good', severity: 10, trades: [],
      sampleSize: days.length, metric: 'steady trade count',
      vars: { days: days.length, max: Math.max(...days.map((d) => d.length)) } });
  }
  return null;
};

/** 4. Size escalation after losses. */
export const martingale: Detector = (ts, cfg) => {
  const hits: Trade[] = [];
  let run = 0, maxRun = 0, worst = 1;
  for (let i = 1; i < ts.length; i++) {
    const p = ts[i - 1], t = ts[i];
    const sp = sizeOf(p), st = sizeOf(t);
    const esc = (isLoss(p) && sp > 0 && st / sp >= cfg.martingaleFactor) || hasTag(t, ['martingale']);
    if (esc) {
      hits.push(t); run++; maxRun = Math.max(maxRun, run);
      if (sp > 0) worst = Math.max(worst, st / sp);
    } else run = 0;
  }
  const losses = ts.filter(isLoss).length;
  if (hits.length >= 3 || maxRun >= 2) {
    return build({
      category: 'martingale', key: 'martingale.bad', trades: hits, sampleSize: hits.length,
      severity: 60 + maxRun * 12 + hits.length * 3,
      metric: `${hits.length} size-ups after losses`,
      vars: { events: hits.length, steps: maxRun + 1, mult: worst.toFixed(1), pnl: money(sum(hits.map((t) => t.pnl)), cfg) },
    });
  }
  if (losses >= 10 && hits.length === 0) {
    return build({ category: 'martingale', key: 'martingale.good', severity: 10, trades: [],
      sampleSize: losses, metric: 'steady size after losses', vars: { losses } });
  }
  return null;
};

/** 5. Chasing: same-direction re-entry at a worse price than the last exit. */
export const fomo: Detector = (ts, cfg) => {
  const hits: Trade[] = [];
  for (let i = 0; i < ts.length; i++) {
    const t = ts[i];
    if (hasTag(t, ['fomo', 'chasing', 'chased'])) { hits.push(t); continue; }
    if (i === 0) continue;
    const p = ts[i - 1];
    if (p.symbol !== t.symbol || !p.side || p.side !== t.side) continue;
    if (p.exitPrice == null || t.entryPrice == null) continue;
    if (gapMin(p, t) > cfg.chaseWindowMin) continue;
    const worse = t.side === 'long' ? t.entryPrice > p.exitPrice : t.entryPrice < p.exitPrice;
    if (worse) hits.push(t);
  }
  if (hits.length < 3 || !hurting(hits)) return null;
  return build({
    category: 'fomo', key: 'fomo.bad', trades: hits, sampleSize: hits.length,
    severity: 50 + Math.min(35, hits.length * 4), metric: `${hits.length} chased entries`,
    vars: { n: hits.length, wr: pct(winRate(hits)), pnl: money(sum(hits.map((t) => t.pnl)), cfg) },
  });
};

/** 6. Unplanned trades: no stop, ultra-short losers, or tagged impulse. */
export const impulse: Detector = (ts, cfg) => {
  if (ts.length < cfg.minTrades) return null;
  const hasStopData = ts.some((t) => t.stopLoss != null);
  const med = median(ts.map(holdMin).filter((h) => h > 0));
  const hits = ts.filter((t) =>
    hasTag(t, ['impulse', 'impulsive', 'impatient', 'unplanned']) ||
    (hasStopData && t.stopLoss == null) ||
    (med > 0 && holdMin(t) > 0 && holdMin(t) < med * 0.25 && isLoss(t)));
  const share = hits.length / ts.length;
  if (hits.length < 4 || share < 0.15 || !hurting(hits)) return null;
  return build({
    category: 'impulse', key: 'impulse.bad', trades: hits, sampleSize: hits.length,
    severity: 45 + share * 80, metric: `${pct(share)}% impulsive`,
    vars: { n: hits.length, total: ts.length, share: pct(share), wr: pct(winRate(hits)),
      pnl: money(sum(hits.map((t) => t.pnl)), cfg) },
  });
};

/** 7. Size-up after win streaks, or a win-rate drop after streaks. */
export const overconfidence: Detector = (ts, cfg) => {
  let streak = 0;
  const events: Trade[] = [], afterStreak: Trade[] = [];
  let worst = 1;
  for (let i = 0; i < ts.length; i++) {
    const t = ts[i];
    if (hasTag(t, ['overconfident', 'overconfidence'])) events.push(t);
    else if (streak >= cfg.overconfWinStreak) {
      afterStreak.push(t);
      const base = avg(ts.slice(i - streak, i).map(sizeOf));
      if (base > 0 && sizeOf(t) / base >= cfg.overconfSizeUp) { events.push(t); worst = Math.max(worst, sizeOf(t) / base); }
    }
    if (isWin(t)) streak++; else if (isLoss(t)) streak = 0;
  }
  if (events.length >= 3 && hurting(events)) {
    return build({
      category: 'overconfidence', key: 'overconfidence.bad', trades: events, sampleSize: events.length,
      severity: 55 + Math.min(30, events.length * 4), metric: `${events.length} size-ups on streaks`,
      vars: { events: events.length, mult: worst.toFixed(1), wr: pct(winRate(events)), pnl: money(sum(events.map((t) => t.pnl)), cfg) },
    });
  }
  const decided = afterStreak.filter((t) => t.pnl !== 0);
  const wr = winRate(afterStreak), base = winRate(ts);
  if (decided.length >= cfg.minSample && wr < 0.5 && wr < base - 0.05) {
    return build({
      category: 'overconfidence', key: 'overconfidence.streak', trades: decided, sampleSize: decided.length,
      severity: 45 + (base - wr) * 100, metric: `${pct(wr)}% after win streaks`,
      vars: { wr: pct(wr), base: pct(base), n: decided.length, streak: cfg.overconfWinStreak },
    });
  }
  return null;
};

const NEGATIVE = ['fear', 'fearful', 'scared', 'anxious', 'anxiety', 'greed', 'greedy', 'angry', 'anger',
  'frustrated', 'frustration', 'bored', 'boredom', 'tired', 'stressed', 'euphoric', 'excited', 'hesitant', 'hopeful'];
const POSITIVE = ['calm', 'focused', 'patient', 'disciplined', 'relaxed', 'confident'];
const title = (s: string) => s;

function tagStats(ts: Trade[], names: string[]) {
  return names
    .map((tag) => ({ tag, trades: ts.filter((t) => t.tags.includes(tag)) }))
    .filter((x) => x.trades.length >= 4);
}

/** 8a. Worst negative emotion tag. */
export const emotionalDrag: Detector = (ts, cfg) => {
  const worst = tagStats(ts, NEGATIVE)
    .filter((x) => winRate(x.trades) < 0.5 && sum(x.trades.map((t) => t.pnl)) < 0)
    .sort((a, b) => sum(a.trades.map((t) => t.pnl)) - sum(b.trades.map((t) => t.pnl)))[0];
  if (!worst) return null;
  const net = sum(worst.trades.map((t) => t.pnl));
  return build({
    category: 'emotional', key: 'emotional.bad', trades: worst.trades, sampleSize: worst.trades.length,
    severity: 50 + Math.min(35, worst.trades.length * 3), metric: `${worst.tag}: ${pct(winRate(worst.trades))}% win`,
    vars: { tag: title(worst.tag), n: worst.trades.length, wr: pct(winRate(worst.trades)), pnl: money(net, cfg) },
  });
};

/** 8b. Best positive emotion tag. */
export const emotionalEdge: Detector = (ts, cfg) => {
  const best = tagStats(ts, POSITIVE)
    .filter((x) => winRate(x.trades) >= 0.55 && sum(x.trades.map((t) => t.pnl)) > 0)
    .sort((a, b) => sum(b.trades.map((t) => t.pnl)) - sum(a.trades.map((t) => t.pnl)))[0];
  if (!best) return null;
  return build({
    category: 'emotional', key: 'emotional.good', trades: [], sampleSize: best.trades.length, severity: 12,
    metric: `${best.tag}: ${pct(winRate(best.trades))}% win`,
    vars: { tag: best.tag, n: best.trades.length, wr: pct(winRate(best.trades)),
      pnl: money(sum(best.trades.map((t) => t.pnl)), cfg) },
  });
};

/** 9. Holding losers much longer than winners. */
export const disposition: Detector = (ts, cfg) => {
  const w = ts.filter(isWin), l = ts.filter(isLoss);
  if (w.length < 5 || l.length < 5) return null;
  const wh = avg(w.map(holdMin)), lh = avg(l.map(holdMin));
  if (wh <= 0 || lh / wh < cfg.holdRatio) return null;
  return build({
    category: 'disposition', key: 'disposition.bad', trades: l.filter((t) => holdMin(t) > wh), sampleSize: l.length,
    severity: 40 + Math.min(40, (lh / wh - cfg.holdRatio) * 20), metric: `losers held ${(lh / wh).toFixed(1)}x longer`,
    vars: { ratio: (lh / wh).toFixed(1), winHold: fmtDur(wh), lossHold: fmtDur(lh) },
  });
};

/** 10. One loss far outside the user's normal loss. */
export const riskSizing: Detector = (ts, cfg) => {
  const losses = ts.filter(isLoss);
  if (losses.length < 8) return null;
  const abs = losses.map((t) => Math.abs(t.pnl));
  const med = median(abs), max = Math.max(...abs);
  if (med <= 0) return null;
  const ratio = max / med;
  const worstTrade = losses.find((t) => Math.abs(t.pnl) === max)!;
  if (ratio >= 3) {
    return build({
      category: 'risk-sizing', key: 'risk-sizing.bad', trades: [worstTrade], sampleSize: losses.length,
      severity: 45 + Math.min(40, (ratio - 3) * 8), metric: `max loss ${ratio.toFixed(1)}x typical`,
      vars: { mult: ratio.toFixed(1), share: pct(max / sum(abs)), loss: money(-max, cfg) },
    });
  }
  if (losses.length >= 10 && ratio <= 2) {
    return build({ category: 'risk-sizing', key: 'risk-sizing.good', trades: [], sampleSize: losses.length,
      severity: 10, metric: 'tight loss control', vars: { mult: ratio.toFixed(1), losses: losses.length } });
  }
  return null;
};

/** 11. Behaviour after N losses in one day. */
export const discipline: Detector = (ts, cfg) => {
  let daysHit = 0, stopped = 0, daysCont = 0;
  const later: Trade[] = [];
  for (const day of groupBy(ts, (t) => dayKey(t.openTime)).values()) {
    let losses = 0, idx = -1;
    day.forEach((t, i) => { if (isLoss(t)) { losses++; if (losses === cfg.lossSpiral && idx < 0) idx = i; } });
    if (idx < 0) continue;
    daysHit++;
    const rest = day.slice(idx + 1);
    if (rest.length === 0) stopped++; else { daysCont++; later.push(...rest); }
  }
  if (daysCont >= 2 && later.length >= 3 && sum(later.map((t) => t.pnl)) < 0) {
    return build({
      category: 'discipline', key: 'discipline.bad', trades: later, sampleSize: later.length,
      severity: 60 + Math.min(30, daysCont * 6), metric: `${daysCont} days past ${cfg.lossSpiral} losses`,
      vars: { days: daysCont, limit: cfg.lossSpiral, n: later.length, pnl: money(sum(later.map((t) => t.pnl)), cfg) },
    });
  }
  if (daysHit >= 2 && stopped / daysHit >= 0.7) {
    return build({ category: 'discipline', key: 'discipline.good', trades: [], sampleSize: daysHit, severity: 12,
      metric: 'stops after daily losses', vars: { stopped, days: daysHit, limit: cfg.lossSpiral } });
  }
  return null;
};

/** 12. Overall edge: payoff ratio and profit factor. */
export const edge: Detector = (ts) => {
  if (ts.length < 15) return null;
  const w = ts.filter(isWin), l = ts.filter(isLoss);
  if (!w.length || !l.length) return null;
  const gw = sum(w.map((t) => t.pnl)), gl = Math.abs(sum(l.map((t) => t.pnl)));
  const payoff = avg(w.map((t) => t.pnl)) / Math.abs(avg(l.map((t) => t.pnl)));
  const pf = gw / gl, wr = winRate(ts);
  if (pf >= 1.5) {
    return build({ category: 'edge', key: 'edge.good', trades: [], sampleSize: ts.length, severity: 14,
      metric: `profit factor ${pf.toFixed(2)}`,
      vars: { pf: pf.toFixed(2), payoff: payoff.toFixed(1), wr: pct(wr) } });
  }
  if (pf < 1 && payoff < 1) {
    return build({ category: 'edge', key: 'edge.bad', trades: l, sampleSize: ts.length, severity: 48,
      metric: `payoff ${payoff.toFixed(2)}`,
      vars: { payoff: payoff.toFixed(1), breakeven: pct(1 / (1 + payoff)), wr: pct(wr), pf: pf.toFixed(2) } });
  }
  return null;
};

export const gettingStarted = (n: number, cfg: EngineConfig): Insight =>
  build({ category: 'getting-started', key: 'getting-started.info', trades: [], sampleSize: n, severity: 5,
    metric: `${n}/${cfg.minTrades} trades`, vars: { n, need: cfg.minTrades } });

export const ALL_DETECTORS: Detector[] = [
  afterLoss, revenge, overtrading, martingale, fomo, impulse, overconfidence,
  emotionalDrag, emotionalEdge, disposition, riskSizing, discipline, edge,
];
