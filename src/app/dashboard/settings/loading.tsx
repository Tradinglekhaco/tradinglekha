import React from "react";

export default function SettingsLoading() {
  return (
    <div className="space-y-5 animate-pulse max-w-[1100px] mx-auto" aria-busy="true" aria-label="Loading settings">
      <div className="h-7 w-44 rounded-lg bg-secondary/80" />

      {/* Profile Header Card */}
      <div className="rounded-2xl border border-border/60 bg-card/70 p-6 flex items-center gap-5">
        <div className="h-16 w-16 shrink-0 rounded-full bg-secondary/75" />
        <div className="flex-1 space-y-2">
          <div className="h-5 w-40 rounded bg-secondary/80" />
          <div className="h-3.5 w-56 rounded bg-secondary/50" />
        </div>
      </div>

      {/* Form Sections */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[1, 2, 3, 4].map((block) => (
          <div key={block} className="rounded-2xl border border-border/60 bg-card/70 p-5 space-y-3">
            <div className="h-4 w-32 rounded bg-secondary/75" />
            <div className="h-10 w-full rounded-xl bg-secondary/45" />
            <div className="h-10 w-full rounded-xl bg-secondary/45" />
          </div>
        ))}
      </div>
    </div>
  );
}
