"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { Edit3, X, Save, Check, Globe, Palette, Eye } from "lucide-react";
import { toast } from "sonner";

export interface PublicProfileSocials {
  youtube?: string;
  instagram?: string;
  x?: string;
  telegram?: string;
  whatsapp?: string;
}

export interface PublicProfileConfigState {
  enabled: boolean;
  headline: string;
  theme: string;
  showPnl: boolean;
  showWinRate: boolean;
  showProfitFactor: boolean;
  showDiscipline: boolean;
  showTrades: boolean;
  socials?: PublicProfileSocials;
}

export function PublicProfileEditor({
  username,
  initialBio,
  initialConfig,
}: {
  username: string;
  initialBio: string;
  initialConfig: PublicProfileConfigState;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [bio, setBio] = useState(initialBio);
  const [config, setConfig] = useState<PublicProfileConfigState>(initialConfig);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bio,
          publicProfileConfig: config,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Failed to update profile");
      toast.success("Public profile updated!");
      setOpen(false);
      router.refresh();
    } catch (err: any) {
      toast.error(err.message || "Could not save changes");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
      >
        <Edit3 size={13} />
        <span>Edit Page</span>
      </button>

      {open &&
        mounted &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex justify-end bg-black/65 backdrop-blur-md animate-in fade-in duration-150"
            onClick={() => setOpen(false)}
          >
            <form
              onSubmit={handleSave}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md h-full bg-card border-l border-border p-5 sm:p-6 shadow-2xl flex flex-col justify-between overflow-y-auto"
            >
              <div className="space-y-5">
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <div>
                    <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                      <Globe size={16} className="text-emerald-500" />
                      Edit @{username}
                    </h2>
                    <p className="text-[11px] text-muted-foreground">
                      Changes update your live public page immediately.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary cursor-pointer"
                  >
                    <X size={16} />
                  </button>
                </div>

                {/* Visibility */}
                <div className="flex items-center justify-between p-3 rounded-xl bg-secondary/50 border border-border">
                  <div>
                    <div className="text-xs font-bold text-foreground">Public Visibility</div>
                    <div className="text-[11px] text-muted-foreground">Allow anyone with link to view</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setConfig((p) => ({ ...p, enabled: !p.enabled }))}
                    className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                      config.enabled
                        ? "bg-emerald-500 text-white"
                        : "bg-secondary text-muted-foreground border border-border"
                    }`}
                  >
                    {config.enabled ? "Public" : "Private"}
                  </button>
                </div>

                {/* Headline */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground block">Headline</label>
                  <input
                    type="text"
                    value={config.headline}
                    onChange={(e) => setConfig((p) => ({ ...p, headline: e.target.value }))}
                    placeholder="e.g. Systematic Index & Gold Breakout Trader"
                    className="w-full px-3 py-2 rounded-xl border border-border bg-secondary/40 text-xs sm:text-sm text-foreground outline-none focus:border-foreground"
                  />
                </div>

                {/* Bio */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground block">Bio &amp; Motto</label>
                  <textarea
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Share your trading philosophy and risk rules..."
                    className="w-full px-3 py-2 rounded-xl border border-border bg-secondary/40 text-xs sm:text-sm text-foreground outline-none focus:border-foreground resize-none"
                  />
                </div>

                {/* Theme */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <Palette size={13} className="text-emerald-500" />
                    Live Interactive Background
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: "aurora-silk", label: "Aurora Silk" },
                      { id: "dot-spotlight", label: "Dot Spotlight" },
                      { id: "constellation", label: "Constellation" },
                      { id: "swiss-paper", label: "Swiss Paper (Light)" },
                    ].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setConfig((p) => ({ ...p, theme: t.id }))}
                        className={`px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                          config.theme === t.id
                            ? "border-emerald-500 bg-emerald-500/10 text-foreground font-bold"
                            : "border-border bg-secondary/40 text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Stat Toggles */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <Eye size={13} className="text-emerald-500" />
                    Visible Telemetry
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        { key: "showPnl", label: "Net P&L" },
                        { key: "showWinRate", label: "Win Rate" },
                        { key: "showProfitFactor", label: "Profit Factor" },
                        { key: "showDiscipline", label: "Discipline" },
                        { key: "showTrades", label: "Trade Count" },
                      ] as const
                    ).map((item) => {
                      const on = config[item.key];
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => setConfig((p) => ({ ...p, [item.key]: !p[item.key] }))}
                          className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                            on
                              ? "border-emerald-500/40 bg-emerald-500/10 text-foreground"
                              : "border-border bg-secondary/40 text-muted-foreground"
                          }`}
                        >
                          <span>{item.label}</span>
                          {on && <Check size={12} className="text-emerald-500" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Connected Social Channels */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-foreground block">
                    Social &amp; Channel Links
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {(
                      [
                        { key: "youtube", label: "YouTube", placeholder: "https://youtube.com/@..." },
                        { key: "instagram", label: "Instagram", placeholder: "https://instagram.com/..." },
                        { key: "x", label: "X (Twitter)", placeholder: "https://x.com/..." },
                        { key: "telegram", label: "Telegram", placeholder: "https://t.me/..." },
                        { key: "whatsapp", label: "WhatsApp", placeholder: "https://wa.me/..." },
                      ] as const
                    ).map((s) => (
                      <div key={s.key} className="space-y-1">
                        <span className="text-[10px] font-semibold text-muted-foreground uppercase">{s.label}</span>
                        <input
                          type="url"
                          value={config.socials?.[s.key] || ""}
                          onChange={(e) =>
                            setConfig((p) => ({
                              ...p,
                              socials: { ...(p.socials || {}), [s.key]: e.target.value },
                            }))
                          }
                          placeholder={s.placeholder}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-border bg-secondary/40 text-xs text-foreground outline-none focus:border-foreground"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-border flex items-center justify-end gap-2 mt-6">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-4 py-2 rounded-xl border border-border bg-secondary text-xs font-semibold text-foreground cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  <Save size={13} />
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}
    </>
  );
}
