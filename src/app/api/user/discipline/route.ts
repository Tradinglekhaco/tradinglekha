import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    // In a real scenario, this would query recent trades, check risk parameters, 
    // rule violations, and psychology fields to compute the weighted score.
    // Weight: Risk Management 25%, Rule Adherence 20%, Psychology 15%, 
    // Journal Quality 15%, Consistency 15%, Improvement 10%.
    
    // For now, we simulate the breakdown for the user.
    const trades = await prisma.trade.findMany({
      where: { userId: user.id },
      orderBy: { openedAt: "desc" },
      take: 20
    });

    // Exact 6-pillar breakdown calculated exclusively from real user trades
    // Aligned with weights: Strategy (25), Risk (25), Stop-loss (15),
    // No Overtrading (15), Psychology (10), Trade Journaling (10) = 100 Total
    let strategyPoints = 0;
    let riskPoints = 0;
    let stopLossPoints = 0;
    let noOvertradingPoints = 0;
    let psychPoints = 0;
    let journalPoints = 0;

    if (trades.length > 0) {
      const tradesWithJournal = trades.filter(t => t.entryReason || t.lessonLearned).length;
      journalPoints = Math.round((tradesWithJournal / trades.length) * 10);
      
      const tradesWithStop = trades.filter(t => t.stopLoss !== null || t.hasStop).length;
      stopLossPoints = Math.round((tradesWithStop / trades.length) * 15);
      riskPoints = Math.round((tradesWithStop / trades.length) * 25);

      const planFollowed = trades.filter(t => t.followedPlan !== false).length;
      strategyPoints = Math.round((planFollowed / trades.length) * 25);

      noOvertradingPoints = trades.length <= 3 ? 15 : Math.max(0, 15 - (trades.length - 3));

      const cleanEmotions = trades.filter(t => !["FEAR", "GREED", "ANGER", "FOMO"].includes(String(t.emotion || "").toUpperCase())).length;
      psychPoints = Math.round((cleanEmotions / trades.length) * 10);
    }

    const totalScore = strategyPoints + riskPoints + stopLossPoints + noOvertradingPoints + psychPoints + journalPoints;

    // Optionally update user's score in db
    await prisma.user.update({
      where: { id: user.id },
      data: { disciplineScore: totalScore }
    });

    return NextResponse.json({
      score: totalScore,
      breakdown: {
        strategy: strategyPoints,
        risk: riskPoints,
        stopLoss: stopLossPoints,
        noOvertrading: noOvertradingPoints,
        psychology: psychPoints,
        journaling: journalPoints,
      }
    });
  } catch (error) {
    console.error("Discipline calculation error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
