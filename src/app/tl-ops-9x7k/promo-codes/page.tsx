"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Tag, Plus, Trash2, CheckCircle2, PauseCircle, Users, Percent, Link2, Copy, ChevronDown, ChevronUp, BarChart3, Pencil, RefreshCw, Link2Off, X } from "lucide-react";
import { toast } from "sonner";

interface PromoUsageEntry {
  userId: string;
  email: string;
  plan: string;
  amountPaidInr: number;
  discountInr: number;
  commissionInr: number;
  usedAt: string;
}

interface PromoReferralEntry {
  userId: string;
  email: string;
  fullName?: string;
  planType: string;
  loggedInAt: string;
  source: "referral_link" | "promo_code";
}

interface PromoCodeRow {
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
  expiresAt?: string | null;
  linkActive?: boolean;
  linkExpiresAt?: string | null;
  linkMaxSignups?: number | null;
  createdAt: string;
  usages?: PromoUsageEntry[];
  referralSignups?: PromoReferralEntry[];
}

const toDateInput = (iso?: string | null) => (iso ? new Date(iso).toISOString().slice(0, 10) : "");
// Date inputs are end-of-day inclusive (local time).
const fromDateInput = (v: string) => (v ? new Date(`${v}T23:59:59`).toISOString() : null);
const isPast = (iso?: string | null) => !!iso && new Date(iso).getTime() <= Date.now();

function linkStatus(row: PromoCodeRow): { live: boolean; label: string } {
  if (!row.isActive) return { live: false, label: "Off (code paused)" };
  if (row.linkActive === false) return { live: false, label: "Link disabled" };
  if (isPast(row.linkExpiresAt)) return { live: false, label: "Link expired" };
  const n = (row.referralSignups || []).filter((r) => r.source === "referral_link").length;
  if (row.linkMaxSignups != null && n >= row.linkMaxSignups) return { live: false, label: "Link limit reached" };
  return {
    live: true,
    label: row.linkMaxSignups != null ? `Live · ${n}/${row.linkMaxSignups}` : "Live",
  };
}

interface EditForm {
  code: string;
  discountType: "percent" | "amount";
  discountPercent: string;
  discountAmountInr: string;
  assignedTo: string;
  commissionPercent: string;
  maxUses: string;
  expiresAt: string;
  applicablePlans: string[];
  isActive: boolean;
  linkActive: boolean;
  linkExpiresAt: string;
  linkMaxSignups: string;
}

export default function AdminPromoCodesPage() {
  const [codes, setCodes] = useState<PromoCodeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"codes" | "partners">("codes");
  const [selectedPartnerFilter, setSelectedPartnerFilter] = useState<string>("all");
  const [expandedPartnerPaid, setExpandedPartnerPaid] = useState<Record<string, boolean>>({});
  const [expandedPartnerReferrals, setExpandedPartnerReferrals] = useState<Record<string, boolean>>({});

  const partnerSummaries = useMemo(() => {
    const map = new Map<
      string,
      {
        partnerName: string;
        partnerIds: string[];
        codes: string[];
        paidUsersCount: number;
        essentialUsersCount: number;
        totalLoginsCount: number;
        totalRevenueInr: number;
        totalCommissionInr: number;
        paidUsers: Array<PromoUsageEntry & { code: string }>;
        referralUsers: Array<PromoReferralEntry & { partnerId: string }>;
      }
    >();

    for (const row of codes) {
      const name = row.assignedTo || "Unassigned";
      const pid = row.partnerId || "";
      const existing = map.get(name) || {
        partnerName: name,
        partnerIds: [],
        codes: [],
        paidUsersCount: 0,
        essentialUsersCount: 0,
        totalLoginsCount: 0,
        totalRevenueInr: 0,
        totalCommissionInr: 0,
        paidUsers: [],
        referralUsers: [],
      };

      if (!existing.partnerIds.includes(pid)) existing.partnerIds.push(pid);
      if (row.code && !existing.codes.includes(row.code)) existing.codes.push(row.code);

      existing.paidUsersCount += row.usedCount || 0;
      existing.totalRevenueInr += Number(row.totalRevenueInr || 0);
      existing.totalCommissionInr += Number(row.totalCommissionInr || 0);

      for (const u of row.usages || []) {
        existing.paidUsers.push({ ...u, code: row.code });
      }
      for (const r of row.referralSignups || []) {
        existing.totalLoginsCount += 1;
        if (r.planType === "essential") existing.essentialUsersCount += 1;
        existing.referralUsers.push({ ...r, partnerId: pid });
      }

      map.set(name, existing);
    }

    return Array.from(map.values());
  }, [codes]);

  const visiblePartners = useMemo(() => {
    if (selectedPartnerFilter === "all") return partnerSummaries;
    return partnerSummaries.filter((p) => p.partnerName === selectedPartnerFilter);
  }, [partnerSummaries, selectedPartnerFilter]);

  const [createMode, setCreateMode] = useState<"code" | "affiliate">("code");
  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<"percent" | "amount">("percent");
  const [discountPercent, setDiscountPercent] = useState("20");
  const [discountAmountInr, setDiscountAmountInr] = useState("100");
  const [assignedTo, setAssignedTo] = useState("");
  const [commissionPercent, setCommissionPercent] = useState("10");
  const [maxUses, setMaxUses] = useState("");
  const [applicablePlans, setApplicablePlans] = useState<string[]>(["all"]);

  const PLAN_OPTIONS = [
    { key: "all", label: "All Plans" },
    { key: "pro_monthly", label: "Pro Monthly" },
    { key: "pro_yearly", label: "Pro Yearly" },
    { key: "premium_yearly", label: "Premium Yearly" },
  ] as const;

  const togglePlanTarget = (planKey: string) => {
    if (planKey === "all") {
      setApplicablePlans(["all"]);
      return;
    }
    setApplicablePlans((prev) => {
      const withoutAll = prev.filter((p) => p !== "all");
      const exists = withoutAll.includes(planKey);
      const next = exists ? withoutAll.filter((p) => p !== planKey) : [...withoutAll, planKey];
      return next.length === 0 ? ["all"] : next;
    });
  };

  const loadCodes = async () => {
    try {
      const res = await fetch("/api/admin/promo-codes", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setCodes(Array.isArray(data.codes) ? data.codes : []);
      }
    } catch {
      toast.error("Failed to load promo codes");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCodes();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (createMode === "code" && !code.trim()) {
      toast.error("Enter a promo code");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/admin/promo-codes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          createMode === "affiliate"
            ? {
                entryType: "affiliate",
                assignedTo: assignedTo.trim() || "Unassigned",
                commissionPercent: commissionPercent.trim() ? Number(commissionPercent) || 0 : 0,
              }
            : {
                entryType: "code",
                code: code.trim().toUpperCase(),
                discountType,
                discountPercent: discountType === "percent" ? Number(discountPercent) || 20 : 0,
                discountAmountInr: discountType === "amount" ? Number(discountAmountInr) || 100 : 0,
                assignedTo: assignedTo.trim() || "Unassigned",
                commissionPercent: Number(commissionPercent) || 0,
                applicablePlans,
                maxUses: maxUses.trim() ? Number(maxUses) : null,
              }
        ),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to create entry");
        return;
      }
      setCodes(data.codes || []);
      setCode("");
      setAssignedTo("");
      setMaxUses("");
      setApplicablePlans(["all"]);
      if (createMode === "affiliate") {
        setCommissionPercent("");
        toast.success(`Affiliate link created (${data.code.partnerId})`);
      } else {
        toast.success(`Promo code ${data.code.code} created`);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (row: PromoCodeRow) => {
    const res = await fetch("/api/admin/promo-codes", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: row.id, isActive: !row.isActive }),
    });
    if (res.ok) {
      const data = await res.json();
      setCodes(data.codes || []);
      const label = row.code || row.partnerId || "Affiliate link";
      toast.success(`${label} ${!row.isActive ? "activated" : "paused"}`);
    }
  };

  const handleDelete = async (row: PromoCodeRow) => {
    const label = row.code || row.partnerId || "this affiliate link";
    const siblings = codes.filter((c) => c.id !== row.id && c.partnerId === row.partnerId).length;
    const msg =
      `Permanently delete ${row.code ? `promo code ${row.code}` : `affiliate link (${label})`}? It will stop working immediately.` +
      (siblings > 0
        ? `\n\nNote: ${siblings} other entry(s) share this partner's referral link, so the link stays live. Disable or regenerate the link to kill it.`
        : `\n\nIts referral link will also stop working.`);
    if (!window.confirm(msg)) return;
    const res = await fetch(`/api/admin/promo-codes?id=${encodeURIComponent(row.id)}`, {
      method: "DELETE",
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setCodes(data.codes || []);
      toast.info(`${label} deleted`);
    } else {
      toast.error(data.error || "Failed to delete");
    }
  };

  const patchCode = async (payload: Record<string, any>, successMsg: string) => {
    const res = await fetch("/api/admin/promo-codes", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      toast.error(data.error || "Update failed");
      return false;
    }
    setCodes(data.codes || []);
    toast.success(successMsg);
    return true;
  };

  const handleToggleLink = (row: PromoCodeRow) =>
    patchCode(
      { id: row.id, linkActive: row.linkActive === false },
      row.linkActive === false ? "Referral link enabled" : "Referral link disabled"
    );

  const handleRegenerateLink = (row: PromoCodeRow) => {
    if (!window.confirm("Generate a new referral link? The old link will stop working immediately for all codes of this partner.")) return;
    patchCode({ id: row.id, action: "regenerateLink" }, "New referral link generated");
  };

  const [editRow, setEditRow] = useState<PromoCodeRow | null>(null);
  const [editForm, setEditForm] = useState<EditForm | null>(null);

  const openEdit = (row: PromoCodeRow) => {
    setEditRow(row);
    setEditForm({
      code: row.code,
      discountType: row.discountType === "amount" ? "amount" : "percent",
      discountPercent: String(row.discountPercent ?? 0),
      discountAmountInr: String(row.discountAmountInr ?? 0),
      assignedTo: row.assignedTo || "",
      commissionPercent: String(row.commissionPercent ?? 0),
      maxUses: row.maxUses == null ? "" : String(row.maxUses),
      expiresAt: toDateInput(row.expiresAt),
      applicablePlans: row.applicablePlans && row.applicablePlans.length ? row.applicablePlans : ["all"],
      isActive: row.isActive,
      linkActive: row.linkActive !== false,
      linkExpiresAt: toDateInput(row.linkExpiresAt),
      linkMaxSignups: row.linkMaxSignups == null ? "" : String(row.linkMaxSignups),
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editRow || !editForm) return;
    setSaving(true);
    try {
      const ok = await patchCode(
        {
          id: editRow.id,
          code: editForm.code,
          discountType: editForm.discountType,
          discountPercent: editForm.discountType === "percent" ? Number(editForm.discountPercent) || 0 : 0,
          discountAmountInr: editForm.discountType === "amount" ? Number(editForm.discountAmountInr) || 0 : 0,
          assignedTo: editForm.assignedTo.trim() || "Unassigned",
          commissionPercent: Number(editForm.commissionPercent) || 0,
          maxUses: editForm.maxUses.trim() ? Number(editForm.maxUses) : null,
          expiresAt: fromDateInput(editForm.expiresAt),
          applicablePlans: editForm.applicablePlans,
          isActive: editForm.isActive,
          linkActive: editForm.linkActive,
          linkExpiresAt: fromDateInput(editForm.linkExpiresAt),
          linkMaxSignups: editForm.linkMaxSignups.trim() ? Number(editForm.linkMaxSignups) : null,
        },
        "Promo code updated"
      );
      if (ok) {
        setEditRow(null);
        setEditForm(null);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="h-[calc(100dvh-6rem)] sm:h-[calc(100dvh-7rem)] lg:h-[calc(100dvh-8rem)] flex flex-col gap-4 max-w-6xl mx-auto min-h-0">
      {/* Header */}
      <div className="shrink-0 pb-3 border-b border-border/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Tag size={20} className="text-primary" />
            Promo Codes &amp; Partner Commissions
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Create discount codes, copy unified referral links, and track conversions per partner.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-secondary/70 border border-border self-start shrink-0">
          <button
            type="button"
            onClick={() => setViewMode("codes")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              viewMode === "codes"
                ? "bg-card text-foreground shadow-xs border border-border"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Tag size={13} />
            <span>Codes &amp; Links</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("partners")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              viewMode === "partners"
                ? "bg-card text-foreground shadow-xs border border-border"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <BarChart3 size={13} />
            <span>Partner Breakdown ({partnerSummaries.length})</span>
          </button>
        </div>
      </div>

      {viewMode === "partners" ? (
        <div className="flex-1 min-h-0 overflow-y-auto space-y-4 pr-1">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-card border border-border rounded-2xl p-4">
            <div>
              <h2 className="text-sm font-bold text-foreground">Per-Partner Paid vs Free User Breakdown</h2>
              <p className="text-[11px] text-muted-foreground">
                Select a partner to inspect every Pro/Premium conversion and Essential (Free) login attributed to their ID.
              </p>
            </div>
            <select
              value={selectedPartnerFilter}
              onChange={(e) => setSelectedPartnerFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-border bg-secondary/40 text-xs font-semibold text-foreground cursor-pointer"
            >
              <option value="all">All Partners ({partnerSummaries.length})</option>
              {partnerSummaries.map((p) => (
                <option key={p.partnerName} value={p.partnerName}>
                  {p.partnerName}
                </option>
              ))}
            </select>
          </div>

          {visiblePartners.length === 0 ? (
            <div className="rounded-2xl border border-border bg-card p-8 text-center text-xs text-muted-foreground">
              No partner data yet. Create a promo code first to generate a Partner ID and Referral Link.
            </div>
          ) : (
            <div className="space-y-4">
              {visiblePartners.map((p) => (
                <div key={p.partnerName} className="rounded-2xl border border-border bg-card p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/60 pb-3">
                      <div>
                        <h3 className="text-base font-bold text-foreground">{p.partnerName}</h3>
                        <div className="text-[11px] font-mono text-muted-foreground">
                          Partner ID: {p.partnerIds[0]} · Codes: {p.codes.length > 0 ? p.codes.join(", ") : "Affiliate Link Only"}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                        <button
                          type="button"
                          onClick={async () => {
                            const link = `${window.location.origin}/?ref=${encodeURIComponent(p.partnerIds[0])}`;
                            try {
                              await navigator.clipboard.writeText(link);
                              toast.success(`Affiliate link copied (${p.partnerIds[0]})`);
                            } catch {
                              toast.error("Could not copy link");
                            }
                          }}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-secondary hover:bg-secondary/80 border border-border text-[11px] font-mono text-foreground cursor-pointer"
                        >
                          <Link2 size={11} className="text-primary" />
                          <span>Copy Affiliate Link</span>
                          <Copy size={10} className="text-muted-foreground" />
                        </button>
                        <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-500 font-bold">
                          {p.paidUsersCount} Paid Users
                        </span>
                        <span className="px-2.5 py-1 rounded-lg bg-primary/15 text-primary font-bold">
                          {p.essentialUsersCount} Essential (Free) Users
                        </span>
                        <span className="px-2.5 py-1 rounded-lg bg-secondary text-foreground font-semibold">
                          ₹{p.totalCommissionInr.toLocaleString("en-IN")} Commission
                        </span>
                      </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <h4 className="text-[11px] font-bold uppercase tracking-wider text-emerald-500">
                        Came via Promo Code ({p.paidUsers.length})
                      </h4>
                      {p.paidUsers.length === 0 ? (
                        <p className="text-[11px] text-muted-foreground">No paid conversions yet.</p>
                      ) : (
                        <div className="space-y-1.5">
                          {(expandedPartnerPaid[p.partnerName] ? p.paidUsers : p.paidUsers.slice(0, 2)).map((u, idx) => (
                            <div
                              key={`${u.userId}-${idx}`}
                              className="flex items-center justify-between px-3 py-2 rounded-xl bg-secondary/30 border border-border text-[11px]"
                            >
                              <div>
                                <span className="font-semibold text-foreground">{u.email}</span>
                                <span className="ml-2 font-mono text-[10px] uppercase text-emerald-500">
                                  {u.plan} · {u.code}
                                </span>
                              </div>
                              <span className="font-mono text-muted-foreground">
                                ₹{u.amountPaidInr} (Comm ₹{u.commissionInr})
                              </span>
                            </div>
                          ))}
                          {p.paidUsers.length > 2 && (
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedPartnerPaid((prev) => ({
                                  ...prev,
                                  [p.partnerName]: !prev[p.partnerName],
                                }))
                              }
                              className="w-full py-1.5 rounded-xl border border-dashed border-border text-[11px] font-semibold text-muted-foreground hover:text-foreground hover:bg-secondary/30 transition-colors cursor-pointer"
                            >
                              {expandedPartnerPaid[p.partnerName]
                                ? "Show less"
                                : `Show more (${p.paidUsers.length - 2} more)`}
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-[11px] font-bold uppercase tracking-wider text-primary">
                        Came via Affiliate Link ({p.referralUsers.length})
                      </h4>
                      {p.referralUsers.length === 0 ? (
                        <p className="text-[11px] text-muted-foreground">
                          No referral link logins yet (raw clicks without account login are ignored).
                        </p>
                      ) : (
                        <div className="space-y-1.5">
                          {(expandedPartnerReferrals[p.partnerName] ? p.referralUsers : p.referralUsers.slice(0, 2)).map((r, idx) => (
                            <div
                              key={`${r.userId}-${idx}`}
                              className="flex items-center justify-between px-3 py-2 rounded-xl bg-secondary/30 border border-border text-[11px]"
                            >
                              <div>
                                <span className="font-semibold text-foreground">{r.email}</span>
                                <span
                                  className={`ml-2 font-mono text-[10px] uppercase px-1.5 py-0.5 rounded ${
                                    r.planType === "essential"
                                      ? "bg-secondary text-muted-foreground"
                                      : "bg-emerald-500/15 text-emerald-500"
                                  }`}
                                >
                                  {r.planType}
                                </span>
                              </div>
                              <span className="font-mono text-[10px] text-muted-foreground" title="User signup date">
                                {r.partnerId} · {new Date(r.loggedInAt).toLocaleDateString("en-IN")}
                              </span>
                            </div>
                          ))}
                          {p.referralUsers.length > 2 && (
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedPartnerReferrals((prev) => ({
                                  ...prev,
                                  [p.partnerName]: !prev[p.partnerName],
                                }))
                              }
                              className="w-full py-1.5 rounded-xl border border-dashed border-border text-[11px] font-semibold text-muted-foreground hover:text-foreground hover:bg-secondary/30 transition-colors cursor-pointer"
                            >
                              {expandedPartnerReferrals[p.partnerName]
                                ? "Show less"
                                : `Show more (${p.referralUsers.length - 2} more)`}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="flex-1 min-h-0 flex flex-col gap-4">

      {/* Create Promo Code / Affiliate Link Form */}
      <form
        onSubmit={handleCreate}
        className="rounded-2xl border border-border bg-card p-4 sm:p-5 space-y-3.5 shadow-xs"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-border/60">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            Create Mode
          </span>
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-secondary/70 border border-border self-start">
            <button
              type="button"
              onClick={() => {
                setCreateMode("code");
                if (commissionPercent === "") setCommissionPercent("10");
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                createMode === "code"
                  ? "bg-card text-foreground shadow-xs border border-border"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Tag size={12} />
              <span>Discount Code</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setCreateMode("affiliate");
                if (commissionPercent === "10") setCommissionPercent("");
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                createMode === "affiliate"
                  ? "bg-card text-foreground shadow-xs border border-border"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Link2 size={12} />
              <span>Affiliate Link Only</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
          {createMode === "code" && (
            <>
              <div className="lg:col-span-2">
                <label className="text-[11px] font-semibold uppercase text-muted-foreground block mb-1">
                  Code
                </label>
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="VIVEK20"
                  required
                  className="w-full h-9 px-3 rounded-xl bg-secondary/40 border border-border text-xs font-mono uppercase text-foreground outline-none focus:border-primary"
                />
              </div>

              <div className="lg:col-span-2">
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-semibold uppercase text-muted-foreground">
                    {discountType === "amount" ? "Amount (₹)" : "Discount %"}
                  </label>
                  <div className="inline-flex rounded-lg bg-secondary/70 border border-border p-0.5 text-[10px] font-bold">
                    <button
                      type="button"
                      onClick={() => setDiscountType("percent")}
                      className={`px-1.5 py-0.5 rounded cursor-pointer transition-colors ${
                        discountType === "percent"
                          ? "bg-card text-foreground shadow-2xs"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      %
                    </button>
                    <button
                      type="button"
                      onClick={() => setDiscountType("amount")}
                      className={`px-1.5 py-0.5 rounded cursor-pointer transition-colors ${
                        discountType === "amount"
                          ? "bg-card text-foreground shadow-2xs"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      ₹
                    </button>
                  </div>
                </div>
                {discountType === "amount" ? (
                  <input
                    type="number"
                    min={1}
                    value={discountAmountInr}
                    onChange={(e) => setDiscountAmountInr(e.target.value)}
                    required
                    placeholder="100"
                    className="w-full h-9 px-3 rounded-xl bg-secondary/40 border border-border text-xs font-mono text-foreground outline-none focus:border-primary"
                  />
                ) : (
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={discountPercent}
                    onChange={(e) => setDiscountPercent(e.target.value)}
                    required
                    className="w-full h-9 px-3 rounded-xl bg-secondary/40 border border-border text-xs font-mono text-foreground outline-none focus:border-primary"
                  />
                )}
              </div>
            </>
          )}

          <div className={createMode === "affiliate" ? "lg:col-span-6" : "lg:col-span-4"}>
            <label className="text-[11px] font-semibold uppercase text-muted-foreground block mb-1">
              Assigned To (Partner / Email)
            </label>
            <input
              type="text"
              value={assignedTo}
              onChange={(e) => setAssignedTo(e.target.value)}
              placeholder="e.g. Rahul (rahul@gmail.com)"
              className="w-full h-9 px-3 rounded-xl bg-secondary/40 border border-border text-xs text-foreground outline-none focus:border-primary"
            />
          </div>

          <div className={createMode === "affiliate" ? "lg:col-span-3" : "lg:col-span-2"}>
            <label className="text-[11px] font-semibold uppercase text-muted-foreground block mb-1">
              {createMode === "affiliate" ? "Commission % (Optional)" : "Commission %"}
            </label>
            <input
              type="number"
              min={0}
              max={100}
              value={commissionPercent}
              onChange={(e) => setCommissionPercent(e.target.value)}
              placeholder={createMode === "affiliate" ? "Optional (0%)" : "10"}
              title="Partner Commission %"
              className="w-full h-9 px-3 rounded-xl bg-secondary/40 border border-border text-xs font-mono text-foreground outline-none focus:border-primary"
            />
          </div>

          {createMode === "code" ? (
            <div className="lg:col-span-2">
              <label className="text-[11px] font-semibold uppercase text-muted-foreground block mb-1">
                Max Uses
              </label>
              <input
                type="number"
                min={1}
                value={maxUses}
                onChange={(e) => setMaxUses(e.target.value)}
                placeholder="Unlimited (∞)"
                title="Max redemptions (leave blank for unlimited)"
                className="w-full h-9 px-3 rounded-xl bg-secondary/40 border border-border text-xs font-mono text-foreground outline-none focus:border-primary"
              />
            </div>
          ) : (
            <div className="lg:col-span-3 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="w-full h-9 px-4 rounded-xl bg-foreground text-background text-xs font-bold hover:opacity-90 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Link2 size={14} />
                <span>{saving ? "Creating..." : "Create Affiliate Link"}</span>
              </button>
            </div>
          )}
        </div>

        {createMode === "code" && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2.5 border-t border-border/60">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-muted-foreground mr-1">
                Valid on plans:
              </span>
              {PLAN_OPTIONS.map((opt) => {
                const active = applicablePlans.includes(opt.key);
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => togglePlanTarget(opt.key)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                      active
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-secondary/50 text-muted-foreground border-border hover:text-foreground"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <button
              type="submit"
              disabled={saving}
              className="h-9 px-4 rounded-xl bg-foreground text-background text-xs font-bold hover:opacity-90 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
            >
              <Plus size={14} />
              <span>{saving ? "Creating..." : "Create Code"}</span>
            </button>
          </div>
        )}
      </form>

      {/* Promo Codes Table with Sticky Header & Expandable Dropdowns */}
      <div className="flex-1 min-h-[240px] flex flex-col rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
        <div className="flex-1 min-h-0 overflow-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="sticky top-0 z-10 bg-card border-b border-border text-[11px] uppercase font-mono text-muted-foreground">
              <tr>
                <th className="py-3 px-4 whitespace-nowrap">Code &amp; Discount</th>
                <th className="py-3 px-4 whitespace-nowrap">Partner</th>
                <th className="py-3 px-4 whitespace-nowrap">Usage &amp; Commission</th>
                <th className="py-3 px-4 whitespace-nowrap">Status</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-muted-foreground">
                    Loading promo codes...
                  </td>
                </tr>
              ) : codes.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-muted-foreground">
                    No promo codes created yet.
                  </td>
                </tr>
              ) : (
                codes.map((row) => {
                  const pid = row.partnerId || "";
                  const ls = linkStatus(row);
                  const codeExpired = isPast(row.expiresAt);
                  const referrals = row.referralSignups || [];
                  const essentialCount = referrals.filter((r) => r.planType === "essential").length;
                  const totalLogins = referrals.length;
                  const isExpanded = expandedId === row.id;

                  return (
                    <React.Fragment key={row.id}>
                      <tr className="hover:bg-secondary/20 transition-colors">
                        <td className="py-3 px-4 whitespace-nowrap">
                          {row.entryType === "affiliate" || !row.code ? (
                            <div className="flex items-center gap-2">
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/15 text-primary font-mono text-[10.5px] font-bold">
                                <Link2 size={10} />
                                Affiliate Link
                              </span>
                              <span className="font-mono text-xs text-muted-foreground">/?ref={pid}</span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-foreground text-sm">{row.code}</span>
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-mono text-[10.5px] font-bold">
                                {row.discountType === "amount" ? (
                                  <>₹{Number(row.discountAmountInr || 0).toLocaleString("en-IN")} OFF</>
                                ) : (
                                  <>
                                    <Percent size={10} />
                                    {row.discountPercent}% OFF
                                  </>
                                )}
                              </span>
                            </div>
                          )}
                        </td>

                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-1.5 font-semibold text-foreground">
                            <Users size={12} className="text-muted-foreground shrink-0" />
                            <span>{row.assignedTo}</span>
                          </div>
                          <div className="text-[10.5px] font-mono text-muted-foreground mt-0.5">
                            ID: {pid}
                          </div>
                        </td>

                        <td className="py-3 px-4 font-mono whitespace-nowrap">
                          <div>
                            <span className="font-bold text-emerald-500">{row.usedCount}</span>
                            <span className="text-muted-foreground"> / {row.maxUses ?? "∞"} paid</span>
                            <span className="text-muted-foreground ml-2">
                              · {essentialCount} free · {totalLogins} logins
                            </span>
                          </div>
                          <div className="text-[11px] text-muted-foreground mt-0.5">
                            Comm: <span className="text-foreground font-semibold">{row.commissionPercent}%</span>{" "}
                            (₹{Number(row.totalCommissionInr || 0).toLocaleString("en-IN")})
                          </div>
                        </td>

                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleToggleActive(row)}
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold cursor-pointer ${
                                row.isActive
                                  ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                                  : "bg-secondary text-muted-foreground"
                              }`}
                            >
                              {row.isActive ? <CheckCircle2 size={11} /> : <PauseCircle size={11} />}
                              {row.isActive ? "Active" : "Paused"}
                            </button>
                            {codeExpired && (
                              <span className="text-[10px] text-rose-500 font-semibold">Expired</span>
                            )}
                            {!codeExpired && row.expiresAt && (
                              <span className="text-[10px] text-muted-foreground">
                                Until {new Date(row.expiresAt).toLocaleDateString("en-IN")}
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setExpandedId(isExpanded ? null : row.id)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                                isExpanded
                                  ? "bg-primary text-primary-foreground border-primary"
                                  : "bg-secondary/70 hover:bg-secondary text-foreground border-border"
                              }`}
                              title="View referral link, plans & attributed users"
                            >
                              <span>Details</span>
                              {isExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                            </button>
                            <button
                              type="button"
                              onClick={() => openEdit(row)}
                              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary cursor-pointer"
                              title="Edit promo code / link limits"
                            >
                              <Pencil size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(row)}
                              className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                              title="Delete promo code"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-secondary/15">
                          <td colSpan={5} className="px-5 py-4 space-y-4">
                            {/* Referral Link & Applicable Plans Bar */}
                            <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-card border border-border">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                                  Referral Link:
                                </span>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const link = `${window.location.origin}/?ref=${encodeURIComponent(pid)}`;
                                    try {
                                      await navigator.clipboard.writeText(link);
                                      toast.success(`Referral link copied (${pid})`);
                                    } catch {
                                      toast.error("Could not copy link");
                                    }
                                  }}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-secondary/60 hover:bg-secondary border border-border text-[11px] font-mono text-foreground cursor-pointer"
                                  title={`/?ref=${pid}`}
                                >
                                  <Link2 size={11} className="text-primary" />
                                  <span>/?ref={pid}</span>
                                  <Copy size={10} className="text-muted-foreground" />
                                </button>
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                    ls.live ? "bg-emerald-500/15 text-emerald-500" : "bg-rose-500/15 text-rose-500"
                                  }`}
                                >
                                  {ls.label}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleToggleLink(row)}
                                  className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary cursor-pointer"
                                  title={row.linkActive === false ? "Enable referral link" : "Disable referral link"}
                                >
                                  {row.linkActive === false ? <Link2 size={13} /> : <Link2Off size={13} />}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRegenerateLink(row)}
                                  className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary cursor-pointer"
                                  title="Regenerate link (old link stops working)"
                                >
                                  <RefreshCw size={13} />
                                </button>
                              </div>

                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mr-1">
                                  Plans:
                                </span>
                                {(row.applicablePlans && row.applicablePlans.length > 0
                                  ? row.applicablePlans
                                  : ["all"]
                                ).map((planKey) => (
                                  <span
                                    key={planKey}
                                    className="px-2 py-0.5 rounded bg-secondary text-[10px] font-semibold text-foreground border border-border/70"
                                  >
                                    {PLAN_OPTIONS.find((o) => o.key === planKey)?.label || planKey}
                                  </span>
                                ))}
                              </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div className="space-y-2">
                                <h4 className="text-[11px] font-bold uppercase tracking-wider text-emerald-500">
                                  Paid Users (Used Promo Code: {row.code})
                                </h4>
                                {!row.usages || row.usages.length === 0 ? (
                                  <p className="text-[11px] text-muted-foreground">No paid redemptions yet.</p>
                                ) : (
                                  <div className="space-y-1.5">
                                    {row.usages.map((u, i) => (
                                      <div
                                        key={`${u.userId}-${i}`}
                                        className="flex items-center justify-between px-3 py-2 rounded-xl bg-card border border-border text-[11px]"
                                      >
                                        <div>
                                          <span className="font-semibold text-foreground">{u.email}</span>
                                          <span className="ml-2 uppercase font-mono text-[10px] text-emerald-500">
                                            {u.plan}
                                          </span>
                                        </div>
                                        <div className="font-mono text-muted-foreground">
                                          Paid ₹{u.amountPaidInr} · Comm ₹{u.commissionInr}
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>

                              <div className="space-y-2">
                                <h4 className="text-[11px] font-bold uppercase tracking-wider text-primary">
                                  Logged-In Referral Users (Partner ID: {pid})
                                </h4>
                                {referrals.length === 0 ? (
                                  <p className="text-[11px] text-muted-foreground">
                                    No users have logged in via this referral link yet (link clicks alone are not counted).
                                  </p>
                                ) : (
                                  <div className="space-y-1.5">
                                    {referrals.map((r, i) => (
                                      <div
                                        key={`${r.userId}-${i}`}
                                        className="flex items-center justify-between px-3 py-2 rounded-xl bg-card border border-border text-[11px]"
                                      >
                                        <div>
                                          <span className="font-semibold text-foreground">{r.email}</span>
                                          <span
                                            className={`ml-2 uppercase font-mono text-[10px] px-1.5 py-0.5 rounded ${
                                              r.planType === "essential"
                                                ? "bg-secondary text-muted-foreground"
                                                : "bg-emerald-500/15 text-emerald-500"
                                            }`}
                                          >
                                            {r.planType}
                                          </span>
                                        </div>
                                        <div className="font-mono text-[10px] text-muted-foreground">
                                          {new Date(r.loggedInAt).toLocaleDateString("en-IN", {
                                            day: "2-digit",
                                            month: "short",
                                            year: "numeric",
                                          })}
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
        </div>
      )}

      {editRow && editForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => { setEditRow(null); setEditForm(null); }}
        >
          <form
            onSubmit={handleSaveEdit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[90dvh] overflow-auto rounded-2xl border border-border bg-card p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-foreground">
                Edit {editRow.code || `Affiliate Link (${editRow.partnerId})`}
              </h2>
              <button type="button" onClick={() => { setEditRow(null); setEditForm(null); }} className="p-1 rounded hover:bg-secondary cursor-pointer">
                <X size={16} />
              </button>
            </div>

            {(() => {
              const f = editForm;
              const set = (patch: Partial<EditForm>) => setEditForm({ ...f, ...patch });
              const inputCls = "w-full h-9 px-3 rounded-xl bg-secondary/40 border border-border text-xs text-foreground outline-none focus:border-primary";
              const labelCls = "text-[11px] font-semibold uppercase text-muted-foreground block mb-1";
              return (
                <>
                  {editRow.entryType === "affiliate" || !editRow.code ? (
                    <div className="space-y-3">
                      <h3 className="text-[11px] font-bold uppercase tracking-wider text-primary">Partner &amp; Commission</h3>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className={labelCls}>Assigned To</label>
                          <input className={inputCls} value={f.assignedTo} onChange={(e) => set({ assignedTo: e.target.value })} />
                        </div>
                        <div>
                          <label className={labelCls}>Commission % (Optional)</label>
                          <input type="number" min={0} max={100} className={inputCls} placeholder="0" value={f.commissionPercent} onChange={(e) => set({ commissionPercent: e.target.value })} />
                        </div>
                      </div>
                    </div>
                  ) : (
                  <div className="space-y-3">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-primary">Promo Code</h3>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className={labelCls}>Code</label>
                        <input className={`${inputCls} font-mono uppercase`} value={f.code} onChange={(e) => set({ code: e.target.value.toUpperCase() })} required />
                      </div>
                      <div>
                        <label className={labelCls}>Assigned To</label>
                        <input className={inputCls} value={f.assignedTo} onChange={(e) => set({ assignedTo: e.target.value })} />
                      </div>
                      <div>
                        <label className={labelCls}>Discount type</label>
                        <select className={inputCls} value={f.discountType} onChange={(e) => set({ discountType: e.target.value as any })}>
                          <option value="percent">Percent (%)</option>
                          <option value="amount">Fixed (₹)</option>
                        </select>
                      </div>
                      <div>
                        <label className={labelCls}>{f.discountType === "amount" ? "Amount (₹)" : "Discount %"}</label>
                        {f.discountType === "amount" ? (
                          <input type="number" min={1} className={inputCls} value={f.discountAmountInr} onChange={(e) => set({ discountAmountInr: e.target.value })} required />
                        ) : (
                          <input type="number" min={1} max={100} className={inputCls} value={f.discountPercent} onChange={(e) => set({ discountPercent: e.target.value })} required />
                        )}
                      </div>
                      <div>
                        <label className={labelCls}>Commission %</label>
                        <input type="number" min={0} max={100} className={inputCls} value={f.commissionPercent} onChange={(e) => set({ commissionPercent: e.target.value })} />
                      </div>
                      <div>
                        <label className={labelCls}>Max uses (used {editRow.usedCount})</label>
                        <input type="number" min={1} className={inputCls} placeholder="Unlimited" value={f.maxUses} onChange={(e) => set({ maxUses: e.target.value })} />
                      </div>
                      <div>
                        <label className={labelCls}>Code expires on</label>
                        <input type="date" className={inputCls} value={f.expiresAt} onChange={(e) => set({ expiresAt: e.target.value })} />
                      </div>
                      <label className="flex items-center gap-2 text-xs font-semibold text-foreground mt-5 cursor-pointer">
                        <input type="checkbox" checked={f.isActive} onChange={(e) => set({ isActive: e.target.checked })} />
                        Code active
                      </label>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {PLAN_OPTIONS.map((opt) => {
                        const active = f.applicablePlans.includes(opt.key);
                        return (
                          <button
                            key={opt.key}
                            type="button"
                            onClick={() => {
                              if (opt.key === "all") return set({ applicablePlans: ["all"] });
                              const without = f.applicablePlans.filter((p) => p !== "all");
                              const next = without.includes(opt.key) ? without.filter((p) => p !== opt.key) : [...without, opt.key];
                              set({ applicablePlans: next.length ? next : ["all"] });
                            }}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                              active ? "bg-primary text-primary-foreground border-primary" : "bg-secondary/50 text-muted-foreground border-border"
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  )}

                  <div className="space-y-3 pt-3 border-t border-border/60">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-primary">Referral Link</h3>
                    <p className="text-[10px] text-muted-foreground font-mono">/?ref={editRow.partnerId} · applies to all codes of this partner</p>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className={labelCls}>Max link signups</label>
                        <input type="number" min={1} className={inputCls} placeholder="Unlimited" value={f.linkMaxSignups} onChange={(e) => set({ linkMaxSignups: e.target.value })} />
                      </div>
                      <div>
                        <label className={labelCls}>Link expires on</label>
                        <input type="date" className={inputCls} value={f.linkExpiresAt} onChange={(e) => set({ linkExpiresAt: e.target.value })} />
                      </div>
                      <label className="flex items-center gap-2 text-xs font-semibold text-foreground cursor-pointer">
                        <input type="checkbox" checked={f.linkActive} onChange={(e) => set({ linkActive: e.target.checked })} />
                        Link active
                      </label>
                    </div>
                  </div>
                </>
              );
            })()}

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => { setEditRow(null); setEditForm(null); }} className="h-9 px-4 rounded-xl border border-border text-xs font-semibold cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="h-9 px-4 rounded-xl bg-foreground text-background text-xs font-bold cursor-pointer disabled:opacity-50">
                {saving ? "Saving..." : "Save changes"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
