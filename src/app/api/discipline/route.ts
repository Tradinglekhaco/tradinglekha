import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { getUser } from "@/lib/auth";

const prisma = new PrismaClient();

// Helper to determine discipline tier
function getDisciplineTier(score: number): { label: string; color: string; badge: string } {
  if (score >= 90) return { label: "Elite Process", color: "text-emerald-500", badge: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" };
  if (score >= 80) return { label: "Master Operator", color: "text-blue-500", badge: "bg-blue-500/10 text-blue-500 border-blue-500/20" };
  if (score >= 70) return { label: "Disciplined", color: "text-amber-500", badge: "bg-amber-500/10 text-amber-500 border-amber-500/20" };
  return { label: "Developing", color: "text-rose-500", badge: "bg-rose-500/10 text-rose-500 border-rose-500/20" };
}

// Calculate the 6-pillar discipline score for a given set of trades and rules
function calculateDisciplineEngine(trades: any[], rules: any[]) {
  const totalTrades = trades.length;
  if (totalTrades === 0) {
    return {
      disciplineScore: 50,
      riskScore: 50,
      rulesScore: 50,
      psychologyScore: 50,
      journalScore: 50,
      consistencyScore: 50,
      improvementScore: 50,
      uniqueDays: 0,
      isEligible: false,
    };
  }

  // 1. Unique Trading Sessions (Days)
  const sessionDates = new Set(
    trades.map((t) => (t.openedAt || t.closedAt ? new Date(t.openedAt || t.closedAt).toISOString().split("T")[0] : null)).filter(Boolean)
  );
  const uniqueDays = sessionDates.size;
  const isEligible = totalTrades >= 10 && uniqueDays >= 3;

  // 2. Risk Management (25% Weight)
  // Stop loss defined + loss did not exceed planned risk
  let stopLossCount = 0;
  let controlledLossCount = 0;
  let lossTrades = 0;

  trades.forEach((t) => {
    if (t.stopLoss !== null || t.hasStop === true) stopLossCount++;
    const pnl = Number(t.realizedPnl || 0);
    if (pnl < 0) {
      lossTrades++;
      const risk = Number(t.riskAmount || 0);
      if (risk > 0) {
        if (Math.abs(pnl) <= risk * 1.15) controlledLossCount++;
      } else {
        controlledLossCount++;
      }
    }
  });

  const stopLossRate = (stopLossCount / totalTrades) * 100;
  const lossControlRate = lossTrades > 0 ? (controlledLossCount / lossTrades) * 100 : 100;
  const riskScore = Math.round(stopLossRate * 0.6 + lossControlRate * 0.4);

  // 3. Rule Adherence (20% Weight)
  // % followed plan + rules broken frequency
  let followedCount = 0;
  let brokenRuleEvents = 0;

  trades.forEach((t) => {
    if (t.followedPlan !== false) followedCount++;
    if (Array.isArray(t.brokenRuleIds) && t.brokenRuleIds.length > 0) {
      brokenRuleEvents += t.brokenRuleIds.length;
    }
  });

  const planAdherencePct = (followedCount / totalTrades) * 100;
  const brokenPenalty = Math.min(40, (brokenRuleEvents / totalTrades) * 20);
  const rulesScore = Math.max(0, Math.min(100, Math.round(planAdherencePct - brokenPenalty)));

  // 4. Psychology (15% Weight)
  // Free from FOMO, revenge, fear, greed
  const negativeEmotions = ["FOMO", "ANGRY/REVENGE", "REVENGE", "FEAR", "GREED", "IMPATIENCE", "OVERCONFIDENCE"];
  let cleanEmotionCount = 0;
  let rapidRevengeCount = 0;

  for (let i = 0; i < trades.length; i++) {
    const t = trades[i];
    const em = String(t.emotion || "").toUpperCase();
    if (!negativeEmotions.includes(em)) cleanEmotionCount++;

    // Check rapid succession revenge trade after a loss
    if (i > 0) {
      const prev = trades[i - 1];
      const prevPnl = Number(prev.realizedPnl || 0);
      if (prevPnl < 0 && t.openedAt && prev.closedAt) {
        const diffMinutes = (new Date(t.openedAt).getTime() - new Date(prev.closedAt).getTime()) / (1000 * 60);
        if (diffMinutes >= 0 && diffMinutes < 15) {
          rapidRevengeCount++;
        }
      }
    }
  }

  const emotionPct = (cleanEmotionCount / totalTrades) * 100;
  const revengePenalty = Math.min(30, (rapidRevengeCount / totalTrades) * 40);
  const psychologyScore = Math.max(0, Math.min(100, Math.round(emotionPct - revengePenalty)));

  // 5. Journal Quality (15% Weight)
  // Completeness: Entry reason, exit reason / lesson learned, tagged setup, notes
  let journalQualitySum = 0;
  trades.forEach((t) => {
    let itemScore = 0;
    if (t.entryReason && t.entryReason.trim().length > 5) itemScore += 35;
    if ((t.exitReason && t.exitReason.trim().length > 5) || (t.lessonLearned && t.lessonLearned.trim().length > 5)) itemScore += 35;
    if (t.setupId || t.setupLegacy) itemScore += 15;
    if (t.emotion) itemScore += 15;
    journalQualitySum += itemScore;
  });
  const journalScore = Math.round(journalQualitySum / totalTrades);

  // 6. Consistency (15% Weight)
  // Low variance in trade size and consistent journaling habit
  const sizes = trades.map((t) => Math.abs(Number(t.size || t.riskAmount || 1))).filter((s) => s > 0);
  let sizeConsistencyScore = 80;
  if (sizes.length > 3) {
    const mean = sizes.reduce((a, b) => a + b, 0) / sizes.length;
    const variance = sizes.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / sizes.length;
    const stdDev = Math.sqrt(variance);
    const cv = mean > 0 ? stdDev / mean : 0;
    // Lower coefficient of variation = higher consistency
    sizeConsistencyScore = Math.max(20, Math.min(100, Math.round(100 - cv * 40)));
  }
  const sessionRoutineScore = Math.min(100, uniqueDays * 10);
  const consistencyScore = Math.round(sizeConsistencyScore * 0.7 + sessionRoutineScore * 0.3);

  // 7. Improvement (10% Weight)
  // Compares last 10 trades vs prior trades
  let improvementScore = 80;
  if (totalTrades >= 15) {
    const recentSample = trades.slice(0, 8);
    const olderSample = trades.slice(8);

    const recentDeviations = recentSample.filter((t) => t.followedPlan === false).length / recentSample.length;
    const olderDeviations = olderSample.filter((t) => t.followedPlan === false).length / olderSample.length;

    if (recentDeviations < olderDeviations) {
      improvementScore = Math.min(100, 80 + Math.round((olderDeviations - recentDeviations) * 50));
    } else {
      improvementScore = Math.max(40, 80 - Math.round((recentDeviations - olderDeviations) * 50));
    }
  }

  // 8. Overall Weighted Discipline Score
  // Weights: Risk 25%, Rules 20%, Psychology 15%, Journal 15%, Consistency 15%, Improvement 10%
  const totalScore = Math.round(
    riskScore * 0.25 +
    rulesScore * 0.20 +
    psychologyScore * 0.15 +
    journalScore * 0.15 +
    consistencyScore * 0.15 +
    improvementScore * 0.10
  );

  const disciplineScore = Math.max(0, Math.min(100, totalScore));

  return {
    disciplineScore,
    riskScore,
    rulesScore,
    psychologyScore,
    journalScore,
    consistencyScore,
    improvementScore,
    uniqueDays,
    isEligible,
  };
}

export async function GET(req: Request) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // 1. Fetch current user trades & rules
    const [userTrades, userRules] = await Promise.all([
      prisma.trade.findMany({
        where: { userId: user.id, status: "CLOSED" },
        orderBy: { openedAt: "desc" },
      }),
      prisma.disciplineRule.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "asc" },
      }),
    ]);

    // Calculate current user's discipline breakdown
    const userEngine = calculateDisciplineEngine(userTrades, userRules);

    // Persist discipline score back to User model if changed
    if (user.disciplineScore !== userEngine.disciplineScore) {
      await prisma.user.update({
        where: { id: user.id },
        data: { disciplineScore: userEngine.disciplineScore },
      }).catch(() => {});
    }

    // 2. Fetch public/anonymous users for the Discipline Board rankings
    const allUsers = await prisma.user.findMany({
      where: {
        leaderboardPrivacy: { in: ["PUBLIC", "ANONYMOUS"] },
        isBanned: false,
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        avatarUrl: true,
        disciplineScore: true,
        leaderboardPrivacy: true,
        isVerifiedTrader: true,
        trades: {
          where: { status: "CLOSED" },
          select: {
            id: true,
            realizedPnl: true,
            followedPlan: true,
            brokenRuleIds: true,
            stopLoss: true,
            hasStop: true,
            riskAmount: true,
            size: true,
            emotion: true,
            entryReason: true,
            exitReason: true,
            lessonLearned: true,
            setupId: true,
            setupLegacy: true,
            openedAt: true,
            closedAt: true,
          },
        },
        disciplineRules: {
          select: { id: true, text: true },
        },
      },
    });

    // Compute scores for community leaderboard with anti-gaming eligibility check
    const rankedTraders = allUsers
      .map((u) => {
        const engine = calculateDisciplineEngine(u.trades, u.disciplineRules);
        const isSelf = u.id === user.id;
        const isAnon = u.leaderboardPrivacy === "ANONYMOUS" && !isSelf;

        const displayName = isAnon
          ? `Trader #${u.id.slice(0, 4).toUpperCase()}`
          : u.fullName || u.email.split("@")[0];

        return {
          userId: u.id,
          isCurrentUser: isSelf,
          name: displayName,
          avatarUrl: isAnon ? null : u.avatarUrl,
          isAnonymous: isAnon,
          isVerified: u.isVerifiedTrader,
          disciplineScore: engine.disciplineScore,
          riskScore: engine.riskScore,
          rulesScore: engine.rulesScore,
          psychologyScore: engine.psychologyScore,
          journalScore: engine.journalScore,
          consistencyScore: engine.consistencyScore,
          improvementScore: engine.improvementScore,
          tradeCount: u.trades.length,
          sessionCount: engine.uniqueDays,
          isEligible: engine.isEligible,
          tier: getDisciplineTier(engine.disciplineScore),
        };
      })
      // Anti-gaming rule: Require minimum 10 trades across at least 3 sessions before ranking
      .filter((t) => t.isEligible || t.isCurrentUser)
      .sort((a, b) => b.disciplineScore - a.disciplineScore || b.consistencyScore - a.consistencyScore);

    // Compute user rank
    const userRankIndex = rankedTraders.findIndex((t) => t.isCurrentUser);
    const userRank = userRankIndex !== -1 ? userRankIndex + 1 : null;

    return NextResponse.json({
      userDiscipline: {
        score: userEngine.disciplineScore,
        tier: getDisciplineTier(userEngine.disciplineScore),
        visibility: user.leaderboardPrivacy || "PUBLIC",
        tradeCount: userTrades.length,
        sessionCount: userEngine.uniqueDays,
        isEligible: userEngine.isEligible,
        tradesNeeded: Math.max(0, 10 - userTrades.length),
        sessionsNeeded: Math.max(0, 3 - userEngine.uniqueDays),
        userRank,
        totalRankedTraders: rankedTraders.filter((t) => t.isEligible).length,
        pillars: [
          {
            key: "risk",
            label: "Risk Management",
            weight: 25,
            score: userEngine.riskScore,
            desc: "Stop-loss set on entry, max daily loss limits, controlled position sizing.",
          },
          {
            key: "rules",
            label: "Rule Adherence",
            weight: 20,
            score: userEngine.rulesScore,
            desc: "Execution of strategy checklist and pre-configured discipline rules.",
          },
          {
            key: "psychology",
            label: "Psychology & Emotional Control",
            weight: 15,
            score: userEngine.psychologyScore,
            desc: "Absence of FOMO, anger, fear, greed, and rapid revenge trades after losses.",
          },
          {
            key: "journal",
            label: "Journal Quality & Completeness",
            weight: 15,
            score: userEngine.journalScore,
            desc: "Documenting entry logic, exit reasons, setups, and lessons learned.",
          },
          {
            key: "consistency",
            label: "Consistency of Process",
            weight: 15,
            score: userEngine.consistencyScore,
            desc: "Low size/risk variance and consistent session journaling habits.",
          },
          {
            key: "improvement",
            label: "Repeat Mistake Reduction",
            weight: 10,
            score: userEngine.improvementScore,
            desc: "Reduction in recurring behavioral leaks and broken rules over time.",
          },
        ],
      },
      leaderboard: rankedTraders.map((t, idx) => ({
        ...t,
        rank: idx + 1,
      })),
      userRules: userRules.map((r) => ({ id: r.id, text: r.text })),
    });
  } catch (error: any) {
    console.error("Discipline Engine GET error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// Update user leaderboard visibility (PUBLIC, ANONYMOUS, PRIVATE)
export async function PUT(req: Request) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const { visibility } = body;

    if (!["PUBLIC", "ANONYMOUS", "PRIVATE"].includes(visibility)) {
      return NextResponse.json({ error: "Invalid visibility option" }, { status: 400 });
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { leaderboardPrivacy: visibility },
      select: { id: true, leaderboardPrivacy: true },
    });

    return NextResponse.json({ success: true, visibility: updated.leaderboardPrivacy });
  } catch (error: any) {
    console.error("Discipline Engine PUT error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
