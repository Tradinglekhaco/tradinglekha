import React from "react";

export default function LeaderboardLoading() {
  return (
    <div className="space-y-5 animate-pulse max-w-[1400px] mx-auto" aria-busy="true" aria-label="Loading leaderboard">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="h-7 w-40 rounded-lg bg-secondary/80" />
        <div className="h-9 w-48 rounded-full bg-secondary/60" />
      </div>

      {/* Top 3 Podium Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[1, 2, 3].map((podium) => (
          <div key={podium} className="rounded-2xl border border-border/60 bg-card/70 p-5 flex items-center gap-4">
            <div className="h-12 w-12 shrink-0 rounded-full bg-secondary/75" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-28 rounded bg-secondary/80" />
              <div className="h-3 w-20 rounded bg-secondary/50" />
            </div>
            <div className="h-6 w-14 rounded-lg bg-secondary/65" />
          </div>
        ))}
      </div>

      {/* Ranked Table */}
      <div className="rounded-2xl border border-border/60 bg-card/70 p-4 space-y-3">
        {[1, 2, 3, 4, 5, 6, 7].map((row) => (
          <div key={row} className="h-12 w-full rounded-xl bg-secondary/35" />
        ))}
      </div>
    </div>
  );
}
