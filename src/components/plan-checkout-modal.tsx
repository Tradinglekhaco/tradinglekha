"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { 
  X, 
  Check, 
  ChevronDown, 
  ChevronUp, 
  Lock, 
  CreditCard,
  ArrowRight,
  ShieldCheck
} from "lucide-react";
import { toast } from "sonner";

export interface PlanCheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialPlan?: "basic" | "pro" | "premium";
  user?: any;
}

export function PlanCheckoutModal({
  isOpen,
  onClose,
  initialPlan = "pro",
  user,
}: PlanCheckoutModalProps) {
  const router = useRouter();

  const [selectedPlan, setSelectedPlan] = useState<"pro" | "premium" | "basic">("pro");
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("monthly");
  const [isFeaturesExpanded, setIsFeaturesExpanded] = useState(false);
  const [country, setCountry] = useState("India");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (initialPlan === "premium") {
      setSelectedPlan("premium");
      setBillingCycle("yearly");
    } else if (initialPlan === "basic") {
      setSelectedPlan("basic");
      setBillingCycle("monthly");
    } else {
      setSelectedPlan("pro");
      setBillingCycle("monthly");
    }
  }, [initialPlan, isOpen]);

  // Lock background scroll when modal is open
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

  if (!isOpen) return null;

  // Pricing math
  const isYearly = billingCycle === "yearly" || selectedPlan === "premium";
  const basePrice = selectedPlan === "basic" ? 0 : isYearly ? 1499 : 199;
  const finalPrice = basePrice;

  const planFeatures = {
    pro: [
      "2 Isolated trading profiles (Primary + Secondary)",
      "Independent profile currencies (INR / USD) & rules",
      "150 AI Vision scans / month",
      "2-Year trade history retention",
      "Clean CSV trade logs export",
      "Full Discipline Board & alert engine",
      "Verified trader leaderboard badges",
    ],
    premium: [
      "3 Multi-market trading profiles",
      "1,000 AI Vision scans / month",
      "Lifetime trade history (Permanent archive, never pruned)",
      "CSV + PDF & CA Tax Reports export",
      "Trade Replay & backtesting engine",
      "Consolidated cross-profile portfolio dashboard",
      "Multi-market isolation & cross-profile analytics",
      "Priority desk support",
    ],
    basic: [
      "1 Primary trading profile",
      "10 AI Vision scans / month",
      "90-Day trade history retention",
      "Basic discipline board & rule tracker",
      "Leaderboard access",
    ],
  };

  const currentFeatures = planFeatures[selectedPlan] || planFeatures.pro;
  const visibleFeatures = isFeaturesExpanded ? currentFeatures : currentFeatures.slice(0, 4);

  const handleProceedToCheckout = () => {
    setIsSubmitting(true);
    const targetPlan = selectedPlan === "basic" ? "basic" : isYearly ? "premium" : "pro";
    const targetCycle = isYearly ? "yearly" : "monthly";

    if (targetPlan === "basic") {
      router.push("/auth/signup");
      onClose();
      return;
    }

    // Redirect to checkout with autoOpen so Razorpay triggers smoothly
    router.push(`/pricing/checkout?plan=${targetPlan}&cycle=${targetCycle}&autoOpen=true`);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-black/80 backdrop-blur-md transition-opacity"
      />

      {/* Modal Card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 16 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
        className="relative w-full max-w-4xl bg-[#0d0e12] text-zinc-100 rounded-3xl border border-zinc-800 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.7)] overflow-hidden my-auto z-10 font-sans"
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 z-30 w-8 h-8 rounded-full bg-zinc-800/80 hover:bg-zinc-700 text-zinc-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          aria-label="Close checkout popup"
        >
          <X size={16} />
        </button>

        {/* 2-Column Responsive Layout matching reference image */}
        <div className="grid grid-cols-1 md:grid-cols-12">
          {/* ========================================================================= */}
          {/* LEFT COLUMN: PLAN DETAILS, BULLETS, FREQUENCY, COUPON & DUE TODAY         */}
          {/* ========================================================================= */}
          <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between border-b md:border-b-0 md:border-r border-zinc-800/80 bg-gradient-to-b from-zinc-900/30 to-transparent">
            <div className="space-y-4">
              {/* Micro Header */}
              <div>
                <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-zinc-400 font-semibold block mb-1">
                  Tradinglekha Checkout
                </span>
                <div className="flex items-center gap-2.5">
                  <h2 className="text-3xl font-extrabold tracking-tight text-white">
                    {selectedPlan === "premium" ? "Premium" : selectedPlan === "basic" ? "Basic" : "Pro"}
                  </h2>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                    selectedPlan === "premium"
                      ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                      : selectedPlan === "basic"
                      ? "bg-zinc-800 text-zinc-300 border border-zinc-700"
                      : "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                  }`}>
                    {selectedPlan === "premium" ? "Yearly Edge" : selectedPlan === "basic" ? "Free" : "Monthly Pro"}
                  </span>
                </div>
                <p className="text-xs text-zinc-400 mt-1">
                  {selectedPlan === "basic"
                    ? "Free forever • No credit card required"
                    : isYearly
                    ? "₹1,499/year (Equivalent to just ₹125/mo) • Save 37%"
                    : "₹199/month • Cancel anytime"}
                </p>
              </div>

              {/* Feature Checklist matching UI */}
              <div className="space-y-2 pt-1">
                {visibleFeatures.map((feat, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 text-xs text-zinc-300 leading-snug">
                    <Check size={14} className="text-emerald-400 shrink-0 mt-0.5" strokeWidth={2.5} />
                    <span>{feat}</span>
                  </div>
                ))}

                {currentFeatures.length > 4 && (
                  <button
                    type="button"
                    onClick={() => setIsFeaturesExpanded(!isFeaturesExpanded)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-400 hover:text-white pt-1 cursor-pointer transition-colors"
                  >
                    <span>{isFeaturesExpanded ? "Show less" : `+ ${currentFeatures.length - 4} more`}</span>
                    {isFeaturesExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                  </button>
                )}
              </div>

              {/* Billing Frequency Selector Pills matching UI */}
              <div className="pt-2">
                <div className="inline-flex items-center p-1 rounded-full bg-zinc-900 border border-zinc-800 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPlan("pro");
                      setBillingCycle("monthly");
                    }}
                    className={`px-3.5 py-1.5 rounded-full font-bold transition-all cursor-pointer ${
                      selectedPlan === "pro" && billingCycle === "monthly"
                        ? "bg-white text-zinc-950 shadow-sm"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    Monthly
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPlan("premium");
                      setBillingCycle("yearly");
                    }}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-bold transition-all cursor-pointer ${
                      selectedPlan === "premium" || billingCycle === "yearly"
                        ? "bg-white text-zinc-950 shadow-sm"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    <span>Annual</span>
                    <span className="px-1.5 py-0.2 rounded-full text-[9px] bg-emerald-500/20 text-emerald-400 font-mono">
                      -37%
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPlan("basic");
                      setBillingCycle("monthly");
                    }}
                    className={`px-3.5 py-1.5 rounded-full font-bold transition-all cursor-pointer ${
                      selectedPlan === "basic"
                        ? "bg-white text-zinc-950 shadow-sm"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    Free Basic
                  </button>
                </div>
              </div>

              {/* Line item pricing row */}
              <div className="space-y-1.5 pt-2 border-t border-zinc-800/80 text-xs">
                <div className="flex items-center justify-between text-zinc-300">
                  <span>
                    {selectedPlan === "premium" ? "Premium • Annual" : selectedPlan === "basic" ? "Basic • Forever" : "Pro • Monthly"}
                  </span>
                  <span className="font-mono font-semibold">₹{basePrice}</span>
                </div>
              </div>

              {/* Assurance card */}
              <div className="rounded-xl p-3 bg-zinc-900/60 border border-zinc-800 text-xs text-zinc-400 flex items-center gap-2">
                <ShieldCheck size={16} className="text-emerald-400 shrink-0" />
                <span>Instant activation • 256-bit SSL secured • Cancel anytime</span>
              </div>
            </div>

            {/* Bottom Due Today Summary */}
            <div className="pt-4 mt-4 border-t border-zinc-800/80 space-y-1">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-semibold text-zinc-300">Due today</span>
                <span className="text-2xl font-extrabold text-white font-mono">
                  ₹{finalPrice.toLocaleString("en-IN")}.00
                </span>
              </div>
              <p className="text-[10px] text-zinc-400">
                {selectedPlan === "basic"
                  ? "Nothing to pay. Enjoy your 90-day journal and 10 AI scans."
                  : "All taxes included. Cancel anytime in Settings > Billing."}
              </p>
            </div>
          </div>

          {/* ========================================================================= */}
          {/* RIGHT COLUMN: PAYMENT PREVIEW, SECURITY INFO & CHECKOUT CTA               */}
          {/* ========================================================================= */}
          <div className="md:col-span-5 p-6 sm:p-8 flex flex-col justify-between bg-zinc-950/80">
            <div className="space-y-4">
              {/* Card Number Mockup matching reference image */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300 block">
                  Card / Payment method
                </label>
                <div className="relative">
                  <input
                    type="text"
                    readOnly
                    value="1234  1234  1234  1234"
                    className="w-full bg-zinc-900/90 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-zinc-300 font-mono tracking-wider outline-none select-none cursor-default"
                  />
                  {/* Payment method icons on the right */}
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5 pointer-events-none">
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-blue-600/30 text-blue-300 border border-blue-500/30">
                      VISA
                    </span>
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-600/30 text-amber-300 border border-amber-500/30">
                      MC
                    </span>
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-600/30 text-emerald-300 border border-emerald-500/30">
                      UPI
                    </span>
                  </div>
                </div>
              </div>

              {/* Expiration date & Security code row */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 block">
                    Expiration date
                  </label>
                  <input
                    type="text"
                    readOnly
                    value="MM / YY"
                    className="w-full bg-zinc-900/90 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-zinc-400 font-mono outline-none select-none cursor-default"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 block">
                    Security code
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      readOnly
                      value="CVC"
                      className="w-full bg-zinc-900/90 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-zinc-400 font-mono outline-none select-none cursor-default"
                    />
                    <CreditCard size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                  </div>
                </div>
              </div>

              {/* Country Dropdown */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300 block">
                  Country
                </label>
                <div className="relative">
                  <select
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full bg-zinc-900/90 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-zinc-200 outline-none appearance-none cursor-pointer focus:border-zinc-700"
                  >
                    <option value="India" className="bg-zinc-900 text-white">India 🇮🇳</option>
                    <option value="United States" className="bg-zinc-900 text-white">United States 🇺🇸</option>
                    <option value="United Kingdom" className="bg-zinc-900 text-white">United Kingdom 🇬🇧</option>
                    <option value="UAE" className="bg-zinc-900 text-white">United Arab Emirates 🇦🇪</option>
                    <option value="Singapore" className="bg-zinc-900 text-white">Singapore 🇸🇬</option>
                  </select>
                  <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
                </div>
              </div>

              {/* Authorization disclaimer */}
              <p className="text-[11px] text-zinc-400 leading-relaxed pt-1">
                By subscribing, you authorize Tradinglekha to charge your selected payment method via Razorpay according to the chosen terms until you cancel.
              </p>
            </div>

            {/* Bottom Checkout CTA & Security */}
            <div className="pt-6 space-y-3">
              <button
                type="button"
                onClick={handleProceedToCheckout}
                disabled={isSubmitting}
                className="w-full py-3.5 px-4 rounded-xl bg-white hover:bg-zinc-200 text-zinc-950 font-extrabold text-sm transition-all shadow-md active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <span>{selectedPlan === "basic" ? "Start Free Account" : "Proceed to Checkout"}</span>
                <ArrowRight size={15} strokeWidth={2.5} />
              </button>

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-400">
                <Lock size={12} className="text-emerald-400" />
                <span>Payments secured by Razorpay. 256-bit encryption.</span>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}