import React from "react";

export default function CalendarLoading() {
  return (
    <div className="space-y-5 animate-pulse max-w-[1400px] mx-auto" aria-busy="true" aria-label="Loading calendar">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="h-7 w-36 rounded-lg bg-secondary/80" />
          <div className="h-8 w-36 rounded-full bg-secondary/60" />
        </div>
        <div className="h-9 w-44 rounded-xl bg-secondary/60" />
      </div>

      {/* Calendar Grid (7 days + weekly summary) */}
      <div className="rounded-2xl border border-border/60 bg-card/70 p-4 space-y-3">
        <div className="grid grid-cols-7 sm:grid-cols-8 gap-2">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((h) => (
            <div key={h} className="h-6 rounded bg-secondary/55" />
          ))}
        </div>
        {[1, 2, 3, 4, 5].map((week) => (
          <div key={week} className="grid grid-cols-7 sm:grid-cols-8 gap-2">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((day) => (
              <div key={day} className="h-20 sm:h-24 rounded-xl bg-secondary/35" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
