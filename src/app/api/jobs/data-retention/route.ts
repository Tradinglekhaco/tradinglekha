import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { getUserRetentionStatus, pruneUserOldTrades } from "@/lib/data-retention";

export async function GET() {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const retention = await getUserRetentionStatus(user.id);
    return NextResponse.json(retention, {
      headers: {
        "Cache-Control": "private, max-age=60, stale-while-revalidate=120",
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "Failed to fetch retention status" }, { status: 500 });
  }
}

export async function POST() {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const result = await pruneUserOldTrades(user.id);
    return NextResponse.json({
      success: true,
      message: `Pruned ${result.prunedCount} trades older than ${result.cutoffDate.toISOString().slice(0, 10)}`,
      ...result,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "Pruning execution failed" }, { status: 500 });
  }
}
