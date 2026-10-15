import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { getUser } from "@/lib/auth";
import { z } from "zod";

const prisma = new PrismaClient();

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
  entryReason: z.string().optional().nullable(),
  exitReason: z.string().optional().nullable(),
  lessonLearned: z.string().optional().nullable(),
  psychology: z.any().optional().nullable(),
  
  accountId: z.string().optional().nullable(),
  tradeMetadata: z.any().optional().nullable(),
  status: z.string().optional().nullable().default("CLOSED"),
  source: z.string().optional().nullable().default("manual")
});

export async function GET(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const trades = await prisma.trade.findMany({
    where: { userId: user.id },
    orderBy: { openedAt: 'desc' },
  });

  return NextResponse.json(trades);
}

export async function POST(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const json = await req.json();
    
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
      return NextResponse.json({ error: "Invalid data", details: parsed.error.format() }, { status: 400 });
    }

    const data = parsed.data;

    let targetAccountId = data.accountId;
    if (!targetAccountId) {
      const account = await prisma.account.findFirst({ where: { userId: user.id } });
      if (account) targetAccountId = account.id;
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
    
    let rMultiple = data.riskReward ?? null;
    if (pnl !== null && riskAmount !== null && riskAmount > 0 && rMultiple === null) {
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
        riskReward: rMultiple || null, // storing achieved RR in riskReward if needed, or leave it
        timeframe: data.timeframe,
        setupLegacy: data.setup ?? null,
        setupId: setupId,
        tradeMetadata: data.tradeMetadata || {},
        entryReason: data.entryReason ?? null,
        exitReason: data.exitReason ?? null,
        lessonLearned: data.lessonLearned ?? null,
        psychology: data.psychology,
        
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
        currency: user.defaultCurrency || 'USD',
      }
    });

    // Enqueue async job
    fetch(`${req.nextUrl.origin}/api/jobs/recompute-insights`, {
      method: 'POST',
      body: JSON.stringify({ userId: user.id }),
      headers: { 'Content-Type': 'application/json' }
    }).catch(console.error);

    return NextResponse.json(trade, { status: 201 });
  } catch (error: any) {
    console.error(error);
    return NextResponse.json({ error: "Internal Server Error", details: error.message || String(error) }, { status: 500 });
  }
}
