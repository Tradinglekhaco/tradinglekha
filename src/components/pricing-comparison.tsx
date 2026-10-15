"use client";

import { Check, Minus } from "lucide-react";

export function PricingComparison() {
  const features = [
    { name: "Trading Accounts", basic: "1", pro: "2", premium: "3" },
    { name: "Manual Trades", basic: "Unlimited", pro: "Unlimited", premium: "Unlimited" },
    { name: "AI Screenshot Extraction", basic: <Minus className="w-4 h-4 text-muted-foreground mx-auto" />, pro: "60 / mo", premium: "Unlimited (max 200)" },
    { name: "Dashboard Layout", basic: "Standard", pro: "Advanced", premium: "Advanced" },
    { name: "Leaderboard Access", basic: <Minus className="w-4 h-4 text-muted-foreground mx-auto" />, pro: <Check className="w-5 h-5 text-emerald-500 mx-auto" />, premium: <Check className="w-5 h-5 text-emerald-500 mx-auto" /> },
    { name: "Leaderboard Priority", basic: <Minus className="w-4 h-4 text-muted-foreground mx-auto" />, pro: <Minus className="w-4 h-4 text-muted-foreground mx-auto" />, premium: <Check className="w-5 h-5 text-emerald-500 mx-auto" /> },
    { name: "Backtesting Engine", basic: <Minus className="w-4 h-4 text-muted-foreground mx-auto" />, pro: <Check className="w-5 h-5 text-emerald-500 mx-auto" />, premium: <Check className="w-5 h-5 text-emerald-500 mx-auto" /> },
    { name: "Binary Full Fields", basic: <Minus className="w-4 h-4 text-muted-foreground mx-auto" />, pro: <Check className="w-5 h-5 text-emerald-500 mx-auto" />, premium: <Check className="w-5 h-5 text-emerald-500 mx-auto" /> },
    { name: "Tax Report + Export", basic: <Minus className="w-4 h-4 text-muted-foreground mx-auto" />, pro: <Check className="w-5 h-5 text-emerald-500 mx-auto" />, premium: <Check className="w-5 h-5 text-emerald-500 mx-auto" /> },
    { name: "Broker Sync", basic: <Minus className="w-4 h-4 text-muted-foreground mx-auto" />, pro: <Minus className="w-4 h-4 text-muted-foreground mx-auto" />, premium: "Unlimited (Coming Soon)" },
    { name: "Support", basic: "Email Only", pro: "Direct Chat", premium: "Priority 24/7" },
  ];

  return (
    <section className="w-full max-w-[1000px] mx-auto px-6 py-20">
      <div className="text-center mb-12">
        <h2 className="text-3xl font-bold text-foreground mb-4">Compare Plans</h2>
        <p className="text-muted-foreground">See exactly what's included in each tier.</p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[600px]">
          <thead>
            <tr>
              <th className="w-1/3 p-4 border-b border-border/50 text-muted-foreground font-medium text-sm">Feature</th>
              <th className="p-4 border-b border-border/50 text-center font-semibold text-foreground">Basic</th>
              <th className="p-4 border-b border-border/50 text-center font-semibold text-sky-600 dark:text-sky-400">Pro</th>
              <th className="p-4 border-b border-border/50 text-center font-bold text-emerald-500 bg-emerald-500/5 rounded-t-xl border-x border-emerald-500/20">Premium</th>
            </tr>
          </thead>
          <tbody>
            {features.map((feature, idx) => (
              <tr key={idx} className="hover:bg-muted/30 transition-colors">
                <td className="p-4 border-b border-border/30 text-sm font-medium text-foreground">{feature.name}</td>
                <td className="p-4 border-b border-border/30 text-sm text-center text-muted-foreground">{feature.basic}</td>
                <td className="p-4 border-b border-border/30 text-sm text-center text-foreground font-medium">{feature.pro}</td>
                <td className="p-4 border-b border-border/30 text-sm text-center font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/5 border-x border-emerald-500/20">{feature.premium}</td>
              </tr>
            ))}
            <tr>
              <td className="p-4 text-sm font-medium text-foreground"></td>
              <td className="p-4 text-sm text-center text-muted-foreground"></td>
              <td className="p-4 text-sm text-center text-foreground font-medium"></td>
              <td className="p-4 text-sm text-center font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/5 rounded-b-xl border-x border-b border-emerald-500/20"></td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}
