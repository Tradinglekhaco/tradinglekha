import { prisma } from "@/lib/prisma";

export const PRICING_STORE_TYPE = "__PRICING_CONFIG_STORE__";

export interface PlanConfigItem {
  name: string;
  badge: string;
  description: string;
  inrAmount: number;
  usdAmount: number;
  features: string[];
}

export interface DynamicPricingConfig {
  basic: PlanConfigItem;
  proMonthly: PlanConfigItem;
  proYearly: PlanConfigItem;
  premium: PlanConfigItem;
  updatedAt?: string;
}

export const DEFAULT_PRICING_CONFIG: DynamicPricingConfig = {
  basic: {
    name: "Essential",
    badge: "Free Forever",
    description: "Free trading journal for traders.",
    inrAmount: 0,
    usdAmount: 0,
    features: [
      "1 trading profile · 90-day rolling history",
      "Dashboard, Trade Log (CSV + Manual) & Calendar",
      "Analytics Overview & Share Trade Card",
      "Study Notes (up to 2 folders) & Playbook (1 setup)",
      "10 Screenshots/mo & 1 Broker Sync",
      "Full data export & Email support",
    ],
  },
  proMonthly: {
    name: "Pro Monthly",
    badge: "FLEXIBLE",
    description: "Full analytics with month-to-month billing.",
    inrAmount: 299,
    usdAmount: 3.49,
    features: [
      "2 trading profiles · 2-year history (14d grace)",
      "Dashboard, Trade Log (CSV + Manual) & Calendar",
      "Analytics Overview & Share Trade Card",
      "Study Notes (up to 10 folders) & Playbook (up to 10)",
      "100 Screenshots/mo & 2 Broker Syncs",
      "Full data export & Email support",
      "Advanced Analytics (Time, Habits, Insights, Risk)",
      "Discipline Tracker, Risk Calculator & Cognitive Radar",
      "Leaderboard participation & Report Cards",
    ],
  },
  proYearly: {
    name: "Pro Yearly",
    badge: "BEST VALUE",
    description: "Same Pro features. Pay once a year and save.",
    inrAmount: 2499,
    usdAmount: 26.99,
    features: [
      "2 trading profiles · 2-year history (14d grace)",
      "Dashboard, Trade Log (CSV + Manual) & Calendar",
      "Analytics Overview & Share Trade Card",
      "Study Notes (up to 10 folders) & Playbook (up to 10)",
      "100 Screenshots/mo & 2 Broker Syncs",
      "Full data export & Email support",
      "Advanced Analytics (Time, Habits, Insights, Risk)",
      "Discipline Tracker, Risk Calculator & Cognitive Radar",
      "Leaderboard participation & Report Cards",
    ],
  },
  premium: {
    name: "Premium",
    badge: "COMING SOON",
    description: "Replay, coaching and lifetime data for serious traders.",
    inrAmount: 0,
    usdAmount: 0,
    features: [
      "3 trading profiles · Lifetime history",
      "Dashboard, Trade Log (CSV + Manual) & Calendar",
      "Analytics Overview & Share Trade Card",
      "Study Notes (Unlimited*) & Playbook (Unlimited*)",
      "Unlimited* Screenshots/mo & 3 Broker Syncs",
      "Full data export & Priority Support",
      "Advanced Analytics (Time, Habits, Insights, Risk)",
      "Discipline Tracker, Risk Calculator & Cognitive Radar",
      "Leaderboard participation & Report Cards",
      "Trade Replay & Coach Access",
      "P&L Card, Persona Profile & Early Feature Updates",
    ],
  },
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
