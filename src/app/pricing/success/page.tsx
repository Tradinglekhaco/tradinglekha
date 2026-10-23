"use client";

import { useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { CheckCircle2, Loader2 } from "lucide-react";

function SuccessContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const plan = searchParams.get("plan") || "pro";
  const isPremium = plan.toLowerCase() === "premium";

  useEffect(() => {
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

    const timeout = setTimeout(() => {
      router.push("/dashboard");
    }, 2200);

    return () => clearTimeout(timeout);
  }, [router, isPremium]);

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center">
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", bounce: 0.5 }}
        className="flex flex-col items-center"
      >
        <CheckCircle2 className="w-20 h-20 text-emerald-500 mb-6" />
        <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-3">
          Payment Successful!
        </h1>
        <p className="text-sm md:text-base text-muted-foreground mb-8 max-w-md">
          Welcome to Tradinglekha {isPremium ? "Premium" : "Pro"}. Your{" "}
          {isPremium ? "3 multi-market trading profiles" : "2 independent profiles"} and
          enhanced features are now unlocked.
        </p>
        <div className="flex items-center gap-3 text-xs font-semibold text-muted-foreground bg-secondary/80 border border-border px-4 py-2 rounded-full">
          <Loader2 className="w-3.5 h-3.5 animate-spin text-foreground" />
          Preparing your personalized dashboard...
        </div>
      </motion.div>
    </div>
  );
}

export default function SuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background flex items-center justify-center">
          <Loader2 className="animate-spin text-muted-foreground w-8 h-8" />
        </div>
      }
    >
      <SuccessContent />
    </Suspense>
  );
}
