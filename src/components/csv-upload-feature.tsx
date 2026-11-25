"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useTheme } from "next-themes";
import { motion, AnimatePresence } from "framer-motion";
import {
  FileSpreadsheet,
  CheckCircle2,
  Zap,
  ShieldCheck,
  Layers,
  ArrowRight,
  Maximize2,
} from "lucide-react";

const BROKERS = [
  "Zerodha Kite",
  "Groww",
  "Angel One",
  "Upstox",
  "Dhan",
  "Fyers",
];

const CSV_ADVANTAGES = [
  {
    icon: <Zap className="w-4 h-4 text-emerald-500" />,
    title: "1-Click Bulk Ingestion",
    desc: "Parse 500+ trades in under 400ms with zero manual entry.",
  },
  {
    icon: <ShieldCheck className="w-4 h-4 text-emerald-500" />,
    title: "Exact STT & Fee Deduction",
    desc: "Auto-extracts STT, GST, and brokerage for true Net P&L.",
  },
  {
    icon: <Layers className="w-4 h-4 text-emerald-500" />,
    title: "Multi-Account Routing",
    desc: "Route trades cleanly into isolated F&O, Swing, or Prop slots.",
  },
  {
    icon: <CheckCircle2 className="w-4 h-4 text-emerald-500" />,
    title: "Smart Duplicate Shield",
    desc: "Re-importing statements automatically skips duplicate trades.",
  },
];

export function CsvUploadFeature() {
  const [isZoomed, setIsZoomed] = useState(false);
  const { resolvedTheme } = useTheme();
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    setIsMobile(mq.matches);
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  const zoomedSrc = `/screenshots/showcase/csv-import-${isMobile ? "mobile" : "desktop"}-${
    resolvedTheme === "dark" ? "dark" : "light"
  }.png`;

  return (
    <section className="w-full max-w-[1240px] mx-auto px-4 sm:px-6 py-8 md:py-14 font-sans relative">
      {/* Background glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-emerald-500/10 rounded-full blur-[120px] pointer-events-none -z-10" />

      {/* Compact Header so screenshot stays visible in the same screen */}
      <div className="flex flex-col items-center text-center max-w-2xl mx-auto mb-8">
        <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-foreground mb-2">
          Drop your broker CSV.{" "}
          <span className="text-emerald-500">We handle the rest.</span>
        </h2>
        <p className="text-sm sm:text-base text-muted-foreground">
          Export your tradebook from Zerodha, Groww, Angel One, or Upstox—parsed in milliseconds.
        </p>
      </div>

      {/* Main Showcase Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Left: Theme & Viewport-Aware CSV Import Screenshot */}
        <div className="lg:col-span-7 flex flex-col gap-3">
          <div className="relative group rounded-2xl border border-border bg-card shadow-xl overflow-hidden">
            <div className="h-9 bg-secondary/70 border-b border-border/80 flex items-center justify-between px-4">
              <div className="text-[11px] font-mono text-muted-foreground flex items-center gap-1.5">
                <FileSpreadsheet size={12} className="text-emerald-500" />
                <span>tradinglekha.com/dashboard/journal • CSV Import</span>
              </div>
              <button
                type="button"
                onClick={() => setIsZoomed(true)}
                className="text-muted-foreground hover:text-foreground transition-colors p-1 cursor-pointer"
                title="Expand screenshot preview"
              >
                <Maximize2 size={13} />
              </button>
            </div>

            <div
              onClick={() => setIsZoomed(true)}
              className="relative w-full aspect-[9/16] max-h-[540px] md:max-h-none md:aspect-[16/10] overflow-hidden bg-muted/20 cursor-zoom-in"
            >
              {/* Desktop Light */}
              <Image
                src="/screenshots/showcase/csv-import-desktop-light.png"
                alt="Tradinglekha CSV Import Desktop Light"
                fill
                sizes="(max-width: 1024px) 100vw, 60vw"
                className="object-contain object-top hidden md:block dark:hidden"
                priority
              />
              {/* Desktop Dark */}
              <Image
                src="/screenshots/showcase/csv-import-desktop-dark.png"
                alt="Tradinglekha CSV Import Desktop Dark"
                fill
                sizes="(max-width: 1024px) 100vw, 60vw"
                className="object-contain object-top hidden md:dark:block"
                priority
              />
              {/* Mobile Light */}
              <Image
                src="/screenshots/showcase/csv-import-mobile-light.png"
                alt="Tradinglekha CSV Import Mobile Light"
                fill
                sizes="390px"
                className="object-contain object-top block md:hidden dark:hidden"
                priority
              />
              {/* Mobile Dark */}
              <Image
                src="/screenshots/showcase/csv-import-mobile-dark.png"
                alt="Tradinglekha CSV Import Mobile Dark"
                fill
                sizes="390px"
                className="object-contain object-top hidden dark:block md:dark:hidden"
                priority
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-muted-foreground mr-1">Supports:</span>
            {BROKERS.map((name) => (
              <span
                key={name}
                className="px-2.5 py-0.5 rounded-full bg-secondary border border-border text-[11px] font-semibold text-foreground"
              >
                {name}
              </span>
            ))}
          </div>
        </div>

        {/* Right: Compact Highlights */}
        <div className="lg:col-span-5 flex flex-col justify-between space-y-3">
          {CSV_ADVANTAGES.map((adv, idx) => (
            <div
              key={idx}
              className="p-4 rounded-2xl border border-border bg-card/60 hover:bg-card hover:border-emerald-500/40 transition-all shadow-xs"
            >
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 shrink-0">
                  {adv.icon}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-foreground mb-0.5">{adv.title}</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">{adv.desc}</p>
                </div>
              </div>
            </div>
          ))}

          <Link
            href="/auth/signup"
            className="w-full py-3 px-6 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-[0_4px_20px_rgba(16,185,129,0.25)] transition-all active:scale-[0.98]"
          >
            <span>Import Your Broker CSV for Free</span>
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>

      {/* Lightbox Modal */}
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
                src={zoomedSrc}
                alt="Tradinglekha CSV Import Expanded"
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
