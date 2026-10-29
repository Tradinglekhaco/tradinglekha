import React from "react";

/**
 * Minimal non-intrusive dashboard loading indicator.
 * Instead of unmounting the user's active page and flashing a coarse, full-page skeleton,
 * this provides a sleek top accent progress indicator while child routes resolve.
 * Static page structures remain intact and visually stable at all times.
 */
export default function DashboardLoading() {
  return (
    <div className="w-full fixed top-0 left-0 right-0 z-50 pointer-events-none" aria-hidden="true">
      <div className="h-0.5 w-full bg-primary/20 overflow-hidden">
        <div className="h-full bg-primary animate-pulse w-1/3" />
      </div>
    </div>
  );
}

