import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { prisma, withPrismaRetry } from "@/lib/prisma";
import { waitUntil } from "@/lib/cloudflare";
import { z } from "zod";
import { verifyTradeIntegrity, verifyTradeIntegrityAsync } from "@/lib/verification/integrity-service";
import { generateTradeFingerprint, findExistingDbTrades } from "@/lib/csv/trade-deduplication";
import { recomputeUserLeaderboard } from "@/lib/leaderboard/calculator";
import { clearLeaderboardApiCache } from "@/app/api/leaderboard/route";
import { clearDisciplineApiCache } from "@/app/api/discipline/route";
import { normalizeTimeframe, deriveTimeframeFromTiming } from "@/lib/timeframe";
import { computeAutoTradeGrade } from "@/lib/trade-math";
import { resolveTradeScreenshots } from "@/lib/screenshots/upload-service";
import {
  ESSENTIAL_MONTHLY_SCREENSHOT_LIMIT,
  countDistinctScreenshotUrls,
  countUserMonthlyScreenshots,
  getMonthKey,
} from "@/lib/screenshots/quota";
import { getTierRetentionCutoff } from "@/lib/data-retention";
import { getAccountLimitForTier, getSlotNumberForAccountId } from "@/lib/trade-accounts";

const historicalFxCache = new Map<string, number>();

async function getHistoricalUsdInrRate(dateInput?: Date | string | null): Promise<number> {
  const parsed = dateInput ? new Date(dateInput) : new Date();
  const validDate = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  const todayKey = new Date().toISOString().slice(0, 10);
  const rawKey = validDate.toISOString().slice(0, 10);
  const dateKey = rawKey > todayKey ? todayKey : rawKey;

  const cached = historicalFxCache.get(dateKey);
  if (cached && cached > 0) return cached;

  const fetchRate = async (url: string): Promise<number> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1000);
    try {
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { Accept: "application/json" },
      });
      if (!res.ok) throw new Error("FX fetch failed");
      const json = await res.json();
      const rate = Number(json?.rates?.INR);
      if (Number.isFinite(rate) && rate > 0) {
        return Number(rate.toFixed(2));
      }
      throw new Error("Invalid FX rate");
    } finally {
      clearTimeout(timer);
    }
  };

  try {
    const rounded = await Promise.any([
      fetchRate(`https://api.frankfurter.app/${dateKey}?from=USD&to=INR`),
      fetchRate("https://open.er-api.com/v6/latest/USD"),
    ]);
    historicalFxCache.set(dateKey, rounded);
    return rounded;
  } catch {}

  return 95.0;
}

const tradeSchema = z.object({
  symbol: z.string().min(1),
  side: z.enum(["LONG", "SHORT"]),
  assetClass: z.string().default("Equity"),
  entryPrice: z.number().optional().nullable(),
  exitPrice: z.number().optional().nullable(),
  size: z.number().optional().nullable(),
  multiplier: z.number().optional().nullable().default(1),
  fees: z.number().optional().nullable().default(0),
  stopLoss: z.number().optional().nullable(),
  target: z.number().optional().nullable(),
  riskAmount: z.number().optional().nullable(),
  riskReward: z.number().optional().nullable(),
  
  entryTime: z.string().datetime().or(z.date()).optional().nullable(),
  exitTime: z.string().datetime().or(z.date()).optional().nullable(),
  
  emotion: z.string().optional().nullable(),
  grade: z.string().optional().nullable(),
  followedPlan: z.boolean().optional().nullable().default(true),
  brokenRuleIds: z.array(z.string()).optional(),
  setup: z.string().optional().nullable(),
  
  timeframe: z.string().optional().nullable(),
  screenshotUrl: z.string().optional().nullable(),
  entryReason: z.string().optional().nullable(),
  exitReason: z.string().optional().nullable(),
  lessonLearned: z.string().optional().nullable(),
  psychology: z.any().optional().nullable(),
  mistakes: z.array(z.string()).optional(),
  
  accountId: z.string().optional().nullable(),
  currency: z.string().optional().nullable(),
  tradeMetadata: z.any().optional().nullable(),
  status: z.string().optional().nullable().default("CLOSED"),
  source: z.string().optional().nullable().default("manual"),
  allowDuplicate: z.boolean().optional(),
});

export async function GET(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const ifNoneMatch = req.headers.get("if-none-match");
  const userTier = String((user as any).tier || "basic").toLowerCase();
  const retentionCutoff = getTierRetentionCutoff(userTier);
  const tradeWhere: any = {
    userId: user.id,
    ...(retentionCutoff ? { openedAt: { gte: retentionCutoff } } : {}),
  };

  // Ultra-fast conditional check if browser provided ETag
  if (ifNoneMatch) {
    const [tradeCount, latestTrade, latestSyncedTrade] = await Promise.all([
      prisma.trade.count({ where: tradeWhere }),
      prisma.trade.findFirst({
        where: tradeWhere,
        orderBy: { createdAt: "desc" },
        select: { id: true, createdAt: true },
      }),
      prisma.trade.findFirst({
        where: { ...tradeWhere, syncedAt: { not: null } },
        orderBy: { syncedAt: "desc" },
        select: { syncedAt: true },
      }),
    ]);

    const latestTime = latestTrade?.createdAt ? latestTrade.createdAt.getTime() : 0;
    const latestSyncedTime = latestSyncedTrade?.syncedAt ? latestSyncedTrade.syncedAt.getTime() : 0;
    const etag = `W/"trades_${user.id}_${userTier}_${tradeCount}_${latestTrade?.id || 'none'}_${latestTime}_${latestSyncedTime}"`;

    if (ifNoneMatch === etag) {
      return new NextResponse(null, {
        status: 304,
        headers: {
          "ETag": etag,
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      });
    }
  }

  // Pre-sorted fetch using compound index (userId, openedAt DESC) and user accounts in parallel
  const [trades, userAccounts] = await Promise.all([
    prisma.trade.findMany({
      where: tradeWhere,
      include: {
        account: { select: { id: true, name: true } },
        setup: { select: { id: true, name: true } },
      },
      orderBy: { openedAt: "desc" },
    }),
    prisma.account.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  const tradeCount = trades.length;
  let maxCreatedAt = 0;
  let maxSyncedAt = 0;
  let latestId = 'none';
  for (const t of trades) {
    const tTime = t.createdAt ? t.createdAt.getTime() : 0;
    if (tTime > maxCreatedAt) {
      maxCreatedAt = tTime;
      latestId = t.id;
    }
    const sTime = t.syncedAt ? t.syncedAt.getTime() : 0;
    if (sTime > maxSyncedAt) {
      maxSyncedAt = sTime;
    }
  }
  const etag = `W/"trades_${user.id}_${userTier}_${tradeCount}_${latestId}_${maxCreatedAt}_${maxSyncedAt}"`;

  // For Essential ("basic") users, allow the earliest 10 screenshots per month and lock any extras added last.
  const shotOverridesByTradeId = new Map<
    string,
    { screenshotUrl: string | null; screenshotUrls: string[]; screenshotsLocked: boolean; lockedScreenshotsCount: number }
  >();
  if (userTier === "basic") {
    const monthShownShots = new Map<string, number>();
    for (let i = trades.length - 1; i >= 0; i--) {
      const t = trades[i];
      const tMeta = (t.tradeMetadata && typeof t.tradeMetadata === "object" ? t.tradeMetadata : {}) as any;
      const rawUrls: string[] = [];
      if (typeof t.screenshotUrl === "string" && t.screenshotUrl.trim()) {
        rawUrls.push(t.screenshotUrl.trim());
      }
      if (Array.isArray(tMeta.screenshotUrls)) {
        for (const u of tMeta.screenshotUrls) {
          if (typeof u === "string" && u.trim() && !rawUrls.includes(u.trim())) {
            rawUrls.push(u.trim());
          }
        }
      }
      if (rawUrls.length === 0) continue;

      const mKey = getMonthKey(t.openedAt || t.createdAt);
      const usedInMonth = monthShownShots.get(mKey) || 0;
      const remaining = Math.max(0, ESSENTIAL_MONTHLY_SCREENSHOT_LIMIT - usedInMonth);
      if (remaining === 0) {
        shotOverridesByTradeId.set(t.id, {
          screenshotUrl: null,
          screenshotUrls: [],
          screenshotsLocked: true,
          lockedScreenshotsCount: rawUrls.length,
        });
      } else if (rawUrls.length > remaining) {
        const allowedUrls = rawUrls.slice(0, remaining);
        shotOverridesByTradeId.set(t.id, {
          screenshotUrl: allowedUrls[0] || null,
          screenshotUrls: allowedUrls,
          screenshotsLocked: true,
          lockedScreenshotsCount: rawUrls.length - remaining,
        });
        monthShownShots.set(mKey, usedInMonth + remaining);
      } else {
        monthShownShots.set(mKey, usedInMonth + rawUrls.length);
      }
    }
  }

  const mappedTrades = trades.map((t) => {
    let cat = "profile_1";
    const meta = (t.tradeMetadata && typeof t.tradeMetadata === "object" ? t.tradeMetadata : {}) as any;

    // 1. Check DB account matching first (ground truth)
    if (userAccounts[0] && t.accountId === userAccounts[0].id) {
      cat = "profile_1";
    } else if (userAccounts[1] && t.accountId === userAccounts[1].id) {
      cat = "profile_2";
    } else if (userAccounts[2] && t.accountId === userAccounts[2].id) {
      cat = "profile_3";
    }
    // 2. Check metadata
    else if (meta.accountCategory) {
      const mc = String(meta.accountCategory).toLowerCase();
      if (mc === "profile_2" || mc === "secondary") cat = "profile_2";
      else if (mc === "profile_3" || mc === "additional" || mc === "other") cat = "profile_3";
      else cat = "profile_1";
    } else if (meta.accountId) {
      const ma = String(meta.accountId).toLowerCase();
      if (ma === "profile_2" || ma === "secondary") cat = "profile_2";
      else if (ma === "profile_3" || ma === "additional" || ma === "other") cat = "profile_3";
      else cat = "profile_1";
    }
    // 3. Fallback account name indicators
    else if (t.account && t.account.name.toLowerCase().includes("secondary")) {
      cat = "profile_2";
    } else if (t.account && (t.account.name.toLowerCase().includes("gold") || t.account.name.toLowerCase().includes("additional") || t.account.name.toLowerCase().includes("commodity"))) {
      cat = "profile_3";
    } else {
      cat = "profile_1";
    }

    const setupName = typeof t.setup === "object" && t.setup !== null ? t.setup.name : (t.setup || t.setupLegacy || null);

    const shotOverride = shotOverridesByTradeId.get(t.id);
    const effectiveScreenshotUrl = shotOverride ? shotOverride.screenshotUrl : t.screenshotUrl;
    const effectiveMeta = shotOverride
      ? {
          ...meta,
          screenshotUrls: shotOverride.screenshotUrls,
          screenshotsLocked: shotOverride.screenshotsLocked,
          lockedScreenshotsCount: shotOverride.lockedScreenshotsCount,
        }
      : meta;

    return {
      ...t,
      screenshotUrl: effectiveScreenshotUrl,
      tradeMetadata: effectiveMeta,
      setup: setupName,
      setupRecord: t.setup,
      accountCategory: cat,
      accountCategorySlot: cat,
      usdInrRate: Number(meta.usdInrRate || meta.fxRate) || null,
      pnlInUsd: Number.isFinite(Number(meta.pnlInUsd)) ? Number(meta.pnlInUsd) : null,
      pnlInInr: Number.isFinite(Number(meta.pnlInInr)) ? Number(meta.pnlInInr) : null,
      accountName: t.account?.name || (cat === "profile_2" ? "Secondary Account" : cat === "profile_3" ? "Additional Account" : "Primary Account"),
    };
  });

  return NextResponse.json(mappedTrades, {
    headers: {
      "ETag": etag,
      "Cache-Control": "no-store, no-cache, must-revalidate",
    },
  });
}

// Helper function to process and create a single trade
async function processAndCreateTrade(user: any, json: any, userAccounts: any[]) {
  // Convert stringified numbers
  const parseNum = (val: any) => (val === null || val === undefined || val === '') ? null : parseFloat(val);
  
  const parsed = tradeSchema.safeParse({
    ...json,
    entryPrice: parseNum(json.entryPrice),
    exitPrice: parseNum(json.exitPrice),
    size: parseNum(json.size),
    multiplier: parseNum(json.multiplier) ?? 1,
    fees: parseNum(json.fees) ?? 0,
    stopLoss: parseNum(json.stopLoss),
    target: parseNum(json.target),
    riskAmount: parseNum(json.riskAmount),
    riskReward: parseNum(json.riskReward),
  });

  if (!parsed.success) {
    throw new Error(`Invalid trade data: ${JSON.stringify(parsed.error.format())}`);
  }

  const data = parsed.data;

  let rawTarget = data.accountId || (data.tradeMetadata && (data.tradeMetadata as any).accountId) || json.accountCategory || "profile_1";
  let targetCategory: "profile_1" | "profile_2" | "profile_3" = "profile_1";
  const rawLower = String(rawTarget).toLowerCase();

  // First check if caller provided a direct matching UUID from userAccounts
  const matchingDirect = userAccounts.find((a) => a.id === data.accountId || a.id === rawTarget);
  if (matchingDirect) {
    const directIndex = userAccounts.findIndex((a) => a.id === matchingDirect.id);
    if (directIndex === 1) targetCategory = "profile_2";
    else if (directIndex === 2) targetCategory = "profile_3";
    else targetCategory = "profile_1";
  } else if (rawLower === "profile_2" || rawLower === "secondary") {
    targetCategory = "profile_2";
  } else if (rawLower === "profile_3" || rawLower === "additional" || rawLower === "other") {
    targetCategory = "profile_3";
  } else {
    targetCategory = "profile_1";
  }

  // Validate target account slot against user's subscription tier
  const isPremium = user.tier === "premium";
  const isPro = user.tier === "pro" || Boolean(user.isPro);
  const accountLimit = isPremium ? 3 : isPro ? 2 : 1;

  let targetSlot = 1;
  if (json.slotNumber) targetSlot = Number(json.slotNumber);
  else if ((data as any).slotNumber) targetSlot = Number((data as any).slotNumber);
  else if (targetCategory === "profile_2") targetSlot = 2;
  else if (targetCategory === "profile_3") targetSlot = 3;

  if (targetSlot > accountLimit) {
    const err: any = new Error("Account slot not permitted for current subscription tier");
    err.status = 403;
    throw err;
  }

  let targetAccountId: string;
  let targetAccountName: string;

  if (targetCategory === "profile_1") {
    if (userAccounts[0]) {
      targetAccountId = userAccounts[0].id;
      targetAccountName = userAccounts[0].name;
    } else {
      const created = await prisma.account.create({
        data: { userId: user.id, name: "Primary Account", currency: user.defaultCurrency || "INR" },
      });
      targetAccountId = created.id;
      targetAccountName = created.name;
    }
  } else if (targetCategory === "profile_2") {
    if (userAccounts[1]) {
      targetAccountId = userAccounts[1].id;
      targetAccountName = userAccounts[1].name;
    } else {
      const created = await prisma.account.create({
        data: { userId: user.id, name: "Secondary Account", currency: user.defaultCurrency || "USD" },
      });
      targetAccountId = created.id;
      targetAccountName = created.name;
    }
  } else {
    if (userAccounts[2]) {
      targetAccountId = userAccounts[2].id;
      targetAccountName = userAccounts[2].name;
    } else {
      const created = await prisma.account.create({
        data: { userId: user.id, name: "Additional Account", currency: user.defaultCurrency || "USD" },
      });
      targetAccountId = created.id;
      targetAccountName = created.name;
    }
  }

  // If caller provided a direct matching UUID from userAccounts, preserve that exact account
  const matchingDirectAccount = userAccounts.find((a) => a.id === data.accountId);
  if (matchingDirectAccount) {
    targetAccountId = matchingDirectAccount.id;
    targetAccountName = matchingDirectAccount.name;
    const directIndex = userAccounts.findIndex((a) => a.id === matchingDirectAccount.id);
    if (directIndex === 1) targetCategory = "profile_2";
    else if (directIndex === 2) targetCategory = "profile_3";
    else if (directIndex === 0) targetCategory = "profile_1";
  }

  // Process Setup
  let setupId = null;
  if (data.setup && data.setup.trim() !== '') {
    const setupName = data.setup.trim();
    const nameNormalized = setupName.toLowerCase();
    
    let setupRecord = await prisma.setup.findFirst({
      where: { userId: user.id, nameNormalized }
    });
    
    if (!setupRecord) {
      setupRecord = await prisma.setup.create({
        data: {
          userId: user.id,
          name: setupName,
          nameNormalized,
        }
      });
    }
    setupId = setupRecord.id;
  }

  const entry = data.entryPrice || 0;
  const exit = data.exitPrice || null;
  const qty = data.size || 0;
  const mult = data.multiplier || 1;
  const fees = data.fees || 0;
  const sl = data.stopLoss ?? null;
  const tp = data.target ?? null;
  
  // Compute derived fields
  let pnl = parseNum((data as any).realizedPnl ?? (data as any).pnl ?? json.realizedPnl ?? json.pnl);
  if (pnl === null && exit !== null) {
    if (data.side === 'LONG') {
      pnl = (exit - entry) * qty * mult - fees;
    } else {
      pnl = (entry - exit) * qty * mult - fees;
    }
  }
  
  let riskAmount = data.riskAmount ?? null;
  let plannedRewardVal = parseNum((json as any).plannedReward ?? data.tradeMetadata?.plannedReward);
  const grossPnlVal = parseNum((json as any).grossPnl ?? data.tradeMetadata?.grossPnl) ?? (
    exit !== null
      ? Number(((data.side === "LONG" ? exit - entry : entry - exit) * qty * mult).toFixed(2))
      : null
  );

  // If Binary Options, override PnL and riskAmount
  if (data.assetClass === 'Binary' || json.tradeMode === 'BINARY') {
    const metaStake = parseNum(data.tradeMetadata?.stake) || parseNum(data.tradeMetadata?.amount) || parseNum(json.stake) || parseNum(json.riskAmount);
    if (json.realizedPnl !== undefined && json.realizedPnl !== null) {
      pnl = parseNum(json.realizedPnl);
    } else {
      const stake = metaStake || data.size || 0;
      const payout = parseNum(data.tradeMetadata?.payoutPercent) || 0;
      const result = data.tradeMetadata?.result;
      if (result === 'Win' || result === 'ITM') {
        pnl = stake * (payout / 100);
      } else if (result === 'Tie') {
        pnl = 0;
      } else {
        pnl = -stake;
      }
    }
    if (metaStake) {
      riskAmount = metaStake;
    }
  } else if (sl !== null && riskAmount === null) {
    const slDist = data.side === "LONG" ? entry - sl : sl - entry;
    if (slDist > 0) riskAmount = Number((slDist * qty * mult).toFixed(2));
  }

  if (plannedRewardVal === null && tp !== null && entry !== null) {
    const tpDist = data.side === "LONG" ? tp - entry : entry - tp;
    if (tpDist > 0) plannedRewardVal = Number((tpDist * qty * mult).toFixed(2));
  }
  
  let rMultiple: number | null = null;
  if (pnl !== null && riskAmount !== null && riskAmount > 0) {
    rMultiple = Number((pnl / riskAmount).toFixed(2));
  }
  
  let plannedRr: number | null = null;
  if (plannedRewardVal !== null && riskAmount !== null && riskAmount > 0 && plannedRewardVal > 0) {
    plannedRr = Number((plannedRewardVal / riskAmount).toFixed(2));
  } else if (tp !== null && sl !== null && entry !== sl) {
    const riskDist = data.side === "LONG" ? entry - sl : sl - entry;
    const rewardDist = data.side === "LONG" ? tp - entry : entry - tp;
    if (riskDist > 0 && rewardDist > 0) {
      plannedRr = Number((rewardDist / riskDist).toFixed(2));
    }
  }
  
  const resolvedGrade =
    data.grade ||
    computeAutoTradeGrade({
      realizedPnl: pnl,
      grossPnl: grossPnlVal,
      fees,
      riskAmount,
      plannedRr,
      realizedR: rMultiple,
      riskReward: data.riskReward,
      stopLoss: sl,
      target: tp,
      followedPlan: data.followedPlan,
      brokenRulesCount: data.brokenRuleIds?.length ?? 0,
      mistakesCount: data.mistakes?.length ?? 0,
      emotion: data.emotion,
      entryPrice: entry,
      exitPrice: exit,
      size: qty,
      multiplier: mult,
      marketType: data.assetClass,
      tradeMode: data.assetClass === "Binary" || json.tradeMode === "BINARY" ? "BINARY" : "NORMAL",
      payoutPercent: parseNum(data.tradeMetadata?.payoutPercent),
    });
  const hasTarget = tp !== null;
  
  const entryTime = data.entryTime ? new Date(data.entryTime) : (json.openedAt ? new Date(json.openedAt) : new Date());
  const exitTime = data.exitTime ? new Date(data.exitTime) : (json.closedAt ? new Date(json.closedAt) : (exit !== null ? new Date() : null));
  
  let holdMinutes = null;
  if (entryTime && exitTime) {
    holdMinutes = Math.round((exitTime.getTime() - entryTime.getTime()) / 60000);
  }
  
  const brokerId = String(
    json.brokerTradeId ||
    (data.tradeMetadata as any)?.brokerTradeId ||
    (data as any).brokerTradeId ||
    ""
  ).trim();

  const windowStart = new Date(entryTime.getTime() - 3 * 60 * 1000);
  const windowEnd = new Date(entryTime.getTime() + 3 * 60 * 1000);

  const existingFxRate = Number((data.tradeMetadata as any)?.usdInrRate || (data.tradeMetadata as any)?.fxRate);

  // Run independent pre-insert checks and FX lookup in parallel for fast trade creation
  const [prevTrade, existingTicket, existingCandidates, connectedBroker, historicalUsdInrRate] = await Promise.all([
    prisma.trade.findFirst({
      where: {
        userId: user.id,
        closedAt: { not: null },
        openedAt: { lt: entryTime },
      },
      orderBy: { openedAt: 'desc' },
      select: { realizedPnl: true },
    }),
    brokerId
      ? prisma.trade.findFirst({
          where: {
            userId: user.id,
            brokerTradeId: { equals: brokerId, mode: "insensitive" },
          },
          select: { id: true, brokerTradeId: true, openedAt: true, symbol: true },
        })
      : Promise.resolve(null),
    prisma.trade.findMany({
      where: {
        userId: user.id,
        symbol: { equals: data.symbol, mode: 'insensitive' },
        side: data.side,
        openedAt: { gte: windowStart, lte: windowEnd },
      },
      select: { id: true, entryPrice: true, accountId: true },
    }),
    prisma.brokerConnection.findFirst({
      where: {
        userId: user.id,
        accountId: targetAccountId,
        status: "CONNECTED",
      },
      select: { brokerName: true },
    }),
    existingFxRate > 0 ? Promise.resolve(existingFxRate) : getHistoricalUsdInrRate(entryTime),
  ]);

  let prevTradeResult = null;
  if (prevTrade && prevTrade.realizedPnl !== null) {
    prevTradeResult = Number(prevTrade.realizedPnl) >= 0 ? 'win' : 'loss';
  }

  if (existingTicket) {
    throw new Error(`Duplicate trade detected: Broker Trade #${brokerId} (${existingTicket.symbol}) was already logged on ${new Date(existingTicket.openedAt).toLocaleDateString()}.`);
  }

  const duplicateTrade = existingCandidates.find((t) => {
    if (entry === 0 && !t.entryPrice) return true;
    if (!t.entryPrice) return false;
    const existingEntry = Number(t.entryPrice);
    const diff = Math.abs(existingEntry - entry);
    return diff <= Math.max(0.01, entry * 0.002);
  });

  let isCopiedTrade = false;
  let copiedFromTradeId: string | null = null;

  if (duplicateTrade) {
    if (duplicateTrade.accountId === targetAccountId) {
      throw new Error(`Duplicate trade detected: ${data.symbol} (${data.side}) was already logged at this time.`);
    } else {
      isCopiedTrade = true;
      copiedFromTradeId = duplicateTrade.id;
    }
  }

  const isDirectBroker =
    Boolean(data.source?.startsWith("broker_")) ||
    Boolean(json.brokerTradeId) ||
    Boolean((data.tradeMetadata as any)?.brokerTradeId);

  const integrityCheck = verifyTradeIntegrity({
    symbol: data.symbol,
    side: data.side,
    assetClass: data.assetClass,
    entryPrice: entry,
    exitPrice: exit,
    size: qty,
    multiplier: mult,
    fees: fees,
    realizedPnl: pnl,
    entryTime: entryTime,
    exitTime: exitTime,
    openedAt: entryTime,
    brokerTradeId: (data.tradeMetadata as any)?.brokerTradeId || json.brokerTradeId || null,
    brokerName: isDirectBroker ? (connectedBroker?.brokerName || json.brokerName || "broker") : null,
    source: isDirectBroker ? (data.source?.startsWith("broker_") ? data.source : `broker_${connectedBroker?.brokerName || "sync"}`) : (data.source || "manual"),
  });
  const tradeOrigCurrency =
    String(data.currency || user.defaultCurrency || "USD").toUpperCase() === "INR" ? "INR" : "USD";
  const lockedPnlInUsd =
    pnl === null
      ? null
      : tradeOrigCurrency === "USD"
      ? pnl
      : Number((pnl / historicalUsdInrRate).toFixed(2));
  const lockedPnlInInr =
    pnl === null
      ? null
      : tradeOrigCurrency === "INR"
      ? pnl
      : Number((pnl * historicalUsdInrRate).toFixed(2));

  const rawPrimaryScreenshot = data.screenshotUrl || json.screenshotUrl || null;
  const rawScreenshotUrls = (data.tradeMetadata as any)?.screenshotUrls;

  const userTierForShots = String((user as any).tier || "basic").toLowerCase();
  const incomingShotsCount = countDistinctScreenshotUrls(rawPrimaryScreenshot, rawScreenshotUrls);
  if (userTierForShots === "basic" && incomingShotsCount > 0) {
    const targetMonthKey = getMonthKey(entryTime);
    const { total } = await countUserMonthlyScreenshots(user.id, targetMonthKey);
    if (total + incomingShotsCount > ESSENTIAL_MONTHLY_SCREENSHOT_LIMIT) {
      return NextResponse.json(
        {
          error:
            total > ESSENTIAL_MONTHLY_SCREENSHOT_LIMIT
              ? `You have exceeded your Essential monthly limit of ${ESSENTIAL_MONTHLY_SCREENSHOT_LIMIT} screenshots (${total}/${ESSENTIAL_MONTHLY_SCREENSHOT_LIMIT} used across trades & study). Upgrade to Pro to unlock more.`
              : `Essential plan allows up to ${ESSENTIAL_MONTHLY_SCREENSHOT_LIMIT} screenshots per month (${total}/${ESSENTIAL_MONTHLY_SCREENSHOT_LIMIT} used across trades & study). Upgrade to Pro to unlock more.`,
          code: "SCREENSHOT_LIMIT_REACHED",
        },
        { status: 403 }
      );
    }
  }

  const resolvedShots = await resolveTradeScreenshots(user.id, rawPrimaryScreenshot, rawScreenshotUrls);

  const rawClientTradeId = (data as any).id;
  const clientTradeId =
    typeof rawClientTradeId === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawClientTradeId)
      ? rawClientTradeId
      : undefined;

  const trade = await withPrismaRetry(() =>
    prisma.trade.create({
      data: {
        ...(clientTradeId ? { id: clientTradeId } : {}),
        userId: user.id,
        accountId: targetAccountId,
        symbol: data.symbol,
        side: data.side,
        entryPrice: entry,
        exitPrice: exit,
        size: qty,
        stopLoss: sl,
        target: tp,
        riskAmount: riskAmount,
        riskReward: plannedRr ? Number(plannedRr.toFixed(2)) : (data.riskReward !== undefined && data.riskReward !== null ? data.riskReward : rMultiple),
        timeframe: data.timeframe,
        screenshotUrl: resolvedShots.screenshotUrl,
        setupLegacy: data.setup ?? null,
        setupId: setupId,
        checklistSubmittedAt: data.followedPlan !== undefined && data.followedPlan !== null ? new Date() : null,
        checklistRuleVersion: 2,
        isRetrospectiveReview: String(data.source || "manual").toLowerCase().includes("csv"),
        tradeMetadata: {
          ...(data.tradeMetadata || {}),
          ...(resolvedShots.screenshotUrls !== undefined ? { screenshotUrls: resolvedShots.screenshotUrls } : {}),
          accountCategory: targetCategory,
          accountId: targetCategory,
          accountName: targetAccountName,
          usdInrRate: historicalUsdInrRate,
          pnlInUsd: lockedPnlInUsd,
          pnlInInr: lockedPnlInInr,
          integrityCheck,
          verificationStatus: integrityCheck.status,
          ...(grossPnlVal !== null ? { grossPnl: grossPnlVal } : {}),
          ...(plannedRewardVal !== null ? { plannedReward: plannedRewardVal } : {}),
          ...(isCopiedTrade ? { isCopiedTrade: true, copiedFromTradeId } : {}),
        },
        entryReason: data.entryReason ?? null,
        exitReason: data.exitReason ?? null,
        lessonLearned: data.lessonLearned ?? null,
        psychology: data.psychology,
        mistakes: data.mistakes || (data.psychology?.behavioralTag ? [data.psychology.behavioralTag] : []),

        realizedPnl: pnl,
        pnl: pnl,
        rMultiple: rMultiple,
        plannedRr: plannedRr,
        hasStop: sl !== null,
        hasTarget: hasTarget,
        holdMinutes: holdMinutes,
        prevTradeResult: prevTradeResult,
        source: data.source ?? "manual",
        multiplier: mult,
        fees: fees,
        emotion: data.emotion ?? null,
        grade: resolvedGrade,
        followedPlan: data.followedPlan ?? null,
        brokenRuleIds: data.brokenRuleIds || [],
        entryTime: entryTime,
        exitTime: exitTime,
        openedAt: entryTime,
        closedAt: exitTime,
        status: data.status ?? "CLOSED",
        assetClass: data.assetClass,
        currency: data.currency || json.currency || user.defaultCurrency || 'USD',
        brokerTradeId: (data.tradeMetadata as any)?.brokerTradeId || json.brokerTradeId || (data as any).brokerTradeId || null,
        brokerName: isDirectBroker ? (connectedBroker?.brokerName || json.brokerName || "broker") : null,
      }
    })
  );

  const setupName = data.setup || trade.setupLegacy || null;

  return {
    ...trade,
    setup: setupName,
    accountCategory: targetCategory,
    accountName: targetAccountName,
  };
}

// High-performance bulk trade processor (inserts hundreds of trades in a single multi-row SQL operation)
async function processBatchTrades(user: any, items: any[]) {
  if (!items || items.length === 0) return { count: 0, trades: [] };

  // 1. Fetch user accounts once
  let userAccounts = await prisma.account.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "asc" },
  });

  if (userAccounts.length === 0) {
    const primary = await prisma.account.create({
      data: { userId: user.id, name: "Primary Account", currency: user.defaultCurrency || "INR" },
    });
    userAccounts = [primary];
  }

  let primaryAcc = userAccounts[0];
  let secondaryAcc = userAccounts[1];
  let additionalAcc = userAccounts[2];

  const needsSecondary = items.some((t: any) => {
    const raw = String(t.accountId || t.accountCategory || "").toLowerCase();
    return raw === "profile_2" || raw === "secondary";
  });

  if (needsSecondary && !secondaryAcc) {
    secondaryAcc = await prisma.account.create({
      data: { userId: user.id, name: "Secondary Account", currency: user.defaultCurrency || "USD" },
    });
    userAccounts.push(secondaryAcc);
  } else if (!secondaryAcc) {
    secondaryAcc = primaryAcc;
  }

  if (!additionalAcc) {
    additionalAcc = primaryAcc;
  }

  // 2. Resolve setups in one batch
    const setupNames = Array.from(new Set(
      items
        .map((t: any) => String(t.setup || "").trim().slice(0, 100))
        .filter((s: string) => s.length > 0)
    ));

  const setupMap = new Map<string, string>();
  if (setupNames.length > 0) {
    const normalizedList = setupNames.map(s => s.toLowerCase());
    const existing = await prisma.setup.findMany({
      where: { userId: user.id, nameNormalized: { in: normalizedList } },
      select: { id: true, nameNormalized: true },
    });
    existing.forEach(s => { if (s.nameNormalized) setupMap.set(s.nameNormalized, s.id); });

    const missing = setupNames.filter(s => !setupMap.has(s.toLowerCase()));
    if (missing.length > 0) {
      await prisma.setup.createMany({
        data: missing.map(m => ({
          userId: user.id,
          name: m,
          nameNormalized: m.toLowerCase(),
        })),
        skipDuplicates: true,
      });
      const created = await prisma.setup.findMany({
        where: { userId: user.id, nameNormalized: { in: missing.map(m => m.toLowerCase()) } },
        select: { id: true, nameNormalized: true },
      });
      created.forEach(s => { if (s.nameNormalized) setupMap.set(s.nameNormalized, s.id); });
    }
  }

  // 3. Transform all trades in-memory (<2ms for 200 trades) with Deduplication Safeguards
  const parseNum = (val: any): number | null => {
    if (val === null || val === undefined || val === "") return null;
    if (typeof val === "number") return Number.isFinite(val) ? val : null;
    const cleaned = String(val).replace(/[,₹$\s]/g, "").trim();
    if (!cleaned) return null;
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : null;
  };
  const clampDec = (val: number | null, maxAbs: number, decimals = 2): number | null => {
    if (val === null || !Number.isFinite(val)) return null;
    const clamped = Math.max(-maxAbs, Math.min(maxAbs, val));
    return Number(clamped.toFixed(decimals));
  };

  // Resolve target account scope for dedup check when all items target the same account
  const distinctTargets = new Set(
    items.map((it: any) => String(it.accountId || it.accountCategory || "profile_1").toLowerCase())
  );
  let dedupAccountId: string | null = null;
  if (distinctTargets.size === 1) {
    const onlyTarget = Array.from(distinctTargets)[0];
    const directAcc = userAccounts.find((a) => a.id.toLowerCase() === onlyTarget);
    if (directAcc) dedupAccountId = directAcc.id;
    else if (onlyTarget === "profile_2" || onlyTarget === "secondary") dedupAccountId = secondaryAcc?.id || null;
    else if (onlyTarget === "profile_3" || onlyTarget === "additional" || onlyTarget === "other") dedupAccountId = additionalAcc?.id || null;
    else dedupAccountId = primaryAcc?.id || null;
  }

  // Cross-check against existing database records scoped to the target account
  const existingDbMatches = await findExistingDbTrades(user.id, items, prisma, dedupAccountId);
  const seenBatchFingerprints = new Set<string>();
  const preparedTrades: any[] = [];
  let skippedDuplicatesCount = 0;

  // Lock exact historical USD/INR FX rates per unique trade date before inserting
  const todayKeyBatch = new Date().toISOString().slice(0, 10);
  const fxByDate = new Map<string, number>();
  const uniqueDateKeys = new Set<string>();
  for (const it of items) {
    if (Number(it.tradeMetadata?.usdInrRate || it.tradeMetadata?.fxRate) > 0) continue;
    const rawDate = it.entryTime || it.openedAt;
    const parsed = rawDate ? new Date(rawDate) : new Date();
    const valid = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
    const rawKey = valid.toISOString().slice(0, 10);
    uniqueDateKeys.add(rawKey > todayKeyBatch ? todayKeyBatch : rawKey);
  }
  const dateKeyList = Array.from(uniqueDateKeys);
  const FX_FETCH_CONCURRENCY = 5;
  for (let i = 0; i < dateKeyList.length; i += FX_FETCH_CONCURRENCY) {
    const slice = dateKeyList.slice(i, i + FX_FETCH_CONCURRENCY);
    const rates = await Promise.all(slice.map((dk) => getHistoricalUsdInrRate(dk)));
    slice.forEach((dk, idx) => fxByDate.set(dk, rates[idx]));
  }
  if (!fxByDate.has(todayKeyBatch)) {
    const needsTodayFallback = items.some(
      (it: any) => !(Number(it.tradeMetadata?.usdInrRate || it.tradeMetadata?.fxRate) > 0)
    );
    if (needsTodayFallback) {
      fxByDate.set(todayKeyBatch, await getHistoricalUsdInrRate(todayKeyBatch));
    }
  }

  for (let i = 0; i < items.length; i++) {
    const item = items[i];

    // Check 1: Already exists in database for this user
    if (existingDbMatches.has(i)) {
      skippedDuplicatesCount++;
      continue;
    }

    // Check 2: Intra-batch duplicate of an earlier row
    const fp = generateTradeFingerprint(item);
    if (seenBatchFingerprints.has(fp)) {
      skippedDuplicatesCount++;
      continue;
    }
    seenBatchFingerprints.add(fp);
    const sym = String(item.symbol || "UNKNOWN").trim().toUpperCase().slice(0, 50) || "UNKNOWN";
    const side = String(item.side || "LONG").toUpperCase() === "SHORT" ? "SHORT" : "LONG";
    const entry = parseNum(item.entryPrice) ?? 0;
    const exit = parseNum(item.exitPrice);
    const qty = parseNum(item.size) || 1;
    const rawMult = parseNum(item.multiplier) || 1;
    const mult = Math.max(0.0001, Math.min(999999, rawMult));
    const fees = parseNum(item.fees) ?? 0;
    const sl = parseNum(item.stopLoss);
    const tp = parseNum(item.target);

    const isBinaryItem =
      item.assetClass === "Binary" ||
      item.tradeMode === "BINARY" ||
      (item.tradeMetadata && item.tradeMetadata.tradeMode === "BINARY");
    const resolvedAsset = (isBinaryItem ? "Binary" : String(item.assetClass || "Equity").trim() || "Equity").slice(0, 50);

    // Compute PnL
    let pnl = parseNum(item.realizedPnl ?? item.pnl);
    if (pnl === null && exit !== null) {
      if (isBinaryItem) {
        const stake = parseNum(item.tradeMetadata?.stake) || parseNum(item.tradeMetadata?.amount) || parseNum(item.stake) || parseNum(item.riskAmount) || qty;
        const payout = parseNum(item.payoutPercent || item.tradeMetadata?.payoutPercent) || 0;
        const result = item.binaryResult || item.tradeMetadata?.binaryResult;
        if (result === "Win" || result === "ITM") {
          pnl = stake * (payout / 100);
        } else if (result === "Tie") {
          pnl = 0;
        } else {
          pnl = -stake;
        }
      } else {
        pnl = side === "LONG" ? (exit - entry) * qty * mult - fees : (entry - exit) * qty * mult - fees;
      }
    }

    let riskAmount = parseNum(item.riskAmount);
    if (isBinaryItem) {
      const bStake = parseNum(item.tradeMetadata?.stake) || parseNum(item.tradeMetadata?.amount) || parseNum(item.stake) || (riskAmount && riskAmount > 1 ? riskAmount : null);
      if (bStake !== null) {
        riskAmount = bStake;
      }
    } else if (sl !== null && riskAmount === null) {
      riskAmount = Math.abs(entry - sl) * qty * mult;
    }

    let rMultiple: number | null = null;
    if (pnl !== null && riskAmount !== null && riskAmount > 0) {
      rMultiple = Number((pnl / riskAmount).toFixed(2));
    } else if (parseNum(item.rMultiple) !== null) {
      rMultiple = Number(parseNum(item.rMultiple)!.toFixed(2));
    }

    const plannedRewardVal =
      parseNum(item.plannedReward ?? item.tradeMetadata?.plannedReward) ??
      (isBinaryItem
        ? (riskAmount && parseNum(item.payoutPercent ?? item.tradeMetadata?.payoutPercent)
            ? Number((riskAmount * (parseNum(item.payoutPercent ?? item.tradeMetadata?.payoutPercent)! / 100)).toFixed(2))
            : null)
        : tp !== null && tp > 0 && entry > 0
        ? (() => {
            const tpDist = side === "LONG" ? tp - entry : entry - tp;
            return tpDist > 0 ? Number((tpDist * qty * mult).toFixed(2)) : null;
          })()
        : null);

    const grossPnlVal =
      parseNum(item.grossPnl ?? item.tradeMetadata?.grossPnl) ??
      (pnl !== null ? Number((pnl + fees).toFixed(2)) : null);

    let plannedRr: number | null = parseNum(item.plannedRr);
    if (plannedRr === null || plannedRr <= 0) {
      if (isBinaryItem) {
        const po = parseNum(item.payoutPercent ?? item.tradeMetadata?.payoutPercent);
        plannedRr = po !== null && po > 0 ? Number((po / 100).toFixed(2)) : null;
      } else if (plannedRewardVal !== null && riskAmount !== null && riskAmount > 0 && plannedRewardVal > 0) {
        plannedRr = Number((plannedRewardVal / riskAmount).toFixed(2));
      } else if (tp !== null && sl !== null && tp > 0 && sl > 0 && entry !== sl) {
        const riskDist = side === "LONG" ? entry - sl : sl - entry;
        const rewardDist = side === "LONG" ? tp - entry : entry - tp;
        if (riskDist > 0 && rewardDist > 0) {
          plannedRr = Number((rewardDist / riskDist).toFixed(2));
        }
      } else {
        plannedRr = null;
      }
    }

    const resolvedBatchGrade =
      item.grade ||
      computeAutoTradeGrade({
        realizedPnl: pnl,
        grossPnl: grossPnlVal,
        fees,
        riskAmount,
        plannedRr,
        realizedR: rMultiple,
        riskReward: parseNum(item.riskReward),
        stopLoss: sl,
        target: tp,
        followedPlan: item.followedPlan !== false,
        brokenRulesCount: Array.isArray(item.brokenRuleIds) ? item.brokenRuleIds.length : 0,
        mistakesCount: Array.isArray(item.mistakes) ? item.mistakes.length : 0,
        emotion: item.emotion,
        entryPrice: entry,
        exitPrice: exit,
        size: qty,
        multiplier: mult,
        marketType: resolvedAsset,
        tradeMode: isBinaryItem ? "BINARY" : "NORMAL",
        payoutPercent: parseNum(item.payoutPercent ?? item.tradeMetadata?.payoutPercent),
      });

    const rawEntryTime = item.entryTime ? new Date(item.entryTime) : (item.openedAt ? new Date(item.openedAt) : new Date());
    const entryTime = Number.isNaN(rawEntryTime.getTime()) ? new Date() : rawEntryTime;
    const rawExitTime = item.exitTime ? new Date(item.exitTime) : (item.closedAt ? new Date(item.closedAt) : null);
    const exitTime = rawExitTime && !Number.isNaN(rawExitTime.getTime()) ? rawExitTime : (exit !== null ? entryTime : null);
    const holdMinutes = (entryTime && exitTime) ? Math.max(0, Math.round((exitTime.getTime() - entryTime.getTime()) / 60000)) : null;

    // Resolve Account strictly based on user's selected account
    const direct = userAccounts.find((a) => a.id === item.accountId);
    let targetAcc = primaryAcc;
    let targetCat: "profile_1" | "profile_2" | "profile_3" = "profile_1";

    if (direct) {
      targetAcc = direct;
      const dIdx = userAccounts.indexOf(direct);
      targetCat = dIdx === 1 ? "profile_2" : dIdx === 2 ? "profile_3" : "profile_1";
    } else {
      const rawTarget = String(item.accountId || item.accountCategory || "profile_1").toLowerCase();
      if (rawTarget === "profile_2" || rawTarget === "secondary") {
        targetAcc = secondaryAcc;
        targetCat = "profile_2";
      } else if (rawTarget === "profile_3" || rawTarget === "additional" || rawTarget === "other") {
        targetAcc = additionalAcc;
        targetCat = "profile_3";
      } else {
        targetAcc = primaryAcc;
        targetCat = "profile_1";
      }
    }

    const setupClean = item.setup ? String(item.setup).trim().slice(0, 100) : "";
    const setupId = setupClean ? setupMap.get(setupClean.toLowerCase()) || null : null;
    const resolvedBrokerTradeId = (item.brokerTradeId || item.tradeMetadata?.brokerTradeId || null)
      ? String(item.brokerTradeId || item.tradeMetadata?.brokerTradeId).slice(0, 100)
      : null;

    // Fast synchronous integrity check (0.01ms offline math/polarity)
    const integrityCheck = verifyTradeIntegrity({
      symbol: sym,
      side,
      assetClass: resolvedAsset,
      entryPrice: entry,
      exitPrice: exit,
      size: qty,
      multiplier: mult,
      fees,
      realizedPnl: pnl,
      entryTime,
      exitTime,
      openedAt: entryTime,
      brokerTradeId: resolvedBrokerTradeId,
      brokerName: item.brokerName || null,
      source: item.source || "csv_import",
    });

    const batchEntryKeyRaw = entryTime.toISOString().slice(0, 10);
    const batchEntryKey = batchEntryKeyRaw > todayKeyBatch ? todayKeyBatch : batchEntryKeyRaw;
    const batchUsdInrRate =
      Number(item.tradeMetadata?.usdInrRate || item.tradeMetadata?.fxRate) ||
      fxByDate.get(batchEntryKey) ||
      historicalFxCache.get(batchEntryKey) ||
      95.0;
    const batchOrigCurrency =
      String(item.currency || user.defaultCurrency || "INR").toUpperCase() === "INR" ? "INR" : "USD";
    const batchPnlInUsd =
      pnl === null
        ? null
        : batchOrigCurrency === "USD"
        ? pnl
        : Number((pnl / batchUsdInrRate).toFixed(2));
    const batchPnlInInr =
      pnl === null
        ? null
        : batchOrigCurrency === "INR"
        ? pnl
        : Number((pnl * batchUsdInrRate).toFixed(2));

    const safeRMultiple = clampDec(rMultiple, 99999999);
    const safePlannedRr = clampDec(plannedRr, 99999999);
    const safeRiskReward = clampDec(
      safePlannedRr !== null ? safePlannedRr : (parseNum(item.riskReward) ?? safeRMultiple),
      99999999
    );
    const safeTimeframe = (normalizeTimeframe(item.timeframe) || deriveTimeframeFromTiming(entryTime, exitTime, holdMinutes) || null);

    const safeSize = clampDec(qty, 999999999, 8) ?? 1;
    const safeEntry = clampDec(entry, 999999999, 8) ?? 0;
    const safeExit = clampDec(exit, 999999999, 8);
    const safePnl = clampDec(pnl, 999999999999999, 2);
    const safeFees = clampDec(fees, 999999999999999, 2) ?? 0;
    const safeRiskAmount = clampDec(riskAmount, 999999999999999, 2);
    const safeHoldMinutes =
      typeof holdMinutes === "number" && Number.isFinite(holdMinutes)
        ? Math.max(0, Math.min(2000000000, Math.round(holdMinutes)))
        : null;

    preparedTrades.push({
      id: crypto.randomUUID(),
      userId: user.id,
      accountId: targetAcc.id,
      symbol: sym,
      side,
      assetClass: resolvedAsset,
      currency: String(item.currency || user.defaultCurrency || "INR").slice(0, 10),
      status: String(item.status || "CLOSED").slice(0, 20),
      size: safeSize,
      entryPrice: safeEntry,
      exitPrice: safeExit,
      realizedPnl: safePnl,
      pnl: safePnl,
      fees: safeFees,
      stopLoss: clampDec(sl, 999999999, 8),
      target: clampDec(tp, 999999999, 8),
      riskAmount: safeRiskAmount,
      riskReward: safeRiskReward,
      plannedRr: safePlannedRr,
      rMultiple: safeRMultiple,
      hasStop: sl !== null && sl > 0,
      hasTarget: tp !== null && tp > 0,
      timeframe: safeTimeframe ? String(safeTimeframe).slice(0, 50) : null,
      entryTime,
      exitTime,
      openedAt: entryTime,
      closedAt: exitTime,
      holdMinutes: safeHoldMinutes,
      setupId,
      setupLegacy: setupClean || null,
      emotion: item.emotion ? String(item.emotion).slice(0, 50) : null,
      grade: resolvedBatchGrade ? String(resolvedBatchGrade).slice(0, 10) : null,
      followedPlan: item.followedPlan !== false,
      brokenRuleIds: Array.isArray(item.brokenRuleIds) ? item.brokenRuleIds.filter((x: any) => typeof x === "string") : [],
      entryReason: item.entryReason || item.notes || null,
      exitReason: item.exitReason || null,
      lessonLearned: item.lessonLearned || null,
      source: String(item.source || "csv_import").slice(0, 20),
      sourceTradeId: resolvedBrokerTradeId,
      checklistSubmittedAt: new Date(),
      checklistRuleVersion: 2,
      isRetrospectiveReview: String(item.source || "csv_import").toLowerCase().includes("csv"),
      multiplier: mult,
      brokerTradeId: resolvedBrokerTradeId,
      brokerName: item.brokerName ? String(item.brokerName).slice(0, 50) : null,
      screenshotUrl: item.screenshotUrl || null,
      mistakes: Array.isArray(item.mistakes) ? item.mistakes.filter((x: any) => typeof x === "string") : [],
      psychology: item.psychology || null,
      tradeMetadata: {
        ...(item.tradeMetadata || {}),
        accountCategory: targetCat,
        accountId: targetCat,
        accountName: targetAcc.name,
        usdInrRate: batchUsdInrRate,
        pnlInUsd: batchPnlInUsd,
        pnlInInr: batchPnlInInr,
        brokerTradeId: resolvedBrokerTradeId,
        brokerName: item.brokerName || null,
        integrityCheck,
        verificationStatus: integrityCheck.status,
        ...(grossPnlVal !== null ? { grossPnl: grossPnlVal } : {}),
        ...(plannedRewardVal !== null ? { plannedReward: plannedRewardVal } : {}),
      },
    });
  }

  if (preparedTrades.length === 0) {
    return {
      count: 0,
      trades: [],
      skippedDuplicates: skippedDuplicatesCount,
    };
  }

  // 4. Fast Chunked Bulk Insertion (smaller chunks avoid PgTransaction/PgBouncer socket drops)
  // Fallback to createMany (single non-transactional INSERT) if createManyAndReturn hits a transaction error.
  const CHUNK_SIZE = 25;
  const createdRecords: any[] = [];

  for (let i = 0; i < preparedTrades.length; i += CHUNK_SIZE) {
    const chunk = preparedTrades.slice(i, i + CHUNK_SIZE);
    try {
      const result = await withPrismaRetry(
        () =>
          prisma.trade.createManyAndReturn({
            data: chunk,
          }),
        1
      );
      createdRecords.push(...result);
    } catch (chunkErr) {
      await withPrismaRetry(
        () =>
          prisma.trade.createMany({
            data: chunk,
            skipDuplicates: true,
          }),
        2
      );
      const inserted = await prisma.trade.findMany({
        where: { id: { in: chunk.map((c) => c.id) } },
      });
      createdRecords.push(...inserted);
    }
  }

  return {
    count: createdRecords.length,
    trades: createdRecords,
    skippedDuplicates: skippedDuplicatesCount,
  };
}

/**
 * Asynchronously backfills exact trade-date historical USD/INR rates into
 * `tradeMetadata` after `POST /api/trades` has already responded to the client.
 */
async function backfillHistoricalFxForTrades(trades: any[]): Promise<void> {
  if (!Array.isArray(trades) || trades.length === 0) return;

  const todayKey = new Date().toISOString().slice(0, 10);
  const tradesNeedingBackfill = trades.filter((t) => {
    const rawD = t.entryTime || t.openedAt;
    if (!rawD) return false;
    const d = new Date(rawD);
    if (Number.isNaN(d.getTime())) return false;
    const dateKey = d.toISOString().slice(0, 10);
    return dateKey < todayKey;
  });

  if (tradesNeedingBackfill.length === 0) return;

  const uniqueDates = Array.from(
    new Set(tradesNeedingBackfill.map((t) => new Date(t.entryTime || t.openedAt).toISOString().slice(0, 10)))
  );
  const fxByDate = new Map<string, number>();
  const FX_CONCURRENCY = 5;
  for (let i = 0; i < uniqueDates.length; i += FX_CONCURRENCY) {
    const slice = uniqueDates.slice(i, i + FX_CONCURRENCY);
    const rates = await Promise.all(slice.map((dk) => getHistoricalUsdInrRate(dk)));
    slice.forEach((dk, idx) => fxByDate.set(dk, rates[idx]));
  }

  const DB_CONCURRENCY = 2;
  for (let i = 0; i < tradesNeedingBackfill.length; i += DB_CONCURRENCY) {
    const slice = tradesNeedingBackfill.slice(i, i + DB_CONCURRENCY);
    await Promise.all(
      slice.map(async (t) => {
        const dateKey = new Date(t.entryTime || t.openedAt).toISOString().slice(0, 10);
        const histRate = fxByDate.get(dateKey);
        if (!histRate || histRate <= 0) return;

        const meta = (t.tradeMetadata && typeof t.tradeMetadata === "object" ? t.tradeMetadata : {}) as Record<string, any>;
        if (Number(meta.usdInrRate) === histRate) return;

        const pnlVal = t.realizedPnl !== null && t.realizedPnl !== undefined ? Number(t.realizedPnl) : null;
        const curr = String(t.currency || "INR").toUpperCase();
        const pnlInUsd =
          pnlVal === null ? null : curr === "USD" ? pnlVal : Number((pnlVal / histRate).toFixed(2));
        const pnlInInr =
          pnlVal === null ? null : curr === "INR" ? pnlVal : Number((pnlVal * histRate).toFixed(2));

        await withPrismaRetry(() =>
          prisma.trade.update({
            where: { id: t.id },
            data: {
              tradeMetadata: {
                ...meta,
                usdInrRate: histRate,
                pnlInUsd,
                pnlInInr,
              },
            },
          })
        ).catch(() => {});
      })
    );
  }
}

export async function POST(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const json = await req.json();

    // High-performance batch submission (e.g. from multi-trade CSV import)
    if (json.batch === true && Array.isArray(json.trades)) {
      const userTier = String((user as any).tier || ((user as any).isPro ? "pro" : "basic")).toLowerCase();
      if (userTier !== "pro" && userTier !== "premium" && !(user as any).isPro) {
        return NextResponse.json(
          { error: "CSV trade import is available on Pro and Premium plans.", upgradeRequired: true },
          { status: 403 }
        );
      }

      const batchResult = await processBatchTrades(user, json.trades);

      // Backfill historical per-date FX rates asynchronously in the background after 201 response
      waitUntil(
        backfillHistoricalFxForTrades(batchResult.trades)
          .then(() => {
            clearLeaderboardApiCache();
            clearDisciplineApiCache();
          })
          .catch(() => {})
      );

      // Enqueue async job to recompute insights once in background
      waitUntil(
        fetch(`${req.nextUrl.origin}/api/jobs/recompute-insights`, {
          method: 'POST',
          body: JSON.stringify({ userId: user.id }),
          headers: { 'Content-Type': 'application/json' }
        }).catch(() => {})
      );

      // Update leaderboard standing and clear API cache in background
      waitUntil(recomputeUserLeaderboard(user.id).catch(() => {}));
      clearLeaderboardApiCache();
      clearDisciplineApiCache();

      return NextResponse.json({
        success: true,
        count: batchResult.count,
        trades: batchResult.trades,
        skippedDuplicates: batchResult.skippedDuplicates,
      }, { status: 201 });
    }

    // Single trade submission
    const userAccounts = await prisma.account.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "asc" },
    });

    try {
      const result = await processAndCreateTrade(user, json, userAccounts);

      // Update leaderboard standing and clear API cache in background
      waitUntil(recomputeUserLeaderboard(user.id).catch(() => {}));
      clearLeaderboardApiCache();
      clearDisciplineApiCache();

      // Enqueue async job
      waitUntil(
        fetch(`${req.nextUrl.origin}/api/jobs/recompute-insights`, {
          method: 'POST',
          body: JSON.stringify({ userId: user.id }),
          headers: { 'Content-Type': 'application/json' }
        }).catch(console.error)
      );

      return NextResponse.json({ ...result, trade: result }, { status: 201 });
    } catch (createErr: any) {
      if (createErr.status === 403 || createErr.message?.includes("Account slot not permitted") || createErr.message?.includes("subscription tier")) {
        return NextResponse.json({ error: createErr.message || "Account slot not permitted for current subscription tier" }, { status: 403 });
      }
      if (createErr.message && createErr.message.includes("Duplicate trade detected")) {
        return NextResponse.json({ error: createErr.message }, { status: 409 });
      }
      return NextResponse.json({ error: createErr.message || "Failed to create trade" }, { status: 400 });
    }
  } catch (error: any) {
    console.error(error);
    return NextResponse.json({ error: "Internal Server Error", details: error.message || String(error) }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    let tradeIds: string[] = [];

    // Support JSON body ({ tradeIds: [...] } or { ids: [...] } or { id: "..." })
    try {
      const body = await req.json();
      if (Array.isArray(body?.tradeIds)) {
        tradeIds = body.tradeIds;
      } else if (Array.isArray(body?.ids)) {
        tradeIds = body.ids;
      } else if (typeof body?.id === "string") {
        tradeIds = [body.id];
      }
    } catch {
      // Fallback: check query parameters (?ids=... or ?id=...)
      const url = new URL(req.url);
      const queryIds = url.searchParams.get("ids") || url.searchParams.get("tradeIds");
      const singleId = url.searchParams.get("id");
      if (queryIds) {
        tradeIds = queryIds.split(",").map((s) => s.trim());
      } else if (singleId) {
        tradeIds = [singleId.trim()];
      }
    }

    if (!tradeIds || tradeIds.length === 0) {
      return NextResponse.json({ error: "No trade IDs provided for deletion" }, { status: 400 });
    }

    // Sanitize trade IDs (limit to 1000 per batch request to ensure safe execution)
    const validIds = tradeIds
      .filter((id) => typeof id === "string" && id.trim().length > 0 && !id.startsWith("temp-"))
      .slice(0, 1000);

    if (validIds.length === 0) {
      return NextResponse.json({ error: "No valid database trade IDs provided" }, { status: 400 });
    }

    // Verify ownership & read-only account guard: only delete trades in permitted accounts
    const [existingTrades, userAccounts] = await Promise.all([
      prisma.trade.findMany({
        where: {
          id: { in: validIds },
          userId: user.id,
        },
        select: { id: true, accountId: true, tradeMetadata: true },
      }),
      prisma.account.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "asc" },
        select: { id: true },
      }),
    ]);

    const accountLimit = getAccountLimitForTier((user as any).tier);
    const hasReadOnlyTrade = existingTrades.some((t) => {
      const idx = t.accountId ? userAccounts.findIndex((a) => a.id === t.accountId) : -1;
      const slot = idx >= 0
        ? idx + 1
        : getSlotNumberForAccountId((t.tradeMetadata as any)?.accountCategory || (t.tradeMetadata as any)?.accountId);
      return slot > accountLimit;
    });

    if (hasReadOnlyTrade) {
      return NextResponse.json(
        { error: "This account is read-only on your current plan. Upgrade to delete trades from it." },
        { status: 403 }
      );
    }

    const authorizedIds = existingTrades.map((t) => t.id);

    if (authorizedIds.length === 0) {
      return NextResponse.json(
        { success: true, message: "No matching trades found for deletion", count: 0, deletedIds: [] },
        { status: 200 }
      );
    }

    // Clean up dependent child records first to ensure referential integrity across all database setups
    await prisma.$transaction([
      prisma.execution.deleteMany({ where: { tradeId: { in: authorizedIds } } }),
      prisma.tradeTag.deleteMany({ where: { tradeId: { in: authorizedIds } } }),
      prisma.tradeMistake.deleteMany({ where: { tradeId: { in: authorizedIds } } }),
      prisma.trade.deleteMany({
        where: {
          id: { in: authorizedIds },
          userId: user.id,
        },
      }),
    ]);

    // Immediately clear API cache and recompute user leaderboard standing in background
    clearLeaderboardApiCache();
    clearDisciplineApiCache();
    recomputeUserLeaderboard(user.id).catch((err) => {
      console.error("Leaderboard recomputation error after batch delete:", err);
    });

    // Enqueue background async job to recompute user statistics/insights
    fetch(`${req.nextUrl.origin}/api/jobs/recompute-insights`, {
      method: "POST",
      body: JSON.stringify({ userId: user.id }),
      headers: { "Content-Type": "application/json" },
    }).catch(() => {});

    return NextResponse.json({
      success: true,
      message: `Successfully deleted ${authorizedIds.length} trade(s)`,
      count: authorizedIds.length,
      deletedIds: authorizedIds,
    });
  } catch (error: any) {
    console.error("Batch trade delete error:", error);
    return NextResponse.json(
      { error: "Internal Server Error", details: error.message || String(error) },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const { tradeIds, targetAccount, targetAccountId } = body;
    const target = targetAccount || targetAccountId;

    if (!Array.isArray(tradeIds) || tradeIds.length === 0 || !target) {
      return NextResponse.json({ error: "Trade IDs and target account are required" }, { status: 400 });
    }

    const validIds = tradeIds
      .filter((id) => typeof id === "string" && !id.startsWith("temp-"))
      .slice(0, 1000);

    if (validIds.length === 0) {
      return NextResponse.json({ success: true, count: 0, updatedIds: [] });
    }

    const userAccounts = await prisma.account.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "asc" },
    });

    const isPremium = user.tier === "premium";
    const isPro = user.tier === "pro" || Boolean(user.isPro);
    const accountLimit = isPremium ? 3 : isPro ? 2 : 1;

    let targetSlot = 1;
    if (typeof target === "number") targetSlot = target;
    else if (typeof target === "string") {
      if (target.includes("3") || target.toLowerCase().includes("additional") || target.toLowerCase() === "profile_3") {
        targetSlot = 3;
      } else if (target.includes("2") || target.toLowerCase().includes("secondary") || target.toLowerCase() === "profile_2") {
        targetSlot = 2;
      }
    }

    const direct = userAccounts.find((a) => a.id === target);
    if (direct) {
      const idx = userAccounts.findIndex((a) => a.id === direct.id);
      targetSlot = idx + 1;
    }

    if (targetSlot > accountLimit) {
      return NextResponse.json(
        { error: "Target account not permitted for current subscription tier" },
        { status: 403 }
      );
    }

    const rawTarget = String(target).toLowerCase();
    let targetDbAccountId = userAccounts[0]?.id;
    let targetCategory = "profile_1";
    let targetAccountName = userAccounts[0]?.name || "Primary Account";

    if (direct) {
      targetDbAccountId = direct.id;
      const idx = userAccounts.findIndex((a) => a.id === direct.id);
      targetCategory = idx === 1 ? "profile_2" : idx === 2 ? "profile_3" : "profile_1";
      targetAccountName = direct.name;
    } else if (rawTarget === "profile_2" || rawTarget === "secondary") {
      targetCategory = "profile_2";
      if (userAccounts[1]) {
        targetDbAccountId = userAccounts[1].id;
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
        targetDbAccountId = created.id;
        targetAccountName = created.name;
      }
    } else if (rawTarget === "profile_3" || rawTarget === "additional" || rawTarget === "other") {
      targetCategory = "profile_3";
      if (userAccounts[2]) {
        targetDbAccountId = userAccounts[2].id;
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
        targetDbAccountId = created.id;
        targetAccountName = created.name;
      }
    } else {
      targetCategory = "profile_1";
      if (userAccounts[0]) {
        targetDbAccountId = userAccounts[0].id;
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
        targetDbAccountId = created.id;
        targetAccountName = created.name;
      }
    }

    // Verify ownership and fetch existing trades to merge metadata
    const existingTrades = await prisma.trade.findMany({
      where: {
        id: { in: validIds },
        userId: user.id,
      },
      select: { id: true, tradeMetadata: true },
    });

    const authorizedIds = existingTrades.map((t) => t.id);

    if (authorizedIds.length === 0) {
      return NextResponse.json({ error: "No matching trades found" }, { status: 404 });
    }

    // Update accountId and tradeMetadata for authorized trades
    await prisma.$transaction(
      existingTrades.map((t) => {
        const existingMeta = typeof t.tradeMetadata === "object" && t.tradeMetadata !== null ? (t.tradeMetadata as any) : {};
        const updatedMeta = {
          ...existingMeta,
          accountCategory: targetCategory,
          accountId: targetCategory,
          accountName: targetAccountName,
        };
        return prisma.trade.update({
          where: { id: t.id },
          data: {
            accountId: targetDbAccountId,
            tradeMetadata: updatedMeta,
            syncedAt: new Date(),
          },
        });
      })
    );

    await recomputeUserLeaderboard(user.id);
    clearLeaderboardApiCache();
    clearDisciplineApiCache();

    return NextResponse.json({
      success: true,
      count: authorizedIds.length,
      updatedIds: authorizedIds,
      targetCategory,
      targetAccountName,
    });
  } catch (error: any) {
    console.error("Batch move account error:", error);
    return NextResponse.json(
      { error: "Internal Server Error", details: error.message || String(error) },
      { status: 500 }
    );
  }
}
