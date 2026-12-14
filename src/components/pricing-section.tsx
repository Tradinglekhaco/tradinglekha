"use client";

import { useState, useEffect, useRef } from "react";
import { ScrollTextMorph } from "@/components/forgeui/text-morph";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { Check, CheckCircle2, Crown, X, Zap } from "lucide-react";
import { PlanCheckoutModal, PLAN_FEATURES } from "@/components/plan-checkout-modal";
import { PlanBadge, PremiumDiamondIcon } from "@/components/plan-identifier";
import { useExchangeRate } from "@/lib/exchange-rate";
import { DEFAULT_PRICING_CONFIG, type DynamicPricingConfig } from "@/lib/pricing-defaults";

export function PricingSection({
  user,
  isLoggedIn = false,
  isPro = false,
  userTier,
  activeBillingCycle,
  embedded = false,
}: {
  user?: any;
  isLoggedIn?: boolean;
  isPro?: boolean;
  userTier?: string;
  activeBillingCycle?: "monthly" | "yearly";
  embedded?: boolean;
}) {
  const [clientUser, setClientUser] = useState<any>(user || null);
  const [proBilling, setProBilling] = useState<"monthly" | "yearly">(
    activeBillingCycle === "yearly" ? "yearly" : "monthly"
  );
  const [pricingCurrency, setPricingCurrency] = useState<"INR" | "USD">("USD");
  const [dynamicPricing, setDynamicPricing] = useState<DynamicPricingConfig>(DEFAULT_PRICING_CONFIG);
  const initialTierKey: "basic" | "pro" | "premium" =
    (userTier || user?.tier || (user?.isPremium ? "premium" : user?.isPro || isPro ? "pro" : "basic")).toLowerCase() === "premium"
      ? "premium"
      : (userTier || user?.tier || (user?.isPro || isPro ? "pro" : "basic")).toLowerCase() === "pro"
      ? "pro"
      : "basic";
  const [mobilePlanKey, setMobilePlanKey] = useState<"basic" | "pro" | "premium">(initialTierKey);
  const mobileTouchXRef = useRef<number | null>(null);
  const { rate } = useExchangeRate();

  useEffect(() => {
    let active = true;
    const syncPricing = () => {
      fetch("/api/pricing", { cache: "no-store", headers: { "Cache-Control": "no-cache" } })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (!active || !data?.config) return;
          setDynamicPricing((prev) => {
            if (prev?.updatedAt && data.config.updatedAt && prev.updatedAt === data.config.updatedAt) {
              return prev;
            }
            return data.config;
          });
        })
        .catch(() => {});
    };

    syncPricing();
    const onFocus = () => syncPricing();
    const onVisibility = () => {
      if (document.visibilityState === "visible") syncPricing();
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === "tradinglekha_pricing_updated_at") syncPricing();
    };
    window.addEventListener("focus", onFocus);
    window.addEventListener("pricingUpdated", onFocus);
    window.addEventListener("storage", onStorage);
    document.addEventListener("visibilitychange", onVisibility);
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") syncPricing();
    }, 15000);

    return () => {
      active = false;
      clearInterval(interval);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("pricingUpdated", onFocus);
      window.removeEventListener("storage", onStorage);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const handleBillingSwitch = (nextBilling: "monthly" | "yearly") => {
    setProBilling(nextBilling);
    if (typeof window !== "undefined") {
      try {
        window.dispatchEvent(
          new CustomEvent("pricingBillingChanged", { detail: { billing: nextBilling } })
        );
      } catch {}
    }
  };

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

  const currentBillingCycle: "monthly" | "yearly" =
    (activeBillingCycle || clientUser?.subscription?.billingCycle || clientUser?.billingCycle || "monthly") === "yearly"
      ? "yearly"
      : "monthly";

  useEffect(() => {
    if (activeBillingCycle === "yearly" || activeBillingCycle === "monthly") {
      setProBilling(activeBillingCycle);
    }
  }, [activeBillingCycle]);

  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);
  const [checkoutModalPlan, setCheckoutModalPlan] = useState<"basic" | "pro" | "premium">("pro");
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});
  const [desktopExpanded, setDesktopExpanded] = useState(false);

  const toggleCardFeatures = (planKey: string) => {
    setExpandedCards((prev) => ({ ...prev, [planKey]: !prev[planKey] }));
  };

  const isPlanPurchaseBlocked = (planKey: "basic" | "pro" | "premium") => {
    if (planKey === "premium") return true;
    if (!loggedIn) return false;
    if (resolvedTier === "premium") return true;
    if (resolvedTier === "basic" && planKey === "basic") return true;
    if (resolvedTier === "pro") {
      if (planKey === "basic") return true;
      if (planKey === "pro") {
        if (currentBillingCycle === "yearly") return true;
        if (currentBillingCycle === proBilling) return true;
      }
    }
    return false;
  };

  const handleOpenPlanModal = (planKey: "basic" | "pro" | "premium") => {
    if (isPlanPurchaseBlocked(planKey)) return;
    setCheckoutModalPlan(planKey);
    setIsCheckoutModalOpen(true);
  };

  const activeProCfg = proBilling === "monthly" ? dynamicPricing.proMonthly : dynamicPricing.proYearly;
  const monthlyUsd = dynamicPricing.proMonthly.usdAmount || 3.49;
  const yearlyUsd = dynamicPricing.proYearly.usdAmount || 26.99;
  const yearlyMonthlyInr = Math.round((dynamicPricing.proYearly.inrAmount || 2499) / 12);
  const yearlyMonthlyUsd = Number((yearlyUsd / 12).toFixed(2));
  const yearlySaveInr = Math.max(0, (dynamicPricing.proMonthly.inrAmount || 299) * 12 - (dynamicPricing.proYearly.inrAmount || 2499));
  const yearlySaveUsd = Math.max(0, Number((monthlyUsd * 12 - yearlyUsd).toFixed(2)));
  const originalProPriceText =
    proBilling === "monthly"
      ? formatPlanPrice(599)
      : formatPlanPrice(5999);

  const plans = [
    {
      name: dynamicPricing.basic.name || "Essential",
      desc: dynamicPricing.basic.description,
      priceText: formatPlanPrice(dynamicPricing.basic.inrAmount, dynamicPricing.basic.usdAmount),
      originalPriceText: null as string | null,
      period: "/ month",
      billingNote: "Free forever — starting our new trading journal together.",
      badge: dynamicPricing.basic.badge || "Free Forever",
      badgeStyle: "bg-secondary text-foreground border border-border",
      features: dynamicPricing.basic.features.map((label) => ({ label, included: true })),
      ctaText: "Start Free",
      planKey: "basic" as const,
      isComingSoon: false,
    },
    {
      name: activeProCfg.name || (proBilling === "monthly" ? "Pro Monthly" : "Pro Yearly"),
      desc: activeProCfg.description,
      priceText: formatPlanPrice(activeProCfg.inrAmount, activeProCfg.usdAmount),
      originalPriceText: originalProPriceText,
      period: proBilling === "monthly" ? "/ month" : "/ year",
      billingNote:
        proBilling === "monthly"
          ? "Launch offer with LAUNCH50 — starting our new trading journal."
          : `Just ${formatPlanPrice(yearlyMonthlyInr, yearlyMonthlyUsd)}/month with LAUNCH50 (Save ${formatPlanPrice(yearlySaveInr, yearlySaveUsd)} vs monthly).`,
      badge: activeProCfg.badge || (proBilling === "monthly" ? "FLEXIBLE" : "BEST VALUE"),
      badgeStyle: "bg-white/20 text-white border border-white/30 backdrop-blur-xs",
      features: activeProCfg.features.map((label) => ({ label, included: true })),
      ctaText: proBilling === "monthly" ? "Get Pro Monthly" : "Get Pro Yearly",
      planKey: "pro" as const,
      isComingSoon: false,
    },
    {
      name: dynamicPricing.premium.name || "Premium",
      desc: dynamicPricing.premium.description,
      priceText: "Coming Soon",
      originalPriceText: null as string | null,
      period: "",
      billingNote: "Launching soon.",
      badge: dynamicPricing.premium.badge || "COMING SOON",
      badgeStyle: "bg-amber-400/20 text-amber-200 border border-amber-300/30 font-extrabold",
      features: dynamicPricing.premium.features.map((label) => ({
        label,
        included: true,
        tooltip: label.includes("Unlimited*")
          ? "Fair-use cap: up to 40 study note folders/playbooks and up to 500 screenshots per month."
          : undefined,
      })),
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

  const renderPlanCard = (
    plan: (typeof plans)[number],
    sizeClass: string,
    isDesktopMode: boolean = false
  ) => {
    const isUserCurrentPlan =
      loggedIn &&
      resolvedTier === plan.planKey &&
      (plan.planKey !== "pro" || currentBillingCycle === proBilling);
    const isIncludedInPlan =
      loggedIn &&
      ((resolvedTier === "premium" && (plan.planKey === "basic" || plan.planKey === "pro")) ||
        (resolvedTier === "pro" && plan.planKey === "basic"));

    const isBasic = plan.planKey === "basic";
    const isProCard = plan.planKey === "pro";

    const cardBlocked = isPlanPurchaseBlocked(plan.planKey);
    return (
        <div key={plan.planKey} className={`${sizeClass} relative pt-3 flex`}>
          <div className="absolute -top-0.5 left-1/2 -translate-x-1/2 z-20 whitespace-nowrap">
            {isBasic ? (
              <span className="inline-flex items-center gap-1 px-3.5 py-1 rounded-full bg-zinc-600 dark:bg-zinc-700 text-white text-[10px] font-extrabold uppercase tracking-wider shadow-md shadow-zinc-500/20">
                <span>★</span>
                <span>Free Forever</span>
              </span>
            ) : isProCard ? (
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={proBilling}
                  initial={{ opacity: 0, y: -4, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.95 }}
                  transition={{ duration: 0.18, ease: "easeOut" }}
                  className="inline-flex items-center gap-1 px-3.5 py-1 rounded-full bg-[#2563EB] text-white text-[10px] font-extrabold uppercase tracking-wider shadow-md shadow-[#2563EB]/25"
                >
                  <span>★</span>
                  <span>{proBilling === "monthly" ? "Most Affordable" : "Most Popular"}</span>
                </motion.span>
              </AnimatePresence>
            ) : (
              <span className="inline-flex items-center gap-1 px-3.5 py-1 rounded-full bg-gradient-to-r from-[#B8913A] to-[#D4AF37] text-white text-[10px] font-extrabold uppercase tracking-wider shadow-md shadow-[#B8913A]/25">
                <PremiumDiamondIcon className="w-3.5 h-3.5 shrink-0" />
                <span>Coming Soon</span>
              </span>
            )}
          </div>
          <div
            onClick={() => !cardBlocked && !plan.isComingSoon && handleOpenPlanModal(plan.planKey)}
            className={`w-full rounded-[24px] p-5 md:p-7 flex flex-col justify-between transition-shadow duration-300 relative select-none bg-card text-foreground ${
              plan.isComingSoon || cardBlocked ? "cursor-default opacity-95" : "cursor-pointer"
            } ${
              isBasic
                ? "border-2 border-zinc-400/55 dark:border-zinc-700 shadow-sm hover:shadow-md"
                : isProCard
                ? "border-2 border-[#2563EB] shadow-[0_12px_36px_-12px_rgba(37,99,235,0.22)] hover:shadow-[0_16px_42px_-12px_rgba(37,99,235,0.3)]"
                : "border-2 border-[#B8913A] shadow-[0_12px_36px_-12px_rgba(184,145,58,0.22)]"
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
                className={`text-xl font-extrabold tracking-tight inline-flex items-center gap-1.5 ${
                  isBasic
                    ? "text-zinc-700 dark:text-zinc-300"
                    : isProCard
                    ? "text-[#2563EB] dark:text-blue-400"
                    : "text-[#B8860B] dark:text-[#E5B84B]"
                }`}
              >
                {plan.planKey === "premium" && (
                  <PremiumDiamondIcon className="w-4 h-4 shrink-0" />
                )}
                <span>{plan.name}</span>
              </motion.h3>
            </AnimatePresence>
            <span
              className={`text-[10px] font-bold px-3 py-1 rounded-full ${
                isUserCurrentPlan
                  ? "bg-emerald-500 text-white"
                  : isProCard
                  ? "bg-[#2563EB]/10 text-[#2563EB] dark:text-blue-400 border border-[#2563EB]/25"
                  : !isBasic
                  ? "bg-[#B8913A]/10 text-[#B8860B] dark:text-[#E5B84B] border border-[#B8913A]/30"
                  : plan.badgeStyle
              }`}
            >
              {isUserCurrentPlan ? "✓ Current Plan" : plan.badge}
            </span>
          </div>

          <div className="overflow-hidden mb-3 min-h-[30px]">
            <AnimatePresence mode="wait" initial={false}>
              <motion.p
                key={plan.desc}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18, ease: "easeOut" }}
                className="text-xs leading-relaxed text-muted-foreground"
              >
                {plan.desc}
              </motion.p>
            </AnimatePresence>
          </div>

          <div className="mb-3.5">
            <div className="flex flex-wrap items-baseline gap-2">
              <div className="relative overflow-hidden inline-flex items-baseline">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={plan.priceText}
                    initial={{ y: "100%", opacity: 0 }}
                    animate={{ y: "0%", opacity: 1 }}
                    exit={{ y: "-100%", opacity: 0 }}
                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                    className={`inline-block font-extrabold tracking-tight tabular-nums whitespace-nowrap ${
                      plan.priceText === "Coming Soon" ? "text-2xl sm:text-[28px]" : "text-3xl sm:text-4xl"
                    }`}
                  >
                    {plan.priceText}
                  </motion.span>
                </AnimatePresence>
              </div>
              {plan.originalPriceText && (
                <span className="text-lg sm:text-xl font-bold text-muted-foreground/70 line-through tabular-nums whitespace-nowrap">
                  {plan.originalPriceText}
                </span>
              )}
              {plan.period && (
                <div className="relative overflow-hidden inline-flex items-baseline">
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.span
                      key={plan.period}
                      initial={{ y: "100%", opacity: 0 }}
                      animate={{ y: "0%", opacity: 1 }}
                      exit={{ y: "-100%", opacity: 0 }}
                      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                      className="inline-block text-xs font-medium text-muted-foreground"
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
                  className="text-xs font-medium text-muted-foreground"
                >
                  {plan.billingNote}
                </motion.p>
              </AnimatePresence>
            </div>
          </div>

          {(() => {
            const fallbackGroup = PLAN_FEATURES[plan.planKey];
            const rawDynamicFeatures = Array.isArray(plan.features)
              ? plan.features.map((f) => f.label.trim()).filter(Boolean)
              : [];
            const seenLabels = new Set<string>();
            const dedupedDynamic = rawDynamicFeatures.filter((label) => {
              const key = label.toLowerCase();
              if (seenLabels.has(key)) return false;
              seenLabels.add(key);
              return true;
            });

            let featureGroup = fallbackGroup;
            if (dedupedDynamic.length > 0) {
              const inheritedIdx = dedupedDynamic.findIndex((l) => /^everything in\b/i.test(l));
              const inheritedFrom = inheritedIdx >= 0 ? dedupedDynamic[inheritedIdx] : undefined;
              const remaining = dedupedDynamic.filter((_, idx) => idx !== inheritedIdx);
              featureGroup = {
                inheritedFrom,
                highlighted: remaining.slice(0, 6),
                more: remaining.slice(6),
              };
            }

            const isExpanded = isDesktopMode
              ? desktopExpanded
              : Boolean(expandedCards[plan.planKey]);
            const highlightedTickClass = isBasic
              ? "text-zinc-500 dark:text-zinc-400"
              : isProCard
              ? "text-[#2563EB]"
              : "text-[#B8913A]";

            return (
              <>
                <ul className="space-y-2 pt-3.5 border-t border-border/60 mb-2.5 text-[11.5px]">
                  {featureGroup.inheritedFrom && (
                    <li className="flex items-start gap-2.5 leading-snug">
                      <Check
                        size={14}
                        strokeWidth={2.4}
                        className="shrink-0 mt-0.5 text-foreground"
                      />
                      <span className="text-foreground font-semibold">
                        {featureGroup.inheritedFrom}
                      </span>
                    </li>
                  )}

                  {featureGroup.highlighted.map((label, idx) => (
                    <li key={`hl-${idx}`} className="flex items-start gap-2.5 leading-snug">
                      <CheckCircle2
                        size={15}
                        strokeWidth={2.2}
                        className={`${highlightedTickClass} shrink-0 mt-0.5`}
                      />
                      <span className="text-foreground/95 font-medium">
                        {label}
                      </span>
                    </li>
                  ))}
                </ul>

                <AnimatePresence initial={false}>
                  {isExpanded && featureGroup.more.length > 0 && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{
                        opacity: 1,
                        height: "auto",
                        transition: {
                          height: { duration: 0.36, ease: [0.22, 1, 0.36, 1] },
                          opacity: { duration: 0.24, delay: 0.05, ease: "easeOut" },
                        },
                      }}
                      exit={{
                        opacity: 0,
                        height: 0,
                        transition: {
                          opacity: { duration: 0.18, ease: "easeOut" },
                          height: { duration: 0.34, ease: [0.22, 1, 0.36, 1] },
                        },
                      }}
                      className="overflow-hidden will-change-[height,opacity]"
                    >
                      <ul className="space-y-2 pb-2.5 text-[11.5px]">
                        {featureGroup.more.map((label, idx) => (
                          <li key={`more-${idx}`} className="flex items-start gap-2.5 leading-snug">
                            <Check
                              size={13}
                              strokeWidth={2}
                              className="shrink-0 mt-0.5 text-muted-foreground/70"
                            />
                            <span className="text-muted-foreground">
                              {label}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </motion.div>
                  )}
                </AnimatePresence>

                {featureGroup.more.length > 0 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (isDesktopMode) {
                        setDesktopExpanded((prev) => !prev);
                      } else {
                        toggleCardFeatures(plan.planKey);
                      }
                    }}
                    className="mb-5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border border-border bg-secondary/60 text-foreground hover:bg-secondary transition-colors cursor-pointer"
                  >
                    <span>
                      {isExpanded ? "Show less" : `+ ${featureGroup.more.length} more`}
                    </span>
                  </button>
                )}
              </>
            );
          })()}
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
            <div className="rounded-2xl p-2.5 bg-[#2563EB]/5 border border-[#2563EB]/20 flex items-center justify-between gap-2 text-xs font-semibold text-foreground">
              <span>2 Profiles · 2 years</span>
              <span className="px-2 py-0.5 rounded-full bg-[#2563EB]/10 text-[#2563EB] dark:text-blue-400 border border-[#2563EB]/25 text-[10px] font-bold">
                Advanced Analytics
              </span>
            </div>
          ) : (
            <div className="rounded-2xl p-2.5 bg-[#B8913A]/8 border border-[#B8913A]/25 flex items-center justify-between gap-2 text-xs font-semibold text-foreground">
              <span>3 Profiles · Lifetime</span>
              <span className="px-2 py-0.5 rounded-full bg-[#B8913A]/15 text-[#B8860B] dark:text-[#E5B84B] border border-[#B8913A]/30 text-[10px] font-bold">
                Trade Replay &amp; Coach
              </span>
            </div>
          )}

          {(() => {
            let btnText = plan.ctaText;
            const isCurrent = isUserCurrentPlan;
            const isIncluded = loggedIn && isIncludedInPlan;
            const isProSameOrDowngrade =
              loggedIn &&
              resolvedTier === "pro" &&
              plan.planKey === "pro" &&
              (currentBillingCycle === "yearly" || currentBillingCycle === proBilling);

            if (loggedIn) {
              if (resolvedTier === "premium") {
                btnText = isCurrent ? "Current Plan (Highest Tier)" : "Included in Your Plan";
              } else if (isProSameOrDowngrade) {
                btnText =
                  currentBillingCycle === "yearly" && proBilling === "monthly"
                    ? "Included in Pro Yearly"
                    : "Current Plan";
              } else if (isCurrent) {
                btnText = "Current Plan";
              } else if (isIncluded) {
                btnText = "Included in Your Plan";
              } else {
                btnText = `Upgrade to ${plan.name}`;
              }
            }

            if (resolvedTier === "premium" || isIncluded || (isCurrent && plan.planKey === "basic")) {
              return embedded ? (
                <button
                  type="button"
                  disabled
                  onClick={(e) => e.stopPropagation()}
                  className={`w-full py-3.5 text-center rounded-xl font-bold text-xs block cursor-not-allowed ${
                    isCurrent
                      ? "bg-emerald-500 text-white"
                      : "bg-secondary text-muted-foreground border border-border"
                  }`}
                >
                  {isCurrent ? "Current Active Plan" : btnText}
                </button>
              ) : (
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

            if (isProSameOrDowngrade) {
              const isExactProPlan = currentBillingCycle === proBilling;
              return (
                <div className="space-y-2">
                  <button
                    type="button"
                    disabled
                    onClick={(e) => e.stopPropagation()}
                    className={`w-full py-3.5 px-3 text-center rounded-xl font-bold text-xs cursor-not-allowed leading-snug ${
                      isExactProPlan
                        ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30"
                        : "bg-secondary text-muted-foreground border border-border"
                    }`}
                  >
                    {btnText}
                  </button>
                  {isExactProPlan && (
                    <p className="text-[11px] text-center text-muted-foreground leading-snug">
                      You can do the payment after your plan expires.
                    </p>
                  )}
                </div>
              );
            }

            if (plan.isComingSoon && !isCurrent) {
              return (
                <button
                  type="button"
                  disabled
                  onClick={(e) => e.stopPropagation()}
                  className="w-full py-3.5 text-center rounded-xl font-bold text-xs bg-secondary text-muted-foreground border border-border cursor-not-allowed"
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
                    : isProCard
                    ? "bg-[#2563EB] hover:bg-blue-700 text-white shadow-[#2563EB]/25"
                    : "bg-white text-zinc-950 hover:bg-zinc-100"
                }`}
              >
                {btnText}
              </button>
            );
          })()}
        </div>
        </div>
      </div>
    );
  };

  return (
    <section
      id={embedded ? "settings-pricing" : "pricing"}
      className={
        embedded
          ? "w-full overflow-hidden font-sans"
          : "w-full max-w-[1240px] mx-auto px-4 sm:px-6 pt-4 sm:pt-6 pb-12 sm:pb-20 overflow-hidden font-sans"
      }
    >
      {/* Header section */}
      <div className={`flex flex-col items-center ${embedded ? "mb-6" : "mb-8 sm:mb-12"} text-center`}>
        {!embedded && (
          <>
            <h2 className="text-3xl sm:text-5xl md:text-[56px] lg:text-[64px] font-bold tracking-tighter text-foreground leading-[1.1] mb-3 sm:mb-4">
              <ScrollTextMorph text="Invest in your" />{" "}
              <span className="text-emerald-500">
                <ScrollTextMorph text="trading edge." delay={0.14} />
              </span>
            </h2>
            <p className="text-sm sm:text-base md:text-lg text-muted-foreground max-w-xl mb-3 sm:mb-4">
              One single tilted trade costs more than a year of Tradinglekha. Start tracking your psychology today.
            </p>
          </>
        )}

        {/* Currency Switcher (Centered, Larger Raised Light Pill) + Monthly/Yearly Toggle Switch Directly Below */}
        <div className="flex flex-col items-center justify-center gap-4 mb-3">
          <div className="inline-flex items-center p-1.5 rounded-full bg-secondary/90 dark:bg-zinc-900/90 border border-border/80 shadow-inner">
            {(["USD", "INR"] as const).map((curr) => {
              const isActive = pricingCurrency === curr;
              return (
                <button
                  key={curr}
                  type="button"
                  onClick={() => handleCurrencySwitch(curr)}
                  className={`relative px-6 py-2 rounded-full text-sm font-bold transition-colors cursor-pointer ${
                    isActive ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="pricing-currency-pill"
                      className="absolute inset-0 bg-white dark:bg-zinc-800 rounded-full shadow-sm border border-black/5 dark:border-white/10"
                      transition={{ type: "spring", stiffness: 450, damping: 32 }}
                    />
                  )}
                  <span className="relative z-10 font-mono tracking-tight">
                    {curr === "INR" ? "₹ INR" : "$ USD"}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="inline-flex items-center justify-center gap-3.5 select-none">
            <button
              type="button"
              onClick={() => handleBillingSwitch("monthly")}
              className={`text-sm sm:text-base transition-colors cursor-pointer ${
                proBilling === "monthly"
                  ? "font-bold text-foreground"
                  : "font-medium text-muted-foreground hover:text-foreground"
              }`}
            >
              Monthly
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={proBilling === "yearly"}
              aria-label="Toggle Monthly or Yearly billing"
              onClick={() => handleBillingSwitch(proBilling === "monthly" ? "yearly" : "monthly")}
              className={`relative w-14 h-8 rounded-full p-1 shadow-inner cursor-pointer transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/50 ${
                proBilling === "yearly"
                  ? "bg-[#2563EB]"
                  : "bg-zinc-300 dark:bg-zinc-700"
              }`}
            >
              <motion.span
                layout
                transition={{ type: "spring", stiffness: 500, damping: 32 }}
                className={`block w-6 h-6 rounded-full bg-white shadow-md ${
                  proBilling === "yearly" ? "ml-auto" : "mr-auto"
                }`}
              />
            </button>

            <button
              type="button"
              onClick={() => handleBillingSwitch("yearly")}
              className="inline-flex items-center gap-2 cursor-pointer"
            >
              <span
                className={`text-sm sm:text-base transition-colors ${
                  proBilling === "yearly"
                    ? "font-bold text-foreground"
                    : "font-medium text-muted-foreground hover:text-foreground"
                }`}
              >
                Yearly
              </span>
              <span className="px-3 py-1 rounded-full bg-[#2563EB] text-white text-xs font-bold shadow-xs">
                Save 30%
              </span>
            </button>
          </div>
        </div>

        {/* User plan status indicator using real PlanBadge */}
        {loggedIn && (
          <div className="mt-2 inline-flex flex-wrap items-center justify-center gap-2 text-xs font-medium text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span>Active Plan:</span>
              <PlanBadge plan={resolvedTier} size="xs" />
              {resolvedTier === "pro" && (
                <span className="text-[11px] font-mono text-muted-foreground capitalize">
                  ({currentBillingCycle})
                </span>
              )}
            </span>
            <span className="text-border">·</span>
            <Link href="/dashboard" className="text-foreground font-semibold underline underline-offset-4 hover:text-emerald-500 transition-colors">
              Go to Dashboard
            </Link>
          </div>
        )}
      </div>

      {/* Pricing Cards: Mobile vertical stack + Desktop 2-card carousel */}
      <motion.div
        initial={false}
        animate={{ maxWidth: 880 }}
        transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
        className="w-full mx-auto"
      >
        {/* Mobile: Stacked vertically one by one (Monthly: Essential -> Pro; Yearly: Pro -> Premium) */}
        <div className="md:hidden flex flex-col gap-5">
          {visiblePlans.map((plan) => renderPlanCard(plan, "w-full", false))}
        </div>

        {/* Desktop & Tablet: Equal-width 2-slot carousel track — Monthly [Essential, Pro] <-> Yearly [Pro, Premium] */}
        <div className="hidden md:block w-full overflow-x-clip">
          <motion.div
            initial={false}
            animate={{ x: proBilling === "yearly" ? "calc(-50% - 10px)" : "0%" }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            className="flex flex-row gap-5 items-stretch"
          >
            {plans.map((plan) => {
              const isVisibleInCycle =
                proBilling === "yearly" ? plan.planKey !== "basic" : plan.planKey !== "premium";
              return (
                <motion.div
                  key={plan.planKey}
                  animate={{ opacity: isVisibleInCycle ? 1 : 0 }}
                  transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  className="w-[calc((100%-20px)/2)] shrink-0 flex"
                >
                  {renderPlanCard(plan, "w-full", true)}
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

      {/* Unified Plan & Razorpay Checkout Modal (no separate checkout page) */}
      <PlanCheckoutModal
        isOpen={isCheckoutModalOpen}
        onClose={() => setIsCheckoutModalOpen(false)}
        initialPlan={checkoutModalPlan}
        initialCycle={checkoutModalPlan === "pro" ? proBilling : "yearly"}
        initialCurrency={pricingCurrency}
        user={clientUser}
      />
    </section>
  );
}
