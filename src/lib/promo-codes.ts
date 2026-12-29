import { prisma } from "@/lib/prisma";
import { randomBytes } from "crypto";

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
  entryType?: "code" | "affiliate";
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
  /** ISO date after which the promo code can no longer be redeemed (null = never). */
  expiresAt?: string | null;
  /** Whether the affiliate/referral link (?ref=partnerId) still attributes signups. */
  linkActive?: boolean;
  /** ISO date after which the referral link stops attributing (null = never). */
  linkExpiresAt?: string | null;
  /** Max number of referral-link signups attributed (null = unlimited). */
  linkMaxSignups?: number | null;
  createdAt: string;
  usages: PromoUsageEntry[];
  referralSignups?: PromoReferralEntry[];
}

/**
 * Generates a partner/affiliate ID from the assignee's first name + random digits
 * (e.g., "Vivek Sharma" -> "vivek4829"). Falls back to "partner" if unassigned.
 */
export function generatePartnerId(assignedTo?: string): string {
  const raw = String(assignedTo || "").trim();
  const isUnassigned = !raw || raw.toLowerCase() === "unassigned";
  let firstName = "partner";
  if (!isUnassigned) {
    const beforeAt = raw.includes("@") ? raw.split("@")[0] : raw;
    const token = beforeAt.split(/[\s._-]+/).find((t) => /[a-zA-Z0-9]/.test(t)) || "";
    const cleaned = token.replace(/[^a-zA-Z0-9]/g, "").toLowerCase().slice(0, 16);
    if (cleaned) firstName = cleaned;
  }
  const bytes = randomBytes(4);
  const num = 1000 + (bytes.readUInt32BE(0) % 9000);
  return `${firstName}${num}`;
}

/** Legacy IDs were derived from the assignee (often an email) or the code — insecure. */
function isLegacyPartnerId(record: PromoCodeRecord): boolean {
  const pid = String(record.partnerId || "").toUpperCase();
  if (!pid) return true;
  const ownerSlug = String(record.assignedTo || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (ownerSlug && pid === `PRT-${ownerSlug}`) return true;
  if (pid === `PRT-${String(record.code || "").toUpperCase()}`) return true;
  return false;
}

export function resolvePartnerId(record: PromoCodeRecord): string {
  return record.partnerId || "";
}

function isExpired(iso?: string | null): boolean {
  if (!iso) return false;
  const t = new Date(iso).getTime();
  return Number.isFinite(t) && t <= Date.now();
}

/** True if the referral link of this record should still attribute new signups. */
export function isReferralLinkLive(record: PromoCodeRecord): boolean {
  if (!record.isActive) return false;
  if (record.linkActive === false) return false;
  if (isExpired(record.linkExpiresAt)) return false;
  const linkSignups = (record.referralSignups || []).filter((r) => r.source === "referral_link").length;
  if (record.linkMaxSignups != null && linkSignups >= record.linkMaxSignups) return false;
  return true;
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

    // One-time migration: replace legacy partner IDs (which leaked emails/names) with
    // random opaque IDs. Codes for the same owner share one new ID. Persisted immediately
    // so the old email-based links stop working.
    let migrated = false;
    const ownerMap = new Map<string, string>();
    for (const c of parsed as PromoCodeRecord[]) {
      if (!isLegacyPartnerId(c)) {
        const owner = String(c.assignedTo || "").trim().toLowerCase();
        if (owner && owner !== "unassigned" && !ownerMap.has(owner)) ownerMap.set(owner, c.partnerId!);
      }
    }
    for (const c of parsed as PromoCodeRecord[]) {
      if (isLegacyPartnerId(c)) {
        const owner = String(c.assignedTo || "").trim().toLowerCase();
        const shareable = owner && owner !== "unassigned";
        let pid = shareable ? ownerMap.get(owner) : undefined;
        if (!pid) {
          pid = generatePartnerId();
          if (shareable) ownerMap.set(owner, pid);
        }
        c.partnerId = pid;
        migrated = true;
      }
    }
    if (migrated) {
      try {
        await prisma.broadcastNotification.update({
          where: { id: row.id },
          data: { message: JSON.stringify(parsed) },
        });
      } catch (e) {
        console.error("Partner ID migration save failed:", e);
      }
    }

    return parsed.map((c: PromoCodeRecord) => ({
      ...c,
      entryType: c.entryType === "affiliate" || !c.code ? "affiliate" : "code",
      partnerId: resolvePartnerId(c),
      expiresAt: c.expiresAt || null,
      linkActive: c.linkActive !== false,
      linkExpiresAt: c.linkExpiresAt || null,
      linkMaxSignups: c.linkMaxSignups == null ? null : Number(c.linkMaxSignups),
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
  const match = codes.find((c) => c.entryType !== "affiliate" && c.code && c.code.toUpperCase() === clean);
  if (!match) return { valid: false, error: "Invalid promo code." };
  if (!match.isActive) return { valid: false, error: "This promo code is currently inactive." };
  if (isExpired(match.expiresAt)) return { valid: false, error: "This promo code has expired." };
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
    // Only match the opaque partner ID, and only on records whose link is live.
    // Deleted / paused / expired / capped links therefore never attribute.
    const idx = codes.findIndex(
      (c) => resolvePartnerId(c).toUpperCase() === cleanRef && isReferralLinkLive(c)
    );
    if (idx === -1) return;

    const target = codes[idx];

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
