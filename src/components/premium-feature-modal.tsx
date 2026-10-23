"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, X, Zap, Crown, ArrowRight } from "lucide-react";
import Link from "next/link";
import { PlanBadge } from "@/components/plan-identifier";

interface PremiumFeatureModalProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  featureName: string;
}

export function PremiumFeatureModal({
  isOpen,
  setIsOpen,
  featureName,
}: PremiumFeatureModalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isPremiumTarget =
    featureName.toLowerCase().includes("premium") ||
    featureName.toLowerCase().includes("3rd") ||
    featureName.toLowerCase().includes("additional") ||
    featureName.toLowerCase().includes("replay") ||
    featureName.toLowerCase().includes("consolidated");

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
          {/* Full Screen Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setIsOpen(false)}
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="relative w-full max-w-xl bg-card border border-border rounded-2xl shadow-2xl overflow-hidden z-10 my-auto"
          >
            {/* Close Button */}
            <button
              onClick={() => setIsOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg bg-secondary text-muted-foreground hover:text-foreground transition-colors z-20 cursor-pointer"
            >
              <X size={16} />
            </button>

            <div className="p-6 sm:p-7 space-y-6">
              {/* Header Badge & Title */}
              <div className="space-y-2 pr-6">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-secondary text-foreground text-xs font-bold uppercase tracking-wider border border-border">
                  {isPremiumTarget ? (
                    <>
                      <Crown size={13} className="text-[#B8913A]" />
                      <span>Available on Premium Plan</span>
                    </>
                  ) : (
                    <>
                      <Zap size={13} className="text-blue-500" />
                      <span>Available on Pro &amp; Premium Plans</span>
                    </>
                  )}
                </div>

                <h3 className="text-2xl font-bold text-foreground tracking-tight">
                  Unlock {featureName}
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Keep your trading journals isolated, track each market independently (Binary, Gold, Indian Market),
                  and maintain psychological discipline with advanced risk analytics.
                </p>
              </div>

              {/* Tier Cards Options */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
                {/* Pro Tier Option */}
                <div
                  className={`p-4 rounded-xl border flex flex-col justify-between transition-all ${
                    !isPremiumTarget
                      ? "bg-secondary/40 border-blue-500/40 ring-1 ring-blue-500/20 shadow-xs"
                      : "bg-card border-border hover:border-foreground/30"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-foreground">Pro Tier</span>
                        <PlanBadge plan="pro" size="xs" />
                      </div>
                      <span className="text-xs font-mono font-bold text-foreground">
                        ₹199 / mo
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground mb-3">Serious Trader</p>

                    <ul className="space-y-1.5 text-[11px] text-muted-foreground mb-4">
                      <li className="flex items-center gap-1.5">
                        <CheckCircle2 size={12} className="text-emerald-500 shrink-0" />
                        <span>2 Isolated Profiles (Primary &amp; Secondary)</span>
                      </li>
                      <li className="flex items-center gap-1.5">
                        <CheckCircle2 size={12} className="text-emerald-500 shrink-0" />
                        <span>150 AI Scans &amp; CSV Export</span>
                      </li>
                      <li className="flex items-center gap-1.5">
                        <CheckCircle2 size={12} className="text-emerald-500 shrink-0" />
                        <span>Full Discipline Board &amp; Rules</span>
                      </li>
                    </ul>
                  </div>

                  <Link
                    href="/pricing/checkout?plan=pro"
                    onClick={() => setIsOpen(false)}
                    className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition-colors shadow-xs"
                  >
                    <span>Upgrade to Pro (₹199)</span>
                    <ArrowRight size={13} />
                  </Link>
                </div>

                {/* Premium Tier Option */}
                <div
                  className={`p-4 rounded-xl border flex flex-col justify-between transition-all ${
                    isPremiumTarget
                      ? "bg-secondary/40 border-[#B8913A]/50 ring-1 ring-[#B8913A]/30 shadow-xs"
                      : "bg-card border-border hover:border-foreground/30"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-foreground">Premium Tier</span>
                        <PlanBadge plan="premium" size="xs" />
                      </div>
                      <span className="text-xs font-mono font-bold text-[#B8913A] dark:text-[#D4AF57]">
                        ₹1,499 / yr
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground mb-3">Professional Desk • Save 37%</p>

                    <ul className="space-y-1.5 text-[11px] text-muted-foreground mb-4">
                      <li className="flex items-center gap-1.5">
                        <CheckCircle2 size={12} className="text-emerald-500 shrink-0" />
                        <span>3 Profiles + Consolidated View</span>
                      </li>
                      <li className="flex items-center gap-1.5">
                        <CheckCircle2 size={12} className="text-emerald-500 shrink-0" />
                        <span>Bar-by-Bar Trade Replay</span>
                      </li>
                      <li className="flex items-center gap-1.5">
                        <CheckCircle2 size={12} className="text-emerald-500 shrink-0" />
                        <span>1,000 AI Scans &amp; CA Tax Reports</span>
                      </li>
                    </ul>
                  </div>

                  <Link
                    href="/pricing/checkout?plan=premium"
                    onClick={() => setIsOpen(false)}
                    className="w-full py-2 bg-[#B8913A] hover:bg-[#A37E2F] text-white text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition-colors shadow-xs"
                  >
                    <span>Upgrade to Premium (₹1,499)</span>
                    <ArrowRight size={13} />
                  </Link>
                </div>
              </div>

              {/* Footer Links */}
              <div className="pt-3 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-2">
                <span className="text-[11px] text-muted-foreground">
                  Instant activation • Real-time DB sync • Cancel anytime
                </span>
                <Link
                  href="/pricing"
                  onClick={() => setIsOpen(false)}
                  className="text-xs font-bold text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1"
                >
                  <span>Compare All Plans</span>
                  <ArrowRight size={12} />
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
