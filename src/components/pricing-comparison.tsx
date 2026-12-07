"use client";

import { Check, Minus, Crown, Clock } from "lucide-react";

type CellVal = boolean | string | { badge: string };

interface ComparisonRow {
  feature: string;
  essential: CellVal;
  pro: CellVal;
  premium: CellVal;
}

interface ComparisonCategory {
  title: string;
  rows: ComparisonRow[];
}

const FEATURE_CATEGORIES: ComparisonCategory[] = [
  {
    title: "Core & Journaling",
    rows: [
      { feature: "Trading Profiles", essential: "1", pro: "2", premium: "3" },
      { feature: "Switch Between Trading Profiles", essential: false, pro: true, premium: true },
      { feature: "Journal Trades Across All Markets", essential: true, pro: true, premium: true },
      { feature: "Manual Trade Entry", essential: true, pro: true, premium: true },
      { feature: "Bulk CSV Trade Import", essential: false, pro: true, premium: true },
      { feature: "Trading Dashboard — P&L, Win Rate & Key Metrics", essential: true, pro: true, premium: true },
      { feature: "Trading Calendar — Daily Planning & Review", essential: true, pro: true, premium: true },
      { feature: "Daily Trading Plan & End-of-Day Review", essential: true, pro: true, premium: true },
      { feature: "Leaderboard, Achievements & Shareable Trade Cards", essential: true, pro: true, premium: true },
      { feature: "Multi-Currency Support — USD & INR", essential: true, pro: true, premium: true },
    ],
  },
  {
    title: "Analytics & Insights",
    rows: [
      { feature: "Total P&L, Payoff Ratio & Profit Factor", essential: true, pro: true, premium: true },
      { feature: "Best & Worst Trade Analysis & Cumulative P&L Curve", essential: true, pro: true, premium: true },
      { feature: "Detailed Performance & Time-Based Analytics", essential: false, pro: true, premium: true },
      { feature: "Trading Habit Analysis & Personal Insights", essential: false, pro: true, premium: true },
      { feature: "Execution Quality Dial", essential: false, pro: true, premium: true },
      { feature: "Full Advanced Analytics", essential: false, pro: true, premium: true },
    ],
  },
  {
    title: "Discipline & Risk",
    rows: [
      { feature: "Discipline Board & Trading Discipline Tracking", essential: false, pro: true, premium: "Complete" },
      { feature: "Psychology Tracker & Cognitive Radar", essential: false, pro: true, premium: "Complete" },
      { feature: "Risk Analytics & Risk per Trade Calculation", essential: false, pro: true, premium: true },
      { feature: "Position Size Calculation", essential: false, pro: true, premium: true },
    ],
  },
  {
    title: "Playbook, Notes & Media",
    rows: [
      { feature: "Trading Playbook Setups", essential: "1 Setup", pro: "10 Setups", premium: "Unlimited" },
      { feature: "Strategy Performance Report Cards", essential: false, pro: true, premium: true },
      { feature: "Study Notes & Folders", essential: "2 Folders", pro: "10 Folders", premium: "Unlimited" },
      { feature: "Screenshots per Trade", essential: false, pro: "2", premium: "2" },
      { feature: "Study & Personal Screenshots per Month", essential: "10 / mo (Total)", pro: "50 / mo", premium: "100 / mo" },
      { feature: "Personal Screenshot Gallery", essential: true, pro: true, premium: "Expanded" },
    ],
  },
  {
    title: "Data, Sync & Coaching",
    rows: [
      { feature: "Trade History Access", essential: "90 days", pro: "2 Years", premium: "Lifetime" },
      { feature: "Full Data Export", essential: true, pro: true, premium: true },
      { feature: "Desktop & Mobile Access", essential: true, pro: true, premium: true },
      { feature: "Broker Auto-Sync", essential: false, pro: { badge: "Coming Soon" }, premium: { badge: "Coming Soon" } },
      { feature: "Trade Replay — Revisit Your Trading Decisions", essential: false, pro: false, premium: true },
      { feature: "Trading Coach — Learn From Your Trades", essential: false, pro: false, premium: true },
      { feature: "Premium Feature Updates", essential: false, pro: false, premium: true },
    ],
  },
  {
    title: "Support",
    rows: [
      { feature: "Email Support", essential: true, pro: true, premium: true },
      { feature: "Priority Support", essential: false, pro: false, premium: true },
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
    return (
      <Check
        size={15}
        className="text-foreground mx-auto"
        strokeWidth={2.2}
        aria-label="Included"
      />
    );
  }
  if (val === false) {
    return (
      <Minus
        size={14}
        className="text-muted-foreground/45 mx-auto"
        aria-label="Not included"
      />
    );
  }
  if (typeof val === "object" && "badge" in val) {
    return (
      <span className="inline-flex items-center justify-center gap-1 rounded-full bg-blue-500/10 border border-blue-500/20 px-1.5 sm:px-2 py-0.5 text-[9px] sm:text-[10px] leading-tight font-semibold text-blue-600 dark:text-blue-400 text-center max-w-full">
        <Clock className="hidden sm:inline-block w-2.5 h-2.5 shrink-0" />
        <span className="sm:whitespace-nowrap">{val.badge}</span>
      </span>
    );
  }
  return (
    <span className="text-xs sm:text-[13px] font-medium text-foreground">
      {val}
    </span>
  );
}

export function PricingComparison() {
  return (
    <section
      id="full-feature-list"
      className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 py-12 sm:py-20 font-sans space-y-16 scroll-mt-24"
    >
      {/* 2-Column Sticky Comparison Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[270px_1fr] xl:grid-cols-[320px_1fr] gap-8 lg:gap-12 items-start">
        {/* Sticky Left Column */}
        <div className="lg:sticky lg:top-[104px] space-y-2.5">
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight leading-[1.1] text-foreground">
            Every feature,{" "}
            <span className="block text-muted-foreground/80 font-semibold">
              plan by plan
            </span>
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Compare Essential, Pro, and Premium side by side.
          </p>
        </div>

        {/* Right Column: Sticky Plan Header + Scrolling Feature Rows */}
        <div className="w-full min-w-0">
          {/* Sticky Plan Header */}
          <div className="sticky top-[60px] md:top-[92px] z-20 bg-background/95 backdrop-blur-md border-b border-border py-3 px-1 sm:px-3">
            <div className="grid grid-cols-[1.45fr_repeat(3,minmax(0,1fr))] sm:grid-cols-[1.85fr_repeat(3,minmax(0,1fr))] items-center gap-1.5 sm:gap-3">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground lg:invisible">
                Features
              </div>
              <div className="flex flex-col items-center justify-center">
                <span className="inline-flex items-center justify-center rounded-full bg-secondary border border-border px-2.5 sm:px-3.5 py-1 text-[11px] sm:text-xs font-semibold text-foreground whitespace-nowrap">
                  Essential
                </span>
              </div>
              <div className="flex flex-col items-center justify-center">
                <span className="inline-flex items-center justify-center rounded-full bg-[#1E56F0] px-3 sm:px-4 py-1 text-[11px] sm:text-xs font-semibold text-white shadow-xs whitespace-nowrap">
                  Pro
                </span>
              </div>
              <div className="flex flex-col items-center justify-center">
                <span className="inline-flex items-center justify-center gap-1 rounded-full bg-gradient-to-r from-amber-500 to-yellow-500 px-2.5 sm:px-3.5 py-1 text-[11px] sm:text-xs font-semibold text-slate-950 shadow-xs whitespace-nowrap">
                  <Crown className="w-3 h-3 fill-slate-950/20 shrink-0" />
                  <span>Premium</span>
                </span>
              </div>
            </div>
          </div>

          {/* Feature Categories */}
          <div className="divide-y divide-transparent">
            {FEATURE_CATEGORIES.map((category, idx) => (
              <div key={category.title} className={idx === 0 ? "pt-2" : "pt-8"}>
                <h3 className="text-sm sm:text-base font-bold text-foreground px-1 sm:px-3 pb-3 border-b border-border">
                  {category.title}
                </h3>
                <div className="divide-y divide-border/60">
                  {category.rows.map((row) => (
                    <div
                      key={row.feature}
                      className="grid grid-cols-[1.45fr_repeat(3,minmax(0,1fr))] sm:grid-cols-[1.85fr_repeat(3,minmax(0,1fr))] items-center gap-1.5 sm:gap-3 py-3.5 px-1 sm:px-3 hover:bg-secondary/25 transition-colors"
                    >
                      <div className="text-xs sm:text-[13.5px] text-foreground/90 font-normal leading-snug pr-2">
                        {row.feature}
                      </div>
                      <div className="text-center flex items-center justify-center">
                        {renderCell(row.essential)}
                      </div>
                      <div className="text-center flex items-center justify-center">
                        {renderCell(row.pro)}
                      </div>
                      <div className="text-center flex items-center justify-center">
                        {renderCell(row.premium)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Data Retention & Storage Summary */}
      <div className="pt-4">
        <h3 className="text-lg sm:text-xl font-bold tracking-tight text-foreground mb-4">
          Data retention &amp; storage policy
        </h3>
        <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-xs">
          <table className="w-full min-w-[640px] text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-secondary/50 text-xs">
                <th className="py-3.5 px-4 font-bold text-foreground">Plan</th>
                <th className="py-3.5 px-4 font-bold text-foreground">Trade History</th>
                <th className="py-3.5 px-4 font-bold text-foreground">Retention</th>
                <th className="py-3.5 px-4 font-bold text-foreground">Grace Window</th>
                <th className="py-3.5 px-4 font-bold text-foreground">Export</th>
              </tr>
            </thead>
            <tbody>
              {DATA_RETENTION_ROWS.map((row) => (
                <tr
                  key={row.plan}
                  className="border-b border-border/60 last:border-b-0 text-xs"
                >
                  <td className="py-3 px-4 font-semibold text-foreground">{row.plan}</td>
                  <td className="py-3 px-4 text-muted-foreground">{row.storage}</td>
                  <td className="py-3 px-4 text-muted-foreground">{row.pruning}</td>
                  <td className="py-3 px-4 text-muted-foreground">{row.grace}</td>
                  <td className="py-3 px-4 text-muted-foreground">{row.exportOpt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
