import React from "react";

export default function PlaybookLoading() {
  return (
    <div className="space-y-5 animate-pulse max-w-[1400px] mx-auto" aria-busy="true" aria-label="Loading playbook">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-36 rounded-lg bg-secondary/80" />
          <div className="h-3.5 w-60 rounded bg-secondary/50" />
        </div>
        <div className="h-9 w-32 rounded-xl bg-secondary/70" />
      </div>

      {/* Playbook Strategy Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[1, 2, 3, 4, 5, 6].map((card) => (
          <div key={card} className="rounded-2xl border border-border/60 bg-card/70 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="h-5 w-36 rounded bg-secondary/80" />
              <div className="h-6 w-16 rounded-full bg-secondary/60" />
            </div>
            <div className="space-y-2">
              <div className="h-3 w-full rounded bg-secondary/45" />
              <div className="h-3 w-4/5 rounded bg-secondary/40" />
            </div>
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border/40">
              <div className="h-8 rounded-lg bg-secondary/45" />
              <div className="h-8 rounded-lg bg-secondary/45" />
              <div className="h-8 rounded-lg bg-secondary/45" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
