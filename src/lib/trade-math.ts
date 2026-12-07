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

const FUTURES_INDEX_MULTIPLIERS: Array<{ pattern: RegExp; multiplier: number }> = [
  { pattern: /^MES\b/i, multiplier: 5 },
  { pattern: /^MNQ\b/i, multiplier: 2 },
  { pattern: /^MYM\b/i, multiplier: 0.5 },
  { pattern: /^M2K\b/i, multiplier: 5 },
  { pattern: /^ES\b/i, multiplier: 50 },
  { pattern: /^NQ\b/i, multiplier: 20 },
  { pattern: /^YM\b/i, multiplier: 5 },
  { pattern: /^RTY\b/i, multiplier: 50 },
  { pattern: /^CL\b|CRUDE/i, multiplier: 1000 },
  { pattern: /^GC\b|XAU|GOLD/i, multiplier: 100 },
  { pattern: /^SI\b|XAG|SILVER/i, multiplier: 5000 },
  { pattern: /BANKNIFTY/i, multiplier: 30 },
  { pattern: /FINNIFTY/i, multiplier: 65 },
  { pattern: /MIDCPNIFTY/i, multiplier: 120 },
  { pattern: /NIFTY/i, multiplier: 75 },
  { pattern: /SENSEX/i, multiplier: 20 },
];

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

export function computePlannedRr(riskAmount?: number | null, plannedReward?: number | null): number | null {
  if (
    riskAmount === undefined ||
    riskAmount === null ||
    plannedReward === undefined ||
    plannedReward === null ||
    !Number.isFinite(riskAmount) ||
    !Number.isFinite(plannedReward) ||
    riskAmount <= 0 ||
    plannedReward <= 0
  ) {
    return null;
  }
  return Number((plannedReward / riskAmount).toFixed(2));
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
