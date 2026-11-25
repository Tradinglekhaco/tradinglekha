'use client';

import React, { useState, useEffect } from "react";
import {
  Bell,
  Send,
  Users,
  ShieldCheck,
  Trash2,
  RefreshCw,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";
import { SiteConfirmModal } from "@/components/ui/site-confirm-modal";

interface BroadcastRow {
  id: string;
  title: string;
  message: string;
  type: string;
  audience: "ALL" | "VERIFIED";
  link?: string | null;
  createdBy?: string | null;
  readCount: number;
  createdAt: string;
}

export default function AdminNotificationsPage() {
  const [broadcasts, setBroadcasts] = useState<BroadcastRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [audience, setAudience] = useState<"ALL" | "VERIFIED">("ALL");
  const [type, setType] = useState<"announcement" | "info" | "milestone" | "warning">("announcement");
  const [link, setLink] = useState("");
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const fetchBroadcasts = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/notifications");
      const json = await res.json();
      if (res.ok && Array.isArray(json.notifications)) {
        setBroadcasts(json.notifications);
      }
    } catch {
      toast.error("Failed to load broadcast history");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBroadcasts();
  }, []);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) {
      toast.error("Title and message are required.");
      return;
    }
    setSending(true);
    try {
      const res = await fetch("/api/admin/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          message: message.trim(),
          audience,
          type,
          link: link.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to send notification");

      toast.success(
        audience === "VERIFIED"
          ? "Notification pushed to Verified users!"
          : "Notification pushed to all users!"
      );
      setTitle("");
      setMessage("");
      setLink("");
      await fetchBroadcasts();
    } catch (err: any) {
      toast.error(err.message || "Failed to send");
    } finally {
      setSending(false);
    }
  };

  const confirmDelete = async () => {
    if (!pendingDeleteId) return;
    const id = pendingDeleteId;
    setPendingDeleteId(null);
    try {
      const res = await fetch(`/api/admin/notifications?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete");
      setBroadcasts((prev) => prev.filter((b) => b.id !== id));
      toast.success("Broadcast deleted");
    } catch (err: any) {
      toast.error(err.message || "Could not delete broadcast");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 bg-card border border-border p-5 rounded-2xl shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500">
            <Bell size={18} />
          </div>
          <div>
            <h1 className="text-lg font-bold text-foreground">Push Notifications</h1>
            <p className="text-xs text-muted-foreground">
              Broadcast live alerts &amp; updates to active users and offline logins.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={fetchBroadcasts}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-secondary hover:bg-secondary/80 text-xs font-semibold text-foreground cursor-pointer"
        >
          <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Composer (5 cols) */}
        <form
          onSubmit={handleSend}
          className="lg:col-span-5 bg-card border border-border rounded-2xl p-5 space-y-4 shadow-xs"
        >
          <h2 className="text-sm font-bold text-foreground">Compose Broadcast</h2>

          {/* Audience */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">
              Target Audience
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setAudience("ALL")}
                className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                  audience === "ALL"
                    ? "border-emerald-500/50 bg-emerald-500/10 text-foreground font-bold"
                    : "border-border bg-secondary/50 text-muted-foreground hover:text-foreground"
                }`}
              >
                <Users size={14} className="text-emerald-500" />
                All Users
              </button>
              <button
                type="button"
                onClick={() => setAudience("VERIFIED")}
                className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                  audience === "VERIFIED"
                    ? "border-emerald-500/50 bg-emerald-500/10 text-foreground font-bold"
                    : "border-border bg-secondary/50 text-muted-foreground hover:text-foreground"
                }`}
              >
                <ShieldCheck size={14} className="text-emerald-500" />
                Verified Only
              </button>
            </div>
          </div>

          {/* Type */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">
              Notification Type
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {(
                [
                  { id: "announcement", label: "Update" },
                  { id: "milestone", label: "Feature" },
                  { id: "info", label: "Info" },
                  { id: "warning", label: "Alert" },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setType(t.id)}
                  className={`py-1.5 px-2 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                    type === t.id
                      ? "bg-foreground text-background border-foreground"
                      : "bg-secondary/50 border-border text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Title */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">
              Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. New Performance Banner Studio Live!"
              className="w-full px-3 py-2 rounded-xl border border-border bg-secondary/40 text-xs sm:text-sm text-foreground outline-none focus:border-foreground"
              required
            />
          </div>

          {/* Message */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">
              Message
            </label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={3}
              placeholder="Write a concise update that appears in the side toast and bell dropdown..."
              className="w-full px-3 py-2 rounded-xl border border-border bg-secondary/40 text-xs sm:text-sm text-foreground outline-none focus:border-foreground resize-none"
              required
            />
          </div>

          {/* Optional Link */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">
              Optional Link (e.g. /dashboard/analytics)
            </label>
            <input
              type="text"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="/dashboard/discipline-board"
              className="w-full px-3 py-2 rounded-xl border border-border bg-secondary/40 text-xs font-mono text-foreground outline-none focus:border-foreground"
            />
          </div>

          <button
            type="submit"
            disabled={sending}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold shadow-sm transition-colors disabled:opacity-50 cursor-pointer"
          >
            <Send size={14} />
            {sending ? "Pushing Broadcast..." : `Push to ${audience === "VERIFIED" ? "Verified Users" : "All Users"}`}
          </button>
        </form>

        {/* Sent History (7 cols) */}
        <div className="lg:col-span-7 bg-card border border-border rounded-2xl p-5 space-y-4 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-foreground">Sent Broadcasts ({broadcasts.length})</h2>
          </div>

          {loading ? (
            <div className="space-y-2.5 animate-pulse">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-20 rounded-xl bg-secondary/50" />
              ))}
            </div>
          ) : broadcasts.length === 0 ? (
            <div className="py-12 text-center text-xs text-muted-foreground border border-dashed border-border rounded-xl">
              No broadcasts sent yet. Use the composer on the left to notify users.
            </div>
          ) : (
            <div className="space-y-2.5">
              {broadcasts.map((b) => (
                <div
                  key={b.id}
                  className="p-4 rounded-xl border border-border bg-secondary/20 flex items-start justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-foreground">{b.title}</span>
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                          b.audience === "VERIFIED"
                            ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                            : "bg-secondary text-muted-foreground border-border"
                        }`}
                      >
                        {b.audience === "VERIFIED" ? "Verified Only" : "All Users"}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono text-muted-foreground">
                        <CheckCircle2 size={11} className="text-emerald-500" />
                        {b.readCount} read
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">{b.message}</p>
                    <div className="flex items-center gap-3 text-[10px] font-mono text-muted-foreground pt-1">
                      <span>{new Date(b.createdAt).toLocaleString()}</span>
                      {b.link && (
                        <span className="inline-flex items-center gap-1 text-primary">
                          <ExternalLink size={10} /> {b.link}
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPendingDeleteId(b.id)}
                    className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer shrink-0"
                    title="Delete broadcast"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <SiteConfirmModal
        open={Boolean(pendingDeleteId)}
        title="Delete Broadcast Notification?"
        description="This will remove the notification from all users' notification feeds."
        confirmLabel="Delete"
        tone="danger"
        onConfirm={confirmDelete}
        onCancel={() => setPendingDeleteId(null)}
      />
    </div>
  );
}
