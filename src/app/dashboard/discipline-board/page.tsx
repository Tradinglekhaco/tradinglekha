import { getUser } from "@/lib/auth";
import { PrismaClient } from "@prisma/client";
import DisciplineBoard, { BoardData, DayData, RuleData, HabitData, InsightData } from "@/components/discipline-board";
import { AddRuleForm } from "./add-rule-form";

const prisma = new PrismaClient();

export default async function DisciplineBoardPage() {
  const user = await getUser();
  if (!user) return null;

  // 1. Fetch all trades and rules
  const [trades, userRules] = await Promise.all([
    prisma.trade.findMany({
      where: { userId: user.id },
      orderBy: { openedAt: "asc" },
    }),
    prisma.disciplineRule.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "asc" },
    })
  ]);

  // Group trades by Date string (YYYY-MM-DD)
  const daysMap = new Map();

  for (const trade of trades) {
    if (!trade.openedAt) continue;
    const d = new Date(trade.openedAt);
    const dateStr = d.toISOString().split("T")[0]; // YYYY-MM-DD
    
    if (!daysMap.has(dateStr)) {
      daysMap.set(dateStr, {
        date: new Date(dateStr + "T12:00:00Z"),
        trades: [],
        pnl: 0,
        followedCount: 0,
        violatedCost: 0,
      });
    }
    
    const day = daysMap.get(dateStr);
    day.trades.push(trade);
    const pnlVal = trade.realizedPnl ? Number(trade.realizedPnl) : 0;
    day.pnl += pnlVal;
    
    if (trade.followedPlan !== false) {
      day.followedCount++;
    } else {
      day.violatedCost += pnlVal < 0 ? Math.abs(pnlVal) : 0;
    }
  }

  // Sort days chronologically
  const sortedDays = Array.from(daysMap.values()).sort((a, b) => a.date.getTime() - b.date.getTime());

  // Generate BoardData
  const days: DayData[] = [];
  const costArr: number[] = [];
  const rules: RuleData[] = userRules.map(r => ({
    id: r.id,
    text: r.text,
    followed: [],
    cost: [],
  }));

  if (userRules.length === 0) {
    rules.push({
      id: "generic",
      text: "Followed trading plan on all trades",
      followed: [],
      cost: [],
    });
  }

  for (const day of sortedDays) {
    const totalTrades = day.trades.length;
    const score = totalTrades > 0 ? Math.round((day.followedCount / totalTrades) * 100) : 100;
    
    days.push({
      date: day.date,
      score,
      pnl: day.pnl,
    });
    
    if (userRules.length === 0) {
       rules[0].followed.push(score === 100);
       rules[0].cost.push(day.violatedCost);
    } else {
       for (const rule of rules) {
         let brokenOnDay = false;
         let ruleCost = 0;
         for (const t of day.trades) {
           if (t.brokenRuleIds.includes(rule.id)) {
             brokenOnDay = true;
             const pnl = t.realizedPnl ? Number(t.realizedPnl) : 0;
             if (pnl < 0) ruleCost += Math.abs(pnl);
           }
         }
         rule.followed.push(!brokenOnDay);
         rule.cost.push(ruleCost);
       }
    }
  }

  const habits: HabitData[] = [
    { name: "Risk control", score: 9.0, previous: 8.5 },
    { name: "Emotional control", score: 8.0, previous: 8.0 },
  ];

  const insights: InsightData[] = [];

  const boardData: BoardData = {
    rules,
    days,
    habits,
    insights,
    pledge: [
      "Daily loss limit is written down",
      "Levels for today are marked",
      "I know the time I stop trading",
    ]
  };

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 ease-out pb-12 w-full">
      <AddRuleForm />
      <DisciplineBoard data={sortedDays.length > 0 ? boardData : undefined} />
    </div>
  );
}
