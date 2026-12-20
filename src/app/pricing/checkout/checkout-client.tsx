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
  Building,
  Crown
} from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { toast } from "sonner";
import { LegalDrawer } from "@/components/legal-drawer";
import { ProDiamondIcon, PremiumDiamondIcon } from "@/components/plan-identifier";
import { DEFAULT_PRICING_CONFIG } from "@/lib/pricing-defaults";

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

  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">(() => {
    const p = searchParams.get("plan")?.toLowerCase();
    const c = searchParams.get("cycle")?.toLowerCase();
    if (p === "premium" || p === "yearly" || p === "pro_yearly" || c === "yearly") return "yearly";
    return "monthly";
  });
  const [displayCurrency, setDisplayCurrency] = useState<"INR" | "USD">(() => {
    const curr = searchParams.get("currency")?.toUpperCase();
    if (curr === "USD" || curr === "INR") return curr;
    return "USD";
  });

  useEffect(() => {
    setIsMounted(true);

    // Guarantee native window scrolling is enabled and not trapped
    if (typeof document !== "undefined") {
      document.body.style.overflow = "auto";
      document.documentElement.style.overflow = "auto";
    }

    const initialPlan = searchParams.get("plan")?.toLowerCase();
    const initialCycle = searchParams.get("cycle")?.toLowerCase();
    const initialCurr = searchParams.get("currency")?.toUpperCase();
    if (initialCurr === "USD" || initialCurr === "INR") {
      setDisplayCurrency(initialCurr);
    } else {
      try {
        const saved = localStorage.getItem("tradinglekha_pricing_currency")?.toUpperCase();
        setDisplayCurrency(saved === "INR" ? "INR" : "USD");
      } catch {
        setDisplayCurrency("USD");
      }
    }
    if (initialPlan === "premium" || initialPlan === "yearly") {
      setSelectedPlan("premium");
      setBillingCycle("yearly");
    } else {
      setSelectedPlan("pro");
      setBillingCycle(initialPlan === "pro_yearly" || initialCycle === "yearly" ? "yearly" : "monthly");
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
    isPremiumBlocked
      ? 0
      : billingCycle === "yearly"
      ? DEFAULT_PRICING_CONFIG.proYearly.inrAmount
      : DEFAULT_PRICING_CONFIG.proMonthly.inrAmount;
  const basePriceUsd =
    isPremiumBlocked
      ? 0
      : billingCycle === "yearly"
      ? DEFAULT_PRICING_CONFIG.proYearly.usdAmount
      : DEFAULT_PRICING_CONFIG.proMonthly.usdAmount;
  const discountInr =
    appliedPromo && basePrice > 0
      ? appliedPromo.discountType === "amount"
        ? Math.min(basePrice, Math.max(0, Math.round(appliedPromo.discountAmountInr || 0)))
        : Math.round((basePrice * appliedPromo.discountPercent) / 100)
      : 0;
  const discountUsd =
    appliedPromo && basePriceUsd > 0 && basePrice > 0
      ? appliedPromo.discountType === "amount"
        ? Number(((discountInr / basePrice) * basePriceUsd).toFixed(2))
        : Number(((basePriceUsd * appliedPromo.discountPercent) / 100).toFixed(2))
      : 0;
  const price = isPremiumBlocked ? 0 : Math.max(1, basePrice - discountInr);
  const priceUsd = isPremiumBlocked
    ? 0
    : Math.max(0.5, Number((basePriceUsd - discountUsd).toFixed(2)));
  const fmtAmount = (inrVal: number, usdVal: number) =>
    displayCurrency === "USD"
      ? `$${usdVal.toFixed(2)}`
      : `₹${inrVal.toLocaleString("en-IN")}`;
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

  const ensureRazorpayLoaded = (): Promise<boolean> => {
    if (typeof window === "undefined") return Promise.resolve(false);
    if ((window as any).Razorpay) return Promise.resolve(true);

    return new Promise((resolve) => {
      const existing = document.querySelector<HTMLScriptElement>(
        'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
      );
      const timeout = setTimeout(() => resolve(Boolean((window as any).Razorpay)), 10000);

      const onDone = () => {
        clearTimeout(timeout);
        resolve(Boolean((window as any).Razorpay));
      };

      if (existing) {
        existing.addEventListener("load", onDone, { once: true });
        existing.addEventListener("error", () => {
          clearTimeout(timeout);
          resolve(false);
        }, { once: true });
        return;
      }

      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      script.onload = onDone;
      script.onerror = () => {
        clearTimeout(timeout);
        resolve(false);
      };
      document.head.appendChild(script);
    });
  };

  const handleRazorpayCheckout = async (skipTermsCheck: boolean = false) => {
    if (!agreeTerms && !skipTermsCheck) {
      setTermsError(true);
      toast.error("Please agree to the Terms of Service & Cancellation & No-Refund Policy to proceed.");
      return;
    }

    setTermsError(false);
    setIsProcessing(true);

    try {
      // 1. Create Razorpay subscription on server (enables UPI Autopay & Card Recurring mandates)
      const res = await fetch("/api/payments/razorpay/create-subscription", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plan: selectedPlan,
          billingCycle: billingCycle,
          currency: displayCurrency,
          promoCode: appliedPromo?.code || undefined,
        }),
      });

      const orderData = await res.json();
      if (!res.ok || !orderData.success) {
        throw new Error(orderData.error || "Unable to initiate Razorpay subscription");
      }

      const { subscriptionId, orderId, amount, currency, razorpayKeyId, isConfigured } = orderData;
      const trackingId = subscriptionId || orderId;
      const isLiveOrTestConfigured =
        Boolean(isConfigured) && !String(razorpayKeyId || "").includes("placeholder");

      // 2. If Razorpay credentials are configured, ensure Razorpay Checkout JS is loaded
      // and never fall back to sandbox signatures against live/test keys.
      if (isLiveOrTestConfigured) {
        const sdkReady = await ensureRazorpayLoaded();
        if (!sdkReady || !(window as any).Razorpay) {
          throw new Error(
            "Unable to load Razorpay Checkout. Please disable any ad or script blocker, refresh the page, and try again."
          );
        }

        paymentHandledRef.current = false;
        setPaymentCheckState("idle");
        setPaymentFailureInfo(null);
        const options = {
          key: razorpayKeyId,
          ...(subscriptionId ? { subscription_id: subscriptionId } : { order_id: orderId, amount, currency: currency || "INR" }),
          name: "Tradinglekha",
          description: `Tradinglekha ${selectedPlan.toUpperCase()} (${billingCycle === "yearly" ? "Yearly Autopay" : "Monthly Autopay"})`,
          image: "/icon.png",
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
                  razorpay_subscription_id: response.razorpay_subscription_id || subscriptionId,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                  plan: selectedPlan,
                  billingCycle,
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
              localStorage.removeItem("tradinglekha_profiles_synced_at");
              window.dispatchEvent(new CustomEvent("subscriptionUpdated", { detail: { tier: selectedPlan } }));
              window.dispatchEvent(new CustomEvent("accountProfilesUpdated"));

              toast.success(`Welcome to Tradinglekha ${selectedPlan.toUpperCase()}!`);
              setIsProcessing(false);
              setPaymentCheckState("idle");
              setPaymentReceipt({
                plan: selectedPlan,
                paymentId: response.razorpay_payment_id,
                orderId: response.razorpay_order_id || trackingId,
              });
            } catch (vErr: any) {
              console.error("Verification error:", vErr);
              // Before showing failure, double-check if webhook/server already captured this subscription/order
              try {
                const statusRes = await fetch("/api/payments/razorpay/order-status", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    orderId: trackingId,
                    subscriptionId,
                    plan: selectedPlan,
                    promoCode: appliedPromo?.code || undefined,
                    discountInr,
                  }),
                });
                const statusData = await statusRes.json().catch(() => null);
                if (statusRes.ok && statusData?.status === "captured") {
                  localStorage.setItem("tradinglekha_tier", selectedPlan);
                  localStorage.removeItem("tradinglekha_profiles_synced_at");
                  window.dispatchEvent(new CustomEvent("subscriptionUpdated", { detail: { tier: selectedPlan } }));
                  window.dispatchEvent(new CustomEvent("accountProfilesUpdated"));
                  toast.success(`Welcome to Tradinglekha ${selectedPlan.toUpperCase()}!`);
                  setIsProcessing(false);
                  setPaymentCheckState("idle");
                  setPaymentReceipt({
                    plan: selectedPlan,
                    paymentId: statusData.paymentId || response.razorpay_payment_id,
                    orderId: response.razorpay_order_id || trackingId,
                  });
                  return;
                }
              } catch {
                // Fall through to failure screen if fallback status check also fails
              }
              toast.error(vErr.message || "Payment verification failed");
              setIsProcessing(false);
              setPaymentFailureInfo({
                orderId: response.razorpay_order_id || trackingId,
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
                    orderId: trackingId,
                    subscriptionId,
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
                    orderId: trackingId,
                  });
                  return;
                }
                setPaymentFailureInfo({
                  orderId: trackingId,
                  reason: statusData?.reason || "Payment was not completed before closing checkout.",
                });
                setPaymentCheckState("failed");
              } catch {
                setPaymentFailureInfo({
                  orderId: trackingId,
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
          setPaymentFailureInfo({ orderId: trackingId, reason });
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
        localStorage.removeItem("tradinglekha_profiles_synced_at");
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
        strategy="afterInteractive" 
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

      {/* Main Checkout Layout (Focused Single-Column: Selected Plan + Order Summary Above + Razorpay CTA) */}
      <main className="flex-1 max-w-xl w-full mx-auto px-4 sm:px-6 pt-24 pb-10 sm:pt-28 sm:pb-14 space-y-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Complete your upgrade
            </h1>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs ${
                selectedPlan === "premium"
                  ? "bg-amber-400/20 text-amber-500 dark:text-amber-300 border border-amber-400/40 font-extrabold"
                  : "bg-[#1E56F0] text-white font-bold"
              }`}
            >
              {selectedPlan === "premium" ? (
                <PremiumDiamondIcon className="w-4 h-4 shrink-0" />
              ) : (
                <ProDiamondIcon className="w-4 h-4 shrink-0" />
              )}
              <span>{checkoutPlanTitle}</span>
            </span>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            Review your order summary below and pay securely via Razorpay.
          </p>
        </div>

        {/* Order Summary Card (Above Payment CTA) */}
        <div className="bg-card rounded-2xl border border-border p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-border/60 pb-3.5">
            <h2 className="text-sm font-semibold text-foreground">Order Summary</h2>
            <span className="text-[11px] font-mono text-muted-foreground">{displayCurrency}</span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div
                className={`text-base sm:text-lg font-bold inline-flex items-center gap-1.5 ${
                  selectedPlan === "premium"
                    ? "text-amber-400"
                    : "text-[#1E56F0] dark:text-blue-400"
                }`}
              >
                {selectedPlan === "premium" ? (
                  <PremiumDiamondIcon className="w-4 h-4 shrink-0" />
                ) : (
                  <ProDiamondIcon className="w-4 h-4 shrink-0" />
                )}
                <span>{checkoutPlanTitle}</span>
              </div>
              <div className="text-xs text-muted-foreground mt-0.5">{billingCycleText}</div>
            </div>
            <div className="text-right shrink-0">
              <div className="font-semibold text-2xl font-mono text-foreground">
                {fmtAmount(price, priceUsd)}
              </div>
              <div className="text-[10px] text-muted-foreground">Taxes inclusive</div>
            </div>
          </div>

          {/* Price Breakdown */}
          <div className="space-y-2 pt-3.5 border-t border-border/60 text-xs">
            <div className="flex justify-between text-muted-foreground">
              <span>Subtotal</span>
              <span className="font-mono font-medium text-foreground">{fmtAmount(basePrice, basePriceUsd)}</span>
            </div>
            <div className="flex justify-between text-muted-foreground">
              <span>Processing Fee</span>
              <span className="font-mono font-medium text-foreground">{displayCurrency === "USD" ? "$0.00" : "₹0"}</span>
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
                <span className="font-mono">-{fmtAmount(discountInr, discountUsd)}</span>
              </div>
            )}
          </div>

          {/* Promo Code Input */}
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

          <div className="pt-3 border-t border-border/60 flex justify-between items-baseline font-semibold text-sm text-foreground">
            <span>Total Due Today</span>
            <span className="font-mono text-xl">{fmtAmount(price, priceUsd)}</span>
          </div>
        </div>

        {/* Razorpay Payment Card */}
        <div className="bg-card rounded-2xl border border-border p-5 sm:p-6 space-y-4 shadow-xs">
          <div className="flex items-center justify-between border-b border-border/60 pb-3.5">
            <div className="flex items-center gap-2.5">
              <CreditCard size={18} className="text-foreground" />
              <div>
                <h3 className="text-sm font-semibold text-foreground">Razorpay Secure Checkout</h3>
                <p className="text-xs text-muted-foreground">UPI, Credit/Debit Cards, NetBanking &amp; Wallets</p>
              </div>
            </div>
            <span className="text-[11px] font-mono text-muted-foreground">RBI Compliant</span>
          </div>

          {/* Terms and Conditions Checkbox */}
          <div
            className={`p-3.5 rounded-xl border transition-all ${
              termsError
                ? "border-red-500/50 bg-red-500/5 dark:bg-red-950/20"
                : "border-border/80 bg-secondary/20"
            }`}
          >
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
                <span>Pay {fmtAmount(price, priceUsd)} Securely via Razorpay</span>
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

        <div className="text-center text-xs text-muted-foreground">
          Questions?{" "}
          <Link href="/contact" className="text-foreground font-semibold hover:underline">
            Contact billing support
          </Link>
        </div>
      </main>
    </div>
  );
}
