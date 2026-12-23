import React from "react";

export default function LeaderboardLoading() {
  return (
    <div
      className="max-w-[960px] mx-auto space-y-6 animate-pulse pb-24 md:pb-10 font-sans"
      aria-busy="true"
      aria-label="Loading leaderboard"
    >
      {/* Centered Header + Refresh Button + Dropdown & Pill Controls */}
      <div className="flex flex-col items-center space-y-3">
        <div className="inline-flex items-center justify-center gap-2.5">
          <div className="w-6 h-6 rounded-md bg-secondary/80" />
          <div className="h-7 sm:h-8 w-36 rounded-lg bg-secondary/85" />
          <div className="w-4 h-4 rounded-full bg-violet-500/35" />
          <div className="w-8 h-8 rounded-full bg-card border border-border/70" />
        </div>

        <div className="flex flex-nowrap items-center justify-center gap-2">
          <div className="h-8 sm:h-9 w-28 sm:w-32 rounded-xl bg-card border border-border/60" />
          <div className="h-8 sm:h-9 w-36 sm:w-44 rounded-xl bg-emerald-500/10 border border-emerald-500/20" />
        </div>
      </div>

      {/* Responsive Equal-Width Stepped Top-3 Podium (#2 | #1 tallest | #3 shortest) */}
      <div className="grid grid-cols-3 gap-2 sm:gap-5 items-end pt-4">
        {/* Rank #2 (Silver) */}
        <div className="order-1 rounded-2xl border border-slate-400/25 bg-card px-2 pt-4 pb-3 sm:px-4 sm:pt-7 sm:pb-5 flex flex-col items-center gap-1.5 sm:gap-2">
          <div className="h-3.5 w-6 rounded bg-secondary/60" />
          <div className="w-9 h-9 sm:w-13 sm:h-13 rounded-full bg-secondary/75" />
          <div className="h-3 w-14 sm:w-20 rounded bg-secondary/75" />
          <div className="h-2.5 w-10 sm:w-14 rounded bg-secondary/45" />
          <div className="h-5 sm:h-8 w-10 sm:w-16 rounded-lg bg-slate-400/20" />
          <div className="h-2 w-10 sm:w-14 rounded bg-secondary/40" />
        </div>

        {/* Rank #1 (Gold) */}
        <div className="order-2 rounded-2xl border border-amber-500/30 bg-card px-2 pt-5 pb-4 sm:px-5 sm:pt-8 sm:pb-6 flex flex-col items-center gap-1.5 sm:gap-2.5">
          <div className="h-3.5 w-8 rounded bg-amber-500/20" />
          <div className="w-11 h-11 sm:w-16 sm:h-16 rounded-full bg-secondary/80 shrink-0" />
          <div className="h-3.5 w-16 sm:w-24 rounded bg-secondary/80" />
          <div className="h-2.5 w-12 sm:w-16 rounded bg-secondary/50" />
          <div className="h-6 sm:h-10 w-12 sm:w-20 rounded-lg bg-amber-500/20" />
          <div className="h-2 w-12 sm:w-16 rounded bg-secondary/45" />
        </div>

        {/* Rank #3 (Bronze) */}
        <div className="order-3 rounded-2xl border border-orange-500/25 bg-card px-2 pt-3.5 pb-2 sm:px-4 sm:pt-6 sm:pb-3.5 flex flex-col items-center gap-1 sm:gap-1.5">
          <div className="h-3 w-6 rounded bg-secondary/60" />
          <div className="w-8 h-8 sm:w-12 sm:h-12 rounded-full bg-secondary/75" />
          <div className="h-3 w-14 sm:w-20 rounded bg-secondary/75" />
          <div className="h-2 w-10 sm:w-14 rounded bg-secondary/45" />
          <div className="h-5 sm:h-8 w-10 sm:w-14 rounded-lg bg-orange-500/20" />
          <div className="h-2 w-10 sm:w-14 rounded bg-secondary/40" />
        </div>
      </div>

      {/* Minimal Ranked Table */}
      <div className="rounded-2xl border border-border/70 bg-card overflow-hidden">
        <div className="flex items-center justify-between px-4 sm:px-6 py-2.5 border-b border-border/60 bg-secondary/30">
          <div className="h-3 w-12 rounded bg-secondary/65" />
          <div className="h-3 w-20 rounded bg-secondary/65" />
        </div>
        <div className="divide-y divide-border/50">
          {[1, 2, 3, 4, 5].map((row) => (
            <div key={row} className="px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-6 h-4 rounded bg-secondary/60" />
                <div className="w-8 h-8 rounded-full bg-secondary/75 shrink-0" />
                <div className="space-y-1.5">
                  <div className="h-3.5 w-28 sm:w-36 rounded bg-secondary/80" />
                  <div className="h-2.5 w-24 rounded bg-secondary/45" />
                </div>
              </div>
              <div className="h-6 w-12 rounded-md bg-secondary/70 shrink-0" />
            </div>
          ))}
        </div>
      </div>

      {/* Footnote */}
      <div className="flex justify-center">
        <div className="h-3 w-72 max-w-full rounded bg-secondary/45" />
      </div>

      {/* Compact Bottom Standing Dock Preview */}
      <div className="rounded-2xl border border-amber-500/25 bg-card px-4 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="hidden sm:block w-9 h-9 rounded-full bg-secondary/75" />
          <div className="space-y-1.5">
            <div className="h-3.5 w-28 rounded bg-secondary/80" />
            <div className="h-2.5 w-24 rounded bg-secondary/45" />
          </div>
        </div>
        <div className="hidden sm:block flex-1 max-w-[300px] space-y-1.5">
          <div className="h-2.5 w-40 rounded bg-secondary/50" />
          <div className="h-1 w-full rounded-full bg-secondary/60" />
        </div>
        <div className="space-y-1 flex flex-col items-end">
          <div className="h-6 w-12 rounded bg-amber-500/15" />
          <div className="h-2 w-10 rounded bg-secondary/45" />
        </div>
      </div>
    </div>
  );
}
