"use client";

import React from "react";
import { motion } from "framer-motion";
import { BrokerLogo } from "@/components/broker-logos";

interface MarqueeBrokerItem {
  id: string;
  name: string;
  useExistingLogo?: boolean;
}

const FEATURED_PLATFORMS: MarqueeBrokerItem[] = [
  { id: "mt4", name: "MetaTrader 4" },
  { id: "mt5", name: "MetaTrader 5" },
];

const SLIDING_BROKERS: MarqueeBrokerItem[] = [
  { id: "zerodha", name: "Zerodha", useExistingLogo: true },
  { id: "xm", name: "XM" },
  { id: "angelone", name: "Angel One", useExistingLogo: true },
  { id: "vantage", name: "Vantage" },
  { id: "fundingroom", name: "The Funding Room" },
  { id: "fundednext", name: "FundedNext" },
  { id: "sharkfunded", name: "Shark Funded" },
  { id: "dhan", name: "Dhan", useExistingLogo: true },
];

function MarqueeBrokerIcon({ item, size = 28 }: { item: MarqueeBrokerItem; size?: number }) {
  if (item.useExistingLogo) {
    return <BrokerLogo brokerId={item.id} size={size} className="shrink-0 rounded-lg" />;
  }

  switch (item.id) {
    case "mt4":
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className="shrink-0">
          <rect width="48" height="48" rx="12" fill="#1E3A8A" />
          <path d="M12 31L18 19L24 26L30 16L36 24" stroke="#38BDF8" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <text x="24" y="40" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="800" fontFamily="system-ui, sans-serif">
            MT4
          </text>
        </svg>
      );
    case "mt5":
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className="shrink-0">
          <rect width="48" height="48" rx="12" fill="#0F172A" />
          <path d="M12 30L18 18L24 25L30 15L36 22" stroke="#10B981" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <text x="24" y="40" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="800" fontFamily="system-ui, sans-serif">
            MT5
          </text>
        </svg>
      );
    case "xm":
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className="shrink-0">
          <rect width="48" height="48" rx="12" fill="#111113" />
          <path d="M11 16L21 32M21 16L11 32" stroke="#EF4444" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M25 32V16L31 25L37 16V32" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "vantage":
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className="shrink-0">
          <rect width="48" height="48" rx="12" fill="#0B1F3A" />
          <path d="M12 15L24 34L36 15" stroke="#F97316" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M19 15L24 23L29 15" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "fundingroom":
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className="shrink-0">
          <rect width="48" height="48" rx="12" fill="#18181B" />
          <rect x="11" y="12" width="26" height="24" rx="5" stroke="#10B981" strokeWidth="2.6" />
          <path d="M18 30V18H28M18 24H25" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "fundednext":
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className="shrink-0">
          <rect width="48" height="48" rx="12" fill="#1D4ED8" />
          <path d="M14 32V16H26M14 24H23" stroke="#FFFFFF" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M29 32V18L36 32V16" stroke="#93C5FD" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "sharkfunded":
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className="shrink-0">
          <rect width="48" height="48" rx="12" fill="#020617" />
          <path d="M13 33C17 20 26 14 34 13C31 20 31 26 35 33H13Z" fill="#06B6D4" />
          <path d="M18 33C21 25 25 21 30 19" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    default:
      return <BrokerLogo brokerId={item.id} size={size} className="shrink-0 rounded-lg" />;
  }
}

export function BrokerComingSoonMarquee({
  tier,
  compact = false,
}: {
  tier?: string | null;
  compact?: boolean;
}) {
  const track = [...SLIDING_BROKERS, ...SLIDING_BROKERS, ...SLIDING_BROKERS];

  return (
    <div
      className={`relative w-full min-w-0 overflow-hidden border border-border/80 bg-gradient-to-b from-secondary/50 via-card to-secondary/40 dark:from-zinc-900/70 dark:via-[#0c0c0f] dark:to-zinc-900/60 text-center shadow-xs ${
        compact
          ? "rounded-lg px-4 sm:px-6 py-6 sm:py-7 flex flex-col justify-center h-full"
          : "rounded-3xl px-5 sm:px-8 py-10 sm:py-12"
      }`}
    >
      {/* Subtle ambient top glow */}
      <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-48 w-96 rounded-full bg-emerald-500/8 dark:bg-emerald-400/10 blur-3xl" />

      <div className={`relative z-10 w-full min-w-0 mx-auto ${compact ? "space-y-4" : "max-w-2xl space-y-6"}`}>
        {/* Eyebrow + Bold Centered Heading */}
        <div className={compact ? "space-y-1.5" : "space-y-2"}>
          <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-600 dark:text-emerald-400">
            Coming Soon · Connect In 60 Seconds
          </p>
          <h3
            className={`font-extrabold tracking-tight leading-[1.15] text-foreground ${
              compact ? "text-xl sm:text-2xl" : "text-2xl sm:text-3xl"
            }`}
          >
            Works With 10 Brokers
            <br />
            &amp; Prop Firms
          </h3>
        </div>

        {/* Row 1: Two Featured Platform Cards (MT4 & MT5) */}
        <div
          className={`grid grid-cols-2 mx-auto w-full ${
            compact ? "gap-2.5 max-w-md" : "gap-3.5 max-w-xl"
          }`}
        >
          {FEATURED_PLATFORMS.map((platform) => (
            <div
              key={platform.id}
              className={`flex items-center justify-center rounded-2xl bg-background/95 dark:bg-zinc-900/90 border border-border/80 shadow-xs min-w-0 ${
                compact ? "gap-2 px-3 py-2.5" : "gap-3 px-6 py-4"
              }`}
            >
              <MarqueeBrokerIcon item={platform} size={compact ? 24 : 32} />
              <span
                className={`font-extrabold tracking-tight text-foreground truncate ${
                  compact ? "text-xs sm:text-sm" : "text-base sm:text-lg"
                }`}
              >
                {platform.name}
              </span>
            </div>
          ))}
        </div>

        {/* Row 2: Smooth Horizontal Sliding Marquee of Remaining 8 Brokers */}
        <div className="w-full min-w-0 overflow-hidden py-1 [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
          <motion.div
            className="flex items-center gap-2.5 w-max"
            animate={{ x: ["0%", "-33.333%"] }}
            transition={{
              repeat: Infinity,
              repeatType: "loop",
              duration: 24,
              ease: "linear",
            }}
          >
            {track.map((broker, idx) => (
              <div
                key={`broker-${broker.id}-${idx}`}
                className={`flex items-center rounded-xl bg-background/95 dark:bg-zinc-900/90 border border-border/80 shadow-2xs shrink-0 ${
                  compact ? "gap-2 px-3 py-1.5" : "gap-2.5 px-4 py-2.5 rounded-2xl"
                }`}
              >
                <MarqueeBrokerIcon item={broker} size={compact ? 20 : 24} />
                <span
                  className={`font-bold text-foreground whitespace-nowrap ${
                    compact ? "text-[11px] sm:text-xs" : "text-xs sm:text-sm"
                  }`}
                >
                  {broker.name}
                </span>
              </div>
            ))}
          </motion.div>
        </div>

        {/* Clean Centered Trust Footer */}
        <div
          className={`pt-0.5 space-y-0.5 text-muted-foreground font-medium ${
            compact ? "text-[11px] sm:text-xs" : "text-xs sm:text-sm"
          }`}
        >
          <p>Secure &amp; encrypted</p>
          <p>Your funds stay with your broker</p>
        </div>
      </div>
    </div>
  );
}
