import { NextRequest, NextResponse } from "next/server";
import { getOpsActor } from "@/lib/admin-auth";
import {
  generatePartnerId,
  getPromoCodes,
  resolvePartnerId,
  savePromoCodes,
  PromoCodeRecord,
} from "@/lib/promo-codes";

function parseOptionalDate(v: any): string | null {
  if (v === null || v === undefined || v === "") return null;
  const d = new Date(v);
  return Number.isFinite(d.getTime()) ? d.toISOString() : null;
}

function parseOptionalLimit(v: any): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Math.floor(Number(v));
  return Number.isFinite(n) && n >= 1 ? n : null;
}

export async function GET() {
  const actor = await getOpsActor();
  if (!actor) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const codes = await getPromoCodes();
  return NextResponse.json({ codes });
}

export async function POST(req: NextRequest) {
  const actor = await getOpsActor();
  if (!actor) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const entryType: "code" | "affiliate" =
      body.entryType === "affiliate" ? "affiliate" : "code";
    const isAffiliateOnly = entryType === "affiliate";
    const code = isAffiliateOnly
      ? ""
      : String(body.code || "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
    const discountType: "percent" | "amount" =
      body.discountType === "amount" ? "amount" : "percent";
    const discountPercent = isAffiliateOnly
      ? 0
      : discountType === "percent"
      ? Math.min(100, Math.max(1, Number(body.discountPercent) || 0))
      : 0;
    const discountAmountInr = isAffiliateOnly
      ? 0
      : discountType === "amount"
      ? Math.max(1, Math.round(Number(body.discountAmountInr) || 0))
      : 0;
    const assignedTo = String(body.assignedTo || "").trim() || "Unassigned";
    const commissionPercent =
      body.commissionPercent === "" || body.commissionPercent === null || body.commissionPercent === undefined
        ? 0
        : Math.min(100, Math.max(0, Number(body.commissionPercent) || 0));
    const maxUses = isAffiliateOnly
      ? null
      : body.maxUses === "" || body.maxUses === null || body.maxUses === undefined
      ? null
      : Math.max(1, Math.floor(Number(body.maxUses)));
    const rawPlans = Array.isArray(body.applicablePlans)
      ? body.applicablePlans.map((p: any) => String(p).trim().toLowerCase()).filter(Boolean)
      : ["all"];
    const applicablePlans =
      isAffiliateOnly || rawPlans.length === 0 || rawPlans.includes("all") ? ["all"] : rawPlans;

    if (!isAffiliateOnly && (!code || code.length < 3)) {
      return NextResponse.json({ error: "Promo code must be at least 3 characters." }, { status: 400 });
    }

    const existing = await getPromoCodes();
    if (!isAffiliateOnly && existing.some((c) => c.code && c.code.toUpperCase() === code)) {
      return NextResponse.json({ error: `Promo code "${code}" already exists.` }, { status: 409 });
    }

    // Reuse the same partnerId (and affiliate referral link) for all codes assigned to the same partner
    const normalizedOwner = assignedTo.toLowerCase();
    const existingPartnerCode =
      normalizedOwner && normalizedOwner !== "unassigned"
        ? existing.find((c) => c.assignedTo.trim().toLowerCase() === normalizedOwner)
        : undefined;
    const existingPartnerIds = new Set(existing.map((c) => resolvePartnerId(c).toLowerCase()).filter(Boolean));
    let sharedPartnerId = existingPartnerCode
      ? resolvePartnerId(existingPartnerCode)
      : generatePartnerId(assignedTo);
    if (!existingPartnerCode) {
      while (existingPartnerIds.has(sharedPartnerId.toLowerCase())) {
        sharedPartnerId = generatePartnerId(assignedTo);
      }
    }

    const newRecord: PromoCodeRecord = {
      id: `promo_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      entryType,
      partnerId: sharedPartnerId,
      code,
      discountType,
      discountPercent,
      discountAmountInr,
      assignedTo,
      commissionPercent,
      applicablePlans,
      maxUses,
      usedCount: 0,
      totalRevenueInr: 0,
      totalDiscountInr: 0,
      totalCommissionInr: 0,
      isActive: true,
      expiresAt: parseOptionalDate(body.expiresAt),
      linkActive: existingPartnerCode ? existingPartnerCode.linkActive !== false : true,
      linkExpiresAt: existingPartnerCode
        ? existingPartnerCode.linkExpiresAt ?? null
        : parseOptionalDate(body.linkExpiresAt),
      linkMaxSignups: existingPartnerCode
        ? existingPartnerCode.linkMaxSignups ?? null
        : parseOptionalLimit(body.linkMaxSignups),
      createdAt: new Date().toISOString(),
      usages: [],
      referralSignups: [],
    };

    const updated = [newRecord, ...existing];
    await savePromoCodes(updated);
    return NextResponse.json({ code: newRecord, codes: updated }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Failed to create promo code" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const actor = await getOpsActor();
  if (!actor) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const id = String(body.id || "");
    const codes = await getPromoCodes();
    const idx = codes.findIndex((c) => c.id === id);
    if (idx === -1) {
      return NextResponse.json({ error: "Promo code not found" }, { status: 404 });
    }

    // Regenerate the referral link: issues a new random partner ID for every code
    // sharing the old one, so the previously shared link immediately stops working.
    if (body.action === "regenerateLink") {
      const oldPid = resolvePartnerId(codes[idx]);
      const existingPartnerIds = new Set(codes.map((c) => resolvePartnerId(c).toLowerCase()).filter(Boolean));
      let newPid = generatePartnerId(codes[idx].assignedTo);
      while (existingPartnerIds.has(newPid.toLowerCase())) {
        newPid = generatePartnerId(codes[idx].assignedTo);
      }
      for (let i = 0; i < codes.length; i++) {
        if (resolvePartnerId(codes[i]) === oldPid) codes[i] = { ...codes[i], partnerId: newPid };
      }
      await savePromoCodes(codes);
      return NextResponse.json({ code: codes[idx], codes });
    }

    let newCode: string | undefined;
    const isAffiliateRecord = codes[idx].entryType === "affiliate" || !codes[idx].code;
    if (!isAffiliateRecord && body.code !== undefined) {
      newCode = String(body.code).trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
      if (newCode.length < 3) {
        return NextResponse.json({ error: "Promo code must be at least 3 characters." }, { status: 400 });
      }
      if (codes.some((c, i) => i !== idx && c.code && c.code.toUpperCase() === newCode)) {
        return NextResponse.json({ error: `Promo code "${newCode}" already exists.` }, { status: 409 });
      }
    }

    codes[idx] = {
      ...codes[idx],
      ...(newCode ? { code: newCode } : {}),
      ...(body.expiresAt !== undefined ? { expiresAt: parseOptionalDate(body.expiresAt) } : {}),
      ...(body.linkActive !== undefined ? { linkActive: Boolean(body.linkActive) } : {}),
      ...(body.linkExpiresAt !== undefined ? { linkExpiresAt: parseOptionalDate(body.linkExpiresAt) } : {}),
      ...(body.linkMaxSignups !== undefined ? { linkMaxSignups: parseOptionalLimit(body.linkMaxSignups) } : {}),
      ...(body.isActive !== undefined ? { isActive: Boolean(body.isActive) } : {}),
      ...(body.assignedTo !== undefined ? { assignedTo: String(body.assignedTo).trim() } : {}),
      ...(body.discountType === "amount" || body.discountType === "percent"
        ? { discountType: body.discountType }
        : {}),
      ...(body.discountPercent !== undefined
        ? { discountPercent: Math.min(100, Math.max(0, Number(body.discountPercent))) }
        : {}),
      ...(body.discountAmountInr !== undefined
        ? { discountAmountInr: Math.max(0, Math.round(Number(body.discountAmountInr))) }
        : {}),
      ...(body.commissionPercent !== undefined
        ? { commissionPercent: Math.min(100, Math.max(0, Number(body.commissionPercent))) }
        : {}),
      ...(body.maxUses !== undefined
        ? { maxUses: body.maxUses === null || body.maxUses === "" ? null : Math.max(1, Math.floor(Number(body.maxUses))) }
        : {}),
      ...(Array.isArray(body.applicablePlans)
        ? {
            applicablePlans:
              body.applicablePlans.length === 0 || body.applicablePlans.includes("all")
                ? ["all"]
                : body.applicablePlans.map((p: any) => String(p).trim().toLowerCase()).filter(Boolean),
          }
        : {}),
    };

    // Link settings are per-link (partner ID), so sync them across all codes sharing it.
    if (
      body.linkActive !== undefined ||
      body.linkExpiresAt !== undefined ||
      body.linkMaxSignups !== undefined
    ) {
      const pid = resolvePartnerId(codes[idx]);
      for (let i = 0; i < codes.length; i++) {
        if (i !== idx && resolvePartnerId(codes[i]) === pid) {
          codes[i] = {
            ...codes[i],
            linkActive: codes[idx].linkActive,
            linkExpiresAt: codes[idx].linkExpiresAt,
            linkMaxSignups: codes[idx].linkMaxSignups,
          };
        }
      }
    }

    await savePromoCodes(codes);
    return NextResponse.json({ code: codes[idx], codes });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Failed to update promo code" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const actor = await getOpsActor();
  if (!actor) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const codes = await getPromoCodes();
  if (!codes.some((c) => c.id === id)) {
    return NextResponse.json({ error: "Promo code not found" }, { status: 404 });
  }
  const updated = codes.filter((c) => c.id !== id);
  await savePromoCodes(updated);
  return NextResponse.json({ codes: updated });
}
