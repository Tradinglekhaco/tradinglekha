"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Check,
  ChevronDown,
  Lock,
  ArrowRight,
} from "lucide-react";
import { Logo } from "@/components/logo";

export interface PlanCheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialPlan?: "basic" | "pro" | "premium";
  initialCycle?: "monthly" | "yearly";
  user?: any;
}

const COUNTRIES = [
  { value: "India", label: "India (INR)" },
  { value: "United States", label: "United States (USD)" },
  { value: "United Kingdom", label: "United Kingdom (GBP)" },
  { value: "UAE", label: "United Arab Emirates (AED)" },
  { value: "Singapore", label: "Singapore (SGD)" },
];

export function PlanCheckoutModal({
  isOpen,
  onClose,
  initialPlan = "pro",
  initialCycle = "monthly",
}: PlanCheckoutModalProps) {
  const router = useRouter();

  const [selectedPlan, setSelectedPlan] = useState<"pro" | "premium" | "basic">("pro");
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("monthly");
  const [isFeaturesExpanded, setIsFeaturesExpanded] = useState(false);
  const [country, setCountry] = useState("India");
  const [isCountryOpen, setIsCountryOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [promoInput, setPromoInput] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<{ code: string; discountPercent: number } | null>(null);
  const [promoError, setPromoError] = useState("");
  const [validatingPromo, setValidatingPromo] = useState(false);
  const countryRef = useRef<HTMLDivElement>(null);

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
    setIsFeaturesExpanded(false);
    setIsCountryOpen(false);
  }, [initialPlan, initialCycle, isOpen]);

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
    const handleOutside = (e: MouseEvent) => {
      if (countryRef.current && !countryRef.current.contains(e.target as Node)) {
        setIsCountryOpen(false);
      }
    };
    if (isCountryOpen) {
      document.addEventListener("mousedown", handleOutside);
    }
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [isCountryOpen]);

  if (!isOpen) return null;

  const basePrice =
    selectedPlan === "basic"
      ? 0
      : selectedPlan === "premium"
      ? 2799
      : billingCycle === "yearly"
      ? 2499
      : 299;

  const discountAmount =
    appliedPromo && basePrice > 0
      ? Math.round((basePrice * appliedPromo.discountPercent) / 100)
      : 0;
  const finalPrice = Math.max(basePrice > 0 ? 1 : 0, basePrice - discountAmount);

  const handleApplyPromo = async () => {
    const clean = promoInput.trim().toUpperCase();
    if (!clean) return;
    setValidatingPromo(true);
    setPromoError("");
    try {
      const res = await fetch("/api/promo/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: clean }),
      });
      const data = await res.json();
      if (!res.ok || !data.valid) {
        setAppliedPromo(null);
        setPromoError(data.error || "Invalid promo code.");
      } else {
        setAppliedPromo({ code: data.code, discountPercent: data.discountPercent });
        setPromoError("");
      }
    } catch {
      setPromoError("Could not validate promo code.");
    } finally {
      setValidatingPromo(false);
    }
  };

  const planFeatures = {
    pro: [
      "2 trading profiles (Forex, Crypto, Gold, Indian markets)",
      "AI Vision OCR scans (Coming Soon — 100/mo)",
      "2 years trade history retention + 14-day grace",
      "Advanced analytics: Performance, Time, Habits, Insights & Risk",
      "Full Discipline Board with Execution Quality Dial",
      "Risk Calculator with position sizing",
      "Psychology Tracker with Cognitive Radar",
    ],
    premium: [
      "3 trading profiles & AI Vision OCR (Coming Soon — Unlimited*)",
      "Lifetime trade history (Permanent archive, never pruned)",
      "Trade Replay & Coach platform",
      "P&L card & consolidated cross-profile dashboard",
      "Unlimited study notes & playbook setups",
      "Priority support",
    ],
    basic: [
      "1 trading profile (Forex, Crypto, Gold, Indian markets)",
      "AI Vision OCR scans (Coming Soon — 10/mo)",
      "90-day rolling trade history",
      "Dashboard, trade log & calendar with daily plan",
      "Leaderboard and achievements",
    ],
  };

  const currentFeatures = planFeatures[selectedPlan] || planFeatures.pro;
  const baseFeatures = currentFeatures.slice(0, 4);
  const extraFeatures = currentFeatures.slice(4);

  const planTitle =
    selectedPlan === "premium"
      ? "Premium"
      : selectedPlan === "basic"
      ? "Essential"
      : billingCycle === "yearly"
      ? "Pro Yearly"
      : "Pro Monthly";

  const planSubline =
    selectedPlan === "basic"
      ? "Free forever · No card needed"
      : selectedPlan === "premium"
      ? "₹2,799/year (₹233/mo) · Billed yearly"
      : billingCycle === "yearly"
      ? "₹2,499/year (₹208/mo) · Save 30%"
      : "₹299/month · Cancel anytime";

  const handleProceedToCheckout = () => {
    setIsSubmitting(true);
    const targetPlan = selectedPlan === "basic" ? "basic" : selectedPlan === "premium" ? "premium" : "pro";
    const targetCycle = selectedPlan === "premium" || billingCycle === "yearly" ? "yearly" : "monthly";

    if (targetPlan === "basic") {
      router.push("/auth/signup");
      onClose();
      return;
    }

    const promoQuery = appliedPromo ? `&promo=${encodeURIComponent(appliedPromo.code)}` : "";
    router.push(`/pricing/checkout?plan=${targetPlan}&cycle=${targetCycle}&autoOpen=true${promoQuery}`);
    onClose();
  };

  const activeCountryLabel = COUNTRIES.find((c) => c.value === country)?.label || country;

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      {/* Light, subtle backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-black/40 backdrop-blur-[2px] transition-opacity"
      />

      {/* Minimalist Theme-Adaptive Matte Checkout Modal */}
      <motion.div
        initial={{ opacity: 0, scale: 0.98, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.98, y: 8 }}
        transition={{ duration: 0.18, ease: "easeOut" }}
        className="relative w-full max-w-3xl bg-white dark:bg-[#0B0B0D] text-zinc-900 dark:text-zinc-100 rounded-2xl border border-zinc-200 dark:border-white/10 shadow-xl overflow-hidden my-auto z-10 font-sans"
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 z-30 w-8 h-8 rounded-lg hover:bg-zinc-100 dark:hover:bg-white/10 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          aria-label="Close checkout popup"
        >
          <X size={16} />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-12">
          {/* LEFT COLUMN: Plan Selection & Summary */}
          <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between border-b md:border-b-0 md:border-r border-zinc-200 dark:border-white/10">
            <div className="space-y-5">
              {/* Header with Enlarged Flush-Left Logo & In-Place Rolling Text */}
              <div>
                <div className="overflow-hidden mb-2">
                  <Logo className="h-11 sm:h-12 w-auto -my-2.5 -ml-5 object-left" />
                </div>
                <h2 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-white overflow-hidden">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      key={planTitle}
                      initial={{ y: "100%", opacity: 0 }}
                      animate={{ y: "0%", opacity: 1 }}
                      exit={{ y: "-100%", opacity: 0 }}
                      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                      className="inline-block"
                    >
                      {planTitle}
                    </motion.span>
                  </AnimatePresence>
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 overflow-hidden">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      key={planSubline}
                      initial={{ y: "100%", opacity: 0 }}
                      animate={{ y: "0%", opacity: 1 }}
                      exit={{ y: "-100%", opacity: 0 }}
                      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                      className="inline-block"
                    >
                      {planSubline}
                    </motion.span>
                  </AnimatePresence>
                </p>
              </div>

              {/* Single-Line Magnetic Plan Slider */}
              {(() => {
                const planTabs = [
                  { id: "essential", label: "Essential", plan: "basic" as const, cycle: "monthly" as const },
                  { id: "pro-m", label: "Pro Monthly", plan: "pro" as const, cycle: "monthly" as const },
                  { id: "pro-y", label: "Pro Yearly", plan: "pro" as const, cycle: "yearly" as const },
                  { id: "premium", label: "Premium", plan: "premium" as const, cycle: "yearly" as const },
                ];
                const activeIdx = Math.max(
                  0,
                  planTabs.findIndex((item) =>
                    item.plan === "basic"
                      ? selectedPlan === "basic"
                      : item.plan === "premium"
                      ? selectedPlan === "premium"
                      : selectedPlan === "pro" && billingCycle === item.cycle
                  )
                );
                return (
                  <div className="grid grid-cols-4 items-center p-1 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 text-[11px] relative w-full">
                    <motion.div
                      initial={false}
                      animate={{ x: `${activeIdx * 100}%` }}
                      transition={{ type: "spring", stiffness: 460, damping: 34 }}
                      style={{ width: "calc((100% - 8px) / 4)" }}
                      className="absolute top-1 bottom-1 left-1 bg-zinc-900 dark:bg-white rounded-lg pointer-events-none"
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
                          }}
                          className={`relative z-10 py-2 px-1.5 rounded-lg font-medium transition-colors cursor-pointer whitespace-nowrap text-center ${
                            isActive
                              ? "text-white dark:text-zinc-950 font-semibold"
                              : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
                          }`}
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                );
              })()}

              {/* Feature List with Smooth Animated Dropdown */}
              <div className="space-y-2.5 pt-1">
                {baseFeatures.map((feat, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 text-xs text-zinc-700 dark:text-zinc-300 leading-snug">
                    <Check size={13} className="text-zinc-500 dark:text-zinc-400 shrink-0 mt-0.5" strokeWidth={2} />
                    <span>{feat}</span>
                  </div>
                ))}

                <AnimatePresence initial={false}>
                  {isFeaturesExpanded && extraFeatures.length > 0 && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden space-y-2.5"
                    >
                      {extraFeatures.map((feat, idx) => (
                        <div key={idx} className="flex items-start gap-2.5 text-xs text-zinc-700 dark:text-zinc-300 leading-snug">
                          <Check size={13} className="text-zinc-500 dark:text-zinc-400 shrink-0 mt-0.5" strokeWidth={2} />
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
                    className="inline-flex items-center gap-1.5 text-[11px] font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white pt-1 cursor-pointer transition-colors"
                  >
                    <span>{isFeaturesExpanded ? "Hide details" : `View ${extraFeatures.length} more included`}</span>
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
                <span className="text-2xl font-semibold text-zinc-900 dark:text-white font-mono tracking-tight overflow-hidden inline-flex">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      key={finalPrice}
                      initial={{ y: "100%", opacity: 0 }}
                      animate={{ y: "0%", opacity: 1 }}
                      exit={{ y: "-100%", opacity: 0 }}
                      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                      className="inline-block"
                    >
                      ₹{finalPrice.toLocaleString("en-IN")}.00
                    </motion.span>
                  </AnimatePresence>
                </span>
              </div>
              <p className="text-[11px] text-zinc-500">
                {selectedPlan === "basic"
                  ? "No payment required."
                  : "Taxes included · Cancel anytime in Settings."}
              </p>
            </div>
          </div>

          {/* RIGHT COLUMN: Clean Trust & Animated Country Selector */}
          <div className="md:col-span-5 p-6 sm:p-8 flex flex-col justify-between bg-zinc-50 dark:bg-[#101014]">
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
                  <span className="font-medium text-zinc-900 dark:text-white">{planTitle}</span>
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
                {appliedPromo && discountAmount > 0 && (
                  <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400 font-medium">
                    <span>Promo ({appliedPromo.code} · {appliedPromo.discountPercent}% off)</span>
                    <span className="font-mono">-₹{discountAmount.toLocaleString("en-IN")}</span>
                  </div>
                )}
              </div>

              {/* Promo Code Input */}
              {selectedPlan !== "basic" && (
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
                      {appliedPromo.code} applied ({appliedPromo.discountPercent}% off)
                    </p>
                  )}
                </div>
              )}

              {/* Animated Premium Country Dropdown */}
              <div className="space-y-1.5" ref={countryRef}>
                <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300 block">
                  Billing Region
                </label>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setIsCountryOpen((o) => !o)}
                    className="w-full flex items-center justify-between bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-white/10 hover:border-zinc-300 dark:hover:border-white/20 rounded-xl px-3.5 py-2.5 text-xs text-zinc-900 dark:text-zinc-100 transition-colors cursor-pointer"
                  >
                    <span>{activeCountryLabel}</span>
                    <ChevronDown
                      size={14}
                      className={`text-zinc-400 transition-transform duration-200 ${
                        isCountryOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  <AnimatePresence>
                    {isCountryOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: -6, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -6, scale: 0.98 }}
                        transition={{ duration: 0.16, ease: "easeOut" }}
                        className="absolute left-0 right-0 mt-1.5 rounded-xl bg-white dark:bg-[#16161B] border border-zinc-200 dark:border-white/15 shadow-xl overflow-hidden z-40 py-1"
                      >
                        {COUNTRIES.map((item) => {
                          const isSelected = country === item.value;
                          return (
                            <button
                              key={item.value}
                              type="button"
                              onClick={() => {
                                setCountry(item.value);
                                setIsCountryOpen(false);
                              }}
                              className={`w-full flex items-center justify-between px-3.5 py-2 text-xs text-left transition-colors cursor-pointer ${
                                isSelected
                                  ? "bg-zinc-100 dark:bg-white/10 text-zinc-900 dark:text-white font-medium"
                                  : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-white/5 hover:text-zinc-900 dark:hover:text-white"
                              }`}
                            >
                              <span>{item.label}</span>
                              {isSelected && <Check size={13} className="text-zinc-900 dark:text-white" />}
                            </button>
                          );
                        })}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              <p className="text-[11px] text-zinc-500 leading-relaxed">
                By continuing, you agree to TradingLekha&apos;s terms. Subscriptions can be cancelled anytime from Settings.
              </p>
            </div>

            {/* Bottom CTA */}
            <div className="pt-6 space-y-3">
              <button
                type="button"
                onClick={handleProceedToCheckout}
                disabled={isSubmitting}
                className="w-full py-3 px-4 rounded-xl bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-zinc-950 font-semibold text-xs sm:text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <span>{selectedPlan === "basic" ? "Start Free Account" : "Continue to Razorpay"}</span>
                <ArrowRight size={15} />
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
}
