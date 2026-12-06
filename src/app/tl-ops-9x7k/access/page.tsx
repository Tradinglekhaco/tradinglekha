'use client';

import React, { useEffect, useState } from "react";
import {
  ShieldCheck,
  UserPlus,
  Trash2,
  KeyRound,
  Loader2,
  CheckCircle2,
  Ban,
} from "lucide-react";
import { toast } from "sonner";

interface SafeModerator {
  id: string;
  loginId: string;
  name: string;
  isActive: boolean;
  createdAt: string;
  createdBy: string;
}

export default function AdminAccessPage() {
  const [moderators, setModerators] = useState<SafeModerator[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const [loginId, setLoginId] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");

  const fetchModerators = async () => {
    try {
      const res = await fetch("/api/admin/moderators");
      const data = await res.json();
      if (res.ok && Array.isArray(data.moderators)) {
        setModerators(data.moderators);
      }
    } catch {
      toast.error("Failed to load moderators");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchModerators();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch("/api/admin/moderators", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ loginId, name, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to create moderator");
      toast.success(`Moderator "${data.moderator.loginId}" created!`);
      setLoginId("");
      setName("");
      setPassword("");
      setModerators((prev) => [data.moderator, ...prev]);
    } catch (err: any) {
      toast.error(err?.message || "Could not create moderator");
    } finally {
      setCreating(false);
    }
  };

  const handleToggleActive = async (mod: SafeModerator) => {
    try {
      const res = await fetch("/api/admin/moderators", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: mod.id, isActive: !mod.isActive }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Update failed");
      setModerators((prev) =>
        prev.map((m) => (m.id === mod.id ? data.moderator : m))
      );
      toast.success(
        data.moderator.isActive ? "Moderator enabled" : "Moderator disabled"
      );
    } catch (err: any) {
      toast.error(err?.message || "Failed to update status");
    }
  };

  const handleResetPassword = async (mod: SafeModerator) => {
    const newPass = window.prompt(
      `Enter new password (min 6 chars) for "${mod.loginId}":`
    );
    if (!newPass) return;
    if (newPass.length < 6) {
      toast.error("Password must be at least 6 characters.");
      return;
    }
    try {
      const res = await fetch("/api/admin/moderators", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: mod.id, password: newPass }),
      });
      if (!res.ok) throw new Error("Failed to reset password");
      toast.success(`Password updated for "${mod.loginId}"`);
    } catch (err: any) {
      toast.error(err?.message || "Reset failed");
    }
  };

  const handleDelete = async (mod: SafeModerator) => {
    if (!window.confirm(`Remove moderator "${mod.loginId}"?`)) return;
    try {
      const res = await fetch(`/api/admin/moderators?id=${encodeURIComponent(mod.id)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete");
      setModerators((prev) => prev.filter((m) => m.id !== mod.id));
      toast.success("Moderator removed");
    } catch {
      toast.error("Could not remove moderator");
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="border-b border-border pb-5">
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <ShieldCheck className="w-6 h-6 text-emerald-500" />
          <span>Access &amp; Moderators</span>
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Create and manage Moderator credentials. Moderators can only manage <strong>Landing Collage (Screenshots)</strong> and <strong>Promo Codes</strong>—they cannot change pricing, user access, or other admin settings.
        </p>
      </div>

      {/* Create Moderator Form */}
      <form
        onSubmit={handleCreate}
        className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4"
      >
        <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
          <UserPlus className="w-4 h-4 text-emerald-500" />
          <span>Grant Moderator Access</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-muted-foreground mb-1">
              Moderator Login ID
            </label>
            <input
              type="text"
              required
              value={loginId}
              onChange={(e) => setLoginId(e.target.value)}
              placeholder="e.g. mod_rahul"
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-muted-foreground mb-1">
              Display Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Rahul"
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-muted-foreground mb-1">
              Password (min 6 chars)
            </label>
            <input
              type="text"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Assign password"
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={creating}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-60 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
          >
            {creating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <UserPlus className="w-3.5 h-3.5" />
            )}
            <span>{creating ? "Creating..." : "Create Moderator"}</span>
          </button>
        </div>
      </form>

      {/* Moderators List */}
      <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-xs">
        <div className="px-5 py-4 border-b border-border flex items-center justify-between">
          <h2 className="text-sm font-bold text-foreground">
            Active &amp; Disabled Moderators ({moderators.length})
          </h2>
        </div>

        {loading ? (
          <div className="py-12 flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Loading moderators...</span>
          </div>
        ) : moderators.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground">
            No moderators created yet. Use the form above to grant access.
          </div>
        ) : (
          <div className="divide-y divide-border">
            {moderators.map((mod) => (
              <div
                key={mod.id}
                className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-foreground">
                      {mod.name}
                    </span>
                    <span className="font-mono text-xs text-muted-foreground">
                      ({mod.loginId})
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                        mod.isActive
                          ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20"
                          : "bg-rose-500/10 text-rose-500 border border-rose-500/20"
                      }`}
                    >
                      {mod.isActive ? "Active" : "Disabled"}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Permissions: Landing Collage (Screenshots) &amp; Promo Codes only
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleActive(mod)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-secondary/60 hover:bg-secondary text-xs font-semibold cursor-pointer"
                  >
                    {mod.isActive ? (
                      <>
                        <Ban className="w-3.5 h-3.5 text-amber-500" />
                        <span>Disable</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                        <span>Enable</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleResetPassword(mod)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-secondary/60 hover:bg-secondary text-xs font-semibold cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>Reset Password</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(mod)}
                    className="p-2 rounded-lg border border-border hover:border-rose-500/40 hover:text-rose-500 text-muted-foreground transition-colors cursor-pointer"
                    title="Delete moderator"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
