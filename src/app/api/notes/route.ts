import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const NOTES_SENTINEL_DATE = new Date("1970-01-01T00:00:00.000Z");
const DEFAULT_FOLDERS = [{ id: "new_folder", name: "New Folder" }];

interface NotesStore {
  byAccount: Record<string, { folders: any[]; notes: any[] }>;
}

function parseStore(raw?: string | null): NotesStore {
  if (!raw) return { byAccount: {} };
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && parsed.byAccount) {
      return { byAccount: parsed.byAccount };
    }
  } catch {}
  return { byAccount: {} };
}

export async function GET(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const accountId = req.nextUrl.searchParams.get("accountId") || "profile_1";

  try {
    const record = await prisma.dailyJournal.findUnique({
      where: {
        userId_date: {
          userId: user.id,
          date: NOTES_SENTINEL_DATE,
        },
      },
      select: { notes: true },
    });

    const store = parseStore(record?.notes);
    const accData = store.byAccount[accountId];

    return NextResponse.json(
      {
        folders: Array.isArray(accData?.folders) && accData.folders.length > 0 ? accData.folders : DEFAULT_FOLDERS,
        notes: Array.isArray(accData?.notes) ? accData.notes : [],
      },
      { headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } }
    );
  } catch (err) {
    console.error("GET /api/notes error:", err);
    return NextResponse.json({ error: "Failed to load notes" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const accountId = String(body.accountId || "profile_1");

    if (Array.isArray(body.notes)) {
      for (const note of body.notes) {
        const content = typeof note?.content === "string" ? note.content : "";
        const wordCount = content.trim() ? content.trim().split(/\s+/).filter(Boolean).length : 0;
        if (wordCount > 5000) {
          return NextResponse.json(
            { error: "Personal notes are limited to 5,000 words." },
            { status: 400 }
          );
        }
      }
    }

    const existing = await prisma.dailyJournal.findUnique({
      where: {
        userId_date: {
          userId: user.id,
          date: NOTES_SENTINEL_DATE,
        },
      },
      select: { notes: true },
    });

    const store = parseStore(existing?.notes);
    const prevAcc = store.byAccount[accountId] || { folders: DEFAULT_FOLDERS, notes: [] };

    store.byAccount[accountId] = {
      folders: Array.isArray(body.folders) ? body.folders : prevAcc.folders,
      notes: Array.isArray(body.notes) ? body.notes : prevAcc.notes,
    };

    await prisma.dailyJournal.upsert({
      where: {
        userId_date: {
          userId: user.id,
          date: NOTES_SENTINEL_DATE,
        },
      },
      update: {
        notes: JSON.stringify(store),
        updatedAt: new Date(),
      },
      create: {
        userId: user.id,
        date: NOTES_SENTINEL_DATE,
        notes: JSON.stringify(store),
      },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("PUT /api/notes error:", err);
    return NextResponse.json({ error: "Failed to save notes" }, { status: 500 });
  }
}
