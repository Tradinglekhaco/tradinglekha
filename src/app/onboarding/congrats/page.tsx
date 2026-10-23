"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Logo } from "@/components/logo";
import { BookOpen, ShieldAlert, Sparkles } from "lucide-react";

export default function CongratsPage() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center px-6 py-8">
      <motion.div 
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="w-full max-w-2xl mx-auto flex flex-col items-center text-center"
      >
        {/* Full Tradinglekha Logo - clean without any box or border */}
        <div className="mb-8">
          <Logo className="h-10 md:h-12 w-auto" />
        </div>

        {/* Brand Dual-Color Heading */}
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-foreground mb-4">
          Welcome to <span className="text-emerald-500">Tradinglekha.</span>
        </h1>
        
        <p className="text-base md:text-lg text-muted-foreground mb-10 max-w-lg leading-relaxed">
          The only tool you need to become a disciplined, profitable trader. Let&apos;s set up your profile in two quick steps.
        </p>

        {/* 3 Clean Platform Feature Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full mb-10 text-left">
          <div className="p-5 rounded-2xl border border-border bg-card">
            <div className="w-9 h-9 rounded-xl bg-secondary flex items-center justify-center mb-3">
              <BookOpen className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="font-bold text-sm text-foreground mb-1">Precision Journal</div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Automated P&amp;L metrics, live currency conversion, and zero manual spreadsheet formulas.
            </p>
          </div>

          <div className="p-5 rounded-2xl border border-border bg-card">
            <div className="w-9 h-9 rounded-xl bg-secondary flex items-center justify-center mb-3">
              <ShieldAlert className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="font-bold text-sm text-foreground mb-1">Discipline Board</div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Enforce strict risk limits, track revenge trading, and maintain psychological control.
            </p>
          </div>

          <div className="p-5 rounded-2xl border border-border bg-card">
            <div className="w-9 h-9 rounded-xl bg-secondary flex items-center justify-center mb-3">
              <Sparkles className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="font-bold text-sm text-foreground mb-1">AI Setup Scans</div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Upload broker screenshots and trade receipts to auto-extract setups and analytics.
            </p>
          </div>
        </div>

        {/* Standard Platform Emerald Pill Button */}
        <Link href="/onboarding/profile/1" className="w-full sm:w-auto">
          <button className="w-full sm:w-[280px] py-3.5 px-8 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-base transition-all shadow-sm active:scale-95 cursor-pointer">
            Get Started
          </button>
        </Link>
      </motion.div>
    </div>
  );
}
