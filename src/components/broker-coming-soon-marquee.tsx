"use client";

import React from "react";
import { motion } from "framer-motion";
import { Clock } from "lucide-react";
import { SUPPORTED_BROKERS } from "@/lib/brokers/types";
import { BrokerLogo } from "@/components/broker-logos";

export function BrokerComingSoonMarquee({ tier }: { tier?: string | null }) {
  const normalizedTier = String(tier || "basic").toLowerCase();
  const profileNote =
    normalizedTier === "premium"
      ? "3 Profiles Unlocked"
      : normalizedTier === "pro"
      ? "2 Profiles Unlocked"
      : "1 Profile (Essential)";

  const total = SUPPORTED_BROKERS.length;
  const chunkSize = Math.max(1, Math.ceil(total / 3));
  const rows = [0, 1, 2].map((rowIdx) => {
    const slice = SUPPORTED_BROKERS.slice(rowIdx * chunkSize, (rowIdx + 1) * chunkSize);
    return slice.length > 0 ? slice : SUPPORTED_BROKERS.slice(0, chunkSize);
  });

  return (
    <div className="bg-card rounded-3xl border border-border/80 shadow-xs p-5 sm:p-7 space-y-5 overflow-hidden relative">
      {/* Compact Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-border/60 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-sm sm:text-base font-bold tracking-tight text-foreground">
              Broker Auto-Sync &amp; Profile Allocation
            </h3>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 text-[10px] font-bold uppercase tracking-wider">
              <Clock size={11} />
              <span>Coming Soon · 15+ Brokers</span>
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            Direct read-only broker sync and isolated per-profile allocation are launching soon.
          </p>
        </div>

        <span className="text-[11px] font-mono font-semibold px-2.5 py-1 rounded-full bg-secondary border border-border text-foreground/85 shrink-0 self-start sm:self-center">
          {profileNote}
        </span>
      </div>

      {/* 3-Row Alternating Sliding Broker Logo Carousel */}
      <div className="space-y-3 py-1 [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
        {rows.map((rowBrokers, rowIdx) => {
          const track = [...rowBrokers, ...rowBrokers, ...rowBrokers, ...rowBrokers];
          const isReverse = rowIdx % 2 === 1;
          const duration = rowIdx === 0 ? 28 : rowIdx === 1 ? 32 : 36;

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
                    className="flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-secondary/50 border border-border/80 shadow-2xs shrink-0"
                  >
                    <BrokerLogo brokerId={broker.id} size={26} />
                    <div className="min-w-0">
                      <span className="text-xs font-semibold text-foreground block leading-tight whitespace-nowrap">
                        {broker.shortName || broker.name}
                      </span>
                      <span className="text-[10px] text-muted-foreground block leading-tight whitespace-nowrap">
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

      <p className="text-[11px] text-muted-foreground text-center pt-1">
        Manual trade logging and CSV imports remain fully active across all trading profiles.
      </p>
    </div>
  );
}
