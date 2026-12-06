import { prisma } from "@/lib/prisma";
import {
  DEFAULT_PRICING_CONFIG,
  PRICING_STORE_TYPE,
  type DynamicPricingConfig,
  type PlanConfigItem,
} from "@/lib/pricing-defaults";

export {
  DEFAULT_PRICING_CONFIG,
  PRICING_STORE_TYPE,
  type DynamicPricingConfig,
  type PlanConfigItem,
};

export async function getPricingConfig(): Promise<DynamicPricingConfig> {
  try {
    const row = await prisma.broadcastNotification.findFirst({
      where: { type: PRICING_STORE_TYPE },
      orderBy: { createdAt: "desc" },
    });
    if (!row?.message) return DEFAULT_PRICING_CONFIG;
    const parsed = JSON.parse(row.message);
    return {
      basic: { ...DEFAULT_PRICING_CONFIG.basic, ...(parsed.basic || {}) },
      proMonthly: { ...DEFAULT_PRICING_CONFIG.proMonthly, ...(parsed.proMonthly || {}) },
      proYearly: { ...DEFAULT_PRICING_CONFIG.proYearly, ...(parsed.proYearly || {}) },
      premium: { ...DEFAULT_PRICING_CONFIG.premium, ...(parsed.premium || {}) },
      updatedAt: parsed.updatedAt,
    };
  } catch {
    return DEFAULT_PRICING_CONFIG;
  }
}

export async function savePricingConfig(
  config: DynamicPricingConfig
): Promise<DynamicPricingConfig> {
  const payload: DynamicPricingConfig = {
    ...config,
    updatedAt: new Date().toISOString(),
  };
  const serialized = JSON.stringify(payload);
  const existing = await prisma.broadcastNotification.findFirst({
    where: { type: PRICING_STORE_TYPE },
    orderBy: { createdAt: "desc" },
  });

  if (existing) {
    await prisma.broadcastNotification.update({
      where: { id: existing.id },
      data: { message: serialized },
    });
  } else {
    await prisma.broadcastNotification.create({
      data: {
        title: "Pricing Config Store",
        message: serialized,
        type: PRICING_STORE_TYPE,
        audience: "ADMIN_INTERNAL",
      },
    });
  }
  return payload;
}
