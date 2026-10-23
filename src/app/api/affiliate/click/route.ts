import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { getUser } from "@/lib/auth";

const prisma = new PrismaClient();

export async function POST(req: NextRequest) {
  try {
    const json = await req.json();
    const { sponsorId, referrerUrl } = json;

    if (!sponsorId) {
      return NextResponse.json({ error: "sponsorId required" }, { status: 400 });
    }

    const user = await getUser();
    const ip = req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "unknown";
    const userAgent = req.headers.get("user-agent") || "";

    // 1. Record log
    await prisma.affiliateClickLog.create({
      data: {
        sponsorId,
        userId: user?.id || null,
        ipAddress: ip.slice(0, 50),
        userAgent: userAgent.slice(0, 500),
        referrerUrl: referrerUrl ? String(referrerUrl).slice(0, 500) : null,
      },
    });

    // 2. Increment sponsor clicks count
    const sponsor = await prisma.sponsorConfig.update({
      where: { id: sponsorId },
      data: {
        clicksCount: { increment: 1 },
      },
      select: {
        affiliateUrl: true,
        name: true,
      },
    });

    return NextResponse.json({
      success: true,
      affiliateUrl: sponsor.affiliateUrl,
    });
  } catch (error: any) {
    console.error("Affiliate click logging error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
