'use client';

import React, { useEffect, useState } from "react";
import { DollarSign, Plus, Trash2, Save, RotateCcw, Loader2, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import {
  DEFAULT_PRICING_CONFIG,
  type DynamicPricingConfig,
  type PlanConfigItem,
} from "@/lib/pricing-defaults";

type PlanSectionKey = "basic" | "proMonthly" | "proYearly" | "premium";

const PLAN_SECTIONS: { key: PlanSectionKey; label: string; subtitle: string }[] = [
  { key: "basic", label: "Essential Plan", subtitle: "Free forever tier" },
  { key: "proMonthly", label: "Pro Monthly", subtitle: "Monthly billing tier" },
  { key: "proYearly", label: "Pro Yearly", subtitle: "Annual billing tier" },
  { key: "premium", label: "Premium Plan", subtitle: "Top-tier plan" },
];

export default function AdminPricingPage() {
  const [config, setConfig] = useState<DynamicPricingConfig>(DEFAULT_PRICING_CONFIG);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newFeatureInputs, setNewFeatureInputs] = useState<Record<PlanSectionKey, string>>({
    basic: "",
    proMonthly: "",
    proYearly: "",
    premium: "",
  });

  useEffect(() => {
    fetch("/api/admin/pricing")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.config) {
          setConfig(data.config);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const updatePlanField = (
    key: PlanSectionKey,
    field: keyof PlanConfigItem,
    value: any
  ) => {
    setConfig((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        [field]: value,
      },
    }));
  };

  const handleAddFeature = (key: PlanSectionKey) => {
    const text = (newFeatureInputs[key] || "").trim();
    if (!text) return;
    updatePlanField(key, "features", [...config[key].features, text]);
    setNewFeatureInputs((prev) => ({ ...prev, [key]: "" }));
  };

  const handleRemoveFeature = (key: PlanSectionKey, index: number) => {
    updatePlanField(
      key,
      "features",
      config[key].features.filter((_, i) => i !== index)
    );
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/pricing", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to save");
      if (data?.config) setConfig(data.config);
      toast.success("Pricing & plan content saved live!");
    } catch (err: any) {
      toast.error(err?.message || "Could not save pricing changes.");
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = () => {
    setConfig(DEFAULT_PRICING_CONFIG);
    toast.info("Reset form to default values (click Save to publish).");
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <DollarSign className="w-6 h-6 text-emerald-500" />
            <span>Pricing &amp; Plans Manager</span>
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Edit plan amounts (USD &amp; INR), descriptions, and included features. Changes reflect live on the pricing cards and checkout modal.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleResetDefaults}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-secondary/60 hover:bg-secondary text-xs font-semibold transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Defaults</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving || loading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-60 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
          >
            {saving ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            <span>{saving ? "Saving..." : "Save Live Changes"}</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-16 flex items-center justify-center text-sm text-muted-foreground gap-2">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Loading pricing configuration...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {PLAN_SECTIONS.map(({ key, label, subtitle }) => {
            const plan = config[key];
            return (
              <div
                key={key}
                className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-5"
              >
                <div className="flex items-center justify-between gap-3 border-b border-border/70 pb-3">
                  <div>
                    <h2 className="text-base font-bold text-foreground">{label}</h2>
                    <p className="text-xs text-muted-foreground">{subtitle}</p>
                  </div>
                  <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                    {plan.badge || "Active"}
                  </span>
                </div>

                {/* Amounts & Badge */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                      USD Amount ($)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={plan.usdAmount}
                      onChange={(e) =>
                        updatePlanField(key, "usdAmount", parseFloat(e.target.value) || 0)
                      }
                      className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm font-semibold outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                      INR Amount (₹)
                    </label>
                    <input
                      type="number"
                      step="1"
                      min="0"
                      value={plan.inrAmount}
                      onChange={(e) =>
                        updatePlanField(key, "inrAmount", parseInt(e.target.value, 10) || 0)
                      }
                      className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm font-semibold outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                      Badge Text
                    </label>
                    <input
                      type="text"
                      value={plan.badge}
                      onChange={(e) => updatePlanField(key, "badge", e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm font-medium outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                    Plan Description
                  </label>
                  <textarea
                    rows={2}
                    value={plan.description}
                    onChange={(e) => updatePlanField(key, "description", e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs outline-none focus:border-emerald-500 resize-none"
                  />
                </div>

                {/* Included Features List */}
                <div className="space-y-2.5">
                  <label className="block text-[11px] font-semibold text-muted-foreground">
                    Included Features ({plan.features.length})
                  </label>

                  <div className="space-y-1.5">
                    {plan.features.map((feat, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-2 bg-secondary/40 border border-border/70 rounded-xl px-3 py-1.5"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        <input
                          type="text"
                          value={feat}
                          onChange={(e) => {
                            const updated = [...plan.features];
                            updated[idx] = e.target.value;
                            updatePlanField(key, "features", updated);
                          }}
                          className="flex-1 bg-transparent text-xs font-medium text-foreground outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveFeature(key, idx)}
                          className="text-muted-foreground hover:text-rose-500 p-1 cursor-pointer"
                          title="Remove feature"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="text"
                      value={newFeatureInputs[key]}
                      onChange={(e) =>
                        setNewFeatureInputs((prev) => ({ ...prev, [key]: e.target.value }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddFeature(key);
                        }
                      }}
                      placeholder="Add new included feature..."
                      className="flex-1 px-3 py-2 rounded-xl border border-border bg-background text-xs outline-none focus:border-emerald-500"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddFeature(key)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-foreground text-background text-xs font-semibold hover:opacity-90 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
