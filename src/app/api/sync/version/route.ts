import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const rows = await prisma.$queryRaw<
      Array<{
        trade_count: number;
        max_trade_created_at: Date | null;
        notes_updated_at: Date | null;
        screenshots_updated_at: Date | null;
        setups_count: number;
        setups_agg: string;
      }>
    >`
      SELECT
        (SELECT COUNT(*)::int FROM trades WHERE user_id = ${user.id}::uuid) AS trade_count,
        (SELECT MAX(created_at) FROM trades WHERE user_id = ${user.id}::uuid) AS max_trade_created_at,
        (SELECT updated_at FROM daily_journals WHERE user_id = ${user.id}::uuid AND date = '1970-01-01'::date LIMIT 1) AS notes_updated_at,
        (SELECT updated_at FROM daily_journals WHERE user_id = ${user.id}::uuid AND date = '1970-01-02'::date LIMIT 1) AS screenshots_updated_at,
        (SELECT COUNT(*)::int FROM setups WHERE user_id = ${user.id}::uuid) AS setups_count,
        COALESCE(
          (SELECT string_agg(id::text || ':' || name, '|' ORDER BY id ASC) FROM setups WHERE user_id = ${user.id}::uuid),
          ''
        ) AS setups_agg
    `;

    const row = rows[0];
    const maxTradeMs = row?.max_trade_created_at
      ? new Date(row.max_trade_created_at).getTime()
      : 0;
    const notesMs = row?.notes_updated_at
      ? new Date(row.notes_updated_at).getTime()
      : 0;
    const screenshotsMs = row?.screenshots_updated_at
      ? new Date(row.screenshots_updated_at).getTime()
      : 0;

    return NextResponse.json(
      {
        tradesVersion: `${row?.trade_count ?? 0}:${maxTradeMs}`,
        notesVersion: String(notesMs),
        screenshotsVersion: String(screenshotsMs),
        setupsVersion: `${row?.setups_count ?? 0}:${row?.setups_agg ?? ""}`,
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
