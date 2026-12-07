"use client";

import React from "react";
import { motion } from "framer-motion";
import { Clock, Layers, ShieldCheck } from "lucide-react";
import { BrokerLogo } from "@/components/broker-logos";

interface MarqueeBrokerItem {
  id: string;
  name: string;
  category: string;
  useExistingLogo?: boolean;
}

const COMING_SOON_BROKERS: MarqueeBrokerItem[] = [
  { id: "mt4", name: "MT4", category: "MetaTrader 4" },
  { id: "mt5", name: "MT5", category: "MetaTrader 5" },
  { id: "zerodha", name: "Zerodha", category: "Indian Equity & F&O", useExistingLogo: true },
  { id: "xm", name: "XM", category: "Global Forex & CFDs" },
  { id: "angelone", name: "Angel One", category: "Indian Equity & F&O", useExistingLogo: true },
  { id: "vantage", name: "Vantage", category: "Global Forex & Indices" },
  { id: "fundingroom", name: "The Funding Room", category: "Prop Firm" },
  { id: "fundednext", name: "FundedNext", category: "Prop Firm" },
  { id: "sharkfunded", name: "Shark Funded", category: "Prop Firm" },
  { id: "dhan", name: "Dhan", category: "Indian Equity & F&O", useExistingLogo: true },
];

function MarqueeBrokerIcon({ item }: { item: MarqueeBrokerItem }) {
  if (item.useExistingLogo) {
    return <BrokerLogo brokerId={item.id} size={30} className="shrink-0 rounded-lg" />;
  }

  switch (item.id) {
    case "mt4":
      return (
        <svg width="30" height="30" viewBox="0 0 48 48" fill="none" className="shrink-0">
          <rect width="48" height="48" rx="12" fill="#1E3A8A" />
          <path d="M12 31L18 19L24 26L30 16L36 24" stroke="#38BDF8" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <text x="24" y="40" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="800" fontFamily="system-ui, sans-serif">
            MT4
          </text>
        </svg>
      );
    case "mt5":
      return (
        <svg width="30" height="30" viewBox="0 0 48 48" fill="none" className="shrink-0">
          <rect width="48" height="48" rx="12" fill="#0F172A" />
          <path d="M12 30L18 18L24 25L30 15L36 22" stroke="#10B981" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <text x="24" y="40" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="800" fontFamily="system-ui, sans-serif">
            MT5
          </text>
        </svg>
      );
    case "xm":
      return (
        <svg width="30" height="30" viewBox="0 0 48 48" fill="none" className="shrink-0">
          <rect width="48" height="48" rx="12" fill="#111113" />
          <path d="M11 16L21 32M21 16L11 32" stroke="#EF4444" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M25 32V16L31 25L37 16V32" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "vantage":
      return (
        <svg width="30" height="30" viewBox="0 0 48 48" fill="none" className="shrink-0">
          <rect width="48" height="48" rx="12" fill="#0B1F3A" />
          <path d="M12 15L24 34L36 15" stroke="#F97316" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M19 15L24 23L29 15" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "fundingroom":
      return (
        <svg width="30" height="30" viewBox="0 0 48 48" fill="none" className="shrink-0">
          <rect width="48" height="48" rx="12" fill="#18181B" />
          <rect x="11" y="12" width="26" height="24" rx="5" stroke="#10B981" strokeWidth="2.6" />
          <path d="M18 30V18H28M18 24H25" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "fundednext":
      return (
        <svg width="30" height="30" viewBox="0 0 48 48" fill="none" className="shrink-0">
          <rect width="48" height="48" rx="12" fill="#1D4ED8" />
          <path d="M14 32V16H26M14 24H23" stroke="#FFFFFF" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M29 32V18L36 32V16" stroke="#93C5FD" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "sharkfunded":
      return (
        <svg width="30" height="30" viewBox="0 0 48 48" fill="none" className="shrink-0">
          <rect width="48" height="48" rx="12" fill="#020617" />
          <path d="M13 33C17 20 26 14 34 13C31 20 31 26 35 33H13Z" fill="#06B6D4" />
          <path d="M18 33C21 25 25 21 30 19" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    default:
      return <BrokerLogo brokerId={item.id} size={30} className="shrink-0 rounded-lg" />;
  }
}

export function BrokerComingSoonMarquee({ tier }: { tier?: string | null }) {
  const normalizedTier = String(tier || "basic").toLowerCase();
  const profileNote =
    normalizedTier === "premium"
      ? "3 Profiles Unlocked"
      : normalizedTier === "pro"
      ? "2 Profiles Unlocked"
      : "1 Profile (Essential)";

  const rows: MarqueeBrokerItem[][] = [
    COMING_SOON_BROKERS.slice(0, 4), // MT4, MT5, Zerodha, XM
    COMING_SOON_BROKERS.slice(4, 7), // Angel One, Vantage, The Funding Room
    COMING_SOON_BROKERS.slice(7, 10), // FundedNext, Shark Funded, Dhan
  ];

  return (
    <div className="bg-card rounded-2xl border border-border/80 shadow-xs overflow-hidden relative">
      {/* Subtle top highlight hairline */}
      <div className="p-5 sm:p-6 border-b border-border/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <Layers size={15} className="text-foreground shrink-0" />
            <h3 className="text-sm font-bold tracking-tight text-foreground">
              Broker Auto-Sync &amp; Profile Allocation
            </h3>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-secondary border border-border text-[10px] font-mono font-bold uppercase tracking-wider text-foreground">
              <Clock size={10} className="text-emerald-500" />
              <span>Coming Soon · 10 Brokers</span>
            </span>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Automated read-only trade sync, real-time webhooks, and isolated per-profile allocation across 10 brokers are launching soon.
          </p>
        </div>

        <span className="text-[11px] font-mono font-semibold px-2.5 py-1 rounded-full bg-secondary border border-border text-foreground/85 shrink-0 self-start sm:self-center">
          {profileNote}
        </span>
      </div>

      {/* 3-Row Alternating Sliding Broker Marquee */}
      <div className="py-6 px-2 sm:px-4 bg-secondary/20 space-y-3 [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
        {rows.map((rowBrokers, rowIdx) => {
          const track = [...rowBrokers, ...rowBrokers, ...rowBrokers, ...rowBrokers];
          const isReverse = rowIdx % 2 === 1;
          const duration = rowIdx === 0 ? 28 : rowIdx === 1 ? 32 : 30;

          return (
            <div key={rowIdx} className="overflow-hidden w-full">
              <motion.div
                className="flex items-center gap-3 w-max"
                animate={{ x: isReverse ? ["-50%", "0%"] : ["0%", "-50%"] }}
                transition={{
                  repeat: Infinity,
                  repeatType: "loop",
                  duration,
                  ease: "linear",
                }}
              >
                {track.map((broker, idx) => (
                  <div
                    key={`row-${rowIdx}-${broker.id}-${idx}`}
                    className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-card border border-border/80 shadow-2xs shrink-0"
                  >
                    <MarqueeBrokerIcon item={broker} />
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-foreground block leading-tight whitespace-nowrap">
                        {broker.name}
                      </span>
                      <span className="text-[10px] text-muted-foreground block leading-tight whitespace-nowrap mt-0.5">
                        {broker.category}
                      </span>
                    </div>
                  </div>
                ))}
              </motion.div>
            </div>
          );
        })}
      </div>

      {/* Footer Status Strip */}
      <div className="px-5 sm:px-6 py-3.5 border-t border-border/60 bg-card flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck size={13} className="text-emerald-500 shrink-0" />
          <span>Read-only broker sync · Manual logging &amp; CSV imports remain fully active.</span>
        </span>
        <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground/80">
          10 Brokers Launching Soon
        </span>
      </div>
    </div>
  );
}
