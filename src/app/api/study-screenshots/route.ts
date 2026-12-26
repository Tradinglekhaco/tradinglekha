import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveUserImageUrl } from "@/lib/screenshots/upload-service";
import { getTierRetentionCutoff, getTierRetentionDays } from "@/lib/data-retention";
import { isAccountReadOnlyForTier } from "@/lib/trade-accounts";
import {
  ESSENTIAL_MONTHLY_SCREENSHOT_LIMIT,
  countUserMonthlyScreenshots,
  getMonthKey,
} from "@/lib/screenshots/quota";

const SCREENSHOTS_SENTINEL_DATE = new Date("1970-01-02T00:00:00.000Z");

export interface ScreenshotFolder {
  id: string;
  name: string;
  color: string;
  createdAt: number;
}

interface ScreenshotsStore {
  byAccount: Record<string, any[]>;
  foldersByAccount?: Record<string, ScreenshotFolder[]>;
}

function getFolderLimitForTier(tier: string): number {
  // Custom study folder limits (Pro: 9 custom + 1 Trades = 10 total; Premium: 39 custom + 1 Trades = 40 total)
  if (tier === "premium") return 39;
  if (tier === "pro") return 9;
  return 1;
}

function parseStore(raw?: string | null): ScreenshotsStore {
  if (!raw) return { byAccount: {}, foldersByAccount: {} };
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && parsed.byAccount) {
      return {
        byAccount: parsed.byAccount,
        foldersByAccount:
          parsed.foldersByAccount && typeof parsed.foldersByAccount === "object"
            ? parsed.foldersByAccount
            : {},
      };
    }
  } catch {}
  return { byAccount: {}, foldersByAccount: {} };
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
    const items = Array.isArray(store.byAccount[accountId]) ? store.byAccount[accountId] : [];
    const allFolders = Array.isArray(store.foldersByAccount?.[accountId])
      ? store.foldersByAccount![accountId]
      : [];

    const userTier = String((user as any).tier || "basic").toLowerCase();
    const cutoffDate = getTierRetentionCutoff(userTier);
    const retentionDays = getTierRetentionDays(userTier);
    const folderLimit = getFolderLimitForTier(userTier);

    const visibleFolders = allFolders.slice(0, folderLimit);
    const lockedFolders = allFolders.slice(folderLimit);
    const lockedFoldersCount = lockedFolders.length;
    const lockedFolderIds = new Set(lockedFolders.map((f) => f.id));

    let lockedCount = 0;
    let visibleItems = items.filter((item: any) => {
      if (item?.folderId && lockedFolderIds.has(item.folderId)) {
        lockedCount++;
        return false;
      }
      if (cutoffDate) {
        const rawDate = item?.openedAt || item?.date || item?.createdAt;
        if (rawDate) {
          const d = new Date(rawDate);
          if (!Number.isNaN(d.getTime()) && d < cutoffDate) {
            lockedCount++;
            return false;
          }
        }
      }
      return true;
    });

    // Essential (free) plan allows up to 10 visible study screenshots; any extras from downgrade are locked
    if (userTier === "basic" && visibleItems.length > 10) {
      lockedCount += visibleItems.length - 10;
      visibleItems = visibleItems.slice(0, 10);
    }

    return NextResponse.json(
      {
        screenshots: visibleItems,
        folders: visibleFolders,
        folderLimit,
        lockedFoldersCount,
        lockedCount,
        retentionDays,
        tier: userTier,
      },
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
    const userTier = String((user as any).tier || "basic").toLowerCase();
    if (isAccountReadOnlyForTier(accountId, userTier)) {
      return NextResponse.json(
        { error: "This account is read-only on your current plan. Upgrade to upload or modify screenshots." },
        { status: 403 }
      );
    }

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
    const folderLimit = getFolderLimitForTier(userTier);
    const existingFolders = Array.isArray(store.foldersByAccount?.[accountId])
      ? store.foldersByAccount![accountId]
      : [];
    const lockedFolders = existingFolders.slice(folderLimit);
    const lockedFolderIds = new Set(lockedFolders.map((f) => f.id));

    if (Array.isArray(body.folders)) {
      if (body.folders.length > folderLimit) {
        return NextResponse.json(
          {
            error: `Your current plan allows up to ${folderLimit} custom ${folderLimit === 1 ? "folder" : "folders"}. Upgrade to unlock more.`,
          },
          { status: 403 }
        );
      }
      if (!store.foldersByAccount) store.foldersByAccount = {};
      store.foldersByAccount[accountId] = [...body.folders, ...lockedFolders];
    }

    if (Array.isArray(body.screenshots)) {
      const existingItems = Array.isArray(store.byAccount[accountId]) ? store.byAccount[accountId] : [];
      const cutoffDate = getTierRetentionCutoff(userTier);
      const preservedLockedItems = existingItems.filter((item: any) => {
        if (item?.folderId && lockedFolderIds.has(item.folderId)) return true;
        if (cutoffDate) {
          const rawDate = item?.openedAt || item?.date || item?.createdAt;
          if (rawDate) {
            const d = new Date(rawDate);
            if (!Number.isNaN(d.getTime()) && d < cutoffDate) return true;
          }
        }
        return false;
      });

      const normalizedList = await Promise.all(
        body.screenshots.map(async (item: any) => {
          if (!item || typeof item !== "object") return item;
          if (typeof item.screenshotUrl === "string" && item.screenshotUrl.trim().startsWith("data:image/")) {
            const uploadedUrl = await resolveUserImageUrl(user.id, item.screenshotUrl, "study_screenshots");
            return { ...item, screenshotUrl: uploadedUrl || item.screenshotUrl };
          }
          return item;
        })
      );

      // Enforce Essential combined monthly screenshot limit (10/month across trades + study)
      if (userTier === "basic") {
        const countByMonth = (arr: any[]) => {
          const map = new Map<string, number>();
          for (const item of arr) {
            if (!item || typeof item !== "object") continue;
            const hasUrl = typeof item.screenshotUrl === "string" && item.screenshotUrl.trim().length > 0;
            if (!hasUrl) continue;
            const mk = getMonthKey(item.date || item.openedAt || item.createdAt);
            map.set(mk, (map.get(mk) || 0) + 1);
          }
          return map;
        };
        const existingVisible = existingItems.filter((item: any) => {
          if (item?.folderId && lockedFolderIds.has(item.folderId)) return false;
          if (cutoffDate) {
            const rawDate = item?.openedAt || item?.date || item?.createdAt;
            if (rawDate) {
              const d = new Date(rawDate);
              if (!Number.isNaN(d.getTime()) && d < cutoffDate) return false;
            }
          }
          return true;
        });
        const oldCounts = countByMonth(existingVisible);
        const newCounts = countByMonth(normalizedList);
        for (const [mk, newCount] of newCounts.entries()) {
          const oldCount = oldCounts.get(mk) || 0;
          if (newCount > oldCount) {
            const { total } = await countUserMonthlyScreenshots(user.id, mk);
            const delta = newCount - oldCount;
            if (total + delta > ESSENTIAL_MONTHLY_SCREENSHOT_LIMIT) {
              return NextResponse.json(
                {
                  error:
                    "Essential plan allows up to 10 screenshots per month (trades & study). Upgrade to Pro for 1/trade + 50 study/month.",
                  code: "SCREENSHOT_LIMIT_REACHED",
                },
                { status: 403 }
              );
            }
          }
        }
      }

      store.byAccount[accountId] = [...normalizedList, ...preservedLockedItems];
    }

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
