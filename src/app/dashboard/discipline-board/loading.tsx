import React from "react";

export default function DisciplineBoardLoading() {
  return (
    <div
      className="space-y-5 animate-pulse max-w-[1400px] mx-auto pb-10 font-sans"
      aria-busy="true"
      aria-label="Loading Discipline Board"
    >
      {/* Top Header + Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1.5">
          <div className="h-7 sm:h-8 w-44 rounded-lg bg-secondary/85" />
          <div className="h-3 w-64 max-w-full rounded bg-secondary/50" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-9 w-32 rounded-xl bg-secondary/65 border border-border/60" />
          <div className="h-9 w-9 rounded-xl bg-secondary/55 border border-border/60" />
        </div>
      </div>

      {/* UnifiedDisciplineHero Skeleton (exact 2-panel structure) */}
      <section className="w-full rounded-[24px] sm:rounded-[32px] border border-border/70 bg-card p-3 sm:p-4 flex flex-col lg:flex-row gap-4">
        {/* Left Ring Dial Card */}
        <div className="w-full lg:w-[372px] xl:w-[388px] shrink-0 rounded-[20px] sm:rounded-[24px] bg-secondary/35 p-4 sm:p-6 flex flex-col items-center gap-4">
          <div className="w-full flex items-center justify-between">
            <div className="h-4 w-32 rounded bg-secondary/80" />
          </div>

          <div className="relative w-[228px] h-[228px] sm:w-[272px] sm:h-[272px] flex items-center justify-center">
            <div className="w-full h-full rounded-full border-[18px] border-secondary/70" />
            <div className="absolute flex flex-col items-center gap-2">
              <div className="h-3 w-20 rounded bg-secondary/60" />
              <div className="h-14 sm:h-16 w-24 rounded-xl bg-secondary/85" />
              <div className="h-3 w-16 rounded bg-secondary/50" />
            </div>
          </div>

          <div className="flex items-center justify-center gap-2">
            <div className="h-7 w-24 rounded-full bg-secondary/70" />
            <div className="h-7 w-28 rounded-full bg-secondary/60" />
          </div>

          <div className="h-3 w-56 max-w-full rounded bg-secondary/45" />
        </div>

        {/* Right 6 Weighted Pillars Panel */}
        <div className="flex-1 min-w-0 flex flex-col justify-between gap-5 p-2 sm:p-3 lg:pl-2">
          <div className="space-y-4">
            <div className="flex items-end justify-between gap-3">
              <div className="space-y-1.5">
                <div className="h-5 w-36 rounded bg-secondary/85" />
                <div className="h-3.5 w-52 max-w-full rounded bg-secondary/50" />
              </div>
              <div className="h-6 w-24 rounded-md bg-secondary/75" />
            </div>

            {/* Mobile Compact Pillar List (< sm) */}
            <div className="sm:hidden divide-y divide-border/60 rounded-[18px] border border-border/70 bg-card overflow-hidden">
              {[1, 2, 3, 4, 5, 6].map((idx) => (
                <div key={idx} className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-secondary/75 shrink-0" />
                    <div className="space-y-1.5">
                      <div className="h-3.5 w-28 rounded bg-secondary/80" />
                      <div className="h-2.5 w-20 rounded bg-secondary/45" />
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="h-4 w-9 rounded bg-secondary/75" />
                    <div className="h-5 w-14 rounded-full bg-secondary/60" />
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop 2-Column Pillar Cards Grid */}
            <div className="hidden sm:grid sm:grid-cols-2 gap-3">
              {[1, 2, 3, 4, 5, 6].map((idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-[20px] border border-border/70 bg-card flex flex-col gap-3.5"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-secondary/75 shrink-0" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-4 w-32 rounded bg-secondary/80" />
                      <div className="h-3 w-24 rounded bg-secondary/50" />
                    </div>
                    <div className="flex flex-col items-end gap-1.5">
                      <div className="h-5 w-10 rounded bg-secondary/80" />
                      <div className="h-4 w-14 rounded-full bg-secondary/60" />
                    </div>
                  </div>
                  <div className="h-2 w-full rounded-full bg-secondary/55" />
                </div>
              ))}
            </div>
          </div>

          {/* Bottom Biggest Gain Available Banner */}
          <div className="flex items-center gap-3.5 px-4 py-3.5 rounded-[20px] bg-secondary/35 border border-border/70">
            <div className="w-9 h-9 rounded-xl bg-secondary/75 shrink-0" />
            <div className="flex-1 space-y-1.5">
              <div className="h-3 w-32 rounded bg-secondary/55" />
              <div className="h-4 w-48 max-w-full rounded bg-secondary/75" />
            </div>
            <div className="h-6 w-16 rounded-full bg-secondary/65 shrink-0" />
          </div>
        </div>
      </section>

      {/* Tab Strip + Content Skeleton */}
      <div className="flex items-center gap-2 overflow-hidden">
        {[1, 2, 3, 4].map((t) => (
          <div key={t} className="h-9 w-24 rounded-xl bg-secondary/60 shrink-0" />
        ))}
      </div>
      <div className="h-56 w-full rounded-2xl border border-border/60 bg-card" />
    </div>
  );
}
