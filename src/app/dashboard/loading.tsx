import React from "react";

export default function DashboardLoading() {
  return (
    <div className="space-y-6 animate-pulse max-w-[1400px] mx-auto" aria-busy="true" aria-label="Loading page">
      {/* Header skeleton */}
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-6 w-44 rounded-lg bg-secondary/70" />
          <div className="h-3.5 w-64 rounded-md bg-secondary/50" />
        </div>
        <div className="h-9 w-24 rounded-xl bg-secondary/60" />
      </div>

      {/* Top summary cards skeleton */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="rounded-2xl border border-border/60 bg-card/70 p-4 sm:p-5 space-y-3"
          >
            <div className="h-3 w-20 rounded bg-secondary/70" />
            <div className="h-7 w-28 rounded-lg bg-secondary/80" />
            <div className="h-2.5 w-24 rounded bg-secondary/50" />
          </div>
        ))}
      </div>

      {/* Main content area skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 rounded-2xl border border-border/60 bg-card/70 p-5 h-72 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div className="h-4 w-36 rounded bg-secondary/70" />
            <div className="h-6 w-20 rounded-lg bg-secondary/60" />
          </div>
          <div className="h-48 w-full rounded-xl bg-secondary/40" />
        </div>
        <div className="lg:col-span-4 rounded-2xl border border-border/60 bg-card/70 p-5 h-72 space-y-3">
          <div className="h-4 w-28 rounded bg-secondary/70" />
          <div className="space-y-2.5 pt-2">
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="h-10 w-full rounded-xl bg-secondary/45" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
