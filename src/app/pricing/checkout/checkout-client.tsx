"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, ArrowLeft, Loader2, ShieldCheck, CreditCard } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { PaymentModal } from "./payment-modal";

export function CheckoutClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [isMounted, setIsMounted] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  
  useEffect(() => {
    setIsMounted(true);
  }, []);

  const planId = searchParams.get("plan") || "pro";
  const currency = searchParams.get("currency") || "USD";
  const cycle = searchParams.get("cycle") || "monthly";

  // Mock pricing logic
  let price = 0;
  if (planId === "pro") {
    price = currency === "USD" ? 39 : 199;
  } else if (planId === "premium") {
    price = currency === "USD" ? 372 : 1799;
  }

  if (!isMounted) return <div className="min-h-screen bg-background flex items-center justify-center"><Loader2 className="animate-spin text-muted-foreground w-8 h-8" /></div>;

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex flex-col">
      <PaymentModal 
        isOpen={showPaymentModal} 
        setIsOpen={setShowPaymentModal} 
        currency={currency} 
        amount={price} 
        planName={planId.toUpperCase()} 
      />

      <header className="h-20 px-8 flex items-center justify-between border-b border-border/40 bg-card/50 backdrop-blur-md sticky top-0 z-40">
        <div className="flex items-center gap-4">
          <Link href="/pricing" className="p-2 rounded-full hover:bg-secondary transition-colors text-muted-foreground hover:text-foreground">
            <ArrowLeft size={20} />
          </Link>
          <Logo className="h-8 w-auto" />
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground bg-secondary px-3 py-1.5 rounded-full">
          <ShieldCheck size={14} className="text-emerald-500" /> Secure Checkout
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-5 gap-8"
        >
          {/* Left Column: Form */}
          <div className="md:col-span-3 space-y-6">
            <div className="flex justify-between items-start">
              <div>
                <h1 className="text-3xl font-bold tracking-tight text-foreground mb-2">Complete your upgrade</h1>
                <p className="text-muted-foreground">Unlock the full power of Tradinglekha and stop bleeding profits.</p>
              </div>
              <div className="bg-muted p-1 rounded-full flex items-center border border-border">
                {(['USD', 'INR'] as const).map((curr) => (
                  <button
                    key={curr}
                    onClick={() => {
                      const params = new URLSearchParams(searchParams.toString());
                      params.set('currency', curr);
                      router.push(`?${params.toString()}`);
                    }}
                    className={`px-3 py-1.5 text-xs font-bold rounded-full transition-all ${
                      currency === curr ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {curr}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-card border border-border/50 rounded-2xl p-6 space-y-6 shadow-sm">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <CreditCard size={18} className="text-sky-500" />
                Payment Method
              </h3>
              
              <div className="space-y-4">
                <div className="p-4 border border-sky-500/30 bg-sky-500/5 rounded-xl flex items-center gap-4 cursor-pointer">
                  <div className="w-5 h-5 rounded-full border-4 border-sky-500 bg-background" />
                  <div className="flex-1">
                    <div className="font-semibold text-foreground">Credit / Debit Card</div>
                    <div className="text-xs text-muted-foreground">Powered securely by {currency === 'USD' ? 'Stripe' : 'Razorpay'}</div>
                  </div>
                  <div className="flex gap-1 opacity-50">
                    <div className="w-8 h-5 bg-zinc-200 dark:bg-zinc-800 rounded flex items-center justify-center text-[8px] font-bold">VISA</div>
                    <div className="w-8 h-5 bg-zinc-200 dark:bg-zinc-800 rounded flex items-center justify-center text-[8px] font-bold">MC</div>
                  </div>
                </div>
              </div>

              <button 
                onClick={() => setShowPaymentModal(true)}
                className="w-full py-4 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-xl shadow-lg shadow-emerald-500/20 transition-all active:scale-[0.98]"
              >
                Pay {currency === 'USD' ? '$' : '₹'}{price.toLocaleString()}
              </button>
              
              <p className="text-[10px] text-center text-muted-foreground">
                By confirming your subscription, you allow Tradinglekha to charge your card for this payment and future payments in accordance with our terms.
              </p>
            </div>
          </div>

          {/* Right Column: Order Summary */}
          <div className="md:col-span-2">
            <div className="bg-gradient-to-br from-sky-900 to-slate-900 rounded-2xl p-6 text-white shadow-xl relative overflow-hidden h-full">
              <div className="absolute -top-20 -right-20 w-40 h-40 bg-sky-500/20 rounded-full blur-3xl" />
              
              <h3 className="text-lg font-bold mb-6 text-white/90">Order Summary</h3>
              
              <div className="flex justify-between items-center mb-4 pb-4 border-b border-white/10">
                <div>
                  <div className="font-bold text-lg capitalize">Tradinglekha {planId}</div>
                  <div className="text-xs text-sky-200/70 capitalize">{cycle} billing</div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-xl">{currency === 'USD' ? '$' : '₹'}{price.toLocaleString()}</div>
                </div>
              </div>
              
              <ul className="space-y-3 mb-8">
                {[
                  "AI Vision Trade Logging",
                  "Multi-Currency Dashboards",
                  "Advanced Playbook System",
                  "Priority Support"
                ].map((feat) => (
                  <li key={feat} className="flex items-start gap-2 text-sm text-sky-100/80">
                    <CheckCircle2 className="w-4 h-4 text-sky-400 mt-0.5 shrink-0" />
                    {feat}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
