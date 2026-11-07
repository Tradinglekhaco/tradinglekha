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

interface RiskCalculatorInlineProps {
  currency?: "INR" | "USD";
  initialCapital?: number;
}

export function RiskCalculatorInline({
  currency = "INR",
  initialCapital,
}: RiskCalculatorInlineProps) {
  const [activeCurrency, setActiveCurrency] = useState<"INR" | "USD">(currency);
  const [accountCapital, setAccountCapital] = useState<number>(
    initialCapital || (currency === "INR" ? 500000 : 25000)
  );
  const [riskPercent, setRiskPercent] = useState<number>(1.0);
  const [entryPrice, setEntryPrice] = useState<number>(currency === "INR" ? 2450 : 185);
  const [stopLossPrice, setStopLossPrice] = useState<number>(currency === "INR" ? 2420 : 180);
  const [targetPrice, setTargetPrice] = useState<number>(currency === "INR" ? 2525 : 197.5);
  const [lotMultiplier, setLotMultiplier] = useState<number>(1);
  const [copied, setCopied] = useState<boolean>(false);

  useEffect(() => {
    queueMicrotask(() => {
      setActiveCurrency(currency);
      if (!initialCapital) {
        setAccountCapital(currency === "INR" ? 500000 : 25000);
        setEntryPrice(currency === "INR" ? 2450 : 185);
        setStopLossPrice(currency === "INR" ? 2420 : 180);
        setTargetPrice(currency === "INR" ? 2525 : 197.5);
      }
    });
  }, [currency, initialCapital]);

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
    <div className="rounded-2xl border border-[#262926] bg-[#191A19] p-5 sm:p-7 space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#262926]">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-[#13261a] text-[#4ade80] border border-[#1e3f2b]">
              <Calculator size={18} strokeWidth={1.75} />
            </span>
            <h3 className="text-xl font-black text-[#F4F4F2] tracking-tight">
              Institutional Risk &amp; Position Sizing Workbench
            </h3>
          </div>
          <p className="text-xs text-[#A1A1AA] mt-0.5">
            Strict capital protection: Calculate lot size from stop-loss distance, never from gut feeling.
          </p>
        </div>

        {/* Currency Switcher with Magnetic Pill */}
        <div className="flex items-center gap-1 self-start sm:self-auto bg-[#141514] p-1 rounded-xl border border-[#262926] text-xs relative shrink-0">
          {(["USD", "INR"] as const).map((c) => {
            const isActive = activeCurrency === c;
            return (
              <button
                key={c}
                type="button"
                onClick={() => {
                  playSound("click");
                  setActiveCurrency(c);
                }}
                className={`relative px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors duration-150 cursor-pointer select-none ${
                  isActive ? "text-[#F4F4F2]" : "text-[#71717A] hover:text-[#A1A1AA]"
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="risk-calculator-currency-magnetic-pill"
                    className="absolute inset-0 bg-[#191A19] rounded-lg border border-[#262926]"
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
              <label className="font-bold text-[#F4F4F2]">Total Trading Capital</label>
              <div className="flex items-center gap-1.5">
                {quickCapitalPresets.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      playSound("click");
                      setAccountCapital(preset);
                    }}
                    className={`px-2 py-0.5 rounded-md font-mono text-[10px] border transition-colors cursor-pointer ${
                      accountCapital === preset
                        ? "bg-[#202220] border-[#343834] text-[#F4F4F2] font-bold"
                        : "bg-[#141514] border border-[#262926] hover:border-[#343834] text-[#A1A1AA] hover:text-[#F4F4F2]"
                    }`}
                  >
                    {formatCapitalLabel(preset)}
                  </button>
                ))}
              </div>
            </div>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#71717A] font-mono font-bold text-sm">
                {currSym}
              </span>
              <input
                type="number"
                value={accountCapital}
                onChange={(e) => setAccountCapital(Math.max(0, Number(e.target.value)))}
                className="w-full pl-8 pr-3.5 py-2.5 rounded-xl border border-[#262926] bg-[#141514] font-mono text-sm font-bold text-[#F4F4F2] focus:outline-hidden focus:border-[#343834]"
              />
            </div>
          </div>

          {/* Risk Percentage Slider */}
          <div className="p-4 rounded-xl bg-[#141514] border border-[#262926] space-y-3">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5">
                <ShieldCheck size={14} strokeWidth={1.75} className={isHighRisk ? "text-rose-400" : "text-emerald-400"} />
                <span className="font-bold text-[#F4F4F2]">Max Risk Per Trade</span>
              </div>
              <div className="flex items-center gap-2 font-mono">
                <span className="text-[#A1A1AA]">
                  {currSym}
                  {Math.round(riskAmount).toLocaleString()}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-md font-bold text-xs border ${
                    isHighRisk
                      ? "bg-[#2b1418] text-[#f87171] border-[#4d2027]"
                      : "bg-[#13261a] text-[#4ade80] border-[#1e3f2b]"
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
              className="w-full h-1.5 bg-[#202220] rounded-lg appearance-none cursor-pointer accent-[#22c55e]"
            />

            {/* Quick Presets */}
            <div className="flex items-center justify-between text-[11px] font-mono text-[#71717A] pt-1">
              {[0.5, 1.0, 1.5, 2.0, 3.0].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    playSound("click");
                    setRiskPercent(p);
                  }}
                  className={`px-2 py-0.5 rounded-md font-mono text-xs transition-colors cursor-pointer ${
                    riskPercent === p
                      ? "bg-[#202220] border border-[#343834] text-[#F4F4F2] font-bold"
                      : "text-[#71717A] hover:text-[#A1A1AA]"
                  }`}
                >
                  {p}%
                </button>
              ))}
            </div>
          </div>

          {/* Price Triad: Entry, Stop-Loss, Target */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            {/* Entry Price */}
            <div className="p-3 rounded-xl bg-[#141514] border border-[#262926] space-y-1.5">
              <label className="text-[11px] font-mono font-bold text-[#A1A1AA] uppercase">
                Entry Price
              </label>
              <div className="relative">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#71717A] font-mono text-xs">
                  {currSym}
                </span>
                <input
                  type="number"
                  step="any"
                  value={entryPrice}
                  onChange={(e) => setEntryPrice(Math.max(0, Number(e.target.value)))}
                  className="w-full pl-6 pr-2 py-1.5 rounded-lg border border-[#262926] bg-[#191A19] font-mono text-xs font-bold text-[#F4F4F2] focus:outline-hidden focus:border-[#343834]"
                />
              </div>
            </div>

            {/* Stop Loss Price */}
            <div className="p-3 rounded-xl bg-[#141514] border border-[#262926] space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-mono font-bold text-[#f87171] uppercase">
                  Stop Loss
                </label>
                <span className="text-[10px] font-mono text-[#71717A]">
                  -{slPercent.toFixed(1)}%
                </span>
              </div>
              <div className="relative">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#71717A] font-mono text-xs">
                  {currSym}
                </span>
                <input
                  type="number"
                  step="any"
                  value={stopLossPrice}
                  onChange={(e) => setStopLossPrice(Math.max(0, Number(e.target.value)))}
                  className="w-full pl-6 pr-2 py-1.5 rounded-lg border border-[#262926] bg-[#191A19] font-mono text-xs font-bold text-[#f87171] focus:outline-hidden focus:border-[#4d2027]"
                />
              </div>
            </div>

            {/* Target Price */}
            <div className="p-3 rounded-xl bg-[#141514] border border-[#262926] space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-mono font-bold text-[#4ade80] uppercase">
                  Target Price
                </label>
                <span className="text-[10px] font-mono text-[#71717A]">
                  +{targetPercent.toFixed(1)}%
                </span>
              </div>
              <div className="relative">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#71717A] font-mono text-xs">
                  {currSym}
                </span>
                <input
                  type="number"
                  step="any"
                  value={targetPrice}
                  onChange={(e) => setTargetPrice(Math.max(0, Number(e.target.value)))}
                  className="w-full pl-6 pr-2 py-1.5 rounded-lg border border-[#262926] bg-[#191A19] font-mono text-xs font-bold text-[#4ade80] focus:outline-hidden focus:border-[#1e3f2b]"
                />
              </div>
            </div>
          </div>

          {/* Instrument Lot Multiplier */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-[#141514] border border-[#262926] text-xs">
            <span className="font-bold text-[#F4F4F2]">Lot / Contract Size Multiplier</span>
            <div className="flex items-center gap-1.5 font-mono text-xs">
              {[1, 25, 50, 75, 100].map((mult) => (
                <button
                  key={mult}
                  type="button"
                  onClick={() => {
                    playSound("click");
                    setLotMultiplier(mult);
                  }}
                  className={`px-2.5 py-1 rounded-lg border font-mono transition-colors cursor-pointer ${
                    lotMultiplier === mult
                      ? "bg-[#202220] border-[#343834] text-[#F4F4F2] font-bold"
                      : "bg-[#191A19] border-[#262926] text-[#A1A1AA] hover:text-[#F4F4F2] hover:border-[#343834]"
                  }`}
                >
                  {mult === 1 ? "1 (EQ)" : `${mult}`}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* RIGHT COLUMN: SIZING RESULTS & RISK-REWARD ENGINE (5 COLS)                */}
        {/* ========================================================================= */}
        <div className="lg:col-span-5 p-6 rounded-2xl border border-[#262926] bg-[#191A19] space-y-5">
          <div className="flex items-center justify-between border-b border-[#262926] pb-3">
            <span className="text-xs font-mono uppercase tracking-wider text-[#71717A] font-bold">
              Position Sizing Output
            </span>
            <span
              className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md border ${
                isSuboptimalRR
                  ? "bg-[#291e0f] text-[#fbbf24] border-[#4a3518]"
                  : "bg-[#13261a] text-[#4ade80] border-[#1e3f2b]"
              }`}
            >
              R:R 1:{riskRewardRatio}
            </span>
          </div>

          {/* Main Quantity Callout */}
          <div className="p-4 rounded-xl bg-[#141514] border border-[#262926] text-center space-y-2 relative overflow-hidden">
            <span className="text-xs text-[#A1A1AA] font-mono block">Recommended Position Size</span>
            <div className="flex items-center justify-center gap-2">
              <span className="text-4xl font-black font-mono tracking-tight text-[#F4F4F2]">
                {effectiveQty.toLocaleString()}
              </span>
              <span className="text-sm font-bold text-[#71717A]">units</span>
            </div>

            {lotMultiplier > 1 && (
              <span className="text-xs font-mono text-[#4ade80] font-bold block">
                = {lots} {lots === 1 ? "Lot" : "Lots"} ({lotMultiplier} per lot)
              </span>
            )}

            <button
              type="button"
              onClick={handleCopy}
              className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#202220] hover:bg-[#262926] text-[#F4F4F2] text-xs font-bold transition-colors cursor-pointer border border-[#262926] hover:border-[#343834]"
            >
              {copied ? (
                <Check size={13} strokeWidth={1.75} className="text-[#4ade80]" />
              ) : (
                <Copy size={13} strokeWidth={1.75} />
              )}
              <span>{copied ? "Copied" : "Copy Quantity"}</span>
            </button>
          </div>

          {/* Breakdown Stats */}
          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between py-1.5 border-b border-[#262926]">
              <span className="text-[#A1A1AA]">Total Capital at Risk:</span>
              <span className="font-mono font-bold text-[#f87171]">
                {currSym}
                {Math.round(actualRisk).toLocaleString()}
              </span>
            </div>

            <div className="flex items-center justify-between py-1.5 border-b border-[#262926]">
              <span className="text-[#A1A1AA]">Potential Profit Target:</span>
              <span className="font-mono font-bold text-[#4ade80]">
                +{currSym}
                {Math.round(potentialReward).toLocaleString()}
              </span>
            </div>

            <div className="flex items-center justify-between py-1.5">
              <span className="text-[#A1A1AA]">Risk per Share / Point:</span>
              <span className="font-mono font-semibold text-[#F4F4F2]">
                {currSym}
                {slDistance.toFixed(2)}
              </span>
            </div>
          </div>

          {/* Warning / Health Status Banner */}
          {isHighRisk && (
            <div className="p-3 rounded-xl bg-[#2b1418] border border-[#4d2027] text-xs text-[#f87171] flex items-center gap-2">
              <AlertTriangle size={15} strokeWidth={1.75} className="shrink-0" />
              <span>Risk &gt; 2% capital triggers an institutional overexposure penalty.</span>
            </div>
          )}

          {isSuboptimalRR && !isHighRisk && (
            <div className="p-3 rounded-xl bg-[#291e0f] border border-[#4a3518] text-xs text-[#fbbf24] flex items-center gap-2">
              <AlertTriangle size={15} strokeWidth={1.75} className="shrink-0" />
              <span>Risk:Reward is below 1:1.5. Professional playbooks require &gt;= 1:2.0.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
