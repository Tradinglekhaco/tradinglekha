import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { validateCsvForLeaderboard } from "@/lib/leaderboard/csv-security";

export async function POST(req: NextRequest) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const json = await req.json();
    const { fileContent, fileName } = json;

    if (!fileContent) {
      return NextResponse.json({ error: "No CSV content provided" }, { status: 400 });
    }

    const result = await validateCsvForLeaderboard(fileContent, fileName || "import.csv", user.id);

    if (!result.passed) {
      return NextResponse.json({
        rejected: true,
        error: result.rejectReason,
      }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      flagged: result.flaggedReasons.length > 0,
      flaggedReasons: result.flaggedReasons,
      isDemoSuspect: result.isDemoSuspect,
      detectedBroker: result.detectedBroker,
      fileHash: result.fileHash,
    });
  } catch (error: any) {
    console.error("CSV validation error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
