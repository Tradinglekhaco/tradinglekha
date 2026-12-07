"use client";

import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import Script from "next/script";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Check,
  ChevronDown,
  Lock,
  Loader2,
  CheckCircle2,
  XCircle,
  Tag,
} from "lucide-react";
import { toast } from "sonner";
import { DEFAULT_PRICING_CONFIG, type DynamicPricingConfig } from "@/lib/pricing-defaults";

export interface PlanCheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialPlan?: "basic" | "pro" | "premium";
  initialCycle?: "monthly" | "yearly";
  initialCurrency?: "INR" | "USD";
  user?: any;
}

export function PlanCheckoutModal({
  isOpen,
  onClose,
  initialPlan = "pro",
  initialCycle = "monthly",
  initialCurrency = "INR",
  user,
}: PlanCheckoutModalProps) {
  const router = useRouter();

  const [selectedPlan, setSelectedPlan] = useState<"pro" | "premium" | "basic">("pro");
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("monthly");
  const [currency, setCurrency] = useState<"INR" | "USD">(initialCurrency);
  const [dynamicPricing, setDynamicPricing] = useState<DynamicPricingConfig>(DEFAULT_PRICING_CONFIG);
  const [usdRate, setUsdRate] = useState<number>(95);
  const [isFeaturesExpanded, setIsFeaturesExpanded] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Promo state
  const [promoInput, setPromoInput] = useState("");
  const [showPromoInput, setShowPromoInput] = useState(false);
  const [appliedPromo, setAppliedPromo] = useState<{
    code: string;
    discountType?: "percent" | "amount";
    discountPercent: number;
    discountAmountInr?: number;
  } | null>(null);
  const [promoError, setPromoError] = useState("");
  const [validatingPromo, setValidatingPromo] = useState(false);

  // Payment flow state (no separate /pricing/checkout page)
  const [paymentState, setPaymentState] = useState<"checkout" | "checking" | "success" | "failed">("checkout");
  const [paymentReceipt, setPaymentReceipt] = useState<{
    plan: string;
    paymentId: string;
    orderId: string;
  } | null>(null);
  const [paymentFailureInfo, setPaymentFailureInfo] = useState<{
    orderId: string;
    reason: string;
  } | null>(null);
  const paymentHandledRef = useRef(false);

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
    setCurrency(initialCurrency === "USD" ? "USD" : "INR");
    setIsFeaturesExpanded(false);
    setPaymentState("checkout");
    setPaymentReceipt(null);
    setPaymentFailureInfo(null);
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
    if (!isOpen) return;
    let active = true;
    fetch("/api/pricing")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.config) {
          setDynamicPricing(data.config);
        }
      })
      .catch(() => {});

    fetch("/api/exchange-rate")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && typeof data?.rate === "number" && data.rate > 0) {
          setUsdRate(Number(data.rate.toFixed(2)));
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [isOpen]);

  const resolvedUserTier = String(
    user?.tier || (user?.isPremium ? "premium" : user?.isPro ? "pro" : "basic")
  )
    .toLowerCase()
    .trim();

  const currentUserCycle: "monthly" | "yearly" | null = (() => {
    if (!user?.subscriptionPeriodStart || !user?.subscriptionPeriodEnd) return null;
    const diffDays = Math.round(
      (new Date(user.subscriptionPeriodEnd).getTime() - new Date(user.subscriptionPeriodStart).getTime()) /
        (1000 * 60 * 60 * 24)
    );
    return diffDays > 180 ? "yearly" : "monthly";
  })();

  const isPremiumBlocked = selectedPlan === "premium";

  const purchaseBlockReason = (() => {
    if (!user?.id) return null;
    if (resolvedUserTier === "premium") {
      return "You already have an active Premium plan.";
    }
    if (resolvedUserTier === "pro") {
      if (selectedPlan === "basic") return "You already have an active Pro plan.";
      if (selectedPlan === "pro") {
        if (currentUserCycle === "yearly") return "You already have an active Pro Yearly plan.";
        if (currentUserCycle === billingCycle) return "You already have an active Pro Monthly plan.";
      }
    }
    return null;
  })();

  const basePriceInr =
    selectedPlan === "basic"
      ? 0
      : isPremiumBlocked
      ? 0
      : billingCycle === "yearly"
      ? dynamicPricing.proYearly.inrAmount || 2499
      : dynamicPricing.proMonthly.inrAmount || 299;

  const basePriceUsd =
    selectedPlan === "basic"
      ? 0
      : isPremiumBlocked
      ? 0
      : billingCycle === "yearly"
      ? dynamicPricing.proYearly.usdAmount || 26.99
      : dynamicPricing.proMonthly.usdAmount || 3.49;

  const discountInr =
    appliedPromo && basePriceInr > 0
      ? appliedPromo.discountType === "amount"
        ? Math.min(basePriceInr, Math.max(0, Math.round(appliedPromo.discountAmountInr || 0)))
        : Math.round((basePriceInr * appliedPromo.discountPercent) / 100)
      : 0;

  const finalInr = Math.max(basePriceInr > 0 ? 1 : 0, basePriceInr - discountInr);

  const discountUsd =
    appliedPromo && basePriceUsd > 0
      ? appliedPromo.discountType === "amount"
        ? Number(Math.min(basePriceUsd, (appliedPromo.discountAmountInr || 0) / (usdRate || 95)).toFixed(2))
        : Number(((basePriceUsd * appliedPromo.discountPercent) / 100).toFixed(2))
      : 0;

  const finalUsd = Math.max(basePriceUsd > 0 ? 0.5 : 0, Number((basePriceUsd - discountUsd).toFixed(2)));

  const formatMoney = (inrVal: number, usdVal?: number) => {
    if (currency === "USD") {
      const val = usdVal !== undefined ? usdVal : inrVal / (usdRate || 95);
      return `$${val.toFixed(2)}`;
    }
    return `₹${inrVal.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const finalPriceDisplay = isPremiumBlocked
    ? "Coming Soon"
    : selectedPlan === "basic"
    ? formatMoney(0, 0)
    : formatMoney(finalInr, finalUsd);

  const handleApplyPromo = async (overrideCycle?: "monthly" | "yearly") => {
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
          plan: selectedPlan,
          cycle: overrideCycle || billingCycle,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.valid) {
        setAppliedPromo(null);
        setPromoError(data.error || "Invalid promo code.");
      } else {
        setAppliedPromo({
          code: data.code,
          discountType: data.discountType || "percent",
          discountPercent: data.discountPercent || 0,
          discountAmountInr: data.discountAmountInr || 0,
        });
        setShowPromoInput(false);
        setPromoError("");
      }
    } catch {
      setPromoError("Could not validate promo code.");
    } finally {
      setValidatingPromo(false);
    }
  };

  const handleCycleChange = (nextCycle: "monthly" | "yearly") => {
    setBillingCycle(nextCycle);
    if (appliedPromo) {
      fetch("/api/promo/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: appliedPromo.code,
          plan: selectedPlan,
          cycle: nextCycle,
        }),
      })
        .then((r) => r.json())
        .then((d) => {
          if (!d?.valid) {
            setAppliedPromo(null);
            setPromoError(d?.error || "Promo code is not valid for this billing cycle.");
          }
        })
        .catch(() => {});
    }
  };

  const FULL_PLAN_FEATURES: Record<"basic" | "pro" | "premium", string[]> = {
    basic: [
      "Trading Dashboard — P&L, Win Rate & Key Metrics",
      "Trade Log — Manual Entry & CSV Import",
      "Trading Calendar — Daily Planning & Review",
      "Performance Analytics — Know Your Numbers",
      "Trading Playbook — Build Your Strategy",
      "1 Trading Profile",
      "Journal Trades Across All Markets",
      "Manual Trade Entry",
      "CSV Trade Import",
      "Total P&L & Win Rate Tracking",
      "Payoff Ratio & Profit Factor",
      "Best & Worst Trade Analysis",
      "Cumulative P&L Curve",
      "Daily Trading Plan",
      "End-of-Day Trading Review",
      "Trading Playbook — 1 Setup",
      "Study Notes — 2 Folders",
      "1 Screenshot per Trade",
      "10 Personal Screenshots per Month",
      "Personal Screenshot Gallery",
      "Leaderboard & Achievements",
      "Shareable Trade Cards",
      "Multi-Currency Support — USD & INR",
      "Full Data Export",
      "Desktop & Mobile Access",
      "Email Support",
    ],
    pro: [
      "Everything in Essential",
      "Advanced Analytics — Performance, Time, Habits, Insights & Risk",
      "Discipline Board — Track Your Trading Discipline",
      "Psychology Tracker & Cognitive Radar",
      "Risk Calculator & Position Sizing",
      "Trading Playbook — Strategy Report Cards",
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
      "2 Screenshots per Trade",
      "50 Personal Screenshots per Month",
      "2-Year Trade History Access",
      "Email Support",
      "Broker Auto-Sync (Coming Soon)",
    ],
    premium: [
      "Everything in Pro",
      "Trade Replay — Revisit Your Trading Decisions",
      "Trading Coach — Learn From Your Trades",
      "Lifetime Trade History Access",
      "Unlimited Trading Playbook Setups",
      "Unlimited Study Notes & Folders",
      "3 Trading Profiles",
      "Multi-Profile Management",
      "Full Advanced Analytics",
      "Complete Discipline Board Access",
      "Complete Psychology Tracker Access",
      "Unlimited Strategy Setups",
      "Strategy Performance Report Cards",
      "Unlimited Study Folders",
      "3 Screenshots per Trade",
      "100 Personal Screenshots per Month",
      "Expanded Personal Screenshot Gallery",
      "Premium Feature Updates",
      "Email Support",
      "Priority Support",
    ],
  };

  const currentFeatures = FULL_PLAN_FEATURES[selectedPlan] || FULL_PLAN_FEATURES.pro;
  const baseFeatures = currentFeatures.slice(0, 5);
  const extraFeatures = currentFeatures.slice(5);

  const planHeading =
    selectedPlan === "premium"
      ? "Premium"
      : selectedPlan === "basic"
      ? "Essential"
      : "Pro";

  const planBadgeText =
    selectedPlan === "premium"
      ? "Coming Soon"
      : selectedPlan === "basic"
      ? "Free"
      : "Pro";

  const handleStartFree = () => {
    onClose();
    if (user?.id) {
      router.push("/dashboard");
    } else {
      router.push("/auth/signup");
    }
  };

  const handlePayNow = async () => {
    if (isPremiumBlocked || purchaseBlockReason) return;
    if (selectedPlan === "basic") {
      handleStartFree();
      return;
    }

    setIsSubmitting(true);
    paymentHandledRef.current = false;

    try {
      const orderRes = await fetch("/api/payments/razorpay/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plan: "pro",
          cycle: billingCycle,
          promoCode: appliedPromo?.code || undefined,
        }),
      });

      if (orderRes.status === 401) {
        toast.info("Please log in to complete your upgrade.");
        setIsSubmitting(false);
        onClose();
        const nextUrl = typeof window !== "undefined" ? window.location.pathname : "/pricing";
        router.push(`/auth/login?next=${encodeURIComponent(nextUrl)}`);
        return;
      }

      const orderData = await orderRes.json().catch(() => null);
      if (!orderRes.ok || !orderData?.orderId) {
        throw new Error(orderData?.error || "Could not initialize payment order.");
      }

      const { orderId, amount, currency: orderCurrency, razorpayKeyId, isConfigured } = orderData;

      if (
        typeof window !== "undefined" &&
        (window as any).Razorpay &&
        isConfigured &&
        !String(razorpayKeyId || "").includes("placeholder")
      ) {
        const options = {
          key: razorpayKeyId,
          amount,
          currency: orderCurrency || "INR",
          name: "Tradinglekha",
          description: `Upgrade to Tradinglekha Pro (${billingCycle})`,
          image: "/icon.png",
          order_id: orderId,
          redirect: false,
          prefill: {
            name: orderData.user?.name || user?.fullName || "",
            email: orderData.user?.email || user?.email || "",
            contact: orderData.user?.phone || user?.phoneNumber || "",
          },
          theme: { color: "#10B981" },
          handler: async function (response: any) {
            paymentHandledRef.current = true;
            try {
              const verifyRes = await fetch("/api/payments/razorpay/verify-signature", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                  plan: "pro",
                  promoCode: appliedPromo?.code || undefined,
                  discountInr,
                }),
              });
              const verifyData = await verifyRes.json().catch(() => null);
              if (!verifyRes.ok || !verifyData?.success) {
                throw new Error(verifyData?.error || "Payment verification failed.");
              }

              localStorage.setItem("tradinglekha_tier", "pro");
              window.dispatchEvent(new CustomEvent("subscriptionUpdated", { detail: { tier: "pro" } }));
              window.dispatchEvent(new CustomEvent("accountProfilesUpdated"));

              toast.success("Welcome to Tradinglekha PRO!");
              setIsSubmitting(false);
              setPaymentReceipt({
                plan: "pro",
                paymentId: response.razorpay_payment_id,
                orderId: response.razorpay_order_id,
              });
              setPaymentState("success");
            } catch (vErr: any) {
              setIsSubmitting(false);
              setPaymentFailureInfo({
                orderId: response.razorpay_order_id || orderId,
                reason: vErr?.message || "Payment verification failed.",
              });
              setPaymentState("failed");
            }
          },
          modal: {
            backdropclose: false,
            escape: true,
            confirm_close: true,
            ondismiss: async function () {
              if (paymentHandledRef.current) return;
              setIsSubmitting(false);
              setPaymentState("checking");
              try {
                const statusRes = await fetch("/api/payments/razorpay/order-status", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    orderId,
                    plan: "pro",
                    promoCode: appliedPromo?.code || undefined,
                    discountInr,
                  }),
                });
                const statusData = await statusRes.json().catch(() => null);
                if (statusRes.ok && statusData?.status === "captured") {
                  localStorage.setItem("tradinglekha_tier", "pro");
                  window.dispatchEvent(new CustomEvent("subscriptionUpdated", { detail: { tier: "pro" } }));
                  window.dispatchEvent(new CustomEvent("accountProfilesUpdated"));
                  toast.success("Welcome to Tradinglekha PRO!");
                  setPaymentReceipt({
                    plan: "pro",
                    paymentId: statusData.paymentId,
                    orderId,
                  });
                  setPaymentState("success");
                  return;
                }
                setPaymentFailureInfo({
                  orderId,
                  reason: statusData?.reason || "Payment was not completed before closing checkout.",
                });
                setPaymentState("failed");
              } catch {
                setPaymentFailureInfo({
                  orderId,
                  reason: "Could not confirm payment completion.",
                });
                setPaymentState("failed");
              }
            },
          },
        };

        const rzp = new (window as any).Razorpay(options);
        rzp.on("payment.failed", function (resp: any) {
          paymentHandledRef.current = true;
          const reason = resp.error?.description || "Payment failed. Please try another method.";
          toast.error(reason);
          setIsSubmitting(false);
          setPaymentFailureInfo({ orderId, reason });
          setPaymentState("failed");
        });
        rzp.open();
      } else {
        // Sandbox fallback when Razorpay keys are not configured
        const mockPaymentId = `pay_sandbox_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        const mockSignature = `sig_sandbox_${Date.now()}_${Math.random().toString(36).substring(2, 10)}`;
        const verifyRes = await fetch("/api/payments/razorpay/verify-signature", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            razorpay_order_id: orderId,
            razorpay_payment_id: mockPaymentId,
            razorpay_signature: mockSignature,
            plan: "pro",
            promoCode: appliedPromo?.code || undefined,
            discountInr,
          }),
        });
        const verifyData = await verifyRes.json().catch(() => null);
        if (!verifyRes.ok || !verifyData?.success) {
          throw new Error(verifyData?.error || "Sandbox verification failed.");
        }
        localStorage.setItem("tradinglekha_tier", "pro");
        window.dispatchEvent(new CustomEvent("subscriptionUpdated", { detail: { tier: "pro" } }));
        window.dispatchEvent(new CustomEvent("accountProfilesUpdated"));
        toast.success("Welcome to Tradinglekha PRO!");
        setIsSubmitting(false);
        setPaymentReceipt({
          plan: "pro",
          paymentId: mockPaymentId,
          orderId,
        });
        setPaymentState("success");
      }
    } catch (err: any) {
      toast.error(err?.message || "Payment initialization failed.");
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const promoBadgeLabel = appliedPromo
    ? appliedPromo.discountType === "amount"
      ? `₹${Number(appliedPromo.discountAmountInr || 0).toLocaleString("en-IN")} OFF`
      : `${appliedPromo.discountPercent}% OFF`
    : "";

  const modalContent = (
    <div
      data-lenis-prevent="true"
      className="fixed inset-0 z-[10050] flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-hidden overscroll-contain"
    >
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />

      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.12 }}
        onClick={paymentState === "checking" ? undefined : onClose}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm"
      />

      {/* Unified Checkout Modal / Bottom Sheet */}
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.99 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 10, scale: 0.99 }}
        transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full sm:max-w-[460px] max-h-[92dvh] overflow-y-auto bg-white dark:bg-[#111215] border border-zinc-200/80 dark:border-white/10 rounded-t-[26px] sm:rounded-[26px] shadow-2xl text-zinc-900 dark:text-zinc-100"
      >
        {/* Top Mobile Drag Pill */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-0.5">
          <span className="w-10 h-1 rounded-full bg-zinc-300 dark:bg-zinc-700" />
        </div>

        {/* Checking Payment State */}
        {paymentState === "checking" && (
          <div className="p-8 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 flex items-center justify-center">
              <Loader2 className="w-7 h-7 animate-spin" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-lg font-bold">Checking if payment succeeded...</h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Verifying transaction status with Razorpay. Please wait a moment.
              </p>
            </div>
          </div>
        )}

        {/* Payment Success State */}
        {paymentState === "success" && paymentReceipt && (
          <div className="p-6 sm:p-7 text-center space-y-5">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h2 className="text-xl font-bold">Payment Verified &amp; Activated</h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Your <span className="font-bold text-foreground uppercase">{paymentReceipt.plan}</span> plan is now active.
              </p>
            </div>
            <div className="rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-white/5 p-3 text-left text-xs font-mono space-y-1.5">
              <div className="flex justify-between gap-2">
                <span className="text-zinc-500">Payment ID</span>
                <span className="font-semibold truncate">{paymentReceipt.paymentId}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-zinc-500">Order ID</span>
                <span className="font-semibold truncate">{paymentReceipt.orderId}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                router.push("/dashboard");
              }}
              className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              Go to Dashboard
            </button>
          </div>
        )}

        {/* Payment Failed State */}
        {paymentState === "failed" && (
          <div className="p-6 sm:p-7 text-center space-y-5">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-500 flex items-center justify-center">
              <XCircle className="w-8 h-8" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-xl font-bold">Payment Failed</h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                {paymentFailureInfo?.reason || "Your payment could not be completed."}
              </p>
            </div>
            {paymentFailureInfo?.orderId && (
              <div className="rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-white/5 p-3 text-left text-xs font-mono">
                <div className="flex justify-between gap-2">
                  <span className="text-zinc-500">Order ID</span>
                  <span className="font-semibold truncate">{paymentFailureInfo.orderId}</span>
                </div>
              </div>
            )}
            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  router.push("/pricing");
                }}
                className="flex-1 py-2.5 px-4 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-bold hover:opacity-90 transition-opacity cursor-pointer"
              >
                Go Back to Pricing
              </button>
              <button
                type="button"
                onClick={() => {
                  setPaymentState("checkout");
                  setPaymentFailureInfo(null);
                }}
                className="py-2.5 px-4 rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-100 dark:bg-white/5 text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
              >
                Try Again
              </button>
            </div>
          </div>
        )}

        {/* Main Liquid-Style Checkout View */}
        {paymentState === "checkout" && (
          <div className="p-5 sm:p-6 space-y-5">
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-semibold tracking-[0.14em] uppercase text-zinc-400 dark:text-zinc-500">
                  TRADINGLEKHA CHECKOUT
                </p>
                <div className="flex items-center gap-2.5 mt-1">
                  <h2 className="text-2xl font-bold tracking-tight">{planHeading}</h2>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                      selectedPlan === "premium"
                        ? "bg-amber-400/20 text-amber-600 dark:text-amber-300 border border-amber-400/30"
                        : selectedPlan === "pro"
                        ? "bg-blue-600 text-white"
                        : "bg-zinc-200 dark:bg-white/10 text-zinc-800 dark:text-zinc-200"
                    }`}
                  >
                    {planBadgeText}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close checkout"
                className="w-8 h-8 rounded-full bg-zinc-100 dark:bg-white/10 hover:bg-zinc-200 dark:hover:bg-white/15 flex items-center justify-center text-zinc-600 dark:text-zinc-300 transition-colors cursor-pointer shrink-0"
              >
                <X size={16} />
              </button>
            </div>

            {/* Plan Features with "+ X more" / "Show less" */}
            <div className="space-y-2">
              <ul className="space-y-2">
                {baseFeatures.map((feat) => (
                  <li key={feat} className="flex items-start gap-2.5 text-xs text-zinc-700 dark:text-zinc-300">
                    <Check size={14} className="text-emerald-500 mt-0.5 shrink-0" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>

              <AnimatePresence initial={false}>
                {isFeaturesExpanded && extraFeatures.length > 0 && (
                  <motion.ul
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                    className="space-y-2 overflow-hidden pt-0.5"
                  >
                    {extraFeatures.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5 text-xs text-zinc-700 dark:text-zinc-300">
                        <Check size={14} className="text-emerald-500 mt-0.5 shrink-0" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </motion.ul>
                )}
              </AnimatePresence>

              {extraFeatures.length > 0 && (
                <button
                  type="button"
                  onClick={() => setIsFeaturesExpanded((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-zinc-300 dark:border-white/20 bg-zinc-50 dark:bg-white/5 hover:bg-zinc-100 dark:hover:bg-white/10 text-[11px] font-semibold text-zinc-800 dark:text-zinc-200 transition-colors cursor-pointer mt-1"
                >
                  <span>
                    {isFeaturesExpanded ? "Show less" : `+ ${extraFeatures.length} more`}
                  </span>
                  <ChevronDown
                    size={13}
                    className={`transition-transform duration-200 ${isFeaturesExpanded ? "rotate-180" : ""}`}
                  />
                </button>
              )}
            </div>

            {/* Billing Cycle & Currency Toggle */}
            {selectedPlan === "pro" && (
              <div className="flex items-center justify-between gap-2 pt-1">
                <div className="inline-flex items-center p-1 rounded-full bg-zinc-100 dark:bg-white/5 border border-zinc-200 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => handleCycleChange("monthly")}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                      billingCycle === "monthly"
                        ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs"
                        : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
                    }`}
                  >
                    Monthly
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCycleChange("yearly")}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                      billingCycle === "yearly"
                        ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs"
                        : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
                    }`}
                  >
                    <span>Annual</span>
                    <span className="text-[10px] font-bold text-emerald-500">-30%</span>
                  </button>
                </div>

                <div className="inline-flex items-center p-1 rounded-full bg-zinc-100 dark:bg-white/5 border border-zinc-200 dark:border-white/10 text-[11px] font-bold">
                  {(["INR", "USD"] as const).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setCurrency(c)}
                      className={`px-2.5 py-1 rounded-full transition-colors cursor-pointer ${
                        currency === c
                          ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs"
                          : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
                      }`}
                    >
                      {c === "INR" ? "₹" : "$"}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Line-item Breakdown */}
            {selectedPlan !== "basic" && !isPremiumBlocked && (
              <div className="space-y-1.5 py-3 border-y border-zinc-200 dark:border-white/10 text-xs">
                <div className="flex items-center justify-between text-zinc-600 dark:text-zinc-300">
                  <span>
                    {planHeading} · {billingCycle === "yearly" ? "Annual" : "Monthly"}
                  </span>
                  <span className="font-mono font-semibold text-zinc-900 dark:text-white">
                    {formatMoney(basePriceInr, basePriceUsd)}
                  </span>
                </div>
                {appliedPromo && discountInr > 0 && (
                  <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400 font-medium">
                    <span>
                      {appliedPromo.code} ·{" "}
                      {appliedPromo.discountType === "amount"
                        ? `₹${Number(appliedPromo.discountAmountInr || 0).toLocaleString("en-IN")}`
                        : `${appliedPromo.discountPercent}%`}
                    </span>
                    <span className="font-mono">-{formatMoney(discountInr, discountUsd)}</span>
                  </div>
                )}
              </div>
            )}

            {/* Promo Code Section */}
            {selectedPlan !== "basic" && !isPremiumBlocked && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() => setShowPromoInput((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 font-semibold text-zinc-800 dark:text-zinc-200 hover:opacity-80 cursor-pointer"
                  >
                    <Tag size={13} />
                    <span>Have a code?</span>
                  </button>
                  <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
                    Discount, sale, affiliate or gift
                  </span>
                </div>

                {appliedPromo ? (
                  <div className="rounded-2xl bg-gradient-to-br from-blue-600 via-blue-500 to-indigo-600 p-4 text-white shadow-lg flex items-end justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-bold tracking-wider uppercase opacity-90">
                        {appliedPromo.code}
                      </p>
                      <p className="text-2xl font-extrabold tracking-tight mt-0.5">
                        {promoBadgeLabel}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowPromoInput(true)}
                        className="text-[11px] font-semibold underline underline-offset-2 opacity-90 hover:opacity-100 cursor-pointer"
                      >
                        Use another code
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAppliedPromo(null);
                          setPromoInput("");
                          setPromoError("");
                        }}
                        className="px-3 py-1.5 rounded-full bg-white text-zinc-950 text-[11px] font-bold hover:bg-zinc-100 transition-colors cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ) : null}

                {(showPromoInput || !appliedPromo) && (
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
                      placeholder="Enter promo code"
                      className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-zinc-100 dark:bg-white/5 border border-zinc-200 dark:border-white/10 text-xs font-mono uppercase text-zinc-900 dark:text-zinc-100 outline-none focus:border-zinc-400"
                    />
                    <button
                      type="button"
                      onClick={() => handleApplyPromo()}
                      disabled={validatingPromo || !promoInput.trim()}
                      className="px-4 py-2 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      {validatingPromo ? "..." : "Apply"}
                    </button>
                  </div>
                )}

                {promoError && <p className="text-[11px] text-rose-500 font-medium">{promoError}</p>}
              </div>
            )}

            {/* Due Today Summary */}
            <div className="flex items-end justify-between pt-1">
              <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Due today</span>
              <div className="text-right">
                <div className="text-2xl font-extrabold font-mono tracking-tight">
                  {finalPriceDisplay}
                </div>
                {selectedPlan === "pro" && (
                  <div className="text-[11px] text-zinc-400 dark:text-zinc-500">
                    Then {formatMoney(basePriceInr, basePriceUsd)}/{billingCycle === "yearly" ? "year" : "month"}
                  </div>
                )}
              </div>
            </div>

            {purchaseBlockReason && (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs font-medium text-amber-700 dark:text-amber-300">
                {purchaseBlockReason}
              </div>
            )}

            <p className="text-[11px] text-zinc-400 dark:text-zinc-500 leading-relaxed">
              Cancel any time in Settings &gt; Billing. Refunds within 7 days of starting a paid plan.
            </p>

            {/* Direct Pay CTA */}
            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={handlePayNow}
                disabled={isSubmitting || isPremiumBlocked || Boolean(purchaseBlockReason)}
                className="w-full py-3.5 px-4 rounded-xl bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-zinc-950 font-bold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Connecting to Razorpay...</span>
                  </>
                ) : isPremiumBlocked ? (
                  <span>Coming Soon</span>
                ) : purchaseBlockReason ? (
                  <span>Plan Active</span>
                ) : selectedPlan === "basic" ? (
                  <span>Start Free Account</span>
                ) : (
                  <span>Pay {finalPriceDisplay}</span>
                )}
              </button>

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-400 dark:text-zinc-500">
                <Lock size={11} />
                <span>Payments by Razorpay · 256-bit SSL encrypted</span>
              </div>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );

  return typeof document !== "undefined" ? createPortal(modalContent, document.body) : modalContent;
}
