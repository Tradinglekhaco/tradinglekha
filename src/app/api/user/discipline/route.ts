import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { getUser } from "@/lib/auth";

const prisma = new PrismaClient();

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

    let riskScore = 20; // out of 25
    let ruleScore = 15; // out of 20
    let psychScore = 12; // out of 15
    let journalScore = 10; // out of 15
    let consistencyScore = 12; // out of 15
    let improvementScore = 8; // out of 10

    // Basic logic just as a placeholder
    if (trades.length > 0) {
      const tradesWithJournal = trades.filter(t => t.entryReason || t.lessonLearned).length;
      journalScore = Math.round((tradesWithJournal / trades.length) * 15);
    }

    const totalScore = riskScore + ruleScore + psychScore + journalScore + consistencyScore + improvementScore;

    // Optionally update user's score in db
    await prisma.user.update({
      where: { id: user.id },
      data: { disciplineScore: totalScore }
    });

    return NextResponse.json({
      score: totalScore,
      breakdown: {
        risk: riskScore,
        rules: ruleScore,
        psychology: psychScore,
        journal: journalScore,
        consistency: consistencyScore,
        improvement: improvementScore
      }
    });
  } catch (error) {
    console.error("Discipline calculation error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
