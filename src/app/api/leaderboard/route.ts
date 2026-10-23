import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { getUser } from "@/lib/auth";
import { recomputeLeaderboardForPeriod, calculateUserLeaderboardMetrics } from "@/lib/leaderboard/calculator";

const prisma = new PrismaClient();

// Initial competitive benchmarks matching the standard leaderboard showcase
const SEED_BENCHMARK_PROFILES = [
  { name: "Kianna Torff", avatarUrl: "https://api.dicebear.com/7.x/notionists/svg?seed=Kianna&backgroundColor=transparent", returnPercent: 47.35, profitInr: 118375, profitUsd: 1420.5, capitalInr: 250000, trades: 88, winRate: 78.4, winStreak: 8, profitFactor: 2.4, tier: "premium", isVerified: true, bio: "Systematic price action trader focusing on high-probability liquidity sweeps & R:R > 2.5." },
  { name: "Abram Mango", avatarUrl: "https://api.dicebear.com/7.x/notionists/svg?seed=Abram&backgroundColor=transparent", returnPercent: 37.16, profitInr: 92900, profitUsd: 1115.0, capitalInr: 250000, trades: 100, winRate: 73.0, winStreak: 4, profitFactor: 2.1, tier: "pro", isVerified: true, bio: "Momentum breakout trader across Indian Equities & Nifty 50 futures." },
  { name: "Alfonso Lubin", avatarUrl: "https://api.dicebear.com/7.x/notionists/svg?seed=Alfonso&backgroundColor=transparent", returnPercent: 33.00, profitInr: 82516, profitUsd: 990.2, capitalInr: 250000, trades: 89, winRate: 70.8, winStreak: 3, profitFactor: 1.9, tier: "pro", isVerified: true, bio: "Swing macro trader executing disciplined risk management across Commodities & Gold." },
  { name: "Maren Gouse", avatarUrl: "https://api.dicebear.com/7.x/notionists/svg?seed=Maren&backgroundColor=transparent", returnPercent: 29.50, profitInr: 73750, profitUsd: 885.0, capitalInr: 250000, trades: 90, winRate: 65.5, winStreak: 5, profitFactor: 1.7, tier: "pro", isVerified: true, bio: "Trend following systematic execution with tight stop losses." },
  { name: "Cooper Lipshutz", avatarUrl: "https://api.dicebear.com/7.x/notionists/svg?seed=Cooper&backgroundColor=transparent", returnPercent: 24.60, profitInr: 61600, profitUsd: 740.0, capitalInr: 250000, trades: 78, winRate: 63.2, winStreak: 3, profitFactor: 1.6, tier: "basic", isVerified: false, bio: "Forex and currency pairs intraday swing trader." },
  { name: "Terry Vaccaro", avatarUrl: "https://api.dicebear.com/7.x/notionists/svg?seed=Terry&backgroundColor=transparent", returnPercent: 20.65, profitInr: 51660, profitUsd: 620.0, capitalInr: 250000, trades: 65, winRate: 61.0, winStreak: 2, profitFactor: 1.5, tier: "pro", isVerified: true, bio: "Crypto liquidity scalp execution on 5m order flow." },
  { name: "Lindsey George", avatarUrl: "https://api.dicebear.com/7.x/notionists/svg?seed=Lindsey&backgroundColor=transparent", returnPercent: 17.00, profitInr: 42500, profitUsd: 510.0, capitalInr: 250000, trades: 58, winRate: 59.4, winStreak: 4, profitFactor: 1.4, tier: "basic", isVerified: false, bio: "Options buying with strict 1:2 risk-reward discipline." },
  { name: "Jaydon Siphron", avatarUrl: "https://api.dicebear.com/7.x/notionists/svg?seed=Jaydon&backgroundColor=transparent", returnPercent: 14.30, profitInr: 35825, profitUsd: 430.0, capitalInr: 250000, trades: 49, winRate: 57.1, winStreak: 2, profitFactor: 1.4, tier: "pro", isVerified: true, bio: "Volume profile and VWAP intraday mean reversion trader." },
  { name: "Mira Levin", avatarUrl: "https://api.dicebear.com/7.x/notionists/svg?seed=Mira&backgroundColor=transparent", returnPercent: 12.00, profitInr: 30000, profitUsd: 360.0, capitalInr: 250000, trades: 44, winRate: 55.0, winStreak: 1, profitFactor: 1.3, tier: "basic", isVerified: false, bio: "Trading mechanical setups and logging emotional habits daily." },
  { name: "Jaxson Saris", avatarUrl: "https://api.dicebear.com/7.x/notionists/svg?seed=Jaxson&backgroundColor=transparent", returnPercent: 9.65, profitInr: 24160, profitUsd: 290.0, capitalInr: 250000, trades: 38, winRate: 53.5, winStreak: 2, profitFactor: 1.2, tier: "basic", isVerified: true, bio: "Breakout trader tracking psychology leaks and execution metrics." },
];

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const period = (searchParams.get("period") || "monthly") as "daily" | "weekly" | "monthly" | "allTime";
    const category = searchParams.get("category") || "unified";
    const filterVerified = searchParams.get("verified") === "true";

    const currentUser = await getUser();

    // 1. Fetch cached entries from database
    let entries = await prisma.leaderboardEntry.findMany({
      where: {
        period,
        category,
        isFlagged: false,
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
              select: { planType: true },
              take: 1,
            },
          },
        },
      },
      orderBy: { returnPercent: "desc" },
      take: 100,
    });

    // 2. Check cache freshness (refresh if empty or older than 15 minutes)
    const tenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000);
    const isStale = entries.length === 0 || entries[0].updatedAt < tenMinutesAgo;

    if (isStale) {
      try {
        await recomputeLeaderboardForPeriod(period, category);
        entries = await prisma.leaderboardEntry.findMany({
          where: {
            period,
            category,
            isFlagged: false,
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
                  select: { planType: true },
                  take: 1,
                },
              },
            },
          },
          orderBy: { returnPercent: "desc" },
          take: 100,
        });
      } catch (calcErr) {
        console.error("Leaderboard recomputation background note:", calcErr);
      }
    }

    // 3. Current User's Standings (always included even if outside top 100)
    let userStanding = null;
    if (currentUser) {
      const defaultAvatar = currentUser.avatarUrl || `https://api.dicebear.com/7.x/notionists/svg?seed=${encodeURIComponent(currentUser.fullName || "Trader")}&backgroundColor=d1fae5`;
      const userCached = entries.find((e) => e.userId === currentUser.id);

      if (userCached) {
        userStanding = {
          rank: userCached.rank,
          userId: currentUser.id,
          name: currentUser.fullName || currentUser.email.split("@")[0],
          avatarUrl: currentUser.avatarUrl || defaultAvatar,
          tier: currentUser.tier || "basic",
          returnPercent: Number(userCached.returnPercent),
          totalProfitInr: Number(userCached.totalProfitInr),
          totalProfitUsd: Number(userCached.totalProfitUsd),
          totalTrades: userCached.totalTrades,
          winRate: Number(userCached.winRate),
          isVerified: userCached.isVerified,
          verificationBadge: userCached.verificationBadge,
          accountsIncluded: ["Binary", "Gold", "Indian Market"],
          bio: currentUser.bio || "Disciplined intraday trader on TradingLekha.",
          leaderboardPrivacy: currentUser.leaderboardPrivacy || "PUBLIC",
        };
      } else {
        // Calculate on-the-fly for the current user
        const userLive = await calculateUserLeaderboardMetrics(currentUser.id, period, category);
        if (userLive) {
          // Count how many entries have higher return to determine exact rank
          const higherCount = await prisma.leaderboardEntry.count({
            where: {
              period,
              category,
              returnPercent: { gt: userLive.returnPercent },
              isFlagged: false,
            },
          });

          userStanding = {
            rank: higherCount + 1,
            userId: currentUser.id,
            name: currentUser.fullName || currentUser.email.split("@")[0],
            avatarUrl: currentUser.avatarUrl || defaultAvatar,
            tier: currentUser.tier || "basic",
            returnPercent: userLive.returnPercent,
            totalProfitInr: userLive.totalProfitInr,
            totalProfitUsd: userLive.totalProfitUsd,
            totalTrades: userLive.totalTrades,
            winRate: userLive.winRate,
            isVerified: userLive.isVerified,
            verificationBadge: userLive.verificationBadge,
            accountsIncluded: ["Binary", "Gold", "Indian Market"],
            bio: currentUser.bio || "Disciplined intraday trader on TradingLekha.",
            leaderboardPrivacy: currentUser.leaderboardPrivacy || "PUBLIC",
          };
        } else {
          // User has no trades in this period
          userStanding = {
            rank: "-",
            userId: currentUser.id,
            name: currentUser.fullName || currentUser.email.split("@")[0],
            avatarUrl: currentUser.avatarUrl || defaultAvatar,
            tier: currentUser.tier || "basic",
            returnPercent: 0,
            totalProfitInr: 0,
            totalProfitUsd: 0,
            totalTrades: 0,
            winRate: 0,
            isVerified: currentUser.isVerifiedTrader || false,
            verificationBadge: currentUser.isVerifiedTrader ? "VERIFIED" : "UNVERIFIED",
            accountsIncluded: ["Binary", "Gold", "Indian Market"],
            bio: currentUser.bio || "Disciplined intraday trader on TradingLekha.",
            leaderboardPrivacy: currentUser.leaderboardPrivacy || "PUBLIC",
          };
        }
      }
    }

    // 4. Format Output List
    let formattedEntries = entries.map((e) => {
      const activeSub = e.user.subscriptions[0];
      const tier = activeSub?.planType?.toLowerCase() || "basic";
      return {
        id: e.id,
        rank: e.rank,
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
        verificationBadge: e.verificationBadge,
        accountsIncluded: ["Binary", "Gold", "Indian Market"],
        bio: e.user.bio || "Disciplined intraday trader on TradingLekha.",
        leaderboardPrivacy: e.user.leaderboardPrivacy || "PUBLIC",
      };
    });

    // If database has fewer than 5 entries, merge benchmark seeds so the UI is immediately functional and competitive
    if (formattedEntries.length < 5) {
      const benchmarkList = SEED_BENCHMARK_PROFILES.map((seed, idx) => ({
        id: `seed_${idx + 1}`,
        rank: idx + 1,
        userId: `seed_user_${idx + 1}`,
        name: seed.name,
        email: `${seed.name.toLowerCase().replace(/[^a-z]/g, "")}@trader.tl`,
        avatarUrl: seed.avatarUrl || `https://api.dicebear.com/7.x/notionists/svg?seed=${encodeURIComponent(seed.name)}&backgroundColor=e2e8f0`,
        tier: seed.tier,
        returnPercent: seed.returnPercent,
        totalProfitInr: seed.profitInr,
        totalProfitUsd: seed.profitUsd,
        totalStartingCapitalInr: seed.capitalInr,
        totalTrades: seed.trades,
        winningTrades: Math.round((seed.trades * seed.winRate) / 100),
        winRate: seed.winRate,
        winStreak: seed.winStreak || 5,
        profitFactor: seed.profitFactor || 2.1,
        isVerified: seed.isVerified,
        verificationBadge: seed.isVerified ? "VERIFIED" : "UNVERIFIED",
        accountsIncluded: ["Binary", "Gold", "Indian Market"],
        bio: seed.bio || "Disciplined intraday trader on TradingLekha.",
        leaderboardPrivacy: "PUBLIC",
      }));

      // If user has trades, insert user in proper ranked position
      if (userStanding && userStanding.totalTrades > 0) {
        const combined = [...benchmarkList, userStanding as any].sort((a, b) => b.returnPercent - a.returnPercent);
        combined.forEach((c, i) => {
          c.rank = i + 1;
        });
        formattedEntries = combined;
      } else {
        formattedEntries = benchmarkList;
      }
    }

    // 5. Check for Active Sponsor (Hidden by default when isActive is false)
    const sponsorConfig = await prisma.sponsorConfig.findFirst({
      where: {
        isActive: true,
        category: { in: [category, "unified"] },
      },
    });

    return NextResponse.json({
      period,
      category,
      entries: formattedEntries,
      currentUser: userStanding,
      sponsor: sponsorConfig || null,
      lastUpdated: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error("Leaderboard API error:", error);
    return NextResponse.json({ error: error.message || "Failed to load leaderboard" }, { status: 500 });
  }
}
