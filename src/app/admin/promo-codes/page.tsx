"use client";

import React, { useEffect, useState } from "react";
import { Tag, Plus, Trash2, CheckCircle2, PauseCircle, Users, Percent } from "lucide-react";
import { toast } from "sonner";

interface PromoCodeRow {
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
}

export default function AdminPromoCodesPage() {
  const [codes, setCodes] = useState<PromoCodeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [code, setCode] = useState("");
  const [discountPercent, setDiscountPercent] = useState("20");
  const [assignedTo, setAssignedTo] = useState("");
  const [commissionPercent, setCommissionPercent] = useState("10");
  const [maxUses, setMaxUses] = useState("");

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
    if (!code.trim()) {
      toast.error("Enter a promo code");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/admin/promo-codes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: code.trim().toUpperCase(),
          discountPercent: Number(discountPercent) || 20,
          assignedTo: assignedTo.trim() || "Unassigned",
          commissionPercent: Number(commissionPercent) || 0,
          maxUses: maxUses.trim() ? Number(maxUses) : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to create promo code");
        return;
      }
      setCodes(data.codes || []);
      setCode("");
      setAssignedTo("");
      setMaxUses("");
      toast.success(`Promo code ${data.code.code} created`);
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
      toast.success(`${row.code} ${!row.isActive ? "activated" : "paused"}`);
    }
  };

  const handleDelete = async (row: PromoCodeRow) => {
    const res = await fetch(`/api/admin/promo-codes?id=${encodeURIComponent(row.id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      const data = await res.json();
      setCodes(data.codes || []);
      toast.info(`${row.code} deleted`);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <Tag size={20} className="text-primary" />
          Promo Codes &amp; Partner Commissions
        </h1>
        <p className="text-xs text-muted-foreground mt-1">
          Create discount codes, assign them to partners/promoters, set usage caps, and track redemptions &amp; commissions.
        </p>
      </div>

      {/* Create Promo Code Form */}
      <form
        onSubmit={handleCreate}
        className="rounded-2xl border border-border bg-card p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end"
      >
        <div>
          <label className="text-[11px] font-semibold uppercase text-muted-foreground block mb-1">
            Code
          </label>
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="VIVEK20"
            required
            className="w-full px-3 py-2 rounded-xl bg-secondary/40 border border-border text-xs font-mono uppercase text-foreground"
          />
        </div>
        <div>
          <label className="text-[11px] font-semibold uppercase text-muted-foreground block mb-1">
            Discount %
          </label>
          <input
            type="number"
            min={1}
            max={100}
            value={discountPercent}
            onChange={(e) => setDiscountPercent(e.target.value)}
            required
            className="w-full px-3 py-2 rounded-xl bg-secondary/40 border border-border text-xs font-mono text-foreground"
          />
        </div>
        <div className="lg:col-span-2">
          <label className="text-[11px] font-semibold uppercase text-muted-foreground block mb-1">
            Assigned To (Partner / Email)
          </label>
          <input
            type="text"
            value={assignedTo}
            onChange={(e) => setAssignedTo(e.target.value)}
            placeholder="e.g. Rahul (rahul@gmail.com)"
            className="w-full px-3 py-2 rounded-xl bg-secondary/40 border border-border text-xs text-foreground"
          />
        </div>
        <div>
          <label className="text-[11px] font-semibold uppercase text-muted-foreground block mb-1">
            Commission % / Max Uses
          </label>
          <div className="grid grid-cols-2 gap-1.5">
            <input
              type="number"
              min={0}
              max={100}
              value={commissionPercent}
              onChange={(e) => setCommissionPercent(e.target.value)}
              placeholder="10%"
              title="Partner Commission %"
              className="w-full px-2.5 py-2 rounded-xl bg-secondary/40 border border-border text-xs font-mono text-foreground"
            />
            <input
              type="number"
              min={1}
              value={maxUses}
              onChange={(e) => setMaxUses(e.target.value)}
              placeholder="∞"
              title="Max redemptions (leave blank for unlimited)"
              className="w-full px-2.5 py-2 rounded-xl bg-secondary/40 border border-border text-xs font-mono text-foreground"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="px-4 py-2 rounded-xl bg-foreground text-background text-xs font-bold hover:opacity-90 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <Plus size={14} />
          <span>{saving ? "Creating..." : "Create Code"}</span>
        </button>
      </form>

      {/* Promo Codes Table */}
      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-secondary/50 border-b border-border text-[11px] uppercase font-mono text-muted-foreground">
              <tr>
                <th className="py-3 px-4">Code</th>
                <th className="py-3 px-4">Discount</th>
                <th className="py-3 px-4">Assigned To</th>
                <th className="py-3 px-4">Usage</th>
                <th className="py-3 px-4">Commission</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-muted-foreground">
                    Loading promo codes...
                  </td>
                </tr>
              ) : codes.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-muted-foreground">
                    No promo codes created yet.
                  </td>
                </tr>
              ) : (
                codes.map((row) => (
                  <tr key={row.id} className="hover:bg-secondary/20">
                    <td className="py-3 px-4 font-mono font-bold text-foreground">{row.code}</td>
                    <td className="py-3 px-4 font-mono text-emerald-500 font-bold">
                      <span className="inline-flex items-center gap-1">
                        <Percent size={11} />
                        {row.discountPercent}% OFF
                      </span>
                    </td>
                    <td className="py-3 px-4 text-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <Users size={12} className="text-muted-foreground" />
                        {row.assignedTo}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono">
                      <span className="font-bold text-foreground">{row.usedCount}</span>
                      <span className="text-muted-foreground"> / {row.maxUses ?? "∞"}</span>
                    </td>
                    <td className="py-3 px-4 font-mono">
                      <span className="text-foreground font-semibold">{row.commissionPercent}%</span>
                      <span className="text-muted-foreground ml-1.5">
                        (₹{Number(row.totalCommissionInr || 0).toLocaleString("en-IN")})
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(row)}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                          row.isActive
                            ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                            : "bg-secondary text-muted-foreground"
                        }`}
                      >
                        {row.isActive ? <CheckCircle2 size={11} /> : <PauseCircle size={11} />}
                        {row.isActive ? "Active" : "Paused"}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(row)}
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                        title="Delete promo code"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
