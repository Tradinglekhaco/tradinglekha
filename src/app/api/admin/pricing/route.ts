import { NextRequest, NextResponse } from "next/server";
import { getOpsActor } from "@/lib/admin-auth";
import {
  getPricingConfig,
  savePricingConfig,
  DEFAULT_PRICING_CONFIG,
  type DynamicPricingConfig,
  type PlanConfigItem,
} from "@/lib/pricing-config";

function sanitizePlan(
  incoming: Partial<PlanConfigItem> | undefined,
  fallback: PlanConfigItem
): PlanConfigItem {
  const features = Array.isArray(incoming?.features)
    ? incoming.features.map((f) => String(f || "").trim()).filter(Boolean)
    : fallback.features;

  return {
    name: String(incoming?.name || fallback.name).trim() || fallback.name,
    badge: String(incoming?.badge ?? fallback.badge).trim(),
    description: String(incoming?.description ?? fallback.description).trim(),
    inrAmount: Math.max(0, Number(incoming?.inrAmount ?? fallback.inrAmount) || 0),
    usdAmount: Math.max(0, Number(incoming?.usdAmount ?? fallback.usdAmount) || 0),
    features: features.length > 0 ? features : fallback.features,
  };
}

export async function GET() {
  const actor = await getOpsActor();
  if (!actor || actor.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const config = await getPricingConfig();
  return NextResponse.json({ config });
}

export async function PUT(req: NextRequest) {
  const actor = await getOpsActor();
  if (!actor || actor.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const raw = body?.config || body || {};
    const nextConfig: DynamicPricingConfig = {
      basic: sanitizePlan(raw.basic, DEFAULT_PRICING_CONFIG.basic),
      proMonthly: sanitizePlan(raw.proMonthly, DEFAULT_PRICING_CONFIG.proMonthly),
      proYearly: sanitizePlan(raw.proYearly, DEFAULT_PRICING_CONFIG.proYearly),
      premium: sanitizePlan(raw.premium, DEFAULT_PRICING_CONFIG.premium),
    };
    const saved = await savePricingConfig(nextConfig);
    return NextResponse.json({ config: saved });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to save pricing configuration." },
      { status: 500 }
    );
  }
}
