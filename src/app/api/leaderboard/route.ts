import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { recomputeLeaderboardForPeriod, calculateUserLeaderboardMetrics } from "@/lib/leaderboard/calculator";
import { prisma } from "@/lib/prisma";

// In-memory cache for ultra-fast response (<10ms)
const apiCache = new Map<string, { data: any; timestamp: number }>();
const CACHE_TTL_MS = 120 * 1000; // 120 seconds instant memory cache

export function clearLeaderboardApiCache() {
  apiCache.clear();
}

// Background calculation lock map and period cooldown to prevent duplicate heavy tasks
const recomputingLocks = new Map<string, boolean>();
const lastRecomputeAttempt = new Map<string, number>();

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const period = (searchParams.get("period") || "monthly") as "daily" | "weekly" | "monthly" | "allTime";
    const category = searchParams.get("category") || "unified";
    const filterVerified = searchParams.get("verified") === "true";

    const currentUser = await getUser();
    const currentUserId = currentUser?.id || "anon";

    const forceRefresh = searchParams.get("refresh") === "true";
    const cacheKey = `${period}_${category}_${filterVerified}_${currentUserId}`;
    const cached = apiCache.get(cacheKey);
    if (!forceRefresh && cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
      return NextResponse.json(cached.data);
    }

    // Feature 7: Only list users on the leaderboard once their account has been verified by an admin.
    // Public rankings strictly filter isVerified: true and user.isVerifiedTrader: true.
    const fetchEntries = async () => {
      return prisma.leaderboardEntry.findMany({
        where: {
          period,
          category,
          isVerified: true,
          user: {
            isVerifiedTrader: true,
            isBanned: false,
          },
        },
        include: {
          user: {
            select: {
              id: true,
              fullName: true,
              email: true,
              avatarUrl: true,
              bio: true,
              leaderboardPrivacy: true,
              isVerifiedTrader: true,
              subscriptions: {
                where: { status: "active" },
                orderBy: { createdAt: "desc" },
                select: { planType: true },
                take: 1,
              },
            },
          },
        },
        orderBy: { returnPercent: "desc" },
        take: 100,
      });
    };

    let entries = await fetchEntries();

    // Stale-While-Revalidate: If entries are older than 2 minutes, trigger background refresh
    const twoMinutesAgo = new Date(Date.now() - 2 * 60 * 1000);
    const isStale = entries.length === 0 || entries[0].updatedAt < twoMinutesAgo;
    const lockKey = `${period}_${category}`;
    const lastAttempt = lastRecomputeAttempt.get(lockKey) || 0;
    const canAttemptRecompute = Date.now() - lastAttempt > 60 * 1000;

    if (entries.length === 0 && canAttemptRecompute && !recomputingLocks.get(lockKey)) {
      // Empty period cold boot: calculate fast in parallel
      lastRecomputeAttempt.set(lockKey, Date.now());
      recomputingLocks.set(lockKey, true);
      try {
        await recomputeLeaderboardForPeriod(period, category);
        entries = await fetchEntries();
      } catch (calcErr) {
        console.error("Leaderboard initial calculation note:", calcErr);
      } finally {
        recomputingLocks.delete(lockKey);
      }
    } else if (isStale && canAttemptRecompute && !recomputingLocks.get(lockKey)) {
      // Non-blocking background update: return current cache instantly and refresh in background
      lastRecomputeAttempt.set(lockKey, Date.now());
      recomputingLocks.set(lockKey, true);
      recomputeLeaderboardForPeriod(period, category)
        .then(() => {
          apiCache.clear();
        })
        .catch((err) => console.error("Background leaderboard update error:", err))
        .finally(() => recomputingLocks.delete(lockKey));
    }

    // 3. Format Output List (STRICTLY REAL USERS ONLY: Pro and Premium tiers)
    let formattedEntries = entries
      .map((e) => {
        const activeSub = e.user.subscriptions[0];
        const rawPlan = (activeSub?.planType || "").toLowerCase().trim();
        const tier =
          rawPlan === "premium" || rawPlan === "yearly"
            ? "premium"
            : rawPlan === "pro" || rawPlan === "monthly"
            ? "pro"
            : (e.user as any).tier === "premium" || (e.user as any).tier === "pro"
            ? (e.user as any).tier
            : "basic";

        return {
          id: e.id,
          rank: e.rank as number | string,
          userId: e.userId,
          name: e.user.fullName || e.user.email.split("@")[0],
          email: e.user.email,
          avatarUrl: e.user.avatarUrl || `https://api.dicebear.com/7.x/notionists/svg?seed=${encodeURIComponent(e.user.fullName || "Trader")}&backgroundColor=e2e8f0`,
          tier,
          returnPercent: Number(e.returnPercent),
          totalProfitInr: Number(e.totalProfitInr),
          totalProfitUsd: Number(e.totalProfitUsd),
          totalStartingCapitalInr: Number(e.totalStartingCapitalInr),
          totalTrades: e.totalTrades,
          winningTrades: e.winningTrades,
          winRate: Number(e.winRate),
          profitFactor: e.profitFactor ? Number(e.profitFactor) : null,
          isVerified: e.isVerified,
          verificationBadge: e.isVerified ? "VERIFIED" : "UNVERIFIED",
          accountsIncluded: e.accountsIncluded && e.accountsIncluded.length > 0 ? e.accountsIncluded : ["Primary Account"],
          bio: e.user.bio || "Disciplined intraday trader on TradingLekha.",
          leaderboardPrivacy: e.user.leaderboardPrivacy || "PUBLIC",
        };
      })
      .filter((e) => (e.tier === "pro" || e.tier === "premium") && e.isVerified);

    // Assign sequential ranks (1, 2, 3...) strictly to verified traders with positive returns
    let currentRank = 1;
    formattedEntries.forEach((entry) => {
      if (entry.returnPercent > 0) {
        entry.rank = currentRank++;
      } else {
        entry.rank = "-"; // Non-profitable returns do not qualify for competitive ranks or podium
      }
    });

    // 4. Current User's Standings (Feature 8: Real metrics displayed with status "Unverified" & rank "—" if not admin-verified)
    let userStanding = null;
    if (currentUser) {
      const defaultAvatar = currentUser.avatarUrl || `https://api.dicebear.com/7.x/notionists/svg?seed=${encodeURIComponent(currentUser.fullName || "Trader")}&backgroundColor=d1fae5`;
      const isUserVerified = Boolean(currentUser.isVerifiedTrader);

      const activeSub = (currentUser as any).subscriptions?.[0];
      const rawPlan = (activeSub?.planType || "").toLowerCase().trim();
      const currentTier =
        rawPlan === "premium" || rawPlan === "yearly"
          ? "premium"
          : rawPlan === "pro" || rawPlan === "monthly"
          ? "pro"
          : currentUser.tier === "premium" || currentUser.tier === "pro" || currentUser.isPro
          ? (currentUser.tier || "pro")
          : "basic";

      const rankedInList = isUserVerified ? formattedEntries.find((e) => e.userId === currentUser.id) : null;

      if (rankedInList) {
        userStanding = {
          ...rankedInList,
          name: currentUser.fullName || currentUser.email.split("@")[0],
          avatarUrl: currentUser.avatarUrl || defaultAvatar,
          tier: currentTier,
          accountsIncluded: rankedInList.accountsIncluded || ["Primary Account"],
          bio: currentUser.bio || "Disciplined intraday trader on TradingLekha.",
          leaderboardPrivacy: currentUser.leaderboardPrivacy || "PUBLIC",
          isVerified: true,
          verificationBadge: "VERIFIED" as const,
        };
      } else {
        // Resolve user's metrics from existing leaderboard entry or directly from database trades
        let returnPercent = 0;
        let totalProfitInr = 0;
        let totalProfitUsd = 0;
        let totalTrades = 0;
        let winningTrades = 0;
        let winRate = 0;
        let profitFactor: number | null = null;
        let accountsIncluded = ["Primary Account"];

        const existingEntry = await prisma.leaderboardEntry.findFirst({
          where: {
            userId: currentUser.id,
            period,
            category,
          },
        });

        if (existingEntry) {
          returnPercent = Number(existingEntry.returnPercent);
          totalProfitInr = Number(existingEntry.totalProfitInr);
          totalProfitUsd = Number(existingEntry.totalProfitUsd);
          totalTrades = existingEntry.totalTrades;
          winningTrades = existingEntry.winningTrades;
          winRate = Number(existingEntry.winRate);
          profitFactor = existingEntry.profitFactor ? Number(existingEntry.profitFactor) : null;
          if (existingEntry.accountsIncluded && existingEntry.accountsIncluded.length > 0) {
            accountsIncluded = existingEntry.accountsIncluded;
          }
        } else {
          // Calculate from user's real trades for the period
          const { getPeriodDateRange } = await import("@/lib/leaderboard/calculator");
          const { start, end } = getPeriodDateRange(period);
          const userTrades = await prisma.trade.findMany({
            where: {
              userId: currentUser.id,
              openedAt: { gte: start, lte: end },
              status: "CLOSED",
            },
            include: {
              account: true,
            },
            orderBy: { openedAt: "asc" },
          });

          if (userTrades.length > 0) {
            totalTrades = userTrades.length;
            let grossProfitUsd = 0;
            let grossLossUsd = 0;
            let netPnlInrSum = 0;
            let netPnlUsdSum = 0;
            let initialCapitalUsd = 0;

            const accMap = new Map<string, { balance: number; currency: string; name: string }>();

            userTrades.forEach((t) => {
              const rawPnl = Number(t.realizedPnl ?? t.pnl ?? 0);
              const fees = Number(t.fees ?? 0);
              const netPnl = rawPnl - fees;
              const isUsd = (t.currency || "USD").toUpperCase() === "USD";
              const pnlUsd = isUsd ? netPnl : netPnl / 95.0;
              const pnlInr = isUsd ? netPnl * 95.0 : netPnl;

              netPnlUsdSum += pnlUsd;
              netPnlInrSum += pnlInr;

              if (netPnl > 0) {
                winningTrades++;
                grossProfitUsd += pnlUsd;
              } else if (netPnl < 0) {
                grossLossUsd += Math.abs(pnlUsd);
              }

              if (t.account) {
                accMap.set(t.account.id, {
                  balance: Number(t.account.balance || 0),
                  currency: t.account.currency || "USD",
                  name: t.account.name || "Trading Account",
                });
              }
            });

            if (accMap.size > 0) {
              accountsIncluded = Array.from(accMap.values()).map((a) => a.name);
              accMap.forEach((acc) => {
                const isAccUsd = (acc.currency || "USD").toUpperCase() === "USD";
                const balUsd = acc.balance > 0 ? (isAccUsd ? acc.balance : acc.balance / 95.0) : 1000;
                initialCapitalUsd += balUsd;
              });
            } else {
              initialCapitalUsd = 1000;
            }

            winRate = totalTrades > 0 ? parseFloat(((winningTrades / totalTrades) * 100).toFixed(1)) : 0;
            totalProfitUsd = parseFloat(netPnlUsdSum.toFixed(2));
            totalProfitInr = parseFloat(netPnlInrSum.toFixed(2));
            profitFactor = grossLossUsd > 0 ? parseFloat((grossProfitUsd / grossLossUsd).toFixed(2)) : grossProfitUsd > 0 ? 99.99 : null;
            returnPercent = initialCapitalUsd > 0 ? parseFloat(((netPnlUsdSum / initialCapitalUsd) * 100).toFixed(2)) : 0;
          }
        }

        const isProfitable = returnPercent > 0;
        const higherCount = formattedEntries.filter((e) => typeof e.rank === "number" && e.returnPercent > returnPercent).length;

        // Unverified users are strictly assigned rank "-"
        // Only verified Pro/Premium users with positive returns receive a numerical rank
        const rank = (!isUserVerified || currentTier === "basic" || !isProfitable) ? "-" : higherCount + 1;
        const displayRank = rank === "-" ? "—" : rank;

        userStanding = {
          rank: displayRank,
          userId: currentUser.id,
          name: currentUser.fullName || currentUser.email.split("@")[0],
          avatarUrl: currentUser.avatarUrl || defaultAvatar,
          tier: currentTier,
          returnPercent,
          totalProfit: totalProfitInr,
          totalProfitInr,
          totalProfitUsd,
          totalTrades,
          winningTrades,
          winRate,
          profitFactor,
          isVerified: isUserVerified,
          verificationBadge: isUserVerified ? ("VERIFIED" as const) : ("UNVERIFIED" as const),
          accountsIncluded,
          bio: currentUser.bio || "Disciplined intraday trader on TradingLekha.",
          leaderboardPrivacy: currentUser.leaderboardPrivacy || "PUBLIC",
        };
      }
    }

    // 5. Active Sponsor
    const sponsorConfig = await prisma.sponsorConfig.findFirst({
      where: {
        isActive: true,
        category: { in: [category, "unified"] },
      },
    });

    const responsePayload = {
      period,
      category,
      entries: formattedEntries,
      currentUser: userStanding,
      sponsor: sponsorConfig || null,
      lastUpdated: new Date().toISOString(),
    };

    apiCache.set(cacheKey, { data: responsePayload, timestamp: Date.now() });

    return NextResponse.json(responsePayload);
  } catch (error: any) {
    console.error("Leaderboard API error:", error);
    return NextResponse.json({ error: error.message || "Failed to load leaderboard" }, { status: 500 });
  }
}
