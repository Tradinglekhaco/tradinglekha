import { NextRequest, NextResponse } from "next/server";
import { getOpsActor } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { clearLeaderboardApiCache } from "@/app/api/leaderboard/route";

export async function GET(req: NextRequest) {
  try {
    const actor = await getOpsActor();
    if (!actor) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (actor.role !== "admin") {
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

    // 3. Fetch Leaderboard Verification Requests + user trade history for admin audit
    const verificationRequestsRaw = await prisma.leaderboardVerificationRequest.findMany({
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            username: true,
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
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    const verificationRequests = await Promise.all(
      verificationRequestsRaw.map(async (vr) => {
        const recentTrades = await prisma.trade.findMany({
          where: { userId: vr.userId, status: "CLOSED" },
          orderBy: { closedAt: "desc" },
          take: 25,
          select: {
            id: true,
            symbol: true,
            side: true,
            entryPrice: true,
            exitPrice: true,
            pnl: true,
            currency: true,
            source: true,
            closedAt: true,
            grade: true,
          },
        });
        return {
          id: vr.id,
          userId: vr.userId,
          userName: vr.user.fullName || vr.user.username || vr.user.email.split("@")[0],
          userEmail: vr.user.email,
          tier: vr.user.subscriptions?.[0]?.planType || "pro",
          isVerifiedTrader: vr.user.isVerifiedTrader,
          status: vr.status,
          brokerName: vr.brokerName,
          accountProofNote: vr.accountProofNote,
          totalTradesAtReq: vr.totalTradesAtReq,
          winRateAtReq: vr.winRateAtReq ? Number(vr.winRateAtReq) : 0,
          netPnlAtReq: vr.netPnlAtReq ? Number(vr.netPnlAtReq) : 0,
          adminNote: vr.adminNote,
          createdAt: vr.createdAt,
          recentTrades: recentTrades.map((t) => ({
            ...t,
            entryPrice: t.entryPrice ? Number(t.entryPrice) : null,
            exitPrice: t.exitPrice ? Number(t.exitPrice) : null,
            pnl: t.pnl ? Number(t.pnl) : 0,
          })),
        };
      })
    );

    // 4. Stats summary
    const totalEntries = await prisma.leaderboardEntry.count({
      where: { period: "monthly" },
    });
    const pendingFlagsCount = flagged.filter((f) => f.status === "PENDING").length;
    const totalAffiliateClicks = sponsor.clicksCount;
    const totalReferrals = await prisma.userReferral.count();

    const flaggedWithDetails = await Promise.all(
      flagged.map(async (f) => {
        const userTrades = await prisma.trade.findMany({
          where: { userId: f.userId, status: "CLOSED" },
          orderBy: { closedAt: "desc" },
          take: 500,
          select: {
            id: true,
            accountId: true,
            symbol: true,
            side: true,
            size: true,
            entryPrice: true,
            sourceTradeId: true,
            brokerTradeId: true,
            openedAt: true,
            entryTime: true,
            closedAt: true,
            exitTime: true,
          },
        });

        const fpCounts = new Map<string, { symbol: string; side: string; size: number; entryPrice: number; closedAt: string; count: number }>();
        const impossibleSamples: Array<{ symbol: string; openedAt: string | null; closedAt: string }> = [];
        const maxFutureMs = Date.now() + 5 * 60 * 1000;

        for (const t of userTrades) {
          const closeRaw = t.closedAt || t.exitTime;
          if (!closeRaw) continue;
          const closeDate = new Date(closeRaw);
          if (isNaN(closeDate.getTime())) continue;

          if (closeDate.getTime() > maxFutureMs) {
            if (impossibleSamples.length < 3) {
              impossibleSamples.push({
                symbol: t.symbol || "—",
                openedAt: t.openedAt ? new Date(t.openedAt).toISOString() : null,
                closedAt: closeDate.toISOString(),
              });
            }
          } else {
            const openRaw = t.entryTime || t.openedAt;
            if (openRaw) {
              const openDate = new Date(openRaw);
              if (!isNaN(openDate.getTime()) && closeDate.getTime() < openDate.getTime() && impossibleSamples.length < 3) {
                impossibleSamples.push({
                  symbol: t.symbol || "—",
                  openedAt: openDate.toISOString(),
                  closedAt: closeDate.toISOString(),
                });
              }
            }
          }

          if (!t.sourceTradeId && !t.brokerTradeId) {
            const fp = [
              t.accountId || "default",
              String(t.symbol || "").toUpperCase().trim(),
              closeDate.toISOString(),
              String(t.side || "").toUpperCase().trim(),
              Number(t.size || 0).toFixed(6),
              Number(t.entryPrice || 0).toFixed(6),
            ].join("|");
            const existing = fpCounts.get(fp);
            if (existing) {
              existing.count += 1;
            } else {
              fpCounts.set(fp, {
                symbol: t.symbol || "—",
                side: String(t.side || "—"),
                size: Number(t.size || 0),
                entryPrice: Number(t.entryPrice || 0),
                closedAt: closeDate.toISOString(),
                count: 1,
              });
            }
          }
        }

        const duplicateSamples = Array.from(fpCounts.values())
          .filter((d) => d.count > 1)
          .slice(0, 3);

        return {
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
          details: {
            totalClosedTrades: userTrades.length,
            latestTradeAt: userTrades[0]?.closedAt || userTrades[0]?.exitTime || null,
            duplicateSamples,
            impossibleSamples,
          },
        };
      })
    );

    return NextResponse.json({
      flagged: flaggedWithDetails,
      verificationRequests,
      sponsor,
      stats: {
        totalEntries,
        pendingFlagsCount,
        pendingVerificationsCount: verificationRequests.filter((v) => v.status === "PENDING").length,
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
    const actor = await getOpsActor();
    if (!actor) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (actor.role !== "admin") {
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
          reviewedBy: actor.loginId || actor.name,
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

    // Action 5: Review Leaderboard Verification Request (Approve / Reject)
    if (action === "review_verification") {
      const { requestId, decision, adminNote } = json;
      const status = decision === "APPROVED" ? "APPROVED" : "REJECTED";
      const updatedReq = await prisma.leaderboardVerificationRequest.update({
        where: { id: requestId },
        data: {
          status,
          adminNote: typeof adminNote === "string" ? adminNote.trim() || null : null,
          reviewedBy: actor.loginId || actor.name,
          reviewedAt: new Date(),
        },
      });

      const isVerified = status === "APPROVED";
      await prisma.user.update({
        where: { id: updatedReq.userId },
        data: { isVerifiedTrader: isVerified },
      });

      await prisma.leaderboardEntry.updateMany({
        where: { userId: updatedReq.userId },
        data: {
          isVerified,
          verificationBadge: isVerified ? "VERIFIED" : "UNVERIFIED",
        },
      });

      clearLeaderboardApiCache();
      return NextResponse.json({ success: true, request: updatedReq, isVerified });
    }

    // Action 6: Moderation Hold / Restore / Remove Rank (Discipline Leaderboard v2.0)
    if (action === "hold_rank" || action === "restore_rank" || action === "remove_rank") {
      const { targetUserId, periodType, reason } = json;
      if (!targetUserId) {
        return NextResponse.json({ error: "targetUserId is required" }, { status: 400 });
      }
      const note = typeof reason === "string" ? reason.trim() : "";

      if (action === "hold_rank") {
        await prisma.leaderboardFlaggedUser.create({
          data: {
            userId: targetUserId,
            period: periodType || "weekly",
            reason: note || "Placed on administrative rank hold",
            status: "PENDING",
            reviewedBy: actor.loginId || actor.name,
          },
        });
        await prisma.disciplineLeaderboardSnapshot.updateMany({
          where: {
            userId: targetUserId,
            ...(periodType ? { periodType } : {}),
          },
          data: { verificationStatus: "HOLD", rank: null, adminCorrectionReason: note || null },
        });
      } else if (action === "restore_rank") {
        await prisma.leaderboardFlaggedUser.updateMany({
          where: {
            userId: targetUserId,
            ...(periodType ? { period: periodType } : {}),
            status: "PENDING",
          },
          data: {
            status: "APPROVED",
            reviewNotes: note || "Restored by admin",
            reviewedBy: actor.loginId || actor.name,
            updatedAt: new Date(),
          },
        });
        await prisma.disciplineLeaderboardSnapshot.updateMany({
          where: {
            userId: targetUserId,
            ...(periodType ? { periodType } : {}),
            verificationStatus: "HOLD",
          },
          data: { verificationStatus: "SELF_REPORTED", adminCorrectionReason: note || null },
        });
      } else if (action === "remove_rank") {
        await prisma.leaderboardFlaggedUser.updateMany({
          where: {
            userId: targetUserId,
            ...(periodType ? { period: periodType } : {}),
            status: "PENDING",
          },
          data: {
            status: "REJECTED",
            reviewNotes: note || "Removed by admin",
            reviewedBy: actor.loginId || actor.name,
            updatedAt: new Date(),
          },
        });
        await prisma.disciplineLeaderboardSnapshot.updateMany({
          where: {
            userId: targetUserId,
            ...(periodType ? { periodType } : {}),
          },
          data: { visibility: "PRIVATE", rank: null, adminCorrectionReason: note || null },
        });
      }

      clearLeaderboardApiCache();
      return NextResponse.json({ success: true, action });
    }

    // Action 7: Audited Late Correction / Freeze on Snapshot
    if (action === "freeze_snapshot" || action === "correct_frozen_snapshot") {
      const { periodType, periodKey, targetUserId, reason } = json;
      if (!periodType || !periodKey) {
        return NextResponse.json({ error: "periodType and periodKey required" }, { status: 400 });
      }
      if (action === "freeze_snapshot") {
        await prisma.disciplineLeaderboardSnapshot.updateMany({
          where: { periodType, periodKey },
          data: { isFrozen: true },
        });
        clearLeaderboardApiCache();
        return NextResponse.json({ success: true, frozen: true });
      }
      if (!targetUserId || !reason) {
        return NextResponse.json({ error: "targetUserId and audit reason required" }, { status: 400 });
      }
      const existing = await prisma.disciplineLeaderboardSnapshot.findUnique({
        where: { userId_periodType_periodKey: { userId: targetUserId, periodType, periodKey } },
      });
      if (!existing) {
        return NextResponse.json({ error: "Snapshot not found" }, { status: 404 });
      }
      await prisma.disciplineLeaderboardSnapshot.update({
        where: { id: existing.id },
        data: {
          scoreVersion: existing.scoreVersion + 1,
          adminCorrectionReason: String(reason).trim(),
          snapshotAt: new Date(),
        },
      });
      clearLeaderboardApiCache();
      return NextResponse.json({ success: true, scoreVersion: existing.scoreVersion + 1 });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (error: any) {
    console.error("Admin leaderboard action error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
