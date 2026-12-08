import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

let cachedBroadcasts: { rows: any[]; expiresAt: number } | null = null;
const BROADCAST_CACHE_TTL_MS = 30 * 1000;

export async function GET() {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ notifications: [] }, { status: 200 });
    }

    let rows: any[];
    if (cachedBroadcasts && Date.now() < cachedBroadcasts.expiresAt) {
      rows = cachedBroadcasts.rows;
    } else {
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      rows = await prisma.broadcastNotification.findMany({
        where: {
          createdAt: { gte: thirtyDaysAgo },
          type: { not: "__PROMO_CODES_STORE__" },
        },
        orderBy: { createdAt: "desc" },
        take: 25,
      });
      cachedBroadcasts = { rows, expiresAt: Date.now() + BROADCAST_CACHE_TTL_MS };
    }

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

    return NextResponse.json({ notifications });
  } catch (err) {
    console.error("GET /api/notifications error:", err);
    return NextResponse.json({ notifications: [] }, { status: 200 });
  }
}
