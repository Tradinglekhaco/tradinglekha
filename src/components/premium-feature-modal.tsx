"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import { PricingSection } from "@/components/pricing-section";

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

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          data-lenis-prevent="true"
          className="fixed inset-0 z-[9999] flex items-center justify-center p-2 sm:p-6 overflow-y-auto overscroll-contain"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setIsOpen(false)}
          />

          {/* Popup containing the PricingSection as-is */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            data-lenis-prevent="true"
            className="relative w-full max-w-5xl max-h-[90dvh] flex flex-col bg-background border border-border rounded-3xl shadow-2xl overflow-hidden z-10"
          >
            <div className="shrink-0 flex items-center justify-between px-5 sm:px-7 py-3.5 border-b border-border bg-card/90 backdrop-blur-md">
              <div className="min-w-0 pr-4">
                <h3 className="text-sm sm:text-base font-bold text-foreground truncate">
                  {featureName ? `Unlock ${featureName}` : "Upgrade Your TradingLekha Plan"}
                </h3>
                <p className="text-[11px] text-muted-foreground">
                  Choose a plan below to continue to checkout
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-2 rounded-xl bg-secondary text-muted-foreground hover:text-foreground transition-colors cursor-pointer shrink-0"
                aria-label="Close pricing popup"
              >
                <X size={16} />
              </button>
            </div>

            <div
              data-lenis-prevent="true"
              className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3 sm:px-6 py-4"
              style={{ WebkitOverflowScrolling: "touch", touchAction: "pan-y" }}
            >
              <PricingSection />
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
