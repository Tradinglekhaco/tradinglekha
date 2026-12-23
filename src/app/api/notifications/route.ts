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
    const rows = await prisma.broadcastNotification.findMany({
      where: {
        createdAt: { gte: thirtyDaysAgo },
        type: { notIn: ["__PROMO_CODES_STORE__", "__OPS_MODERATORS_STORE__"] },
      },
      orderBy: { createdAt: "desc" },
      take: 25,
    });

    const isVerifiedUser = Boolean(user.emailVerified || user.isVerifiedTrader);
    const filtered = isVerifiedUser ? rows : rows.filter((r) => r.audience === "ALL");

    const notifications = filtered.map((r) => ({
      id: r.id,
      type: r.type,
      title: r.title,
      message: r.message,
      audience: r.audience,
      link: r.link || undefined,
      timestamp: new Date(r.createdAt).getTime(),
      read: r.readByUserIds.includes(user.id),
    }));

    return NextResponse.json(
      { notifications },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("GET /api/notifications error:", err);
    return NextResponse.json({ notifications: [] }, { status: 200 });
  }
}
