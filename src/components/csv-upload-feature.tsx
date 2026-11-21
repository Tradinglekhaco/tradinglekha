"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  FileSpreadsheet,
  CheckCircle2,
  Zap,
  ShieldCheck,
  Layers,
  ArrowRight,
  Maximize2,
  ExternalLink,
  Sparkles,
} from "lucide-react";

const BROKERS = [
  { name: "Zerodha Kite", tag: "Tradebook CSV", popular: true },
  { name: "Groww", tag: "Order History", popular: true },
  { name: "Angel One", tag: "Trade Summary", popular: true },
  { name: "Upstox", tag: "Tradebook CSV", popular: true },
  { name: "Dhan", tag: "Trade Log CSV", popular: false },
  { name: "Fyers", tag: "Orderbook CSV", popular: false },
  { name: "ICICI Direct", tag: "Equity/F&O CSV", popular: false },
  { name: "Shoonya", tag: "Trade CSV", popular: false },
  { name: "Exness & Forex", tag: "MT4/MT5 Report", popular: false },
  { name: "Binance & Crypto", tag: "Spot/Futures CSV", popular: false },
];

const CSV_ADVANTAGES = [
  {
    icon: <Zap className="w-5 h-5 text-emerald-500" />,
    title: "1-Click Bulk Ingestion",
    desc: "Parse 500+ trades in under 400ms. Zero OCR recognition errors, zero waiting for vision models.",
  },
  {
    icon: <ShieldCheck className="w-5 h-5 text-emerald-500" />,
    title: "Exact STT & Fee Deduction",
    desc: "Auto-extracts securities transaction tax (STT), GST, stamp duty, and brokerages for real Net P&L.",
  },
  {
    icon: <Layers className="w-5 h-5 text-emerald-500" />,
    title: "Multi-Account Routing",
    desc: "Route trades instantly into your dedicated account slots (Primary F&O, Swing, or Prop accounts).",
  },
  {
    icon: <CheckCircle2 className="w-5 h-5 text-emerald-500" />,
    title: "Smart Duplicate Shield",
    desc: "Re-importing the same statement? Duplicate trades are detected and rejected automatically.",
  },
];

export function CsvUploadFeature() {
  const [selectedBroker, setSelectedBroker] = useState(BROKERS[0]);
  const [isZoomed, setIsZoomed] = useState(false);

  return (
    <section className="w-full max-w-[1240px] mx-auto px-4 sm:px-6 py-12 md:py-24 font-sans relative">
      {/* Background glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-emerald-500/10 rounded-full blur-[120px] pointer-events-none -z-10" />

      {/* Header */}
      <div className="flex flex-col items-center text-center max-w-3xl mx-auto mb-12 sm:mb-16">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-bold uppercase tracking-wider mb-4 shadow-sm">
          <FileSpreadsheet size={13} />
          <span>Automated CSV Broker Sync</span>
        </div>
        <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-foreground mb-4">
          Drop your broker CSV. <br />
          <span className="text-emerald-500">We handle the rest.</span>
        </h2>
        <p className="text-sm sm:text-base md:text-lg text-muted-foreground leading-relaxed">
          Skip manual data entry and brittle OCR screen readers. Export your official tradebook from Zerodha, Groww, Angel One, or Upstox, and Tradinglekha parses your executions, brokerage fees, and timestamps in milliseconds.
        </p>
      </div>

      {/* Main Showcase Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left: Real Screenshot of the CSV Upload Feature */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="relative group rounded-2xl md:rounded-[2rem] border border-border bg-card shadow-[0_12px_40px_rgba(0,0,0,0.12)] dark:shadow-[0_12px_40px_rgba(0,0,0,0.4)] overflow-hidden">
            {/* Top Browser Header Mockup */}
            <div className="h-10 bg-secondary/70 border-b border-border/80 flex items-center justify-between px-4">
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-rose-500/70" />
                <div className="w-2.5 h-2.5 rounded-full bg-amber-500/70" />
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/70" />
              </div>
              <div className="text-[11px] font-mono text-muted-foreground flex items-center gap-1.5">
                <FileSpreadsheet size={12} className="text-emerald-500" />
                <span>tradinglekha.com/dashboard/journal • CSV File Import</span>
              </div>
              <button
                onClick={() => setIsZoomed(!isZoomed)}
                className="text-muted-foreground hover:text-foreground transition-colors p-1"
                title="Expand screenshot preview"
              >
                <Maximize2 size={13} />
              </button>
            </div>

            {/* Real Screenshot Image: 16:9 aspect ratio and object-contain to eliminate side cuts */}
            <div className="relative aspect-[16/9] w-full overflow-hidden bg-zinc-950">
              <Image
                src="/screenshots/real/csv-import.png"
                alt="Tradinglekha Real Broker CSV Ingestion Feature"
                fill
                sizes="(max-width: 1024px) 100vw, 60vw"
                className="object-contain object-top transition-transform duration-500 group-hover:scale-[1.01]"
                priority
              />
              <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/40 via-transparent to-transparent pointer-events-none" />

              {/* Verified Real Badge */}
              <div className="absolute bottom-3 left-3 bg-zinc-950/80 backdrop-blur-md border border-white/10 rounded-lg px-2.5 py-1 text-[11px] font-mono font-bold text-emerald-400 flex items-center gap-1.5 shadow-lg">
                <CheckCircle2 size={12} />
                <span>Real Feature UI from Website</span>
              </div>
            </div>
          </div>

          {/* Supported Brokers Chips */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-xs font-semibold text-muted-foreground mr-1">Direct support:</span>
            {BROKERS.slice(0, 6).map((b) => (
              <span
                key={b.name}
                className="px-2.5 py-1 rounded-full bg-secondary border border-border text-[11px] font-semibold text-foreground flex items-center gap-1"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                {b.name}
              </span>
            ))}
            <span className="text-xs font-medium text-muted-foreground">+ and all standard CSVs</span>
          </div>
        </div>

        {/* Right: Key Feature Highlights */}
        <div className="lg:col-span-5 flex flex-col justify-between space-y-4">
          {CSV_ADVANTAGES.map((adv, idx) => (
            <div
              key={idx}
              className="p-5 rounded-2xl border border-border bg-card/60 hover:bg-card hover:border-emerald-500/40 transition-all shadow-xs group"
            >
              <div className="flex items-start gap-4">
                <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 shrink-0 group-hover:scale-105 transition-transform">
                  {adv.icon}
                </div>
                <div>
                  <h3 className="text-base font-bold text-foreground mb-1 group-hover:text-emerald-500 transition-colors">
                    {adv.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                    {adv.desc}
                  </p>
                </div>
              </div>
            </div>
          ))}

          {/* CTA Link */}
          <div className="pt-2">
            <Link
              href="/auth/signup"
              className="w-full py-3.5 px-6 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-[0_4px_20px_rgba(16,185,129,0.25)] transition-all active:scale-[0.98]"
            >
              <span>Import Your Broker CSV for Free</span>
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </div>

      {/* Lightbox / Zoom Modal */}
      <AnimatePresence>
        {isZoomed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsZoomed(false)}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 sm:p-8 cursor-zoom-out"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative max-w-5xl w-full aspect-[16/10] rounded-2xl overflow-hidden border border-white/20 shadow-2xl"
            >
              <Image
                src="/screenshots/real/csv-import.png"
                alt="Tradinglekha Real Broker CSV Ingestion Feature Expanded"
                fill
                className="object-contain"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
