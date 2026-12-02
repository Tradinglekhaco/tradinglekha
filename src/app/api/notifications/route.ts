import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ notifications: [] }, { status: 200 });
    }

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const isVerifiedUser = Boolean(user.emailVerified || user.isVerifiedTrader);

    const rows = await prisma.broadcastNotification.findMany({
      where: {
        createdAt: { gte: thirtyDaysAgo },
        type: { not: "__PROMO_CODES_STORE__" },
        ...(isVerifiedUser ? {} : { audience: "ALL" }),
      },
      orderBy: { createdAt: "desc" },
      take: 25,
    });

    const notifications = rows.map((r) => ({
      id: r.id,
      type: r.type,
      title: r.title,
      message: r.message,
      audience: r.audience,
      link: r.link || undefined,
      timestamp: r.createdAt.getTime(),
      read: r.readByUserIds.includes(user.id),
    }));

    return NextResponse.json({ notifications });
  } catch (err) {
    console.error("GET /api/notifications error:", err);
    return NextResponse.json({ notifications: [] }, { status: 200 });
  }
}
