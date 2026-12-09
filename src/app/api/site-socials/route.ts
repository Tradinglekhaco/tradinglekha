import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export interface SiteSocialItem {
  id: string;
  platform: string;
  label: string;
  url: string;
  isActive: boolean;
  displayOrder: number;
}

const DEFAULT_SOCIALS: SiteSocialItem[] = [
  {
    id: "social_telegram",
    platform: "telegram",
    label: "Telegram",
    url: "https://t.me/tradinglekha",
    isActive: true,
    displayOrder: 0,
  },
  {
    id: "social_instagram",
    platform: "instagram",
    label: "Instagram",
    url: "https://www.instagram.com/tradinglekha",
    isActive: true,
    displayOrder: 1,
  },
];

let socialsTableEnsured = false;

async function ensureSocialsTable() {
  if (socialsTableEnsured) return;
  await prisma.$executeRaw`
    CREATE TABLE IF NOT EXISTS "site_socials" (
      "id" TEXT PRIMARY KEY,
      "platform" TEXT NOT NULL,
      "label" TEXT NOT NULL,
      "url" TEXT NOT NULL,
      "is_active" BOOLEAN NOT NULL DEFAULT true,
      "display_order" INTEGER NOT NULL DEFAULT 0,
      "created_at" TIMESTAMP NOT NULL DEFAULT NOW()
    );
  `;
  socialsTableEnsured = true;
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const includeAll = searchParams.get("all") === "true";

    if (includeAll) {
      const user = await getUser();
      if (!user || user.role !== "admin") {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }

    const runSelect = () =>
      includeAll
        ? prisma.$queryRaw<SiteSocialItem[]>`
            SELECT id, platform, label, url, is_active AS "isActive", display_order AS "displayOrder"
            FROM "site_socials"
            ORDER BY display_order ASC, created_at ASC
          `
        : prisma.$queryRaw<SiteSocialItem[]>`
            SELECT id, platform, label, url, is_active AS "isActive", display_order AS "displayOrder"
            FROM "site_socials"
            WHERE is_active = true AND url <> ''
            ORDER BY display_order ASC, created_at ASC
          `;

    let rows: SiteSocialItem[];
    try {
      rows = await runSelect();
    } catch {
      await ensureSocialsTable();
      rows = await runSelect();
    }

    if (rows.length === 0 && !includeAll) {
      return NextResponse.json(DEFAULT_SOCIALS, {
        headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600" },
      });
    }

    return NextResponse.json(rows, {
      headers: !includeAll
        ? { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600" }
        : { "Cache-Control": "no-store" },
    });
  } catch (err: any) {
    console.error("Failed to fetch site socials:", err?.message);
    return NextResponse.json(DEFAULT_SOCIALS);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (user.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    await ensureSocialsTable();
    const body = await req.json();
    const platform = String(body.platform || "x").toLowerCase().trim();
    const label = String(body.label || platform).trim();
    const url = String(body.url || "").trim();
    const displayOrder = Number.isFinite(Number(body.displayOrder)) ? Number(body.displayOrder) : 0;
    const isActive = body.isActive !== false;

    if (!url) {
      return NextResponse.json({ error: "URL is required" }, { status: 400 });
    }

    const id = `soc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    await prisma.$executeRaw`
      INSERT INTO "site_socials" ("id", "platform", "label", "url", "is_active", "display_order")
      VALUES (${id}, ${platform}, ${label}, ${url}, ${isActive}, ${displayOrder})
    `;

    return NextResponse.json({ id, platform, label, url, isActive, displayOrder });
  } catch (err: any) {
    console.error("Failed to save social link:", err);
    return NextResponse.json({ error: err?.message || "Failed to save" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (user.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    await ensureSocialsTable();
    const body = await req.json();
    const id = String(body.id || "").trim();
    if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 });

    if (typeof body.isActive === "boolean") {
      await prisma.$executeRaw`
        UPDATE "site_socials" SET "is_active" = ${body.isActive} WHERE "id" = ${id}
      `;
    }

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    console.error("Failed to update social link:", err);
    return NextResponse.json({ error: err?.message || "Failed to update" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (user.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    await ensureSocialsTable();
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 });

    await prisma.$executeRaw`DELETE FROM "site_socials" WHERE "id" = ${id}`;
    return NextResponse.json({ ok: true });
  } catch (err: any) {
    console.error("Failed to delete social link:", err);
    return NextResponse.json({ error: err?.message || "Failed to delete" }, { status: 500 });
  }
}
