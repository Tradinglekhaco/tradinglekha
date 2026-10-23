"use client";

import { Check, Minus } from "lucide-react";

export function PricingComparison() {
  const features = [
    { name: "Target Trader Level", basic: "Habit Builder", pro: "Serious Trader", premium: "Professional / Desk" },
    { name: "Trading Profiles Quota", basic: "1 Primary Profile", pro: "2 Profiles (Primary + Secondary)", premium: "3 Multi-Market Profiles" },
    { name: "Custom Profile Naming & Broker Setup", basic: <Check className="w-4 h-4 text-emerald-500 mx-auto" />, pro: <Check className="w-4 h-4 text-emerald-500 mx-auto" />, premium: <Check className="w-4 h-4 text-emerald-500 mx-auto" /> },
    { name: "Strict Profile Isolation (No Mixed Accounts)", basic: <Check className="w-4 h-4 text-emerald-500 mx-auto" />, pro: <Check className="w-4 h-4 text-emerald-500 mx-auto" />, premium: <Check className="w-4 h-4 text-emerald-500 mx-auto" /> },
    { name: "Consolidated Cross-Profile Dashboard", basic: <Minus className="w-4 h-4 text-muted-foreground mx-auto" />, pro: <Minus className="w-4 h-4 text-muted-foreground mx-auto" />, premium: <Check className="w-4 h-4 text-emerald-500 mx-auto" /> },
    { name: "AI Vision Screenshot Scans", basic: "10 / month", pro: "150 / month", premium: "1,000 / month" },
    { name: "Trade History Retention", basic: "90 Days (Rolling)", pro: "2 Years (+14d Grace)", premium: "Lifetime (Permanent Archive)" },
    { name: "Trade Replay & Bar-by-Bar Backtesting", basic: <Minus className="w-4 h-4 text-muted-foreground mx-auto" />, pro: "Coming Soon", premium: <Check className="w-4 h-4 text-emerald-500 mx-auto" /> },
    { name: "Discipline Board Rules", basic: "Basic Rules", pro: "Unlimited Custom Rules", premium: "Unlimited Custom Rules" },
    { name: "Export Capability", basic: <Minus className="w-4 h-4 text-muted-foreground mx-auto" />, pro: "Clean CSV Export", premium: "CSV + PDF & CA Tax Reports" },
    { name: "Leaderboard & Badges", basic: "Basic View", pro: "Verified Trader Badges", premium: "Priority Verified Badges" },
    { name: "Multi-Currency Tracking (INR / USD)", basic: "Single Profile Currency", pro: "Dual Profile Currencies", premium: "Full Multi-Currency Engine" },
    { name: "Support Level", basic: "Community", pro: "Direct Chat", premium: "24/7 Dedicated Support" },
  ];

  return (
    <section className="w-full max-w-[1100px] mx-auto px-6 py-24">
      <div className="text-center mb-14">
        <h2 className="text-4xl md:text-5xl font-bold tracking-tight text-foreground mb-4">
          Compare plans in <span className="text-emerald-500">detail.</span>
        </h2>
        <p className="text-base md:text-lg text-muted-foreground max-w-xl mx-auto mb-2">
          Every feature mapped clearly across tiers to help you choose the right edge.
        </p>
        <p className="text-xs text-muted-foreground">
          Pro is available as a monthly plan for ₹199. Purchasing yearly automatically unlocks Premium (₹1,499/year) with all features.
        </p>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-sm">
        <table className="w-full text-left border-collapse min-w-[700px]">
          <thead>
            <tr className="border-b border-border bg-secondary/40">
              <th className="w-2/5 p-4 text-xs font-bold text-muted-foreground uppercase tracking-wider">
                Feature / Capability
              </th>
              <th className="p-4 text-center text-xs font-bold text-foreground uppercase tracking-wider">
                Basic (Free)
              </th>
              <th className="p-4 text-center text-xs font-bold text-foreground uppercase tracking-wider bg-secondary/70">
                Pro (Monthly — ₹199)
              </th>
              <th className="p-4 text-center text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider bg-emerald-500/10 border-x border-emerald-500/20">
                Premium (Yearly — ₹1,499)
              </th>
            </tr>
          </thead>
          <tbody>
            {features.map((feature, idx) => (
              <tr
                key={idx}
                className={`border-b border-border/40 hover:bg-secondary/30 transition-colors ${
                  idx % 2 === 1 ? 'bg-secondary/10' : ''
                }`}
              >
                <td className="p-4 text-xs font-semibold text-foreground">
                  {feature.name}
                </td>
                <td className="p-4 text-xs text-center text-muted-foreground">
                  {feature.basic}
                </td>
                <td className="p-4 text-xs text-center text-foreground font-semibold bg-secondary/30">
                  {feature.pro}
                </td>
                <td className="p-4 text-xs text-center font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/5 border-x border-emerald-500/20">
                  {feature.premium}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
