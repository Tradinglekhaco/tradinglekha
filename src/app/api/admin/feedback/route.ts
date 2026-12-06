import { NextRequest, NextResponse } from "next/server";
import { getOpsActor } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const ALLOWED_STATUSES = new Set(["OPEN", "REVIEWED", "RESOLVED", "DISMISSED"]);

export async function GET(req: NextRequest) {
  try {
    const actor = await getOpsActor();
    if (!actor) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (actor.role !== "admin") {
      return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type");
    const status = searchParams.get("status");

    const where: Record<string, string> = {};
    if (type && ["SUGGESTION", "REPORT"].includes(type.toUpperCase())) {
      where.type = type.toUpperCase();
    }
    if (status && ALLOWED_STATUSES.has(status.toUpperCase())) {
      where.status = status.toUpperCase();
    }

    const [items, openSuggestions, openReports, totalCount] = await Promise.all([
      prisma.userFeedback.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: 150,
      }),
      prisma.userFeedback.count({ where: { type: "SUGGESTION", status: "OPEN" } }),
      prisma.userFeedback.count({ where: { type: "REPORT", status: "OPEN" } }),
      prisma.userFeedback.count(),
    ]);

    return NextResponse.json({
      items,
      counts: {
        openSuggestions,
        openReports,
        total: totalCount,
      },
    });
  } catch (err) {
    console.error("Admin GET feedback error:", err);
    return NextResponse.json({ error: "Failed to fetch feedback" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const actor = await getOpsActor();
    if (!actor || actor.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const id = typeof body.id === "string" ? body.id : "";
    if (!id) {
      return NextResponse.json({ error: "Missing feedback id" }, { status: 400 });
    }

    const data: { status?: string; adminNote?: string | null } = {};
    if (typeof body.status === "string" && ALLOWED_STATUSES.has(body.status.toUpperCase())) {
      data.status = body.status.toUpperCase();
    }
    if (typeof body.adminNote === "string") {
      data.adminNote = body.adminNote.trim().slice(0, 1000) || null;
    }

    const updated = await prisma.userFeedback.update({
      where: { id },
      data,
    });

    return NextResponse.json({ success: true, item: updated });
  } catch (err) {
    console.error("Admin PATCH feedback error:", err);
    return NextResponse.json({ error: "Failed to update feedback" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const actor = await getOpsActor();
    if (!actor || actor.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Missing id" }, { status: 400 });
    }

    await prisma.userFeedback.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Admin DELETE feedback error:", err);
    return NextResponse.json({ error: "Failed to delete feedback" }, { status: 500 });
  }
}
