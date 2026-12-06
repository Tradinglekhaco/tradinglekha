'use client';

import React, { useEffect, useState, useCallback, useMemo } from "react";
import {
  Lightbulb,
  Bug,
  RefreshCw,
  CheckCircle2,
  Eye,
  XCircle,
  Trash2,
  Search,
  Inbox,
} from "lucide-react";
import { toast } from "sonner";

interface FeedbackItem {
  id: string;
  userId: string;
  userEmail: string | null;
  userName: string | null;
  type: "SUGGESTION" | "REPORT";
  category: string;
  title: string;
  description: string;
  secondaryText: string | null;
  screenshotUrls: string[];
  pageUrl: string | null;
  status: "OPEN" | "REVIEWED" | "RESOLVED" | "DISMISSED";
  adminNote: string | null;
  createdAt: string;
}

const STATUS_BADGES: Record<string, string> = {
  OPEN: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25",
  REVIEWED: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/25",
  RESOLVED: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25",
  DISMISSED: "bg-zinc-500/10 text-zinc-500 border-zinc-500/25",
};

export default function AdminFeedbackPage() {
  const [items, setItems] = useState<FeedbackItem[]>([]);
  const [counts, setCounts] = useState({ openSuggestions: 0, openReports: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState<"ALL" | "SUGGESTION" | "REPORT">("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "OPEN" | "REVIEWED" | "RESOLVED" | "DISMISSED">("ALL");
  const [search, setSearch] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadFeedback = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (typeFilter !== "ALL") params.set("type", typeFilter);
      if (statusFilter !== "ALL") params.set("status", statusFilter);

      const res = await fetch(`/api/admin/feedback?${params.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) throw new Error("Failed to load feedback");
      const data = await res.json();
      setItems(Array.isArray(data.items) ? data.items : []);
      if (data.counts) setCounts(data.counts);
    } catch {
      toast.error("Could not load user suggestions & reports.");
    } finally {
      setLoading(false);
    }
  }, [typeFilter, statusFilter]);

  useEffect(() => {
    loadFeedback();
  }, [loadFeedback]);

  const handleStatusChange = async (id: string, status: FeedbackItem["status"]) => {
    setUpdatingId(id);
    try {
      const res = await fetch("/api/admin/feedback", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      if (!res.ok) throw new Error("Update failed");
      setItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status } : item))
      );
      toast.success(`Marked as ${status.toLowerCase()}`);
    } catch {
      toast.error("Failed to update status.");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setUpdatingId(id);
    try {
      const res = await fetch(`/api/admin/feedback?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Delete failed");
      setItems((prev) => prev.filter((item) => item.id !== id));
      toast.success("Feedback deleted.");
    } catch {
      toast.error("Failed to delete item.");
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) =>
        i.title.toLowerCase().includes(q) ||
        i.description.toLowerCase().includes(q) ||
        (i.userEmail || "").toLowerCase().includes(q) ||
        (i.userName || "").toLowerCase().includes(q) ||
        i.category.toLowerCase().includes(q)
    );
  }, [items, search]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-foreground">
            Suggestions &amp; Reports
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Review product ideas and bug reports submitted by traders.
          </p>
        </div>

        <button
          type="button"
          onClick={loadFeedback}
          disabled={loading}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-border bg-card hover:bg-secondary text-xs font-semibold transition-colors cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-4 rounded-2xl border border-border bg-card flex items-center justify-between">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
              Open Suggestions
            </p>
            <p className="text-2xl font-bold text-foreground mt-1">
              {counts.openSuggestions}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-500">
            <Lightbulb size={18} />
          </div>
        </div>

        <div className="p-4 rounded-2xl border border-border bg-card flex items-center justify-between">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
              Open Reports
            </p>
            <p className="text-2xl font-bold text-foreground mt-1">
              {counts.openReports}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-500">
            <Bug size={18} />
          </div>
        </div>

        <div className="p-4 rounded-2xl border border-border bg-card flex items-center justify-between">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
              Total Submissions
            </p>
            <p className="text-2xl font-bold text-foreground mt-1">{counts.total}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-secondary border border-border flex items-center justify-center text-foreground">
            <Inbox size={18} />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-3 rounded-2xl border border-border bg-card">
        <div className="flex flex-wrap items-center gap-1.5">
          {(["ALL", "SUGGESTION", "REPORT"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                typeFilter === t
                  ? "bg-foreground text-background"
                  : "bg-secondary/60 text-muted-foreground hover:text-foreground"
              }`}
            >
              {t === "ALL" ? "All Types" : t === "SUGGESTION" ? "Suggestions" : "Reports"}
            </button>
          ))}

          <div className="h-4 w-px bg-border mx-1 hidden sm:block" />

          {(["ALL", "OPEN", "REVIEWED", "RESOLVED", "DISMISSED"] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                statusFilter === s
                  ? "bg-primary/15 text-primary border border-primary/30 font-semibold"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary/60"
              }`}
            >
              {s === "ALL" ? "All Statuses" : s.charAt(0) + s.slice(1).toLowerCase()}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, user, category..."
            className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-background border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="py-16 text-center text-xs text-muted-foreground">
          Loading feedback...
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="py-16 text-center border border-dashed border-border rounded-2xl bg-card/40">
          <Inbox size={28} className="mx-auto text-muted-foreground/60 mb-2" />
          <p className="text-sm font-semibold text-foreground">No items found</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            User suggestions and bug reports will appear here as they arrive.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              className="p-4 rounded-2xl border border-border bg-card space-y-3 transition-colors hover:border-border/90"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                      item.type === "REPORT"
                        ? "bg-rose-500/10 border-rose-500/20 text-rose-500"
                        : "bg-blue-500/10 border-blue-500/20 text-blue-500"
                    }`}
                  >
                    {item.type === "REPORT" ? <Bug size={16} /> : <Lightbulb size={16} />}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-secondary text-foreground border border-border/60">
                        {item.type}
                      </span>
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-secondary/60 text-muted-foreground">
                        {item.category}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                          STATUS_BADGES[item.status] || STATUS_BADGES.OPEN
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-foreground mt-1.5">
                      {item.title}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-1 whitespace-pre-wrap leading-relaxed">
                      {item.description}
                    </p>
                    {item.secondaryText && (
                      <div className="mt-2 p-2.5 rounded-xl bg-secondary/50 border border-border/60">
                        <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                          Problem it solves
                        </p>
                        <p className="text-xs text-foreground mt-0.5 whitespace-pre-wrap">
                          {item.secondaryText}
                        </p>
                      </div>
                    )}
                    {Array.isArray(item.screenshotUrls) && item.screenshotUrls.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-2.5">
                        {item.screenshotUrls.map((src, idx) => (
                          <a
                            key={idx}
                            href={src}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block w-16 h-16 rounded-lg overflow-hidden border border-border hover:opacity-90 transition-opacity"
                          >
                            <img
                              src={src}
                              alt={`Attachment ${idx + 1}`}
                              className="w-full h-full object-cover"
                            />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={updatingId === item.id || item.status === "REVIEWED"}
                    onClick={() => handleStatusChange(item.id, "REVIEWED")}
                    title="Mark Reviewed"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium border border-border bg-secondary/50 hover:bg-secondary text-foreground disabled:opacity-40 cursor-pointer"
                  >
                    <Eye size={12} />
                    Reviewed
                  </button>
                  <button
                    type="button"
                    disabled={updatingId === item.id || item.status === "RESOLVED"}
                    onClick={() => handleStatusChange(item.id, "RESOLVED")}
                    title="Mark Resolved"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 disabled:opacity-40 cursor-pointer"
                  >
                    <CheckCircle2 size={12} />
                    Resolve
                  </button>
                  <button
                    type="button"
                    disabled={updatingId === item.id || item.status === "DISMISSED"}
                    onClick={() => handleStatusChange(item.id, "DISMISSED")}
                    title="Dismiss"
                    className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-medium border border-border hover:bg-secondary text-muted-foreground disabled:opacity-40 cursor-pointer"
                  >
                    <XCircle size={12} />
                  </button>
                  <button
                    type="button"
                    disabled={updatingId === item.id}
                    onClick={() => handleDelete(item.id)}
                    title="Delete"
                    className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-medium border border-rose-500/20 hover:bg-rose-500/10 text-rose-500 disabled:opacity-40 cursor-pointer"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/50 text-[11px] text-muted-foreground">
                <span>
                  From{" "}
                  <strong className="text-foreground font-medium">
                    {item.userName || "Trader"}
                  </strong>{" "}
                  {item.userEmail ? `(${item.userEmail})` : ""}
                  {item.pageUrl ? ` · on ${item.pageUrl}` : ""}
                </span>
                <span className="font-mono">
                  {new Date(item.createdAt).toLocaleString()}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
