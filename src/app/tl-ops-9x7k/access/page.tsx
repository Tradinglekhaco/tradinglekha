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
  SlidersHorizontal,
  Check,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  ASSIGNABLE_OPS_PAGES,
  DEFAULT_MODERATOR_PAGES,
} from "@/lib/admin-pages";

interface SafeModerator {
  id: string;
  loginId: string;
  name: string;
  isActive: boolean;
  allowedPages?: string[];
  createdAt: string;
  createdBy: string;
}

const PAGE_LABEL_MAP = new Map<string, string>(
  ASSIGNABLE_OPS_PAGES.map((p) => [p.path, p.label])
);

export default function AdminAccessPage() {
  const [moderators, setModerators] = useState<SafeModerator[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const [loginId, setLoginId] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [selectedPages, setSelectedPages] = useState<string[]>(DEFAULT_MODERATOR_PAGES);
  const [editingAccessId, setEditingAccessId] = useState<string | null>(null);
  const [editingPages, setEditingPages] = useState<string[]>([]);
  const [savingAccessId, setSavingAccessId] = useState<string | null>(null);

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

  const togglePageSelection = (
    path: string,
    list: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    setter(
      list.includes(path) ? list.filter((p) => p !== path) : [...list, path]
    );
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedPages.length === 0) {
      toast.error("Select at least one page for moderator access.");
      return;
    }
    setCreating(true);
    try {
      const res = await fetch("/api/admin/moderators", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ loginId, name, password, allowedPages: selectedPages }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to create moderator");
      toast.success(`Moderator "${data.moderator.loginId}" created!`);
      setLoginId("");
      setName("");
      setPassword("");
      setSelectedPages(DEFAULT_MODERATOR_PAGES);
      setModerators((prev) => [data.moderator, ...prev]);
    } catch (err: any) {
      toast.error(err?.message || "Could not create moderator");
    } finally {
      setCreating(false);
    }
  };

  const handleSaveAccess = async (modId: string) => {
    if (editingPages.length === 0) {
      toast.error("Select at least one page for moderator access.");
      return;
    }
    setSavingAccessId(modId);
    try {
      const res = await fetch("/api/admin/moderators", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: modId, allowedPages: editingPages }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to update page access");
      setModerators((prev) =>
        prev.map((m) => (m.id === modId ? data.moderator : m))
      );
      setEditingAccessId(null);
      toast.success("Moderator page access updated!");
    } catch (err: any) {
      toast.error(err?.message || "Could not update page access");
    } finally {
      setSavingAccessId(null);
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
          Create and manage Moderator credentials and choose exactly which admin pages each moderator can access.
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

        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between gap-2">
            <label className="block text-xs font-semibold text-muted-foreground">
              Allowed Pages ({selectedPages.length} selected · Access &amp; Moderators is admin-only)
            </label>
            <div className="flex items-center gap-2 text-[11px]">
              <button
                type="button"
                onClick={() => setSelectedPages(ASSIGNABLE_OPS_PAGES.map((p) => p.path))}
                className="text-emerald-500 hover:underline font-semibold cursor-pointer"
              >
                Select All
              </button>
              <span className="text-border">|</span>
              <button
                type="button"
                onClick={() => setSelectedPages([])}
                className="text-muted-foreground hover:text-foreground cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
            {ASSIGNABLE_OPS_PAGES.map((page) => {
              const checked = selectedPages.includes(page.path);
              return (
                <button
                  key={page.path}
                  type="button"
                  onClick={() => togglePageSelection(page.path, selectedPages, setSelectedPages)}
                  className={`flex items-center gap-2 px-2.5 py-2 rounded-xl border text-left text-xs font-medium transition-colors cursor-pointer ${
                    checked
                      ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-600 dark:text-emerald-400 font-semibold"
                      : "bg-secondary/40 border-border text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <span
                    className={`w-3.5 h-3.5 rounded flex items-center justify-center border shrink-0 ${
                      checked
                        ? "bg-emerald-500 border-emerald-500 text-white"
                        : "border-muted-foreground/40"
                    }`}
                  >
                    {checked && <Check className="w-2.5 h-2.5" />}
                  </span>
                  <span className="truncate">{page.label}</span>
                </button>
              );
            })}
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
            {moderators.map((mod) => {
              const modPages =
                Array.isArray(mod.allowedPages) && mod.allowedPages.length > 0
                  ? mod.allowedPages
                  : DEFAULT_MODERATOR_PAGES;
              const isEditingAccess = editingAccessId === mod.id;

              return (
              <div
                key={mod.id}
                className="px-5 py-4 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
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
                    <div className="flex flex-wrap gap-1.5">
                      {modPages.map((p) => (
                        <span
                          key={p}
                          className="px-2 py-0.5 rounded-md bg-secondary/70 border border-border text-[10.5px] font-medium text-foreground"
                        >
                          {PAGE_LABEL_MAP.get(p) || p}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        if (isEditingAccess) {
                          setEditingAccessId(null);
                        } else {
                          setEditingAccessId(mod.id);
                          setEditingPages(modPages);
                        }
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                        isEditingAccess
                          ? "bg-primary text-primary-foreground border-primary"
                          : "border-border bg-secondary/60 hover:bg-secondary text-foreground"
                      }`}
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      <span>Edit Access</span>
                    </button>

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

                {isEditingAccess && (
                  <div className="p-4 rounded-xl border border-border bg-secondary/20 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-foreground">
                        Select Allowed Pages ({editingPages.length} selected)
                      </span>
                      <div className="flex items-center gap-2 text-[11px]">
                        <button
                          type="button"
                          onClick={() => setEditingPages(ASSIGNABLE_OPS_PAGES.map((p) => p.path))}
                          className="text-emerald-500 hover:underline font-semibold cursor-pointer"
                        >
                          Select All
                        </button>
                        <span className="text-border">|</span>
                        <button
                          type="button"
                          onClick={() => setEditingPages([])}
                          className="text-muted-foreground hover:text-foreground cursor-pointer"
                        >
                          Clear
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
                      {ASSIGNABLE_OPS_PAGES.map((page) => {
                        const checked = editingPages.includes(page.path);
                        return (
                          <button
                            key={page.path}
                            type="button"
                            onClick={() => togglePageSelection(page.path, editingPages, setEditingPages)}
                            className={`flex items-center gap-2 px-2.5 py-2 rounded-xl border text-left text-xs font-medium transition-colors cursor-pointer ${
                              checked
                                ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-600 dark:text-emerald-400 font-semibold"
                                : "bg-background border-border text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            <span
                              className={`w-3.5 h-3.5 rounded flex items-center justify-center border shrink-0 ${
                                checked
                                  ? "bg-emerald-500 border-emerald-500 text-white"
                                  : "border-muted-foreground/40"
                              }`}
                            >
                              {checked && <Check className="w-2.5 h-2.5" />}
                            </span>
                            <span className="truncate">{page.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingAccessId(null)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border text-xs font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Cancel</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveAccess(mod.id)}
                        disabled={savingAccessId === mod.id}
                        className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                      >
                        {savingAccessId === mod.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Check className="w-3.5 h-3.5" />
                        )}
                        <span>Save Access</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
