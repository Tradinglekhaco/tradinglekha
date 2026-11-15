"use client";

import React from "react";

export function MagicCard({
  children,
  className = "",
  glowColor, // Kept for API compatibility, not needed
}: {
  children: React.ReactNode;
  className?: string;
  glowColor?: string;
}) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-border/60 bg-card shadow-[0_1px_3px_rgba(0,0,0,0.03)] transition-all duration-200 hover:border-border hover:shadow-sm ${className}`}
    >
      <div className="relative z-10 h-full w-full flex flex-col">{children}</div>
    </div>
  );
}
