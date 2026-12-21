import React from "react";

export default function DashboardLoading() {
  return (
    <div className="space-y-5 animate-pulse max-w-[1400px] mx-auto" aria-busy="true" aria-label="Loading dashboard">
      {/* Top Dashboard Controls Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="h-7 w-32 rounded-lg bg-secondary/80" />
          <div className="h-8 w-24 rounded-full bg-secondary/60" />
          <div className="h-8 w-8 rounded-lg bg-secondary/60" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-8 w-44 rounded-full bg-secondary/60" />
          <div className="h-8 w-28 rounded-full bg-secondary/50" />
        </div>
      </div>

      {/* Overtrading / Behavioral Alert Banner */}
      <div className="h-11 w-full rounded-2xl border border-border/50 bg-secondary/40" />

      {/* 8 KPI Cards (2 rows of 4) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
          <div
            key={i}
            className="rounded-2xl border border-border/60 bg-card/70 p-4 sm:p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="h-3 w-20 rounded bg-secondary/70" />
              <div className="h-4 w-12 rounded-full bg-secondary/50" />
            </div>
            <div className="h-7 w-24 rounded-lg bg-secondary/80" />
          </div>
        ))}
      </div>

      {/* Cumulative Equity (8 cols) + Profit Factor Gauge (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 rounded-2xl border border-border/60 bg-card/70 p-5 h-80 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div className="space-y-1.5">
              <div className="h-4 w-44 rounded bg-secondary/80" />
              <div className="h-3 w-36 rounded bg-secondary/50" />
            </div>
            <div className="h-7 w-20 rounded-lg bg-secondary/60" />
          </div>
          <div className="h-52 w-full rounded-xl bg-secondary/35" />
        </div>

        <div className="lg:col-span-4 rounded-2xl border border-border/60 bg-card/70 p-5 h-80 flex flex-col justify-between">
          <div className="h-4 w-28 rounded bg-secondary/80" />
          <div className="mx-auto h-40 w-40 rounded-full border-[14px] border-secondary/60" />
          <div className="flex items-center justify-between pt-2">
            <div className="h-4 w-20 rounded bg-secondary/60" />
            <div className="h-4 w-20 rounded bg-secondary/60" />
          </div>
        </div>
      </div>

      {/* Net Daily P&L Card */}
      <div className="rounded-xl border border-border/50 bg-card p-6 h-[340px] flex flex-col">
        <div className="flex items-center justify-between mb-4 border-b border-border/50 pb-4">
          <div className="h-4 w-28 rounded bg-secondary/80" />
          <div className="flex items-center gap-2">
            <div className="h-4 w-16 rounded bg-secondary/60" />
            <div className="h-8 w-28 rounded-md bg-secondary/70 border border-border/40" />
          </div>
        </div>
        <div className="grid grid-cols-2 px-2 py-1 border-b border-border/20 mb-2">
          <div className="h-3 w-10 rounded bg-secondary/60" />
          <div className="h-3 w-24 rounded bg-secondary/60 justify-self-end" />
        </div>
        <div className="space-y-1 flex-1 overflow-hidden">
          {[1, 2, 3, 4].map((row) => (
            <div key={row} className="flex items-center justify-between p-3 rounded-lg">
              <div className="h-4 w-24 rounded bg-secondary/50" />
              <div className="h-4 w-20 rounded bg-secondary/70" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
