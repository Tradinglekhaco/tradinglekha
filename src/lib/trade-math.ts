export type MarketTypeOption =
  | "Stocks"
  | "Forex"
  | "Gold"
  | "Silver"
  | "Crypto"
  | "Futures"
  | "Options"
  | "Commodities"
  | "Index"
  | "Binary"
  | "Others";

export const MARKET_TYPE_OPTIONS: {
  value: MarketTypeOption;
  label: string;
  defaultMultiplier: number;
  hint: string;
}[] = [
  { value: "Stocks", label: "Stocks / ETFs", defaultMultiplier: 1, hint: "1x per share" },
  { value: "Forex", label: "Forex (FX)", defaultMultiplier: 100000, hint: "100,000 units/lot" },
  { value: "Gold", label: "Gold (XAU)", defaultMultiplier: 100, hint: "100 oz/lot" },
  { value: "Silver", label: "Silver (XAG)", defaultMultiplier: 5000, hint: "5,000 oz/lot" },
  { value: "Crypto", label: "Cryptocurrency", defaultMultiplier: 1, hint: "1x per coin" },
  { value: "Futures", label: "Futures", defaultMultiplier: 1, hint: "Contract multiplier" },
  { value: "Options", label: "Options", defaultMultiplier: 1, hint: "Lot / contract size" },
  { value: "Commodities", label: "Commodities", defaultMultiplier: 100, hint: "Contract units" },
  { value: "Index", label: "Index", defaultMultiplier: 1, hint: "Index multiplier" },
  { value: "Binary", label: "Binary Options", defaultMultiplier: 1, hint: "Payout-based" },
  { value: "Others", label: "Others / Custom", defaultMultiplier: 1, hint: "Manual P&L or linear" },
];

const FUTURES_MONTH_SUFFIX = "(?:\\b|[FGHJKMNQUVXZ]\\d{1,2}\\b)";

const FUTURES_INDEX_MULTIPLIERS: Array<{ pattern: RegExp; multiplier: number }> = [
  { pattern: new RegExp(`^MES${FUTURES_MONTH_SUFFIX}`, "i"), multiplier: 5 },
  { pattern: new RegExp(`^MNQ${FUTURES_MONTH_SUFFIX}`, "i"), multiplier: 2 },
  { pattern: new RegExp(`^MYM${FUTURES_MONTH_SUFFIX}`, "i"), multiplier: 0.5 },
  { pattern: new RegExp(`^M2K${FUTURES_MONTH_SUFFIX}`, "i"), multiplier: 5 },
  { pattern: new RegExp(`^MCL${FUTURES_MONTH_SUFFIX}`, "i"), multiplier: 100 },
  { pattern: new RegExp(`^MGC${FUTURES_MONTH_SUFFIX}`, "i"), multiplier: 10 },
  { pattern: new RegExp(`^SIL${FUTURES_MONTH_SUFFIX}`, "i"), multiplier: 1000 },
  { pattern: new RegExp(`^ES${FUTURES_MONTH_SUFFIX}`, "i"), multiplier: 50 },
  { pattern: new RegExp(`^NQ${FUTURES_MONTH_SUFFIX}`, "i"), multiplier: 20 },
  { pattern: new RegExp(`^YM${FUTURES_MONTH_SUFFIX}`, "i"), multiplier: 5 },
  { pattern: new RegExp(`^RTY${FUTURES_MONTH_SUFFIX}`, "i"), multiplier: 50 },
  { pattern: new RegExp(`^CL${FUTURES_MONTH_SUFFIX}|CRUDE`, "i"), multiplier: 1000 },
  { pattern: new RegExp(`^GC${FUTURES_MONTH_SUFFIX}|XAU|GOLD`, "i"), multiplier: 100 },
  { pattern: new RegExp(`^SI${FUTURES_MONTH_SUFFIX}|XAG|SILVER`, "i"), multiplier: 5000 },
  { pattern: /BANKNIFTY/i, multiplier: 30 },
  { pattern: /FINNIFTY/i, multiplier: 65 },
  { pattern: /MIDCPNIFTY/i, multiplier: 120 },
  { pattern: /NIFTY/i, multiplier: 75 },
  { pattern: /SENSEX/i, multiplier: 20 },
];

export const US_FUTURES_CONTRACT_PATTERN =
  /^(?:MES|MNQ|MYM|M2K|MCL|MGC|SIL|ES|NQ|YM|RTY|CL|GC|SI)[FGHJKMNQUVXZ]\d{1,2}$/i;

export const US_FUTURES_ROOT_OR_CONTRACT_PATTERN =
  /^(?:MES|MNQ|MYM|M2K|MCL|MGC|SIL|ES|NQ|YM|RTY|CL|GC|SI)(?:[FGHJKMNQUVXZ]\d{1,2})?$/i;

const UNAMBIGUOUS_FUTURES_ROOTS =
  /^(?:MES|MNQ|MYM|M2K|MCL|MGC|SIL|NQ|YM|RTY|GC)(?:[FGHJKMNQUVXZ]\d{1,2})?$/i;

export function resolveFuturesMultiplier(
  symbol?: string | null,
  context?: { assetClass?: string | null; brokerName?: string | null; price?: number | null }
): number | null {
  const sym = String(symbol || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!sym) return null;

  const isContractCode = US_FUTURES_CONTRACT_PATTERN.test(sym);
  if (!isContractCode) {
    if (!US_FUTURES_ROOT_OR_CONTRACT_PATTERN.test(sym)) return null;
    const isFuturesContext =
      context?.assetClass === "Futures" ||
      context?.assetClass === "Commodities" ||
      /motivewave|tickblaze|sierra|tradovate|ninjatrader|rithmic|futures/i.test(context?.brokerName || "");
    const isUnambiguous = UNAMBIGUOUS_FUTURES_ROOTS.test(sym);
    const isEsPriceScale = sym === "ES" && (context?.price ?? 0) > 500;
    if (!isFuturesContext && !isUnambiguous && !isEsPriceScale) {
      return null;
    }
  }

  for (const entry of FUTURES_INDEX_MULTIPLIERS) {
    if (entry.pattern.test(sym)) return entry.multiplier;
  }
  return null;
}

export function normalizeMarketType(raw?: string | null): MarketTypeOption {
  const s = String(raw || "").toLowerCase().trim();
  if (!s) return "Stocks";
  if (s.includes("binary")) return "Binary";
  if (s.includes("gold") || s.includes("xau")) return "Gold";
  if (s.includes("silver") || s.includes("xag")) return "Silver";
  if (s === "fx" || s.includes("forex") || s.includes("cfd")) return "Forex";
  if (s.includes("crypto")) return "Crypto";
  if (s.includes("future")) return "Futures";
  if (s.includes("option")) return "Options";
  if (s.includes("commod")) return "Commodities";
  if (s.includes("index") || s.includes("indices")) return "Index";
  if (s.includes("other") || s.includes("custom")) return "Others";
  return "Stocks";
}

export function resolveMarketMultiplier(marketType: MarketTypeOption, symbol?: string | null): number {
  const sym = String(symbol || "").trim().toUpperCase();
  if (marketType === "Gold") return 100;
  if (marketType === "Silver") return 5000;
  if (marketType === "Forex") {
    if (sym.includes("XAU") || sym.includes("GOLD")) return 100;
    if (sym.includes("XAG") || sym.includes("SILVER")) return 5000;
    return 100000;
  }
  if (marketType === "Commodities") {
    if (sym.includes("XAG") || sym.includes("SILVER") || sym.startsWith("SI")) return 5000;
    if (sym.includes("OIL") || sym.includes("CRUDE") || sym.startsWith("CL")) return 1000;
    return 100;
  }
  if (marketType === "Futures" || marketType === "Index") {
    for (const entry of FUTURES_INDEX_MULTIPLIERS) {
      if (entry.pattern.test(sym)) return entry.multiplier;
    }
    return 1;
  }
  return 1;
}

export function isProOrPremiumTier(user?: any): boolean {
  if (!user) return false;
  const tier = String(user.tier || user.plan || "").toLowerCase().trim();
  return (
    Boolean(user.isPro) ||
    Boolean(user.isPremium) ||
    tier === "pro" ||
    tier === "premium" ||
    tier === "yearly" ||
    tier === "monthly"
  );
}

export function computeGrossPnl(params: {
  side: "LONG" | "SHORT";
  entryPrice?: number | null;
  exitPrice?: number | null;
  size?: number | null;
  multiplier?: number | null;
  manualGrossPnl?: number | null;
}): number | null {
  if (params.manualGrossPnl !== undefined && params.manualGrossPnl !== null && Number.isFinite(params.manualGrossPnl)) {
    return Number(params.manualGrossPnl.toFixed(2));
  }
  const e = params.entryPrice;
  const ex = params.exitPrice;
  const sz = params.size ?? 1;
  const mult = params.multiplier ?? 1;
  if (e === undefined || e === null || ex === undefined || ex === null || !Number.isFinite(e) || !Number.isFinite(ex)) {
    return null;
  }
  const diff = params.side === "SHORT" ? e - ex : ex - e;
  return Number((diff * sz * mult).toFixed(2));
}

export function computeNetPnl(params: {
  grossPnl?: number | null;
  fees?: number | null;
  manualNetPnl?: number | null;
}): number | null {
  if (params.manualNetPnl !== undefined && params.manualNetPnl !== null && Number.isFinite(params.manualNetPnl)) {
    return Number(params.manualNetPnl.toFixed(2));
  }
  if (params.grossPnl === undefined || params.grossPnl === null || !Number.isFinite(params.grossPnl)) {
    return null;
  }
  const fees = params.fees ?? 0;
  return Number((params.grossPnl - fees).toFixed(2));
}

export function computeRiskAmount(params: {
  side: "LONG" | "SHORT";
  entryPrice?: number | null;
  stopLoss?: number | null;
  size?: number | null;
  multiplier?: number | null;
  explicitRiskAmount?: number | null;
}): number | null {
  if (
    params.explicitRiskAmount !== undefined &&
    params.explicitRiskAmount !== null &&
    Number.isFinite(params.explicitRiskAmount) &&
    params.explicitRiskAmount > 0
  ) {
    return Number(params.explicitRiskAmount.toFixed(2));
  }
  const e = params.entryPrice;
  const sl = params.stopLoss;
  const sz = params.size ?? 1;
  const mult = params.multiplier ?? 1;
  if (e === undefined || e === null || sl === undefined || sl === null || !Number.isFinite(e) || !Number.isFinite(sl)) {
    return null;
  }
  const dist = params.side === "SHORT" ? sl - e : e - sl;
  if (dist <= 0) return null;
  const val = dist * sz * mult;
  return val > 0 ? Number(val.toFixed(2)) : null;
}

export function computePlannedReward(params: {
  side: "LONG" | "SHORT";
  entryPrice?: number | null;
  target?: number | null;
  size?: number | null;
  multiplier?: number | null;
  explicitPlannedReward?: number | null;
}): number | null {
  if (
    params.explicitPlannedReward !== undefined &&
    params.explicitPlannedReward !== null &&
    Number.isFinite(params.explicitPlannedReward) &&
    params.explicitPlannedReward > 0
  ) {
    return Number(params.explicitPlannedReward.toFixed(2));
  }
  const e = params.entryPrice;
  const tp = params.target;
  const sz = params.size ?? 1;
  const mult = params.multiplier ?? 1;
  if (e === undefined || e === null || tp === undefined || tp === null || !Number.isFinite(e) || !Number.isFinite(tp)) {
    return null;
  }
  const dist = params.side === "SHORT" ? e - tp : tp - e;
  if (dist <= 0) return null;
  const val = dist * sz * mult;
  return val > 0 ? Number(val.toFixed(2)) : null;
}

export function computePlannedRr(
  riskAmount?: number | null,
  plannedReward?: number | null,
  priceFallback?: {
    side?: "LONG" | "SHORT";
    entryPrice?: number | null;
    stopLoss?: number | null;
    target?: number | null;
  }
): number | null {
  if (
    riskAmount !== undefined &&
    riskAmount !== null &&
    plannedReward !== undefined &&
    plannedReward !== null &&
    Number.isFinite(riskAmount) &&
    Number.isFinite(plannedReward) &&
    riskAmount > 0 &&
    plannedReward > 0
  ) {
    return Number((plannedReward / riskAmount).toFixed(2));
  }
  if (priceFallback) {
    const e = priceFallback.entryPrice;
    const sl = priceFallback.stopLoss;
    const tp = priceFallback.target;
    if (
      e !== undefined &&
      e !== null &&
      sl !== undefined &&
      sl !== null &&
      tp !== undefined &&
      tp !== null &&
      Number.isFinite(e) &&
      Number.isFinite(sl) &&
      Number.isFinite(tp) &&
      sl > 0 &&
      tp > 0
    ) {
      const isShort = priceFallback.side === "SHORT";
      const riskDist = isShort ? sl - e : e - sl;
      const rewDist = isShort ? e - tp : tp - e;
      if (riskDist > 0 && rewDist > 0) {
        return Number((rewDist / riskDist).toFixed(2));
      }
    }
  }
  return null;
}

export function computeRealizedR(netPnl?: number | null, riskAmount?: number | null): number | null {
  if (
    netPnl === undefined ||
    netPnl === null ||
    riskAmount === undefined ||
    riskAmount === null ||
    !Number.isFinite(netPnl) ||
    !Number.isFinite(riskAmount) ||
    riskAmount <= 0
  ) {
    return null;
  }
  return Number((netPnl / riskAmount).toFixed(2));
}

export type TradeGrade = "A+" | "A" | "B" | "C" | "F";

const TILT_EMOTIONS = new Set([
  "fomo",
  "revenge",
  "angry/revenge",
  "angry",
  "gambling",
  "greed",
  "greedy",
  "panic",
  "fearful",
  "tilt",
]);

function getBenchmark1RPct(marketType?: string | null): number {
  const norm = normalizeMarketType(marketType);
  switch (norm) {
    case "Forex":
      return 0.003; // ~30 pips on major FX pairs
    case "Index":
    case "Futures":
      return 0.005; // 0.50% index/futures swing
    case "Gold":
    case "Silver":
    case "Commodities":
      return 0.006; // 0.60% metals/commodities move
    case "Options":
      return 0.12; // 12% option premium 1R benchmark
    case "Crypto":
      return 0.015; // 1.5% crypto move
    case "Stocks":
    case "Others":
    default:
      return 0.01; // 1.0% equity move
  }
}

/**
 * Institutional & Trading-Journal Execution Grading Engine (A+, A, B, C, F).
 * Evaluates R-Multiple / Planned R:R, Plan Adherence, Emotional Discipline,
 * Risk Definition, and Asset-Class Volatility-Adjusted Efficiency (for raw broker CSVs).
 */
export function computeAutoTradeGrade(params: {
  realizedPnl?: number | null;
  grossPnl?: number | null;
  fees?: number | null;
  riskAmount?: number | null;
  plannedRr?: number | null;
  realizedR?: number | null;
  riskReward?: number | null;
  stopLoss?: number | null;
  target?: number | null;
  followedPlan?: boolean | null;
  brokenRulesCount?: number;
  mistakesCount?: number;
  emotion?: string | null;
  entryPrice?: number | null;
  exitPrice?: number | null;
  size?: number | null;
  multiplier?: number | null;
  marketType?: string | null;
  tradeMode?: "NORMAL" | "BINARY" | string | null;
  payoutPercent?: number | null;
}): TradeGrade {
  const followedPlan = params.followedPlan !== false;
  const brokenRules = params.brokenRulesCount ?? 0;
  const mistakes = params.mistakesCount ?? 0;
  const emotionNorm = String(params.emotion || "").toLowerCase().trim();
  const isTilt = TILT_EMOTIONS.has(emotionNorm);

  const netPnl =
    params.realizedPnl !== undefined && params.realizedPnl !== null && Number.isFinite(params.realizedPnl)
      ? params.realizedPnl
      : null;
  const grossPnl =
    params.grossPnl !== undefined && params.grossPnl !== null && Number.isFinite(params.grossPnl)
      ? params.grossPnl
      : netPnl !== null
      ? netPnl + (params.fees ?? 0)
      : null;
  const fees = Math.max(0, Number(params.fees ?? 0) || 0);
  const feeDrag = grossPnl !== null && grossPnl > 0 ? fees / grossPnl : 0;

  const isBinary =
    params.tradeMode === "BINARY" || normalizeMarketType(params.marketType) === "Binary";

  // 1. Severe Plan / Emotional Breakdown Check
  if (!followedPlan && (isTilt || brokenRules >= 2)) {
    return "F";
  }
  if (brokenRules >= 3) {
    return "F";
  }

  // 2. Binary Options Grading
  if (isBinary) {
    const payout = Number(params.payoutPercent ?? 0) || 0;
    if (!followedPlan || isTilt || brokenRules >= 1) {
      return netPnl !== null && netPnl < 0 ? "F" : "C";
    }
    if (netPnl === null) return "B";
    if (netPnl > 0) {
      if (payout >= 88 && mistakes === 0) return "A+";
      if (payout >= 75 && mistakes === 0) return "A";
      return "B";
    }
    if (netPnl === 0) return "B";
    // Controlled 1-stake binary loss with plan adherence
    return mistakes > 0 ? "C" : "B";
  }

  // 3. Exact R-Multiple / Planned R:R Grading (when Risk or SL is defined)
  const riskAmt =
    params.riskAmount !== undefined && params.riskAmount !== null && params.riskAmount > 0
      ? params.riskAmount
      : null;
  const effR =
    params.realizedR !== undefined && params.realizedR !== null && Number.isFinite(params.realizedR)
      ? params.realizedR
      : netPnl !== null && riskAmt !== null
      ? netPnl / riskAmt
      : null;
  const planR =
    params.plannedRr !== undefined && params.plannedRr !== null && params.plannedRr > 0
      ? params.plannedRr
      : params.riskReward !== undefined && params.riskReward !== null && params.riskReward > 0 && effR === null
      ? params.riskReward
      : null;

  if (effR !== null) {
    if (effR <= -1.75) return "F";
    if (!followedPlan || isTilt || brokenRules >= 1) {
      // Rule-breaking trades cannot earn A/B even if profitable by luck
      return effR <= -1.05 ? "F" : "C";
    }
    if (effR >= 2.0 && mistakes === 0 && feeDrag <= 0.4) return "A+";
    if (planR !== null && planR >= 2.0 && effR >= planR * 0.9 && mistakes === 0) return "A+";
    if (effR >= 1.2 && mistakes === 0) return "A";
    if (planR !== null && planR >= 1.5 && effR >= 0.9 && mistakes === 0) return "A";
    if (effR >= 0) return mistakes > 0 ? "C" : "B";
    // Controlled stop-out within ~1R (-1.08R tolerance for slippage/fees)
    if (effR >= -1.08) {
      if (mistakes > 0) return "C";
      if (planR !== null && planR < 1.0) return "C";
      return "B";
    }
    return "C";
  }

  // Open / Planned trade (not yet closed, no netPnl, but has Planned R:R)
  if (netPnl === null && planR !== null) {
    if (!followedPlan || isTilt || brokenRules >= 1) return "C";
    if (planR >= 2.5 && mistakes === 0) return "A+";
    if (planR >= 1.75 && mistakes === 0) return "A";
    if (planR >= 1.0) return "B";
    return "C";
  }

  // 4. Broker CSV / Manual Trade without explicit Stop Loss:
  // Evaluate volatility-normalized implied R from notional exposure & net P&L
  if (netPnl !== null) {
    if (!followedPlan || isTilt || brokenRules >= 1) {
      return netPnl < 0 ? "F" : "C";
    }
    const ep = Number(params.entryPrice ?? 0);
    const sz = Math.abs(Number(params.size ?? 1)) || 1;
    const mult = Math.abs(Number(params.multiplier ?? 1)) || 1;
    const notional = ep > 0 ? ep * sz * mult : 0;
    const bench1R = notional > 0 ? notional * getBenchmark1RPct(params.marketType) : 0;

    if (bench1R > 0) {
      const impliedR = netPnl / bench1R;
      if (impliedR >= 2.0 && feeDrag <= 0.35 && mistakes === 0) return "A+";
      if (impliedR >= 1.0 && feeDrag <= 0.5 && mistakes === 0) return "A";
      if (netPnl >= 0) return mistakes > 0 ? "C" : "B";
      if (impliedR <= -1.75) return "F";
      return "C";
    }

    if (netPnl > 0) return feeDrag <= 0.35 && mistakes === 0 ? "A" : "B";
    if (netPnl === 0) return "B";
    return "C";
  }

  return "B";
}

export function deriveTradeTypeFromHold(
  entryIso?: string | Date | null,
  exitIso?: string | Date | null,
  fileHint?: string | null
): "Scalp" | "Day" | "Swing" | "Positional" {
  if (fileHint) {
    if (/scalp/i.test(fileHint)) return "Scalp";
    if (/swing/i.test(fileHint)) return "Swing";
    if (/position/i.test(fileHint)) return "Positional";
    if (/intraday|\bday\b/i.test(fileHint)) return "Day";
  }
  if (entryIso && exitIso) {
    const start = new Date(entryIso);
    const end = new Date(exitIso);
    if (!isNaN(start.getTime()) && !isNaN(end.getTime()) && end.getTime() >= start.getTime()) {
      const mins = (end.getTime() - start.getTime()) / 60000;
      if (mins <= 15) return "Scalp";
      const sameDay =
        start.getFullYear() === end.getFullYear() &&
        start.getMonth() === end.getMonth() &&
        start.getDate() === end.getDate();
      if (sameDay || mins < 18 * 60) return "Day";
      if (mins <= 14 * 24 * 60) return "Swing";
      return "Positional";
    }
  }
  return "Day";
}
