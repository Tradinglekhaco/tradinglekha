import { NextResponse } from "next/server";
import { getPricingConfig } from "@/lib/pricing-config";

export const dynamic = "force-dynamic";

export async function GET() {
  const config = await getPricingConfig();
  return NextResponse.json(
    { config },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
        Pragma: "no-cache",
      },
    }
  );
}
