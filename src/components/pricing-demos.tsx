"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Globe, ShieldCheck, LayoutDashboard, Check, Play } from "lucide-react";

export function PricingDemos() {
  // Demo 1: Multi-Currency (USD & INR only)
  const [currency, setCurrency] = useState<"USD" | "INR">("USD");
  const currencyData = {
    USD: { pnl: "+$4,250.00", volume: "$124k" },
    INR: { pnl: "+₹3,54,000.00", volume: "₹1.03Cr" },
  };

  // Demo 2: Account Segregation (Magnetic Switcher: Pro = 2 accounts, Premium = 3 accounts)
  const [segTier, setSegTier] = useState<"pro" | "premium">("pro");
  const [activeAccount, setActiveAccount] = useState<"options" | "equity" | "prop">("options");

  const accountData = {
    options: { name: "Day Trading (Options)", pnl: "+₹12,400" },
    equity: { name: "Swing (Equity)", pnl: "+₹45,000" },
    prop: { name: "Prop / Forex Account", pnl: "+$1,850" },
  };

  const visibleAccounts: ("options" | "equity" | "prop")[] =
    segTier === "pro" ? ["options", "equity"] : ["options", "equity", "prop"];

  // Demo 3: Discipline Tracker & Trade Replay (Pro / Premium Feature)
  const [edgeMode, setEdgeMode] = useState<"discipline" | "replay">("discipline");

  return (
    <section className="w-full max-w-[1200px] mx-auto px-6 py-20 border-t border-border/50">
      <div className="text-center mb-16">
        <h2 className="text-3xl font-bold text-foreground mb-4">Experience the Edge</h2>
        <p className="text-muted-foreground max-w-2xl mx-auto">
          Interact with our features below. See exactly why top traders upgrade to Pro and Premium.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Demo 1: Multi-Currency (USD & INR only) */}
        <div className="bg-card border border-border rounded-3xl p-6 shadow-sm flex flex-col">
          <div className="flex items-center gap-3 mb-4">
            <Globe className="w-5 h-5 text-emerald-500" />
            <h3 className="font-semibold text-foreground">Multi-Currency</h3>
          </div>
          <p className="text-sm text-muted-foreground mb-6">
            Switch seamlessly between USD and INR ledgers.
          </p>

          <div className="mt-auto bg-muted/30 rounded-xl p-4 border border-border relative overflow-hidden">
            <div className="flex items-center gap-1 mb-4 bg-background p-1 rounded-md border border-border w-max relative">
              {(["USD", "INR"] as const).map((curr) => (
                <button
                  key={curr}
                  type="button"
                  onClick={() => setCurrency(curr)}
                  className={`relative px-3 py-1 rounded text-xs font-semibold transition-colors cursor-pointer ${
                    currency === curr ? "text-white" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {currency === curr && (
                    <motion.div
                      layoutId="pricing-demo-currency"
                      className="absolute inset-0 bg-emerald-500 rounded"
                      transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                    />
                  )}
                  <span className="relative z-10">{curr}</span>
                </button>
              ))}
            </div>
            <div className="text-xs text-muted-foreground mb-1">Net P/L ({currency})</div>
            <div className="text-2xl font-bold text-foreground">{currencyData[currency].pnl}</div>
          </div>
        </div>

        {/* Demo 2: Account Segregation with Magnetic Pro / Premium Switcher */}
        <div className="bg-card border border-border rounded-3xl p-6 shadow-sm flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2.5">
              <LayoutDashboard className="w-5 h-5 text-emerald-500" />
              <h3 className="font-semibold text-foreground">Account Segregation</h3>
            </div>
          </div>
          <p className="text-sm text-muted-foreground mb-4">
            {segTier === "pro"
              ? "Pro isolates 2 distinct trading accounts."
              : "Premium isolates 3 distinct trading accounts."}
          </p>

          {/* Magnetic Switcher: Pro (2) vs Premium (3) */}
          <div className="flex items-center gap-1 mb-4 bg-background p-1 rounded-lg border border-border w-max relative">
            {(["pro", "premium"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setSegTier(t);
                  if (t === "pro" && activeAccount === "prop") {
                    setActiveAccount("options");
                  }
                }}
                className={`relative px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  segTier === t ? "text-white" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {segTier === t && (
                  <motion.div
                    layoutId="pricing-demo-segregation-tier"
                    className="absolute inset-0 bg-emerald-500 rounded-md"
                    transition={{ type: "spring", bounce: 0.2, duration: 0.5 }}
                  />
                )}
                <span className="relative z-10">
                  {t === "pro" ? "Pro (2)" : "Premium (3)"}
                </span>
              </button>
            ))}
          </div>

          <div className="mt-auto flex flex-col gap-2">
            {visibleAccounts.map((accKey) => (
              <button
                key={accKey}
                type="button"
                onClick={() => setActiveAccount(accKey)}
                className={`flex items-center justify-between p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  activeAccount === accKey
                    ? "border-emerald-500 bg-emerald-500/5"
                    : "border-border hover:border-muted-foreground/30"
                }`}
              >
                <span className="text-xs font-semibold">{accountData[accKey].name}</span>
                {activeAccount === accKey && <Check className="w-4 h-4 text-emerald-500 shrink-0" />}
              </button>
            ))}
            <div className="mt-1 text-center text-xs font-bold text-emerald-500 bg-emerald-500/10 py-1.5 rounded-lg border border-emerald-500/20">
              Live PnL: {accountData[activeAccount].pnl}
            </div>
          </div>
        </div>

        {/* Demo 3: Discipline Tracker & Trade Replay (Pro / Premium Feature) */}
        <div className="bg-card border border-border rounded-3xl p-6 shadow-sm flex flex-col">
          <div className="flex items-center gap-3 mb-4">
            <ShieldCheck className="w-5 h-5 text-emerald-500" />
            <h3 className="font-semibold text-foreground">Discipline &amp; Replay</h3>
          </div>
          <p className="text-sm text-muted-foreground mb-4">
            Audit execution quality in Pro and replay trades in Premium.
          </p>

          <div className="flex items-center gap-1 mb-4 bg-background p-1 rounded-lg border border-border w-max relative">
            {(["discipline", "replay"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setEdgeMode(m)}
                className={`relative px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  edgeMode === m ? "text-white" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {edgeMode === m && (
                  <motion.div
                    layoutId="pricing-demo-edge-mode"
                    className="absolute inset-0 bg-emerald-500 rounded-md"
                    transition={{ type: "spring", bounce: 0.2, duration: 0.5 }}
                  />
                )}
                <span className="relative z-10">
                  {m === "discipline" ? "Discipline Tracker" : "Trade Replay"}
                </span>
              </button>
            ))}
          </div>

          <div className="mt-auto bg-muted/30 border border-border rounded-xl p-4 space-y-3">
            {edgeMode === "discipline" ? (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">Execution Quality Dial</span>
                  <span className="text-sm font-bold font-mono text-emerald-500">92 / 100</span>
                </div>
                <div className="h-2 w-full rounded-full bg-secondary overflow-hidden">
                  <div className="h-full w-[92%] bg-emerald-500 rounded-full" />
                </div>
                <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1">
                  <span>Plan Followed: 100%</span>
                  <span>Guardrails: Active</span>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-foreground">NIFTY 24500 CE</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-500">
                    Premium
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Bar-by-bar candle playback with exact entry, stop, and target markers.
                </p>
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-500 pt-1">
                  <Play size={12} className="fill-emerald-500" />
                  <span>Replay Ready · 1m / 5m / 15m</span>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
