import React from "react";

export default function PersonaLoading() {
  return (
    <div
      className="min-h-screen w-full bg-background flex flex-col items-center px-4 py-6 sm:py-10 gap-5 animate-pulse"
      aria-busy="true"
      aria-label="Loading trader persona"
    >
      {/* Top Minimal Brand / Controls Bar */}
      <div className="w-full max-w-[460px] flex items-center justify-between gap-3">
        <div className="h-5 w-28 rounded-md bg-secondary/75" />
        <div className="flex items-center gap-2">
          <div className="h-8 w-20 rounded-full bg-secondary/65" />
          <div className="h-8 w-8 rounded-full bg-secondary/55" />
        </div>
      </div>

      {/* 9:16 Vertical Persona Card Skeleton */}
      <div className="w-full max-w-[420px] aspect-[9/16] max-h-[740px] rounded-3xl border border-border/70 bg-card shadow-xl p-6 sm:p-8 flex flex-col items-center justify-between">
        {/* Top Brand Heading */}
        <div className="h-3.5 w-32 rounded bg-secondary/70" />

        {/* Hero Title: DAILY / P&L CARD */}
        <div className="flex flex-col items-center gap-2.5 w-full">
          <div className="h-9 sm:h-11 w-40 rounded-xl bg-secondary/85" />
          <div className="h-9 sm:h-11 w-52 rounded-xl bg-secondary/85" />
          <div className="mt-2 h-6 w-48 rounded-lg bg-secondary/65" />
          <div className="h-3 w-24 rounded bg-secondary/45" />
        </div>

        {/* Center Visual / Stat Block */}
        <div className="w-40 h-40 sm:w-48 sm:h-48 rounded-3xl bg-secondary/45 border border-border/50" />

        {/* Bottom Stats + CTA Pill */}
        <div className="w-full space-y-4">
          <div className="grid grid-cols-3 gap-2">
            <div className="h-14 rounded-xl bg-secondary/55" />
            <div className="h-14 rounded-xl bg-secondary/55" />
            <div className="h-14 rounded-xl bg-secondary/55" />
          </div>
          <div className="h-10 w-44 mx-auto rounded-full bg-secondary/70" />
        </div>
      </div>

      {/* Action Buttons Below Card */}
      <div className="w-full max-w-[420px] flex items-center justify-center gap-2.5">
        <div className="h-10 flex-1 rounded-xl bg-secondary/65" />
        <div className="h-10 flex-1 rounded-xl bg-secondary/55" />
      </div>
    </div>
  );
}
