import React from "react";

export default function ScreenshotsLoading() {
  return (
    <div className="space-y-5 animate-pulse max-w-[1400px] mx-auto" aria-busy="true" aria-label="Loading screenshots">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="h-7 w-40 rounded-lg bg-secondary/80" />
        <div className="h-9 w-48 rounded-xl bg-secondary/60" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {[1, 2, 3, 4, 5, 6].map((item) => (
          <div key={item} className="rounded-2xl border border-border/60 bg-card/70 overflow-hidden">
            <div className="aspect-video w-full bg-secondary/50" />
            <div className="p-4 space-y-2">
              <div className="h-4 w-32 rounded bg-secondary/75" />
              <div className="h-3 w-24 rounded bg-secondary/45" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
