import { prisma } from "@/lib/prisma";

export const RETENTION_DAYS = {
  basic: 90,
  pro: 730, // 2 years
  premium: -1, // -1 denotes Lifetime Storage (never pruned)
  gracePeriodDays: 14,
} as const;

export function getTierRetentionDays(tier?: string | null): number {
  const normalized = String(tier || "basic").toLowerCase().trim();
  if (normalized === "premium") return RETENTION_DAYS.premium;
  if (normalized === "pro") return RETENTION_DAYS.pro;
  return RETENTION_DAYS.basic;
}

export function getTierRetentionCutoff(tier?: string | null, now: Date = new Date()): Date | null {
  const days = getTierRetentionDays(tier);
  if (days === -1) return null;
  return new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
}

export interface RetentionStatus {
  tier: "basic" | "pro" | "premium";
  retentionDays: number;
  isGracePeriod: boolean;
  graceDaysRemaining: number;
  retentionWindowText: string;
  planExpired: boolean;
  renewalUrgent: boolean;
  daysUntilExpiry: number | null;
  cutoffDate: Date;
  oldestTradeDate: Date | null;
  tradesAtRiskCount: number;
  lockedTradesCount: number;
  lockedScreenshotsCount: number;
}

/**
 * Computes retention status, grace period, and expiration warnings for a user.
 */
export async function getUserRetentionStatus(userId: string): Promise<RetentionStatus> {
  const now = new Date();

  // Fetch subscription history
  const latestSub = await prisma.userSubscription.findFirst({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });

  let rawPlan = (latestSub?.planType || "").toLowerCase().trim();
  let status = latestSub?.status || "inactive";
  let currentPeriodEnd = latestSub?.currentPeriodEnd ? new Date(latestSub.currentPeriodEnd) : null;

  let tier: "basic" | "pro" | "premium" = "basic";
  if (rawPlan === "premium" || rawPlan === "yearly") tier = "premium";
  else if (rawPlan === "pro" || rawPlan === "monthly") tier = "pro";

  const isProOrPremium = tier === "pro" || tier === "premium";

  let isGracePeriod = false;
  let graceDaysRemaining = 0;
  let planExpired = false;
  let renewalUrgent = false;
  let daysUntilExpiry: number | null = null;
  let effectiveRetentionDays: number = RETENTION_DAYS.basic;

  if (isProOrPremium && currentPeriodEnd) {
    const diffMs = currentPeriodEnd.getTime() - now.getTime();
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

    if (diffMs > 0) {
      // Still active: Premium gets Lifetime storage, Pro gets 2 years
      effectiveRetentionDays = tier === "premium" ? -1 : RETENTION_DAYS.pro;
      daysUntilExpiry = diffDays;
      if (diffDays <= 7) {
        renewalUrgent = true; // Plan about to end in <= 7 days
      }
    } else {
      // Subscription ended!
      planExpired = true;
      const expiredMs = now.getTime() - currentPeriodEnd.getTime();
      const expiredDays = Math.floor(expiredMs / (1000 * 60 * 60 * 24));

      if (expiredDays < RETENTION_DAYS.gracePeriodDays) {
        // Within 14-day grace period!
        isGracePeriod = true;
        graceDaysRemaining = Math.max(1, RETENTION_DAYS.gracePeriodDays - expiredDays);
        // During grace period, full history remains preserved!
        effectiveRetentionDays = tier === "premium" ? -1 : RETENTION_DAYS.pro;
      } else {
        // Exceeded 14 days grace period -> downgraded to basic 90 days rolling
        tier = "basic";
        effectiveRetentionDays = RETENTION_DAYS.basic;
      }
    }
  }

  // If -1 (Lifetime), cutoffDate is epoch (1970-01-01), so no trades are ever pruned
  const cutoffDate = effectiveRetentionDays === -1
    ? new Date(0)
    : new Date(now.getTime() - effectiveRetentionDays * 24 * 60 * 60 * 1000);

  // Check user oldest trade and how many trades exceed the 90-day threshold if downgraded
  const basic90DayCutoff = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
  
  let oldestTradeDate: Date | null = null;
  let tradesAtRiskCount = 0;
  let lockedTradesCount = 0;
  let lockedScreenshotsCount = 0;

  const activeTierCutoff = getTierRetentionCutoff(
    status === "active" && (!currentPeriodEnd || currentPeriodEnd >= now)
      ? tier
      : "basic",
    now
  );

  try {
    const oldestTrade = await prisma.trade.findFirst({
      where: { userId },
      orderBy: { openedAt: "asc" },
      select: { openedAt: true },
    });

    if (oldestTrade?.openedAt) {
      oldestTradeDate = new Date(oldestTrade.openedAt);
    }

    if (isGracePeriod || renewalUrgent) {
      tradesAtRiskCount = await prisma.trade.count({
        where: {
          userId,
          openedAt: { lt: basic90DayCutoff },
        },
      });
    }

    if (activeTierCutoff) {
      lockedTradesCount = await prisma.trade.count({
        where: {
          userId,
          openedAt: { lt: activeTierCutoff },
        },
      });

      const ssRecord = await prisma.dailyJournal.findUnique({
        where: {
          userId_date: {
            userId,
            date: new Date("1970-01-02T00:00:00.000Z"),
          },
        },
        select: { notes: true },
      });
      if (ssRecord?.notes) {
        const parsed = JSON.parse(ssRecord.notes);
        const byAccount = parsed?.byAccount;
        if (byAccount && typeof byAccount === "object") {
          for (const items of Object.values(byAccount)) {
            if (!Array.isArray(items)) continue;
            for (const item of items as any[]) {
              const rawDate = item?.openedAt || item?.date || item?.createdAt;
              if (!rawDate) continue;
              const d = new Date(rawDate);
              if (!Number.isNaN(d.getTime()) && d < activeTierCutoff) {
                lockedScreenshotsCount++;
              }
            }
          }
        }
      }
    }
  } catch (err) {
    console.error("Error inspecting trades for retention:", err);
  }

  const activeRetentionDays =
    status === "active" && (!currentPeriodEnd || currentPeriodEnd >= now)
      ? getTierRetentionDays(tier)
      : RETENTION_DAYS.basic;

  const retentionWindowText = 
    activeRetentionDays === -1
      ? "Lifetime Storage"
      : activeRetentionDays >= 365
      ? "2 Years (730 Days)"
      : "90 Days Rolling";

  return {
    tier: status === "active" && (!currentPeriodEnd || currentPeriodEnd >= now) ? tier : "basic",
    retentionDays: activeRetentionDays,
    isGracePeriod,
    graceDaysRemaining,
    retentionWindowText,
    planExpired,
    renewalUrgent,
    daysUntilExpiry,
    cutoffDate: activeTierCutoff ?? new Date(0),
    oldestTradeDate,
    tradesAtRiskCount,
    lockedTradesCount,
    lockedScreenshotsCount,
  };
}

/**
 * Executes rolling pruning for a user's data beyond their active retention window.
 * Premium accounts have Lifetime storage (-1) and are never pruned.
 * Day 91 removes Day 1, Day 92 removes Day 2, etc. for Basic users.
 */
export async function pruneUserOldTrades(userId: string): Promise<{ prunedCount: number; cutoffDate: Date }> {
  const retention = await getUserRetentionStatus(userId);

  // Lifetime users are never pruned!
  if (retention.retentionDays === -1) {
    return { prunedCount: 0, cutoffDate: new Date(0) };
  }

  const cutoffDate = retention.cutoffDate;

  try {
    const deleted = await prisma.trade.deleteMany({
      where: {
        userId,
        entryTime: { lt: cutoffDate },
      },
    });

    return {
      prunedCount: deleted.count,
      cutoffDate,
    };
  } catch (error) {
    console.error("Pruning error for user:", userId, error);
    return { prunedCount: 0, cutoffDate };
  }
}
