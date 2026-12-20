import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

function getIstDayKey(date: Date = new Date()): string {
  const ist = new Date(date.getTime() + IST_OFFSET_MS);
  return ist.toISOString().slice(0, 10);
}

let tableEnsured = false;

async function ensureVisitorTable() {
  if (tableEnsured) return;
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS daily_unique_visitors (
      day_key TEXT NOT NULL,
      visitor_id TEXT NOT NULL,
      user_id TEXT,
      first_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (day_key, visitor_id)
    )
  `);
  await prisma.$executeRawUnsafe(`
    CREATE INDEX IF NOT EXISTS idx_daily_unique_visitors_day
    ON daily_unique_visitors (day_key)
  `);
  tableEnsured = true;
}

export async function POST(req: NextRequest) {
  try {
    await ensureVisitorTable();

    const body = await req.json().catch(() => ({}));
    const rawVisitorId =
      typeof body?.visitorId === "string" && body.visitorId.trim().length >= 8
        ? body.visitorId.trim().slice(0, 128)
        : null;
    const rawUserId =
      typeof body?.userId === "string" && body.userId.trim().length > 0
        ? body.userId.trim().slice(0, 128)
        : null;

    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip")?.trim() ||
      "unknown";
    const ua = req.headers.get("user-agent")?.slice(0, 200) || "unknown";

    const dayKey = getIstDayKey();
    const visitorId =
      rawVisitorId ||
      crypto
        .createHash("sha256")
        .update(`${dayKey}|${ip}|${ua}`)
        .digest("hex")
        .slice(0, 32);

    await prisma.$executeRaw`
      INSERT INTO daily_unique_visitors (day_key, visitor_id, user_id)
      VALUES (${dayKey}, ${visitorId}, ${rawUserId})
      ON CONFLICT (day_key, visitor_id) DO UPDATE
      SET user_id = COALESCE(daily_unique_visitors.user_id, EXCLUDED.user_id)
    `;

    return NextResponse.json({ ok: true, dayKey });
  } catch (error) {
    console.error("Visit tracking error:", error);
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
