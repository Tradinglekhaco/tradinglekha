import { NextResponse } from "next/server";
import { getOpsActor } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const actor = await getOpsActor();
    if (!actor) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (actor.role !== "admin") {
      return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
    }

    const notifications = await prisma.broadcastNotification.findMany({
      where: { type: { notIn: ["__PROMO_CODES_STORE__", "__OPS_MODERATORS_STORE__"] } },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    return NextResponse.json({
      notifications: notifications.map((n) => ({
        ...n,
        readCount: n.readByUserIds.length,
      })),
    });
  } catch (err) {
    console.error("Admin GET notifications error:", err);
    return NextResponse.json({ error: "Failed to fetch broadcasts" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const actor = await getOpsActor();
    if (!actor) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (actor.role !== "admin") {
      return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
    }

    const body = await req.json();
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const message = typeof body.message === "string" ? body.message.trim() : "";
    const type = ["announcement", "info", "milestone", "warning"].includes(body.type)
      ? body.type
      : "announcement";
    const audience = body.audience === "VERIFIED" ? "VERIFIED" : "ALL";
    const link = typeof body.link === "string" && body.link.trim() ? body.link.trim() : null;

    if (!title || !message) {
      return NextResponse.json({ error: "Title and message are required" }, { status: 400 });
    }

    const created = await prisma.broadcastNotification.create({
      data: {
        title,
        message,
        type,
        audience,
        link,
        createdBy: actor.loginId || actor.name || "Admin",
      },
    });

    return NextResponse.json({ success: true, notification: created }, { status: 201 });
  } catch (err) {
    console.error("Admin POST notification error:", err);
    return NextResponse.json({ error: "Failed to send broadcast" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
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

    await prisma.broadcastNotification.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Admin DELETE notification error:", err);
    return NextResponse.json({ error: "Failed to delete broadcast" }, { status: 500 });
  }
}
