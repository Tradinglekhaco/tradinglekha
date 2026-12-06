import React from "react";

export default function JournalLoading() {
  return (
    <div className="space-y-5 animate-pulse max-w-[1400px] mx-auto" aria-busy="true" aria-label="Loading trade logs">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-36 rounded-lg bg-secondary/80" />
          <div className="h-3.5 w-56 rounded bg-secondary/50" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-9 w-28 rounded-xl bg-secondary/60" />
          <div className="h-9 w-28 rounded-xl bg-secondary/70" />
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-border/60 bg-card/70 p-3">
        <div className="h-9 flex-1 min-w-[200px] rounded-xl bg-secondary/50" />
        <div className="h-9 w-28 rounded-xl bg-secondary/50" />
        <div className="h-9 w-28 rounded-xl bg-secondary/50" />
      </div>

      {/* Trade Logs Table */}
      <div className="rounded-2xl border border-border/60 bg-card/70 overflow-hidden">
        <div className="h-11 bg-secondary/45 border-b border-border/50" />
        <div className="p-4 space-y-3">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((row) => (
            <div key={row} className="h-12 w-full rounded-xl bg-secondary/35" />
          ))}
        </div>
      </div>
    </div>
  );
}
