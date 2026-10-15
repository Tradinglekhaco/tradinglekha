import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  // Mock background job
  console.log("Enqueued recompute_insights");
  return NextResponse.json({ success: true });
}
