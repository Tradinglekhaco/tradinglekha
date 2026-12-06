"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { markLandingDashboardEntry } from "@/components/welcome-splash";
import { ScrollTextMorph } from "@/components/forgeui/text-morph";

const highlights = [
  "Free essential trading journal",
  "Personalized trader onboarding",
  "6-pillar discipline & leak analytics",
];

export function DeviceShowcaseCta({ isLoggedIn = false }: { isLoggedIn?: boolean }) {
  return (
    <section className="w-full relative z-20 overflow-x-clip font-sans">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-16 md:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          {/* Left Copy & CTA */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="lg:col-span-5 flex flex-col items-start min-w-0"
          >
            <h2 className="text-[28px] sm:text-5xl md:text-[56px] lg:text-[64px] font-bold tracking-tighter text-foreground leading-[1.15] break-words">
              <ScrollTextMorph text="Join disciplined traders growing with" />{" "}
              <span className="text-emerald-500">
                <ScrollTextMorph text="Tradinglekha." delay={0.22} />
              </span>
            </h2>

            <ul className="mt-6 space-y-3">
              {highlights.map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-3 text-sm sm:text-base font-medium text-muted-foreground"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="mt-8 flex flex-wrap items-center gap-3 w-full sm:w-auto">
              <Link
                href="/about"
                className="w-full sm:w-auto rounded-full px-7 py-3.5 sm:py-4 font-semibold tracking-tight text-[15px] border border-border/80 bg-background/60 backdrop-blur-md text-foreground hover:bg-muted/60 transition-all inline-flex items-center justify-center"
              >
                Learn more
              </Link>
              <Link
                href={isLoggedIn ? "/dashboard" : "/auth/signup"}
                onClick={() => {
                  if (isLoggedIn) markLandingDashboardEntry();
                }}
                className="w-full sm:w-auto bg-emerald-500 hover:bg-emerald-600 text-white rounded-full px-8 py-3.5 sm:py-4 font-bold tracking-tight text-[15px] hover:scale-105 transition-all shadow-[0_8px_30px_rgba(16,185,129,0.25)] inline-flex items-center justify-center gap-2"
              >
                <span>{isLoggedIn ? "Go to Dashboard" : "Get Started"}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </motion.div>

          {/* Right Overlapping Desktop + Mobile Mockups */}
          <motion.div
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.6, delay: 0.1, ease: "easeOut" }}
            className="lg:col-span-7 relative"
          >
            <div className="relative min-h-[220px] sm:min-h-[360px] md:min-h-[420px] flex items-center w-full">
              {/* Desktop / Tablet Frame (contained fluidly so it never clips on 15.6" or smaller screens) */}
              <div className="ml-auto w-[calc(100%-2.25rem)] sm:w-[calc(100%-5rem)] lg:w-[calc(100%-6rem)] rounded-xl sm:rounded-2xl border-[4px] sm:border-[7px] border-zinc-900 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-2xl overflow-hidden">
                <img
                  src="/screenshots/cta/cta-desktop.png"
                  alt="Tradinglekha Desktop Dashboard"
                  className="w-full h-auto block object-cover object-left-top dark:hidden"
                />
                <img
                  src="/screenshots/cta/cta-desktop-dark.png"
                  alt="Tradinglekha Desktop Dashboard"
                  className="w-full h-auto hidden dark:block object-cover object-left-top"
                />
              </div>

              {/* Overlapping Mobile Phone Frame */}
              <div className="absolute left-0 sm:left-2 bottom-0 sm:bottom-2 z-10 w-[28%] min-w-[96px] max-w-[205px] rounded-[20px] sm:rounded-[32px] border-[4px] sm:border-[7px] border-zinc-900 dark:border-zinc-800 bg-zinc-950 shadow-[0_24px_60px_rgba(0,0,0,0.35)] overflow-hidden">
                {/* Notch / Dynamic Island */}
                <div className="pointer-events-none absolute top-1.5 sm:top-2 left-1/2 -translate-x-1/2 z-20 h-3 sm:h-3.5 w-14 sm:w-16 rounded-full bg-zinc-950" />

                <img
                  src="/screenshots/cta/cta-mobile.png"
                  alt="Tradinglekha Mobile Dashboard"
                  className="w-full h-auto block object-cover object-top dark:hidden"
                />
                <img
                  src="/screenshots/cta/cta-mobile-dark.png"
                  alt="Tradinglekha Mobile Dashboard"
                  className="w-full h-auto hidden dark:block object-cover object-top"
                />

                {/* Bottom Home Indicator */}
                <div className="pointer-events-none absolute bottom-1.5 left-1/2 -translate-x-1/2 z-20 h-1 w-16 sm:w-20 rounded-full bg-zinc-400/70 dark:bg-zinc-500/70" />
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
