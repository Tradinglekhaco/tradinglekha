import React from "react";

export default function DisciplineBoardLoading() {
  return (
    <div className="space-y-5 animate-pulse max-w-[1400px] mx-auto" aria-busy="true" aria-label="Loading Discipline Tracker">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="h-7 w-44 rounded-lg bg-secondary/80" />
        <div className="h-9 w-36 rounded-xl bg-secondary/60" />
      </div>

      {/* Discipline Hero Score Card */}
      <div className="rounded-2xl border border-border/60 bg-card/70 p-6 flex flex-col sm:flex-row items-center gap-6">
        <div className="h-28 w-28 shrink-0 rounded-full border-[10px] border-secondary/70" />
        <div className="flex-1 w-full space-y-3">
          <div className="h-5 w-48 rounded bg-secondary/80" />
          <div className="h-3.5 w-3/4 rounded bg-secondary/50" />
          <div className="flex gap-2 pt-1">
            <div className="h-7 w-24 rounded-full bg-secondary/60" />
            <div className="h-7 w-28 rounded-full bg-secondary/50" />
          </div>
        </div>
      </div>

      {/* 6-Pillar Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[1, 2, 3, 4, 5, 6].map((pillar) => (
          <div key={pillar} className="rounded-2xl border border-border/60 bg-card/70 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="h-4 w-32 rounded bg-secondary/75" />
              <div className="h-5 w-12 rounded-full bg-secondary/60" />
            </div>
            <div className="h-2.5 w-full rounded-full bg-secondary/45" />
            <div className="h-3 w-4/5 rounded bg-secondary/40" />
          </div>
        ))}
      </div>
    </div>
  );
}
