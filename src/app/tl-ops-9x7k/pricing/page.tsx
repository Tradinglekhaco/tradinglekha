'use client';

import React, { useEffect, useState } from "react";
import { DollarSign, Plus, Trash2, Save, RotateCcw, Loader2, CheckCircle2, ChevronDown, ChevronUp, GripVertical, ArrowUp, ArrowDown } from "lucide-react";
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
  const [selectedPlanKey, setSelectedPlanKey] = useState<PlanSectionKey>("basic");
  const [expandedFeatures, setExpandedFeatures] = useState<Record<PlanSectionKey, boolean>>({
    basic: false,
    proMonthly: false,
    proYearly: false,
    premium: false,
  });
  const [newFeatureInputs, setNewFeatureInputs] = useState<Record<PlanSectionKey, string>>({
    basic: "",
    proMonthly: "",
    proYearly: "",
    premium: "",
  });
  const [draggedFeatureIdx, setDraggedFeatureIdx] = useState<number | null>(null);
  const [dragOverFeatureIdx, setDragOverFeatureIdx] = useState<number | null>(null);

  useEffect(() => {
    fetch("/api/admin/pricing")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.config) {
          const merged: DynamicPricingConfig = { ...DEFAULT_PRICING_CONFIG };
          (["basic", "proMonthly", "proYearly", "premium"] as PlanSectionKey[]).forEach((k) => {
            const incoming = data.config[k];
            if (incoming) {
              const incomingFeatures = Array.isArray(incoming.features) ? incoming.features : [];
              const defaultFeatures = DEFAULT_PRICING_CONFIG[k].features;
              merged[k] = {
                ...DEFAULT_PRICING_CONFIG[k],
                ...incoming,
                features:
                  incomingFeatures.length >= defaultFeatures.length
                    ? incomingFeatures
                    : defaultFeatures,
              };
            }
          });
          setConfig(merged);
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

  const handleMoveFeature = (key: PlanSectionKey, fromIndex: number, toIndex: number) => {
    const list = [...config[key].features];
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= list.length ||
      toIndex >= list.length
    ) {
      return;
    }
    const [moved] = list.splice(fromIndex, 1);
    list.splice(toIndex, 0, moved);
    updatePlanField(key, "features", list);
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
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem("tradinglekha_pricing_updated_at", String(Date.now()));
          window.dispatchEvent(new Event("pricingUpdated"));
        } catch {}
      }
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
    <div className="h-[calc(100dvh-6rem)] sm:h-[calc(100dvh-7rem)] lg:h-[calc(100dvh-8rem)] flex flex-col gap-4 max-w-6xl mx-auto min-h-0">
      {/* Header */}
      <div className="shrink-0 pb-3 border-b border-border/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-emerald-500" />
            <span>Pricing &amp; Plans Manager</span>
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Click any plan card below to edit its pricing, description, and full feature list.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleResetDefaults}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-secondary/60 hover:bg-secondary text-xs font-semibold transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Defaults</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving || loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-60 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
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

      <div className="flex-1 min-h-0 overflow-y-auto pr-1">
      {loading ? (
        <div className="py-16 flex items-center justify-center text-sm text-muted-foreground gap-2">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Loading pricing configuration...</span>
        </div>
      ) : (
        <div className="space-y-5">
          {/* 4 Clickable Plan Selector Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {PLAN_SECTIONS.map(({ key, label, subtitle }) => {
              const plan = config[key];
              const isSelected = selectedPlanKey === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedPlanKey(key)}
                  className={`text-left rounded-2xl border p-4 transition-all cursor-pointer space-y-2 ${
                    isSelected
                      ? "border-primary bg-primary/5 ring-1 ring-primary/25 shadow-xs"
                      : "border-border bg-card hover:bg-secondary/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-foreground truncate">{label}</span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shrink-0">
                      {plan.badge || "Active"}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground truncate">{subtitle}</p>
                  <div className="flex items-center justify-between pt-1 border-t border-border/50 text-xs font-mono">
                    <span className="font-bold text-foreground">
                      ${plan.usdAmount} / ₹{plan.inrAmount.toLocaleString("en-IN")}
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      {plan.features.length} features
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Plan Editor Card */}
          {(() => {
            const activeMeta = PLAN_SECTIONS.find((s) => s.key === selectedPlanKey) || PLAN_SECTIONS[0];
            const key = activeMeta.key;
            const plan = config[key];
            const showAll = expandedFeatures[key];
            const visibleFeatures = showAll ? plan.features : plan.features.slice(0, 6);
            const hasMoreFeatures = plan.features.length > 6;

            return (
              <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-5">
                <div className="flex items-center justify-between gap-3 border-b border-border/70 pb-3">
                  <div>
                    <h2 className="text-base font-bold text-foreground">{activeMeta.label}</h2>
                    <p className="text-xs text-muted-foreground">{activeMeta.subtitle}</p>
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

                {/* Included Features List with Dropdown Toggle */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-[11px] font-semibold text-muted-foreground">
                      Included Features ({plan.features.length})
                    </label>
                    {hasMoreFeatures && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedFeatures((prev) => ({ ...prev, [key]: !prev[key] }))
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline cursor-pointer"
                      >
                        <span>
                          {showAll ? "Show fewer features" : `Show all ${plan.features.length} features`}
                        </span>
                        {showAll ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    {visibleFeatures.map((feat, idx) => {
                      const isDragging = draggedFeatureIdx === idx;
                      const isDragOver =
                        dragOverFeatureIdx === idx && draggedFeatureIdx !== null && draggedFeatureIdx !== idx;
                      return (
                        <div
                          key={`${key}-feat-${idx}`}
                          draggable
                          onDragStart={(e) => {
                            setDraggedFeatureIdx(idx);
                            e.dataTransfer.effectAllowed = "move";
                            e.dataTransfer.setData("text/plain", String(idx));
                          }}
                          onDragOver={(e) => {
                            e.preventDefault();
                            e.dataTransfer.dropEffect = "move";
                            if (dragOverFeatureIdx !== idx) {
                              setDragOverFeatureIdx(idx);
                            }
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            if (draggedFeatureIdx !== null && draggedFeatureIdx !== idx) {
                              handleMoveFeature(key, draggedFeatureIdx, idx);
                            }
                            setDraggedFeatureIdx(null);
                            setDragOverFeatureIdx(null);
                          }}
                          onDragEnd={() => {
                            setDraggedFeatureIdx(null);
                            setDragOverFeatureIdx(null);
                          }}
                          className={`flex items-center gap-2 rounded-xl px-2.5 py-1.5 border transition-colors ${
                            isDragOver
                              ? "border-emerald-500 bg-emerald-500/10"
                              : "bg-secondary/40 border-border/70"
                          } ${isDragging ? "opacity-50" : ""}`}
                        >
                          <span
                            className="text-muted-foreground hover:text-foreground cursor-grab active:cursor-grabbing p-0.5 shrink-0"
                            title="Drag to reorder"
                          >
                            <GripVertical className="w-3.5 h-3.5" />
                          </span>
                          <span className="text-[10px] font-mono font-bold text-muted-foreground w-5 text-center shrink-0">
                            #{idx + 1}
                          </span>
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          <input
                            type="text"
                            value={feat}
                            onChange={(e) => {
                              const updated = [...plan.features];
                              updated[idx] = e.target.value;
                              updatePlanField(key, "features", updated);
                            }}
                            className="flex-1 bg-transparent text-xs font-medium text-foreground outline-none min-w-0"
                          />
                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleMoveFeature(key, idx, idx - 1)}
                              disabled={idx === 0}
                              className="text-muted-foreground hover:text-foreground disabled:opacity-25 p-1 cursor-pointer disabled:cursor-default"
                              title="Move up"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveFeature(key, idx, idx + 1)}
                              disabled={idx === plan.features.length - 1}
                              className="text-muted-foreground hover:text-foreground disabled:opacity-25 p-1 cursor-pointer disabled:cursor-default"
                              title="Move down"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveFeature(key, idx)}
                              className="text-muted-foreground hover:text-rose-500 p-1 cursor-pointer"
                              title="Remove feature"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {hasMoreFeatures && !showAll && (
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedFeatures((prev) => ({ ...prev, [key]: true }))
                      }
                      className="w-full py-2 rounded-xl border border-dashed border-border text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-secondary/30 transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <span>Show {plan.features.length - 6} more features</span>
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                  )}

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
          })()}
        </div>
      )}
      </div>
    </div>
  );
}
