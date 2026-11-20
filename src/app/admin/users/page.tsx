'use client';

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { 
  Search, 
  Download, 
  ShieldCheck, 
  ShieldAlert, 
  Check, 
  X,
  Loader2,
  RefreshCw,
  UserCheck,
  UserX,
  Shield
} from "lucide-react";
import { toast } from "sonner";

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
  tier: "basic" | "pro" | "premium" | "Free" | "Pro" | "Premium";
  isVerifiedTrader: boolean;
  isBanned: boolean;
  banReason?: string | null;
  totalTrades: number;
  disciplineScore: number;
  currency: string;
  createdAt: string;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<Record<string, boolean>>({});
  const [searchQuery, setSearchQuery] = useState("");
  const [tierFilter, setTierFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchQuery.trim()) params.set("search", searchQuery.trim());
      if (tierFilter !== "ALL") params.set("tier", tierFilter.toLowerCase());
      if (statusFilter !== "ALL") params.set("status", statusFilter.toLowerCase());
      
      const res = await fetch(`/api/admin/users?${params.toString()}`);
      if (!res.ok) {
        throw new Error("Failed to load registered users");
      }
      const data = await res.json();
      if (data.success && Array.isArray(data.users)) {
        setUsers(data.users);
      }
    } catch (err: any) {
      toast.error(err.message || "Error loading user directory");
    } finally {
      setLoading(false);
    }
  }, [searchQuery, tierFilter, statusFilter]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // Handle Admin User Verification Toggle
  const handleToggleVerify = async (userId: string, currentStatus: boolean, userName: string) => {
    setActionLoading((prev) => ({ ...prev, [userId]: true }));
    try {
      const res = await fetch("/api/admin/leaderboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "toggle_verify",
          targetUserId: userId,
          isVerified: !currentStatus,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to update verification status");
      }
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, isVerifiedTrader: data.isVerified } : u))
      );
      toast.success(
        data.isVerified
          ? `Verified ${userName}. Account now qualifies for public leaderboard.`
          : `Revoked verification for ${userName}.`
      );
    } catch (err: any) {
      toast.error(err.message || "Failed to update verification status");
    } finally {
      setActionLoading((prev) => ({ ...prev, [userId]: false }));
    }
  };

  // Handle Suspend / Activate Toggle
  const toggleStatus = async (userId: string, currentBanned: boolean, userName: string) => {
    setActionLoading((prev) => ({ ...prev, [userId]: true }));
    try {
      const res = await fetch("/api/admin/leaderboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "toggle_ban",
          targetUserId: userId,
          isBanned: !currentBanned,
          reason: currentBanned ? undefined : "Suspended by admin",
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to update user status");
      }
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, isBanned: !currentBanned } : u))
      );
      toast.success(
        !currentBanned
          ? `User ${userName} has been suspended.`
          : `User ${userName} has been reactivated.`
      );
    } catch (err: any) {
      toast.error(err.message || "Failed to update status");
    } finally {
      setActionLoading((prev) => ({ ...prev, [userId]: false }));
    }
  };

  const handleUpdateTier = (id: string, newTier: "Free" | "Pro" | "Premium") => {
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id === id) {
          toast.success(`Updated ${u.name} plan to ${newTier}`);
          return { ...u, tier: newTier };
        }
        return u;
      })
    );
    setEditingUser(null);
  };

  const exportCSV = () => {
    const headers = "ID,Name,Email,Tier,VerificationStatus,AccountStatus,JoinedDate,TotalTrades,DisciplineScore\n";
    const rows = users
      .map(
        (u) =>
          `"${u.id}","${u.name}","${u.email}","${u.tier}","${u.isVerifiedTrader ? "VERIFIED" : "UNVERIFIED"}","${u.isBanned ? "Suspended" : "Active"}","${u.createdAt ? new Date(u.createdAt).toLocaleDateString() : ""}","${u.totalTrades}","${u.disciplineScore}"`
      )
      .join("\n");
    const blob = new Blob([headers + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `tradinglekha_users_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("User directory exported to CSV");
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60 pb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">User Management</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Directory of registered traders, verification controls, account tiers, and access permissions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => fetchUsers()}
            disabled={loading}
            className="flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg bg-secondary border border-border text-foreground hover:bg-secondary/80 transition-colors cursor-pointer disabled:opacity-50"
            title="Refresh Users"
          >
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
            <span>Refresh</span>
          </button>
          <button
            onClick={exportCSV}
            className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg bg-secondary border border-border text-foreground hover:bg-secondary/80 transition-colors cursor-pointer"
          >
            <Download size={14} />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={15} />
          <input
            type="text"
            placeholder="Search by name or email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-border bg-card text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>

        <div className="flex items-center gap-2 text-xs">
          <select
            value={tierFilter}
            onChange={(e) => setTierFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-border bg-card text-foreground focus:outline-none cursor-pointer"
          >
            <option value="ALL">All Tiers</option>
            <option value="basic">Basic / Free</option>
            <option value="pro">Pro</option>
            <option value="premium">Premium</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-border bg-card text-foreground focus:outline-none cursor-pointer"
          >
            <option value="ALL">All Status</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="verified">Verified Traders</option>
            <option value="unverified">Unverified</option>
          </select>
        </div>
      </div>

      {/* User Directory Table */}
      <div className="bg-card border border-border rounded-xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-muted/30 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                <th className="py-3 px-5">Trader Identity</th>
                <th className="py-3 px-4">Tier</th>
                <th className="py-3 px-4">Verification</th>
                <th className="py-3 px-4">Discipline</th>
                <th className="py-3 px-4">Trades</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Joined</th>
                <th className="py-3 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50 text-xs">
              {loading && users.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-muted-foreground">
                    <Loader2 size={24} className="animate-spin mx-auto mb-2 text-primary" />
                    <span>Loading traders from database...</span>
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-muted-foreground">
                    No users matching criteria found.
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const normalizedTier = (u.tier || "basic").toLowerCase();
                  const isBusy = actionLoading[u.id];

                  return (
                    <tr key={u.id} className="hover:bg-secondary/30 transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="font-semibold text-foreground">{u.name}</div>
                        <div className="text-[11px] text-muted-foreground font-mono">{u.email}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                            normalizedTier === "premium"
                              ? "bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20"
                              : normalizedTier === "pro"
                              ? "bg-primary/10 text-primary border border-primary/20"
                              : "bg-secondary text-muted-foreground border border-border"
                          }`}
                        >
                          {normalizedTier}
                        </span>
                      </td>
                      {/* Feature 6: Verification Status Badge */}
                      <td className="py-3.5 px-4">
                        {u.isVerifiedTrader ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-mono">
                            <ShieldCheck size={11} className="text-emerald-500" />
                            <span>VERIFIED</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 font-mono">
                            <span>UNVERIFIED</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-semibold text-foreground">
                        <span className={u.disciplineScore >= 80 ? "text-emerald-500" : "text-amber-500"}>
                          {u.disciplineScore} / 100
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-muted-foreground">
                        {u.totalTrades}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                            !u.isBanned
                              ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20"
                              : "bg-rose-500/10 text-rose-500 border border-rose-500/20"
                          }`}
                        >
                          {!u.isBanned ? "Active" : "Suspended"}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-muted-foreground font-mono text-[11px]">
                        {u.createdAt ? new Date(u.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—"}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {/* Feature 6: Admin Verification Control Button */}
                          <button
                            onClick={() => handleToggleVerify(u.id, u.isVerifiedTrader, u.name)}
                            disabled={isBusy}
                            className={`px-2.5 py-1 text-[11px] font-semibold rounded border cursor-pointer transition-colors flex items-center gap-1 ${
                              u.isVerifiedTrader
                                ? "border-amber-500/30 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10"
                                : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20"
                            }`}
                            title={u.isVerifiedTrader ? "Revoke Verification" : "Verify User Account"}
                          >
                            <ShieldCheck size={12} />
                            <span>{u.isVerifiedTrader ? "Revoke" : "Verify"}</span>
                          </button>

                          <button
                            onClick={() => setEditingUser(u)}
                            className="px-2 py-1 text-[11px] font-semibold rounded bg-secondary hover:bg-secondary/80 text-foreground border border-border cursor-pointer transition-colors"
                          >
                            Plan
                          </button>
                          <button
                            onClick={() => toggleStatus(u.id, u.isBanned, u.name)}
                            disabled={isBusy}
                            className={`px-2 py-1 text-[11px] font-semibold rounded border cursor-pointer transition-colors ${
                              !u.isBanned
                                ? "hover:bg-rose-500/10 text-rose-500 border-rose-500/20"
                                : "hover:bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                            }`}
                          >
                            {!u.isBanned ? "Suspend" : "Activate"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Tier Modal */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-card border border-border rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-sm font-bold text-foreground">Change Subscription Tier</h3>
              <button
                onClick={() => setEditingUser(null)}
                className="text-muted-foreground hover:text-foreground"
              >
                <X size={16} />
              </button>
            </div>
            <div className="text-xs text-muted-foreground">
              Select the active tier for <b className="text-foreground">{editingUser.name}</b>:
            </div>
            <div className="space-y-2">
              {(["Free", "Pro", "Premium"] as const).map((tier) => (
                <button
                  key={tier}
                  onClick={() => handleUpdateTier(editingUser.id, tier)}
                  className={`w-full text-left px-3 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors ${
                    (editingUser.tier || "").toLowerCase() === tier.toLowerCase()
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border hover:bg-secondary text-foreground"
                  }`}
                >
                  <span>{tier} Tier</span>
                  {(editingUser.tier || "").toLowerCase() === tier.toLowerCase() && <Check size={14} />}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
