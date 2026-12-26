"use client";

import React, { useState } from "react";
import { Globe, Check, Search } from "lucide-react";
import { toast } from "sonner";
import { COUNTRIES, CountryOption } from "@/lib/countries";

interface CountryPromptModalProps {
  isOpen: boolean;
  onSaved: (country: CountryOption, updatedUser?: any) => void;
}

export function CountryPromptModal({ isOpen, onSaved }: CountryPromptModalProps) {
  const [selected, setSelected] = useState<CountryOption>(COUNTRIES[0]);
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const filtered = COUNTRIES.filter((c) => {
    const q = search.trim().toLowerCase();
    return !q || c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q);
  });

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          countryCode: selected.code,
          countryName: selected.name,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.error || "Failed to save country");
      }
      const json = await res.json().catch(() => null);
      toast.success(`Country saved: ${selected.flag} ${selected.name}`);
      onSaved(selected, json?.user);
    } catch (err: any) {
      toast.error(err?.message || "Could not save country. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Select your country"
      className="fixed inset-0 z-[9998] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
    >
      <div className="w-full max-w-md rounded-2xl border border-border bg-card text-foreground shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="p-5 border-b border-border/70 flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 text-primary">
            <Globe size={20} />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-bold leading-snug">
              Sorry for taking your time — please choose your country
            </h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Select your country to display its flag on your profile. This is a one-time setup.
            </p>
          </div>
        </div>

        <div className="p-4 space-y-3">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search country..."
              className="w-full pl-8 pr-3 py-2 rounded-xl border border-border bg-secondary/40 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>

          <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1 custom-scrollbar">
            {filtered.map((c) => {
              const active = selected.code === c.code;
              return (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => setSelected(c)}
                  className={`w-full px-3 py-2.5 rounded-xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                    active
                      ? "border-primary bg-primary/10 text-foreground shadow-xs"
                      : "border-border/70 bg-background/60 text-foreground hover:bg-secondary/60"
                  }`}
                >
                  <span className="flex items-center gap-2.5 text-sm font-medium">
                    <span className="text-lg leading-none">{c.flag}</span>
                    <span>{c.name}</span>
                  </span>
                  {active && <Check size={16} className="text-primary shrink-0" />}
                </button>
              );
            })}
            {filtered.length === 0 && (
              <p className="py-6 text-center text-xs text-muted-foreground">No matching countries</p>
            )}
          </div>
        </div>

        <div className="px-4 py-3.5 border-t border-border/70 bg-secondary/20 flex items-center justify-end">
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="w-full py-2.5 px-4 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 transition-colors cursor-pointer disabled:opacity-60"
          >
            {saving ? "Saving..." : `Save ${selected.flag} ${selected.name}`}
          </button>
        </div>
      </div>
    </div>
  );
}
