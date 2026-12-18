import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUser } from "@/lib/auth";
import { isAccountReadOnlyForTier } from "@/lib/trade-accounts";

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

    const userTier = String((user as any).tier || ((user as any).isPremium ? "premium" : (user as any).isPro ? "pro" : "basic")).toLowerCase();
    const targetAccount = String(draft.targetAccount || draft.accountId || "profile_1");
    if (isAccountReadOnlyForTier(targetAccount, userTier)) {
      return NextResponse.json(
        { error: "This account is read-only on your current plan. Upgrade to save drafts here." },
        { status: 403 }
      );
    }

    // Sanitize and enforce length limits on draft naming/text fields
    const sanitizedDraft = {
      ...draft,
      ...(typeof draft.symbol === "string" ? { symbol: draft.symbol.slice(0, 40) } : {}),
      ...(typeof draft.setup === "string" ? { setup: draft.setup.slice(0, 60) } : {}),
      ...(typeof draft.csvFileName === "string" ? { csvFileName: draft.csvFileName.slice(0, 120) } : {}),
      ...(typeof draft.entryReason === "string" ? { entryReason: draft.entryReason.slice(0, 500) } : {}),
      ...(typeof draft.notes === "string" ? { notes: draft.notes.slice(0, 5000) } : {}),
    };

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
    const nextDrafts = [sanitizedDraft, ...filtered].slice(0, 10);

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
