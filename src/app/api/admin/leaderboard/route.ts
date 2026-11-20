import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { getUser } from "@/lib/auth";

const prisma = new PrismaClient();

export async function GET(req: NextRequest) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
    }

    // 1. Fetch flagged users
    const flagged = await prisma.leaderboardFlaggedUser.findMany({
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            isBanned: true,
            isVerifiedTrader: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    // 2. Fetch or create default sponsor config
    let sponsor = await prisma.sponsorConfig.findFirst({
      where: { category: "unified" },
    });

    if (!sponsor) {
      sponsor = await prisma.sponsorConfig.create({
        data: {
          name: "Zerodha",
          logoUrl: "https://zerodha.com/static/images/logo.svg",
          bannerUrl: "",
          affiliateUrl: "https://zerodha.com/open-account?c=TLPRO",
          ctaText: "Open Account",
          category: "unified",
          topPrizes: [
            { rank: 1, prize: "₹25,000 Cash Prize + Pro 1 Year" },
            { rank: 2, prize: "₹15,000 Cash Prize + Pro 6 Mo" },
            { rank: 3, prize: "₹10,000 Cash Prize + Pro 3 Mo" },
          ],
          isActive: false, // Default hidden as instructed
        },
      });
    }

    // 3. Stats summary
    const totalEntries = await prisma.leaderboardEntry.count({
      where: { period: "monthly" },
    });
    const pendingFlagsCount = flagged.filter((f) => f.status === "PENDING").length;
    const totalAffiliateClicks = sponsor.clicksCount;
    const totalReferrals = await prisma.userReferral.count();

    return NextResponse.json({
      flagged: flagged.map((f) => ({
        id: f.id,
        userId: f.userId,
        userName: f.user.fullName || f.user.email.split("@")[0],
        userEmail: f.user.email,
        reason: f.reason,
        returnPercent: f.returnPercent ? Number(f.returnPercent) : null,
        period: f.period,
        status: f.status,
        createdAt: f.createdAt,
        isBanned: f.user.isBanned,
        isVerified: f.user.isVerifiedTrader,
      })),
      sponsor,
      stats: {
        totalEntries,
        pendingFlagsCount,
        totalAffiliateClicks,
        totalReferrals,
      },
    });
  } catch (error: any) {
    console.error("Admin leaderboard error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
    }

    const json = await req.json();
    const { action } = json;

    // Action 1: Review Flag (Approve / Reject)
    if (action === "review_flag") {
      const { flagId, status, notes } = json;
      const updated = await prisma.leaderboardFlaggedUser.update({
        where: { id: flagId },
        data: {
          status, // "APPROVED" or "REJECTED"
          reviewedBy: user.email,
          reviewNotes: notes || null,
          updatedAt: new Date(),
        },
      });

      // If approved, clear the isFlagged on the user's leaderboard entry so they appear
      if (status === "APPROVED") {
        await prisma.leaderboardEntry.updateMany({
          where: { userId: updated.userId, period: updated.period },
          data: { isFlagged: false },
        });
      }

      return NextResponse.json({ success: true, updated });
    }

    // Action 2: Update Sponsor Config
    if (action === "update_sponsor") {
      const { id, name, logoUrl, bannerUrl, affiliateUrl, ctaText, isActive, topPrizes } = json;
      const updated = await prisma.sponsorConfig.update({
        where: { id },
        data: {
          name,
          logoUrl,
          bannerUrl,
          affiliateUrl,
          ctaText,
          isActive: Boolean(isActive),
          topPrizes: topPrizes || undefined,
          updatedAt: new Date(),
        },
      });
      return NextResponse.json({ success: true, sponsor: updated });
    }

    // Action 3: Toggle User Verification (prisma.user.update)
    if (action === "toggle_verify") {
      const { targetUserId, isVerified } = json;
      const updatedUser = await prisma.user.upsert({
        where: { id: targetUserId },
        update: { isVerifiedTrader: Boolean(isVerified) },
        create: {
          id: targetUserId,
          email: `${targetUserId}@tradinglekha.internal`,
          isVerifiedTrader: Boolean(isVerified),
        },
      });

      // Update leaderboard entry badges
      await prisma.leaderboardEntry.updateMany({
        where: { userId: targetUserId },
        data: {
          isVerified: Boolean(isVerified),
          verificationBadge: isVerified ? "VERIFIED" : "UNVERIFIED",
        },
      });

      return NextResponse.json({ success: true, isVerified: updatedUser.isVerifiedTrader });
    }

    // Action 4: Ban / Unban User
    if (action === "toggle_ban") {
      const { targetUserId, isBanned, reason } = json;
      const updatedUser = await prisma.user.upsert({
        where: { id: targetUserId },
        update: {
          isBanned: Boolean(isBanned),
          banReason: reason || null,
        },
        create: {
          id: targetUserId,
          email: `${targetUserId}@tradinglekha.internal`,
          isBanned: Boolean(isBanned),
          banReason: reason || null,
        },
      });

      return NextResponse.json({ success: true, isBanned: updatedUser.isBanned });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (error: any) {
    console.error("Admin leaderboard action error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
