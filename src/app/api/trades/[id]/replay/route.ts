import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    data: null,
    comingSoon: true,
    message: "Trade Replay is coming soon.",
  });
}
