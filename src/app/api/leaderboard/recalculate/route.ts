import { NextRequest, NextResponse } from "next/server";
import { recomputeLeaderboardForPeriod } from "@/lib/leaderboard/calculator";
import { getUser } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const user = await getUser();
    // Allow admin or authenticated requests
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const periods: Array<"daily" | "weekly" | "monthly" | "allTime"> = ["daily", "weekly", "monthly", "allTime"];
    const results: Record<string, number> = {};

    for (const p of periods) {
      const calculated = await recomputeLeaderboardForPeriod(p, "unified");
      results[p] = calculated.length;
    }

    return NextResponse.json({
      success: true,
      message: "Leaderboard recalculated for all periods",
      results,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error("Recalculation error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
