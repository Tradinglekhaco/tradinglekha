import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isAccountReadOnlyForTier } from "@/lib/trade-accounts";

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
    const userTier = String((user as any).tier || ((user as any).isPremium ? "premium" : (user as any).isPro ? "pro" : "basic")).toLowerCase();

    if (isAccountReadOnlyForTier(accountId, userTier)) {
      return NextResponse.json(
        { error: "This account is read-only on your current plan. Upgrade to add, edit, or delete notes." },
        { status: 403 }
      );
    }

    if (Array.isArray(body.folders)) {
      for (const folder of body.folders) {
        const fName = typeof folder?.name === "string" ? folder.name.trim() : "";
        if (fName.length > 60) {
          return NextResponse.json(
            { error: "Folder names are limited to 60 characters." },
            { status: 400 }
          );
        }
      }
    }

    if (Array.isArray(body.notes)) {
      for (const note of body.notes) {
        const title = typeof note?.title === "string" ? note.title.trim() : "";
        if (title.length > 120) {
          return NextResponse.json(
            { error: "Note titles are limited to 120 characters." },
            { status: 400 }
          );
        }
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
    const prevFolders = Array.isArray(prevAcc.folders) ? prevAcc.folders : DEFAULT_FOLDERS;
    const prevNotes = Array.isArray(prevAcc.notes) ? prevAcc.notes : [];

    // Enforce Essential tier limits on the primary account:
    // - Max 10 active notes (any notes beyond 10 from Pro downgrade are read-only)
    // - Max 2 active folders (any folders beyond 2 from Pro downgrade are read-only)
    if (userTier === "basic") {
      if (Array.isArray(body.notes)) {
        if (body.notes.length > 10 && body.notes.length > prevNotes.length) {
          return NextResponse.json(
            { error: "Essential plan allows up to 10 personal notes. Upgrade to Pro to add more." },
            { status: 403 }
          );
        }
        // Notes beyond the first 10 (oldest-first or stored order) are read-only
        const lockedNoteIds = new Set(prevNotes.slice(10).map((n: any) => n?.id).filter(Boolean));
        if (lockedNoteIds.size > 0) {
          for (const nextNote of body.notes) {
            if (nextNote?.id && lockedNoteIds.has(nextNote.id)) {
              const prevNote = prevNotes.find((p: any) => p?.id === nextNote.id);
              if (
                prevNote &&
                (prevNote.title !== nextNote.title ||
                  prevNote.content !== nextNote.content ||
                  prevNote.contentHtml !== nextNote.contentHtml ||
                  prevNote.sentiment !== nextNote.sentiment ||
                  prevNote.date !== nextNote.date ||
                  prevNote.folderId !== nextNote.folderId ||
                  JSON.stringify(prevNote.tags || []) !== JSON.stringify(nextNote.tags || []))
              ) {
                return NextResponse.json(
                  { error: "Notes beyond the Essential limit (10) are read-only. Upgrade to Pro to edit them." },
                  { status: 403 }
                );
              }
            }
          }
        }
      }

      if (Array.isArray(body.folders)) {
        if (body.folders.length > 2 && body.folders.length > prevFolders.length) {
          return NextResponse.json(
            { error: "Essential plan allows up to 2 study folders. Upgrade to Pro to add more." },
            { status: 403 }
          );
        }
        const lockedFolderIds = new Set(prevFolders.slice(2).map((f: any) => f?.id).filter(Boolean));
        if (lockedFolderIds.size > 0) {
          for (const nextFolder of body.folders) {
            if (nextFolder?.id && lockedFolderIds.has(nextFolder.id)) {
              const prevFolder = prevFolders.find((p: any) => p?.id === nextFolder.id);
              if (prevFolder && prevFolder.name !== nextFolder.name) {
                return NextResponse.json(
                  { error: "Folders beyond the Essential limit (2) are read-only. Upgrade to Pro to rename them." },
                  { status: 403 }
                );
              }
            }
          }
        }
      }
    }

    store.byAccount[accountId] = {
      folders: Array.isArray(body.folders) ? body.folders : prevFolders,
      notes: Array.isArray(body.notes) ? body.notes : prevNotes,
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
