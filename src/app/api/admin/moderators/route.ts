import { NextRequest, NextResponse } from "next/server";
import {
  getOpsActor,
  getModerators,
  saveModerators,
  hashOpsPassword,
  type ModeratorRecord,
} from "@/lib/admin-auth";

export async function GET() {
  const actor = await getOpsActor();
  if (!actor || actor.role !== "admin") {
    return NextResponse.json({ error: "Forbidden: Admin only" }, { status: 403 });
  }
  const mods = await getModerators();
  return NextResponse.json({
    moderators: mods.map(({ passwordHash, ...safe }) => safe),
  });
}

export async function POST(req: NextRequest) {
  const actor = await getOpsActor();
  if (!actor || actor.role !== "admin") {
    return NextResponse.json({ error: "Forbidden: Admin only" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const loginId = String(body.loginId || "").trim().toLowerCase();
    const name = String(body.name || "").trim() || loginId;
    const password = String(body.password || "");

    if (!loginId || loginId.length < 3) {
      return NextResponse.json(
        { error: "Moderator ID must be at least 3 characters." },
        { status: 400 }
      );
    }
    if (!password || password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }

    const existing = await getModerators();
    if (existing.some((m) => m.loginId.toLowerCase() === loginId)) {
      return NextResponse.json(
        { error: `Moderator ID "${loginId}" already exists.` },
        { status: 409 }
      );
    }

    const record: ModeratorRecord = {
      id: `mod_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      loginId,
      name,
      passwordHash: hashOpsPassword(password),
      isActive: true,
      createdAt: new Date().toISOString(),
      createdBy: actor.loginId,
    };

    const nextList = [record, ...existing];
    await saveModerators(nextList);

    const { passwordHash, ...safe } = record;
    return NextResponse.json({ success: true, moderator: safe });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to create moderator." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const actor = await getOpsActor();
  if (!actor || actor.role !== "admin") {
    return NextResponse.json({ error: "Forbidden: Admin only" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const id = String(body.id || "");
    const existing = await getModerators();
    const idx = existing.findIndex((m) => m.id === id);
    if (idx === -1) {
      return NextResponse.json({ error: "Moderator not found." }, { status: 404 });
    }

    const updated = { ...existing[idx] };
    if (typeof body.isActive === "boolean") updated.isActive = body.isActive;
    if (typeof body.name === "string" && body.name.trim()) updated.name = body.name.trim();
    if (typeof body.password === "string" && body.password.length >= 6) {
      updated.passwordHash = hashOpsPassword(body.password);
    }

    const nextList = [...existing];
    nextList[idx] = updated;
    await saveModerators(nextList);

    const { passwordHash, ...safe } = updated;
    return NextResponse.json({ success: true, moderator: safe });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to update moderator." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const actor = await getOpsActor();
  if (!actor || actor.role !== "admin") {
    return NextResponse.json({ error: "Forbidden: Admin only" }, { status: 403 });
  }

  const id = req.nextUrl.searchParams.get("id") || "";
  const existing = await getModerators();
  const filtered = existing.filter((m) => m.id !== id);
  await saveModerators(filtered);
  return NextResponse.json({ success: true });
}
