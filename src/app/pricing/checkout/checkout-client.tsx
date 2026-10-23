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
    price = currency === "USD" ? 9 : 199;
  } else if (planId === "premium") {
    price = currency === "USD" ? 180 : 1499;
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

            <div className="relative bg-card/80 backdrop-blur-xl border border-white/20 dark:border-zinc-800/80 rounded-3xl p-6 md:p-8 space-y-6 shadow-[0_8px_32px_0_rgba(0,0,0,0.08)] overflow-hidden">
              <div className="absolute -top-24 -left-24 w-48 h-48 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
              <h3 className="text-lg font-bold flex items-center gap-2">
                <CreditCard size={18} className="text-emerald-500" />
                Payment Method
              </h3>
              
              <div className="space-y-4">
                <div className="p-4 border border-emerald-500/30 bg-emerald-500/5 backdrop-blur-md rounded-2xl flex items-center gap-4 cursor-pointer transition-all hover:border-emerald-500/50">
                  <div className="w-5 h-5 rounded-full border-4 border-emerald-500 bg-background shrink-0" />
                  <div className="flex-1">
                    <div className="font-semibold text-foreground">Credit / Debit Card / UPI</div>
                    <div className="text-xs text-muted-foreground">Powered securely by {currency === 'USD' ? 'Stripe' : 'Razorpay'}</div>
                  </div>
                  <div className="flex gap-1.5 opacity-70">
                    <div className="px-2 py-0.5 bg-zinc-200 dark:bg-zinc-800 rounded text-[9px] font-bold">VISA</div>
                    <div className="px-2 py-0.5 bg-zinc-200 dark:bg-zinc-800 rounded text-[9px] font-bold">MC</div>
                    <div className="px-2 py-0.5 bg-zinc-200 dark:bg-zinc-800 rounded text-[9px] font-bold">UPI</div>
                  </div>
                </div>
              </div>

              <button 
                onClick={() => setShowPaymentModal(true)}
                className="w-full py-4 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-bold rounded-2xl shadow-lg shadow-emerald-500/25 transition-all active:scale-[0.98]"
              >
                Pay {currency === 'USD' ? '$' : '₹'}{price.toLocaleString()}
              </button>
              
              <p className="text-[10px] text-center text-muted-foreground">
                By confirming your subscription, you allow Tradinglekha to charge your card for this payment and future payments in accordance with our terms.
              </p>
            </div>
          </div>

          {/* Right Column: Order Summary with Liquid Glass */}
          <div className="md:col-span-2">
            <div className="relative bg-gradient-to-br from-zinc-900/95 via-zinc-900/80 to-zinc-950/90 backdrop-blur-2xl border border-white/10 rounded-3xl p-6 md:p-8 text-white shadow-2xl overflow-hidden h-full flex flex-col justify-between">
              {/* Liquid glass light auras */}
              <div className="absolute -top-24 -right-24 w-52 h-52 bg-emerald-500/25 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute -bottom-24 -left-24 w-52 h-52 bg-sky-500/20 rounded-full blur-3xl pointer-events-none" />
              
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-bold text-white/95">Order Summary</h3>
                  <span className="text-[10px] font-mono px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    Encrypted 256-bit
                  </span>
                </div>
                
                <div className="flex justify-between items-center mb-6 pb-6 border-b border-white/10">
                  <div>
                    <div className="font-bold text-xl capitalize text-white">Tradinglekha {planId}</div>
                    <div className="text-xs text-zinc-400 capitalize">{cycle} billing</div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-2xl text-emerald-400">{currency === 'USD' ? '$' : '₹'}{price.toLocaleString()}</div>
                  </div>
                </div>
                
                <ul className="space-y-3.5 mb-8">
                  {[
                    "1-Click CSV Trade Logging",
                    "Discipline Score & Mistake Cost",
                    "Advanced Playbook & Setup Stats",
                    "CA-Ready Tax P&L Export"
                  ].map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5 text-sm text-zinc-300 font-medium">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                      {feat}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="relative z-10 p-3.5 rounded-2xl bg-white/5 border border-white/10 text-xs text-zinc-300 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>30-Day Money-Back Guarantee. Cancel anytime.</span>
              </div>
            </div>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
