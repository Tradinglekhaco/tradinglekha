"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { Check, CheckCircle2, Zap } from "lucide-react";
import { PlanCheckoutModal } from "@/components/plan-checkout-modal";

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

    // 2. Fresh fetch from server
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

  // Plan Checkout Modal State
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);
  const [checkoutModalPlan, setCheckoutModalPlan] = useState<"basic" | "pro" | "premium">("pro");

  const handleOpenPlanModal = (planKey: "basic" | "pro" | "premium") => {
    setCheckoutModalPlan(planKey);
    setIsCheckoutModalOpen(true);
  };

  const plans = [
    {
      name: "Basic",
      subtitle: "Habit Builder",
      desc: "For traders establishing disciplined daily journaling in a single primary market.",
      price: 0,
      period: "/ month",
      billingNote: "Free forever, no card needed",
      badge: "Free Forever",
      badgeStyle: "bg-secondary text-foreground border border-border",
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
      planKey: "basic" as const,
      colorTheme: "basic",
    },
    {
      name: "Pro",
      subtitle: "Most popular paid plan",
      desc: "For serious funded traders, copy traders, and daily execution discipline.",
      price: 199,
      period: "/ month",
      billingNote: "Billed monthly • Instant activation • Cancel anytime",
      badge: "Most popular paid plan",
      badgeStyle: "bg-white/20 text-white border border-white/30 backdrop-blur-xs",
      features: [
        "Everything in Basic",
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
      planKey: "pro" as const,
      colorTheme: "pro",
    },
    {
      name: "Premium",
      subtitle: "Best value",
      desc: "For professional traders who want the complete execution edge, tax reports, and trade replay.",
      price: 1499,
      period: "/ year",
      billingNote: "Billed ₹1,499 yearly (Just ₹125/mo) • Save 37%",
      badge: "Best value",
      badgeStyle: "bg-emerald-400 text-zinc-950 font-extrabold shadow-xs",
      features: [
        "Everything in Pro",
        "3 Trading Profiles (Primary + Secondary + Additional)",
        "1,000 AI Vision Scans / month",
        "Lifetime Trade History Retention (Permanent Archive, Never Pruned)",
        "CSV + PDF & CA Tax Reports Export",
        "Trade Replay & Backtesting (Coming Soon)",
        "Consolidated Cross-Profile Portfolio Dashboard",
        "Multi-Market Isolation + Cross-Profile Analytics",
        "Priority 24/7 Desk Support",
      ],
      ctaText: "Get Premium Yearly",
      ctaHref: "/pricing/checkout?plan=premium",
      planKey: "premium" as const,
      colorTheme: "premium",
    },
  ];

  return (
    <section id="pricing" className="w-full max-w-[1240px] mx-auto px-4 sm:px-6 pt-4 sm:pt-6 pb-12 sm:pb-20 overflow-hidden font-sans">
      {/* Header section */}
      <div className="flex flex-col items-center mb-8 sm:mb-12 text-center">
        <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-foreground mb-3 sm:mb-4">
          Invest in your <span className="text-emerald-500">trading edge.</span>
        </h2>
        <p className="text-sm sm:text-base md:text-lg text-muted-foreground max-w-xl mb-3 sm:mb-4">
          One single tilted trade costs more than a year of Tradinglekha. Start tracking your psychology today.
        </p>
        
        <p className="text-[11px] sm:text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-full border border-emerald-500/20">
          Tip: Purchasing Pro yearly (₹1,499/yr) automatically unlocks the full Premium plan (Save 37%)
        </p>

        {/* User plan status indicator — ONLY visible when user is logged in */}
        {loggedIn && (
          <div className="mt-4 sm:mt-6 inline-flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-2xl sm:rounded-full bg-emerald-500/10 border border-emerald-500/30 text-xs font-bold text-foreground max-w-full">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            <span>
              Active Plan: <strong className="text-emerald-500 uppercase">{resolvedTier}</strong>
            </span>
            <span className="text-muted-foreground hidden sm:inline">({plans.find(p => p.planKey === resolvedTier)?.name || resolvedTier} Tier)</span>
            <Link href="/dashboard" className="text-emerald-600 dark:text-emerald-400 underline ml-1 hover:text-emerald-500 transition-colors">
              Dashboard
            </Link>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* CONTAINED BOX WRAPPER (Matching Image 2: Container Box with 3 Cards)      */}
      {/* ========================================================================= */}
      <div className="w-full max-w-6xl mx-auto p-3 sm:p-5 md:p-6 rounded-[32px] bg-secondary/40 dark:bg-zinc-900/40 border border-border/80 shadow-inner">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 items-stretch">
          {plans.map((plan, i) => {
            const isUserCurrentPlan = loggedIn && resolvedTier === plan.planKey;
            const isIncludedInPlan =
              loggedIn &&
              ((resolvedTier === "premium" && (plan.planKey === "basic" || plan.planKey === "pro")) ||
                (resolvedTier === "pro" && plan.planKey === "basic"));

            // Distinct styling for each of the 3 cards matching Image 2
            const isBasic = plan.planKey === "basic";
            const isPro = plan.planKey === "pro";
            const isPremium = plan.planKey === "premium";

            return (
              <div
                key={plan.name}
                onClick={() => {
                  setActivePlan(i);
                  handleOpenPlanModal(plan.planKey);
                }}
                className={`rounded-[26px] p-6 sm:p-7 flex flex-col justify-between transition-all duration-300 relative cursor-pointer select-none ${
                  isBasic
                    ? "bg-card text-foreground border border-border shadow-sm hover:shadow-md"
                    : isPro
                    ? "bg-gradient-to-b from-blue-600 via-blue-600 to-blue-700 dark:from-blue-600 dark:to-blue-800 text-white border border-blue-400/40 shadow-xl hover:shadow-2xl"
                    : "bg-gradient-to-b from-[#10245a] via-[#0b1c48] to-[#071333] text-white border border-blue-400/30 shadow-2xl hover:shadow-2xl"
                }`}
              >
                <div>
                  {/* Top Header: Title & Pill Badge */}
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-2xl font-extrabold tracking-tight">
                      {plan.name}
                    </h3>
                    <span className={`text-[10px] font-bold px-3 py-1 rounded-full ${
                      isUserCurrentPlan
                        ? "bg-emerald-500 text-white"
                        : plan.badgeStyle
                    }`}>
                      {isUserCurrentPlan ? "✓ Current Plan" : plan.badge}
                    </span>
                  </div>

                  {/* Subtitle / Description */}
                  <p className={`text-xs mb-5 min-h-[34px] leading-relaxed ${
                    isBasic ? "text-muted-foreground" : "text-white/80"
                  }`}>
                    {plan.desc}
                  </p>

                  {/* Price Row */}
                  <div className="mb-4">
                    {isBasic ? (
                      <div>
                        <div className="flex items-baseline gap-1">
                          <span className="text-4xl sm:text-5xl font-extrabold tracking-tight">₹0.00</span>
                          <span className="text-xs text-muted-foreground font-semibold">/ month</span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1 font-medium">{plan.billingNote}</p>
                      </div>
                    ) : isPro ? (
                      <div>
                        <div className="flex items-baseline gap-2">
                          <span className="text-4xl sm:text-5xl font-extrabold tracking-tight">₹199</span>
                          <span className="text-xs opacity-90 font-medium">/ month</span>
                        </div>
                        <p className="text-xs opacity-90 mt-1 font-medium">{plan.billingNote}</p>
                      </div>
                    ) : (
                      <div>
                        <div className="flex items-baseline gap-2">
                          <span className="text-4xl sm:text-5xl font-extrabold tracking-tight">₹1,499</span>
                          <span className="text-xs opacity-90 font-medium">/ year</span>
                        </div>
                        <p className="text-xs opacity-90 mt-1 font-medium">{plan.billingNote}</p>
                      </div>
                    )}
                  </div>

                  {/* Features List with Circle Checkmarks */}
                  <ul className={`space-y-3 pt-4 border-t mb-6 text-xs ${
                    isBasic ? "border-border/60" : "border-white/20"
                  }`}>
                    {plan.features.map((feature, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 leading-snug">
                        <div className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                          isBasic
                            ? "bg-foreground/10 text-foreground"
                            : "bg-white/20 text-white"
                        }`}>
                          <Check size={10} strokeWidth={3} />
                        </div>
                        <span className={isBasic ? "text-foreground/90 font-medium" : "text-white/95 font-medium"}>
                          {feature}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Bottom Card Footer with Banner & Action Button */}
                <div className="space-y-3 pt-2">
                  {/* Banner Pill Row */}
                  {isBasic ? (
                    <div className="rounded-2xl p-2.5 bg-secondary/80 border border-border flex items-center justify-between text-xs font-semibold text-foreground">
                      <span className="flex items-center gap-1.5">
                        <Zap size={13} className="text-emerald-500 fill-emerald-500" />
                        <span>Broker sync Free</span>
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 text-[10px] font-bold">
                        No limit
                      </span>
                    </div>
                  ) : isPro ? (
                    <div className="rounded-2xl p-2.5 bg-white/10 border border-white/15 flex items-center justify-between text-xs font-semibold text-white">
                      <span>Monthly flexibility</span>
                      <span className="text-[11px] opacity-90 font-medium">Instant setup</span>
                    </div>
                  ) : (
                    <div className="rounded-2xl p-2.5 bg-white/10 border border-white/15 flex items-center justify-between text-xs font-semibold text-white">
                      <span>Annual pass</span>
                      <span className="px-2 py-0.5 rounded-full bg-white/20 text-white text-[10px] font-bold">Save 37%</span>
                    </div>
                  )}

                  {/* Action CTA Button */}
                  {(() => {
                    let btnText = plan.ctaText;
                    let isCurrent = loggedIn && resolvedTier === plan.planKey;
                    let isIncluded = loggedIn && isIncludedInPlan;

                    if (loggedIn) {
                      if (isCurrent) {
                        btnText = "Current Plan (Dashboard)";
                      } else if (isIncluded) {
                        btnText = "Included in Your Plan";
                      } else {
                        btnText = `Upgrade to ${plan.name}`;
                      }
                    }

                    if (isCurrent || isIncluded) {
                      return (
                        <Link
                          href="/dashboard"
                          className="w-full py-3.5 text-center rounded-xl font-bold text-xs bg-secondary text-foreground hover:bg-secondary/80 transition-colors shadow-xs block"
                        >
                          {btnText}
                        </Link>
                      );
                    }

                    return (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenPlanModal(plan.planKey);
                        }}
                        className={`w-full py-3.5 text-center rounded-xl font-black text-xs transition-all shadow-md cursor-pointer active:scale-[0.98] ${
                          isBasic
                            ? "bg-foreground text-background hover:bg-foreground/90"
                            : "bg-white text-zinc-950 hover:bg-zinc-100"
                        }`}
                      >
                        {btnText}
                      </button>
                    );
                  })()}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Plan Checkout Popup Modal */}
      <PlanCheckoutModal
        isOpen={isCheckoutModalOpen}
        onClose={() => setIsCheckoutModalOpen(false)}
        initialPlan={checkoutModalPlan}
        user={clientUser}
      />
    </section>
  );
}