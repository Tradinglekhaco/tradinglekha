import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { syncUserBrokers } from "@/lib/brokers/sync-service";

export async function POST(req: NextRequest) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const { accountId } = body;

    const result = await syncUserBrokers(user.id, accountId);

    return NextResponse.json(result);
  } catch (error: any) {
    console.error("Broker Sync Error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to sync broker" },
      { status: 500 }
    );
  }
}
