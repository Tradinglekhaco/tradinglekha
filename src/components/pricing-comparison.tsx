"use client";

import React, { useState, useEffect } from "react";
import { Check, Minus, Crown } from "lucide-react";
import { useExchangeRate } from "@/lib/exchange-rate";

type CellVal = string | boolean;

interface FeatureRow {
  feature: string;
  essential: CellVal;
  proMonthly: CellVal;
  proYearly: CellVal;
  premium: CellVal;
}

interface FeatureCategory {
  title: string;
  rows: FeatureRow[];
}

const FULL_FEATURE_LIST: FeatureCategory[] = [
  {
    title: "Profiles and data",
    rows: [
      { feature: "Trading profiles", essential: "1", proMonthly: "2", proYearly: "2", premium: "3" },
      { feature: "Trade history retention", essential: "90 days rolling", proMonthly: "2 years + 14-day grace", proYearly: "2 years + 14-day grace", premium: "Lifetime" },
      { feature: "Broker sync", essential: "1", proMonthly: "2", proYearly: "2", premium: "3" },
      { feature: "Screenshot gallery (per month)", essential: "10", proMonthly: "100", proYearly: "100", premium: "Unlimited*" },
      { feature: "Multi-currency support", essential: true, proMonthly: true, proYearly: true, premium: true },
      { feature: "Consolidated cross-profile dashboard", essential: false, proMonthly: false, proYearly: false, premium: true },
      { feature: "Full data export", essential: true, proMonthly: true, proYearly: true, premium: true },
      { feature: "PC and mobile support", essential: true, proMonthly: true, proYearly: true, premium: true },
    ],
  },
  {
    title: "Dashboard, logging and planning",
    rows: [
      { feature: "Dashboard: net P&L, win %, day win %, best / worst trade, equity curve, profit factor", essential: true, proMonthly: true, proYearly: true, premium: true },
      { feature: "Trade log: manual entry and CSV import", essential: true, proMonthly: true, proYearly: true, premium: true },
      { feature: "Trade grade, emotion and pre-trade checklist logging", essential: true, proMonthly: true, proYearly: true, premium: true },
      { feature: "Calendar with daily plan and review", essential: true, proMonthly: true, proYearly: true, premium: true },
      { feature: "Share your trade as a card", essential: true, proMonthly: true, proYearly: true, premium: true },
      { feature: "Study notes (folders)", essential: "2", proMonthly: "10", proYearly: "10", premium: "Unlimited" },
    ],
  },
  {
    title: "Analytics",
    rows: [
      { feature: "Overview: total P&L, win rate, profit factor, execution radar, setups that pay vs cost", essential: true, proMonthly: true, proYearly: true, premium: true },
      { feature: "Performance: win rate by strategy, trade grade, trade type, confluences", essential: false, proMonthly: true, proYearly: true, premium: true },
      { feature: "Time: session clock, hour by weekday heatmap, hold time", essential: false, proMonthly: true, proYearly: true, premium: true },
      { feature: "Habits: automated behavioral audit, what-if rules, mistake cost, emotion log", essential: false, proMonthly: true, proYearly: true, premium: true },
      { feature: "Insights: hold times, discipline, time of day, best setup, win streaks", essential: false, proMonthly: true, proYearly: true, premium: true },
      { feature: "Risk: R-multiple profile, equity drawdown, prop firm challenge tracker", essential: false, proMonthly: true, proYearly: true, premium: true },
    ],
  },
  {
    title: "Discipline Tracker, Risk Calculator, Psychology Tracker",
    rows: [
      { feature: "Full Discipline Tracker with Execution Quality Dial (6 weighted pillars)", essential: false, proMonthly: true, proYearly: true, premium: true },
      { feature: "Active session guardrails and live protection", essential: false, proMonthly: true, proYearly: true, premium: true },
      { feature: "Patterns in your trades and \"when your discipline slips\" heatmap", essential: false, proMonthly: true, proYearly: true, premium: true },
      { feature: "Weekly commitments and recent trade verdicts", essential: false, proMonthly: true, proYearly: true, premium: true },
      { feature: "Risk Calculator with position sizing", essential: false, proMonthly: true, proYearly: true, premium: true },
      { feature: "Psychology Tracker with Cognitive Radar", essential: false, proMonthly: true, proYearly: true, premium: true },
    ],
  },
  {
    title: "Playbook and community",
    rows: [
      { feature: "Playbook setups", essential: "Up to 1", proMonthly: "Up to 10 + report card", proYearly: "Up to 10 + report card", premium: "Unlimited*" },
      { feature: "Leaderboard and achievements", essential: true, proMonthly: true, proYearly: true, premium: true },
    ],
  },
  {
    title: "Premium tools",
    rows: [
      { feature: "Trade Replay", essential: false, proMonthly: false, proYearly: false, premium: true },
      { feature: "Coach platform", essential: false, proMonthly: false, proYearly: false, premium: true },
      { feature: "P&L card", essential: false, proMonthly: false, proYearly: false, premium: true },
      { feature: "Regular Premium feature updates", essential: false, proMonthly: false, proYearly: false, premium: true },
    ],
  },
  {
    title: "Support",
    rows: [
      { feature: "Support", essential: "Email", proMonthly: "Email", proYearly: "Email", premium: "Priority" },
    ],
  },
];

const DATA_RETENTION_ROWS = [
  {
    plan: "Essential",
    storage: "90 days rolling",
    pruning: "Sliding window: day 91 drops day 1",
    grace: "None",
    exportOpt: "Full data export",
  },
  {
    plan: "Pro (Monthly and Yearly)",
    storage: "2 years (730 days)",
    pruning: "Protected while subscription is active",
    grace: "14-day grace window",
    exportOpt: "Full data export",
  },
  {
    plan: "Premium",
    storage: "Lifetime permanent",
    pruning: "Zero pruning, permanent archive",
    grace: "Permanent safety",
    exportOpt: "Full data export",
  },
];

function renderCell(val: CellVal) {
  if (val === true) {
    return <Check size={14} className="text-emerald-600 dark:text-emerald-400 mx-auto" strokeWidth={2.5} />;
  }
  if (val === false) {
    return <Minus size={14} className="text-muted-foreground/50 mx-auto" />;
  }
  return <span className="text-xs font-medium text-foreground">{val}</span>;
}

export function PricingComparison() {
  const [pricingCurrency, setPricingCurrency] = useState<"INR" | "USD">("USD");
  const { rate } = useExchangeRate();

  useEffect(() => {
    const sync = (e?: any) => {
      const next = e?.detail?.currency || localStorage.getItem("tradinglekha_pricing_currency");
      if (next === "USD" || next === "INR") setPricingCurrency(next);
    };
    sync();
    window.addEventListener("pricingCurrencyChanged", sync);
    return () => window.removeEventListener("pricingCurrencyChanged", sync);
  }, []);

  const fmtPrice = (inr: number, suffix: string, usdOverride?: number) => {
    if (pricingCurrency === "INR") return `₹${inr.toLocaleString("en-IN")}${suffix}`;
    const usdVal = usdOverride !== undefined ? usdOverride : inr / (rate || 95);
    return `$${usdVal.toFixed(2)}${suffix}`;
  };

  return (
    <section id="full-feature-list" className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 py-12 sm:py-16 font-sans space-y-12 scroll-mt-24">
      {/* Full Feature List */}
      <div>
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground mb-5">
          Full feature list
        </h2>

        <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-xs">
          <table className="w-full min-w-[780px] text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-secondary/50 text-xs">
                <th className="py-3.5 px-4 font-bold text-foreground w-[40%]">Feature</th>
                <th className="py-3.5 px-3 text-center font-bold text-foreground">
                  Essential
                  <span className="block text-[10px] font-normal text-muted-foreground">Free</span>
                </th>
                <th className="py-3.5 px-3 text-center font-bold text-foreground">
                  Pro Monthly
                  <span className="block text-[10px] font-normal text-muted-foreground">{fmtPrice(299, "/mo", 3.49)}</span>
                </th>
                <th className="py-3.5 px-3 text-center font-bold text-foreground">
                  Pro Yearly
                  <span className="block text-[10px] font-normal text-muted-foreground">{fmtPrice(2499, "/yr", 26.99)}</span>
                </th>
                <th className="py-3.5 px-3 text-center font-bold text-foreground">
                  <span className="inline-flex items-center justify-center gap-1">
                    <Crown className="w-3.5 h-3.5 text-amber-400 fill-amber-400 shrink-0" />
                    <span>Premium</span>
                  </span>
                  <span className="block text-[10px] font-semibold text-amber-500">Coming Soon</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {FULL_FEATURE_LIST.map((category) => (
                <React.Fragment key={category.title}>
                  <tr className="bg-secondary/40 border-b border-border/70">
                    <td colSpan={5} className="py-2.5 px-4 text-xs font-bold text-foreground">
                      {category.title}
                    </td>
                  </tr>
                  {category.rows.map((row) => (
                    <tr key={row.feature} className="border-b border-border/50 last:border-b-0 hover:bg-secondary/20 transition-colors">
                      <td className="py-2.5 px-4 text-xs text-foreground/90">{row.feature}</td>
                      <td className="py-2.5 px-3 text-center">{renderCell(row.essential)}</td>
                      <td className="py-2.5 px-3 text-center">{renderCell(row.proMonthly)}</td>
                      <td className="py-2.5 px-3 text-center">{renderCell(row.proYearly)}</td>
                      <td className="py-2.5 px-3 text-center">{renderCell(row.premium)}</td>
                    </tr>
                  ))}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-[11px] text-muted-foreground mt-2.5">
          Prices in INR. Premium is billed yearly only. *Fair-use limits apply.
        </p>
      </div>

      {/* Data Retention & Storage Window */}
      <div>
        <h3 className="text-xl font-bold tracking-tight text-foreground mb-1">
          Data retention &amp; safety
        </h3>
        <p className="text-xs sm:text-sm text-muted-foreground mb-4">
          How long your trade history is kept on each plan, and the support you get.
        </p>

        <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-xs">
          <table className="w-full min-w-[720px] text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-border bg-secondary/50">
                <th className="py-3 px-4 font-bold text-foreground">Plan</th>
                <th className="py-3 px-4 font-bold text-foreground">Storage window</th>
                <th className="py-3 px-4 font-bold text-foreground">Pruning policy</th>
                <th className="py-3 px-4 font-bold text-foreground">Grace window</th>
                <th className="py-3 px-4 font-bold text-foreground">Export</th>
              </tr>
            </thead>
            <tbody>
              {DATA_RETENTION_ROWS.map((r) => (
                <tr key={r.plan} className="border-b border-border/50 last:border-b-0">
                  <td className="py-3 px-4 font-semibold text-foreground">{r.plan}</td>
                  <td className="py-3 px-4 text-foreground/90">{r.storage}</td>
                  <td className="py-3 px-4 text-muted-foreground">{r.pruning}</td>
                  <td className="py-3 px-4 text-foreground/90">{r.grace}</td>
                  <td className="py-3 px-4 text-foreground/90">{r.exportOpt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
