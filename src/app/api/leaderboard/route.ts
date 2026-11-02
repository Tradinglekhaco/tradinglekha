import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { recomputeLeaderboardForPeriod, calculateUserLeaderboardMetrics } from "@/lib/leaderboard/calculator";
import { prisma } from "@/lib/prisma";

// In-memory cache for ultra-fast response (<10ms)
const apiCache = new Map<string, { data: any; timestamp: number }>();
const CACHE_TTL_MS = 10 * 1000; // 10 seconds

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

    const cacheKey = `${period}_${category}_${filterVerified}_${currentUserId}`;
    const cached = apiCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
      return NextResponse.json(cached.data);
    }

    // Helper to query leaderboard entries from database
    const fetchEntries = async () => {
      return prisma.leaderboardEntry.findMany({
        where: {
          period,
          category,
          user: { isBanned: false },
          ...(filterVerified ? { isVerified: true } : {}),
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
      .filter((e) => e.tier === "pro" || e.tier === "premium");

    // Assign sequential ranks (1, 2, 3...) strictly to traders with positive returns
    let currentRank = 1;
    formattedEntries.forEach((entry) => {
      if (entry.returnPercent > 0) {
        entry.rank = currentRank++;
      } else {
        entry.rank = "-"; // Non-profitable returns do not qualify for competitive ranks or podium
      }
    });

    // 4. Current User's Standings (fast resolution using DB index first)
    let userStanding = null;
    if (currentUser) {
      const defaultAvatar = currentUser.avatarUrl || `https://api.dicebear.com/7.x/notionists/svg?seed=${encodeURIComponent(currentUser.fullName || "Trader")}&backgroundColor=d1fae5`;
      const rankedInList = formattedEntries.find((e) => e.userId === currentUser.id);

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

      if (rankedInList) {
        userStanding = {
          ...rankedInList,
          name: currentUser.fullName || currentUser.email.split("@")[0],
          avatarUrl: currentUser.avatarUrl || defaultAvatar,
          tier: currentTier,
          accountsIncluded: rankedInList.accountsIncluded || ["Primary Account"],
          bio: currentUser.bio || "Disciplined intraday trader on TradingLekha.",
          leaderboardPrivacy: currentUser.leaderboardPrivacy || "PUBLIC",
        };
      } else {
        // Fast DB index lookup for user's existing entry in this period/category
        const existingEntry = await prisma.leaderboardEntry.findFirst({
          where: {
            userId: currentUser.id,
            period,
            category,
          },
        });

        if (existingEntry) {
          const entryReturn = Number(existingEntry.returnPercent);
          const isProfitable = entryReturn > 0;
          const higherCount = formattedEntries.filter((e) => typeof e.rank === "number" && e.returnPercent > entryReturn).length;
          userStanding = {
            rank: currentTier === "basic" || !isProfitable ? "-" : higherCount + 1,
            userId: currentUser.id,
            name: currentUser.fullName || currentUser.email.split("@")[0],
            avatarUrl: currentUser.avatarUrl || defaultAvatar,
            tier: currentTier,
            returnPercent: Number(existingEntry.returnPercent),
            totalProfitInr: Number(existingEntry.totalProfitInr),
            totalProfitUsd: Number(existingEntry.totalProfitUsd),
            totalTrades: existingEntry.totalTrades,
            winningTrades: existingEntry.winningTrades,
            winRate: Number(existingEntry.winRate),
            profitFactor: existingEntry.profitFactor ? Number(existingEntry.profitFactor) : null,
            isVerified: existingEntry.isVerified,
            verificationBadge: existingEntry.isVerified ? "VERIFIED" : "UNVERIFIED",
            accountsIncluded: existingEntry.accountsIncluded && existingEntry.accountsIncluded.length > 0 ? existingEntry.accountsIncluded : ["Primary Account"],
            bio: currentUser.bio || "Disciplined intraday trader on TradingLekha.",
            leaderboardPrivacy: currentUser.leaderboardPrivacy || "PUBLIC",
          };
        } else {
          // Zero-latency fallback
          userStanding = {
            rank: "-",
            userId: currentUser.id,
            name: currentUser.fullName || currentUser.email.split("@")[0],
            avatarUrl: currentUser.avatarUrl || defaultAvatar,
            tier: currentTier,
            returnPercent: 0,
            totalProfitInr: 0,
            totalProfitUsd: 0,
            totalTrades: 0,
            winningTrades: 0,
            winRate: 0,
            profitFactor: null,
            isVerified: currentUser.isVerifiedTrader || false,
            verificationBadge: currentUser.isVerifiedTrader ? "VERIFIED" : "UNVERIFIED",
            accountsIncluded: ["Primary Account"],
            bio: currentUser.bio || "Disciplined intraday trader on TradingLekha.",
            leaderboardPrivacy: currentUser.leaderboardPrivacy || "PUBLIC",
          };
        }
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
