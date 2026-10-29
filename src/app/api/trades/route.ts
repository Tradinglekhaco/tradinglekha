import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { verifyTradeIntegrity, verifyTradeIntegrityAsync } from "@/lib/verification/integrity-service";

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

  // Fast ETag check: query trade count, latest creation, and latest sync/update in parallel (<2ms)
  const [tradeCount, latestCreated, latestSynced] = await Promise.all([
    prisma.trade.count({ where: { userId: user.id } }),
    prisma.trade.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      select: { createdAt: true },
    }),
    prisma.trade.findFirst({
      where: { userId: user.id, syncedAt: { not: null } },
      orderBy: { syncedAt: "desc" },
      select: { syncedAt: true },
    }),
  ]);

  const createdTime = latestCreated?.createdAt ? latestCreated.createdAt.getTime() : 0;
  const syncedTime = latestSynced?.syncedAt ? latestSynced.syncedAt.getTime() : 0;
  const etag = `W/"trades_${user.id}_${tradeCount}_${createdTime}_${syncedTime}"`;

  const ifNoneMatch = req.headers.get("if-none-match");
  if (ifNoneMatch && ifNoneMatch === etag) {
    return new NextResponse(null, {
      status: 304,
      headers: {
        "ETag": etag,
        "Cache-Control": "private, no-cache, stale-while-revalidate=15",
      },
    });
  }

  const [trades, userAccounts] = await Promise.all([
    prisma.trade.findMany({
      where: { userId: user.id },
      include: {
        account: true,
        setup: true,
      },
      orderBy: { openedAt: "desc" },
    }),
    prisma.account.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  const mappedTrades = trades.map((t) => {
    let cat = "profile_1";
    const meta = (t.tradeMetadata && typeof t.tradeMetadata === "object" ? t.tradeMetadata : {}) as any;

    // 1. Check metadata
    if (meta.accountCategory) {
      const mc = String(meta.accountCategory).toLowerCase();
      if (mc === "profile_2" || mc === "secondary" || mc === "binary") cat = "profile_2";
      else if (mc === "profile_3" || mc === "additional" || mc === "other") cat = "profile_3";
      else cat = "profile_1";
    } else if (meta.accountId) {
      const ma = String(meta.accountId).toLowerCase();
      if (ma === "profile_2" || ma === "secondary" || ma === "binary") cat = "profile_2";
      else if (ma === "profile_3" || ma === "additional" || ma === "other") cat = "profile_3";
      else cat = "profile_1";
    }
    // 2. Check DB account matching
    else if (userAccounts[1] && t.accountId === userAccounts[1].id) {
      cat = "profile_2";
    } else if (userAccounts[2] && t.accountId === userAccounts[2].id) {
      cat = "profile_3";
    } else if (userAccounts[0] && t.accountId === userAccounts[0].id) {
      cat = "profile_1";
    }
    // 3. Fallback to asset class / account name indicators
    else if (t.assetClass === "Binary" || (t.account && t.account.name.toLowerCase().includes("binary"))) {
      cat = "profile_2";
    } else if (t.account && (t.account.name.toLowerCase().includes("gold") || t.account.name.toLowerCase().includes("additional") || t.account.name.toLowerCase().includes("commodity"))) {
      cat = "profile_3";
    }

    return {
      ...t,
      accountCategory: cat,
      accountCategorySlot: cat,
      accountName: t.account?.name || (cat === "profile_2" ? "Secondary Account" : cat === "profile_3" ? "Additional Account" : "Primary Account"),
    };
  });

  return NextResponse.json(mappedTrades, {
    headers: {
      "ETag": etag,
      "Cache-Control": "private, no-cache, no-transform, stale-while-revalidate=15",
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

  if (rawLower === "profile_2" || rawLower === "secondary" || rawLower === "binary" || data.assetClass === "Binary") {
    targetCategory = "profile_2";
  } else if (rawLower === "profile_3" || rawLower === "additional" || rawLower === "other") {
    targetCategory = "profile_3";
  } else {
    targetCategory = "profile_1";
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
  let pnl = null;
  if (exit !== null) {
    if (data.side === 'LONG') {
      pnl = (exit - entry) * qty * mult - fees;
    } else {
      pnl = (entry - exit) * qty * mult - fees;
    }
  }
  
  // If Binary Options, override PnL
  if (data.assetClass === 'Binary') {
    const stake = data.size || 0;
    const payout = parseNum(data.tradeMetadata?.payoutPercent) || 0;
    const result = data.tradeMetadata?.result;
    if (result === 'Win' || result === 'ITM') {
      pnl = stake * (payout / 100);
    } else {
      pnl = -stake;
    }
  }

  let riskAmount = data.riskAmount ?? null;
  if (sl !== null && riskAmount === null) {
    riskAmount = Math.abs(entry - sl) * qty * mult;
  }
  
  let rMultiple = null;
  if (pnl !== null && riskAmount !== null && riskAmount > 0) {
    rMultiple = pnl / riskAmount;
  }
  
  let plannedRr = null;
  if (tp !== null && sl !== null && entry !== sl) {
    plannedRr = Math.abs(tp - entry) / Math.abs(entry - sl);
  }
  
  const hasStop = sl !== null;
  const hasTarget = tp !== null;
  
  const entryTime = data.entryTime ? new Date(data.entryTime) : (json.openedAt ? new Date(json.openedAt) : new Date());
  const exitTime = data.exitTime ? new Date(data.exitTime) : (json.closedAt ? new Date(json.closedAt) : (exit !== null ? new Date() : null));
  
  let holdMinutes = null;
  if (entryTime && exitTime) {
    holdMinutes = Math.round((exitTime.getTime() - entryTime.getTime()) / 60000);
  }
  
  // Find prev trade result
  const prevTrade = await prisma.trade.findFirst({
    where: {
      userId: user.id,
      closedAt: { not: null },
      openedAt: { lt: entryTime }
    },
    orderBy: { openedAt: 'desc' }
  });
  
  let prevTradeResult = null;
  if (prevTrade && prevTrade.realizedPnl !== null) {
    prevTradeResult = Number(prevTrade.realizedPnl) >= 0 ? 'win' : 'loss';
  }

  // Deduplication check
  const allowDuplicate =
    json.allowDuplicate === true ||
    (data as any).allowDuplicate === true ||
    data.source === "csv_import" ||
    data.source === "csv" ||
    json.batch === true;
  const windowStart = new Date(entryTime.getTime() - 3 * 60 * 1000);
  const windowEnd = new Date(entryTime.getTime() + 3 * 60 * 1000);

  const existingCandidates = await prisma.trade.findMany({
    where: {
      userId: user.id,
      symbol: { equals: data.symbol, mode: 'insensitive' },
      side: data.side,
      openedAt: { gte: windowStart, lte: windowEnd },
    },
  });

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
    if (duplicateTrade.accountId === targetAccountId && !allowDuplicate) {
      throw new Error(`Duplicate trade detected: ${data.symbol} (${data.side}) was already logged at this time.`);
    } else if (duplicateTrade.accountId !== targetAccountId) {
      isCopiedTrade = true;
      copiedFromTradeId = duplicateTrade.id;
    }
  }

  // Check if target account has an active connected broker
  const connectedBroker = await prisma.brokerConnection.findFirst({
    where: {
      userId: user.id,
      accountId: targetAccountId,
      status: "CONNECTED",
    },
  });

  const isDirectBroker =
    Boolean(data.source?.startsWith("broker_")) ||
    Boolean(json.brokerTradeId) ||
    Boolean((data.tradeMetadata as any)?.brokerTradeId);

  const integrityCheck = await verifyTradeIntegrityAsync({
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

  const trade = await prisma.trade.create({
    data: {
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
      riskReward: plannedRr ? Number(plannedRr.toFixed(2)) : (data.riskReward && data.riskReward > 0 ? data.riskReward : null),
      timeframe: data.timeframe,
      screenshotUrl: data.screenshotUrl || json.screenshotUrl || null,
      setupLegacy: data.setup ?? null,
      setupId: setupId,
      tradeMetadata: {
        ...(data.tradeMetadata || {}),
        accountCategory: targetCategory,
        accountId: targetCategory,
        accountName: targetAccountName,
        integrityCheck,
        verificationStatus: integrityCheck.status,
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
      hasStop: hasStop,
      hasTarget: hasTarget,
      holdMinutes: holdMinutes,
      prevTradeResult: prevTradeResult,
      source: data.source ?? "manual",
      multiplier: mult,
      fees: fees,
      emotion: data.emotion ?? null,
      followedPlan: data.followedPlan ?? null,
      brokenRuleIds: data.brokenRuleIds || [],
      entryTime: entryTime,
      exitTime: exitTime,
      openedAt: entryTime,
      closedAt: exitTime,
      status: data.status ?? "CLOSED",
      assetClass: data.assetClass,
      currency: data.currency || json.currency || user.defaultCurrency || 'USD',
    }
  });

  return {
    ...trade,
    accountCategory: targetCategory,
    accountName: targetAccountName,
  };
}

export async function POST(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const json = await req.json();

    // Check for batch submission (e.g. from multi-trade CSV import)
    if (json.batch === true && Array.isArray(json.trades)) {
      const userAccounts = await prisma.account.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "asc" },
      });

      const createdTrades: any[] = [];
      const errors: string[] = [];

      for (const item of json.trades) {
        try {
          const res = await processAndCreateTrade(
            user,
            { ...item, batch: true, allowDuplicate: true },
            userAccounts
          );
          createdTrades.push(res);
        } catch (err: any) {
          console.warn("Batch trade item error:", err.message);
          errors.push(err.message || String(err));
        }
      }

      // Enqueue async job to recompute insights once
      fetch(`${req.nextUrl.origin}/api/jobs/recompute-insights`, {
        method: 'POST',
        body: JSON.stringify({ userId: user.id }),
        headers: { 'Content-Type': 'application/json' }
      }).catch(console.error);

      return NextResponse.json({
        success: true,
        count: createdTrades.length,
        trades: createdTrades,
        errors: errors.length > 0 ? errors : undefined,
      }, { status: 201 });
    }

    // Single trade submission
    const userAccounts = await prisma.account.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "asc" },
    });

    try {
      const result = await processAndCreateTrade(user, json, userAccounts);

      // Enqueue async job
      fetch(`${req.nextUrl.origin}/api/jobs/recompute-insights`, {
        method: 'POST',
        body: JSON.stringify({ userId: user.id }),
        headers: { 'Content-Type': 'application/json' }
      }).catch(console.error);

      return NextResponse.json(result, { status: 201 });
    } catch (createErr: any) {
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
