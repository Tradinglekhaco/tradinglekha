"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Loader2, CheckCircle2, ShieldCheck, X } from "lucide-react";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

import { toast } from "sonner";

export function PaymentModal({ 
  isOpen, 
  setIsOpen, 
  currency, 
  amount, 
  planName 
}: { 
  isOpen: boolean; 
  setIsOpen: (o: boolean) => void;
  currency: string;
  amount: number;
  planName: string;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<"idle" | "processing" | "success">("idle");
  const [errorMessage, setErrorMessage] = useState("");

  // Reset state when opened
  useEffect(() => {
    if (isOpen) {
      setStatus("idle");
      setErrorMessage("");
    }
  }, [isOpen]);

  const handleProcess = async () => {
    setStatus("processing");
    setErrorMessage("");
    try {
      const paymentId = `txn_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
      const res = await fetch("/api/subscription/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plan: planName.toLowerCase(),
          paymentId,
          paymentStatus: "success",
          currency,
          amount,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Payment processing could not be completed.");
      }

      if (typeof window !== "undefined") {
        const tier = (data.subscription?.tier || planName).toLowerCase();
        localStorage.setItem("tradinglekha_tier", tier);
        localStorage.removeItem("tradinglekha_profiles_synced_at");
        const currentMonth = new Date().toISOString().substring(0, 7);
        localStorage.setItem(`tradinglekha_scans_${currentMonth}`, "0");
        window.dispatchEvent(new CustomEvent("subscriptionUpdated", { detail: { tier } }));
        window.dispatchEvent(new CustomEvent("accountProfilesUpdated"));
      }

      setStatus("success");
      setTimeout(() => {
        router.push(`/pricing/success?plan=${encodeURIComponent(planName.toLowerCase())}&paymentId=${paymentId}`);
      }, 1200);
    } catch (err: any) {
      setStatus("idle");
      const msg = err.message || "Payment verification failed. No access granted.";
      setErrorMessage(msg);
      toast.error(msg);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} 
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />
          
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            className={`relative w-full max-w-[400px] overflow-hidden rounded-xl shadow-2xl ${
              currency === 'USD' ? 'bg-white' : 'bg-[#0f172a]'
            }`}
          >
              <div className="flex flex-col h-full">
                {/* Header depending on gateway */}
                {currency === 'USD' ? (
                  // Stripe Mock Header
                  <div className="p-4 border-b border-zinc-200 flex justify-between items-center bg-zinc-50">
                    <div className="flex items-center gap-2 text-zinc-900 font-bold">
                      <div className="w-5 h-5 bg-indigo-500 rounded flex items-center justify-center text-white text-[10px]">S</div>
                      Stripe Test Mode
                    </div>
                    <button onClick={() => setIsOpen(false)} className="text-zinc-400 hover:text-zinc-600"><X size={16} /></button>
                  </div>
                ) : (
                  // Razorpay Mock Header
                  <div className="p-4 border-b border-white/10 flex justify-between items-center bg-[#1e293b]">
                    <div className="flex items-center gap-2 text-white font-bold">
                      <div className="w-5 h-5 bg-blue-500 rounded flex items-center justify-center text-white text-[10px]">R</div>
                      Razorpay Test
                    </div>
                    <button onClick={() => setIsOpen(false)} className="text-zinc-400 hover:text-white"><X size={16} /></button>
                  </div>
                )}

                {/* Content */}
                <div className={`p-6 ${currency === 'USD' ? 'bg-white' : 'bg-[#0f172a]'}`}>
                  <div className={`text-center mb-6 ${currency === 'USD' ? 'text-zinc-900' : 'text-white'}`}>
                    <div className="text-sm opacity-70 mb-1">Tradinglekha {planName}</div>
                    <div className="text-4xl font-black">{currency === 'USD' ? '$' : '₹'}{amount.toLocaleString()}</div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className={`block text-xs font-semibold mb-1.5 ${currency === 'USD' ? 'text-zinc-600' : 'text-zinc-400'}`}>Email</label>
                      <input 
                        type="email" 
                        value="trader@example.com" 
                        readOnly
                        className={`w-full px-3 py-2 border rounded-lg text-sm outline-none ${
                          currency === 'USD' ? 'bg-white border-zinc-300 text-zinc-900' : 'bg-[#1e293b] border-white/10 text-white'
                        }`} 
                      />
                    </div>
                    
                    <div>
                      <label className={`block text-xs font-semibold mb-1.5 ${currency === 'USD' ? 'text-zinc-600' : 'text-zinc-400'}`}>Card Information</label>
                      <div className={`w-full px-3 py-2 border rounded-lg flex items-center gap-2 ${
                        currency === 'USD' ? 'bg-white border-zinc-300' : 'bg-[#1e293b] border-white/10'
                      }`}>
                        <div className={`w-6 h-4 rounded bg-zinc-200 shrink-0 ${currency === 'USD' ? '' : 'opacity-20'}`} />
                        <input 
                          type="text" 
                          value="4242 4242 4242 4242" 
                          readOnly
                          className={`w-full bg-transparent text-sm outline-none ${currency === 'USD' ? 'text-zinc-900' : 'text-white'}`} 
                        />
                      </div>
                    </div>
                    
                    {errorMessage && (
                      <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-500 text-xs font-medium">
                        {errorMessage}
                      </div>
                    )}
                    
                    <button 
                      onClick={handleProcess}
                      disabled={status === "processing"}
                      className={`w-full py-3 rounded-lg font-bold flex items-center justify-center transition-all ${
                        currency === 'USD' 
                          ? 'bg-indigo-600 hover:bg-indigo-700 text-white' 
                          : 'bg-blue-600 hover:bg-blue-700 text-white'
                      }`}
                    >
                      {status === "processing" ? <Loader2 className="w-5 h-5 animate-spin" /> : `Pay ${currency === 'USD' ? '$' : '₹'}${amount.toLocaleString()}`}
                    </button>

                    <div className="flex items-center justify-center gap-1 mt-4 opacity-50">
                      <ShieldCheck size={12} className={currency === 'USD' ? 'text-zinc-500' : 'text-white'} />
                      <span className={`text-[10px] ${currency === 'USD' ? 'text-zinc-500' : 'text-white'}`}>Guaranteed safe & secure checkout</span>
                    </div>
                  </div>
                </div>
              </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
