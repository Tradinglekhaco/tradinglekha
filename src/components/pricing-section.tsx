"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { Check, CheckCircle2, X, Zap } from "lucide-react";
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
  const [mobilePlanKey, setMobilePlanKey] = useState<"basic" | "pro" | "premium">("pro");
  const mobileTouchXRef = useRef<number | null>(null);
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

  const formatPlanPrice = (inrAmount: number, usdOverride?: number) => {
    if (inrAmount === 0) return pricingCurrency === "USD" ? "$0" : "₹0";
    if (pricingCurrency === "INR") {
      return `₹${inrAmount.toLocaleString("en-IN")}`;
    }
    const usdVal = usdOverride !== undefined ? usdOverride : inrAmount / (rate || 95);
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
    if (planKey === "premium") return; // Premium is Coming Soon (promoter-only)
    setCheckoutModalPlan(planKey);
    setIsCheckoutModalOpen(true);
  };

  const plans = [
    {
      name: "Essential",
      desc: "Free trading journal for traders.",
      priceText: formatPlanPrice(0),
      period: "/ month",
      billingNote: "Free forever. No card needed.",
      badge: "Free Forever",
      badgeStyle: "bg-secondary text-foreground border border-border",
      features: [
        { label: "1 trading profile · 90-day rolling history", included: true },
        { label: "Dashboard, Trade Log (CSV + Manual) & Calendar", included: true },
        { label: "Analytics Overview & Share Trade Card", included: true },
        { label: "Study Notes (up to 2 folders) & Playbook (1 setup)", included: true },
        { label: "10 Screenshots/mo & 1 Broker Sync", included: true },
        { label: "Full data export & Email support", included: true },
        { label: "Advanced Analytics (Time, Habits, Insights, Risk)", included: false },
        { label: "Discipline Board, Risk Calculator & Cognitive Radar", included: false },
        { label: "Leaderboard participation & Report Cards", included: false },
        { label: "Trade Replay & Coach Access", included: false },
        { label: "P&L Card, Persona Profile & Early Feature Updates", included: false },
      ],
      ctaText: "Start Free",
      planKey: "basic" as const,
      isComingSoon: false,
    },
    {
      name: proBilling === "monthly" ? "Pro Monthly" : "Pro Yearly",
      desc:
        proBilling === "monthly"
          ? "Full analytics with month-to-month billing."
          : "Same Pro features. Pay once a year and save.",
      priceText: proBilling === "monthly" ? formatPlanPrice(299, 3.49) : formatPlanPrice(2499, 26.99),
      period: proBilling === "monthly" ? "/ month" : "/ year",
      billingNote:
        proBilling === "monthly"
          ? "Billed monthly. Cancel anytime."
          : `Just ${formatPlanPrice(208, 2.25)}/month. Save ${formatPlanPrice(1089, 14.89)} vs monthly.`,
      badge: proBilling === "monthly" ? "FLEXIBLE" : "BEST VALUE",
      badgeStyle: "bg-white/20 text-white border border-white/30 backdrop-blur-xs",
      features: [
        { label: "2 trading profiles · 2-year history (14d grace)", included: true },
        { label: "Dashboard, Trade Log (CSV + Manual) & Calendar", included: true },
        { label: "Analytics Overview & Share Trade Card", included: true },
        { label: "Study Notes (up to 10 folders) & Playbook (up to 10)", included: true },
        { label: "100 Screenshots/mo & 2 Broker Syncs", included: true },
        { label: "Full data export & Email support", included: true },
        { label: "Advanced Analytics (Time, Habits, Insights, Risk)", included: true },
        { label: "Discipline Board, Risk Calculator & Cognitive Radar", included: true },
        { label: "Leaderboard participation & Report Cards", included: true },
        { label: "Trade Replay & Coach Access", included: false },
        { label: "P&L Card, Persona Profile & Early Feature Updates", included: false },
      ],
      ctaText: proBilling === "monthly" ? "Get Pro Monthly" : "Get Pro Yearly",
      planKey: "pro" as const,
      isComingSoon: false,
    },
    {
      name: "Premium",
      desc: "Replay, coaching and lifetime data for serious traders.",
      priceText: "Coming Soon",
      period: "",
      billingNote: "Launching soon.",
      badge: "COMING SOON",
      badgeStyle: "bg-amber-400/20 text-amber-200 border border-amber-300/30 font-extrabold",
      features: [
        { label: "3 trading profiles · Lifetime history", included: true },
        { label: "Dashboard, Trade Log (CSV + Manual) & Calendar", included: true },
        { label: "Analytics Overview & Share Trade Card", included: true },
        {
          label: "Study Notes (Unlimited*) & Playbook (Unlimited*)",
          included: true,
          tooltip: "Fair-use cap: up to 40 study note folders and up to 40 playbook setups.",
        },
        {
          label: "Unlimited* Screenshots/mo & 3 Broker Syncs",
          included: true,
          tooltip: "Fair-use cap: up to 500 screenshots per month.",
        },
        { label: "Full data export & Priority Support", included: true },
        { label: "Advanced Analytics (Time, Habits, Insights, Risk)", included: true },
        { label: "Discipline Board, Risk Calculator & Cognitive Radar", included: true },
        { label: "Leaderboard participation & Report Cards", included: true },
        { label: "Trade Replay & Coach Access", included: true },
        { label: "P&L Card, Persona Profile & Early Feature Updates", included: true },
      ],
      ctaText: "Coming Soon",
      planKey: "premium" as const,
      isComingSoon: true,
    },
  ];

  const visiblePlans = plans.filter((plan) =>
    proBilling === "yearly" ? plan.planKey !== "basic" : plan.planKey !== "premium"
  );
  const resolvedMobileIdx = visiblePlans.findIndex((p) => p.planKey === mobilePlanKey);
  const safeMobileIdx =
    resolvedMobileIdx !== -1
      ? resolvedMobileIdx
      : Math.max(0, visiblePlans.findIndex((p) => p.planKey === "pro"));

  const renderPlanCard = (plan: (typeof plans)[number], sizeClass: string) => {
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
        onClick={() => !plan.isComingSoon && handleOpenPlanModal(plan.planKey)}
        className={`${sizeClass} rounded-[26px] p-6 sm:p-7 flex flex-col justify-between transition-shadow duration-300 relative select-none ${
          plan.isComingSoon ? "cursor-default opacity-95" : "cursor-pointer"
        } ${
          isBasic
            ? "bg-card text-foreground border border-border shadow-sm hover:shadow-md"
            : isProCard
            ? "bg-gradient-to-b from-blue-600 via-blue-600 to-blue-700 dark:from-blue-600 dark:to-blue-800 text-white border border-blue-400/40 shadow-xl hover:shadow-2xl"
            : "bg-gradient-to-b from-[#10245a] via-[#0b1c48] to-[#071333] text-white border border-blue-400/30 shadow-2xl"
        }`}
      >
        <div>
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

          <div className="mb-4">
            <div className="flex items-baseline gap-1.5">
              <div className="relative overflow-hidden inline-flex items-baseline">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={plan.priceText}
                    initial={{ y: "100%", opacity: 0 }}
                    animate={{ y: "0%", opacity: 1 }}
                    exit={{ y: "-100%", opacity: 0 }}
                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                    className={`inline-block font-extrabold tracking-tight tabular-nums whitespace-nowrap ${
                      plan.priceText === "Coming Soon" ? "text-3xl sm:text-[34px]" : "text-4xl sm:text-5xl"
                    }`}
                  >
                    {plan.priceText}
                  </motion.span>
                </AnimatePresence>
              </div>
              {plan.period && (
                <div className="relative overflow-hidden inline-flex items-baseline">
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.span
                      key={plan.period}
                      initial={{ y: "100%", opacity: 0 }}
                      animate={{ y: "0%", opacity: 1 }}
                      exit={{ y: "-100%", opacity: 0 }}
                      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                      className={`inline-block text-xs font-medium ${
                        isBasic ? "text-muted-foreground" : "opacity-90"
                      }`}
                    >
                      {plan.period}
                    </motion.span>
                  </AnimatePresence>
                </div>
              )}
            </div>
            <div className="relative overflow-hidden mt-1">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.p
                  key={plan.billingNote}
                  initial={{ y: "100%", opacity: 0 }}
                  animate={{ y: "0%", opacity: 1 }}
                  exit={{ y: "-100%", opacity: 0 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className={`text-xs font-medium ${
                    isBasic ? "text-muted-foreground" : "opacity-90"
                  }`}
                >
                  {plan.billingNote}
                </motion.p>
              </AnimatePresence>
            </div>
          </div>

          <ul
            className={`space-y-2.5 pt-4 border-t mb-6 text-xs ${
              isBasic ? "border-border/60" : "border-white/20"
            }`}
          >
            {plan.features.map((feature: { label: string; included: boolean; tooltip?: string }, idx: number) => (
              <li
                key={idx}
                title={feature.tooltip}
                className={`flex items-start gap-2.5 leading-snug ${feature.tooltip ? "cursor-help" : ""}`}
              >
                <div
                  className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                    feature.included
                      ? isBasic
                        ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                        : "bg-emerald-400/20 text-emerald-300"
                      : isBasic
                      ? "bg-secondary text-muted-foreground/50"
                      : "bg-white/10 text-white/35"
                  }`}
                >
                  {feature.included ? <Check size={10} strokeWidth={3} /> : <X size={10} strokeWidth={2.5} />}
                </div>
                <span
                  className={
                    feature.included
                      ? isBasic
                        ? "text-foreground/90 font-medium"
                        : "text-white/95 font-medium"
                      : isBasic
                      ? "text-muted-foreground/60 line-through decoration-muted-foreground/30"
                      : "text-white/40 line-through decoration-white/25"
                  }
                >
                  {feature.label}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-3 pt-2">
          {isBasic ? (
            <div className="rounded-2xl p-2.5 bg-secondary/80 border border-border flex items-center justify-between gap-2 text-xs font-semibold text-foreground">
              <span className="flex items-center gap-1.5">
                <Zap size={13} className="text-emerald-500 fill-emerald-500" />
                <span>1 Profile · 90 days</span>
              </span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-[10px] font-bold">
                Core Journal
              </span>
            </div>
          ) : isProCard ? (
            <div className="rounded-2xl p-2.5 bg-white/10 border border-white/15 flex items-center justify-between gap-2 text-xs font-semibold text-white">
              <span>2 Profiles · 2 years</span>
              <span className="px-2 py-0.5 rounded-full bg-white/15 text-white border border-white/20 text-[10px] font-bold">
                Advanced Analytics
              </span>
            </div>
          ) : (
            <div className="rounded-2xl p-2.5 bg-white/10 border border-white/15 flex items-center justify-between gap-2 text-xs font-semibold text-white">
              <span>3 Profiles · Lifetime</span>
              <span className="px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-200 border border-amber-300/30 text-[10px] font-bold">
                Trade Replay &amp; Coach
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

            if (plan.isComingSoon && !isCurrent) {
              return (
                <button
                  type="button"
                  disabled
                  onClick={(e) => e.stopPropagation()}
                  className="w-full py-3.5 text-center rounded-xl font-bold text-xs bg-white/15 text-white/75 border border-white/20 cursor-not-allowed"
                >
                  Coming Soon
                </button>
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
  };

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

        {/* Currency & Monthly/Yearly Switchers */}
        <div className="flex flex-wrap items-center justify-center gap-3 mb-2">
          <div className="inline-flex items-center p-1 rounded-full bg-secondary/80 border border-border shadow-xs">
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

          <div className="inline-flex items-center p-1 rounded-full bg-secondary/80 border border-border shadow-xs">
            {(["monthly", "yearly"] as const).map((cycle) => {
              const active = proBilling === cycle;
              return (
                <button
                  key={cycle}
                  type="button"
                  onClick={() => setProBilling(cycle)}
                  className={`relative px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                    active ? "text-background" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="top-billing-pill"
                      className="absolute inset-0 bg-foreground rounded-full shadow-xs"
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

      {/* Contained Pricing Box: Mobile horizontal slider + Desktop 2-card layout */}
      <motion.div
        initial={false}
        animate={{ maxWidth: 772 }}
        transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
        className="w-full mx-auto p-3 sm:p-5 md:p-6 rounded-[32px] bg-secondary/40 dark:bg-zinc-900/40 border border-border/80 shadow-inner overflow-hidden"
      >
        {/* Mobile: Plan Switcher + Horizontal Slider (container stays fixed size) */}
        <div className="lg:hidden space-y-3">
          <div className="flex items-center justify-center">
            <div className="inline-flex items-center p-1 rounded-full bg-background/80 border border-border shadow-xs">
              {visiblePlans.map((p, idx) => {
                const isActive = safeMobileIdx === idx;
                return (
                  <button
                    key={p.planKey}
                    type="button"
                    onClick={() => setMobilePlanKey(p.planKey)}
                    className={`relative px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                      isActive ? "text-background" : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="mobile-plan-pill"
                        className="absolute inset-0 bg-foreground rounded-full shadow-xs"
                        transition={{ type: "spring", stiffness: 450, damping: 32 }}
                      />
                    )}
                    <span className="relative z-10">
                      {p.planKey === "basic" ? "Essential" : p.planKey === "pro" ? "Pro" : "Premium"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div
            className="overflow-hidden rounded-[26px]"
            onTouchStart={(e) => {
              mobileTouchXRef.current = e.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              if (mobileTouchXRef.current === null) return;
              const delta = (e.changedTouches[0]?.clientX ?? 0) - mobileTouchXRef.current;
              mobileTouchXRef.current = null;
              if (delta < -40 && safeMobileIdx < visiblePlans.length - 1) {
                setMobilePlanKey(visiblePlans[safeMobileIdx + 1].planKey);
              } else if (delta > 40 && safeMobileIdx > 0) {
                setMobilePlanKey(visiblePlans[safeMobileIdx - 1].planKey);
              }
            }}
          >
            <motion.div
              animate={{ x: `-${safeMobileIdx * 100}%` }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              className="flex items-stretch"
            >
              {visiblePlans.map((plan) => renderPlanCard(plan, "w-full shrink-0"))}
            </motion.div>
          </div>
        </div>

        {/* Desktop: Smooth 2-slot carousel track — Monthly [Essential, Pro] <-> Yearly [Pro, Premium] */}
        <div className="hidden lg:block w-[724px] mx-auto overflow-hidden">
          <motion.div
            initial={false}
            animate={{ x: proBilling === "yearly" ? -372 : 0 }}
            transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-row gap-5 items-stretch"
          >
            {plans.map((plan) => {
              const isVisibleInCycle =
                proBilling === "yearly" ? plan.planKey !== "basic" : plan.planKey !== "premium";
              return (
                <motion.div
                  key={plan.planKey}
                  animate={{ opacity: isVisibleInCycle ? 1 : 0.25, scale: isVisibleInCycle ? 1 : 0.98 }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  className="w-[352px] shrink-0 flex"
                >
                  {renderPlanCard(plan, "w-full")}
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </motion.div>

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
