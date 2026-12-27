import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { waitUntil } from "@/lib/cloudflare";
import { recomputeUserLeaderboard } from "@/lib/leaderboard/calculator";
import { clearLeaderboardApiCache } from "@/app/api/leaderboard/route";
import { resolveTradeScreenshots } from "@/lib/screenshots/upload-service";
import { getTradeScreenshots } from "@/lib/screenshots/trade-screenshots";
import {
  ESSENTIAL_MONTHLY_SCREENSHOT_LIMIT,
  countDistinctScreenshotUrls,
  countUserMonthlyScreenshots,
  getMonthKey,
} from "@/lib/screenshots/quota";
import { getAccountLimitForTier, getSlotNumberForAccountId } from "@/lib/trade-accounts";

// Force recompile 1
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const resolvedParams = await params;
  const { id } = resolvedParams;

  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
  if (!isUuid) {
    return NextResponse.json({ error: "Invalid trade ID" }, { status: 400 });
  }

  try {
    const body = await req.json();
    const [trade, userAccounts] = await Promise.all([
      prisma.trade.findUnique({ where: { id } }),
      prisma.account.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "asc" },
      }),
    ]);

    if (!trade || trade.userId !== user.id) {
      return NextResponse.json({ error: "Trade not found" }, { status: 404 });
    }

    const accountLimit = getAccountLimitForTier((user as any).tier);
    const existingIdx = trade.accountId ? userAccounts.findIndex((a) => a.id === trade.accountId) : -1;
    const existingSlot = existingIdx >= 0
      ? existingIdx + 1
      : getSlotNumberForAccountId((trade.tradeMetadata as any)?.accountCategory || (trade.tradeMetadata as any)?.accountId);
    if (existingSlot > accountLimit) {
      return NextResponse.json(
        { error: "This account is read-only on your current plan. Upgrade to edit trades." },
        { status: 403 }
      );
    }

    const parseNum = (val: any) => (val === null || val === undefined || val === '') ? null : parseFloat(val);

    const entry = body.entryPrice !== undefined ? parseNum(body.entryPrice) : (trade.entryPrice !== null ? Number(trade.entryPrice) : null);
    const exit = body.exitPrice !== undefined ? parseNum(body.exitPrice) : (trade.exitPrice !== null ? Number(trade.exitPrice) : null);
    const sl = body.stopLoss !== undefined ? parseNum(body.stopLoss) : (trade.stopLoss !== null ? Number(trade.stopLoss) : null);
    const tp = body.target !== undefined ? parseNum(body.target) : (trade.target !== null ? Number(trade.target) : null);
    const pnl = body.realizedPnl !== undefined ? parseNum(body.realizedPnl) : (trade.realizedPnl !== null ? Number(trade.realizedPnl) : null);
    const qty = body.size !== undefined ? parseNum(body.size) : (trade.size !== null ? Number(trade.size) : 1);
    const mult = body.multiplier !== undefined ? parseNum(body.multiplier) : (trade.multiplier !== null ? Number(trade.multiplier) : 1);

    const isBinaryTrade =
      trade.assetClass === "Binary" ||
      body.assetClass === "Binary" ||
      body.tradeMode === "BINARY" ||
      (trade.tradeMetadata as any)?.tradeMode === "BINARY" ||
      Boolean((trade.tradeMetadata as any)?.payoutPercent);

    let riskAmount = body.riskAmount !== undefined ? parseNum(body.riskAmount) : (trade.riskAmount !== null ? Number(trade.riskAmount) : null);
    if (isBinaryTrade) {
      const bStake =
        parseNum(body.tradeMetadata?.stake) ||
        parseNum(body.tradeMetadata?.amount) ||
        parseNum(body.stake) ||
        (riskAmount && riskAmount > 1 ? riskAmount : null) ||
        parseNum((trade.tradeMetadata as any)?.stake) ||
        parseNum((trade.tradeMetadata as any)?.amount);
      if (bStake !== null) {
        riskAmount = bStake;
      }
    } else if (sl !== null && entry !== null && riskAmount === null) {
      riskAmount = Math.abs(entry - sl) * (qty || 1) * (mult || 1);
    }

    const effectiveSide = body.side ?? trade.side;
    const explicitPlannedReward =
      body.plannedReward !== undefined
        ? parseNum(body.plannedReward)
        : body.tradeMetadata?.plannedReward !== undefined
        ? parseNum(body.tradeMetadata.plannedReward)
        : (trade.tradeMetadata as any)?.plannedReward !== undefined
        ? parseNum((trade.tradeMetadata as any).plannedReward)
        : null;

    let derivedPlannedReward = explicitPlannedReward;
    if (derivedPlannedReward === null && tp !== null && entry !== null) {
      const tpDist = effectiveSide === "SHORT" ? entry - tp : tp - entry;
      if (tpDist > 0) derivedPlannedReward = Number((tpDist * (qty || 1) * (mult || 1)).toFixed(2));
    }

    let plannedRr = trade.plannedRr !== null ? Number(trade.plannedRr) : null;
    if (isBinaryTrade) {
      const pct = parseNum(body.tradeMetadata?.payoutPercent) || parseNum((trade.tradeMetadata as any)?.payoutPercent);
      if (pct && pct > 0) {
        plannedRr = pct / 100;
      }
    } else if (derivedPlannedReward !== null && riskAmount !== null && riskAmount > 0 && derivedPlannedReward > 0) {
      plannedRr = Number((derivedPlannedReward / riskAmount).toFixed(2));
    } else if (tp !== null && sl !== null && entry !== null && entry !== sl) {
      const riskDist = effectiveSide === "LONG" ? entry - sl : sl - entry;
      const rewardDist = effectiveSide === "LONG" ? tp - entry : entry - tp;
      plannedRr = riskDist > 0 && rewardDist > 0 ? rewardDist / riskDist : null;
    }

    let rMultiple = trade.rMultiple !== null ? Number(trade.rMultiple) : null;
    if (pnl !== null && riskAmount !== null && riskAmount > 0) {
      rMultiple = pnl / riskAmount;
    }

    let targetAccountId = trade.accountId;
    let targetCategory = "profile_1";
    let targetAccountName = userAccounts[0]?.name || "Primary Account";

    if (body.accountId || body.accountCategory) {
      const rawTarget = String(body.accountId || body.accountCategory).toLowerCase();
      const direct = userAccounts.find((a) => a.id === body.accountId);
      if (direct) {
        const idx = userAccounts.findIndex((a) => a.id === direct.id);
        targetCategory = idx === 1 ? "profile_2" : idx === 2 ? "profile_3" : "profile_1";
      } else if (rawTarget === "profile_2" || rawTarget === "secondary") {
        targetCategory = "profile_2";
      } else if (rawTarget === "profile_3" || rawTarget === "additional" || rawTarget === "other") {
        targetCategory = "profile_3";
      } else if (rawTarget === "profile_1" || rawTarget === "main") {
        targetCategory = "profile_1";
      }

      const requestedSlot = getSlotNumberForAccountId(targetCategory);
      if (requestedSlot > accountLimit) {
        return NextResponse.json(
          { error: "Target account is read-only on your current plan. Upgrade to move trades there." },
          { status: 403 }
        );
      }

      if (direct) {
        targetAccountId = direct.id;
        targetAccountName = direct.name;
      } else if (targetCategory === "profile_2") {
        if (userAccounts[1]) {
          targetAccountId = userAccounts[1].id;
          targetAccountName = userAccounts[1].name;
        } else {
          const created = await prisma.account.create({
            data: {
              userId: user.id,
              name: "Secondary Account",
              accountType: "Secondary",
              currency: user.defaultCurrency || "USD",
            },
          });
          targetAccountId = created.id;
          targetAccountName = created.name;
        }
      } else if (targetCategory === "profile_3") {
        if (userAccounts[2]) {
          targetAccountId = userAccounts[2].id;
          targetAccountName = userAccounts[2].name;
        } else {
          const created = await prisma.account.create({
            data: {
              userId: user.id,
              name: "Additional Account",
              accountType: "Additional",
              currency: user.defaultCurrency || "USD",
            },
          });
          targetAccountId = created.id;
          targetAccountName = created.name;
        }
      } else if (targetCategory === "profile_1") {
        if (userAccounts[0]) {
          targetAccountId = userAccounts[0].id;
          targetAccountName = userAccounts[0].name;
        } else {
          const created = await prisma.account.create({
            data: {
              userId: user.id,
              name: "Primary Account",
              accountType: "Primary",
              currency: user.defaultCurrency || "INR",
            },
          });
          targetAccountId = created.id;
          targetAccountName = created.name;
        }
      }
    } else if (targetAccountId) {
      const idx = userAccounts.findIndex((a) => a.id === targetAccountId);
      targetCategory = idx === 1 ? "profile_2" : idx === 2 ? "profile_3" : "profile_1";
      targetAccountName = userAccounts[idx]?.name || (idx === 1 ? "Secondary Account" : idx === 2 ? "Additional Account" : "Primary Account");
    }

    const targetSlot = getSlotNumberForAccountId(targetCategory);
    if (targetSlot > accountLimit) {
      return NextResponse.json(
        { error: "Target account is read-only on your current plan. Upgrade to move trades there." },
        { status: 403 }
      );
    }

    const rawPrimaryScreenshot = body.screenshotUrl !== undefined
      ? (body.screenshotUrl && String(body.screenshotUrl).trim().length > 0 ? String(body.screenshotUrl).trim() : null)
      : trade.screenshotUrl;
    const rawMetaScreenshotUrls = typeof body.tradeMetadata === "object" && body.tradeMetadata !== null && Array.isArray(body.tradeMetadata.screenshotUrls)
      ? body.tradeMetadata.screenshotUrls
      : (body.screenshotUrl !== undefined && !rawPrimaryScreenshot ? [] : undefined);

    const userTierForShots = String((user as any).tier || "basic").toLowerCase();
    if (userTierForShots === "basic") {
      const oldShotsCount = getTradeScreenshots(trade).length;
      const effectiveMetaUrls =
        rawMetaScreenshotUrls !== undefined
          ? rawMetaScreenshotUrls
          : (trade.tradeMetadata as any)?.screenshotUrls;
      const newShotsCount = countDistinctScreenshotUrls(rawPrimaryScreenshot, effectiveMetaUrls);
      const addedShotsCount = Math.max(0, newShotsCount - oldShotsCount);
      if (addedShotsCount > 0) {
        const targetMonthKey = getMonthKey(body.openedAt || trade.openedAt || new Date());
        const { total } = await countUserMonthlyScreenshots(user.id, targetMonthKey);
        if (total + addedShotsCount > ESSENTIAL_MONTHLY_SCREENSHOT_LIMIT) {
          return NextResponse.json(
            {
              error:
                "Essential plan allows up to 10 screenshots per month (trades & study). Upgrade to Pro to unlock more.",
              code: "SCREENSHOT_LIMIT_REACHED",
            },
            { status: 403 }
          );
        }
      }
    }

    const resolvedShots = await resolveTradeScreenshots(user.id, rawPrimaryScreenshot, rawMetaScreenshotUrls);

    const existingMetaObj = typeof trade.tradeMetadata === "object" && trade.tradeMetadata !== null ? (trade.tradeMetadata as any) : {};
    const bodyMetaObj = typeof body.tradeMetadata === "object" && body.tradeMetadata !== null ? body.tradeMetadata : {};
    const mergedTradeMetadata = {
      ...existingMetaObj,
      ...bodyMetaObj,
      ...(resolvedShots.screenshotUrls !== undefined
        ? { screenshotUrls: resolvedShots.screenshotUrls }
        : body.screenshotUrl !== undefined && !resolvedShots.screenshotUrl
        ? { screenshotUrls: [] }
        : {}),
      accountCategory: targetCategory,
      accountId: targetCategory,
      accountName: targetAccountName,
    };

    const updatedTrade = await prisma.trade.update({
      where: { id },
      data: {
        accountId: targetAccountId,
        symbol: body.symbol ?? trade.symbol,
        side: body.side ?? trade.side,
        entryPrice: entry,
        exitPrice: exit,
        size: qty,
        stopLoss: sl,
        target: tp,
        riskAmount: riskAmount,
        riskReward: plannedRr ? Number(plannedRr.toFixed(2)) : (rMultiple !== null ? Number(rMultiple.toFixed(2)) : (trade.riskReward !== null ? trade.riskReward : null)),
        plannedRr: plannedRr ? Number(plannedRr.toFixed(2)) : null,
        rMultiple: rMultiple ? Number(rMultiple.toFixed(2)) : null,
        timeframe: body.timeframe ?? trade.timeframe,
        screenshotUrl: body.screenshotUrl !== undefined ? resolvedShots.screenshotUrl : trade.screenshotUrl,
        setupLegacy: body.setup ?? trade.setupLegacy,
        tradeMetadata: mergedTradeMetadata,
        entryReason: body.entryReason ?? trade.entryReason,
        exitReason: body.exitReason ?? trade.exitReason,
        lessonLearned: body.lessonLearned ?? trade.lessonLearned,
        psychology: body.psychology ?? trade.psychology,
        mistakes: body.mistakes !== undefined ? body.mistakes : (body.psychology?.behavioralTag ? [body.psychology.behavioralTag] : trade.mistakes),
        assetClass: body.assetClass ?? trade.assetClass,
        currency: body.currency ?? trade.currency,
        status: body.status ?? trade.status,
        entryTime: body.entryTime !== undefined ? (body.entryTime ? new Date(body.entryTime) : null) : (body.openedAt ? new Date(body.openedAt) : trade.entryTime),
        exitTime: body.exitTime !== undefined ? (body.exitTime ? new Date(body.exitTime) : null) : (body.closedAt ? new Date(body.closedAt) : trade.exitTime),
        openedAt: body.openedAt ? new Date(body.openedAt) : (body.entryTime ? new Date(body.entryTime) : trade.openedAt),
        closedAt: body.closedAt ? new Date(body.closedAt) : (body.exitTime ? new Date(body.exitTime) : trade.closedAt),
        holdMinutes: (body.openedAt || body.entryTime) && (body.closedAt || body.exitTime)
          ? Math.max(0, Math.round((new Date(body.closedAt || body.exitTime).getTime() - new Date(body.openedAt || body.entryTime).getTime()) / 60000))
          : trade.holdMinutes,
        realizedPnl: pnl,
        syncedAt: new Date(),
        checklistSubmittedAt: trade.checklistSubmittedAt ?? (body.followedPlan !== undefined ? new Date() : null),
        checklistRuleVersion: 2,
        isRetrospectiveReview:
          trade.isRetrospectiveReview ||
          Boolean(
            trade.closedAt &&
              new Date() > new Date(trade.closedAt) &&
              (body.followedPlan !== undefined ||
                body.brokenRuleIds !== undefined ||
                body.entryReason !== undefined ||
                body.exitReason !== undefined ||
                body.lessonLearned !== undefined)
          ),
      },
      include: {
        account: { select: { id: true, name: true } },
        setup: { select: { id: true, name: true } },
      },
    });

    waitUntil(recomputeUserLeaderboard(user.id).catch(() => {}));
    clearLeaderboardApiCache();

    const setupName = typeof updatedTrade.setup === "object" && updatedTrade.setup !== null ? (updatedTrade.setup as any).name : (updatedTrade.setup || updatedTrade.setupLegacy || null);

    return NextResponse.json({
      ...updatedTrade,
      setup: setupName,
      setupRecord: updatedTrade.setup,
      accountCategory: targetCategory,
      accountCategorySlot: targetCategory,
      accountName: targetAccountName,
    });
  } catch (error: any) {
    console.error(error);
    return NextResponse.json({ error: "Internal Server Error", details: error.message || String(error) }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const resolvedParams = await params;
  const { id } = resolvedParams;

  // Check if ID is a valid UUID to prevent Postgres crash on client temp-* IDs
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
  if (!isUuid || id.startsWith("temp-")) {
    return NextResponse.json({ message: "Temporary trade cleared", id }, { status: 200 });
  }

  try {
    const [trade, userAccounts] = await Promise.all([
      prisma.trade.findUnique({ where: { id } }),
      prisma.account.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "asc" },
        select: { id: true },
      }),
    ]);

    if (!trade) {
      // Already absent from DB, return 200 so client successfully finishes local removal
      return NextResponse.json({ message: "Trade already deleted or not found", id }, { status: 200 });
    }

    if (trade.userId !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const accountLimit = getAccountLimitForTier((user as any).tier);
    const existingIdx = trade.accountId ? userAccounts.findIndex((a) => a.id === trade.accountId) : -1;
    const existingSlot = existingIdx >= 0
      ? existingIdx + 1
      : getSlotNumberForAccountId((trade.tradeMetadata as any)?.accountCategory || (trade.tradeMetadata as any)?.accountId);
    if (existingSlot > accountLimit) {
      return NextResponse.json(
        { error: "This account is read-only on your current plan. Upgrade to delete trades." },
        { status: 403 }
      );
    }

    await prisma.trade.delete({ where: { id } });

    // Instantly update user's leaderboard standings and purge cache in background
    clearLeaderboardApiCache();
    recomputeUserLeaderboard(user.id).catch((err) => {
      console.error("Leaderboard recomputation error after single trade delete:", err);
    });

    return NextResponse.json({ message: "Trade deleted successfully", id });
  } catch (error) {
    console.error("DELETE /api/trades/[id] error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
