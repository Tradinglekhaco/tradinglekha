import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/**
 * Lightweight keep-alive endpoint to prevent Supabase Postgres from pausing
 * during low-traffic periods. Hit every 3–5 days via Cloudflare Cron or an
 * external uptime monitor.
 */
export async function GET(req: NextRequest) {
  const configuredSecret = process.env.DB_PING_SECRET;
  if (configuredSecret) {
    const authHeader = req.headers.get("authorization") || "";
    const tokenParam = req.nextUrl.searchParams.get("token") || "";
    if (authHeader !== `Bearer ${configuredSecret}` && tokenParam !== configuredSecret) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const startedAt = Date.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json(
      {
        ok: true,
        db: "awake",
        latencyMs: Date.now() - startedAt,
        timestamp: new Date().toISOString(),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err: any) {
    console.error("GET /api/health/db-ping error:", err);
    return NextResponse.json(
      {
        ok: false,
        db: "error",
        error: err?.message || "Database ping failed",
        timestamp: new Date().toISOString(),
      },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
