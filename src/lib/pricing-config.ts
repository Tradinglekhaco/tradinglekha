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

let cachedPricingConfig: { data: DynamicPricingConfig; expiresAt: number } | null = null;
const PRICING_CACHE_TTL_MS = 60 * 1000;

export async function getPricingConfig(): Promise<DynamicPricingConfig> {
  if (cachedPricingConfig && Date.now() < cachedPricingConfig.expiresAt) {
    return cachedPricingConfig.data;
  }

  try {
    const row = await prisma.broadcastNotification.findFirst({
      where: { type: PRICING_STORE_TYPE },
      orderBy: { createdAt: "desc" },
    });
    if (!row?.message) return DEFAULT_PRICING_CONFIG;
    const parsed = JSON.parse(row.message);
    const config: DynamicPricingConfig = {
      basic: { ...DEFAULT_PRICING_CONFIG.basic, ...(parsed.basic || {}) },
      proMonthly: { ...DEFAULT_PRICING_CONFIG.proMonthly, ...(parsed.proMonthly || {}) },
      proYearly: { ...DEFAULT_PRICING_CONFIG.proYearly, ...(parsed.proYearly || {}) },
      premium: { ...DEFAULT_PRICING_CONFIG.premium, ...(parsed.premium || {}) },
      updatedAt: parsed.updatedAt,
    };
    cachedPricingConfig = { data: config, expiresAt: Date.now() + PRICING_CACHE_TTL_MS };
    return config;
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
  cachedPricingConfig = { data: payload, expiresAt: Date.now() + PRICING_CACHE_TTL_MS };
  return payload;
}
