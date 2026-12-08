"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Lock, Sparkles, ChevronRight, X, CheckCircle2 } from "lucide-react";
import { PremiumFeatureModal } from "./premium-feature-modal";
import { MagicCard } from "@/components/ui/magic-card";
import { useState } from "react";

export function ProFeatureLock({ 
  isPro = false, 
  requiredTier = "pro",
  title = "Pro Feature", 
  featureName, 
  description,
  children 
}: { 
  isPro?: boolean;
  requiredTier?: "pro" | "premium";
  title?: string;
  featureName?: string;
  description?: string;
  children?: React.ReactNode 
}) {
  const [isOpen, setIsOpen] = useState(false);
  const displayTitle = featureName || title;

  if (isPro) {
    return <>{children}</>;
  }

  return (
    <>
      {/* Locked feature gate — never renders underlying Pro/Premium content for non-eligible users */}
      <div
        onClick={() => setIsOpen(true)}
        className="relative group cursor-pointer overflow-hidden rounded-2xl border border-border bg-card flex flex-col items-center justify-center text-center p-8 sm:p-12 min-h-[340px] hover:border-sky-500/50 transition-colors"
      >
        <div className="w-12 h-12 rounded-2xl bg-secondary border border-border flex items-center justify-center shadow-sm mb-4">
          <Lock className="w-5 h-5 text-muted-foreground group-hover:text-sky-500 transition-colors" />
        </div>
        <span className="text-[10px] font-mono font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20 mb-2">
          {requiredTier === "premium" ? "Premium Feature" : "Pro & Premium Feature"}
        </span>
        <h4 className="text-xl font-bold text-foreground">{displayTitle}</h4>
        {description && (
          <p className="text-sm text-muted-foreground mt-2 max-w-md leading-relaxed">
            {description}
          </p>
        )}
        <p className="text-xs font-semibold px-4 py-2 rounded-full bg-sky-500/10 text-sky-500 mt-5 flex items-center gap-1.5 group-hover:bg-sky-500 group-hover:text-white transition-all shadow-sm border border-sky-500/20">
          <Sparkles size={13} /> Upgrade to Unlock
        </p>
      </div>

      <PremiumFeatureModal 
        isOpen={isOpen} 
        setIsOpen={setIsOpen} 
        featureName={featureName || title} 
      />
    </>
  );
}
