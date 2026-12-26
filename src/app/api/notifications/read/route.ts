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
    const dismiss = Boolean(body.dismiss);
    const dismissedMarker = `dismissed:${user.id}`;

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const rows = await prisma.broadcastNotification.findMany({
      where: {
        createdAt: { gte: thirtyDaysAgo },
        ...(targetIds && targetIds.length > 0 ? { id: { in: targetIds } } : {}),
        NOT: { readByUserIds: { has: dismiss ? dismissedMarker : user.id } },
      },
      select: { id: true, readByUserIds: true },
    });

    await Promise.all(
      rows.map((row) => {
        const toAdd: string[] = [];
        if (!row.readByUserIds.includes(user.id)) {
          toAdd.push(user.id);
        }
        if (dismiss && !row.readByUserIds.includes(dismissedMarker)) {
          toAdd.push(dismissedMarker);
        }
        if (toAdd.length === 0) return Promise.resolve();
        return prisma.broadcastNotification.update({
          where: { id: row.id },
          data: {
            readByUserIds: { push: toAdd },
          },
        });
      })
    );

    return NextResponse.json({ success: true, markedCount: rows.length });
  } catch (err) {
    console.error("POST /api/notifications/read error:", err);
    return NextResponse.json({ error: "Failed to mark read" }, { status: 500 });
  }
}
