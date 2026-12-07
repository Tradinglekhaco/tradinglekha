"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import Script from "next/script";
import { motion, AnimatePresence } from "framer-motion";
import { 
  CheckCircle2, 
  XCircle,
  ArrowLeft, 
  Loader2, 
  ShieldCheck, 
  CreditCard, 
  Lock, 
  Sparkles, 
  Clock, 
  RotateCcw, 
  Check, 
  HelpCircle,
  ExternalLink,
  Zap,
  Building
} from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { toast } from "sonner";
import { LegalDrawer } from "@/components/legal-drawer";

interface CheckoutClientProps {
  user?: any;
}

export function CheckoutClient({ user }: CheckoutClientProps) {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [isMounted, setIsMounted] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<"pro" | "premium">("pro");
  const [appliedCoupon, setAppliedCoupon] = useState<string>("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [termsError, setTermsError] = useState(false);
  const [legalDrawerOpen, setLegalDrawerOpen] = useState(false);
  const [legalTab, setLegalTab] = useState<"terms" | "refund">("terms");

  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("monthly");

  useEffect(() => {
    setIsMounted(true);

    // Guarantee native window scrolling is enabled and not trapped
    if (typeof document !== "undefined") {
      document.body.style.overflow = "auto";
      document.documentElement.style.overflow = "auto";
    }

    const initialPlan = searchParams.get("plan")?.toLowerCase();
    const initialCycle = searchParams.get("cycle")?.toLowerCase();
    if (initialPlan === "premium" || initialPlan === "yearly") {
      setSelectedPlan("premium");
      setBillingCycle("yearly");
    } else {
      setSelectedPlan("pro");
      setBillingCycle(initialCycle === "yearly" ? "yearly" : "monthly");
    }

    const initialCoupon = searchParams.get("coupon")?.toUpperCase();
    if (initialCoupon) {
      setAppliedCoupon(initialCoupon);
    }

    return () => {
      if (typeof document !== "undefined") {
        document.body.style.overflow = "";
        document.documentElement.style.overflow = "";
      }
    };
  }, [searchParams]);

  const [promoInput, setPromoInput] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<{
    code: string;
    discountType?: "percent" | "amount";
    discountPercent: number;
    discountAmountInr?: number;
  } | null>(null);
  const [promoError, setPromoError] = useState("");
  const [validatingPromo, setValidatingPromo] = useState(false);
  const [paymentReceipt, setPaymentReceipt] = useState<{
    plan: string;
    paymentId: string;
    orderId: string;
  } | null>(null);
  const [paymentCheckState, setPaymentCheckState] = useState<"idle" | "checking" | "failed">("idle");
  const [paymentFailureInfo, setPaymentFailureInfo] = useState<{
    orderId: string;
    reason: string;
  } | null>(null);
  const paymentHandledRef = useRef(false);

  useEffect(() => {
    const initialPromo = searchParams.get("promo");
    if (initialPromo) {
      const clean = initialPromo.trim().toUpperCase();
      setPromoInput(clean);
      fetch("/api/promo/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: clean,
          plan: searchParams.get("plan") || "pro",
          cycle: searchParams.get("cycle") || "monthly",
        }),
      })
        .then((r) => r.json())
        .then((d) => {
          if (d?.valid) {
            setAppliedPromo({
              code: d.code,
              discountType: d.discountType || "percent",
              discountPercent: d.discountPercent || 0,
              discountAmountInr: d.discountAmountInr || 0,
            });
          } else if (d?.error) {
            setPromoError(d.error);
          }
        })
        .catch(() => {});
    }
  }, [searchParams]);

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
          plan: selectedPlan,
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
          discountType: data.discountType || "percent",
          discountPercent: data.discountPercent || 0,
          discountAmountInr: data.discountAmountInr || 0,
        });
        setPromoError("");
      }
    } catch {
      setPromoError("Failed to validate promo code.");
    } finally {
      setValidatingPromo(false);
    }
  };

  const isPremiumBlocked = selectedPlan === "premium";
  const basePrice =
    isPremiumBlocked ? 0 : billingCycle === "yearly" ? 2499 : 299;
  const discountInr =
    appliedPromo && basePrice > 0
      ? appliedPromo.discountType === "amount"
        ? Math.min(basePrice, Math.max(0, Math.round(appliedPromo.discountAmountInr || 0)))
        : Math.round((basePrice * appliedPromo.discountPercent) / 100)
      : 0;
  const price = isPremiumBlocked ? 0 : Math.max(1, basePrice - discountInr);
  const billingCycleText =
    isPremiumBlocked
      ? "Coming Soon"
      : billingCycle === "yearly"
      ? "Billed yearly (Save 30%)"
      : "Billed monthly";
  const checkoutPlanTitle =
    selectedPlan === "premium"
      ? "TradingLekha Premium"
      : billingCycle === "yearly"
      ? "TradingLekha Pro Yearly"
      : "TradingLekha Pro Monthly";

  const handleOpenLegal = (tab: "terms" | "refund") => {
    setLegalTab(tab);
    setLegalDrawerOpen(true);
  };

  // Razorpay checkout only opens when the user explicitly clicks the Pay button.

  const handleRazorpayCheckout = async (skipTermsCheck: boolean = false) => {
    if (!agreeTerms && !skipTermsCheck) {
      setTermsError(true);
      toast.error("Please agree to the Terms of Service & Cancellation & No-Refund Policy to proceed.");
      return;
    }

    setTermsError(false);
    setIsProcessing(true);

    try {
      // 1. Create order on server (tamper-proof amount & plan)
      const res = await fetch("/api/payments/razorpay/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plan: selectedPlan,
          billingCycle: billingCycle,
          promoCode: appliedPromo?.code || undefined,
        }),
      });

      const orderData = await res.json();
      if (!res.ok || !orderData.success) {
        throw new Error(orderData.error || "Unable to initiate payment order");
      }

      const { orderId, amount, currency, razorpayKeyId, isConfigured } = orderData;

      // 2. If Razorpay client library is available and keys are configured, open Razorpay Standard Modal
      if (typeof window !== "undefined" && (window as any).Razorpay && isConfigured && !razorpayKeyId.includes("placeholder")) {
        paymentHandledRef.current = false;
        setPaymentCheckState("idle");
        setPaymentFailureInfo(null);
        const options = {
          key: razorpayKeyId,
          amount: amount,
          currency: currency || "INR",
          name: "Tradinglekha",
          description: `Upgrade to Tradinglekha ${selectedPlan.toUpperCase()}`,
          image: "/icon.png",
          order_id: orderId,
          redirect: false,
          prefill: {
            name: orderData.user?.name || user?.fullName || "",
            email: orderData.user?.email || user?.email || "",
            contact: orderData.user?.phone || user?.phoneNumber || "",
          },
          theme: {
            color: "#10B981", // Emerald 500
          },
          handler: async function (response: any) {
            paymentHandledRef.current = true;
            try {
              // 3. Verify Razorpay cryptographic signature on server
              const verifyRes = await fetch("/api/payments/razorpay/verify-signature", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                  plan: selectedPlan,
                  promoCode: appliedPromo?.code || undefined,
                  discountInr,
                }),
              });

              const verifyData = await verifyRes.json();
              if (!verifyRes.ok || !verifyData.success) {
                throw new Error(verifyData.error || "Payment verification failed");
              }

              // Update client cache
              localStorage.setItem("tradinglekha_tier", selectedPlan);
              window.dispatchEvent(new CustomEvent("subscriptionUpdated", { detail: { tier: selectedPlan } }));
              window.dispatchEvent(new CustomEvent("accountProfilesUpdated"));

              toast.success(`Welcome to Tradinglekha ${selectedPlan.toUpperCase()}!`);
              setIsProcessing(false);
              setPaymentCheckState("idle");
              setPaymentReceipt({
                plan: selectedPlan,
                paymentId: response.razorpay_payment_id,
                orderId: response.razorpay_order_id,
              });
            } catch (vErr: any) {
              console.error("Verification error:", vErr);
              toast.error(vErr.message || "Payment verification failed");
              setIsProcessing(false);
              setPaymentFailureInfo({
                orderId: response.razorpay_order_id || orderId,
                reason: vErr.message || "Payment verification failed.",
              });
              setPaymentCheckState("failed");
            }
          },
          modal: {
            backdropclose: false,
            escape: true,
            confirm_close: true,
            ondismiss: async function () {
              if (paymentHandledRef.current) return;
              setIsProcessing(false);
              setPaymentCheckState("checking");
              try {
                const statusRes = await fetch("/api/payments/razorpay/order-status", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    orderId,
                    plan: selectedPlan,
                    promoCode: appliedPromo?.code || undefined,
                    discountInr,
                  }),
                });
                const statusData = await statusRes.json().catch(() => null);
                if (statusRes.ok && statusData?.status === "captured") {
                  localStorage.setItem("tradinglekha_tier", selectedPlan);
                  window.dispatchEvent(new CustomEvent("subscriptionUpdated", { detail: { tier: selectedPlan } }));
                  window.dispatchEvent(new CustomEvent("accountProfilesUpdated"));
                  toast.success(`Welcome to Tradinglekha ${selectedPlan.toUpperCase()}!`);
                  setPaymentCheckState("idle");
                  setPaymentReceipt({
                    plan: selectedPlan,
                    paymentId: statusData.paymentId,
                    orderId,
                  });
                  return;
                }
                setPaymentFailureInfo({
                  orderId,
                  reason: statusData?.reason || "Payment was not completed before closing checkout.",
                });
                setPaymentCheckState("failed");
              } catch {
                setPaymentFailureInfo({
                  orderId,
                  reason: "Could not confirm payment completion.",
                });
                setPaymentCheckState("failed");
              }
            },
          },
        };

        const rzp = new (window as any).Razorpay(options);
        rzp.on("payment.failed", function (resp: any) {
          paymentHandledRef.current = true;
          const reason = resp.error?.description || "Payment failed. Please try another method.";
          toast.error(reason);
          setIsProcessing(false);
          setPaymentFailureInfo({ orderId, reason });
          setPaymentCheckState("failed");
        });
        rzp.open();
      } else {
        // Safe Developer Sandbox Mode (for development / unconfigured keys)
        // Automatically creates a verified transaction to allow seamless end-to-end testing
        const mockPaymentId = `pay_sandbox_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        const mockSignature = `sig_sandbox_${Date.now()}_${Math.random().toString(36).substring(2, 10)}`;

        const verifyRes = await fetch("/api/payments/razorpay/verify-signature", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            razorpay_order_id: orderId,
            razorpay_payment_id: mockPaymentId,
            razorpay_signature: mockSignature,
            plan: selectedPlan,
          }),
        });

        const verifyData = await verifyRes.json();
        if (!verifyRes.ok || !verifyData.success) {
          throw new Error(verifyData.error || "Sandbox verification failed");
        }

        localStorage.setItem("tradinglekha_tier", selectedPlan);
        window.dispatchEvent(new CustomEvent("subscriptionUpdated", { detail: { tier: selectedPlan } }));
        window.dispatchEvent(new CustomEvent("accountProfilesUpdated"));

        toast.success(`[Sandbox Verified] Upgraded to Tradinglekha ${selectedPlan.toUpperCase()}!`);
        setIsProcessing(false);
        setPaymentReceipt({
          plan: selectedPlan,
          paymentId: mockPaymentId,
          orderId,
        });
      }
    } catch (err: any) {
      console.error("Payment initiation error:", err);
      toast.error(err.message || "An unexpected error occurred. Please try again.");
      setIsProcessing(false);
    }
  };

  if (!isMounted) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="animate-spin text-muted-foreground w-8 h-8" />
      </div>
    );
  }

  return (
    <div 
      data-lenis-prevent="true"
      className="min-h-screen w-full bg-[#FDFCF8] dark:bg-[#09090B] text-foreground flex flex-col font-sans selection:bg-emerald-500/30 overflow-x-clip"
    >
      {/* Official Razorpay Checkout Script */}
      <Script 
        src="https://checkout.razorpay.com/v1/checkout.js" 
        strategy="lazyOnload" 
      />

      {/* In-Place Slide-Out Legal Drawer */}
      <LegalDrawer 
        isOpen={legalDrawerOpen}
        onClose={() => setLegalDrawerOpen(false)}
        initialTab={legalTab}
        onAccept={() => {
          setAgreeTerms(true);
          setTermsError(false);
        }}
      />

      {/* Checking Payment Status Overlay (shown right after Razorpay modal closes) */}
      {paymentCheckState === "checking" && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-2xl text-center space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center">
              <Loader2 className="w-7 h-7 animate-spin" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-lg sm:text-xl font-bold text-foreground">
                Checking if payment succeeded...
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Verifying transaction status with Razorpay. Please wait a moment.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Payment Failed Screen (with Go Back -> /pricing) */}
      {paymentCheckState === "failed" && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-2xl text-center space-y-5 animate-in fade-in zoom-in-95 duration-200">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-destructive/15 border border-destructive/30 text-destructive flex items-center justify-center">
              <XCircle className="w-8 h-8" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-xl font-bold text-foreground">
                Payment Failed
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                {paymentFailureInfo?.reason || "Your payment could not be completed."}
              </p>
            </div>
            {paymentFailureInfo?.orderId && (
              <div className="rounded-xl border border-border bg-secondary/40 p-3 text-left text-xs font-mono">
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">Order ID</span>
                  <span className="text-foreground font-semibold truncate">{paymentFailureInfo.orderId}</span>
                </div>
              </div>
            )}
            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <Link
                href="/pricing"
                className="flex-1 py-2.5 px-4 rounded-xl bg-foreground hover:opacity-90 text-background text-xs font-bold transition-opacity text-center"
              >
                Go Back to Pricing
              </Link>
              <button
                type="button"
                onClick={() => {
                  setPaymentCheckState("idle");
                  setPaymentFailureInfo(null);
                }}
                className="py-2.5 px-4 rounded-xl border border-border bg-secondary hover:bg-secondary/80 text-foreground text-xs font-semibold transition-colors cursor-pointer"
              >
                Try Again
              </button>
            </div>
          </div>
        </div>
      )}

      {/* In-Place Payment Confirmed Overlay Card (keeps everything on the same page) */}
      {paymentReceipt && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-2xl text-center space-y-5 animate-in fade-in zoom-in-95 duration-200">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-xl font-bold text-foreground">
                Payment Verified &amp; Activated
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Your <span className="font-bold text-foreground uppercase">{paymentReceipt.plan}</span> plan is now active.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-secondary/40 p-3 text-left text-xs font-mono space-y-1.5">
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">Payment ID</span>
                <span className="text-foreground font-semibold truncate">{paymentReceipt.paymentId}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">Order ID</span>
                <span className="text-foreground font-semibold truncate">{paymentReceipt.orderId}</span>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <Link
                href="/dashboard"
                className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold transition-colors text-center"
              >
                Go to Dashboard
              </Link>
              <button
                type="button"
                onClick={() => setPaymentReceipt(null)}
                className="py-2.5 px-4 rounded-xl border border-border bg-secondary hover:bg-secondary/80 text-foreground text-xs font-semibold transition-colors cursor-pointer"
              >
                Stay on Page
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fixed Top Checkout Header (content scrolls cleanly underneath) */}
      <header className="h-16 px-4 sm:px-10 flex items-center justify-between border-b border-border/60 bg-background/95 backdrop-blur-md fixed top-0 left-0 right-0 z-40">
        <div className="flex items-center gap-3 overflow-hidden">
          <Link
            href="/pricing"
            className="p-2 -ml-2 rounded-lg hover:bg-secondary transition-colors text-muted-foreground hover:text-foreground cursor-pointer"
            aria-label="Back to Pricing"
          >
            <ArrowLeft size={18} />
          </Link>
          <Logo className="h-12 sm:h-14 w-auto -ml-2 object-left object-contain" />
        </div>

        <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <Lock size={13} className="text-emerald-500" />
          <span>256-Bit SSL Encrypted</span>
        </div>
      </header>

      {/* Main Checkout Grid */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 pt-24 pb-8 sm:pt-28 sm:pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Plan Selection & Razorpay Gateway (7 Cols) */}
          <div className="lg:col-span-7 space-y-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground mb-1.5">
                Complete your upgrade
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                Select your plan and pay securely via Razorpay (UPI, Cards, or NetBanking).
              </p>
            </div>

            {/* Single-Line Magnetic Plan Switcher */}
            <div className="grid grid-cols-3 p-1 bg-secondary/80 dark:bg-zinc-900 rounded-xl border border-border relative">
              {[
                { id: "pro-m", label: "Pro Monthly", sub: "₹299 / mo", plan: "pro" as const, cycle: "monthly" as const, disabled: false },
                { id: "pro-y", label: "Pro Yearly", sub: "₹2,499 / yr", plan: "pro" as const, cycle: "yearly" as const, disabled: false },
                { id: "premium", label: "Premium", sub: "Coming Soon", plan: "premium" as const, cycle: "yearly" as const, disabled: true },
              ].map((opt) => {
                const isActive =
                  opt.plan === "premium"
                    ? selectedPlan === "premium"
                    : selectedPlan === "pro" && billingCycle === opt.cycle;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={opt.disabled}
                    onClick={() => {
                      if (opt.disabled) return;
                      setSelectedPlan(opt.plan);
                      setBillingCycle(opt.cycle);
                      router.replace(`?plan=${opt.plan}&cycle=${opt.cycle}`, { scroll: false });
                    }}
                    className={`relative z-10 py-2.5 px-3 rounded-lg text-xs font-semibold transition-colors flex flex-col items-center justify-center select-none ${
                      opt.disabled
                        ? "opacity-50 cursor-not-allowed text-muted-foreground"
                        : isActive
                        ? "text-foreground cursor-pointer"
                        : "text-muted-foreground hover:text-foreground cursor-pointer"
                    }`}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="magnetic-checkout-plan-pill"
                        className="absolute inset-0 bg-card rounded-lg shadow-xs border border-border"
                        transition={{ type: "spring", stiffness: 500, damping: 36 }}
                      />
                    )}
                    <span className="relative z-20">{opt.label}</span>
                    <span className="relative z-20 text-[11px] font-mono text-muted-foreground mt-0.5">
                      {opt.sub}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Payment Method Container */}
            <div className="bg-card rounded-2xl border border-border p-6 space-y-5 shadow-xs">
              <div className="flex items-center justify-between border-b border-border/60 pb-4">
                <div className="flex items-center gap-2.5">
                  <CreditCard size={18} className="text-foreground" />
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">Razorpay Secure Checkout</h3>
                    <p className="text-xs text-muted-foreground">UPI, Credit/Debit Cards, NetBanking &amp; Wallets</p>
                  </div>
                </div>
                <span className="text-[11px] font-mono text-muted-foreground">
                  RBI Compliant
                </span>
              </div>

              {/* Terms and Conditions Checkbox */}
              <div className={`p-4 rounded-xl border transition-all ${
                termsError 
                  ? "border-red-500/50 bg-red-500/5 dark:bg-red-950/20" 
                  : "border-border/80 bg-secondary/20"
              }`}>
                <label className="flex items-start gap-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={agreeTerms}
                    onChange={(e) => {
                      setAgreeTerms(e.target.checked);
                      if (e.target.checked) setTermsError(false);
                    }}
                    className="mt-0.5 w-4 h-4 rounded border-border text-foreground accent-foreground cursor-pointer"
                  />
                  <div className="text-xs text-muted-foreground leading-relaxed">
                    <span>I agree to the </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        handleOpenLegal("terms");
                      }}
                      className="text-foreground font-semibold underline underline-offset-2 hover:opacity-80 transition-opacity cursor-pointer"
                    >
                      Terms of Service
                    </button>
                    <span> and the </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        handleOpenLegal("refund");
                      }}
                      className="text-foreground font-semibold underline underline-offset-2 hover:opacity-80 transition-opacity cursor-pointer"
                    >
                      Cancellation &amp; No-Refund Policy
                    </button>
                    <span>. All purchases are final; you can cancel auto-renewal anytime in Settings.</span>
                  </div>
                </label>
              </div>

              {/* Razorpay CTA Button */}
              <button
                type="button"
                onClick={() => handleRazorpayCheckout(false)}
                disabled={isProcessing}
                className="w-full py-3.5 rounded-xl bg-foreground hover:opacity-90 active:scale-[0.99] text-background font-semibold text-sm transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Connecting to Razorpay...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck size={16} />
                    <span>Pay ₹{price.toLocaleString("en-IN")} Securely via Razorpay</span>
                  </>
                )}
              </button>

              <div className="flex items-center justify-center gap-5 text-[11px] text-muted-foreground font-mono">
                <span className="flex items-center gap-1.5">
                  <Lock size={12} />
                  PCI-DSS Certified
                </span>
                <span>·</span>
                <span className="flex items-center gap-1.5">
                  <RotateCcw size={12} />
                  Cancel Anytime
                </span>
              </div>
            </div>
          </div>

          {/* Right Column: Order Summary (5 Cols) */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-card rounded-2xl border border-border p-6 shadow-xs space-y-5">
              <div className="flex items-center justify-between border-b border-border/60 pb-4">
                <h3 className="text-sm font-semibold text-foreground">Order Summary</h3>
                <span className="text-[11px] font-mono text-muted-foreground">INR</span>
              </div>

              {/* Item Details with In-Place Rolling Text & Price */}
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-semibold text-base text-foreground overflow-hidden">
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.span
                        key={checkoutPlanTitle}
                        initial={{ y: "100%", opacity: 0 }}
                        animate={{ y: "0%", opacity: 1 }}
                        exit={{ y: "-100%", opacity: 0 }}
                        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                        className="inline-block"
                      >
                        {checkoutPlanTitle}
                      </motion.span>
                    </AnimatePresence>
                  </div>
                  <div className="text-xs text-muted-foreground overflow-hidden">
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.span
                        key={billingCycleText}
                        initial={{ y: "100%", opacity: 0 }}
                        animate={{ y: "0%", opacity: 1 }}
                        exit={{ y: "-100%", opacity: 0 }}
                        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                        className="inline-block"
                      >
                        {billingCycleText}
                      </motion.span>
                    </AnimatePresence>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-semibold text-2xl font-mono text-foreground overflow-hidden">
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.span
                        key={price}
                        initial={{ y: "100%", opacity: 0 }}
                        animate={{ y: "0%", opacity: 1 }}
                        exit={{ y: "-100%", opacity: 0 }}
                        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                        className="inline-block"
                      >
                        ₹{price.toLocaleString("en-IN")}
                      </motion.span>
                    </AnimatePresence>
                  </div>
                  <div className="text-[10px] text-muted-foreground">Taxes inclusive</div>
                </div>
              </div>

              {/* Price Breakdown */}
              <div className="space-y-2.5 pt-4 border-t border-border/60 text-xs">
                <div className="flex justify-between text-muted-foreground">
                  <span>Subtotal</span>
                  <span className="font-mono font-medium text-foreground">₹{basePrice.toLocaleString("en-IN")}</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Processing Fee</span>
                  <span className="font-mono font-medium text-foreground">₹0</span>
                </div>
                {appliedPromo && discountInr > 0 && (
                  <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-medium">
                    <span>
                      Promo ({appliedPromo.code} ·{" "}
                      {appliedPromo.discountType === "amount"
                        ? `₹${Number(appliedPromo.discountAmountInr || 0).toLocaleString("en-IN")} off`
                        : `${appliedPromo.discountPercent}% off`}
                      )
                    </span>
                    <span className="font-mono">-₹{discountInr.toLocaleString("en-IN")}</span>
                  </div>
                )}
              </div>

              {/* Promo Code Input in Order Summary */}
              <div className="pt-3 border-t border-border/60 space-y-2">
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
                    placeholder="Promo code"
                    className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-secondary/40 border border-border text-xs font-mono uppercase text-foreground outline-none focus:border-primary"
                  />
                  {appliedPromo ? (
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedPromo(null);
                        setPromoInput("");
                        setPromoError("");
                      }}
                      className="px-3 py-2 rounded-xl bg-secondary text-xs font-semibold text-foreground cursor-pointer"
                    >
                      Remove
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleApplyPromo}
                      disabled={validatingPromo || !promoInput.trim()}
                      className="px-3.5 py-2 rounded-xl bg-foreground text-background text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                      {validatingPromo ? "..." : "Apply"}
                    </button>
                  )}
                </div>
                {promoError && <p className="text-[11px] text-rose-500">{promoError}</p>}
                {appliedPromo && (
                  <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                    {appliedPromo.code} applied ·{" "}
                    {appliedPromo.discountType === "amount"
                      ? `₹${Number(appliedPromo.discountAmountInr || 0).toLocaleString("en-IN")} off`
                      : `${appliedPromo.discountPercent}% off`}{" "}
                    (-₹{discountInr.toLocaleString("en-IN")})
                  </p>
                )}
              </div>

              <div className="space-y-2.5 pt-3 border-t border-border/60 text-xs">
                <div className="flex justify-between font-semibold text-sm text-foreground">
                  <span>Total Due Today</span>
                  <span className="font-mono text-lg overflow-hidden inline-flex">
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.span
                        key={price}
                        initial={{ y: "100%", opacity: 0 }}
                        animate={{ y: "0%", opacity: 1 }}
                        exit={{ y: "-100%", opacity: 0 }}
                        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                        className="inline-block"
                      >
                        ₹{price.toLocaleString("en-IN")}
                      </motion.span>
                    </AnimatePresence>
                  </span>
                </div>
              </div>

              {/* Activated Immediately */}
              <div className="pt-4 border-t border-border/60 space-y-2.5">
                <h4 className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                  Included in plan
                </h4>
                <ul className="space-y-2 text-xs text-foreground/90">
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>
                      {selectedPlan === "premium"
                        ? "3 Isolated Trading Profiles"
                        : "2 Isolated Trading Profiles"}
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>
                      {selectedPlan === "premium"
                        ? "AI Vision Screenshot Scans (Coming Soon — Unlimited*)"
                        : "AI Vision Screenshot Scans (Coming Soon — 100/mo)"}
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>
                      {selectedPlan === "premium"
                        ? "Lifetime Trade History (Never Pruned)"
                        : "2-Year Trade History Retention"}
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>Full Discipline Tracker, Risk Calculator &amp; Psychology Tracker</span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="text-center text-xs text-muted-foreground">
              Questions?{" "}
              <Link href="/contact" className="text-foreground font-semibold hover:underline">
                Contact billing support
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
