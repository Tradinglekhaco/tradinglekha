"use client";

import { useState } from "react";
import { ScrollTextMorph } from "@/components/forgeui/text-morph";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { MagneticButton } from "@/components/motion/magnetic-button";

export function FaqSection() {
  const [faqTab, setFaqTab] = useState<'general' | 'security' | 'brokers'>('general');
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const faqs = {
    general: [
      { q: "What is Tradinglekha AI?", a: "Tradinglekha is an advanced AI-powered trading journal that automatically logs your trades, analyzes your behavior, and helps you identify your edge." },
      { q: "How is it different from a standard spreadsheet?", a: "Unlike static spreadsheets, our AI actively finds patterns in your trading, tags setups automatically, and provides actionable psychological feedback." },
      { q: "Is there a free plan?", a: "Yes, our Free plan is free forever for manual journaling and core discipline tracking. Pro and Premium tiers also feature a 14-day trial." },
    ],
    security: [
      { q: "Is my trading data secure?", a: "We use bank-level AES-256 encryption. Your data is strictly confidential and never shared with third parties." },
      { q: "Can you execute trades on my behalf?", a: "No. We only require read-only API access to your broker. We physically cannot place or modify trades." },
    ],
    brokers: [
      { q: "Which brokers do you support?", a: "We currently support Interactive Brokers, TD Ameritrade, TradeStation, Webull, and Binance." },
      { q: "Can I import via CSV?", a: "Yes, if your broker isn't supported, you can drag and drop your daily execution exports." },
    ]
  };

  return (
    <section className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 py-16 md:py-28 flex flex-col md:flex-row gap-8 md:gap-20 overflow-x-clip">
      <div className="w-full md:w-[45%] flex flex-col items-start min-w-0">
        <h2 className="text-[28px] sm:text-5xl md:text-[56px] lg:text-[64px] font-bold tracking-tighter text-foreground leading-[1.15] mb-3 sm:mb-4 break-words">
          <ScrollTextMorph text="Frequently" />{" "}
          <span className="text-emerald-500">
            <ScrollTextMorph text="Asked Questions" delay={0.12} />
          </span>
        </h2>
        <p className="text-muted-foreground text-sm sm:text-[15px] leading-relaxed mb-6 sm:mb-10 max-w-[95%]">
          A quick overview of the most common questions about Tradinglekha — from data security to broker CSV imports.
        </p>
        <div className="inline-flex items-center p-1 rounded-full bg-secondary/80 border border-border shadow-xs mb-6 sm:mb-12 gap-1">
          {(['general', 'security', 'brokers'] as const).map((tab) => {
            const isActive = faqTab === tab;
            return (
              <MagneticButton key={tab}>
                <button
                  type="button"
                  onClick={() => { setFaqTab(tab); setOpenFaq(null); }}
                  className={`relative px-4 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-semibold transition-colors capitalize cursor-pointer ${
                    isActive ? 'text-white' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="faq-magnetic-slider"
                      transition={{ type: "spring", stiffness: 380, damping: 28 }}
                      className="absolute inset-0 rounded-full bg-emerald-500 shadow-sm z-0"
                    />
                  )}
                  <span className="relative z-10">{tab}</span>
                </button>
              </MagneticButton>
            );
          })}
        </div>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Still need help? <Link href="/contact" className="text-foreground font-medium hover:underline transition-all">Contact us.</Link>
        </p>
      </div>

      <div className="w-full md:w-[55%] flex flex-col gap-2.5 sm:gap-3">
        {faqs[faqTab].map((faq, idx) => (
          <div key={idx} className="border border-border rounded-xl sm:rounded-2xl bg-card overflow-hidden transition-colors hover:border-border/80 shadow-xs">
            <button 
              onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
              className="w-full flex items-center justify-between p-4 sm:p-6 text-left cursor-pointer"
            >
              <span className="text-sm sm:text-[15px] font-semibold text-foreground pr-2">{faq.q}</span>
              <ChevronDown className={`w-4 h-4 text-muted-foreground shrink-0 transition-transform duration-300 ${openFaq === idx ? 'rotate-180' : ''}`} />
            </button>
            <AnimatePresence>
              {openFaq === idx && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3, ease: "easeInOut" }}
                >
                  <div className="px-4 pb-4 sm:px-6 sm:pb-6 text-xs sm:text-sm text-muted-foreground leading-relaxed pt-1">
                    {faq.a}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>
    </section>
  );
}
