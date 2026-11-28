"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { Check, CheckCircle2, Zap } from "lucide-react";
import { PlanCheckoutModal } from "@/components/plan-checkout-modal";
import { useExchangeRate } from "@/lib/exchange-rate";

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
  const [proBilling, setProBilling] = useState<"monthly" | "yearly">("monthly");
  const [pricingCurrency, setPricingCurrency] = useState<"INR" | "USD">("INR");
  const { rate } = useExchangeRate();

  const handleCurrencySwitch = (nextCurr: "INR" | "USD") => {
    setPricingCurrency(nextCurr);
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("tradinglekha_pricing_currency", nextCurr);
        window.dispatchEvent(new CustomEvent("pricingCurrencyChanged", { detail: { currency: nextCurr } }));
      } catch {}
    }
  };

  const formatPlanPrice = (inrAmount: number) => {
    if (inrAmount === 0) return pricingCurrency === "USD" ? "$0" : "₹0";
    if (pricingCurrency === "INR") {
      return `₹${inrAmount.toLocaleString("en-IN")}`;
    }
    const usdVal = inrAmount / (rate || 95);
    return `$${usdVal.toFixed(2)}`;
  };

  useEffect(() => {
    try {
      const cachedTier = localStorage.getItem("tradinglekha_tier");
      const cachedUserStr = localStorage.getItem("tradinglekha_user");
      if (cachedUserStr) {
        const parsed = JSON.parse(cachedUserStr);
        if (parsed) setClientUser((prev: any) => prev || parsed);
      } else if (cachedTier) {
        setClientUser((prev: any) => prev || { tier: cachedTier, plan: cachedTier.toUpperCase() });
      }
    } catch {}

    fetch("/api/user/profile")
      .then((res) => {
        if (res.ok) return res.json();
        if (res.status === 401 && !user) setClientUser(null);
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
      (clientUser?.isPremium || user?.isPremium
        ? "premium"
        : clientUser?.isPro || user?.isPro || isPro
        ? "pro"
        : "basic")
  ).toLowerCase();

  if (rawTier === "premium" || rawTier === "yearly") {
    resolvedTier = "premium";
  } else if (rawTier === "pro" || rawTier === "monthly") {
    resolvedTier = "pro";
  } else {
    resolvedTier = "basic";
  }

  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);
  const [checkoutModalPlan, setCheckoutModalPlan] = useState<"basic" | "pro" | "premium">("pro");

  const handleOpenPlanModal = (planKey: "basic" | "pro" | "premium") => {
    setCheckoutModalPlan(planKey);
    setIsCheckoutModalOpen(true);
  };

  const plans = [
    {
      name: "Essential",
      desc: "Everything you need to start journaling like a pro.",
      priceText: formatPlanPrice(0),
      period: "/ month",
      billingNote: "Free forever. No card needed.",
      badge: "Free Forever",
      badgeStyle: "bg-secondary text-foreground border border-border",
      features: [
        "1 trading profile (Forex, Crypto, Gold, Indian markets)",
        "10 AI Vision Scans / month",
        "90-day trade history retention",
        "Dashboard: net P&L, win %, profit factor",
        "Trade log: manual entry and CSV import",
        "Calendar with daily plan and review",
        "Share your trade as a card (+11 more included)",
      ],
      ctaText: "Start Free",
      planKey: "basic" as const,
    },
    {
      name: proBilling === "monthly" ? "Pro Monthly" : "Pro Yearly",
      desc:
        proBilling === "monthly"
          ? "Full analytics with month-to-month billing."
          : "Same Pro features. Pay once a year and save.",
      priceText: proBilling === "monthly" ? formatPlanPrice(299) : formatPlanPrice(2499),
      period: proBilling === "monthly" ? "/ month" : "/ year",
      billingNote:
        proBilling === "monthly"
          ? "Billed monthly. Cancel anytime."
          : `Just ${formatPlanPrice(208)}/month. Save ${formatPlanPrice(1089)} vs monthly (30%).`,
      badge: proBilling === "monthly" ? "FLEXIBLE" : "BEST VALUE",
      badgeStyle: "bg-white/20 text-white border border-white/30 backdrop-blur-xs",
      features: [
        "Everything in Essential, plus:",
        "2 trading profiles & 100 Scans/mo",
        "2 years trade history retention",
        "Advanced analytics: Performance, Time, Habits, Insights & Risk",
        "Full Discipline Board with Execution Quality Dial",
        "Risk Calculator with position sizing",
        "Psychology Tracker with Cognitive Radar (+6 more)",
      ],
      ctaText: proBilling === "monthly" ? "Get Pro Monthly" : "Get Pro Yearly",
      planKey: "pro" as const,
    },
    {
      name: "Premium",
      desc: "Replay, coaching and lifetime data for serious traders.",
      priceText: formatPlanPrice(2799),
      period: "/ year",
      billingNote: `Just ${formatPlanPrice(233)}/month. Billed yearly only.`,
      badge: "MOST POPULAR",
      badgeStyle: "bg-emerald-400 text-zinc-950 font-extrabold shadow-xs",
      features: [
        "Everything in Pro, plus:",
        "3 trading profiles & Unlimited* Scans/mo",
        "Lifetime trade history (never pruned)",
        "Trade Replay",
        "Coach platform",
        "P&L card & consolidated cross-profile dashboard",
        "Priority support (+6 more included)",
      ],
      ctaText: "Get Premium",
      planKey: "premium" as const,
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

        {/* Currency Switcher (Default INR -> USD conversion) */}
        <div className="inline-flex items-center p-1 rounded-full bg-secondary/80 border border-border shadow-xs mb-2">
          {(["INR", "USD"] as const).map((curr) => {
            const isActive = pricingCurrency === curr;
            return (
              <button
                key={curr}
                type="button"
                onClick={() => handleCurrencySwitch(curr)}
                className={`relative px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                  isActive ? "text-background" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="pricing-currency-pill"
                    className="absolute inset-0 bg-foreground rounded-full shadow-xs"
                    transition={{ type: "spring", stiffness: 450, damping: 32 }}
                  />
                )}
                <span className="relative z-10 font-mono">
                  {curr === "INR" ? "₹ INR" : "$ USD"}
                </span>
              </button>
            );
          })}
        </div>

        {/* User plan status indicator — clean text only, no pill */}
        {loggedIn && (
          <div className="mt-2 inline-flex flex-wrap items-center justify-center gap-2 text-xs font-medium text-muted-foreground">
            <span>
              Active Plan: <strong className="text-emerald-500 uppercase font-bold">{resolvedTier}</strong>
            </span>
            <span className="text-border">·</span>
            <Link href="/dashboard" className="text-foreground font-semibold underline underline-offset-4 hover:text-emerald-500 transition-colors">
              Go to Dashboard
            </Link>
          </div>
        )}
      </div>

      {/* Original 3-Card Contained Box Design */}
      <div className="w-full max-w-6xl mx-auto p-3 sm:p-5 md:p-6 rounded-[32px] bg-secondary/40 dark:bg-zinc-900/40 border border-border/80 shadow-inner">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 items-stretch">
          {plans.map((plan) => {
            const isUserCurrentPlan = loggedIn && resolvedTier === plan.planKey;
            const isIncludedInPlan =
              loggedIn &&
              ((resolvedTier === "premium" && (plan.planKey === "basic" || plan.planKey === "pro")) ||
                (resolvedTier === "pro" && plan.planKey === "basic"));

            const isBasic = plan.planKey === "basic";
            const isProCard = plan.planKey === "pro";

            return (
              <div
                key={plan.planKey}
                onClick={() => handleOpenPlanModal(plan.planKey)}
                className={`rounded-[26px] p-6 sm:p-7 flex flex-col justify-between transition-all duration-300 relative cursor-pointer select-none ${
                  isBasic
                    ? "bg-card text-foreground border border-border shadow-sm hover:shadow-md"
                    : isProCard
                    ? "bg-gradient-to-b from-blue-600 via-blue-600 to-blue-700 dark:from-blue-600 dark:to-blue-800 text-white border border-blue-400/40 shadow-xl hover:shadow-2xl"
                    : "bg-gradient-to-b from-[#10245a] via-[#0b1c48] to-[#071333] text-white border border-blue-400/30 shadow-2xl hover:shadow-2xl"
                }`}
              >
                <div>
                  {/* Top Header: Title & Pill Badge (Rolls on Pro switch) */}
                  <div className="flex items-center justify-between mb-2 overflow-hidden">
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.h3
                        key={plan.name}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.18, ease: "easeOut" }}
                        className="text-2xl font-extrabold tracking-tight"
                      >
                        {plan.name}
                      </motion.h3>
                    </AnimatePresence>
                    <span
                      className={`text-[10px] font-bold px-3 py-1 rounded-full ${
                        isUserCurrentPlan ? "bg-emerald-500 text-white" : plan.badgeStyle
                      }`}
                    >
                      {isUserCurrentPlan ? "✓ Current Plan" : plan.badge}
                    </span>
                  </div>

                  {/* Description (Rolls on Pro switch) */}
                  <div className="overflow-hidden mb-4 min-h-[34px]">
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.p
                        key={plan.desc}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.18, ease: "easeOut" }}
                        className={`text-xs leading-relaxed ${
                          isBasic ? "text-muted-foreground" : "text-white/80"
                        }`}
                      >
                        {plan.desc}
                      </motion.p>
                    </AnimatePresence>
                  </div>

                  {/* Magnetic Monthly / Yearly Slider inside Pro Card */}
                  {isProCard && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center p-1 rounded-full bg-black/25 border border-white/20 mb-4 relative"
                    >
                      {(["monthly", "yearly"] as const).map((cycle) => {
                        const active = proBilling === cycle;
                        return (
                          <button
                            key={cycle}
                            type="button"
                            onClick={() => setProBilling(cycle)}
                            className={`relative px-3.5 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
                              active ? "text-blue-700" : "text-white/80 hover:text-white"
                            }`}
                          >
                            {active && (
                              <motion.div
                                layoutId="pro-billing-magnetic-pill"
                                className="absolute inset-0 bg-white rounded-full shadow-sm"
                                transition={{ type: "spring", stiffness: 450, damping: 32 }}
                              />
                            )}
                            <span className="relative z-10">
                              {cycle === "monthly" ? "Monthly" : "Yearly (Save 30%)"}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Price Row (Rolls on Pro switch) */}
                  <div className="mb-4 overflow-hidden">
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.div
                        key={`${plan.priceText}-${plan.period}`}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -12 }}
                        transition={{ duration: 0.2, ease: "easeOut" }}
                      >
                        <div className="flex items-baseline gap-1.5">
                          <span className="text-4xl sm:text-5xl font-extrabold tracking-tight">
                            {plan.priceText}
                          </span>
                          <span
                            className={`text-xs font-medium ${
                              isBasic ? "text-muted-foreground" : "opacity-90"
                            }`}
                          >
                            {plan.period}
                          </span>
                        </div>
                        <p
                          className={`text-xs mt-1 font-medium ${
                            isBasic ? "text-muted-foreground" : "opacity-90"
                          }`}
                        >
                          {plan.billingNote}
                        </p>
                      </motion.div>
                    </AnimatePresence>
                  </div>

                  {/* Features List with Circle Checkmarks */}
                  <ul
                    className={`space-y-3 pt-4 border-t mb-6 text-xs ${
                      isBasic ? "border-border/60" : "border-white/20"
                    }`}
                  >
                    {plan.features.map((feature, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 leading-snug">
                        <div
                          className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                            isBasic
                              ? "bg-foreground/10 text-foreground"
                              : "bg-white/20 text-white"
                          }`}
                        >
                          <Check size={10} strokeWidth={3} />
                        </div>
                        <span
                          className={
                            isBasic ? "text-foreground/90 font-medium" : "text-white/95 font-medium"
                          }
                        >
                          {feature}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Bottom Card Footer with Banner & Action Button */}
                <div className="space-y-3 pt-2">
                  {isBasic ? (
                    <div className="rounded-2xl p-2.5 bg-secondary/80 border border-border flex items-center justify-between text-xs font-semibold text-foreground">
                      <span className="flex items-center gap-1.5">
                        <Zap size={13} className="text-emerald-500 fill-emerald-500" />
                        <span>1 Profile · 90 days</span>
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 text-[10px] font-bold">
                        10 Scans/mo
                      </span>
                    </div>
                  ) : isProCard ? (
                    <div className="rounded-2xl p-2.5 bg-white/10 border border-white/15 flex items-center justify-between text-xs font-semibold text-white">
                      <span>2 Profiles · 2 years</span>
                      <span className="text-[11px] opacity-90 font-medium">100 Scans/mo</span>
                    </div>
                  ) : (
                    <div className="rounded-2xl p-2.5 bg-white/10 border border-white/15 flex items-center justify-between text-xs font-semibold text-white">
                      <span>3 Profiles · Lifetime</span>
                      <span className="px-2 py-0.5 rounded-full bg-white/20 text-white text-[10px] font-bold">
                        Unlimited* Scans
                      </span>
                    </div>
                  )}

                  {(() => {
                    let btnText = plan.ctaText;
                    const isCurrent = loggedIn && resolvedTier === plan.planKey;
                    const isIncluded = loggedIn && isIncludedInPlan;

                    if (loggedIn) {
                      if (isCurrent) btnText = "Current Plan (Dashboard)";
                      else if (isIncluded) btnText = "Included in Your Plan";
                      else btnText = `Upgrade to ${plan.name}`;
                    }

                    if (isCurrent || isIncluded) {
                      return (
                        <Link
                          href="/dashboard"
                          className={`w-full py-3.5 text-center rounded-xl font-bold text-xs transition-colors shadow-sm block ${
                            isCurrent
                              ? "bg-emerald-500 text-white hover:bg-emerald-600"
                              : "bg-secondary text-foreground hover:bg-secondary/80"
                          }`}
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

      {/* Which plan is right for me? */}
      <div className="w-full max-w-6xl mx-auto mt-8 grid grid-cols-1 md:grid-cols-3 rounded-2xl border border-border/80 bg-card/70 overflow-hidden">
        <div className="p-4 sm:p-5 border-b md:border-b-0 md:border-r border-border/70">
          <p className="text-xs font-bold text-foreground">Just starting out?</p>
          <p className="text-xs text-muted-foreground mt-1">
            Pick <strong className="text-foreground">Essential</strong>. It is free and covers the basics of journaling.
          </p>
        </div>
        <div className="p-4 sm:p-5 border-b md:border-b-0 md:border-r border-border/70">
          <p className="text-xs font-bold text-foreground">Want to fix your mistakes?</p>
          <p className="text-xs text-muted-foreground mt-1">
            Pick <strong className="text-foreground">Pro</strong> for advanced analytics, discipline and psychology tools.
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-bold text-foreground">Want Replay and a coach?</p>
          <p className="text-xs text-muted-foreground mt-1">
            Pick <strong className="text-foreground">Premium</strong> for everything, plus lifetime data.
          </p>
        </div>
      </div>

      {/* Plan Checkout Popup Modal */}
      <PlanCheckoutModal
        isOpen={isCheckoutModalOpen}
        onClose={() => setIsCheckoutModalOpen(false)}
        initialPlan={checkoutModalPlan}
        initialCycle={checkoutModalPlan === "pro" ? proBilling : "yearly"}
        user={clientUser}
      />
    </section>
  );
}
