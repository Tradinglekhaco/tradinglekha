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
      "1 Trading Profile — All Markets",
      "Trading Dashboard & Performance Metrics",
      "Trade Log — Manual Entry & CSV Import",
      "Trading Calendar with Daily Plan & Review",
      "Performance Analytics Overview",
      "Study Notes — 2 Folders",
      "Screenshot Gallery — 10 Uploads/month",
      "Leaderboard & Achievements",
      "Personal Trading Playbook — 1 Setup",
      "Shareable Trade Cards",
      "Full Data Export",
      "Desktop & Mobile Access",
      "Email Support",
    ],
  },
  proMonthly: {
    name: "Pro Monthly",
    badge: "FLEXIBLE",
    description: "Full analytics with month-to-month billing.",
    inrAmount: 299,
    usdAmount: 3.49,
    features: [
      "Everything in Essential",
      "2 Trading Profiles",
      "Advanced Analytics — Performance, Time, Habits, Insights & Risk",
      "Discipline Board with Execution Quality Dial",
      "Psychology Tracker & Cognitive Radar",
      "Risk Calculator & Position Sizing",
      "10 Trading Playbooks & Report Cards",
      "Study Notes — 10 Folders",
      "100 Screenshot Uploads/month",
      "2 Broker Connections",
    ],
  },
  proYearly: {
    name: "Pro Yearly",
    badge: "BEST VALUE",
    description: "Same Pro features. Pay once a year and save.",
    inrAmount: 2499,
    usdAmount: 26.99,
    features: [
      "Everything in Essential",
      "2 Trading Profiles",
      "Advanced Analytics — Performance, Time, Habits, Insights & Risk",
      "Discipline Board with Execution Quality Dial",
      "Psychology Tracker & Cognitive Radar",
      "Risk Calculator & Position Sizing",
      "10 Trading Playbooks & Report Cards",
      "Study Notes — 10 Folders",
      "100 Screenshot Uploads/month",
      "2 Broker Connections",
    ],
  },
  premium: {
    name: "Premium",
    badge: "COMING SOON",
    description: "Replay, coaching and lifetime data for serious traders.",
    inrAmount: 0,
    usdAmount: 0,
    features: [
      "Everything in Pro, plus",
      "3 Trading Profiles",
      "Unlimited* Study Notes",
      "Unlimited* Trading Playbook",
      "Unlimited* Screenshot Gallery",
      "Trade Replay",
      "Trading Coach",
      "P&L Cards",
      "Lifetime Trade History",
      "Premium Feature Updates",
      "Priority Support",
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
