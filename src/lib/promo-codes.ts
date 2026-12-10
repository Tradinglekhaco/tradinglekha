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

export interface PromoReferralEntry {
  userId: string;
  email: string;
  fullName?: string;
  planType: string;
  loggedInAt: string;
  source: "referral_link" | "promo_code";
}

export type PromoPlanTarget =
  | "all"
  | "pro_monthly"
  | "pro_yearly"
  | "premium_monthly"
  | "premium_yearly";

export const PROMO_PLAN_LABELS: Record<string, string> = {
  all: "All Plans",
  pro_monthly: "Pro Monthly",
  pro_yearly: "Pro Yearly",
  premium_monthly: "Premium Monthly",
  premium_yearly: "Premium Yearly",
};

export interface PromoCodeRecord {
  id: string;
  partnerId?: string;
  code: string;
  discountType?: "percent" | "amount";
  discountPercent: number;
  discountAmountInr?: number;
  assignedTo: string;
  commissionPercent: number;
  applicablePlans?: string[];
  maxUses: number | null;
  usedCount: number;
  totalRevenueInr: number;
  totalDiscountInr: number;
  totalCommissionInr: number;
  isActive: boolean;
  createdAt: string;
  usages: PromoUsageEntry[];
  referralSignups?: PromoReferralEntry[];
}

export function resolvePartnerId(record: PromoCodeRecord): string {
  if (record.partnerId) return record.partnerId;
  const ownerSlug = String(record.assignedTo || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
  if (ownerSlug && ownerSlug !== "UNASSIGNED") {
    return `PRT-${ownerSlug}`;
  }
  return `PRT-${record.code.toUpperCase()}`;
}

export function buildPartnerIdForOwner(assignedTo: string, fallbackCode: string): string {
  const ownerSlug = String(assignedTo || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
  if (ownerSlug && ownerSlug !== "UNASSIGNED") {
    return `PRT-${ownerSlug}`;
  }
  return `PRT-${fallbackCode.toUpperCase()}`;
}

export async function getPromoCodes(): Promise<PromoCodeRecord[]> {
  try {
    const row = await prisma.broadcastNotification.findFirst({
      where: { type: PROMO_STORE_TYPE },
      orderBy: { createdAt: "desc" },
    });
    if (!row?.message) return [];
    const parsed = JSON.parse(row.message);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((c: PromoCodeRecord) => ({
      ...c,
      partnerId: resolvePartnerId(c),
      discountType: c.discountType === "amount" ? "amount" : "percent",
      discountAmountInr: Number(c.discountAmountInr) || 0,
      applicablePlans:
        Array.isArray(c.applicablePlans) && c.applicablePlans.length > 0
          ? c.applicablePlans
          : ["all"],
      referralSignups: Array.isArray(c.referralSignups) ? c.referralSignups : [],
    }));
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

export async function validatePromoCode(
  rawCode?: string | null,
  planContext?: { plan?: string | null; cycle?: string | null }
): Promise<{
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

  const allowed =
    Array.isArray(match.applicablePlans) && match.applicablePlans.length > 0
      ? match.applicablePlans
      : ["all"];

  if (!allowed.includes("all") && planContext?.plan) {
    const p = String(planContext.plan).toLowerCase().trim();
    const c = String(planContext.cycle || "monthly").toLowerCase().trim();
    const exactKey = `${p}_${c}`;
    const isAllowed = allowed.includes(exactKey) || allowed.includes(p);
    if (!isAllowed) {
      const readable = allowed.map((k) => PROMO_PLAN_LABELS[k] || k).join(", ");
      return {
        valid: false,
        error: `This promo code is only valid for ${readable}.`,
      };
    }
  }

  return { valid: true, promo: match };
}

export function computePromoDiscountInr(
  promo: {
    discountType?: "percent" | "amount" | string;
    discountPercent?: number;
    discountAmountInr?: number;
  },
  baseAmountInr: number
): number {
  if (!Number.isFinite(baseAmountInr) || baseAmountInr <= 0) return 0;
  if (promo.discountType === "amount") {
    const fixed = Math.max(0, Math.round(Number(promo.discountAmountInr || 0)));
    return Math.min(baseAmountInr, fixed);
  }
  const pct = Math.min(100, Math.max(0, Number(promo.discountPercent || 0)));
  return Math.round((baseAmountInr * pct) / 100);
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

  // Also sync unified partner referral list with updated paid plan
  const referrals = Array.isArray(target.referralSignups) ? [...target.referralSignups] : [];
  const existingIdx = referrals.findIndex(
    (r) => r.userId === params.userId || r.email.toLowerCase() === params.email.toLowerCase()
  );
  if (existingIdx >= 0) {
    referrals[existingIdx] = {
      ...referrals[existingIdx],
      planType: params.plan.toLowerCase(),
    };
  } else {
    referrals.unshift({
      userId: params.userId,
      email: params.email,
      planType: params.plan.toLowerCase(),
      loggedInAt: new Date().toISOString(),
      source: "promo_code",
    });
  }
  target.referralSignups = referrals.slice(0, 200);

  codes[idx] = target;
  await savePromoCodes(codes);
}

/**
 * Persistently attributes a user to a Partner ID ONLY when they actually log in or sign up.
 * Never counts raw link clicks. Deduplicates by userId/email.
 */
export async function recordPartnerLoginAttribution(params: {
  refId?: string | null;
  userId: string;
  email: string;
  fullName?: string | null;
}): Promise<void> {
  try {
    const cleanRef = String(params.refId || "").trim().toUpperCase();
    if (!cleanRef || !params.userId) return;

    const codes = await getPromoCodes();
    const idx = codes.findIndex(
      (c) =>
        resolvePartnerId(c).toUpperCase() === cleanRef ||
        c.id.toUpperCase() === cleanRef ||
        c.code.toUpperCase() === cleanRef
    );
    if (idx === -1) return;

    const target = codes[idx];
    if (!target.isActive) return;

    // Resolve user's current plan tier and original signup date from DB
    const [activeSub, dbUser] = await Promise.all([
      prisma.userSubscription.findFirst({
        where: { userId: params.userId, status: "active" },
        orderBy: { createdAt: "desc" },
        select: { planType: true },
      }),
      prisma.user.findUnique({
        where: { id: params.userId },
        select: { createdAt: true },
      }),
    ]);
    const signupIso = dbUser?.createdAt ? dbUser.createdAt.toISOString() : new Date().toISOString();
    const rawPlan = (activeSub?.planType || "").toLowerCase().trim();
    const planType =
      rawPlan === "premium" || rawPlan === "yearly"
        ? "premium"
        : rawPlan === "pro" || rawPlan === "monthly"
        ? "pro"
        : "essential";

    const referrals = Array.isArray(target.referralSignups) ? [...target.referralSignups] : [];
    const existingIdx = referrals.findIndex(
      (r) =>
        r.userId === params.userId ||
        r.email.toLowerCase() === params.email.toLowerCase()
    );

    if (existingIdx >= 0) {
      // Update plan tier if it changed, while strictly preserving the original signup date
      referrals[existingIdx] = {
        ...referrals[existingIdx],
        planType,
        fullName: params.fullName || referrals[existingIdx].fullName,
        loggedInAt: dbUser?.createdAt
          ? dbUser.createdAt.toISOString()
          : referrals[existingIdx].loggedInAt,
      };
    } else {
      referrals.unshift({
        userId: params.userId,
        email: params.email,
        fullName: params.fullName || undefined,
        planType,
        loggedInAt: signupIso,
        source: "referral_link",
      });
    }

    target.referralSignups = referrals.slice(0, 200);
    codes[idx] = target;
    await savePromoCodes(codes);
  } catch (err) {
    console.error("Partner login attribution error:", err);
  }
}

/**
 * Updates a referred user's plan tier (e.g. essential -> pro / premium) across any
 * partner referral list when they upgrade, even if they did not enter a promo code.
 */
export async function syncPartnerReferralPlan(params: {
  userId: string;
  email?: string | null;
  planType: "pro" | "premium";
}): Promise<void> {
  try {
    const codes = await getPromoCodes();
    let changed = false;
    const targetEmail = String(params.email || "").trim().toLowerCase();

    for (let i = 0; i < codes.length; i++) {
      const referrals = Array.isArray(codes[i].referralSignups) ? [...codes[i].referralSignups!] : [];
      const refIdx = referrals.findIndex(
        (r) =>
          r.userId === params.userId ||
          (targetEmail && r.email.toLowerCase() === targetEmail)
      );
      if (refIdx >= 0 && referrals[refIdx].planType !== params.planType) {
        referrals[refIdx] = {
          ...referrals[refIdx],
          planType: params.planType,
        };
        codes[i] = { ...codes[i], referralSignups: referrals };
        changed = true;
      }
    }

    if (changed) {
      await savePromoCodes(codes);
    }
  } catch (err) {
    console.error("Sync partner referral plan error:", err);
  }
}
