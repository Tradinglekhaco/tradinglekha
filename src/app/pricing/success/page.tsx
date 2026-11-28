"use client";

import { useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { playSound } from "@/lib/sound";
import { Logo } from "@/components/logo";

function AnimatedSuccessEmblem() {
  return (
    <div className="relative flex items-center justify-center w-20 h-20">
      {/* Soft expanding halo */}
      <motion.span
        initial={{ scale: 0.7, opacity: 0.35 }}
        animate={{ scale: 1.35, opacity: 0 }}
        transition={{ duration: 1.4, repeat: Infinity, repeatDelay: 1.2, ease: "easeOut" }}
        className="absolute inset-0 rounded-full border border-foreground/20"
      />
      <svg
        viewBox="0 0 64 64"
        fill="none"
        className="w-16 h-16"
        aria-hidden="true"
      >
        <motion.circle
          cx="32"
          cy="32"
          r="28"
          className="stroke-foreground/15"
          strokeWidth="2"
        />
        <motion.circle
          cx="32"
          cy="32"
          r="28"
          className="stroke-foreground"
          strokeWidth="2"
          strokeLinecap="round"
          initial={{ pathLength: 0, rotate: -90 }}
          animate={{ pathLength: 1, rotate: -90 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          style={{ transformOrigin: "32px 32px" }}
        />
        <motion.path
          d="M21 33.5L28.5 41L43.5 25"
          className="stroke-foreground"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.4, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
    </div>
  );
}

function SuccessContent() {
  const searchParams = useSearchParams();
  const plan = searchParams.get("plan") || "pro";
  const isPremium = plan.toLowerCase() === "premium";
  const planName = isPremium ? "Premium" : "Pro";

  useEffect(() => {
    playSound("payment_success");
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
    <div className="min-h-[100dvh] bg-background text-foreground flex flex-col items-center justify-center px-6 py-12 text-center select-none">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
        className="max-w-sm w-full flex flex-col items-center space-y-6"
      >
        <div className="overflow-hidden">
          <Logo className="h-10 w-auto -my-2" />
        </div>

        <AnimatedSuccessEmblem />

        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
            Payment successful
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Your TradingLekha {planName} membership is now active.{" "}
            {isPremium
              ? "3 trading profiles and lifetime history are unlocked."
              : "2 trading profiles and full analytics are unlocked."}
          </p>
        </div>

        <div className="w-full border-y border-border/70 py-3.5 flex items-center justify-between text-xs text-muted-foreground">
          <span>Plan: <span className="text-foreground font-medium">{planName}</span></span>
          <span>Cancel anytime in Settings</span>
        </div>

        <Link
          href="/dashboard"
          onClick={() => playSound("click")}
          className="w-full inline-flex items-center justify-center gap-2 py-3 px-6 rounded-xl bg-foreground text-background font-medium text-sm hover:opacity-90 transition-opacity cursor-pointer"
        >
          <span>Open Dashboard</span>
          <ArrowRight size={15} />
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
          <div className="w-6 h-6 border-2 border-foreground/20 border-t-foreground rounded-full animate-spin" />
        </div>
      }
    >
      <SuccessContent />
    </Suspense>
  );
}
