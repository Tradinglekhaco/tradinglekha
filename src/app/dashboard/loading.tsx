import React from "react";

export default function DashboardLoading() {
  return (
    <div className="space-y-6 animate-pulse max-w-[1400px] mx-auto py-2">
      {/* Top Header Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-border/40">
        <div className="space-y-2">
          <div className="h-7 w-48 bg-muted rounded-md" />
          <div className="h-4 w-72 bg-muted/60 rounded-md" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-9 w-24 bg-muted rounded-lg" />
          <div className="h-9 w-32 bg-muted rounded-lg" />
        </div>
      </div>

      {/* Metric Cards Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="p-4 rounded-xl border border-border/50 bg-card/50 space-y-3">
            <div className="flex items-center justify-between">
              <div className="h-3.5 w-24 bg-muted/70 rounded" />
              <div className="h-4 w-4 bg-muted/50 rounded-full" />
            </div>
            <div className="h-8 w-32 bg-muted rounded-md" />
            <div className="h-3 w-20 bg-muted/50 rounded" />
          </div>
        ))}
      </div>

      {/* Main Content Area Skeleton */}
      <div className="rounded-xl border border-border/50 bg-card/40 p-6 space-y-4 min-h-[380px] flex flex-col justify-between">
        <div className="flex items-center justify-between border-b border-border/30 pb-4">
          <div className="h-5 w-40 bg-muted rounded" />
          <div className="flex gap-2">
            <div className="h-8 w-20 bg-muted/60 rounded-lg" />
            <div className="h-8 w-20 bg-muted/60 rounded-lg" />
          </div>
        </div>
        <div className="space-y-3 flex-1 py-4">
          <div className="h-4 w-full bg-muted/40 rounded" />
          <div className="h-4 w-5/6 bg-muted/30 rounded" />
          <div className="h-4 w-4/6 bg-muted/30 rounded" />
          <div className="h-4 w-3/4 bg-muted/40 rounded" />
        </div>
        <div className="h-10 w-full bg-muted/20 rounded-lg" />
      </div>
    </div>
  );
}
