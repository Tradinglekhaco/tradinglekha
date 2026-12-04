'use client';

import React, { useState, useEffect, useMemo } from "react";
import {
  MessageSquareQuote,
  Plus,
  Search,
  Filter,
  Star,
  CheckCircle2,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
  Sparkles,
  RefreshCw,
  X,
  Check,
  AlertCircle
} from "lucide-react";
import { toast } from "sonner";
import { SiteConfirmModal } from "@/components/ui/site-confirm-modal";

interface TestimonialItem {
  id: string;
  name: string;
  role: string;
  desk: string;
  quote: string;
  rating: number;
  category: string;
  metric?: string | null;
  avatarSeed?: string | null;
  isActive: boolean;
  displayOrder: number;
  createdAt?: string;
  updatedAt?: string;
}

const CATEGORIES = [
  { id: "all", label: "All Categories" },
  { id: "fo", label: "F&O Trading" },
  { id: "equity", label: "Equity / Swing" },
  { id: "prop", label: "Prop / Funded" },
  { id: "crypto", label: "Crypto Derivatives" },
];

const AVATAR_FIGURES = [
  "Aarav",
  "Rohan",
  "Vikram",
  "Kiran",
  "Arjun",
  "Neha",
  "Maya",
  "Zoe",
  "Felix",
  "Aneka",
  "Liam",
  "Elena",
];

const DESK_PRESETS = [
  "Gold & Silver Desk",
  "Sensex • Zerodha",
  "Nifty Options • Dhan",
  "BankNifty • Angel One",
  "Equity Swing • Groww",
  "Forex • MetaTrader 5",
  "Prop Desk • FundedNext",
];

export default function AdminTestimonialsPage() {
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState<"all" | "active" | "inactive">("all");

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<TestimonialItem | null>(null);
  const [saving, setSaving] = useState(false);

  // Form Fields
  const [formName, setFormName] = useState("");
  const [formRole, setFormRole] = useState("");
  const [formDesk, setFormDesk] = useState("");
  const [formQuote, setFormQuote] = useState("");
  const [formRating, setFormRating] = useState(5);
  const [formCategory, setFormCategory] = useState("fo");
  const [formMetric, setFormMetric] = useState("");
  const [formAvatarSeed, setFormAvatarSeed] = useState("Aarav");
  const [formIsActive, setFormIsActive] = useState(true);

  // Delete State
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Fetch testimonials from API
  const fetchTestimonials = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/testimonials?all=true");
      if (!res.ok) throw new Error("Failed to load testimonials");
      const data = await res.json();
      setTestimonials(Array.isArray(data) ? data : []);
    } catch (err: any) {
      toast.error(err.message || "Failed to load testimonials");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTestimonials();
  }, []);

  // Filtered List
  const filteredList = useMemo(() => {
    return testimonials.filter((item) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        !searchQuery ||
        item.name.toLowerCase().includes(q) ||
        item.role.toLowerCase().includes(q) ||
        item.desk.toLowerCase().includes(q) ||
        item.quote.toLowerCase().includes(q) ||
        (item.metric && item.metric.toLowerCase().includes(q));

      const matchesCategory =
        selectedCategory === "all" || item.category === selectedCategory;

      const matchesStatus =
        selectedStatus === "all" ||
        (selectedStatus === "active" && item.isActive) ||
        (selectedStatus === "inactive" && !item.isActive);

      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [testimonials, searchQuery, selectedCategory, selectedStatus]);

  // Open Add Modal
  const handleOpenAdd = () => {
    setEditingItem(null);
    setFormName("");
    setFormRole("");
    setFormDesk("");
    setFormQuote("");
    setFormRating(5);
    setFormCategory("fo");
    setFormMetric("");
    setFormAvatarSeed(AVATAR_FIGURES[0]);
    setFormIsActive(true);
    setIsModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (item: TestimonialItem) => {
    setEditingItem(item);
    setFormName(item.name);
    setFormRole(item.role);
    setFormDesk(item.desk);
    setFormQuote(item.quote);
    setFormRating(item.rating || 5);
    setFormCategory(item.category || "fo");
    setFormMetric(item.metric || "");
    setFormAvatarSeed(item.avatarSeed || item.name || AVATAR_FIGURES[0]);
    setFormIsActive(item.isActive !== false);
    setIsModalOpen(true);
  };

  // Submit Add or Edit
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formRole.trim() || !formDesk.trim() || !formQuote.trim()) {
      toast.error("Please fill in Trader Name, Role, Broker/Desk, and Quote.");
      return;
    }

    try {
      setSaving(true);
      const payload = {
        name: formName.trim(),
        role: formRole.trim(),
        desk: formDesk.trim(),
        quote: formQuote.trim(),
        rating: Number(formRating),
        category: formCategory,
        metric: formMetric.trim() || null,
        avatarSeed: formAvatarSeed.trim() || formName.trim(),
        isActive: formIsActive,
      };

      if (editingItem) {
        // Update
        const res = await fetch(`/api/testimonials/${editingItem.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error("Failed to update testimonial");
        const updated = await res.json();
        setTestimonials((prev) =>
          prev.map((t) => (t.id === updated.id ? updated : t))
        );
        toast.success(`Updated testimonial from ${updated.name}`);
      } else {
        // Create
        const res = await fetch("/api/testimonials", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error("Failed to create testimonial");
        const created = await res.json();
        setTestimonials((prev) => [created, ...prev]);
        toast.success(`Added testimonial from ${created.name}`);
      }

      setIsModalOpen(false);
    } catch (err: any) {
      toast.error(err.message || "Failed to save testimonial");
    } finally {
      setSaving(false);
    }
  };

  // Toggle Visibility
  const handleToggleActive = async (item: TestimonialItem) => {
    try {
      const nextActive = !item.isActive;
      const res = await fetch(`/api/testimonials/${item.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: nextActive }),
      });
      if (!res.ok) throw new Error("Failed to change visibility");
      const updated = await res.json();
      setTestimonials((prev) =>
        prev.map((t) => (t.id === updated.id ? updated : t))
      );
      toast.success(
        nextActive
          ? `Activated "${item.name}" on landing page`
          : `Hidden "${item.name}" from landing page`
      );
    } catch (err: any) {
      toast.error(err.message || "Failed to toggle status");
    }
  };

  // Delete Testimonial
  const [pendingDeleteTestimonial, setPendingDeleteTestimonial] = useState<{ id: string; name: string } | null>(null);

  const handleDelete = (id: string, name: string) => {
    setPendingDeleteTestimonial({ id, name });
  };

  const confirmDeleteTestimonial = async () => {
    if (!pendingDeleteTestimonial) return;
    const { id, name } = pendingDeleteTestimonial;
    setPendingDeleteTestimonial(null);

    try {
      setDeletingId(id);
      const res = await fetch(`/api/testimonials/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete testimonial");
      setTestimonials((prev) => prev.filter((t) => t.id !== id));
      toast.success(`Deleted testimonial from ${name}`);
    } catch (err: any) {
      toast.error(err.message || "Failed to delete testimonial");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-card border border-border p-6 rounded-2xl shadow-xs">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-primary/10 text-primary">
              <MessageSquareQuote size={22} />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-foreground">
                Community Testimonials
              </h1>
              <p className="text-xs text-muted-foreground mt-0.5">
                Curate verified trader reviews displayed dynamically on the Wall of Love. No hardcoded data.
              </p>
            </div>
          </div>

          {/* Quick Metrics */}
          <div className="flex flex-wrap items-center gap-3 mt-4 text-xs font-semibold">
            <span className="px-2.5 py-1 rounded-lg bg-secondary border border-border text-foreground">
              Total: <strong className="font-bold text-foreground">{testimonials.length}</strong>
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400">
              Active: <strong className="font-bold">{testimonials.filter((t) => t.isActive).length}</strong>
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400">
              Hidden: <strong className="font-bold">{testimonials.filter((t) => !t.isActive).length}</strong>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={fetchTestimonials}
            disabled={loading}
            className="p-2.5 rounded-xl border border-border bg-card hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            title="Refresh Testimonials"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          </button>

          <button
            onClick={handleOpenAdd}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary hover:opacity-90 text-primary-foreground font-bold text-xs shadow-sm transition-all cursor-pointer active:scale-95"
          >
            <Plus size={16} />
            Add Testimonial
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-6 relative">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search by trader name, broker, city, or quote..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-10 pl-9 pr-4 rounded-xl border border-border bg-card text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary shadow-xs"
          />
        </div>

        <div className="md:col-span-3">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full h-10 px-3 rounded-xl border border-border bg-card text-xs font-semibold text-foreground focus:outline-none focus:ring-1 focus:ring-primary shadow-xs cursor-pointer"
          >
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3">
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value as any)}
            className="w-full h-10 px-3 rounded-xl border border-border bg-card text-xs font-semibold text-foreground focus:outline-none focus:ring-1 focus:ring-primary shadow-xs cursor-pointer"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="inactive">Hidden / Inactive Only</option>
          </select>
        </div>
      </div>

      {/* Testimonials Grid */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3 bg-card border border-border rounded-2xl">
          <RefreshCw size={24} className="animate-spin text-primary" />
          <span className="text-xs text-muted-foreground font-medium">Loading testimonials from database...</span>
        </div>
      ) : filteredList.length === 0 ? (
        <div className="py-16 text-center bg-card border border-border rounded-2xl p-8 space-y-3">
          <AlertCircle size={32} className="mx-auto text-muted-foreground opacity-60" />
          <h3 className="font-bold text-sm text-foreground">No testimonials found</h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            {searchQuery || selectedCategory !== "all" || selectedStatus !== "all"
              ? "Try adjusting your search query or category filters."
              : "No testimonials in the database. Click Add Testimonial to create your first review."}
          </p>
          {testimonials.length === 0 && (
            <button
              onClick={handleOpenAdd}
              className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground font-bold text-xs cursor-pointer"
            >
              <Plus size={14} /> Add Testimonial
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredList.map((item) => (
            <div
              key={item.id}
              className={`flex flex-col justify-between p-5 rounded-2xl border transition-all shadow-xs ${
                item.isActive
                  ? "bg-card border-border hover:border-primary/40"
                  : "bg-muted/40 border-border/60 opacity-75"
              }`}
            >
              <div>
                {/* Header: Rating + Metric Badge */}
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-1 text-amber-400">
                    {[...Array(item.rating || 5)].map((_, i) => (
                      <Star key={i} size={13} className="fill-amber-400 text-amber-400" />
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {item.metric && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                        {item.metric}
                      </span>
                    )}
                    <span
                      className={`text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded ${
                        item.isActive
                          ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                          : "bg-zinc-500/15 text-zinc-500"
                      }`}
                    >
                      {item.isActive ? "Live" : "Hidden"}
                    </span>
                  </div>
                </div>

                {/* Quote */}
                <p className="text-xs text-foreground leading-relaxed line-clamp-4 italic mb-4">
                  "{item.quote}"
                </p>
              </div>

              {/* Trader Details + Actions */}
              <div className="pt-3 border-t border-border/60 space-y-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-emerald-500/10 border border-emerald-500/20 overflow-hidden text-emerald-600 dark:text-emerald-400 font-black text-xs flex items-center justify-center shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`https://api.dicebear.com/7.x/notionists/svg?seed=${encodeURIComponent(item.avatarSeed || item.name)}&backgroundColor=transparent`}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="truncate flex-1">
                    <div className="flex items-center gap-1">
                      <span className="font-bold text-xs text-foreground truncate">{item.name}</span>
                      <CheckCircle2 size={13} className="text-emerald-500 shrink-0" />
                    </div>
                    <span className="text-[11px] text-muted-foreground block truncate">{item.desk}</span>
                    <span className="text-[10px] text-muted-foreground/75 block truncate">{item.role}</span>
                  </div>
                </div>

                {/* Card Action Buttons */}
                <div className="flex items-center justify-between gap-1 pt-1 border-t border-border/40">
                  <button
                    onClick={() => handleToggleActive(item)}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                      item.isActive
                        ? "text-muted-foreground hover:bg-secondary hover:text-foreground"
                        : "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20"
                    }`}
                    title={item.isActive ? "Hide from landing page" : "Publish to landing page"}
                  >
                    {item.isActive ? (
                      <>
                        <EyeOff size={12} /> Hide
                      </>
                    ) : (
                      <>
                        <Eye size={12} /> Publish
                      </>
                    )}
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenEdit(item)}
                      className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
                      title="Edit Testimonial"
                    >
                      <Edit2 size={13} />
                    </button>
                    <button
                      onClick={() => handleDelete(item.id, item.name)}
                      disabled={deletingId === item.id}
                      className="p-1.5 rounded-lg text-rose-500 hover:text-rose-600 hover:bg-rose-500/10 transition-colors cursor-pointer disabled:opacity-50"
                      title="Delete Testimonial"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div
          data-lenis-prevent="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overscroll-contain"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            data-lenis-prevent="true"
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-xl max-h-[90vh] flex flex-col bg-card border border-border rounded-2xl shadow-2xl overflow-hidden"
          >
            <div className="shrink-0 flex items-center justify-between px-6 py-4 border-b border-border bg-secondary/30">
              <div className="flex items-center gap-2">
                <MessageSquareQuote size={18} className="text-primary" />
                <h3 className="font-bold text-sm text-foreground">
                  {editingItem ? "Edit Testimonial" : "Add New Testimonial"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-muted-foreground hover:text-foreground rounded-lg cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form
              onSubmit={handleSave}
              data-lenis-prevent="true"
              className="flex-1 min-h-0 p-6 space-y-4 overflow-y-auto overscroll-contain"
              style={{ WebkitOverflowScrolling: "touch", touchAction: "pan-y" }}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">
                    Trader Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Rahul Sharma"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full h-9 px-3 rounded-xl border border-border bg-background text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">
                    Role & Location *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Index Options Scalper • Mumbai"
                    value={formRole}
                    onChange={(e) => setFormRole(e.target.value)}
                    className="w-full h-9 px-3 rounded-xl border border-border bg-background text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">
                    Source / Desk (Shown below name) *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Gold & Silver Desk, Sensex • Zerodha"
                    value={formDesk}
                    onChange={(e) => setFormDesk(e.target.value)}
                    className="w-full h-9 px-3 rounded-xl border border-border bg-background text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {DESK_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setFormDesk(preset)}
                        className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border transition-colors cursor-pointer ${
                          formDesk === preset
                            ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-600 dark:text-emerald-400"
                            : "bg-secondary/60 border-border text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">
                    Highlight Metric (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 14-Day Streak, +3.2R Average"
                    value={formMetric}
                    onChange={(e) => setFormMetric(e.target.value)}
                    className="w-full h-9 px-3 rounded-xl border border-border bg-background text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>

              {/* Profile Figure Icon Picker */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-foreground">
                    Profile Avatar Figure
                  </label>
                  <span className="text-[11px] text-muted-foreground font-mono">
                    Selected: {formAvatarSeed}
                  </span>
                </div>
                <div className="grid grid-cols-6 sm:grid-cols-12 gap-2 p-2.5 rounded-xl border border-border bg-secondary/20">
                  {AVATAR_FIGURES.map((seed) => {
                    const selected = formAvatarSeed === seed;
                    return (
                      <button
                        key={seed}
                        type="button"
                        onClick={() => setFormAvatarSeed(seed)}
                        title={seed}
                        className={`w-9 h-9 rounded-full overflow-hidden border-2 transition-all cursor-pointer bg-background flex items-center justify-center ${
                          selected
                            ? "border-emerald-500 ring-2 ring-emerald-500/25 scale-105"
                            : "border-border hover:border-foreground/40 opacity-80 hover:opacity-100"
                        }`}
                      >
                        <img
                          src={`https://api.dicebear.com/7.x/notionists/svg?seed=${encodeURIComponent(seed)}&backgroundColor=transparent`}
                          alt={seed}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">
                    Trading Category
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full h-9 px-3 rounded-xl border border-border bg-background text-xs font-semibold text-foreground focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
                  >
                    <option value="fo">F&O Trading</option>
                    <option value="equity">Equity / Swing</option>
                    <option value="prop">Prop / Funded Desk</option>
                    <option value="crypto">Crypto Derivatives</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">
                    Star Rating (1 - 5)
                  </label>
                  <div className="flex items-center gap-1.5 h-9">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        type="button"
                        key={star}
                        onClick={() => setFormRating(star)}
                        className="p-1 hover:scale-110 transition-transform cursor-pointer"
                      >
                        <Star
                          size={20}
                          className={
                            star <= formRating
                              ? "fill-amber-400 text-amber-400"
                              : "text-zinc-300 dark:text-zinc-700"
                          }
                        />
                      </button>
                    ))}
                    <span className="text-xs font-mono font-bold text-muted-foreground ml-2">
                      {formRating} Star{formRating > 1 ? "s" : ""}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-foreground mb-1">
                  Testimonial Quote *
                </label>
                <textarea
                  required
                  rows={4}
                  placeholder="Paste or write the trader's testimonial..."
                  value={formQuote}
                  onChange={(e) => setFormQuote(e.target.value)}
                  className="w-full p-3 rounded-xl border border-border bg-background text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary leading-relaxed"
                />
              </div>

              <div className="flex items-center justify-between p-3.5 rounded-xl border border-border bg-secondary/20">
                <div>
                  <span className="text-xs font-bold text-foreground block">Visible on Public Wall of Love</span>
                  <span className="text-[11px] text-muted-foreground">
                    When active, this review will cycle in the live Wall of Love carousel.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={formIsActive}
                  onChange={(e) => setFormIsActive(e.target.checked)}
                  className="w-4 h-4 accent-emerald-500 rounded cursor-pointer"
                />
              </div>

              {/* Live Preview Card */}
              <div className="pt-2">
                <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider block mb-2">
                  Live Wall of Love Preview
                </span>
                <div className="p-4 rounded-xl border border-border bg-card shadow-xs">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-1 text-amber-400">
                      {[...Array(formRating || 5)].map((_, i) => (
                        <Star key={i} size={12} className="fill-amber-400 text-amber-400" />
                      ))}
                    </div>
                    {formMetric && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                        {formMetric}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-foreground italic mb-3">
                    "{formQuote || "Your review quote preview will appear here..."}"
                  </p>
                  <div className="flex items-center gap-2 pt-2 border-t border-border/50">
                    <div className="w-7 h-7 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-bold text-xs flex items-center justify-center shrink-0">
                      {(formName || "T").charAt(0)}
                    </div>
                    <div>
                      <span className="font-bold text-xs text-foreground block">
                        {formName || "Trader Name"}
                      </span>
                      <span className="text-[10px] text-muted-foreground block">
                        {formDesk || "Desk / Broker"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Form Actions */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 px-5 py-2 rounded-xl bg-primary hover:opacity-90 text-primary-foreground font-bold text-xs shadow-sm transition-all cursor-pointer disabled:opacity-50"
                >
                  {saving ? (
                    <>
                      <RefreshCw size={13} className="animate-spin" /> Saving...
                    </>
                  ) : (
                    <>
                      <Check size={14} /> {editingItem ? "Save Changes" : "Create Testimonial"}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <SiteConfirmModal
        open={Boolean(pendingDeleteTestimonial)}
        title="Delete Testimonial?"
        description={`Are you sure you want to permanently delete the testimonial from "${pendingDeleteTestimonial?.name || ""}"?`}
        confirmLabel="Delete Testimonial"
        tone="danger"
        onConfirm={confirmDeleteTestimonial}
        onCancel={() => setPendingDeleteTestimonial(null)}
      />
    </div>
  );
}
