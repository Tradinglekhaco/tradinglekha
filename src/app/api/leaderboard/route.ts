import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { getUser } from "@/lib/auth";
import { recomputeLeaderboardForPeriod, calculateUserLeaderboardMetrics } from "@/lib/leaderboard/calculator";

const prisma = new PrismaClient();

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const period = (searchParams.get("period") || "monthly") as "daily" | "weekly" | "monthly" | "allTime";
    const category = searchParams.get("category") || "unified";
    const filterVerified = searchParams.get("verified") === "true";

    const currentUser = await getUser();

    // 1. Fetch cached entries from database (Only for non-banned users)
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
      } catch (calcErr) {
        console.error("Leaderboard recomputation background note:", calcErr);
      }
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
          isFlagged: e.isFlagged,
          flagReason: e.flagReason,
          accountsIncluded: e.accountsIncluded && e.accountsIncluded.length > 0 ? e.accountsIncluded : ["Primary Account"],
          bio: e.user.bio || "Disciplined intraday trader on TradingLekha.",
          leaderboardPrivacy: e.user.leaderboardPrivacy || "PUBLIC",
        };
      })
      // Exclude basic users - ONLY Pro and Premium members are shown on the leaderboard
      .filter((e) => e.tier === "pro" || e.tier === "premium");

    // Assign sequential ranks (1, 2, 3...)
    formattedEntries.forEach((entry, idx) => {
      entry.rank = idx + 1;
    });

    // 4. Current User's Standings (always resolved from real user data)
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
        // Calculate on-the-fly for current user
        const userLive = await calculateUserLeaderboardMetrics(currentUser.id, period, category);
        if (userLive) {
          const higherCount = formattedEntries.filter((e) => e.returnPercent > userLive.returnPercent).length;
          userStanding = {
            rank: currentTier === "basic" ? "-" : higherCount + 1,
            userId: currentUser.id,
            name: currentUser.fullName || currentUser.email.split("@")[0],
            avatarUrl: currentUser.avatarUrl || defaultAvatar,
            tier: currentTier,
            returnPercent: userLive.returnPercent,
            totalProfitInr: userLive.totalProfitInr,
            totalProfitUsd: userLive.totalProfitUsd,
            totalTrades: userLive.totalTrades,
            winRate: userLive.winRate,
            isVerified: userLive.isVerified,
            verificationBadge: userLive.verificationBadge,
            isFlagged: userLive.isFlagged,
            flagReason: userLive.flagReason,
            accountsIncluded: userLive.accountsIncluded && userLive.accountsIncluded.length > 0 ? userLive.accountsIncluded : ["Primary Account"],
            bio: currentUser.bio || "Disciplined intraday trader on TradingLekha.",
            leaderboardPrivacy: currentUser.leaderboardPrivacy || "PUBLIC",
          };
        } else {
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
            winRate: 0,
            isVerified: currentUser.isVerifiedTrader || false,
            verificationBadge: currentUser.isVerifiedTrader ? "VERIFIED" : "UNVERIFIED",
            accountsIncluded: ["Primary Account"],
            bio: currentUser.bio || "Disciplined intraday trader on TradingLekha.",
            leaderboardPrivacy: currentUser.leaderboardPrivacy || "PUBLIC",
          };
        }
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
