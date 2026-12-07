import { NextRequest, NextResponse } from "next/server";
import { getOpsActor } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

let collageTableEnsured = false;

async function ensureCollageTable() {
  if (collageTableEnsured) return;
  await prisma.$executeRaw`
    CREATE TABLE IF NOT EXISTS "collage_cards" (
      "id" TEXT PRIMARY KEY,
      "image_url" TEXT NOT NULL,
      "dark_image_url" TEXT,
      "alt" TEXT NOT NULL DEFAULT 'Tradinglekha Preview',
      "note" TEXT,
      "rotate" INTEGER NOT NULL DEFAULT 0,
      "display_order" INTEGER NOT NULL DEFAULT 0,
      "is_active" BOOLEAN NOT NULL DEFAULT true,
      "created_at" TIMESTAMP NOT NULL DEFAULT NOW()
    );
  `;
  collageTableEnsured = true;
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const includeAll = searchParams.get("all") === "true";

    if (includeAll) {
      const actor = await getOpsActor();
      if (!actor) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }

    const runSelect = () =>
      includeAll
        ? prisma.$queryRaw<any[]>`
            SELECT id, image_url AS "imageUrl", dark_image_url AS "darkImageUrl", alt, note, rotate, display_order AS "displayOrder", is_active AS "isActive", created_at AS "createdAt"
            FROM "collage_cards"
            ORDER BY display_order ASC, created_at DESC
          `
        : prisma.$queryRaw<any[]>`
            SELECT id, image_url AS "imageUrl", dark_image_url AS "darkImageUrl", alt, note, rotate, display_order AS "displayOrder", is_active AS "isActive", created_at AS "createdAt"
            FROM "collage_cards"
            WHERE is_active = true
            ORDER BY display_order ASC, created_at DESC
          `;

    let rows: any[];
    try {
      rows = await runSelect();
    } catch {
      await ensureCollageTable();
      rows = await runSelect();
    }

    return NextResponse.json(rows, {
      headers: !includeAll
        ? { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600" }
        : { "Cache-Control": "no-store" },
    });
  } catch (err: any) {
    console.error("Failed to fetch collage cards:", err?.message);
    return NextResponse.json([]);
  }
}

export async function POST(req: NextRequest) {
  try {
    const actor = await getOpsActor();
    if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    await ensureCollageTable();
    const body = await req.json();
    const imageUrl = String(body.imageUrl || "").trim();
    const darkImageUrl = body.darkImageUrl ? String(body.darkImageUrl).trim() : null;
    const alt = String(body.alt || "Tradinglekha Feature").trim();
    const note = body.note ? String(body.note).trim() : null;
    const rotate = Number.isFinite(Number(body.rotate)) ? Number(body.rotate) : 0;
    const displayOrder = Number.isFinite(Number(body.displayOrder)) ? Number(body.displayOrder) : 0;
    const isActive = body.isActive !== false;

    if (!imageUrl) {
      return NextResponse.json({ error: "imageUrl is required" }, { status: 400 });
    }

    const id = `col_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    await prisma.$executeRaw`
      INSERT INTO "collage_cards" ("id", "image_url", "dark_image_url", "alt", "note", "rotate", "display_order", "is_active")
      VALUES (${id}, ${imageUrl}, ${darkImageUrl}, ${alt}, ${note}, ${rotate}, ${displayOrder}, ${isActive})
    `;

    return NextResponse.json({
      id,
      imageUrl,
      darkImageUrl,
      alt,
      note,
      rotate,
      displayOrder,
      isActive,
    });
  } catch (err: any) {
    console.error("Failed to create collage card:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to save collage card" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const actor = await getOpsActor();
    if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    await ensureCollageTable();
    const body = await req.json();
    const id = String(body.id || "").trim();
    if (!id) {
      return NextResponse.json({ error: "id is required" }, { status: 400 });
    }

    if (typeof body.isActive === "boolean") {
      await prisma.$executeRaw`
        UPDATE "collage_cards" SET "is_active" = ${body.isActive} WHERE "id" = ${id}
      `;
    }

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    console.error("Failed to update collage card:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to update collage card" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const actor = await getOpsActor();
    if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    await ensureCollageTable();
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "id is required" }, { status: 400 });
    }

    await prisma.$executeRaw`DELETE FROM "collage_cards" WHERE "id" = ${id}`;
    return NextResponse.json({ ok: true });
  } catch (err: any) {
    console.error("Failed to delete collage card:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to delete collage card" },
      { status: 500 }
    );
  }
}
