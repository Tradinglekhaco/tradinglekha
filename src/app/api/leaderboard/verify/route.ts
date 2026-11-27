import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const latestRequest = await prisma.leaderboardVerificationRequest.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      isPro: Boolean(user.isPro),
      tier: user.tier || "basic",
      isVerifiedTrader: Boolean(user.isVerifiedTrader),
      request: latestRequest,
    });
  } catch (err) {
    console.error("GET /api/leaderboard/verify error:", err);
    return NextResponse.json({ error: "Failed to check verification status" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!user.isPro) {
      return NextResponse.json(
        { error: "Leaderboard verification is reserved for Pro & Premium members." },
        { status: 403 }
      );
    }

    if (user.isVerifiedTrader) {
      return NextResponse.json(
        { error: "Your account is already verified on the Leaderboard." },
        { status: 400 }
      );
    }

    const existingPending = await prisma.leaderboardVerificationRequest.findFirst({
      where: { userId: user.id, status: "PENDING" },
    });
    if (existingPending) {
      return NextResponse.json({
        success: true,
        alreadyPending: true,
        request: existingPending,
      });
    }

    const body = await req.json();
    const brokerName =
      typeof body.brokerName === "string" ? body.brokerName.trim().slice(0, 120) : null;
    const accountProofNote =
      typeof body.accountProofNote === "string"
        ? body.accountProofNote.trim().slice(0, 2000)
        : null;
    const proofLinks = Array.isArray(body.proofLinks)
      ? body.proofLinks
          .filter((x: unknown) => typeof x === "string" && x.trim().length > 0)
          .slice(0, 4)
      : [];

    // Snapshot user's real closed trade stats for admin review
    const trades = await prisma.trade.findMany({
      where: { userId: user.id, status: "CLOSED" },
      select: { pnl: true },
    });

    const totalTrades = trades.length;
    const wins = trades.filter((t) => Number(t.pnl || 0) > 0).length;
    const winRate = totalTrades > 0 ? Number(((wins / totalTrades) * 100).toFixed(2)) : 0;
    const netPnl = trades.reduce((sum, t) => sum + Number(t.pnl || 0), 0);

    const created = await prisma.leaderboardVerificationRequest.create({
      data: {
        userId: user.id,
        status: "PENDING",
        brokerName,
        accountProofNote,
        proofLinks,
        totalTradesAtReq: totalTrades,
        winRateAtReq: winRate,
        netPnlAtReq: netPnl,
      },
    });

    return NextResponse.json({ success: true, request: created }, { status: 201 });
  } catch (err) {
    console.error("POST /api/leaderboard/verify error:", err);
    return NextResponse.json({ error: "Failed to submit verification request" }, { status: 500 });
  }
}
