import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const NOTES_SENTINEL_DATE = new Date("1970-01-01T00:00:00.000Z");
const SCREENSHOTS_SENTINEL_DATE = new Date("1970-01-02T00:00:00.000Z");

export async function GET() {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const [tradeAgg, journalRows, setupRows] = await Promise.all([
      prisma.trade.aggregate({
        where: { userId: user.id },
        _count: true,
        _max: { createdAt: true },
      }),
      prisma.dailyJournal.findMany({
        where: {
          userId: user.id,
          date: { in: [NOTES_SENTINEL_DATE, SCREENSHOTS_SENTINEL_DATE] },
        },
        select: { date: true, updatedAt: true },
      }),
      prisma.setup.findMany({
        where: { userId: user.id },
        select: { id: true, name: true },
        orderBy: { id: "asc" },
      }),
    ]);

    const notesRow = journalRows.find(
      (r) => r.date.getTime() === NOTES_SENTINEL_DATE.getTime()
    );
    const screenshotsRow = journalRows.find(
      (r) => r.date.getTime() === SCREENSHOTS_SENTINEL_DATE.getTime()
    );

    return NextResponse.json(
      {
        tradesVersion: `${tradeAgg._count}:${tradeAgg._max.createdAt?.getTime() ?? 0}`,
        notesVersion: String(notesRow?.updatedAt?.getTime() ?? 0),
        screenshotsVersion: String(screenshotsRow?.updatedAt?.getTime() ?? 0),
        setupsVersion: `${setupRows.length}:${setupRows.map((s) => `${s.id}:${s.name}`).join("|")}`,
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      }
    );
  } catch (err) {
    console.error("GET /api/sync/version error:", err);
    return NextResponse.json({ error: "Failed to check sync version" }, { status: 500 });
  }
}
