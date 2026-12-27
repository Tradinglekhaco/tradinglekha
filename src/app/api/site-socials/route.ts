import { NextRequest, NextResponse } from "next/server";
import { getOpsActor } from "@/lib/admin-auth";
import { getUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

async function requireAdminActor() {
  const opsActor = await getOpsActor().catch(() => null);
  if (opsActor && opsActor.role === "admin") return opsActor;
  const user = await getUser().catch(() => null);
  if (user && user.role === "admin") return user;
  return null;
}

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
  const countRows = await prisma.$queryRaw<Array<{ cnt: number }>>`
    SELECT COUNT(*)::int AS cnt FROM "site_socials"
  `;
  if ((countRows?.[0]?.cnt ?? 0) === 0) {
    for (const item of DEFAULT_SOCIALS) {
      await prisma.$executeRaw`
        INSERT INTO "site_socials" ("id", "platform", "label", "url", "is_active", "display_order")
        VALUES (${item.id}, ${item.platform}, ${item.label}, ${item.url}, ${item.isActive}, ${item.displayOrder})
        ON CONFLICT ("id") DO NOTHING
      `;
    }
  }
  socialsTableEnsured = true;
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const includeAll = searchParams.get("all") === "true";

    if (includeAll) {
      const admin = await requireAdminActor();
      if (!admin) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }

    await ensureSocialsTable();

    const rows = includeAll
      ? await prisma.$queryRaw<SiteSocialItem[]>`
          SELECT id, platform, label, url, is_active AS "isActive", display_order AS "displayOrder"
          FROM "site_socials"
          ORDER BY display_order ASC, created_at ASC
        `
      : await prisma.$queryRaw<SiteSocialItem[]>`
          SELECT id, platform, label, url, is_active AS "isActive", display_order AS "displayOrder"
          FROM "site_socials"
          WHERE is_active = true AND url <> ''
          ORDER BY display_order ASC, created_at ASC
        `;

    return NextResponse.json(rows, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err: any) {
    console.error("Failed to fetch site socials:", err?.message);
    return NextResponse.json(DEFAULT_SOCIALS);
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdminActor();
    if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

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
    const admin = await requireAdminActor();
    if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    await ensureSocialsTable();
    const body = await req.json();
    const id = String(body.id || "").trim();
    if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 });

    if (typeof body.platform === "string") {
      const platform = body.platform.toLowerCase().trim();
      await prisma.$executeRaw`
        UPDATE "site_socials" SET "platform" = ${platform} WHERE "id" = ${id}
      `;
    }
    if (typeof body.label === "string" && body.label.trim()) {
      const label = body.label.trim();
      await prisma.$executeRaw`
        UPDATE "site_socials" SET "label" = ${label} WHERE "id" = ${id}
      `;
    }
    if (typeof body.url === "string") {
      const url = body.url.trim();
      if (!url) return NextResponse.json({ error: "URL cannot be empty" }, { status: 400 });
      await prisma.$executeRaw`
        UPDATE "site_socials" SET "url" = ${url} WHERE "id" = ${id}
      `;
    }
    if (typeof body.isActive === "boolean") {
      await prisma.$executeRaw`
        UPDATE "site_socials" SET "is_active" = ${body.isActive} WHERE "id" = ${id}
      `;
    }
    if (Number.isFinite(Number(body.displayOrder))) {
      const displayOrder = Number(body.displayOrder);
      await prisma.$executeRaw`
        UPDATE "site_socials" SET "display_order" = ${displayOrder} WHERE "id" = ${id}
      `;
    }

    const updated = await prisma.$queryRaw<SiteSocialItem[]>`
      SELECT id, platform, label, url, is_active AS "isActive", display_order AS "displayOrder"
      FROM "site_socials"
      WHERE "id" = ${id}
      LIMIT 1
    `;

    return NextResponse.json({ ok: true, item: updated[0] || null });
  } catch (err: any) {
    console.error("Failed to update social link:", err);
    return NextResponse.json({ error: err?.message || "Failed to update" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const admin = await requireAdminActor();
    if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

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
