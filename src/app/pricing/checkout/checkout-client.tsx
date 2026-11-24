"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import Script from "next/script";
import { motion, AnimatePresence } from "framer-motion";
import { 
  CheckCircle2, 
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

  useEffect(() => {
    setIsMounted(true);

    // Guarantee native window scrolling is enabled and not trapped
    if (typeof document !== "undefined") {
      document.body.style.overflow = "auto";
      document.documentElement.style.overflow = "auto";
    }

    const initialPlan = searchParams.get("plan")?.toLowerCase();
    if (initialPlan === "premium" || initialPlan === "yearly") {
      setSelectedPlan("premium");
    } else {
      setSelectedPlan("pro");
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

  const basePrice = selectedPlan === "pro" ? 199 : 1499;
  const price = basePrice;
  const billingCycleText = selectedPlan === "pro" ? "Billed monthly" : "Billed yearly (Save 37%)";

  const handleOpenLegal = (tab: "terms" | "refund") => {
    setLegalTab(tab);
    setLegalDrawerOpen(true);
  };

  // Auto-open Razorpay if redirected from checkout modal with autoOpen=true
  useEffect(() => {
    if (!isMounted) return;
    const autoOpen = searchParams.get("autoOpen");
    if (autoOpen === "true" || autoOpen === "1") {
      setAgreeTerms(true);
      const timer = setTimeout(() => {
        handleRazorpayCheckout(true);
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [isMounted, searchParams]);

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
          billingCycle: selectedPlan === "premium" ? "yearly" : "monthly",
          coupon: appliedCoupon,
        }),
      });

      const orderData = await res.json();
      if (!res.ok || !orderData.success) {
        throw new Error(orderData.error || "Unable to initiate payment order");
      }

      const { orderId, amount, currency, razorpayKeyId, isConfigured } = orderData;

      // 2. If Razorpay client library is available and keys are configured, open Razorpay Standard Modal
      if (typeof window !== "undefined" && (window as any).Razorpay && isConfigured && !razorpayKeyId.includes("placeholder")) {
        const options = {
          key: razorpayKeyId,
          amount: amount,
          currency: currency || "INR",
          name: "Tradinglekha",
          description: `Upgrade to Tradinglekha ${selectedPlan.toUpperCase()}`,
          image: "/icon.png",
          order_id: orderId,
          prefill: {
            name: orderData.user?.name || user?.fullName || "",
            email: orderData.user?.email || user?.email || "",
            contact: orderData.user?.phone || user?.phoneNumber || "",
          },
          theme: {
            color: "#10B981", // Emerald 500
          },
          handler: async function (response: any) {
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
              router.push(`/pricing/success?plan=${selectedPlan}&paymentId=${response.razorpay_payment_id}`);
            } catch (vErr: any) {
              console.error("Verification error:", vErr);
              toast.error(vErr.message || "Payment verification failed");
              setIsProcessing(false);
            }
          },
          modal: {
            ondismiss: function () {
              setIsProcessing(false);
            },
          },
        };

        const rzp = new (window as any).Razorpay(options);
        rzp.on("payment.failed", function (resp: any) {
          toast.error(resp.error?.description || "Payment failed. Please try another method.");
          setIsProcessing(false);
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
        router.push(`/pricing/success?plan=${selectedPlan}&paymentId=${mockPaymentId}`);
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
      className="min-h-screen w-full bg-[#FDFCF8] dark:bg-[#09090B] text-foreground flex flex-col font-sans selection:bg-emerald-500/30 overflow-x-hidden overflow-y-visible"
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

      {/* Clean Institutional Header */}
      <header className="h-20 px-6 sm:px-10 flex items-center justify-between border-b border-border/60 bg-background/80 backdrop-blur-md sticky top-0 z-40">
        <div className="flex items-center gap-4">
          <Link
            href="/pricing"
            className="p-2 -ml-2 rounded-xl hover:bg-secondary transition-colors text-muted-foreground hover:text-foreground cursor-pointer"
            aria-label="Back to Pricing"
          >
            <ArrowLeft size={18} />
          </Link>
          <Logo className="h-8 w-auto" />
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground bg-secondary/80 px-3.5 py-1.5 rounded-full border border-border/80">
          <Lock size={13} className="text-emerald-500" />
          <span>256-Bit SSL Encrypted Checkout</span>
        </div>
      </header>

      {/* Main Checkout Grid */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Column: Plan Selection & Razorpay Gateway (7 Cols) */}
          <div className="lg:col-span-7 space-y-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground mb-2">
                Complete your upgrade
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                Choose your billing frequency and pay securely with Razorpay via UPI, Cards, or NetBanking.
              </p>
            </div>

            {/* Magnetic Plan Frequency Switcher */}
            <div className="relative p-1.5 bg-secondary/80 dark:bg-zinc-900/90 rounded-2xl border border-border flex items-center shadow-inner">
              {/* Option 1: Pro Monthly */}
              <button
                type="button"
                onClick={() => {
                  setSelectedPlan("pro");
                  router.replace("?plan=pro", { scroll: false });
                }}
                className={`relative z-10 flex-1 py-3 px-4 rounded-xl text-xs sm:text-sm font-bold transition-colors duration-200 flex flex-col items-center justify-center cursor-pointer select-none ${
                  selectedPlan === "pro"
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {selectedPlan === "pro" && (
                  <motion.div
                    layoutId="magnetic-checkout-plan-pill"
                    className="absolute inset-0 bg-card rounded-xl shadow-xs border border-border"
                    transition={{
                      type: "spring",
                      stiffness: 500,
                      damping: 38,
                    }}
                  />
                )}
                <span className="relative z-20">Pro Monthly</span>
                <span className="relative z-20 text-[11px] font-mono text-muted-foreground mt-0.5">₹199 / mo</span>
              </button>

              {/* Option 2: Premium Yearly */}
              <button
                type="button"
                onClick={() => {
                  setSelectedPlan("premium");
                  router.replace("?plan=premium", { scroll: false });
                }}
                className={`relative z-10 flex-1 py-3 px-4 rounded-xl text-xs sm:text-sm font-bold transition-colors duration-200 flex flex-col items-center justify-center cursor-pointer select-none ${
                  selectedPlan === "premium"
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {selectedPlan === "premium" && (
                  <motion.div
                    layoutId="magnetic-checkout-plan-pill"
                    className="absolute inset-0 bg-card rounded-xl shadow-xs border border-border"
                    transition={{
                      type: "spring",
                      stiffness: 500,
                      damping: 38,
                    }}
                  />
                )}
                <div className="relative z-20 flex items-center gap-1.5">
                  <span>Premium Yearly</span>
                  <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 font-mono tracking-tight shadow-xs">
                    SAVE 37%
                  </span>
                </div>
                <span className="relative z-20 text-[11px] font-mono text-muted-foreground mt-0.5">₹1,499 / yr</span>
              </button>
            </div>

            {/* Payment Method Container */}
            <div className="bg-card rounded-2xl border border-border p-6 space-y-5 shadow-xs">
              <div className="flex items-center justify-between border-b border-border/60 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-500/20">
                    <CreditCard size={18} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-foreground">Razorpay Secure Checkout</h3>
                    <p className="text-xs text-muted-foreground">UPI, Credit/Debit Cards, NetBanking &amp; Wallets</p>
                  </div>
                </div>

                <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                  RBI Compliant
                </span>
              </div>

              {/* Supported Instruments Badges */}
              <div className="p-4 rounded-xl bg-secondary/30 border border-border/60 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-xs font-semibold text-foreground">
                    Instant Gateway Activation
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="px-2 py-1 rounded bg-card text-[10px] font-bold border border-border text-foreground">
                    UPI / GPay / PhonePe
                  </span>
                  <span className="px-2 py-1 rounded bg-card text-[10px] font-bold border border-border text-foreground">
                    Visa
                  </span>
                  <span className="px-2 py-1 rounded bg-card text-[10px] font-bold border border-border text-foreground">
                    Mastercard
                  </span>
                  <span className="px-2 py-1 rounded bg-card text-[10px] font-bold border border-border text-foreground">
                    RuPay
                  </span>
                  <span className="px-2 py-1 rounded bg-card text-[10px] font-bold border border-border text-foreground">
                    NetBanking
                  </span>
                </div>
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
                    className="mt-0.5 w-4 h-4 rounded border-border text-emerald-600 focus:ring-emerald-500 accent-emerald-500 cursor-pointer"
                  />
                  <div className="text-xs text-muted-foreground leading-relaxed">
                    <span>I agree to the </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        handleOpenLegal("terms");
                      }}
                      className="text-foreground font-semibold underline underline-offset-2 hover:text-emerald-500 transition-colors cursor-pointer"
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
                      className="text-foreground font-semibold underline underline-offset-2 hover:text-emerald-500 transition-colors cursor-pointer"
                    >
                      Cancellation &amp; No-Refund Policy
                    </button>
                    <span>. I understand all purchases are final and non-refundable; I can cancel auto-renewal anytime in Settings.</span>
                  </div>
                </label>
              </div>

              {/* Razorpay CTA Button */}
              <button
                type="button"
                onClick={() => handleRazorpayCheckout(false)}
                disabled={isProcessing}
                className="w-full py-4 rounded-xl bg-emerald-500 hover:bg-emerald-600 active:scale-[0.99] text-white font-bold text-sm sm:text-base shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Connecting to Razorpay...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck size={18} />
                    <span>Pay ₹{price.toLocaleString()} Securely via Razorpay</span>
                  </>
                )}
              </button>

              <div className="flex items-center justify-center gap-6 text-[11px] text-muted-foreground font-mono">
                <span className="flex items-center gap-1.5">
                  <Lock size={12} className="text-emerald-500" />
                  PCI-DSS Certified
                </span>
                <span>•</span>
                <span className="flex items-center gap-1.5">
                  <RotateCcw size={12} className="text-emerald-500" />
                  1-Click Cancel Anytime
                </span>
              </div>
            </div>

            {/* Strict No-Refund & Cancellation Policy Banner */}
            <div className="p-4 rounded-2xl border border-border/80 bg-card space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                <RotateCcw size={15} className="text-emerald-500" />
                <span>Strict No-Refund &amp; 1-Click Cancellation Policy</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                All subscription payments are final and non-refundable upon payment. You can cancel your subscription anytime directly in Settings to prevent auto-renewal. Paid benefits remain active until the end of your billing cycle.
              </p>
            </div>
          </div>

          {/* Right Column: Order Summary & Feature Breakdown (5 Cols) */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-card rounded-2xl border border-border p-6 shadow-xs space-y-6">
              <div className="flex items-center justify-between border-b border-border/60 pb-4">
                <h3 className="text-base font-bold text-foreground">Order Summary</h3>
                <span className="text-xs font-mono font-bold text-muted-foreground">
                  INR Currency
                </span>
              </div>

              {/* Item Details */}
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-bold text-base text-foreground capitalize">
                    Tradinglekha {selectedPlan}
                  </div>
                  <div className="text-xs text-muted-foreground">{billingCycleText}</div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-2xl font-mono text-foreground">
                    ₹{price.toLocaleString()}
                  </div>
                  <div className="text-[10px] text-muted-foreground">Taxes Inclusive</div>
                </div>
              </div>

              {/* Price Breakdown */}
              <div className="space-y-2.5 pt-4 border-t border-border/60 text-xs">
                <div className="flex justify-between text-muted-foreground">
                  <span>Subtotal</span>
                  <span className="font-mono font-medium text-foreground">₹{basePrice.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Setup &amp; Processing Fee</span>
                  <span className="font-mono font-bold text-emerald-500">₹0 (Free)</span>
                </div>
                <div className="flex justify-between font-bold text-sm text-foreground pt-3 border-t border-border/60">
                  <div>
                    <span>Total Due Today</span>
                    <span className="block text-[10px] font-normal text-muted-foreground">All taxes included</span>
                  </div>
                  <span className="font-mono text-emerald-600 dark:text-emerald-400 text-lg">
                    ₹{price.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* What gets activated immediately */}
              <div className="pt-4 border-t border-border/60 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground font-mono">
                  Activated Immediately
                </h4>
                <ul className="space-y-2.5 text-xs text-foreground/90">
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>
                      {selectedPlan === "premium" 
                        ? "3 Isolated Trading Profiles (Equity, F&O, Forex/Crypto)" 
                        : "2 Isolated Trading Profiles (Primary + Secondary)"}
                    </span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>
                      {selectedPlan === "premium"
                        ? "1,000 AI Vision Screenshot Scans / month"
                        : "150 AI Vision Screenshot Scans / month"}
                    </span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>
                      {selectedPlan === "premium"
                        ? "Permanent Lifetime Data Archive (Never Pruned)"
                        : "2-Year Data History Retention"}
                    </span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>
                      {selectedPlan === "premium"
                        ? "Clean CSV + Indian CA Tax Report PDF Export"
                        : "Clean CSV Trade Logs Export"}
                    </span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>Full Discipline Board with Strict Violation Alerts</span>
                  </li>
                </ul>
              </div>

              {/* Policy Box */}
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs space-y-1">
                <div className="font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                  <ShieldCheck size={14} />
                  <span>Strict No-Refund Policy</span>
                </div>
                <p className="text-muted-foreground text-[11px] leading-relaxed">
                  All purchases are final upon payment. You can cancel anytime in Settings to prevent auto-renewal while retaining access until your period end.
                </p>
              </div>
            </div>

            {/* Need Help Link */}
            <div className="text-center text-xs text-muted-foreground">
              Questions or enterprise inquiries?{" "}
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
