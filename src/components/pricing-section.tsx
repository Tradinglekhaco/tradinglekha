"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { Check, CheckCircle2 } from "lucide-react";

export function PricingSection({
  user,
  isLoggedIn = false,
  isPro = false,
  userTier,
}: {
  user?: any;
  isLoggedIn?: boolean;
  isPro?: boolean;
  userTier?: string;
}) {
  const [clientUser, setClientUser] = useState<any>(user || null);

  useEffect(() => {
    // 1. Immediately read cached local tier / user if available to prevent flash
    try {
      const cachedTier = localStorage.getItem("tradinglekha_tier");
      const cachedUserStr = localStorage.getItem("tradinglekha_user");
      if (cachedUserStr) {
        const parsed = JSON.parse(cachedUserStr);
        if (parsed) {
          setClientUser((prev: any) => prev || parsed);
        }
      } else if (cachedTier) {
        setClientUser((prev: any) => prev || { tier: cachedTier, plan: cachedTier.toUpperCase() });
      }
    } catch {}

    // 2. Fresh fetch from server (always runs because httpOnly cookie is sent automatically)
    fetch("/api/user/profile")
      .then((res) => {
        if (res.ok) return res.json();
        if (res.status === 401 && !user) {
          setClientUser(null);
        }
        return null;
      })
      .then((data) => {
        if (data?.user) {
          setClientUser(data.user);
          try {
            const resolved = (
              data.user.tier ||
              data.user.plan ||
              (data.user.isPremium ? "premium" : data.user.isPro ? "pro" : "basic")
            ).toLowerCase();
            localStorage.setItem("tradinglekha_tier", resolved);
            localStorage.setItem("tradinglekha_user", JSON.stringify(data.user));
          } catch {}
        }
      })
      .catch(() => {});
  }, [user]);

  const loggedIn = Boolean(clientUser || user || isLoggedIn);
  
  let resolvedTier: "basic" | "pro" | "premium" = "basic";
  const rawTier = String(
    clientUser?.tier ||
    clientUser?.plan ||
    user?.tier ||
    user?.plan ||
    userTier ||
    (clientUser?.isPremium || user?.isPremium ? "premium" : (clientUser?.isPro || user?.isPro || isPro) ? "pro" : "basic")
  ).toLowerCase();

  if (rawTier === "premium" || rawTier === "yearly") {
    resolvedTier = "premium";
  } else if (rawTier === "pro" || rawTier === "monthly") {
    resolvedTier = "pro";
  } else {
    resolvedTier = "basic";
  }

  // Initialize selected plan: if logged in, select user's plan; otherwise default to Pro (index 1)
  const [activePlan, setActivePlan] = useState<number>(() => {
    if (loggedIn) {
      if (resolvedTier === "premium") return 2;
      if (resolvedTier === "basic") return 0;
      return 1;
    }
    return 1;
  });

  // Keep activePlan in sync if clientUser resolves after mount
  useEffect(() => {
    if (loggedIn) {
      if (resolvedTier === "premium") setActivePlan(2);
      else if (resolvedTier === "basic") setActivePlan(0);
      else setActivePlan(1);
    }
  }, [loggedIn, resolvedTier]);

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
        "Custom Profile Renaming & Broker Setup",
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
      desc: "If you don't want to purchase the yearly plan, get this flexible monthly plan for ₹199.",
      price: 199,
      period: "/mo",
      billingNote: "Billed monthly • Instant activation • Cancel anytime",
      badge: "Most Affordable",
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
      badge: "Most Popular",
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
    <section id="pricing" className="w-full max-w-[1240px] mx-auto px-4 sm:px-6 pt-4 sm:pt-6 pb-12 sm:pb-20 overflow-hidden">
      <div className="flex flex-col items-center mb-10 sm:mb-16 text-center">
        <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-foreground mb-3 sm:mb-4">
          Invest in your <span className="text-emerald-500">trading edge.</span>
        </h2>
        <p className="text-sm sm:text-base md:text-lg text-muted-foreground max-w-xl mb-3 sm:mb-4">
          One single tilted trade costs more than a year of Tradinglekha. Start tracking your psychology today.
        </p>
        
        <p className="text-[11px] sm:text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-full border border-emerald-500/20">
          Tip: Purchasing Pro yearly (₹1,499/yr) automatically unlocks the full Premium plan (Save 37%)
        </p>

        {/* User plan status indicator — ONLY visible when user is logged in (No arrow icon) */}
        {loggedIn && (
          <div className="mt-4 sm:mt-6 inline-flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-2xl sm:rounded-full bg-emerald-500/10 border border-emerald-500/30 text-xs font-bold text-foreground max-w-full">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            <span>
              Active Plan: <strong className="text-emerald-500 uppercase">{resolvedTier}</strong>
            </span>
            <span className="text-muted-foreground hidden sm:inline">({plans.find(p => p.planKey === resolvedTier)?.name || resolvedTier} Tier)</span>
            <Link href="/dashboard" className="text-emerald-600 dark:text-emerald-400 underline ml-1 hover:text-emerald-500 transition-colors">
              Go to Dashboard
            </Link>
          </div>
        )}
      </div>

      {/* Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6 max-w-6xl mx-auto items-stretch md:items-center">
        {plans.map((plan, i) => {
          const isActive = activePlan === i;
          const isUserCurrentPlan = loggedIn && resolvedTier === plan.planKey;
          const isIncludedInPlan =
            loggedIn &&
            ((resolvedTier === "premium" && (plan.planKey === "basic" || plan.planKey === "pro")) ||
              (resolvedTier === "pro" && plan.planKey === "basic"));

          return (
            <div
              key={plan.name}
              onClick={() => setActivePlan(i)}
              className={`cursor-pointer rounded-2xl md:rounded-3xl p-5 sm:p-6 md:p-8 flex flex-col relative overflow-hidden transition-all duration-300 ${
                isActive
                  ? 'bg-gradient-to-b from-sky-100 to-sky-50 dark:from-sky-950/40 dark:to-sky-900/20 border-2 border-sky-400 dark:border-sky-500/50 shadow-xl md:scale-[1.03] z-10'
                  : 'bg-card text-foreground border border-border shadow-sm md:scale-[0.98] opacity-85 md:opacity-70 hover:opacity-100'
              }`}
            >
              {/* Top Badges */}
              {isUserCurrentPlan ? (
                <div className="absolute top-0 right-0 bg-emerald-500 text-white text-[10px] font-bold uppercase tracking-wider px-4 py-1.5 rounded-bl-xl shadow-xs flex items-center gap-1">
                  <Check className="w-3 h-3 stroke-[3]" /> Active Plan
                </div>
              ) : plan.badge ? (
                <div
                  className={`absolute top-0 right-0 ${plan.badgeColor} text-[10px] font-bold uppercase tracking-wider px-4 py-1.5 rounded-bl-xl shadow-xs`}
                >
                  {plan.badge}
                </div>
              ) : null}

              <div className="flex items-center justify-between mb-2">
                <h3
                  className={`text-2xl font-bold ${
                    isActive ? 'text-sky-950 dark:text-sky-100' : 'text-foreground'
                  }`}
                >
                  {plan.name}
                </h3>
                <span
                  className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full border ${
                    isActive
                      ? 'bg-sky-200/50 text-sky-800 dark:text-sky-200 border-sky-300 dark:border-sky-700'
                      : 'bg-secondary text-muted-foreground border-border'
                  }`}
                >
                  {plan.subtitle}
                </span>
              </div>

              <p
                className={`text-xs mb-6 min-h-[34px] leading-relaxed ${
                  isActive ? 'text-sky-800 dark:text-sky-300' : 'text-muted-foreground'
                }`}
              >
                {plan.desc}
              </p>

              {/* Rolling Numbers Price */}
              <div className="mb-1 flex items-center h-[54px] overflow-hidden">
                <span
                  className={`text-4xl md:text-5xl font-bold ${
                    isActive ? 'text-sky-950 dark:text-sky-100' : 'text-foreground'
                  }`}
                >
                  {'\u20B9'}
                </span>
                <div className="relative flex items-center h-full overflow-hidden">
                  <AnimatePresence mode="popLayout">
                    {plan.price.toString().split('').map((digit, idx) => (
                      <motion.span
                        key={`${digit}-${idx}-${plan.price}`}
                        initial={{ y: "100%", opacity: 0 }}
                        animate={{ y: "0%", opacity: 1 }}
                        exit={{ y: "-100%", opacity: 0 }}
                        transition={{ duration: 0.35, ease: "easeOut" }}
                        className={`text-4xl md:text-5xl font-extrabold tracking-tight ${
                          isActive ? 'text-sky-950 dark:text-sky-100' : 'text-foreground'
                        }`}
                      >
                        {digit}
                      </motion.span>
                    ))}
                  </AnimatePresence>
                </div>
                <span
                  className={`ml-2 text-sm font-semibold ${
                    isActive ? 'text-sky-800 dark:text-sky-300' : 'text-muted-foreground'
                  }`}
                >
                  {plan.period}
                </span>
              </div>

              <p
                className={`text-[11px] mb-4 font-medium ${
                  isActive ? 'text-sky-700/80 dark:text-sky-400/80' : 'text-muted-foreground'
                }`}
              >
                {plan.billingNote}
              </p>

              {/* Trader Spec HUD */}
              <div
                className={`grid grid-cols-3 gap-2 py-2 px-3 rounded-xl mb-6 border transition-colors ${
                  isActive
                    ? 'bg-sky-200/50 dark:bg-sky-900/40 border-sky-300 dark:border-sky-700'
                    : 'bg-secondary/50 border-border'
                }`}
              >
                {plan.specs.map((s) => (
                  <div key={s.label}>
                    <span className="block text-[9px] uppercase tracking-wider font-mono text-muted-foreground">
                      {s.label}
                    </span>
                    <span
                      className={`text-[11px] font-bold truncate block ${
                        isActive ? 'text-sky-950 dark:text-sky-100' : 'text-foreground'
                      }`}
                    >
                      {s.val}
                    </span>
                  </div>
                ))}
              </div>

              {/* Features with clean checkmarks */}
              <ul className="flex flex-col gap-3 mb-8 flex-1 border-t border-border/40 pt-5">
                {plan.features.map((feature, idx) => (
                  <li
                    key={idx}
                    className={`flex items-start gap-2.5 text-xs leading-relaxed ${
                      isActive ? 'text-sky-900 dark:text-sky-200' : 'text-muted-foreground'
                    }`}
                  >
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 16 16"
                      fill="none"
                      className={`shrink-0 mt-0.5 ${
                        isActive ? 'text-sky-900 dark:text-sky-200' : 'text-emerald-500'
                      }`}
                    >
                      <path
                        d="M3.5 8.5L6.5 11.5L12.5 4.5"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <div className="flex-1 overflow-hidden relative">
                      <AnimatePresence mode="popLayout">
                        <motion.div
                          key={feature}
                          initial={{ y: 20, opacity: 0 }}
                          animate={{ y: 0, opacity: 1 }}
                          exit={{ y: -20, opacity: 0 }}
                          transition={{ duration: 0.4, type: "spring", stiffness: 300, damping: 30 }}
                        >
                          {feature}
                        </motion.div>
                      </AnimatePresence>
                    </div>
                  </li>
                ))}
              </ul>

              {/* Action Button: status-aware for logged in users */}
              {(() => {
                let btnText = plan.ctaText;
                let btnHref = plan.ctaHref;

                if (loggedIn) {
                  if (resolvedTier === plan.planKey) {
                    btnText = "Current Plan (Dashboard)";
                    btnHref = "/dashboard";
                  } else if (isIncludedInPlan) {
                    btnText = "Included in Your Plan";
                    btnHref = "/dashboard";
                  } else {
                    btnText = `Upgrade to ${plan.name}`;
                    btnHref = plan.ctaHref;
                  }
                }

                return (
                  <Link
                    href={btnHref}
                    className={`w-full py-4 text-center rounded-xl font-bold text-xs transition-colors shadow-xs ${
                      isActive
                        ? 'bg-emerald-500 text-white hover:bg-emerald-600 shadow-lg shadow-emerald-500/20'
                        : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
                    }`}
                  >
                    {btnText}
                  </Link>
                );
              })()}
            </div>
          );
        })}
      </div>
    </section>
  );
}
