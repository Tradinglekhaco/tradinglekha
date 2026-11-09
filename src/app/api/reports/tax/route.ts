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
  const startDate = new Date(`${year}-04-01T00:00:00.000Z`);
  const endDate = new Date(`${year + 1}-03-31T23:59:59.999Z`);

  try {
    const trades = await prisma.trade.findMany({
      where: {
        userId: user.id,
        OR: [
          { closedAt: { gte: startDate, lte: endDate } },
          { exitTime: { gte: startDate, lte: endDate } },
          { AND: [{ closedAt: null }, { exitTime: null }, { createdAt: { gte: startDate, lte: endDate } }] }
        ]
      },
      orderBy: { createdAt: "asc" }
    });

    let grossProfit = 0;
    let grossLoss = 0;
    let totalFees = 0;
    let turnover = 0; // Section 43(5) Sum of absolute positive & negative differences

    let fnoTurnover = 0;
    let fnoProfit = 0;
    let fnoLoss = 0;
    let fnoCount = 0;

    let equityTurnover = 0;
    let equityProfit = 0;
    let equityLoss = 0;
    let equityCount = 0;

    const mappedTrades = trades.map((t) => {
      const pnl = t.realizedPnl ? parseFloat(t.realizedPnl.toString()) : 0;
      const fees = t.fees ? parseFloat(t.fees.toString()) : 0;
      const size = t.size ? parseFloat(t.size.toString()) : 0;
      const entryPrice = t.entryPrice ? parseFloat(t.entryPrice.toString()) : 0;
      const exitPrice = t.exitPrice ? parseFloat(t.exitPrice.toString()) : 0;
      const buyValue = (t.side === "LONG" ? entryPrice : exitPrice) * size;
      const sellValue = (t.side === "LONG" ? exitPrice : entryPrice) * size;
      const tradeTurnover = Math.abs(pnl);

      if (pnl > 0) grossProfit += pnl;
      if (pnl < 0) grossLoss += Math.abs(pnl);
      totalFees += fees;
      turnover += tradeTurnover;

      const isFno = t.assetClass === "F&O" || t.assetClass === "Binary" || t.symbol.includes("CE") || t.symbol.includes("PE");

      if (isFno) {
        fnoTurnover += tradeTurnover;
        if (pnl > 0) fnoProfit += pnl;
        if (pnl < 0) fnoLoss += Math.abs(pnl);
        fnoCount++;
      } else {
        equityTurnover += tradeTurnover;
        if (pnl > 0) equityProfit += pnl;
        if (pnl < 0) equityLoss += Math.abs(pnl);
        equityCount++;
      }

      return {
        id: t.id,
        date: t.exitTime ? t.exitTime.toISOString().split("T")[0] : (t.closedAt ? t.closedAt.toISOString().split("T")[0] : t.createdAt.toISOString().split("T")[0]),
        symbol: t.symbol,
        side: t.side,
        assetClass: t.assetClass,
        size,
        entryPrice,
        exitPrice,
        buyValue: Math.round(buyValue * 100) / 100,
        sellValue: Math.round(sellValue * 100) / 100,
        grossPnl: pnl,
        fees,
        netPnl: pnl - fees,
        turnover: tradeTurnover,
        taxClassification: isFno ? "Non-Speculative Business (Sec 43(5))" : "Speculative Business (Intraday)",
      };
    });

    const netPnl = grossProfit - grossLoss - totalFees;

    // Standard Indian Brokerage & Statutory Charges Decomposition Estimates
    const estimatedBrokerage = Math.round(totalFees * 0.45 * 100) / 100;
    const estimatedSTT = Math.round(totalFees * 0.35 * 100) / 100;
    const estimatedExchangeCharges = Math.round(totalFees * 0.08 * 100) / 100;
    const estimatedGST = Math.round((estimatedBrokerage + estimatedExchangeCharges) * 0.18 * 100) / 100;
    const estimatedStampDuty = Math.round(totalFees * 0.04 * 100) / 100;
    const estimatedSEBI = Math.max(0, Math.round((totalFees - estimatedBrokerage - estimatedSTT - estimatedExchangeCharges - estimatedGST - estimatedStampDuty) * 100) / 100);

    // Section 44AB Tax Audit Check (India: ₹10 Cr limit with >95% digital transactions, or loss declared when income < basic exemption limit)
    const taxAuditLimit = 100000000; // ₹10 Crore
    const isTaxAuditRequired = turnover > taxAuditLimit || (netPnl < 0 && turnover > 2000000);

    const report = {
      financialYear: `FY ${year}-${(year + 1).toString().slice(-2)}`,
      assessmentYear: `AY ${year + 1}-${(year + 2).toString().slice(-2)}`,
      period: `01 April ${year} to 31 March ${year + 1}`,
      taxJurisdiction: "Republic of India (Income Tax Act, 1961)",
      traderName: user.name || (user as any).fullName || "Registered Trader",
      traderEmail: user.email,
      totalTrades: trades.length,
      winningTrades: trades.filter((t) => Number(t.realizedPnl || 0) > 0).length,
      losingTrades: trades.filter((t) => Number(t.realizedPnl || 0) < 0).length,
      turnover: Math.round(turnover * 100) / 100,
      grossProfit: Math.round(grossProfit * 100) / 100,
      grossLoss: Math.round(grossLoss * 100) / 100,
      totalFees: Math.round(totalFees * 100) / 100,
      netPnl: Math.round(netPnl * 100) / 100,
      fnoSummary: {
        classification: "Non-Speculative Business Income (Sec 43(5))",
        tradeCount: fnoCount,
        turnover: Math.round(fnoTurnover * 100) / 100,
        grossProfit: Math.round(fnoProfit * 100) / 100,
        grossLoss: Math.round(fnoLoss * 100) / 100,
        netPnl: Math.round((fnoProfit - fnoLoss) * 100) / 100,
      },
      equitySummary: {
        classification: "Speculative Business Income (Intraday Equity)",
        tradeCount: equityCount,
        turnover: Math.round(equityTurnover * 100) / 100,
        grossProfit: Math.round(equityProfit * 100) / 100,
        grossLoss: Math.round(equityLoss * 100) / 100,
        netPnl: Math.round((equityProfit - equityLoss) * 100) / 100,
      },
      statutoryCharges: {
        brokerage: estimatedBrokerage,
        stt: estimatedSTT,
        exchangeCharges: estimatedExchangeCharges,
        gst: estimatedGST,
        stampDuty: estimatedStampDuty,
        sebiCharges: estimatedSEBI,
        total: Math.round(totalFees * 100) / 100,
      },
      taxCompliance: {
        governingLaw: "Income Tax Act, 1961 (Govt of India)",
        section43_5_Compliance: "Turnover calculated as absolute sum of positive and negative PnL for derivative contracts.",
        section44AB_TaxAuditApplicable: isTaxAuditRequired,
        taxAuditReason: isTaxAuditRequired
          ? (turnover > taxAuditLimit ? "Trading turnover exceeds ₹10 Crore limit (Sec 44AB(a))." : "Net trading business loss declared; audit required if opting out of presumptive taxation (Sec 44AB(e)).")
          : "Turnover is below ₹10 Crore digital threshold. Normal ITR-3 business filing applies.",
        suggestedItrForm: "ITR-3 (Profits and Gains from Business or Profession)",
      },
      trades: mappedTrades,
    };

    return NextResponse.json(report);
  } catch (error) {
    console.error("Tax report error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
