import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { getUser } from "@/lib/auth";

const prisma = new PrismaClient();

// Force recompile 1
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const resolvedParams = await params;
  const { id } = resolvedParams;

  try {
    const body = await req.json();
    const trade = await prisma.trade.findUnique({ where: { id } });

    if (!trade || trade.userId !== user.id) {
      return NextResponse.json({ error: "Trade not found" }, { status: 404 });
    }

    const parseNum = (val: any) => (val === null || val === undefined || val === '') ? null : parseFloat(val);

    const updatedTrade = await prisma.trade.update({
      where: { id },
      data: {
        symbol: body.symbol ?? trade.symbol,
        side: body.side ?? trade.side,
        entryPrice: body.entryPrice !== undefined ? parseNum(body.entryPrice) : trade.entryPrice,
        exitPrice: body.exitPrice !== undefined ? parseNum(body.exitPrice) : trade.exitPrice,
        size: body.size !== undefined ? parseNum(body.size) : trade.size,
        stopLoss: body.stopLoss !== undefined ? parseNum(body.stopLoss) : trade.stopLoss,
        target: body.target !== undefined ? parseNum(body.target) : trade.target,
        riskAmount: body.riskAmount !== undefined ? parseNum(body.riskAmount) : trade.riskAmount,
        riskReward: body.riskReward !== undefined ? parseNum(body.riskReward) : trade.riskReward,
        timeframe: body.timeframe ?? trade.timeframe,
        setupLegacy: body.setup ?? trade.setupLegacy,
        tradeMetadata: body.tradeMetadata ?? trade.tradeMetadata,
        entryReason: body.entryReason ?? trade.entryReason,
        exitReason: body.exitReason ?? trade.exitReason,
        lessonLearned: body.lessonLearned ?? trade.lessonLearned,
        psychology: body.psychology ?? trade.psychology,
        assetClass: body.assetClass ?? trade.assetClass,
        realizedPnl: body.realizedPnl !== undefined ? parseNum(body.realizedPnl) : trade.realizedPnl,
      }
    });

    return NextResponse.json(updatedTrade);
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

  try {
    const trade = await prisma.trade.findUnique({ where: { id } });

    if (!trade || trade.userId !== user.id) {
      return NextResponse.json({ error: "Trade not found" }, { status: 404 });
    }

    await prisma.trade.delete({ where: { id } });

    return NextResponse.json({ message: "Trade deleted successfully" });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
