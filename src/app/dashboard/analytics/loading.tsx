import React from "react";

export default function AnalyticsLoading() {
  return (
    <div className="space-y-5 animate-pulse max-w-[1400px] mx-auto" aria-busy="true" aria-label="Loading analytics">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="h-7 w-40 rounded-lg bg-secondary/80" />
        <div className="h-9 w-56 rounded-full bg-secondary/60" />
      </div>

      {/* Tab Navigation Strip */}
      <div className="flex flex-wrap gap-2">
        {[1, 2, 3, 4, 5].map((tab) => (
          <div key={tab} className="h-9 w-24 rounded-full bg-secondary/55" />
        ))}
      </div>

      {/* 4 Summary Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[1, 2, 3, 4].map((card) => (
          <div key={card} className="rounded-2xl border border-border/60 bg-card/70 p-4 space-y-3">
            <div className="h-3 w-24 rounded bg-secondary/70" />
            <div className="h-7 w-20 rounded-lg bg-secondary/80" />
          </div>
        ))}
      </div>

      {/* 2x2 Chart Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {[1, 2, 3, 4].map((chart) => (
          <div key={chart} className="rounded-2xl border border-border/60 bg-card/70 p-5 h-72 flex flex-col justify-between">
            <div className="h-4 w-40 rounded bg-secondary/70" />
            <div className="h-48 w-full rounded-xl bg-secondary/35" />
          </div>
        ))}
      </div>
    </div>
  );
}
