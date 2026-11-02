"use client";

import { useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, ShieldCheck, Sparkles } from "lucide-react";
import { playSound } from "@/lib/sound";

function SuccessContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const plan = searchParams.get("plan") || "pro";
  const isPremium = plan.toLowerCase() === "premium";
  const planName = isPremium ? "Premium" : "Pro";

  useEffect(() => {
    // Play celebratory payment harmonic sound effect
    playSound("payment_success");

    // Sync local state and trigger refresh
    if (isPremium) {
      localStorage.setItem("tradinglekha_tier", "premium");
      window.dispatchEvent(new CustomEvent("subscriptionUpdated", { detail: { tier: "premium" } }));
      window.dispatchEvent(new CustomEvent("accountProfilesUpdated"));
    } else {
      localStorage.setItem("tradinglekha_tier", "pro");
      window.dispatchEvent(new CustomEvent("subscriptionUpdated", { detail: { tier: "pro" } }));
      window.dispatchEvent(new CustomEvent("accountProfilesUpdated"));
    }
  }, [isPremium]);

  return (
    <div className="min-h-[100dvh] bg-background flex flex-col items-center justify-center p-4 sm:p-6 text-center select-none">
      <motion.div
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 350, damping: 26 }}
        className="max-w-md w-full bg-card border border-border rounded-3xl p-6 sm:p-8 shadow-2xl flex flex-col items-center relative overflow-hidden"
      >
        {/* Animated Check Icon with Stroke Drawing */}
        <div className="w-20 h-20 rounded-full bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center mb-5 text-emerald-500 relative">
          <svg
            className="w-10 h-10 stroke-emerald-500"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <motion.path
              d="M5 13l4 4L19 7"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.65, ease: "easeOut", delay: 0.15 }}
            />
          </svg>
        </div>

        {/* Plan Pill */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/25 text-xs font-bold font-mono tracking-wider uppercase mb-3">
          <Sparkles size={13} />
          <span>{planName} Membership Active</span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-2 tracking-tight">
          Payment Successful!
        </h1>

        <p className="text-xs sm:text-sm text-muted-foreground mb-6 leading-relaxed">
          Welcome to Tradinglekha <strong className="text-foreground">{planName}</strong>. Your{" "}
          {isPremium ? "3 multi-market trading accounts" : "2 independent profiles"}, AI scanning limits, and permanent historical retention are now unlocked.
        </p>

        {/* Validity & Security Card */}
        <div className="w-full p-3.5 rounded-2xl bg-secondary/60 border border-border/80 flex items-center gap-3 mb-6 text-left">
          <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500 shrink-0">
            <ShieldCheck size={20} />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-bold text-foreground block">
              1-Year Active Membership
            </span>
            <span className="text-[11px] text-muted-foreground font-mono block mt-0.5">
              365 Days Guaranteed Data Protection
            </span>
          </div>
        </div>

        {/* Action Button */}
        <Link
          href="/dashboard"
          onClick={() => playSound("click")}
          className="w-full flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-primary text-primary-foreground font-bold text-sm shadow-md hover:opacity-90 active:scale-[0.98] transition-all touch-manipulation cursor-pointer"
        >
          <span>Go to Dashboard</span>
          <ArrowRight size={16} />
        </Link>
      </motion.div>
    </div>
  );
}

export default function SuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background flex items-center justify-center">
          <div className="w-8 h-8 border-3 border-primary/30 border-t-primary rounded-full animate-spin" />
        </div>
      }
    >
      <SuccessContent />
    </Suspense>
  );
}
