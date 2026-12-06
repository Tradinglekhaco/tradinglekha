"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Calculator,
  ShieldCheck,
  Copy,
  Check,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";
import { playSound } from "@/lib/sound";
import { formatCompactCurrencyBySystem, formatCompactNumber } from "@/lib/utils";

interface RiskCalculatorInlineProps {
  currency?: "INR" | "USD";
  activeCurrency?: "INR" | "USD";
  initialCapital?: number;
  onCurrencyChange?: (c: "INR" | "USD") => void;
}

export function RiskCalculatorInline({
  currency = "INR",
  activeCurrency: propActiveCurrency,
  initialCapital,
  onCurrencyChange,
}: RiskCalculatorInlineProps) {
  const effectiveCurrency = propActiveCurrency || currency;
  const [activeCurrency, setActiveCurrency] = useState<"INR" | "USD">(effectiveCurrency);
  const [accountCapitalStr, setAccountCapitalStr] = useState<string>(
    String(initialCapital || (effectiveCurrency === "INR" ? 500000 : 25000))
  );
  const [riskPercent, setRiskPercent] = useState<number>(1.0);
  const [entryPriceStr, setEntryPriceStr] = useState<string>(effectiveCurrency === "INR" ? "2450" : "185");
  const [stopLossPriceStr, setStopLossPriceStr] = useState<string>(effectiveCurrency === "INR" ? "2420" : "180");
  const [targetPriceStr, setTargetPriceStr] = useState<string>(effectiveCurrency === "INR" ? "2525" : "197.5");
  const [marketType, setMarketType] = useState<
    "stocks" | "forex" | "crypto" | "futures" | "options" | "cfds"
  >("stocks");
  const [lotMultiplier, setLotMultiplier] = useState<number>(1);
  const [copied, setCopied] = useState<boolean>(false);

  const marketTypeOptions = [
    {
      id: "stocks" as const,
      label: "Stocks",
      defaultLot: 1,
      hint: "1 unit = 1 share.",
    },
    {
      id: "forex" as const,
      label: "Forex",
      defaultLot: 1000,
      hint: "1,000 = micro lot · 100,000 = standard lot.",
    },
    {
      id: "crypto" as const,
      label: "Crypto",
      defaultLot: 1,
      hint: "1 unit = 1 coin or contract.",
    },
    {
      id: "futures" as const,
      label: "Futures",
      defaultLot: activeCurrency === "INR" ? 25 : 1,
      hint:
        activeCurrency === "INR"
          ? "1 lot = 25 units (editable per contract)."
          : "1 contract = 1 unit (editable per symbol).",
    },
    {
      id: "options" as const,
      label: "Options",
      defaultLot: activeCurrency === "INR" ? 75 : 100,
      hint:
        activeCurrency === "INR"
          ? "1 lot = 75 units (editable per index)."
          : "1 contract = 100 shares.",
    },
    {
      id: "cfds" as const,
      label: "CFDs",
      defaultLot: 1,
      hint: "1 unit = 1 CFD contract.",
    },
  ];

  const activeMarketOption =
    marketTypeOptions.find((m) => m.id === marketType) || marketTypeOptions[0];

  useEffect(() => {
    queueMicrotask(() => {
      const nextCurr = propActiveCurrency || currency;
      setActiveCurrency(nextCurr);
      if (!initialCapital) {
        setAccountCapitalStr(nextCurr === "INR" ? "500000" : "25000");
        setEntryPriceStr(nextCurr === "INR" ? "2450" : "185");
        setStopLossPriceStr(nextCurr === "INR" ? "2420" : "180");
        setTargetPriceStr(nextCurr === "INR" ? "2525" : "197.5");
      }
    });
  }, [currency, propActiveCurrency, initialCapital]);

  // Numeric parsing
  const accountCapital = Math.max(0, parseFloat(accountCapitalStr) || 0);
  const entryPrice = Math.max(0, parseFloat(entryPriceStr) || 0);
  const stopLossPrice = Math.max(0, parseFloat(stopLossPriceStr) || 0);
  const targetPrice = Math.max(0, parseFloat(targetPriceStr) || 0);

  // Math
  const currSym = activeCurrency === "INR" ? "₹" : "$";
  const riskAmount = (accountCapital * riskPercent) / 100;
  const slDistance = Math.abs(entryPrice - stopLossPrice);
  const targetDistance = Math.abs(targetPrice - entryPrice);
  const slPercent = entryPrice > 0 ? (slDistance / entryPrice) * 100 : 0;
  const targetPercent = entryPrice > 0 ? (targetDistance / entryPrice) * 100 : 0;

  const rawQty = slDistance > 0 ? Math.floor(riskAmount / slDistance) : 0;
  const lots = lotMultiplier > 1 ? Math.floor(rawQty / lotMultiplier) : rawQty;
  const effectiveQty = lotMultiplier > 1 ? lots * lotMultiplier : rawQty;

  const actualRisk = effectiveQty * slDistance;
  const potentialReward = effectiveQty * targetDistance;
  const rrNumeric = slDistance > 0 ? targetDistance / slDistance : 0;
  const riskRewardRatio = rrNumeric.toFixed(2);

  const handleCopy = () => {
    playSound("click");
    navigator.clipboard.writeText(String(effectiveQty));
    setCopied(true);
    toast.success(`Copied quantity: ${effectiveQty} units`);
    setTimeout(() => setCopied(false), 2000);
  };

  const quickCapitalPresets =
    activeCurrency === "INR"
      ? [100000, 250000, 500000, 1000000, 2500000]
      : [10000, 25000, 50000, 100000, 250000];

  const formatCapitalLabel = (val: number) => {
    if (activeCurrency === "INR") {
      if (val >= 10000000) return `${val / 10000000}Cr`;
      if (val >= 100000) return `${val / 100000}L`;
      return `${val / 1000}k`;
    }
    return `$${val >= 1000 ? `${val / 1000}k` : val}`;
  };

  const isHighRisk = riskPercent > 2.0;
  const isSuboptimalRR = rrNumeric < 1.5;

  return (
    <div className="rounded-2xl border border-border bg-card shadow-xs p-5 sm:p-7 space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-border">
        <div>
          <h3 className="text-lg sm:text-xl font-bold text-foreground tracking-tight">
            Institutional Risk &amp; Position Sizing Workbench
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Calculate exact lot &amp; unit size from your stop-loss distance.
          </p>
        </div>

        {/* Currency Switcher with Magnetic Pill */}
        <div className="flex items-center gap-1 self-start sm:self-auto bg-secondary/60 p-1 rounded-xl border border-border text-xs relative shrink-0">
          {(["USD", "INR"] as const).map((c) => {
            const isActive = activeCurrency === c;
            return (
              <button
                key={c}
                type="button"
                onClick={() => {
                  playSound("click");
                  setActiveCurrency(c);
                  onCurrencyChange?.(c);
                }}
                className={`relative px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors duration-150 cursor-pointer select-none ${
                  isActive ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="risk-calculator-currency-magnetic-pill"
                    className="absolute inset-0 bg-card rounded-lg border border-border shadow-xs"
                    transition={{ type: "spring", stiffness: 450, damping: 32 }}
                  />
                )}
                <span className="relative z-10">{c}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Grid: Inputs on Left (7 cols), Results Card on Right (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ========================================================================= */}
        {/* LEFT COLUMN: PARAMETERS & SLIDERS (7 COLS)                                */}
        {/* ========================================================================= */}
        <div className="lg:col-span-7 space-y-5">
          {/* Account Capital */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label className="font-bold text-foreground">Total Trading Capital</label>
              <div className="flex items-center gap-1.5">
                {quickCapitalPresets.map((preset) => (
                  <motion.button
                    key={preset}
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={() => {
                      playSound("click");
                      setAccountCapitalStr(String(preset));
                    }}
                    className={`px-2 py-0.5 rounded-md font-mono text-[10px] border transition-colors cursor-pointer select-none ${
                      accountCapital === preset
                        ? "bg-secondary text-foreground font-bold border-border shadow-2xs"
                        : "bg-muted/40 border border-border/60 hover:border-border text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {formatCapitalLabel(preset)}
                  </motion.button>
                ))}
              </div>
            </div>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground font-mono font-bold text-sm">
                {currSym}
              </span>
              <input
                type="text"
                inputMode="decimal"
                placeholder="0"
                value={accountCapitalStr}
                onChange={(e) => {
                  const val = e.target.value;
                  // Allow clean backspace to empty string without stuck 0
                  if (val === "" || /^\d*\.?\d*$/.test(val)) {
                    setAccountCapitalStr(val);
                  }
                }}
                className="w-full pl-8 pr-3.5 py-2.5 rounded-xl border border-border bg-background font-mono text-sm font-bold text-foreground focus:outline-hidden focus:ring-1 focus:ring-emerald-500/40"
              />
            </div>
          </div>

          {/* Risk Percentage Slider */}
          <div className="p-4 rounded-xl bg-card border border-border space-y-3 shadow-xs">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5">
                <ShieldCheck size={14} strokeWidth={1.75} className={isHighRisk ? "text-rose-500" : "text-emerald-500"} />
                <span className="font-bold text-foreground">Max Risk Per Trade</span>
              </div>
              <div className="flex items-center gap-2 font-mono">
                <span
                  className="text-muted-foreground"
                  title={`${currSym}${Math.round(riskAmount).toLocaleString(activeCurrency === "INR" ? "en-IN" : "en-US")}`}
                >
                  {Math.abs(riskAmount) >= (activeCurrency === "INR" ? 100000 : 1000000)
                    ? formatCompactCurrencyBySystem(riskAmount, activeCurrency)
                    : `${currSym}${Math.round(riskAmount).toLocaleString(activeCurrency === "INR" ? "en-IN" : "en-US")}`}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-md font-bold text-xs border ${
                    isHighRisk
                      ? "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20"
                      : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                  }`}
                >
                  {riskPercent.toFixed(1)}%
                </span>
              </div>
            </div>

            {/* Slider */}
            <input
              type="range"
              min="0.25"
              max="5.0"
              step="0.25"
              value={riskPercent}
              onChange={(e) => setRiskPercent(Number(e.target.value))}
              className="w-full h-1.5 bg-muted rounded-lg appearance-none cursor-pointer accent-emerald-500"
            />

            {/* Quick Presets */}
            <div className="flex items-center justify-between text-[11px] font-mono text-muted-foreground pt-1">
              {[0.5, 1.0, 1.5, 2.0, 3.0].map((p) => (
                <motion.button
                  key={p}
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => {
                    playSound("click");
                    setRiskPercent(p);
                  }}
                  className={`px-2 py-0.5 rounded-md font-mono text-xs transition-colors cursor-pointer select-none ${
                    riskPercent === p
                      ? "bg-secondary text-foreground border border-border font-bold shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {p}%
                </motion.button>
              ))}
            </div>
          </div>

          {/* Price Triad: Entry, Stop-Loss, Target */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            {/* Entry Price */}
            <div className="p-3 rounded-xl bg-card border border-border space-y-1.5 shadow-2xs">
              <label className="text-[11px] font-mono font-bold text-muted-foreground uppercase">
                Entry Price
              </label>
              <div className="relative">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground font-mono text-xs">
                  {currSym}
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="0"
                  value={entryPriceStr}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === "" || /^\d*\.?\d*$/.test(val)) {
                      setEntryPriceStr(val);
                    }
                  }}
                  className="w-full pl-6 pr-2 py-1.5 rounded-lg border border-border bg-background font-mono text-xs font-bold text-foreground focus:outline-hidden focus:ring-1 focus:ring-emerald-500/40"
                />
              </div>
            </div>

            {/* Stop Loss Price */}
            <div className="p-3 rounded-xl bg-card border border-border space-y-1.5 shadow-2xs">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-mono font-bold text-rose-600 dark:text-rose-400 uppercase">
                  Stop Loss
                </label>
                <span className="text-[10px] font-mono text-rose-500/80">
                  -{slPercent.toFixed(1)}%
                </span>
              </div>
              <div className="relative">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground font-mono text-xs">
                  {currSym}
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="0"
                  value={stopLossPriceStr}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === "" || /^\d*\.?\d*$/.test(val)) {
                      setStopLossPriceStr(val);
                    }
                  }}
                  className="w-full pl-6 pr-2 py-1.5 rounded-lg border border-rose-500/30 bg-background font-mono text-xs font-bold text-rose-600 dark:text-rose-400 focus:outline-hidden focus:ring-1 focus:ring-rose-500/40"
                />
              </div>
            </div>

            {/* Target Price */}
            <div className="p-3 rounded-xl bg-card border border-border space-y-1.5 shadow-2xs">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-mono font-bold text-emerald-600 dark:text-emerald-400 uppercase">
                  Target Price
                </label>
                <span className="text-[10px] font-mono text-emerald-500/80">
                  +{targetPercent.toFixed(1)}%
                </span>
              </div>
              <div className="relative">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground font-mono text-xs">
                  {currSym}
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="0"
                  value={targetPriceStr}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === "" || /^\d*\.?\d*$/.test(val)) {
                      setTargetPriceStr(val);
                    }
                  }}
                  className="w-full pl-6 pr-2 py-1.5 rounded-lg border border-emerald-500/30 bg-background font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400 focus:outline-hidden focus:ring-1 focus:ring-emerald-500/40"
                />
              </div>
            </div>
          </div>

          {/* Asset-Based Market Type & Lot / Contract Size Selector */}
          <div className="p-4 rounded-2xl bg-card border border-border space-y-4 shadow-2xs">
            <div className="space-y-2.5">
              <span className="text-xs font-semibold text-foreground block">
                Market Type
              </span>
              <div className="grid grid-cols-3 gap-2">
                {marketTypeOptions.map((item) => {
                  const active = marketType === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        playSound("click");
                        setMarketType(item.id);
                        setLotMultiplier(item.defaultLot);
                      }}
                      className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold border transition-all cursor-pointer select-none text-center ${
                        active
                          ? "bg-foreground text-background border-foreground shadow-xs font-bold"
                          : "bg-secondary/60 hover:bg-secondary text-foreground border-border"
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-border/70 pt-3.5 space-y-2">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <span className="text-xs sm:text-sm font-bold text-foreground block">
                    Lot / Contract Size
                  </span>
                  <span className="text-[11px] text-muted-foreground block">
                    Units per lot or contract
                  </span>
                </div>
                <input
                  type="number"
                  min={1}
                  value={lotMultiplier}
                  onChange={(e) => {
                    const v = Math.max(1, parseInt(e.target.value || "1", 10) || 1);
                    setLotMultiplier(v);
                  }}
                  aria-label="Lot or contract size"
                  className="w-24 h-9 px-3 rounded-full border border-border bg-secondary/40 font-mono text-xs sm:text-sm font-bold text-foreground text-center focus:outline-hidden focus:border-primary"
                />
              </div>
              <p className="text-[11px] text-muted-foreground">
                {activeMarketOption.hint}
              </p>
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* RIGHT COLUMN: SIZING RESULTS & RISK-REWARD ENGINE (5 COLS)                */}
        {/* ========================================================================= */}
        <div className="lg:col-span-5 p-6 rounded-2xl border border-border bg-muted/20 dark:bg-muted/10 space-y-5 shadow-xs">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <span className="text-xs font-mono uppercase tracking-wider text-muted-foreground font-bold">
              Position Sizing Output
            </span>
            <span
              className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md border ${
                isSuboptimalRR
                  ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
                  : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
              }`}
            >
              R:R 1:{riskRewardRatio}
            </span>
          </div>

          {/* Main Quantity Callout */}
          <div className="p-4 rounded-xl bg-card border border-border text-center space-y-2 relative overflow-hidden shadow-xs">
            <span className="text-xs text-muted-foreground font-mono block">Recommended Position Size</span>
            <div className="flex items-center justify-center gap-2">
              <span
                className="text-3xl sm:text-4xl font-black font-mono tracking-tight text-foreground truncate max-w-full"
                title={effectiveQty.toLocaleString(activeCurrency === "INR" ? "en-IN" : "en-US")}
              >
                {effectiveQty >= (activeCurrency === "INR" ? 100000 : 1000000)
                  ? formatCompactNumber(effectiveQty, activeCurrency, { maximumFractionDigits: 2 })
                  : effectiveQty.toLocaleString(activeCurrency === "INR" ? "en-IN" : "en-US")}
              </span>
              <span className="text-sm font-bold text-muted-foreground">units</span>
            </div>

            {lotMultiplier > 1 && (
              <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400 font-bold block">
                = {lots} {lots === 1 ? "Lot" : "Lots"} ({lotMultiplier} per lot)
              </span>
            )}

            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={handleCopy}
              className={`mt-2 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer border select-none ${
                copied
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                  : "bg-secondary text-foreground hover:bg-secondary/80 border-border shadow-xs"
              }`}
            >
              {copied ? (
                <Check size={13} strokeWidth={2} className="text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Copy size={13} strokeWidth={1.75} />
              )}
              <span>{copied ? "Copied" : "Copy Quantity"}</span>
            </motion.button>
          </div>

          {/* Breakdown Stats */}
          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between py-1.5 border-b border-border">
              <span className="text-muted-foreground">Total Capital at Risk:</span>
              <span
                className="font-mono font-bold text-rose-600 dark:text-rose-400"
                title={`${currSym}${Math.round(actualRisk).toLocaleString(activeCurrency === "INR" ? "en-IN" : "en-US")}`}
              >
                {Math.abs(actualRisk) >= (activeCurrency === "INR" ? 100000 : 1000000)
                  ? formatCompactCurrencyBySystem(actualRisk, activeCurrency)
                  : `${currSym}${Math.round(actualRisk).toLocaleString(activeCurrency === "INR" ? "en-IN" : "en-US")}`}
              </span>
            </div>

            <div className="flex items-center justify-between py-1.5 border-b border-border">
              <span className="text-muted-foreground">Potential Profit Target:</span>
              <span
                className="font-mono font-bold text-emerald-600 dark:text-emerald-400"
                title={`+${currSym}${Math.round(potentialReward).toLocaleString(activeCurrency === "INR" ? "en-IN" : "en-US")}`}
              >
                {Math.abs(potentialReward) >= (activeCurrency === "INR" ? 100000 : 1000000)
                  ? formatCompactCurrencyBySystem(potentialReward, activeCurrency, { showPlus: true })
                  : `+${currSym}${Math.round(potentialReward).toLocaleString(activeCurrency === "INR" ? "en-IN" : "en-US")}`}
              </span>
            </div>

            <div className="flex items-center justify-between py-1.5">
              <span className="text-muted-foreground">Risk per Share / Point:</span>
              <span className="font-mono font-semibold text-foreground">
                {currSym}
                {slDistance.toFixed(2)}
              </span>
            </div>
          </div>

          {/* Warning / Health Status Banner */}
          {isHighRisk && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-600 dark:text-rose-400 flex items-center gap-2">
              <AlertTriangle size={15} strokeWidth={1.75} className="shrink-0" />
              <span>Risk &gt; 2% capital triggers an institutional overexposure penalty.</span>
            </div>
          )}

          {isSuboptimalRR && !isHighRisk && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-600 dark:text-amber-400 flex items-center gap-2">
              <AlertTriangle size={15} strokeWidth={1.75} className="shrink-0" />
              <span>Risk:Reward is below 1:1.5. Professional playbooks require &gt;= 1:2.0.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
