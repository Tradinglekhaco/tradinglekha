"use client";

import React, { useEffect, useState } from "react";
import { Globe, Plus, Trash2, Eye, EyeOff, Loader2, Pencil, Check, X } from "lucide-react";
import { toast } from "sonner";

interface SocialItem {
  id: string;
  platform: string;
  label: string;
  url: string;
  isActive: boolean;
  displayOrder: number;
}

const PLATFORMS = [
  { value: "x", label: "X (Twitter)" },
  { value: "instagram", label: "Instagram" },
  { value: "youtube", label: "YouTube" },
  { value: "discord", label: "Discord" },
  { value: "telegram", label: "Telegram" },
  { value: "linkedin", label: "LinkedIn" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "github", label: "GitHub" },
];

export default function AdminSocialsPage() {
  const [socials, setSocials] = useState<SocialItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [platform, setPlatform] = useState("x");
  const [url, setUrl] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<{ platform: string; label: string; url: string }>({
    platform: "x",
    label: "",
    url: "",
  });
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const fetchSocials = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/site-socials?all=true", { cache: "no-store" });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.error || "Failed to load social links");
      }
      const data = await res.json();
      setSocials(Array.isArray(data) ? data : []);
    } catch (err: any) {
      toast.error(err?.message || "Failed to load social links");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSocials();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;
    setSaving(true);
    try {
      const selected = PLATFORMS.find((p) => p.value === platform);
      const res = await fetch("/api/site-socials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          platform,
          label: selected?.label || platform,
          url: url.trim(),
          displayOrder: socials.length,
          isActive: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add social link");
      toast.success("Social link added to footer!");
      setUrl("");
      fetchSocials();
    } catch (err: any) {
      toast.error(err?.message || "Failed to add social link");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (item: SocialItem) => {
    try {
      const res = await fetch("/api/site-socials", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id, isActive: !item.isActive }),
      });
      if (!res.ok) throw new Error("Failed");
      setSocials((prev) =>
        prev.map((s) => (s.id === item.id ? { ...s, isActive: !s.isActive } : s))
      );
    } catch {
      toast.error("Failed to update status");
    }
  };

  const startEdit = (item: SocialItem) => {
    setEditingId(item.id);
    setEditForm({
      platform: item.platform,
      label: item.label,
      url: item.url,
    });
  };

  const handleSaveEdit = async (id: string) => {
    if (!editForm.url.trim()) {
      toast.error("URL cannot be empty");
      return;
    }
    setUpdatingId(id);
    try {
      const selected = PLATFORMS.find((p) => p.value === editForm.platform);
      const nextLabel = editForm.label.trim() || selected?.label || editForm.platform;
      const res = await fetch("/api/site-socials", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          platform: editForm.platform,
          label: nextLabel,
          url: editForm.url.trim(),
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error || "Failed to update social link");
      setSocials((prev) =>
        prev.map((s) =>
          s.id === id
            ? {
                ...s,
                platform: editForm.platform,
                label: nextLabel,
                url: editForm.url.trim(),
              }
            : s
        )
      );
      setEditingId(null);
      toast.success("Social link updated!");
    } catch (err: any) {
      toast.error(err?.message || "Failed to update social link");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/site-socials?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed");
      setSocials((prev) => prev.filter((s) => s.id !== id));
      toast.success("Removed social link");
    } catch {
      toast.error("Failed to delete");
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <Globe className="h-5 w-5 text-emerald-500" />
          Footer Social Platforms
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Add and manage the social platform icons shown in the site footer.
        </p>
      </div>

      <form
        onSubmit={handleAdd}
        className="rounded-2xl border border-border bg-card p-5 flex flex-col sm:flex-row gap-3 items-stretch sm:items-end shadow-xs"
      >
        <div className="space-y-1.5 sm:w-48">
          <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Platform
          </label>
          <select
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
            className="w-full h-10 px-3 rounded-xl border border-border bg-background text-sm outline-none focus:border-emerald-500"
          >
            {PLATFORMS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5 flex-1">
          <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Profile / Community URL
          </label>
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://t.me/tradinglekha"
            required
            className="w-full h-10 px-3 rounded-xl border border-border bg-background text-sm outline-none focus:border-emerald-500"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="h-10 px-5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer shrink-0"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          <span>Add Social</span>
        </button>
      </form>

      <div className="rounded-2xl border border-border bg-card divide-y divide-border overflow-hidden">
        {loading ? (
          <div className="p-6 text-sm text-muted-foreground">Loading social links...</div>
        ) : socials.length === 0 ? (
          <div className="p-6 text-sm text-muted-foreground">
            No custom social links configured yet (defaults Telegram &amp; Instagram are active in the footer).
          </div>
        ) : (
          socials.map((item) => {
            const isEditing = editingId === item.id;
            return (
              <div key={item.id} className="p-4">
                {isEditing ? (
                  <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
                    <select
                      value={editForm.platform}
                      onChange={(e) => {
                        const nextPlat = e.target.value;
                        const matched = PLATFORMS.find((p) => p.value === nextPlat);
                        setEditForm((prev) => ({
                          ...prev,
                          platform: nextPlat,
                          label: matched?.label || prev.label,
                        }));
                      }}
                      className="h-9 px-2.5 rounded-lg border border-border bg-background text-xs outline-none focus:border-emerald-500 sm:w-40"
                    >
                      {PLATFORMS.map((p) => (
                        <option key={p.value} value={p.value}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={editForm.label}
                      onChange={(e) => setEditForm((prev) => ({ ...prev, label: e.target.value }))}
                      placeholder="Display label"
                      className="h-9 px-2.5 rounded-lg border border-border bg-background text-xs outline-none focus:border-emerald-500 sm:w-36"
                    />
                    <input
                      type="url"
                      value={editForm.url}
                      onChange={(e) => setEditForm((prev) => ({ ...prev, url: e.target.value }))}
                      placeholder="https://..."
                      className="h-9 px-2.5 rounded-lg border border-border bg-background text-xs outline-none focus:border-emerald-500 flex-1"
                    />
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleSaveEdit(item.id)}
                        disabled={updatingId === item.id}
                        className="h-9 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        title="Save changes"
                      >
                        {updatingId === item.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Check className="h-3.5 w-3.5" />
                        )}
                        <span>Save</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="h-9 px-2.5 rounded-lg border border-border hover:bg-secondary text-muted-foreground hover:text-foreground text-xs inline-flex items-center cursor-pointer"
                        title="Cancel"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    className={`flex items-center justify-between gap-4 ${
                      item.isActive ? "" : "opacity-55"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-foreground">{item.label}</div>
                      <div className="text-xs text-muted-foreground truncate">{item.url}</div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        className="p-2 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground cursor-pointer"
                        title="Edit social link"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleActive(item)}
                        className="p-2 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground cursor-pointer"
                        title={item.isActive ? "Hide from footer" : "Show in footer"}
                      >
                        {item.isActive ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        className="p-2 rounded-lg hover:bg-red-500/10 text-muted-foreground hover:text-red-500 cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
