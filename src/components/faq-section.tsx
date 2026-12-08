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
      {
        q: "What is Trading Lekha?",
        a: "Trading Lekha is a modern trading journal designed to help traders track their trades, analyze performance, understand trading psychology, and build better trading habits. Our goal is to make trading journaling accessible and affordable for every trader.",
      },
      {
        q: "How is it different from a standard spreadsheet?",
        a: "Unlike traditional spreadsheets, Trading Lekha provides automated performance calculations, visual analytics, a trading calendar, discipline tracking, trading playbooks, and behavioral insights — all in one place.",
      },
      {
        q: "Is there a free plan?",
        a: "Yes! Trading Lekha offers a forever-free Essential plan with core journaling features. You can upgrade to Pro or Premium whenever you need advanced features.",
      },
    ],
    security: [
      {
        q: "Is my trading data secure?",
        a: "Your privacy and data security are important to us. Trading Lekha is designed to protect your personal information and trading records. For more information, please refer to our Privacy Policy.",
      },
      {
        q: "Can you execute trades on my behalf?",
        a: "No. Trading Lekha is a trading journal and performance analytics platform, not a broker or trade execution service. We do not place trades or manage your trading funds.",
      },
    ],
    brokers: [
      {
        q: "Which brokers do you support?",
        a: "We are currently working on integrating 10 brokers, with automatic trade synchronization coming soon. We will continue to add more broker integrations for our paid members. In the meantime, users can manually journal trades from any broker across supported markets.",
      },
      {
        q: "Can I import via CSV?",
        a: "Yes! You can upload CSV files containing trades from any market using the supported CSV format. Simply import your trading data into Trading Lekha to track and analyze your performance.",
      },
    ],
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
          A quick overview of the most common questions about Tradinglekha, from data security to broker CSV imports.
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
