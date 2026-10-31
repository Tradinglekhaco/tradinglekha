import React from "react";

export default function DashboardLoading() {
  return (
    <div className="w-full fixed top-0 left-0 right-0 z-50 pointer-events-none" aria-hidden="true">
      <div className="h-[2.5px] w-full bg-emerald-500/20 overflow-hidden">
        <div className="h-full bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-500 animate-pulse w-full shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
      </div>
    </div>
  );
}
