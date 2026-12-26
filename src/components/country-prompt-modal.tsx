"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { Search } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { COUNTRIES, CountryOption } from "@/lib/countries";
import { CountryFlag } from "@/components/country-flag";

interface CountryPromptModalProps {
  isOpen: boolean;
  onSaved: (country: CountryOption, updatedUser?: any) => void;
}

export function CountryPromptModal({ isOpen, onSaved }: CountryPromptModalProps) {
  const [selected, setSelected] = useState<CountryOption>(COUNTRIES[0]);
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || typeof document === "undefined") return null;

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
      toast.success(`Country saved: ${selected.name}`);
      onSaved(selected, json?.user);
    } catch (err: any) {
      toast.error(err?.message || "Could not save country. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Select country of residence"
          className="fixed inset-0 z-[99999] flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-[3px]"
          />

          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 40, scale: 0.98 }}
            transition={{ type: "spring", damping: 30, stiffness: 360 }}
            className="relative z-10 w-full sm:max-w-[420px] max-h-[86dvh] sm:max-h-[82vh] flex flex-col bg-card text-foreground border-t sm:border border-border rounded-t-[26px] sm:rounded-2xl shadow-2xl overflow-hidden pb-[env(safe-area-inset-bottom,0px)]"
          >
            {/* Mobile Drag Handle */}
            <div className="sm:hidden pt-2.5 pb-1 flex justify-center shrink-0">
              <div className="w-10 h-1 rounded-full bg-muted-foreground/25" />
            </div>

            {/* Header */}
            <div className="px-5 pt-3 sm:pt-5 pb-3 space-y-1 shrink-0">
              <h2 className="text-xl font-bold tracking-tight text-foreground leading-snug">
                Select country of residence
              </h2>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Sorry for taking your time — pick your country once to show its flag on your profile.
              </p>

              {/* Search Input */}
              <div className="relative pt-2">
                <Search
                  size={14}
                  className="absolute left-3 top-[calc(50%+4px)] -translate-y-1/2 text-muted-foreground"
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search country..."
                  className="w-full pl-8 pr-3 py-2 rounded-xl border border-border bg-secondary/40 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/35"
                />
              </div>
            </div>

            {/* Clean Divided Radio List */}
            <div className="flex-1 min-h-0 overflow-y-auto px-5 divide-y divide-border/50 custom-scrollbar">
              {filtered.map((c) => {
                const active = selected.code === c.code;
                return (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => setSelected(c)}
                    className="w-full py-3.5 flex items-center justify-between gap-3 text-left transition-colors hover:bg-secondary/30 -mx-2 px-2 rounded-lg cursor-pointer"
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <CountryFlag code={c.code} name={c.name} size="md" />
                      <span className="text-sm font-medium text-foreground truncate">
                        {c.name}
                      </span>
                    </span>
                    <span
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                        active
                          ? "border-primary bg-primary"
                          : "border-muted-foreground/40 bg-transparent"
                      }`}
                    >
                      {active && <span className="w-2 h-2 rounded-full bg-primary-foreground" />}
                    </span>
                  </button>
                );
              })}
              {filtered.length === 0 && (
                <p className="py-10 text-center text-xs text-muted-foreground">
                  No matching countries
                </p>
              )}
            </div>

            {/* Bottom Save Action */}
            <div className="p-4 border-t border-border/70 bg-card shrink-0">
              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="w-full py-3 px-4 rounded-xl bg-foreground text-background font-semibold text-sm hover:opacity-90 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {!saving && <CountryFlag code={selected.code} name={selected.name} size="xs" />}
                <span>{saving ? "Saving..." : `Continue with ${selected.name}`}</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
