import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveUserImageUrl } from "@/lib/screenshots/upload-service";

const SCREENSHOTS_SENTINEL_DATE = new Date("1970-01-02T00:00:00.000Z");

interface ScreenshotsStore {
  byAccount: Record<string, any[]>;
}

function parseStore(raw?: string | null): ScreenshotsStore {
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
          date: SCREENSHOTS_SENTINEL_DATE,
        },
      },
      select: { notes: true },
    });

    const store = parseStore(record?.notes);
    const items = store.byAccount[accountId];

    return NextResponse.json(
      { screenshots: Array.isArray(items) ? items : [] },
      { headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } }
    );
  } catch (err) {
    console.error("GET /api/study-screenshots error:", err);
    return NextResponse.json({ error: "Failed to load screenshots" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const accountId = String(body.accountId || "profile_1");

    const existing = await prisma.dailyJournal.findUnique({
      where: {
        userId_date: {
          userId: user.id,
          date: SCREENSHOTS_SENTINEL_DATE,
        },
      },
      select: { notes: true },
    });

    const store = parseStore(existing?.notes);
    const incomingList = Array.isArray(body.screenshots) ? body.screenshots : [];
    const normalizedList = await Promise.all(
      incomingList.map(async (item: any) => {
        if (!item || typeof item !== "object") return item;
        if (typeof item.screenshotUrl === "string" && item.screenshotUrl.trim().startsWith("data:image/")) {
          const uploadedUrl = await resolveUserImageUrl(user.id, item.screenshotUrl, "study_screenshots");
          return { ...item, screenshotUrl: uploadedUrl || item.screenshotUrl };
        }
        return item;
      })
    );
    store.byAccount[accountId] = normalizedList;

    await prisma.dailyJournal.upsert({
      where: {
        userId_date: {
          userId: user.id,
          date: SCREENSHOTS_SENTINEL_DATE,
        },
      },
      update: {
        notes: JSON.stringify(store),
        updatedAt: new Date(),
      },
      create: {
        userId: user.id,
        date: SCREENSHOTS_SENTINEL_DATE,
        notes: JSON.stringify(store),
      },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("PUT /api/study-screenshots error:", err);
    return NextResponse.json({ error: "Failed to save screenshots" }, { status: 500 });
  }
}
