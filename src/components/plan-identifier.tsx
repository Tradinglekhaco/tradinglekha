"use client";

import React, { memo } from "react";
import { Crown } from "lucide-react";
import { Logo } from "@/components/logo";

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
    label: "Essential",
    badgeLabel: "ESSENTIAL",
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
// Clean, crisp bold letters (no pill):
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
    colorClass = "text-zinc-600 dark:text-zinc-300";
  } else if (tier === "pro") {
    colorClass = "text-blue-600 dark:text-blue-400";
  } else {
    colorClass = "text-[#B8860B] dark:text-[#E5B84B]";
  }

  const sizeClass =
    size === "lg"
      ? "text-base"
      : size === "md"
      ? "text-sm"
      : size === "xs"
      ? "text-[10px]"
      : "text-xs";

  return (
    <span
      data-plan={tier}
      className={`inline-flex items-center gap-1 font-extrabold font-mono tracking-wider uppercase select-none shrink-0 ${sizeClass} ${colorClass} ${className}`}
    >
      {tier === "premium" && (
        <Crown className="w-3 h-3 fill-current shrink-0" />
      )}
      <span>{config.badgeLabel}</span>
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
// 3. <MembershipCard> on the profile page — Premium Trader ID Card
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

  const displayName = user?.fullName || user?.name || user?.email?.split("@")[0] || "Trader";
  const username = user?.username ? `@${user.username}` : null;

  return (
    <div
      data-plan={tier}
      className={`relative rounded-2xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#0D0D10] p-5 sm:p-6 shadow-sm transition-colors ${className}`}
    >
      {/* Top Row: Logo + Tier */}
      <div className="flex items-center justify-between gap-3 pb-3 overflow-hidden">
        <Logo className="h-11 sm:h-12 w-auto -my-2.5 object-left" />
        <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground shrink-0">
          <span>{memberNumber}</span>
          <span className="text-border">•</span>
          <PlanBadge plan={tier} size="xs" />
        </div>
      </div>

      {/* Middle Row: Name & Handle */}
      <div className="flex items-center gap-3.5 py-2">
        {user?.avatarUrl ? (
          <img
            src={user.avatarUrl}
            alt={displayName}
            className="w-10 h-10 rounded-full object-cover bg-secondary border border-border/60 shrink-0"
          />
        ) : (
          <div className="w-10 h-10 rounded-full bg-secondary border border-border/60 flex items-center justify-center text-xs font-semibold text-foreground shrink-0">
            {String(displayName).charAt(0).toUpperCase()}
          </div>
        )}
        <div className="min-w-0">
          <p className="text-sm font-semibold tracking-tight text-foreground truncate">
            {displayName}
          </p>
          <p className="text-xs text-muted-foreground truncate">
            {username || user?.email || "Verified Member"}
          </p>
        </div>
      </div>

      {/* Bottom Row: Minimal Footer */}
      <div className="flex items-center justify-between gap-2 pt-4 mt-4 border-t border-zinc-200/70 dark:border-white/10 text-[11px] text-muted-foreground">
        <span>{memberSince}</span>
        <span className="font-mono font-medium text-foreground">
          {tradesCount} {tradesCount === 1 ? "trade" : "trades"}
        </span>
      </div>
    </div>
  );
});
