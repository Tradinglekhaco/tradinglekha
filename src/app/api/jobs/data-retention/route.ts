import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getUserRetentionStatus, pruneUserOldTrades } from "@/lib/data-retention";

export async function GET() {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json(null, { status: 200 });
    }

    const [retention, userPrefRow] = await Promise.all([
      getUserRetentionStatus(user.id),
      prisma.user
        .findUnique({
          where: { id: user.id },
          select: { publicProfileConfig: true },
        })
        .catch(() => null),
    ]);
    const cfg =
      userPrefRow?.publicProfileConfig && typeof userPrefRow.publicProfileConfig === "object"
        ? (userPrefRow.publicProfileConfig as Record<string, any>)
        : {};
    const todayIstKey = new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);

    return NextResponse.json(
      {
        ...retention,
        renewalBannerDismissed: cfg.renewalBannerDismissedDate === todayIstKey,
      },
      {
        headers: {
          "Cache-Control": "private, no-store, no-cache, must-revalidate",
        },
      }
    );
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
