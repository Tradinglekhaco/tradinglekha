import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const targetIds = Array.isArray(body.ids) ? (body.ids as string[]) : null;

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const unread = await prisma.broadcastNotification.findMany({
      where: {
        createdAt: { gte: thirtyDaysAgo },
        ...(targetIds && targetIds.length > 0 ? { id: { in: targetIds } } : {}),
        NOT: { readByUserIds: { has: user.id } },
      },
      select: { id: true },
    });

    await Promise.all(
      unread.map((row) =>
        prisma.broadcastNotification.update({
          where: { id: row.id },
          data: {
            readByUserIds: { push: user.id },
          },
        })
      )
    );

    return NextResponse.json({ success: true, markedCount: unread.length });
  } catch (err) {
    console.error("POST /api/notifications/read error:", err);
    return NextResponse.json({ error: "Failed to mark read" }, { status: 500 });
  }
}
