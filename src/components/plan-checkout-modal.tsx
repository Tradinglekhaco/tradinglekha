"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Check,
  CheckCircle2,
  ChevronDown,
  Crown,
  Lock,
  ArrowRight,
  Loader2,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { PlanBadge, ProDiamondIcon, PremiumDiamondIcon } from "@/components/plan-identifier";
import { DEFAULT_PRICING_CONFIG, type DynamicPricingConfig } from "@/lib/pricing-defaults";

export interface PlanCheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialPlan?: "basic" | "pro" | "premium";
  initialCycle?: "monthly" | "yearly";
  initialCurrency?: "INR" | "USD";
  user?: any;
}

interface AppliedPromoState {
  code: string;
  discountType: "percent" | "amount";
  discountPercent: number;
  discountAmountInr: number;
}

interface PlanFeatureGroups {
  inheritedFrom?: string;
  highlighted: string[];
  more: string[];
}

export const PLAN_FEATURES: Record<"basic" | "pro" | "premium", PlanFeatureGroups> = {
  basic: {
    highlighted: [
      "Trading Dashboard: P&L, Win Rate & Key Metrics",
      "Trade Log: Manual Entry Only",
      "Lekha Alert",
      "Trading Calendar: Daily Planning & Review",
      "Performance Analytics: Know Your Numbers",
      "Trading Playbook: Build Your Strategy",
    ],
    more: [
      "1 Trading Profile",
      "Journal Trades Across All Markets",
      "Total P&L & Win Rate Tracking",
      "Payoff Ratio & Profit Factor",
      "Best & Worst Trade Analysis",
      "Cumulative P&L Curve",
      "Daily Trading Plan",
      "End-of-Day Trading Review",
      "Trading Playbook — 1 Setup",
      "Study Notes — 2 Folders",
      "10 Screenshots per Month (Trades & Study)",
      "Personal Screenshot Gallery",
      "Leaderboard & Achievements",
      "Shareable Trade Cards",
      "Multi-Currency Support — USD & INR",
      "Full Data Export",
      "Desktop & Mobile Access",
      "Email Support",
    ],
  },
  pro: {
    inheritedFrom: "Everything in Essential",
    highlighted: [
      "Trade Log: Manual Entry & Bulk CSV Import",
      "Advanced Analytics: Performance, Time, Habits, Insights & Risk",
      "Discipline Board: Track Your Trading Discipline",
      "Psychology Tracker & Cognitive Radar",
      "Risk Calculator & Position Sizing",
      "Trading Playbook: Strategy Report Cards",
    ],
    more: [
      "2 Trading Profiles",
      "Switch Between Trading Profiles",
      "Detailed Performance Analysis",
      "Time-Based Trading Analytics",
      "Trading Habit Analysis",
      "Personal Trading Insights",
      "Risk Analytics",
      "Execution Quality Dial",
      "Trading Discipline Tracking",
      "Trading Psychology Analysis",
      "Trading Playbook — 10 Setups",
      "Strategy Performance Report Cards",
      "Risk per Trade Calculation",
      "Position Size Calculation",
      "Study Notes — 10 Folders",
      "1 Screenshot per Trade",
      "50 Study & Personal Screenshots per Month",
      "2-Year Trade History Access",
      "Email Support",
      "Broker Auto-Sync (Coming Soon)",
    ],
  },
  premium: {
    inheritedFrom: "Everything in Pro",
    highlighted: [
      "Trade Replay — Revisit Your Trading Decisions",
      "Trading Coach — Learn From Your Trades",
      "Lifetime Trade History Access",
      "Unlimited Trading Playbook Setups",
      "Unlimited Study Notes & Folders",
    ],
    more: [
      "3 Trading Profiles",
      "Multi-Profile Management",
      "Full Advanced Analytics",
      "Complete Discipline Board Access",
      "Complete Psychology Tracker Access",
      "Unlimited Strategy Setups",
      "Strategy Performance Report Cards",
      "Unlimited Study Folders",
      "2 Screenshots per Trade",
      "100 Study & Personal Screenshots per Month",
      "Expanded Personal Screenshot Gallery",
      "Premium Feature Updates",
      "Email Support",
      "Priority Support",
      "Broker Auto-Sync (Coming Soon)",
    ],
  },
};

export function PlanCheckoutModal({
  isOpen,
  onClose,
  initialPlan = "pro",
  initialCycle = "monthly",
  initialCurrency,
  user,
}: PlanCheckoutModalProps) {
  const router = useRouter();

  const [selectedPlan, setSelectedPlan] = useState<"pro" | "premium" | "basic">("pro");
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("monthly");
  const [currency, setCurrency] = useState<"INR" | "USD">(initialCurrency === "INR" ? "INR" : "USD");
  const [dynamicPricing, setDynamicPricing] = useState<DynamicPricingConfig>(DEFAULT_PRICING_CONFIG);
  const [usdRate, setUsdRate] = useState<number>(95);
  const [isFeaturesExpanded, setIsFeaturesExpanded] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [promoInput, setPromoInput] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<AppliedPromoState | null>(null);
  const [promoError, setPromoError] = useState("");
  const [validatingPromo, setValidatingPromo] = useState(false);

  useEffect(() => {
    if (initialPlan === "premium") {
      setSelectedPlan("premium");
      setBillingCycle("yearly");
    } else if (initialPlan === "basic") {
      setSelectedPlan("basic");
      setBillingCycle("monthly");
    } else {
      setSelectedPlan("pro");
      setBillingCycle(initialCycle === "yearly" ? "yearly" : "monthly");
    }
    if (initialCurrency === "USD" || initialCurrency === "INR") {
      setCurrency(initialCurrency);
    } else {
      try {
        const saved = localStorage.getItem("tradinglekha_pricing_currency")?.toUpperCase();
        setCurrency(saved === "INR" ? "INR" : "USD");
      } catch {
        setCurrency("USD");
      }
    }
    setIsFeaturesExpanded(false);
    setIsSubmitting(false);
  }, [initialPlan, initialCycle, initialCurrency, isOpen]);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  useEffect(() => {
    let active = true;
    fetch("https://open.er-api.com/v6/latest/USD")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && typeof d?.rates?.INR === "number") {
          setUsdRate(Number(d.rates.INR.toFixed(2)));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    router.prefetch("/pricing/checkout");
    fetch("/api/pricing", { cache: "no-store", headers: { "Cache-Control": "no-cache" } })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.config) setDynamicPricing(data.config);
      })
      .catch(() => {});
  }, [isOpen, router]);

  if (!isOpen) return null;

  const isPremiumBlocked = selectedPlan === "premium";
  const currentTier = String(
    user?.tier || (user?.isPremium ? "premium" : user?.isPro ? "pro" : user ? "basic" : "")
  ).toLowerCase();
  const currentCycle = String(
    user?.subscription?.billingCycle || user?.billingCycle || "monthly"
  ).toLowerCase();

  let purchaseBlockReason: string | null = null;
  if (currentTier === "premium") {
    purchaseBlockReason = "You are already on the Premium plan.";
  } else if (currentTier === "pro" && selectedPlan === "pro") {
    if (currentCycle === "yearly" && billingCycle === "monthly") {
      purchaseBlockReason = "Pro Yearly users cannot switch to Pro Monthly.";
    } else if (currentCycle === billingCycle) {
      purchaseBlockReason = "You can do the payment after your plan expires.";
    }
  } else if (currentTier === "pro" && selectedPlan === "basic") {
    purchaseBlockReason = "Included in your active Pro plan.";
  } else if (currentTier === "basic" && selectedPlan === "basic") {
    purchaseBlockReason = "You are currently on the Essential plan.";
  }

  const basePriceInr =
    selectedPlan === "basic" || isPremiumBlocked
      ? 0
      : billingCycle === "yearly"
      ? dynamicPricing.proYearly.inrAmount
      : dynamicPricing.proMonthly.inrAmount;

  const basePriceUsd =
    selectedPlan === "basic" || isPremiumBlocked
      ? 0
      : billingCycle === "yearly"
      ? dynamicPricing.proYearly.usdAmount
      : dynamicPricing.proMonthly.usdAmount;

  const discountInr =
    appliedPromo && basePriceInr > 0
      ? appliedPromo.discountType === "amount"
        ? Math.min(basePriceInr - 1, appliedPromo.discountAmountInr)
        : Math.round((basePriceInr * appliedPromo.discountPercent) / 100)
      : 0;

  const finalInr = Math.max(basePriceInr > 0 ? 1 : 0, basePriceInr - discountInr);

  const discountUsd =
    appliedPromo && basePriceUsd > 0
      ? appliedPromo.discountType === "amount"
        ? Number(((discountInr / basePriceInr) * basePriceUsd).toFixed(2))
        : Number(((basePriceUsd * appliedPromo.discountPercent) / 100).toFixed(2))
      : 0;

  const finalUsd = Math.max(basePriceUsd > 0 ? 0.5 : 0, Number((basePriceUsd - discountUsd).toFixed(2)));

  const displayCurrencyPrice = (inrVal: number, usdOverride?: number) => {
    if (currency === "INR") return `₹${inrVal.toLocaleString("en-IN")}`;
    const usdVal = usdOverride !== undefined ? usdOverride : inrVal / (usdRate || 95);
    return `$${usdVal.toFixed(2)}`;
  };

  const finalPriceDisplay = isPremiumBlocked
    ? "Coming Soon"
    : selectedPlan === "basic"
    ? currency === "INR"
      ? "₹0.00"
      : "$0.00"
    : currency === "INR"
    ? `₹${finalInr.toLocaleString("en-IN")}.00`
    : `$${finalUsd.toFixed(2)}`;

  const handleApplyPromo = async () => {
    const clean = promoInput.trim().toUpperCase();
    if (!clean) return;
    setValidatingPromo(true);
    setPromoError("");
    try {
      const res = await fetch("/api/promo/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: clean,
          plan: selectedPlan === "basic" ? "basic" : selectedPlan,
          cycle: billingCycle,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.valid) {
        setAppliedPromo(null);
        setPromoError(data.error || "Invalid promo code.");
      } else {
        setAppliedPromo({
          code: data.code,
          discountType: data.discountType === "amount" ? "amount" : "percent",
          discountPercent: Number(data.discountPercent || 0),
          discountAmountInr: Number(data.discountAmountInr || 0),
        });
        setPromoError("");
      }
    } catch {
      setPromoError("Could not validate promo code.");
    } finally {
      setValidatingPromo(false);
    }
  };

  const fallbackFeatureGroup = PLAN_FEATURES[selectedPlan] || PLAN_FEATURES.pro;
  const dynamicPlanKey =
    selectedPlan === "basic"
      ? "basic"
      : selectedPlan === "premium"
      ? "premium"
      : billingCycle === "yearly"
      ? "proYearly"
      : "proMonthly";
  const dynamicFeatureList = dynamicPricing[dynamicPlanKey]?.features;
  const inheritedFrom = fallbackFeatureGroup.inheritedFrom;
  const normalizedInherited = (inheritedFrom || "").toLowerCase().trim();
  const dedupedDynamicList = (dynamicFeatureList || []).filter(
    (f) => f.toLowerCase().trim() !== normalizedInherited
  );
  const baseFeatures =
    dedupedDynamicList.length > 0
      ? dedupedDynamicList.slice(0, fallbackFeatureGroup.highlighted.length)
      : fallbackFeatureGroup.highlighted;
  const extraFeatures =
    dedupedDynamicList.length > 0
      ? dedupedDynamicList.slice(fallbackFeatureGroup.highlighted.length)
      : fallbackFeatureGroup.more;

  const planTitle =
    selectedPlan === "premium"
      ? "Premium"
      : selectedPlan === "basic"
      ? "Essential"
      : billingCycle === "yearly"
      ? "Pro Yearly"
      : "Pro Monthly";

  const planTitleColorClass =
    selectedPlan === "pro"
      ? "text-[#1E56F0] dark:text-blue-400 font-bold"
      : selectedPlan === "premium"
      ? "text-amber-400 font-bold"
      : "text-zinc-500 dark:text-zinc-400 font-bold";

  const planBadgeClass =
    selectedPlan === "pro"
      ? "bg-[#1E56F0] text-white font-bold"
      : selectedPlan === "premium"
      ? "bg-amber-400/20 text-amber-500 dark:text-amber-300 border border-amber-400/40 font-extrabold"
      : "bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 font-bold";

  const planBadgeLabel =
    selectedPlan === "pro" ? "Pro" : selectedPlan === "premium" ? "Premium" : "Essential";

  const highlightedTickClass =
    selectedPlan === "basic"
      ? "text-emerald-500"
      : selectedPlan === "premium"
      ? "text-amber-400"
      : "text-[#1E56F0] dark:text-blue-400";

  const planSubline =
    selectedPlan === "basic"
      ? "Free forever · No card needed"
      : selectedPlan === "premium"
      ? "Coming Soon"
      : billingCycle === "yearly"
      ? `${displayCurrencyPrice(dynamicPricing.proYearly.inrAmount, dynamicPricing.proYearly.usdAmount)}/year (${displayCurrencyPrice(
          Math.round(dynamicPricing.proYearly.inrAmount / 12),
          Number((dynamicPricing.proYearly.usdAmount / 12).toFixed(2))
        )}/mo) · Save 30%`
      : `${displayCurrencyPrice(dynamicPricing.proMonthly.inrAmount, dynamicPricing.proMonthly.usdAmount)}/month · Cancel anytime`;

  const handleProceedToCheckout = () => {
    if (isPremiumBlocked || purchaseBlockReason || isSubmitting) return;
    setIsSubmitting(true);
    const targetPlan = selectedPlan === "basic" ? "basic" : "pro";
    const targetCycle = billingCycle === "yearly" ? "yearly" : "monthly";

    if (targetPlan === "basic") {
      router.push("/auth/signup");
      return;
    }

    const promoQuery = appliedPromo ? `&promo=${encodeURIComponent(appliedPromo.code)}` : "";
    router.push(`/pricing/checkout?plan=${targetPlan}&cycle=${targetCycle}&currency=${currency}${promoQuery}`);
  };

  const promoLabel = appliedPromo
    ? appliedPromo.discountType === "amount"
      ? `₹${appliedPromo.discountAmountInr.toLocaleString("en-IN")} off`
      : `${appliedPromo.discountPercent}% off`
    : "";

  const modalContent = (
    <div
      data-lenis-prevent="true"
      className="fixed inset-0 z-[10050] flex items-end sm:items-center justify-center p-0 sm:p-5 overflow-hidden overscroll-contain"
    >
      {/* Subtle backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.1 }}
        onClick={onClose}
        className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
      />

      {/* Mobile Bottom Sheet / Desktop Centered 2-Column Modal */}
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.99 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16, scale: 0.99 }}
        transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
        className="relative w-full max-w-3xl max-h-[75dvh] sm:max-h-[88dvh] overflow-y-auto bg-white dark:bg-[#0B0B0D] text-zinc-900 dark:text-zinc-100 rounded-t-3xl sm:rounded-2xl border-t sm:border border-zinc-200 dark:border-white/10 shadow-2xl z-10 font-sans"
      >
        {/* Mobile Sticky Handle + Always-Accessible Close Bar */}
        <div className="sticky top-0 z-30 flex items-center justify-between px-4 pt-2.5 pb-1.5 bg-white/95 dark:bg-[#0B0B0D]/95 backdrop-blur-sm sm:bg-transparent sm:dark:bg-transparent sm:p-0 sm:static">
          <div className="w-8 sm:hidden" />
          <div className="w-10 h-1 rounded-full bg-zinc-300 dark:bg-zinc-700 sm:hidden" />
          <button
            type="button"
            onClick={onClose}
            className="sm:absolute sm:top-3.5 sm:right-3.5 z-30 w-8 h-8 rounded-full sm:rounded-lg bg-zinc-100 dark:bg-white/10 sm:bg-transparent hover:bg-zinc-200 dark:hover:bg-white/15 text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Close checkout popup"
          >
            <X size={16} />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12">
          {/* LEFT COLUMN: Plan Selection & Summary */}
          <div className="md:col-span-7 p-4 sm:p-7 flex flex-col justify-between border-b md:border-b-0 md:border-r border-zinc-200 dark:border-white/10">
            <div className="space-y-5">
              {/* Header with Enlarged Flush-Left Logo & Plan Title/Badge */}
              <div>
                <div className="overflow-hidden mb-2">
                  <Logo className="h-11 sm:h-12 w-auto -my-2.5 -ml-5 object-left" />
                </div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h2 className={`text-2xl tracking-tight overflow-hidden inline-flex items-center gap-2 ${planTitleColorClass}`}>
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.span
                        key={planTitle}
                        initial={{ y: "100%", opacity: 0 }}
                        animate={{ y: "0%", opacity: 1 }}
                        exit={{ y: "-100%", opacity: 0 }}
                        transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                        className="inline-flex items-center gap-2"
                      >
                        {selectedPlan === "pro" && (
                          <ProDiamondIcon className="w-5 h-5 text-[#1E56F0] dark:text-blue-400 shrink-0" />
                        )}
                        {selectedPlan === "premium" && (
                          <PremiumDiamondIcon className="w-5 h-5 shrink-0" />
                        )}
                        <span>{planTitle}</span>
                      </motion.span>
                    </AnimatePresence>
                  </h2>
                  <PlanBadge plan={selectedPlan} size="sm" />
                </div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 overflow-hidden">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      key={planSubline}
                      initial={{ y: "100%", opacity: 0 }}
                      animate={{ y: "0%", opacity: 1 }}
                      exit={{ y: "-100%", opacity: 0 }}
                      transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                      className="inline-block"
                    >
                      {planSubline}
                    </motion.span>
                  </AnimatePresence>
                </p>
              </div>

              {/* Single-Line Dynamic Plan Slider + Currency Slider */}
              <div className="space-y-2.5">
                {(() => {
                  const planTabs = [
                    { id: "essential", label: "Essential", plan: "basic" as const, cycle: "monthly" as const },
                    { id: "pro-m", label: "Pro Monthly", plan: "pro" as const, cycle: "monthly" as const },
                    { id: "pro-y", label: "Pro Yearly", plan: "pro" as const, cycle: "yearly" as const },
                  ];
                  const activeIdx = Math.max(
                    0,
                    planTabs.findIndex((item) =>
                      item.plan === "basic"
                        ? selectedPlan === "basic"
                        : selectedPlan === "pro" && billingCycle === item.cycle
                    )
                  );
                  const sliderColorClass =
                    selectedPlan === "basic"
                      ? "bg-zinc-500 dark:bg-zinc-600"
                      : selectedPlan === "premium"
                      ? "bg-amber-400"
                      : "bg-[#1E56F0]";
                  return (
                    <div className="grid grid-cols-3 items-center p-1 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 text-[11px] relative w-full">
                      <motion.div
                        initial={false}
                        animate={{ x: `${activeIdx * 100}%` }}
                        transition={{ type: "spring", stiffness: 500, damping: 35 }}
                        style={{ width: "calc((100% - 8px) / 3)" }}
                        className={`absolute top-1 bottom-1 left-1 rounded-lg pointer-events-none transition-colors duration-150 ${sliderColorClass}`}
                      />
                      {planTabs.map((item, idx) => {
                        const isActive = idx === activeIdx;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setSelectedPlan(item.plan);
                              setBillingCycle(item.cycle);
                              setIsFeaturesExpanded(false);
                            }}
                            className={`relative z-10 py-2 px-1.5 rounded-lg font-medium transition-colors cursor-pointer whitespace-nowrap text-center flex items-center justify-center gap-1 ${
                              isActive
                                ? "text-white font-bold"
                                : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
                            }`}
                          >
                            <span>{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  );
                })()}

                {/* Currency Slider (INR ₹ <-> USD $) */}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-zinc-500 dark:text-zinc-400 font-medium">
                    Currency
                  </span>
                  <div className="inline-grid grid-cols-2 items-center p-0.5 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 text-[11px] relative">
                    <motion.div
                      initial={false}
                      animate={{ x: currency === "USD" ? "0%" : "100%" }}
                      transition={{ type: "spring", stiffness: 500, damping: 35 }}
                      style={{ width: "calc(50% - 2px)" }}
                      className="absolute top-0.5 bottom-0.5 left-0.5 rounded-md bg-zinc-900 dark:bg-white pointer-events-none"
                    />
                    {(["USD", "INR"] as const).map((curr) => {
                      const active = currency === curr;
                      return (
                        <button
                          key={curr}
                          type="button"
                          onClick={() => setCurrency(curr)}
                          className={`relative z-10 px-3 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                            active
                              ? "text-white dark:text-zinc-950"
                              : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
                          }`}
                        >
                          {curr === "INR" ? "INR ₹" : "USD $"}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Highlighted Features (Colored Circular Checkmarks) + Gray Expandable Features */}
              <div className="space-y-2.5 pt-1">
                {inheritedFrom && (
                  <div className="flex items-start gap-2.5 text-xs text-zinc-900 dark:text-zinc-100 font-semibold leading-snug">
                    <Check
                      size={14}
                      className="text-zinc-700 dark:text-zinc-200 shrink-0 mt-0.5"
                      strokeWidth={2.4}
                    />
                    <span>{inheritedFrom}</span>
                  </div>
                )}

                {baseFeatures.map((feat, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2.5 text-xs text-zinc-900 dark:text-zinc-100 font-medium leading-snug"
                  >
                    <CheckCircle2
                      size={15}
                      className={`${highlightedTickClass} shrink-0 mt-0.5`}
                      strokeWidth={2.2}
                    />
                    <span>{feat}</span>
                  </div>
                ))}

                <AnimatePresence initial={false}>
                  {isFeaturesExpanded && extraFeatures.length > 0 && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                      className="space-y-2 overflow-hidden pt-1"
                    >
                      {extraFeatures.map((feat, idx) => (
                        <div
                          key={idx}
                          className="flex items-start gap-2.5 text-xs text-zinc-500 dark:text-zinc-400 leading-snug"
                        >
                          <Check
                            size={13}
                            className="text-zinc-400 dark:text-zinc-500 shrink-0 mt-0.5"
                            strokeWidth={2}
                          />
                          <span>{feat}</span>
                        </div>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>

                {extraFeatures.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setIsFeaturesExpanded((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white pt-1 cursor-pointer transition-colors"
                  >
                    <span>
                      {isFeaturesExpanded ? "Show less" : `+ ${extraFeatures.length} more included`}
                    </span>
                    <ChevronDown
                      size={12}
                      className={`transition-transform duration-200 ${isFeaturesExpanded ? "rotate-180" : ""}`}
                    />
                  </button>
                )}
              </div>
            </div>

            {/* Bottom Due Today with In-Place Rolling Price */}
            <div className="pt-5 mt-6 border-t border-zinc-200 dark:border-white/10 space-y-1">
              <div className="flex items-baseline justify-between">
                <span className="text-xs text-zinc-500 dark:text-zinc-400">Due today</span>
                <div className="flex items-baseline gap-2">
                  {selectedPlan === "pro" && (
                    <span className="text-sm font-mono font-semibold text-zinc-400 line-through">
                      {billingCycle === "monthly"
                        ? currency === "INR"
                          ? "₹349"
                          : "$3.99"
                        : currency === "INR"
                        ? "₹2,899"
                        : "$31.99"}
                    </span>
                  )}
                  <span className="text-2xl font-semibold text-zinc-900 dark:text-white font-mono tracking-tight overflow-hidden inline-flex">
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.span
                        key={finalPriceDisplay}
                        initial={{ y: "100%", opacity: 0 }}
                        animate={{ y: "0%", opacity: 1 }}
                        exit={{ y: "-100%", opacity: 0 }}
                        transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                        className="inline-block"
                      >
                        {finalPriceDisplay}
                      </motion.span>
                    </AnimatePresence>
                  </span>
                </div>
              </div>
              <p className="text-[11px] text-zinc-500">
                {selectedPlan === "basic"
                  ? "No payment required."
                  : isPremiumBlocked
                  ? "Premium tier is launching soon."
                  : "New Year Offer · Taxes included · Cancel anytime in Settings."}
              </p>
            </div>
          </div>

          {/* RIGHT COLUMN: Order Summary & Checkout CTA */}
          <div className="md:col-span-5 p-4 sm:p-7 flex flex-col justify-between bg-zinc-50 dark:bg-[#101014]">
            <div className="space-y-5">
              <div>
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">Order Details</h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                  Instant activation upon confirmation.
                </p>
              </div>

              {/* Clean Order Breakdown */}
              <div className="space-y-2.5 py-3 border-y border-zinc-200 dark:border-white/10 text-xs">
                <div className="flex items-center justify-between text-zinc-600 dark:text-zinc-300">
                  <span>Plan</span>
                  <span className={`inline-flex items-center gap-1 ${planTitleColorClass}`}>
                    {selectedPlan === "premium" && (
                      <Crown className="w-3.5 h-3.5 text-amber-400 fill-amber-400 shrink-0" />
                    )}
                    <span>{planTitle}</span>
                  </span>
                </div>
                <div className="flex items-center justify-between text-zinc-600 dark:text-zinc-300">
                  <span>Billing</span>
                  <span className="font-mono text-zinc-800 dark:text-zinc-300">
                    {selectedPlan === "basic"
                      ? "Free"
                      : selectedPlan === "premium" || billingCycle === "yearly"
                      ? "Annual"
                      : "Monthly"}
                  </span>
                </div>
                <div className="flex items-center justify-between text-zinc-600 dark:text-zinc-300">
                  <span>Payment</span>
                  <span className="text-zinc-500 dark:text-zinc-400">UPI, Cards, NetBanking</span>
                </div>
                {appliedPromo && discountInr > 0 && !isPremiumBlocked && (
                  <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400 font-medium">
                    <span>Promo ({appliedPromo.code} · {promoLabel})</span>
                    <span className="font-mono">-{displayCurrencyPrice(discountInr, discountUsd)}</span>
                  </div>
                )}
              </div>

              {/* Promo Code Input */}
              {selectedPlan !== "basic" && !isPremiumBlocked && (
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300 block">
                    Promo Code
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleApplyPromo();
                        }
                      }}
                      placeholder="Enter code"
                      className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-white/10 text-xs font-mono uppercase text-zinc-900 dark:text-zinc-100 outline-none focus:border-zinc-400"
                    />
                    {appliedPromo ? (
                      <button
                        type="button"
                        onClick={() => {
                          setAppliedPromo(null);
                          setPromoInput("");
                          setPromoError("");
                        }}
                        className="px-3 py-2 rounded-xl bg-zinc-200 dark:bg-zinc-800 text-xs font-semibold text-zinc-700 dark:text-zinc-200 cursor-pointer"
                      >
                        Remove
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleApplyPromo}
                        disabled={validatingPromo || !promoInput.trim()}
                        className="px-3.5 py-2 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-semibold cursor-pointer disabled:opacity-50"
                      >
                        {validatingPromo ? "..." : "Apply"}
                      </button>
                    )}
                  </div>
                  {promoError && <p className="text-[11px] text-rose-500">{promoError}</p>}
                  {appliedPromo && (
                    <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                      {appliedPromo.code} applied ({promoLabel})
                    </p>
                  )}
                </div>
              )}

              {purchaseBlockReason && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs font-medium text-amber-700 dark:text-amber-300">
                  {purchaseBlockReason}
                </div>
              )}

              <p className="text-[11px] text-zinc-500 leading-relaxed">
                By continuing, you agree to TradingLekha&apos;s terms. Subscriptions can be cancelled anytime from Settings.
              </p>
            </div>

            {/* Bottom CTA */}
            <div className="pt-5 space-y-3">
              <button
                type="button"
                onClick={handleProceedToCheckout}
                disabled={isSubmitting || isPremiumBlocked || Boolean(purchaseBlockReason)}
                className="w-full py-3 px-4 rounded-xl bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-zinc-950 font-semibold text-xs sm:text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    <span>Opening checkout...</span>
                  </>
                ) : (
                  <>
                    <span>
                      {isPremiumBlocked
                        ? "Coming Soon"
                        : currentTier === "basic" && selectedPlan === "basic"
                        ? "Current Plan"
                        : purchaseBlockReason
                        ? "Plan Active"
                        : selectedPlan === "basic"
                        ? "Start Free Account"
                        : "Continue to Razorpay"}
                    </span>
                    {!isPremiumBlocked && !purchaseBlockReason && <ArrowRight size={15} />}
                  </>
                )}
              </button>

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-500">
                <Lock size={11} />
                <span>256-bit SSL encrypted · Razorpay</span>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );

  return typeof document !== "undefined" ? createPortal(modalContent, document.body) : modalContent;
}
