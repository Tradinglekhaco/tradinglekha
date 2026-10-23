"use client";

import React, { memo } from "react";

export type PlanTier = "basic" | "pro" | "premium";

export interface PlanStyleConfig {
  id: PlanTier;
  label: string;
  badgeLabel: string;
  color: string;
  ringColor: string;
}

export const PLAN_STYLES: Record<PlanTier, PlanStyleConfig> = {
  basic: {
    id: "basic",
    label: "Basic",
    badgeLabel: "BASIC",
    color: "#8A8A8A",
    ringColor: "#8A8A8A",
  },
  pro: {
    id: "pro",
    label: "Pro",
    badgeLabel: "PRO",
    color: "#2563EB", // Blue
    ringColor: "#2563EB",
  },
  premium: {
    id: "premium",
    label: "Premium",
    badgeLabel: "PREMIUM",
    color: "#B8913A", // Golden
    ringColor: "#B8913A",
  },
};

export function normalizePlan(plan?: string | null): PlanTier {
  if (!plan) return "basic";
  const p = String(plan).toLowerCase().trim();
  if (p === "premium" || p === "elite" || p === "yearly") return "premium";
  if (p === "pro" || p === "monthly") return "pro";
  return "basic";
}

export function formatMemberNumber(userId?: string): string {
  if (!userId) return "TL-000142";
  let hash = 0;
  for (let i = 0; i < userId.length; i++) {
    hash = (hash * 31 + userId.charCodeAt(i)) >>> 0;
  }
  const num = (hash % 999999) + 1;
  return `TL-${String(num).padStart(6, "0")}`;
}

export function formatMemberSince(dateInput?: string | Date | null): string {
  if (!dateInput) return "Member since Oct 2026";
  const date = new Date(dateInput);
  if (isNaN(date.getTime())) return "Member since Oct 2026";
  const month = date.toLocaleString("en-US", { month: "short" });
  const year = date.getFullYear();
  return `Member since ${month} ${year}`;
}

// --------------------------------------------------------------------------
// 1. <PlanBadge plan size />
// Clean, crisp bold letters:
// Basic: Gray
// Pro: Blue
// Premium: Golden
// --------------------------------------------------------------------------
export interface PlanBadgeProps {
  plan?: string | null;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}

export const PlanBadge = memo(function PlanBadge({
  plan,
  size = "sm",
  className = "",
}: PlanBadgeProps) {
  const tier = normalizePlan(plan);
  const config = PLAN_STYLES[tier];

  let colorClass = "";
  if (tier === "basic") {
    // Gray
    colorClass = "text-zinc-500 dark:text-zinc-400";
  } else if (tier === "pro") {
    // Blue
    colorClass = "text-blue-600 dark:text-blue-400";
  } else {
    // Golden
    colorClass = "text-[#B8913A] dark:text-[#D4AF57]";
  }

  const sizeClass =
    size === "lg"
      ? "text-sm"
      : size === "md"
      ? "text-xs"
      : size === "xs"
      ? "text-[9px]"
      : "text-[11px]";

  return (
    <span
      data-plan={tier}
      className={`font-bold font-mono tracking-wider uppercase select-none ${sizeClass} ${colorClass} ${className}`}
    >
      {config.badgeLabel}
    </span>
  );
});

// --------------------------------------------------------------------------
// 2. <PlanAvatarRing plan> wrapping the avatar
// Basic: Gray 2px ring
// Pro: Blue 2px ring
// Premium: Golden 2px ring
// --------------------------------------------------------------------------
export interface PlanAvatarRingProps {
  plan?: string | null;
  children: React.ReactNode;
  className?: string;
  shape?: "circle" | "rounded-2xl" | "rounded-xl";
}

export const PlanAvatarRing = memo(function PlanAvatarRing({
  plan,
  children,
  className = "",
  shape = "circle",
}: PlanAvatarRingProps) {
  const tier = normalizePlan(plan);
  const config = PLAN_STYLES[tier];
  
  const isSquircle = shape === "rounded-2xl" || className.includes("rounded-2xl");
  const isRoundedXl = shape === "rounded-xl" || className.includes("rounded-xl");
  const roundedClass = isSquircle ? "rounded-2xl" : isRoundedXl ? "rounded-xl" : "rounded-full";

  return (
    <div
      data-plan={tier}
      className={`inline-flex ${roundedClass} p-[2.5px] transition-all duration-200 ${className}`}
      style={{
        boxShadow: `0 0 0 2px ${config.ringColor}`,
      }}
    >
      {children}
    </div>
  );
});

// --------------------------------------------------------------------------
// 3. <MembershipCard> on the profile page
// Minimal, clean information bar
// --------------------------------------------------------------------------
export interface MembershipCardProps {
  user: any;
  plan?: string | null;
  totalTrades?: number;
  className?: string;
}

export const MembershipCard = memo(function MembershipCard({
  user,
  plan,
  totalTrades,
  className = "",
}: MembershipCardProps) {
  const tier = normalizePlan(plan || user?.tier || (user?.isPro ? "pro" : "basic"));
  const memberNumber = formatMemberNumber(user?.id);
  const memberSince = formatMemberSince(user?.createdAt);
  const tradesCount =
    typeof totalTrades === "number"
      ? totalTrades
      : typeof user?.totalTrades === "number"
      ? user.totalTrades
      : user?._count?.trades ?? 0;

  let accentLineClass = "";
  if (tier === "basic") {
    accentLineClass = "border-t-2 border-t-zinc-400 dark:border-t-zinc-600";
  } else if (tier === "pro") {
    accentLineClass = "border-t-2 border-t-blue-500";
  } else {
    accentLineClass = "border-t-2 border-t-[#B8913A]";
  }

  return (
    <div
      data-plan={tier}
      className={`flex flex-wrap items-center justify-between gap-3 py-3.5 px-4 sm:px-5 rounded-xl bg-secondary/60 border border-border ${accentLineClass} text-xs ${className}`}
    >
      {/* Left: Plan in bold letters & Member ID */}
      <div className="flex items-center gap-3">
        <span className="text-[11px] font-medium text-muted-foreground uppercase font-mono tracking-wider">
          PLAN
        </span>
        <PlanBadge plan={tier} size="md" />
        <span className="text-muted-foreground/40">•</span>
        <span className="font-mono text-muted-foreground">{memberNumber}</span>
      </div>

      {/* Right: Join Date & Total Trades */}
      <div className="flex items-center gap-3 font-mono text-xs text-muted-foreground">
        <span>{memberSince}</span>
        <span className="text-muted-foreground/40">•</span>
        <span className="font-semibold text-foreground">
          {tradesCount} {tradesCount === 1 ? "trade journaled" : "trades journaled"}
        </span>
      </div>
    </div>
  );
});
