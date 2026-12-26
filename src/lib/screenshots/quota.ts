import { prisma } from "@/lib/prisma";
import { getTradeScreenshots } from "@/lib/screenshots/trade-screenshots";

export const SCREENSHOTS_SENTINEL_DATE = new Date("1970-01-02T00:00:00.000Z");
export const ESSENTIAL_MONTHLY_SCREENSHOT_LIMIT = 10;

export function getMonthKey(dateInput?: Date | string | null): string {
  if (dateInput instanceof Date && !Number.isNaN(dateInput.getTime())) {
    return dateInput.toISOString().slice(0, 7);
  }
  if (typeof dateInput === "string" && dateInput.trim()) {
    const trimmed = dateInput.trim();
    if (/^\d{4}-\d{2}/.test(trimmed)) {
      return trimmed.slice(0, 7);
    }
    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString().slice(0, 7);
    }
  }
  return new Date().toISOString().slice(0, 7);
}

export function countDistinctScreenshotUrls(
  primaryUrl?: string | null,
  extraUrls?: unknown
): number {
  const urls = new Set<string>();
  if (typeof primaryUrl === "string" && primaryUrl.trim()) {
    urls.add(primaryUrl.trim());
  }
  if (Array.isArray(extraUrls)) {
    for (const u of extraUrls) {
      if (typeof u === "string" && u.trim()) {
        urls.add(u.trim());
      }
    }
  }
  return urls.size;
}

export async function countUserMonthlyScreenshots(
  userId: string,
  monthKey: string
): Promise<{ tradeScreenshots: number; studyScreenshots: number; total: number }> {
  const [yearStr, monthStr] = monthKey.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const monthStart = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0));
  const nextMonthStart = new Date(Date.UTC(year, month, 1, 0, 0, 0, 0));

  const [trades, studyJournal] = await Promise.all([
    prisma.trade.findMany({
      where: {
        userId,
        openedAt: {
          gte: monthStart,
          lt: nextMonthStart,
        },
      },
      select: {
        screenshotUrl: true,
        tradeMetadata: true,
      },
    }),
    prisma.dailyJournal.findUnique({
      where: {
        userId_date: {
          userId,
          date: SCREENSHOTS_SENTINEL_DATE,
        },
      },
      select: { notes: true },
    }),
  ]);

  let tradeScreenshots = 0;
  for (const trade of trades) {
    tradeScreenshots += getTradeScreenshots(trade).length;
  }

  let studyScreenshots = 0;
  if (studyJournal?.notes) {
    try {
      const parsed = JSON.parse(studyJournal.notes);
      const byAccount = parsed?.byAccount;
      if (byAccount && typeof byAccount === "object") {
        for (const items of Object.values(byAccount)) {
          if (!Array.isArray(items)) continue;
          for (const item of items) {
            if (!item || typeof item !== "object") continue;
            const hasUrl = typeof item.screenshotUrl === "string" && item.screenshotUrl.trim().length > 0;
            if (!hasUrl) continue;
            const itemMonth = getMonthKey(item.date || item.openedAt || item.createdAt);
            if (itemMonth === monthKey) {
              studyScreenshots += 1;
            }
          }
        }
      }
    } catch {}
  }

  return {
    tradeScreenshots,
    studyScreenshots,
    total: tradeScreenshots + studyScreenshots,
  };
}
