import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export interface AccountStatsSummary {
  accountId: string;
  accountName: string;
  currency: string;
  startingCapitalUsd: number;
  startingCapitalInr: number;
  profitUsd: number;
  profitInr: number;
  tradesCount: number;
  winningCount: number;
}

export interface UserRankingCalculation {
  userId: string;
  userName: string;
  userEmail: string;
  avatarUrl: string | null;
  tier: string;
  isVerified: boolean;
  verificationBadge: "VERIFIED" | "UNVERIFIED";
  period: "daily" | "weekly" | "monthly" | "allTime";
  category: string;
  returnPercent: number;
  totalProfitUsd: number;
  totalProfitInr: number;
  totalStartingCapitalUsd: number;
  totalStartingCapitalInr: number;
  totalTrades: number;
  winningTrades: number;
  winRate: number;
  profitFactor: number;
  isFlagged: boolean;
  flagReason: string | null;
  accountsIncluded: string[];
}

// Fallback live rate if not fetched
const DEFAULT_USD_INR_RATE = 95.0;

export function getPeriodDateRange(period: "daily" | "weekly" | "monthly" | "allTime"): { start: Date; end: Date } {
  const now = new Date();
  const end = new Date(now);

  if (period === "daily") {
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    return { start, end };
  }

  if (period === "weekly") {
    const start = new Date(now);
    const day = start.getDay();
    const diff = start.getDate() - day + (day === 0 ? -6 : 1); // Monday
    start.setDate(diff);
    start.setHours(0, 0, 0, 0);
    return { start, end };
  }

  if (period === "monthly") {
    const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0);
    return { start, end };
  }

  // allTime
  const start = new Date(2020, 0, 1);
  return { start, end };
}

/**
 * Calculates unified returns across all active accounts of a user.
 * Formula strictly implemented:
 * Return % = (Total Profit ÷ Total Starting Capital) × 100
 *
 * Rules:
 * 1. Convert each trade P&L to USD and INR.
 * 2. Sum net profit/loss across all accounts.
 * 3. Total starting capital = sum of starting capital of accounts used in this period.
 * 4. Never use simple average of account percentages.
 */
export async function calculateUserLeaderboardMetrics(
  userId: string,
  period: "daily" | "weekly" | "monthly" | "allTime",
  category: string = "unified",
  usdInrRate: number = DEFAULT_USD_INR_RATE
): Promise<UserRankingCalculation | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      accounts: true,
      subscriptions: {
        where: { status: "active" },
        take: 1,
      },
    },
  });

  if (!user || user.isBanned) return null;

  const { start, end } = getPeriodDateRange(period);

  // Fetch all closed trades of this user in the period
  const trades = await prisma.trade.findMany({
    where: {
      userId,
      openedAt: {
        gte: start,
        lte: end,
      },
      status: "CLOSED",
    },
    orderBy: { openedAt: "asc" },
  });

  if (trades.length === 0) {
    return null; // No trades in this period
  }

  // Account IDs used during this period
  const usedAccountIds = new Set<string>();
  trades.forEach((t) => {
    if (t.accountId) usedAccountIds.add(t.accountId);
  });

  // Calculate Starting Capital across active accounts
  // Default account starting capitals if balance not set:
  // Primary (INR): ₹100,000 (~$1,050 USD)
  // Secondary (USD): $2,000 USD (~₹190,000 INR)
  // Additional (USD): $5,000 USD (~₹475,000 INR)
  let totalStartingCapitalUsd = 0;
  let totalStartingCapitalInr = 0;
  const accountsIncludedNames: string[] = [];

  user.accounts.forEach((acc) => {
    // Only include if user traded on this account in this period (or if only 1 account exists)
    if (usedAccountIds.size > 0 && !usedAccountIds.has(acc.id) && user.accounts.length > 1) {
      return;
    }

    accountsIncludedNames.push(acc.name || "Trading Account");
    const balance = acc.balance ? Number(acc.balance) : 0;
    const isUsd = (acc.currency || "USD").toUpperCase() === "USD";

    let accCapUsd = 0;
    let accCapInr = 0;

    if (balance > 0) {
      if (isUsd) {
        accCapUsd = balance;
        accCapInr = balance * usdInrRate;
      } else {
        accCapInr = balance;
        accCapUsd = balance / usdInrRate;
      }
    } else {
      // Sensible baseline starting capital if user didn't record balance
      if (isUsd) {
        accCapUsd = 2000;
        accCapInr = 2000 * usdInrRate;
      } else {
        accCapInr = 100000;
        accCapUsd = 100000 / usdInrRate;
      }
    }

    totalStartingCapitalUsd += accCapUsd;
    totalStartingCapitalInr += accCapInr;
  });

  // Safe fallback to prevent division by zero
  if (totalStartingCapitalUsd <= 0) {
    totalStartingCapitalUsd = 1000;
    totalStartingCapitalInr = 1000 * usdInrRate;
  }

  // Aggregate Trade P&Ls
  let totalProfitUsd = 0;
  let totalProfitInr = 0;
  let winningTrades = 0;
  let totalGrossGainsUsd = 0;
  let totalGrossLossesUsd = 0;
  let hasCsvSource = false;
  let hasBrokerApi = false;

  trades.forEach((t) => {
    const rawPnl = Number(t.realizedPnl ?? t.pnl ?? 0);
    const fees = Number(t.fees ?? 0);
    const netPnl = rawPnl - fees;

    const isUsd = (t.currency || "USD").toUpperCase() === "USD";
    const pnlUsd = isUsd ? netPnl : netPnl / usdInrRate;
    const pnlInr = isUsd ? netPnl * usdInrRate : netPnl;

    totalProfitUsd += pnlUsd;
    totalProfitInr += pnlInr;

    if (netPnl > 0) {
      winningTrades++;
      totalGrossGainsUsd += pnlUsd;
    } else if (netPnl < 0) {
      totalGrossLossesUsd += Math.abs(pnlUsd);
    }

    if (t.source === "csv") hasCsvSource = true;
    if (t.source === "broker_api") hasBrokerApi = true;
  });

  const totalTrades = trades.length;
  const winRate = totalTrades > 0 ? (winningTrades / totalTrades) * 100 : 0;
  const profitFactor = totalGrossLossesUsd > 0 ? totalGrossGainsUsd / totalGrossLossesUsd : totalGrossGainsUsd > 0 ? 99.99 : 0;

  // Formula: Return % = (Total Profit ÷ Total Starting Capital) × 100
  const returnPercent = (totalProfitUsd / totalStartingCapitalUsd) * 100;

  // Verified / Unverified determination
  const isVerified = user.isVerifiedTrader || (hasBrokerApi && !hasCsvSource);
  const verificationBadge: "VERIFIED" | "UNVERIFIED" = isVerified ? "VERIFIED" : "UNVERIFIED";

  // Anti-Cheat Fairness Checks:
  // Return > 500% in a week or single-trade 1000% anomalies are flagged for admin review
  let isFlagged = false;
  let flagReason: string | null = null;

  if (period === "weekly" && returnPercent > 500) {
    isFlagged = true;
    flagReason = `High return anomaly (+${returnPercent.toFixed(1)}% in 1 week exceeds 500% threshold)`;
  } else if (period === "daily" && returnPercent > 250) {
    isFlagged = true;
    flagReason = `High return anomaly (+${returnPercent.toFixed(1)}% in 1 day)`;
  } else if (totalTrades === 1 && returnPercent > 300) {
    isFlagged = true;
    flagReason = `Single-trade anomaly (+${returnPercent.toFixed(1)}% on only 1 trade)`;
  }

  // User tier resolution
  const activeSub = user.subscriptions[0];
  const tier = activeSub?.planType?.toLowerCase() || "basic";

  return {
    userId: user.id,
    userName: user.fullName || user.email.split("@")[0] || "Anonymous Trader",
    userEmail: user.email,
    avatarUrl: user.avatarUrl,
    tier,
    isVerified,
    verificationBadge,
    period,
    category,
    returnPercent: parseFloat(returnPercent.toFixed(2)),
    totalProfitUsd: parseFloat(totalProfitUsd.toFixed(2)),
    totalProfitInr: parseFloat(totalProfitInr.toFixed(2)),
    totalStartingCapitalUsd: parseFloat(totalStartingCapitalUsd.toFixed(2)),
    totalStartingCapitalInr: parseFloat(totalStartingCapitalInr.toFixed(2)),
    totalTrades,
    winningTrades,
    winRate: parseFloat(winRate.toFixed(1)),
    profitFactor: parseFloat(profitFactor.toFixed(2)),
    isFlagged,
    flagReason,
    accountsIncluded: ["Binary", "Gold", "Indian Market"],
  };
}

/**
 * Recomputes all leaderboard rankings for a given period and updates the cache in `leaderboard_entries`.
 */
export async function recomputeLeaderboardForPeriod(
  period: "daily" | "weekly" | "monthly" | "allTime",
  category: string = "unified"
) {
  const users = await prisma.user.findMany({
    where: { isBanned: false },
    select: { id: true },
  });

  const calculated: UserRankingCalculation[] = [];

  for (const u of users) {
    try {
      const calc = await calculateUserLeaderboardMetrics(u.id, period, category);
      if (calc) {
        calculated.push(calc);
      }
    } catch (err) {
      console.error(`Error calculating leaderboard for user ${u.id}:`, err);
    }
  }

  // Sort descending by returnPercent
  calculated.sort((a, b) => b.returnPercent - a.returnPercent);

  const { start, end } = getPeriodDateRange(period);

  // Upsert into LeaderboardEntry with assigned ranks
  for (let i = 0; i < calculated.length; i++) {
    const item = calculated[i];
    const rank = i + 1;

    // Check if auto-flagged
    if (item.isFlagged && item.flagReason) {
      const existingFlag = await prisma.leaderboardFlaggedUser.findFirst({
        where: {
          userId: item.userId,
          period: item.period,
          status: "PENDING",
        },
      });

      if (!existingFlag) {
        await prisma.leaderboardFlaggedUser.create({
          data: {
            userId: item.userId,
            period: item.period,
            returnPercent: item.returnPercent,
            reason: item.flagReason,
            status: "PENDING",
          },
        });
      }
    }

    await prisma.leaderboardEntry.upsert({
      where: {
        userId_period_category: {
          userId: item.userId,
          period: item.period,
          category: item.category,
        },
      },
      update: {
        rank,
        returnPercent: item.returnPercent,
        totalProfitUsd: item.totalProfitUsd,
        totalProfitInr: item.totalProfitInr,
        totalStartingCapitalUsd: item.totalStartingCapitalUsd,
        totalStartingCapitalInr: item.totalStartingCapitalInr,
        totalTrades: item.totalTrades,
        winningTrades: item.winningTrades,
        winRate: item.winRate,
        profitFactor: item.profitFactor,
        isVerified: item.isVerified,
        verificationBadge: item.verificationBadge,
        isFlagged: item.isFlagged,
        flagReason: item.flagReason,
        accountsIncluded: item.accountsIncluded,
        periodStart: start,
        periodEnd: end,
        updatedAt: new Date(),
      },
      create: {
        userId: item.userId,
        period: item.period,
        category: item.category,
        rank,
        returnPercent: item.returnPercent,
        totalProfitUsd: item.totalProfitUsd,
        totalProfitInr: item.totalProfitInr,
        totalStartingCapitalUsd: item.totalStartingCapitalUsd,
        totalStartingCapitalInr: item.totalStartingCapitalInr,
        totalTrades: item.totalTrades,
        winningTrades: item.winningTrades,
        winRate: item.winRate,
        profitFactor: item.profitFactor,
        isVerified: item.isVerified,
        verificationBadge: item.verificationBadge,
        isFlagged: item.isFlagged,
        flagReason: item.flagReason,
        accountsIncluded: item.accountsIncluded,
        periodStart: start,
        periodEnd: end,
      },
    });
  }

  return calculated;
}
