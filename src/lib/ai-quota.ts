import { prisma } from "@/lib/prisma";

export const AI_SCAN_QUOTAS = {
  basic: 10,
  pro: 150,
  premium: 1000,
} as const;

export type PlanTier = keyof typeof AI_SCAN_QUOTAS;

export function getCurrentMonthKey(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

export function getNextMonthlyResetDate(): string {
  const now = new Date();
  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  return nextMonth.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export interface AiScanUsageInfo {
  allowed: boolean;
  tier: PlanTier;
  totalLimit: number;
  used: number;
  remaining: number;
  resetDate: string;
}

/**
 * Retrieves the current AI scan quota status for a user without decrementing.
 */
export async function getAiScanUsage(userId: string, tier: PlanTier = "basic"): Promise<AiScanUsageInfo> {
  const currentKey = getCurrentMonthKey();
  const limit = AI_SCAN_QUOTAS[tier] ?? AI_SCAN_QUOTAS.basic;
  const resetDate = getNextMonthlyResetDate();

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        aiScansUsedMonth: true,
        aiScansMonthKey: true,
      },
    });

    if (!user) {
      return {
        allowed: true,
        tier,
        totalLimit: limit,
        used: 0,
        remaining: limit,
        resetDate,
      };
    }

    // Reset if a new calendar month has started
    const used = user.aiScansMonthKey === currentKey ? (user.aiScansUsedMonth ?? 0) : 0;
    const remaining = Math.max(0, limit - used);

    return {
      allowed: remaining > 0,
      tier,
      totalLimit: limit,
      used,
      remaining,
      resetDate,
    };
  } catch (error) {
    console.error("Error fetching AI scan usage:", error);
    return {
      allowed: true,
      tier,
      totalLimit: limit,
      used: 0,
      remaining: limit,
      resetDate,
    };
  }
}

/**
 * Checks if the user has available AI scan quota and increments their usage counter if allowed.
 */
export async function checkAndConsumeAiScan(
  userId: string,
  tier: PlanTier = "basic"
): Promise<{ allowed: boolean; remaining: number; totalLimit: number; used: number; resetDate: string; reason?: string }> {
  const currentKey = getCurrentMonthKey();
  const limit = AI_SCAN_QUOTAS[tier] ?? AI_SCAN_QUOTAS.basic;
  const resetDate = getNextMonthlyResetDate();

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        aiScansUsedMonth: true,
        aiScansMonthKey: true,
      },
    });

    if (!user) {
      return {
        allowed: true,
        remaining: Math.max(0, limit - 1),
        totalLimit: limit,
        used: 1,
        resetDate,
      };
    }

    // If new month, reset used count
    let currentUsed = user.aiScansMonthKey === currentKey ? (user.aiScansUsedMonth ?? 0) : 0;

    if (currentUsed >= limit) {
      const reason = tier === "premium"
        ? `You have reached your 1,000 Premium AI vision scans for this month (${limit}/${limit} used). Quota resets on ${resetDate}. Note: CSV trade imports are always 100% free & unlimited for lifetime.`
        : tier === "pro"
        ? `You have reached your 150 Pro AI vision scans for this month (${limit}/${limit} used). Quota resets on ${resetDate}. Upgrade to Premium for 1,000 scans/month, or continue using unlimited free CSV imports.`
        : `Free monthly AI vision scan quota reached (${limit}/${limit} used). Quota resets on ${resetDate}. Note: CSV imports are 100% free & unlimited for lifetime! Upgrade to Pro (150/mo) or Premium (1,000/mo) for more AI scans.`;

      return {
        allowed: false,
        remaining: 0,
        totalLimit: limit,
        used: currentUsed,
        resetDate,
        reason,
      };
    }

    const updatedUsed = currentUsed + 1;
    await prisma.user.update({
      where: { id: userId },
      data: {
        aiScansUsedMonth: updatedUsed,
        aiScansMonthKey: currentKey,
      },
    });

    return {
      allowed: true,
      remaining: Math.max(0, limit - updatedUsed),
      totalLimit: limit,
      used: updatedUsed,
      resetDate,
    };
  } catch (error: any) {
    console.error("Failed to check/consume AI scan quota:", error);
    // Allow fallback execution to prevent breaking during transient DB glitch
    return {
      allowed: true,
      remaining: 1,
      totalLimit: limit,
      used: 0,
      resetDate,
    };
  }
}
