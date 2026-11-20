import { prisma } from "@/lib/prisma";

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
  verificationBadge: "VERIFIED" | "UNVERIFIED" | "FLAGGED";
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
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
  });

  if (!user || user.isBanned) return null;

  // STRICT TIER RULE: Only Pro and Premium users are eligible for the leaderboard
  const activeSub = user.subscriptions?.[0];
  const rawPlan = (activeSub?.planType || "").toLowerCase().trim();
  const tier =
    rawPlan === "premium" || rawPlan === "yearly"
      ? "premium"
      : rawPlan === "pro" || rawPlan === "monthly"
      ? "pro"
      : (user as any).tier === "premium" || (user as any).tier === "pro"
      ? (user as any).tier
      : "basic";

  if (tier !== "pro" && tier !== "premium" && !(user as any).isPro) {
    return null; // Basic users are strictly excluded from the competitive leaderboard
  }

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

  // 1. Partition verified trades vs unverified/flagged trades
  // CRITICAL RULE: ONLY broker-verified trades count toward leaderboard scoring!
  // Unverified trades (manual, CSV, OCR without active broker sync, or anomaly checked without broker) are strictly excluded from competitive rank & scores.
  const verifiedTrades = trades.filter((t) => {
    const meta = (t.tradeMetadata && typeof t.tradeMetadata === "object" ? t.tradeMetadata : {}) as any;
    const source = String(t.source || "").toLowerCase();
    const brokerName = String(t.brokerName || "").toLowerCase().trim();
    const isDirectBroker =
      Boolean(t.brokerTradeId) ||
      Boolean((t as any).syncedAt) ||
      source.startsWith("broker_") ||
      source.startsWith("webhook_") ||
      (Boolean(brokerName) && brokerName !== "manual" && brokerName !== "csv" && brokerName !== "null");
    const isFlagged = meta.verificationStatus === "FLAGGED" || meta.integrityCheck?.status === "FLAGGED";

    if (isFlagged) return false;
    // Leaderboard strictly counts ONLY broker-verified executions!
    return isDirectBroker;
  });

  // Only traders with at least one closed verified trade in this window qualify for competitive ranking
  if (verifiedTrades.length === 0) {
    return null;
  }

  // 2. Identify active accounts used exclusively by VERIFIED trades in this period
  // (Prevents unverified accounts from inflating starting capital without contributing profit)
  const usedAccountIds = new Set<string>();
  verifiedTrades.forEach((t) => {
    if (t.accountId) usedAccountIds.add(t.accountId);
  });

  // 3. Compute realistic Starting Capital per active account
  // Improvements:
  // - Resolves account balance if configured by user/broker.
  // - If balance is unrecorded, derives dynamic capital floor from peak single-position exposure
  //   and maximum loss to prevent small-account distortion or inflated returns.
  let totalStartingCapitalUsd = 0;
  let totalStartingCapitalInr = 0;
  const accountsIncludedNames: string[] = [];

  const eligibleAccounts = user.accounts.filter((acc) => {
    if (usedAccountIds.size > 0) {
      return usedAccountIds.has(acc.id);
    }
    return true;
  });

  const accountsToProcess = eligibleAccounts.length > 0 ? eligibleAccounts : user.accounts.slice(0, 1);

  accountsToProcess.forEach((acc) => {
    accountsIncludedNames.push(acc.name || "Trading Account");
    const balance = acc.balance ? Number(acc.balance) : 0;
    const isAccUsd = (acc.currency || "USD").toUpperCase() === "USD";

    // Inspect verified trades on this specific account
    const accTrades = verifiedTrades.filter((t) => !t.accountId || t.accountId === acc.id);

    let peakTradeExposureUsd = 0;
    let maxSingleLossUsd = 0;

    accTrades.forEach((t) => {
      const isTradeUsd = (t.currency || "USD").toUpperCase() === "USD";
      const rawPnl = Number(t.realizedPnl ?? t.pnl ?? 0);
      const fees = Number(t.fees ?? 0);
      const netPnl = rawPnl - fees;
      const pnlUsd = isTradeUsd ? netPnl : netPnl / usdInrRate;

      if (pnlUsd < 0) {
        maxSingleLossUsd = Math.max(maxSingleLossUsd, Math.abs(pnlUsd));
      }

      const meta = (t.tradeMetadata && typeof t.tradeMetadata === "object" ? t.tradeMetadata : {}) as any;
      const size = Number(t.size || 0);
      const entryPrice = Number(t.entryPrice || 0);
      const riskAmount = Number(t.riskAmount || 0);
      const stake = Number(meta.stake || 0);

      let tradeExposure = 0;
      if (t.assetClass === "Binary" || meta.tradeMode === "BINARY") {
        tradeExposure = stake > 0 ? stake : riskAmount > 0 ? riskAmount : 25;
      } else if (size > 0 && entryPrice > 0) {
        tradeExposure = size * entryPrice;
      } else if (riskAmount > 0) {
        tradeExposure = riskAmount * 10;
      }

      const exposureUsd = isTradeUsd ? tradeExposure : tradeExposure / usdInrRate;
      peakTradeExposureUsd = Math.max(peakTradeExposureUsd, exposureUsd);
    });

    let accCapUsd = 0;

    if (balance > 0) {
      const balUsd = isAccUsd ? balance : balance / usdInrRate;
      // Safeguard: Capital cannot be less than 1.5x the single largest loss experienced
      accCapUsd = Math.max(balUsd, maxSingleLossUsd * 1.5);
    } else {
      // Dynamic baseline derived from real trading activity:
      // Minimum floor based on market type (Binary micro accounts vs Equity/Forex)
      const isBinaryOnly = accTrades.length > 0 && accTrades.every((t) => t.assetClass === "Binary");
      const defaultFloorUsd = isBinaryOnly ? 150 : (isAccUsd ? 1000 : 100000 / usdInrRate);

      // Capital reflects peak exposure deployed, at least 2.5x the max loss, or default floor
      accCapUsd = Math.max(peakTradeExposureUsd, maxSingleLossUsd * 2.5, defaultFloorUsd);
    }

    const accCapInr = accCapUsd * usdInrRate;
    totalStartingCapitalUsd += accCapUsd;
    totalStartingCapitalInr += accCapInr;
  });

  // Safe fallback to prevent division by zero
  if (totalStartingCapitalUsd <= 0) {
    totalStartingCapitalUsd = 500;
    totalStartingCapitalInr = 500 * usdInrRate;
  }

  // 4. Aggregate verified trade P&Ls
  let totalProfitUsd = 0;
  let totalProfitInr = 0;
  let winningTrades = 0;
  let totalGrossGainsUsd = 0;
  let totalGrossLossesUsd = 0;

  verifiedTrades.forEach((t) => {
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
  });

  const totalTrades = verifiedTrades.length;
  const winRate = totalTrades > 0 ? (winningTrades / totalTrades) * 100 : 0;
  const profitFactor = totalGrossLossesUsd > 0 ? totalGrossGainsUsd / totalGrossLossesUsd : totalGrossGainsUsd > 0 ? 99.99 : 0;

  // Formula: Return % = (Total Net Profit ÷ Total Starting Capital) × 100
  const returnPercent = totalStartingCapitalUsd > 0 ? (totalProfitUsd / totalStartingCapitalUsd) * 100 : 0;

  // Anti-Cheat Fairness Checks & Anomaly Detection (Strictly for Administrative Review)
  let isFlagged = false;
  let flagReason: string | null = null;

  if (period === "weekly" && returnPercent > 1000) {
    isFlagged = true;
    flagReason = `High return anomaly (+${returnPercent.toFixed(1)}% in 1 week exceeds 1000% threshold)`;
  } else if (period === "daily" && returnPercent > 500) {
    isFlagged = true;
    flagReason = `High return anomaly (+${returnPercent.toFixed(1)}% in 1 day exceeds 500% threshold)`;
  } else if (returnPercent > 5000) {
    isFlagged = true;
    flagReason = `Extreme outlier return (+${returnPercent.toFixed(1)}%)`;
  }

  // Feature 5: No user is verified by default; verification must be performed exclusively by admins through the admin panel.
  // Verification is strictly derived from user.isVerifiedTrader. Broker sync or trade count does NOT grant verification.
  const isVerified = Boolean((user as any).isVerifiedTrader);
  const verificationBadge: "VERIFIED" | "UNVERIFIED" | "FLAGGED" = isVerified ? "VERIFIED" : "UNVERIFIED";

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
    accountsIncluded: accountsIncludedNames.length > 0 ? accountsIncludedNames : user.accounts.map((a) => a.name || "Trading Account"),
  };
}

/**
 * Recomputes all leaderboard rankings for a given period and updates the cache in `leaderboard_entries`.
 */
export async function recomputeLeaderboardForPeriod(
  period: "daily" | "weekly" | "monthly" | "allTime",
  category: string = "unified"
) {
  // Only query users who have an active Pro or Premium subscription
  const users = await prisma.user.findMany({
    where: {
      isBanned: false,
      OR: [
        {
          subscriptions: {
            some: {
              status: "active",
              planType: { in: ["pro", "premium", "monthly", "yearly"] },
            },
          },
        },
        {
          role: "admin",
        },
      ],
    },
    select: { id: true },
  });

  // Ultra-fast parallel user calculation across all eligible traders
  const userCalcs = await Promise.all(
    users.map(async (u) => {
      try {
        const calc = await calculateUserLeaderboardMetrics(u.id, period, category);
        return calc && calc.totalTrades > 0 ? calc : null;
      } catch (err) {
        console.error(`Error calculating leaderboard for user ${u.id}:`, err);
        return null;
      }
    })
  );

  const calculated: UserRankingCalculation[] = userCalcs.filter(
    (c): c is UserRankingCalculation => c !== null
  );

  // Sort descending by returnPercent
  calculated.sort((a, b) => b.returnPercent - a.returnPercent);

  // Clean up any stale or non-eligible entries from the database cache
  const validUserIds = calculated.map((c) => c.userId);
  await prisma.leaderboardEntry.deleteMany({
    where: {
      period,
      category,
      userId: {
        notIn: validUserIds,
      },
    },
  });

  const { start, end } = getPeriodDateRange(period);

  // Upsert into LeaderboardEntry with assigned ranks (strictly verified traders with positive return qualify for competitive ranking)
  let positiveRank = 1;
  for (let i = 0; i < calculated.length; i++) {
    const item = calculated[i];
    const rank = (item.isVerified && item.returnPercent > 0) ? positiveRank++ : 0;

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

/**
 * Instantly recomputes leaderboard metrics for a specific user.
 * Triggered on trade log, edit, or deletion so the user's leaderboard standings
 * NEVER show stale trades (e.g. If user deleted trades, old entries are wiped/updated immediately).
 */
export async function recomputeUserLeaderboard(userId: string): Promise<void> {
  const periods: ("daily" | "weekly" | "monthly" | "allTime")[] = ["daily", "weekly", "monthly", "allTime"];
  const category = "unified";

  for (const period of periods) {
    try {
      const calc = await calculateUserLeaderboardMetrics(userId, period, category);
      if (!calc || calc.totalTrades === 0) {
        // User has 0 verified trades or deleted their trades: immediately remove stale entry from DB
        await prisma.leaderboardEntry.deleteMany({
          where: {
            userId,
            period,
            category,
          },
        });
      } else {
        const { start, end } = getPeriodDateRange(period);
        await prisma.leaderboardEntry.upsert({
          where: {
            userId_period_category: {
              userId,
              period,
              category,
            },
          },
          update: {
            returnPercent: calc.returnPercent,
            totalProfitUsd: calc.totalProfitUsd,
            totalProfitInr: calc.totalProfitInr,
            totalStartingCapitalUsd: calc.totalStartingCapitalUsd,
            totalStartingCapitalInr: calc.totalStartingCapitalInr,
            totalTrades: calc.totalTrades,
            winningTrades: calc.winningTrades,
            winRate: calc.winRate,
            profitFactor: calc.profitFactor,
            isVerified: calc.isVerified,
            verificationBadge: calc.verificationBadge,
            isFlagged: calc.isFlagged,
            flagReason: calc.flagReason,
            accountsIncluded: calc.accountsIncluded,
            periodStart: start,
            periodEnd: end,
            updatedAt: new Date(),
          },
          create: {
            userId,
            period,
            category,
            rank: 0,
            returnPercent: calc.returnPercent,
            totalProfitUsd: calc.totalProfitUsd,
            totalProfitInr: calc.totalProfitInr,
            totalStartingCapitalUsd: calc.totalStartingCapitalUsd,
            totalStartingCapitalInr: calc.totalStartingCapitalInr,
            totalTrades: calc.totalTrades,
            winningTrades: calc.winningTrades,
            winRate: calc.winRate,
            profitFactor: calc.profitFactor,
            isVerified: calc.isVerified,
            verificationBadge: calc.verificationBadge,
            isFlagged: calc.isFlagged,
            flagReason: calc.flagReason,
            accountsIncluded: calc.accountsIncluded,
            periodStart: start,
            periodEnd: end,
          },
        });
      }
    } catch (err) {
      console.error(`Failed to recompute leaderboard for user ${userId} (${period}):`, err);
    }
  }
}
