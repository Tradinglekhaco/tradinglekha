import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { getUser } from "@/lib/auth";
import { formatMemberNumber } from "@/components/plan-identifier";

const prisma = new PrismaClient();

export async function GET(req: NextRequest) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Ensure user has a referral code
    let referralCode = user.referralCode;
    if (!referralCode) {
      referralCode = formatMemberNumber(user.id);
      await prisma.user.update({
        where: { id: user.id },
        data: { referralCode },
      });
    }

    const host = req.headers.get("host") || "tradinglekha.com";
    const protocol = host.includes("localhost") ? "http" : "https";
    const referralLink = `${protocol}://${host}/auth/signup?ref=${referralCode}`;

    const referrals = await prisma.userReferral.findMany({
      where: { referrerId: user.id },
      include: {
        referee: {
          select: {
            id: true,
            fullName: true,
            email: true,
            createdAt: true,
            isVerifiedTrader: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      referralCode,
      referralLink,
      totalInvited: referrals.length,
      activeTraders: referrals.filter((r) => r.status === "ACTIVE" || r.status === "CONVERTED").length,
      referrals: referrals.map((r) => ({
        id: r.id,
        refereeName: r.referee.fullName || r.referee.email.split("@")[0],
        status: r.status,
        joinedAt: r.createdAt,
        isVerified: r.referee.isVerifiedTrader,
      })),
    });
  } catch (error: any) {
    console.error("Referrals API error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
