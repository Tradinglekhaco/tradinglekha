import { prisma } from "@/lib/prisma";

export const PROMO_STORE_TYPE = "__PROMO_CODES_STORE__";

export interface PromoUsageEntry {
  userId: string;
  email: string;
  plan: string;
  amountPaidInr: number;
  discountInr: number;
  commissionInr: number;
  usedAt: string;
}

export interface PromoCodeRecord {
  id: string;
  code: string;
  discountPercent: number;
  assignedTo: string;
  commissionPercent: number;
  maxUses: number | null;
  usedCount: number;
  totalRevenueInr: number;
  totalDiscountInr: number;
  totalCommissionInr: number;
  isActive: boolean;
  createdAt: string;
  usages: PromoUsageEntry[];
}

export async function getPromoCodes(): Promise<PromoCodeRecord[]> {
  try {
    const row = await prisma.broadcastNotification.findFirst({
      where: { type: PROMO_STORE_TYPE },
      orderBy: { createdAt: "desc" },
    });
    if (!row?.message) return [];
    const parsed = JSON.parse(row.message);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function savePromoCodes(codes: PromoCodeRecord[]): Promise<void> {
  const existing = await prisma.broadcastNotification.findFirst({
    where: { type: PROMO_STORE_TYPE },
    orderBy: { createdAt: "desc" },
  });

  const serialized = JSON.stringify(codes);
  if (existing) {
    await prisma.broadcastNotification.update({
      where: { id: existing.id },
      data: { message: serialized },
    });
  } else {
    await prisma.broadcastNotification.create({
      data: {
        title: "Promo Codes Store",
        message: serialized,
        type: PROMO_STORE_TYPE,
        audience: "ADMIN_INTERNAL",
      },
    });
  }
}

export async function validatePromoCode(rawCode?: string | null): Promise<{
  valid: boolean;
  error?: string;
  promo?: PromoCodeRecord;
}> {
  const clean = String(rawCode || "").trim().toUpperCase();
  if (!clean) return { valid: false, error: "Please enter a promo code." };

  const codes = await getPromoCodes();
  const match = codes.find((c) => c.code.toUpperCase() === clean);
  if (!match) return { valid: false, error: "Invalid promo code." };
  if (!match.isActive) return { valid: false, error: "This promo code is currently inactive." };
  if (match.maxUses !== null && match.usedCount >= match.maxUses) {
    return { valid: false, error: "This promo code has reached its usage limit." };
  }
  return { valid: true, promo: match };
}

export async function recordPromoCodeUsage(params: {
  code: string;
  userId: string;
  email: string;
  plan: string;
  amountPaidInr: number;
  discountInr: number;
}): Promise<void> {
  const clean = params.code.trim().toUpperCase();
  if (!clean) return;

  const codes = await getPromoCodes();
  const idx = codes.findIndex((c) => c.code.toUpperCase() === clean);
  if (idx === -1) return;

  const target = codes[idx];
  const commissionInr = Math.round((params.amountPaidInr * (target.commissionPercent || 0)) / 100);

  target.usedCount = (target.usedCount || 0) + 1;
  target.totalRevenueInr = (target.totalRevenueInr || 0) + params.amountPaidInr;
  target.totalDiscountInr = (target.totalDiscountInr || 0) + params.discountInr;
  target.totalCommissionInr = (target.totalCommissionInr || 0) + commissionInr;
  target.usages = [
    {
      userId: params.userId,
      email: params.email,
      plan: params.plan,
      amountPaidInr: params.amountPaidInr,
      discountInr: params.discountInr,
      commissionInr,
      usedAt: new Date().toISOString(),
    },
    ...(target.usages || []).slice(0, 99),
  ];

  codes[idx] = target;
  await savePromoCodes(codes);
}
