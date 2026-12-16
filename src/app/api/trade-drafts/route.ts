import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUser } from "@/lib/auth";

export async function GET() {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { publicProfileConfig: true },
    });
    const cfg =
      dbUser?.publicProfileConfig && typeof dbUser.publicProfileConfig === "object"
        ? (dbUser.publicProfileConfig as Record<string, any>)
        : {};
    const drafts = Array.isArray(cfg.tradeDrafts) ? cfg.tradeDrafts : [];
    return NextResponse.json({ drafts });
  } catch (error) {
    console.error("GET /api/trade-drafts error:", error);
    return NextResponse.json({ error: "Failed to load trade drafts" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const draft = body?.draft;
    if (!draft || typeof draft !== "object" || !draft.id) {
      return NextResponse.json({ error: "Invalid draft payload" }, { status: 400 });
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { publicProfileConfig: true },
    });
    const existingCfg =
      dbUser?.publicProfileConfig && typeof dbUser.publicProfileConfig === "object"
        ? (dbUser.publicProfileConfig as Record<string, any>)
        : {};

    const existingDrafts = Array.isArray(existingCfg.tradeDrafts) ? existingCfg.tradeDrafts : [];
    const filtered = existingDrafts.filter((d: any) => d?.id && d.id !== draft.id);
    const nextDrafts = [draft, ...filtered].slice(0, 10);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        publicProfileConfig: {
          ...existingCfg,
          tradeDrafts: nextDrafts,
        },
      },
    });

    return NextResponse.json({ drafts: nextDrafts });
  } catch (error) {
    console.error("POST /api/trade-drafts error:", error);
    return NextResponse.json({ error: "Failed to save trade draft" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const draftId = req.nextUrl.searchParams.get("id")?.trim();
  if (!draftId) {
    return NextResponse.json({ error: "Draft id is required" }, { status: 400 });
  }

  try {
    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { publicProfileConfig: true },
    });
    const existingCfg =
      dbUser?.publicProfileConfig && typeof dbUser.publicProfileConfig === "object"
        ? (dbUser.publicProfileConfig as Record<string, any>)
        : {};

    const existingDrafts = Array.isArray(existingCfg.tradeDrafts) ? existingCfg.tradeDrafts : [];
    const nextDrafts = existingDrafts.filter((d: any) => d?.id && d.id !== draftId);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        publicProfileConfig: {
          ...existingCfg,
          tradeDrafts: nextDrafts,
        },
      },
    });

    return NextResponse.json({ drafts: nextDrafts });
  } catch (error) {
    console.error("DELETE /api/trade-drafts error:", error);
    return NextResponse.json({ error: "Failed to delete trade draft" }, { status: 500 });
  }
}
