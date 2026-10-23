import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { getAiScanUsage } from "@/lib/ai-quota";

export async function GET() {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({
        success: true,
        allowed: true,
        tier: "basic",
        totalLimit: 10,
        used: 0,
        remaining: 10,
        resetDate: "1st of next month",
        data: {
          allowed: true,
          tier: "basic",
          totalLimit: 10,
          used: 0,
          remaining: 10,
          resetDate: "1st of next month",
        }
      });
    }
    const tier = (user.tier as any) || "basic";
    const usage = await getAiScanUsage(user.id, tier);
    return NextResponse.json({
      success: true,
      data: usage,
      ...usage,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "Internal server error" }, { status: 500 });
  }
}
