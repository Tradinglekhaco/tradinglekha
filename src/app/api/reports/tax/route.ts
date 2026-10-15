import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { getUser } from "@/lib/auth";

const prisma = new PrismaClient();

export async function GET(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const yearStr = url.searchParams.get("year");
  
  if (!yearStr) {
    return NextResponse.json({ error: "Financial year required" }, { status: 400 });
  }

  const year = parseInt(yearStr);
  const startDate = new Date(`${year}-04-01T00:00:00Z`);
  const endDate = new Date(`${year + 1}-03-31T23:59:59Z`);

  try {
    const trades = await prisma.trade.findMany({
      where: {
        userId: user.id,
        closedAt: {
          gte: startDate,
          lte: endDate,
        },
        status: "CLOSED"
      }
    });

    let grossProfit = 0;
    let grossLoss = 0;
    let totalFees = 0;
    let turnover = 0;

    trades.forEach(trade => {
      const pnl = trade.realizedPnl ? parseFloat(trade.realizedPnl.toString()) : 0;
      const fees = trade.fees ? parseFloat(trade.fees.toString()) : 0;

      if (pnl > 0) grossProfit += pnl;
      if (pnl < 0) grossLoss += Math.abs(pnl);
      
      totalFees += fees;
      
      // Basic turnover calculation (Sum of absolute PnL for F&O, typically)
      turnover += Math.abs(pnl); 
    });

    const netPnl = grossProfit - grossLoss - totalFees;

    const report = {
      financialYear: `${year}-${year+1}`,
      totalTrades: trades.length,
      grossProfit,
      grossLoss,
      totalFees,
      netPnl,
      turnover
    };

    return NextResponse.json(report);
  } catch (error) {
    console.error("Tax report error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
