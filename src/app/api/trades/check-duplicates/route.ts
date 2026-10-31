import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { detectIntraBatchDuplicates, findExistingDbTrades, CandidateTrade, DuplicateStatus } from "@/lib/csv/trade-deduplication";

export async function POST(req: NextRequest) {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const trades: CandidateTrade[] = Array.isArray(body.trades) ? body.trades : [];

    if (trades.length === 0) {
      return NextResponse.json({
        success: true,
        intraBatchDuplicates: [],
        systemDuplicates: [],
        duplicateCount: 0,
        uniqueCount: 0,
      });
    }

    // 1. Detect duplicates occurring within the batch itself
    const intraAnalysis = detectIntraBatchDuplicates(trades);

    // 2. Query DB to detect duplicates already logged in the user's journal
    const existingDbMap = await findExistingDbTrades(user.id, trades, prisma);

    // 3. Combine duplicate statuses
    const systemDuplicates: { index: number; rowNumber?: number; status: DuplicateStatus }[] = [];
    existingDbMap.forEach((status, index) => {
      systemDuplicates.push({
        index,
        rowNumber: trades[index]?.rowNumber,
        status,
      });
    });

    const intraDuplicates: { index: number; rowNumber?: number; status: DuplicateStatus }[] = [];
    intraAnalysis.trades.forEach((t, index) => {
      if (t.duplicateInfo?.duplicateType === "CSV_DUPLICATE") {
        intraDuplicates.push({
          index,
          rowNumber: t.rowNumber,
          status: t.duplicateInfo,
        });
      }
    });

    // Count unique trades that are neither duplicate in the CSV nor already in the DB
    let duplicateCount = 0;
    trades.forEach((_, idx) => {
      const isDbDup = existingDbMap.has(idx);
      const isIntraDup = intraAnalysis.trades[idx]?.duplicateInfo?.duplicateType === "CSV_DUPLICATE";
      if (isDbDup || isIntraDup) {
        duplicateCount++;
      }
    });

    return NextResponse.json({
      success: true,
      systemDuplicates,
      intraDuplicates,
      duplicateCount,
      uniqueCount: trades.length - duplicateCount,
      totalReceived: trades.length,
    });
  } catch (error: any) {
    console.error("Duplicate check error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to check duplicates" },
      { status: 500 }
    );
  }
}
