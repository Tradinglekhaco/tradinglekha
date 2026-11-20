"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { 
  X, 
  ShieldCheck, 
  RotateCcw, 
  FileText, 
  Clock, 
  AlertTriangle, 
  CreditCard, 
  CheckCircle2, 
  Scale, 
  Database 
} from "lucide-react";

export interface LegalDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: "terms" | "refund";
  onAccept?: () => void;
}

export function LegalDrawer({
  isOpen,
  onClose,
  initialTab = "terms",
  onAccept,
}: LegalDrawerProps) {
  const [activeTab, setActiveTab] = useState<"terms" | "refund">(initialTab);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = prevOverflow || "";
      };
    }
  }, [isOpen, initialTab]);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[99999] flex justify-end" data-lenis-prevent="true">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
          />

          {/* Slide-out Drawer Panel */}
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 280 }}
            className="relative w-full max-w-2xl h-screen max-h-screen bg-card border-l border-border shadow-2xl flex flex-col z-10 overflow-hidden font-sans"
            data-lenis-prevent="true"
          >
            {/* Header */}
            <div className="shrink-0 px-6 py-5 border-b border-border flex items-center justify-between bg-card/95 backdrop-blur-md">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-500/20">
                  <ShieldCheck size={20} />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-foreground tracking-tight">
                    Platform Legal &amp; Policies
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Tradinglekha Transparency Agreement
                  </p>
                </div>
              </div>

              <button
                onClick={onClose}
                className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
                aria-label="Close legal panel"
              >
                <X size={20} />
              </button>
            </div>

            {/* Navigation Tabs */}
            <div className="shrink-0 px-6 pt-3 pb-2 border-b border-border/60 bg-muted/30 flex gap-2">
              <button
                onClick={() => setActiveTab("terms")}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === "terms"
                    ? "bg-card text-foreground shadow-xs border border-border"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <FileText size={14} />
                <span>Terms of Service</span>
              </button>
              <button
                onClick={() => setActiveTab("refund")}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === "refund"
                    ? "bg-card text-foreground shadow-xs border border-border"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <RotateCcw size={14} />
                <span>Cancellation &amp; No-Refund Policy</span>
              </button>
            </div>

            {/* Content Body - strictly bounded with min-h-0 and overflow-y-auto so inner scrolling works reliably */}
            <div 
              data-lenis-prevent="true"
              className="flex-1 min-h-0 overflow-y-auto px-6 py-6 space-y-6 text-sm text-foreground/90 leading-relaxed overscroll-contain"
              style={{ WebkitOverflowScrolling: "touch", touchAction: "pan-y" }}
            >
              {activeTab === "terms" ? (
                <div className="space-y-6">
                  {/* Summary Callout */}
                  <div className="p-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 text-xs text-muted-foreground space-y-1.5">
                    <div className="font-bold text-foreground text-sm flex items-center gap-2">
                      <Scale size={16} className="text-emerald-500" />
                      Analytical &amp; Journal Software Utility
                    </div>
                    <p>
                      Tradinglekha is an educational and analytical trading journal. We do not provide financial advice, SEBI-registered portfolio advisory, or automated broker executions.
                    </p>
                  </div>

                  <section className="space-y-2">
                    <h3 className="text-base font-bold text-foreground">1. Acceptance of Terms</h3>
                    <p className="text-muted-foreground text-xs leading-relaxed">
                      By registering, accessing, or subscribing to Tradinglekha, you explicitly agree to comply with and be bound by these Terms of Service. If you disagree with any portion of these terms, you must not use our software.
                    </p>
                  </section>

                  <section className="space-y-2">
                    <h3 className="text-base font-bold text-foreground">2. Financial Risk &amp; Analytical Disclaimer</h3>
                    <p className="text-muted-foreground text-xs leading-relaxed">
                      Trading financial instruments including Equities, Futures &amp; Options (F&amp;O), Forex, Commodities, and Cryptocurrencies entails substantial financial risk. Tradinglekha is strictly a record-keeping and discipline analytics system. Past performance logged in your journal does not guarantee future financial results.
                    </p>
                  </section>

                  <section className="space-y-2">
                    <h3 className="text-base font-bold text-foreground">3. Multi-Profile Isolation &amp; Renaming Limits</h3>
                    <p className="text-muted-foreground text-xs leading-relaxed">
                      To preserve the integrity of performance audits and Indian CA Tax Reports, custom profile slot renames are restricted to once every 90 days per profile slot. Each trading profile operates under strict metric isolation.
                    </p>
                  </section>

                  <section className="space-y-2">
                    <h3 className="text-base font-bold text-foreground">4. Payment &amp; Subscription Renewal</h3>
                    <p className="text-muted-foreground text-xs leading-relaxed">
                      Subscription fees for Pro (Monthly: ₹199) and Premium (Yearly: ₹1,499) are billed securely via Razorpay in INR. Subscriptions renew automatically unless cancelled prior to the conclusion of the billing cycle.
                    </p>
                  </section>

                  <section className="space-y-2">
                    <h3 className="text-base font-bold text-foreground">5. Data Privacy &amp; Broker API Security</h3>
                    <p className="text-muted-foreground text-xs leading-relaxed">
                      Your trade history, execution notes, and uploaded screenshots are protected with 256-bit encryption. We never sell trader data or copy execution logs to external commercial third parties.
                    </p>
                  </section>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Highlights Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3.5 rounded-xl border border-border bg-secondary/30 space-y-1">
                      <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                        <CreditCard size={15} className="text-emerald-500" />
                        <span>Strict No-Refund Policy</span>
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        All subscription payments are final and strictly non-refundable upon purchase.
                      </p>
                    </div>

                    <div className="p-3.5 rounded-xl border border-border bg-secondary/30 space-y-1">
                      <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                        <RotateCcw size={15} className="text-emerald-500" />
                        <span>1-Click Cancellation</span>
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        Cancel auto-renew in 1 click; no questions or customer service obstacles.
                      </p>
                    </div>

                    <div className="p-3.5 rounded-xl border border-border bg-secondary/30 space-y-1">
                      <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                        <Clock size={15} className="text-emerald-500" />
                        <span>Access Until Period End</span>
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        Paid benefits remain fully active until month-end (Pro) or year-end (Premium).
                      </p>
                    </div>

                    <div className="p-3.5 rounded-xl border border-border bg-secondary/30 space-y-1">
                      <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                        <CheckCircle2 size={15} className="text-emerald-500" />
                        <span>Data Preservation</span>
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        Historical trades safely preserved with 14-day grace window and CSV exports.
                      </p>
                    </div>
                  </div>

                  <section className="space-y-2">
                    <h3 className="text-base font-bold text-foreground">1. Strict No-Refund Policy</h3>
                    <p className="text-muted-foreground text-xs leading-relaxed">
                      All subscription payments and upgrades (Pro Monthly at ₹199 and Premium Annual at ₹1,499) are <strong>strictly non-refundable</strong> upon completion. Because Tradinglekha provides a perpetual Free plan and live interactive previews, no refunds, prorated credits, or cash reversals will be issued for any active billing term.
                    </p>
                  </section>

                  <section className="space-y-2">
                    <h3 className="text-base font-bold text-foreground">2. 1-Click Subscription Cancellation</h3>
                    <p className="text-muted-foreground text-xs leading-relaxed">
                      You can cancel your subscription auto-renewal at any time directly in <strong>Settings → Subscription &amp; Billing</strong> with a single click. When cancelled:
                    </p>
                    <ul className="list-disc pl-5 space-y-1 text-muted-foreground text-xs">
                      <li><strong>Pro Monthly:</strong> Paid benefits remain fully active through the conclusion of your paid billing month.</li>
                      <li><strong>Premium Annual:</strong> Paid benefits remain fully active through the conclusion of your paid billing year.</li>
                      <li><strong>Basic Accounts:</strong> Revert immediately upon cancellation.</li>
                      <li>No renewal payments will be charged after cancellation.</li>
                    </ul>
                  </section>

                  <section className="space-y-2">
                    <h3 className="text-base font-bold text-foreground">3. Immediate Digital Service Consumption</h3>
                    <p className="text-muted-foreground text-xs leading-relaxed">
                      Tradinglekha provides digital software tools, cloud journaling, AI vision scans, and automated discipline metrics that are provisioned and accessible immediately upon purchase. Under digital software commercial guidelines, digital products consumed upon delivery are non-refundable.
                    </p>
                  </section>

                  <section className="space-y-2">
                    <h3 className="text-base font-bold text-foreground">4. Account Data &amp; 14-Day Grace Window</h3>
                    <p className="text-muted-foreground text-xs leading-relaxed">
                      Downgrading or cancelling does not delete your historical trading data. Secondary trading profiles enter a protected read-only state for 14 days, allowing full CSV exports of your trade records at any time.
                    </p>
                  </section>
                </div>
              )}
            </div>

            {/* Sticky Action Footer */}
            <div className="shrink-0 px-6 py-4 border-t border-border bg-card flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="text-[11px] text-muted-foreground text-center sm:text-left">
                Updated November 2026 • Razorpay Secure Integration
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  onClick={onClose}
                  className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl border border-border text-xs font-bold text-foreground hover:bg-secondary transition-colors cursor-pointer"
                >
                  Close
                </button>
                {onAccept && (
                  <button
                    onClick={() => {
                      onAccept();
                      onClose();
                    }}
                    className="flex-1 sm:flex-initial px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold shadow-xs transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <CheckCircle2 size={14} />
                    <span>I Understand &amp; Agree</span>
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
