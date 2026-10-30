"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { Check, ShieldCheck, Sparkles, CheckCircle2 } from "lucide-react";

export function PricingSection({
  user,
  isLoggedIn = false,
  isPro = false,
  userTier,
}: {
  user?: any;
  isLoggedIn?: boolean;
  isPro?: boolean;
  userTier?: "basic" | "pro" | "premium" | string;
}) {
  const [activePlan, setActivePlan] = useState<number>(1);

  // Derive resolved user tier & auth status
  const loggedIn = Boolean(user || isLoggedIn);
  const resolvedTier: "basic" | "pro" | "premium" = (
    user?.tier ||
    userTier ||
    (user?.isPremium ? "premium" : (user?.isPro || isPro) ? "pro" : "basic")
  ).toLowerCase() as any;

  const plans = [
    {
      name: "Basic",
      subtitle: "Habit Builder",
      desc: "For traders establishing disciplined daily journaling in a single primary market.",
      price: 0,
      period: "forever",
      billingNote: "Free forever • No credit card required",
      badge: null,
      badgeColor: "",
      specs: [
        { label: "Profile", val: "1 Isolated" },
        { label: "AI Scans", val: "10 / mo" },
        { label: "Retention", val: "90 Days" },
      ],
      features: [
        "1 Primary Trading Profile (India, Forex, Crypto, Gold, Binary)",
        "Custom Profile Renaming (90-day cooldown integrity)",
        "10 AI Vision Scans / month",
        "90-Day Trade History retention",
        "Strict Single-Profile Isolation (No mixed accounts)",
        "Basic Discipline Board & Rule Tracker",
        "Leaderboard Access (Basic Rank)",
      ],
      ctaText: "Start Free",
      ctaHref: "/auth/signup",
      planKey: "basic",
    },
    {
      name: "Pro",
      subtitle: "Monthly Plan",
      desc: "Flexible month-to-month access with dual profile separation and full analytics.",
      price: 199,
      period: "/mo",
      billingNote: "Billed monthly • Instant activation • Cancel anytime",
      badge: "Most Flexible",
      badgeColor: "bg-sky-600 text-white",
      specs: [
        { label: "Profiles", val: "2 Dual" },
        { label: "AI Scans", val: "150 / mo" },
        { label: "Exports", val: "Clean CSV" },
      ],
      features: [
        "2 Isolated Trading Profiles (Primary + Secondary)",
        "Independent Profile Currencies, Rules & Trade Logs",
        "150 AI Vision Scans / month",
        "2-Year Trade History retention",
        "Clean CSV Trade Logs Export",
        "Full Discipline Board (Unlimited rules & alerts)",
        "Full Leaderboard with Verified Trader Badges",
        "Multi-Currency Dashboard (INR & USD)",
      ],
      ctaText: "Get Pro Monthly",
      ctaHref: "/pricing/checkout?plan=pro",
      planKey: "pro",
    },
    {
      name: "Premium",
      subtitle: "Yearly Plan (Pro Yearly)",
      desc: "Buy the Pro plan yearly for ₹1,499 and get automatically upgraded to Premium with all features.",
      price: 1499,
      period: "/yr",
      billingNote: "Billed ₹1,499 yearly (Just ₹125/mo) • Save 37%",
      badge: "Best Value",
      badgeColor: "bg-emerald-500 text-white",
      specs: [
        { label: "Profiles", val: "3 Multi" },
        { label: "AI Scans", val: "1,000 / mo" },
        { label: "Engine", val: "Replay TV" },
      ],
      features: [
        "3 Trading Profiles (Primary + Secondary + Additional)",
        "1,000 AI Vision Scans / month",
        "Lifetime Trade History Retention (Permanent Archive, Never Pruned)",
        "CSV + PDF & CA Tax Reports Export",
        "Trade Replay & Bar-by-Bar Backtesting Engine",
        "Consolidated Cross-Profile Portfolio Dashboard",
        "Multi-Market Isolation + Cross-Profile Analytics",
        "Priority 24/7 Dedicated Support",
      ],
      ctaText: "Get Premium Yearly",
      ctaHref: "/pricing/checkout?plan=premium",
      planKey: "premium",
    },
  ];

  return (
    <section id="pricing" className="w-full max-w-[1240px] mx-auto px-6 py-28 relative z-20">
      
      {/* Header */}
      <div className="flex flex-col items-center text-center mb-16">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-bold uppercase tracking-wider mb-4 border border-emerald-500/20">
          <Sparkles className="w-3.5 h-3.5" /> Transparent Pricing • No Hidden Fees
        </div>
        <h2 className="text-4xl md:text-5xl font-bold tracking-tight text-foreground mb-4">
          Invest in discipline, not{" "}
          <span className="text-emerald-500">random losses.</span>
        </h2>
        <p className="text-muted-foreground text-base md:text-lg max-w-2xl leading-relaxed">
          One avoided emotional revenge trade pays for an entire year of Tradinglekha. Select the plan tailored to your trading style.
        </p>

        {/* User Active Plan Status Banner if logged in */}
        {loggedIn && (
          <div className="mt-6 inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-xs font-bold text-foreground">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            <span>
              You are signed in on the{" "}
              <strong className="text-emerald-500 uppercase">{resolvedTier}</strong> plan
            </span>
            <Link href="/dashboard" className="underline text-emerald-600 dark:text-emerald-400 ml-1">
              Go to Dashboard &rarr;
            </Link>
          </div>
        )}
      </div>

      {/* Pricing Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch">
        {plans.map((plan, index) => {
          const isUserCurrentPlan = loggedIn && resolvedTier === plan.planKey;
          const isIncludedInPlan =
            loggedIn &&
            ((resolvedTier === "premium" && (plan.planKey === "basic" || plan.planKey === "pro")) ||
              (resolvedTier === "pro" && plan.planKey === "basic"));
          const isUpgrade = loggedIn && !isUserCurrentPlan && !isIncludedInPlan;

          // Card highlight condition
          const isHighlighted = isUserCurrentPlan || (!loggedIn && plan.planKey === "premium");

          return (
            <motion.div
              key={plan.name}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1, duration: 0.5 }}
              className={`rounded-[2.5rem] p-7 md:p-8 flex flex-col justify-between transition-all relative ${
                isHighlighted
                  ? "bg-white dark:bg-zinc-950 border-2 border-emerald-500 shadow-[0_20px_50px_rgba(16,185,129,0.15)] ring-4 ring-emerald-500/10"
                  : "bg-white/80 dark:bg-zinc-950/80 border border-black/10 dark:border-white/10 shadow-sm hover:border-black/20 dark:hover:border-white/20"
              }`}
            >
              {/* Badge */}
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  {plan.subtitle}
                </span>
                {isUserCurrentPlan ? (
                  <span className="text-[11px] font-black uppercase tracking-wider bg-emerald-500 text-white px-3 py-1 rounded-full shadow-sm flex items-center gap-1">
                    <Check className="w-3 h-3 stroke-[3]" /> Active Plan
                  </span>
                ) : plan.badge ? (
                  <span
                    className={`text-[11px] font-black uppercase tracking-wider px-3 py-1 rounded-full shadow-sm ${plan.badgeColor}`}
                  >
                    {plan.badge}
                  </span>
                ) : null}
              </div>

              {/* Title & Price */}
              <div className="mb-6">
                <h3 className="text-2xl font-black text-foreground tracking-tight mb-2">
                  {plan.name}
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed min-h-[36px]">
                  {plan.desc}
                </p>
                <div className="flex items-baseline gap-1 mt-4">
                  <span className="text-4xl md:text-5xl font-black text-foreground tracking-tight">
                    {plan.price === 0 ? "Free" : `₹${plan.price.toLocaleString("en-IN")}`}
                  </span>
                  {plan.price > 0 && (
                    <span className="text-sm font-bold text-muted-foreground">{plan.period}</span>
                  )}
                </div>
                <span className="text-[11px] text-muted-foreground block mt-1 font-medium">
                  {plan.billingNote}
                </span>
              </div>

              {/* Specs Pills */}
              <div className="grid grid-cols-3 gap-2 py-4 border-y border-black/5 dark:border-white/5 mb-6">
                {plan.specs.map((s) => (
                  <div key={s.label} className="flex flex-col text-center">
                    <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                      {s.label}
                    </span>
                    <span className="text-xs font-bold text-foreground truncate mt-0.5">
                      {s.val}
                    </span>
                  </div>
                ))}
              </div>

              {/* Feature Checklist */}
              <ul className="flex flex-col gap-2.5 mb-8 flex-1">
                {plan.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2.5 text-xs text-foreground/80 leading-relaxed">
                    <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" strokeWidth={2.5} />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>

              {/* Action Button */}
              <div>
                {isUserCurrentPlan ? (
                  <Link
                    href="/dashboard"
                    className="w-full py-3.5 px-4 rounded-xl font-bold text-xs transition-all bg-emerald-500 text-white hover:bg-emerald-600 shadow-md flex items-center justify-center gap-2"
                  >
                    <CheckCircle2 size={14} /> Go to Dashboard (Current Plan)
                  </Link>
                ) : isIncludedInPlan ? (
                  <Link
                    href="/dashboard"
                    className="w-full py-3.5 px-4 rounded-xl font-bold text-xs transition-all bg-black/5 dark:bg-white/5 text-muted-foreground hover:text-foreground flex items-center justify-center gap-1.5"
                  >
                    Included in Your {resolvedTier.toUpperCase()} Plan
                  </Link>
                ) : isUpgrade ? (
                  <Link
                    href={plan.ctaHref}
                    className="w-full py-3.5 px-4 rounded-xl font-bold text-xs transition-all bg-emerald-500 text-white hover:bg-emerald-600 shadow-md flex items-center justify-center gap-1"
                  >
                    Upgrade to {plan.name} &rarr;
                  </Link>
                ) : loggedIn ? (
                  <Link
                    href={plan.ctaHref}
                    className="w-full py-3.5 px-4 rounded-xl font-bold text-xs transition-all bg-emerald-500 text-white hover:bg-emerald-600 shadow-md flex items-center justify-center gap-1"
                  >
                    {plan.ctaText} &rarr;
                  </Link>
                ) : (
                  <Link
                    href={plan.ctaHref}
                    className={`w-full py-3.5 px-4 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-1 ${
                      isHighlighted
                        ? "bg-emerald-500 text-white hover:bg-emerald-600 shadow-md"
                        : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                    }`}
                  >
                    {plan.ctaText} &rarr;
                  </Link>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
