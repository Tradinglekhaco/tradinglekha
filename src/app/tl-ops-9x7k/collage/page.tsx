"use client";

import React, { useEffect, useState } from "react";
import { Upload, Trash2, Eye, EyeOff, Plus, Link2, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";

interface CollageCardRecord {
  id: string;
  imageUrl: string;
  darkImageUrl?: string | null;
  alt: string;
  note?: string | null;
  rotate: number;
  displayOrder: number;
  isActive: boolean;
}

export default function AdminCollagePage() {
  const [cards, setCards] = useState<CollageCardRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [imageUrl, setImageUrl] = useState("");
  const [alt, setAlt] = useState("");
  const [note, setNote] = useState("");
  const [rotate, setRotate] = useState(0);

  const fetchCards = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/collage-showcase?all=true");
      if (res.ok) {
        const data = await res.json();
        setCards(Array.isArray(data) ? data : []);
      }
    } catch {
      toast.error("Failed to load collage cards");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCards();
  }, []);

  const handleCloudinaryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/admin/collage/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");

      setImageUrl(data.url);
      if (!alt) {
        setAlt(file.name.replace(/\.[^/.]+$/, ""));
      }
      toast.success("Uploaded to Cloudinary! URL ready.");
    } catch (err: any) {
      toast.error(err?.message || "Cloudinary upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleAddCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageUrl.trim()) {
      toast.error("Please upload an image or paste an image URL first.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/collage-showcase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageUrl: imageUrl.trim(),
          alt: alt.trim() || "Tradinglekha Showcase",
          note: note.trim() || null,
          rotate,
          displayOrder: cards.length,
          isActive: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save card");

      toast.success("Collage card added to landing showcase!");
      setImageUrl("");
      setAlt("");
      setNote("");
      setRotate(0);
      fetchCards();
    } catch (err: any) {
      toast.error(err?.message || "Failed to save collage card");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (card: CollageCardRecord) => {
    try {
      const res = await fetch("/api/collage-showcase", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: card.id, isActive: !card.isActive }),
      });
      if (!res.ok) throw new Error("Update failed");
      setCards((prev) =>
        prev.map((c) => (c.id === card.id ? { ...c, isActive: !c.isActive } : c))
      );
    } catch {
      toast.error("Failed to update card visibility");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/collage-showcase?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Delete failed");
      setCards((prev) => prev.filter((c) => c.id !== id));
      toast.success("Card removed");
    } catch {
      toast.error("Failed to delete card");
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-emerald-500" />
            Landing Collage Showcase
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Upload images via Cloudinary to store fast URLs. Cards automatically adapt to each image&apos;s natural aspect ratio.
          </p>
        </div>
      </div>

      {/* Upload & Add Card Form */}
      <form
        onSubmit={handleAddCard}
        className="rounded-2xl border border-border bg-card p-6 space-y-5 shadow-xs"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Cloudinary Upload Box */}
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              1. Upload Image to Cloudinary
            </label>
            <label className="flex flex-col items-center justify-center h-36 rounded-xl border-2 border-dashed border-border hover:border-emerald-500/60 bg-secondary/30 cursor-pointer transition-colors">
              {uploading ? (
                <div className="flex items-center gap-2 text-sm font-medium text-emerald-500">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>Uploading to Cloudinary...</span>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-1.5 text-center px-4">
                  <Upload className="h-6 w-6 text-emerald-500" />
                  <span className="text-sm font-semibold text-foreground">
                    Click to choose an image
                  </span>
                  <span className="text-xs text-muted-foreground">
                    PNG, JPG, WebP — any size or aspect ratio
                  </span>
                </div>
              )}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleCloudinaryUpload}
                disabled={uploading}
              />
            </label>
          </div>

          {/* Preview or Direct URL */}
          <div className="space-y-3">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              2. Image URL &amp; Details
            </label>
            <div className="relative flex items-center">
              <Link2 className="absolute left-3 h-4 w-4 text-muted-foreground" />
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://res.cloudinary.com/..."
                required
                className="w-full h-10 pl-9 pr-3 rounded-xl border border-border bg-background text-sm outline-none focus:border-emerald-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                value={alt}
                onChange={(e) => setAlt(e.target.value)}
                placeholder="Title / Alt label"
                className="h-10 px-3 rounded-xl border border-border bg-background text-sm outline-none focus:border-emerald-500"
              />
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Optional bubble note"
                className="h-10 px-3 rounded-xl border border-border bg-background text-sm outline-none focus:border-emerald-500"
              />
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span>Tilt Angle:</span>
                <input
                  type="number"
                  min={-15}
                  max={15}
                  value={rotate}
                  onChange={(e) => setRotate(Number(e.target.value) || 0)}
                  className="w-16 h-8 px-2 rounded-lg border border-border bg-background text-sm text-center"
                />
                <span>deg</span>
              </div>

              <button
                type="submit"
                disabled={saving || uploading || !imageUrl}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white px-5 py-2.5 text-sm font-bold transition-colors disabled:opacity-50 cursor-pointer"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                <span>Add to Showcase</span>
              </button>
            </div>
          </div>
        </div>
      </form>

      {/* Saved Cards Grid */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
          Active &amp; Saved Collage Cards ({cards.length})
        </h2>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-48 rounded-2xl border border-border bg-card animate-pulse" />
            ))}
          </div>
        ) : cards.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
            No custom collage cards uploaded yet. The landing page currently displays default Tradinglekha showcase captures until you add cards above.
          </div>
        ) : (
          <div className="columns-1 sm:columns-2 md:columns-3 gap-4 space-y-4">
            {cards.map((card) => (
              <div
                key={card.id}
                className={`break-inside-avoid rounded-2xl border bg-card overflow-hidden shadow-xs transition-opacity ${
                  card.isActive ? "border-border" : "border-border/50 opacity-60"
                }`}
              >
                <img
                  src={card.imageUrl}
                  alt={card.alt}
                  className="w-full h-auto block"
                />
                <div className="p-3.5 flex items-center justify-between gap-2 border-t border-border/60">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-foreground truncate">{card.alt}</div>
                    {card.note && (
                      <div className="text-[11px] text-emerald-500 font-medium truncate">
                        &ldquo;{card.note}&rdquo;
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleActive(card)}
                      className="p-1.5 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground cursor-pointer"
                      title={card.isActive ? "Hide from landing page" : "Show on landing page"}
                    >
                      {card.isActive ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(card.id)}
                      className="p-1.5 rounded-lg hover:bg-red-500/10 text-muted-foreground hover:text-red-500 cursor-pointer"
                      title="Delete card"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
