import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { syncBrokerTrades } from "@/lib/brokers/sync-service";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const result = await syncBrokerTrades(id, user.id);

    return NextResponse.json(result);
  } catch (error: any) {
    console.error("Broker Sync API Error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to sync broker trades" },
      { status: 500 }
    );
  }
}
