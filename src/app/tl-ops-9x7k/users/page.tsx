'use client';

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { createPortal } from "react-dom";
import { 
  Search, 
  Download, 
  ShieldCheck, 
  Check, 
  X,
  Loader2,
  RefreshCw,
  MoreVertical,
  Ban,
  CheckCircle2,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { CountryFlag } from "@/components/country-flag";

interface AdminUser {
  id: string;
  memberSequence?: number | null;
  memberNumber?: string | null;
  name: string;
  email: string;
  countryCode?: string | null;
  countryName?: string | null;
  countryFlag?: string | null;
  role: string;
  tier: "basic" | "pro" | "premium" | "Free" | "Pro" | "Premium";
  billingCycle?: "monthly" | "yearly" | null;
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
  const [roleFilter, setRoleFilter] = useState<"all" | "admin" | "trader">("all");
  const [countryFilter, setCountryFilter] = useState<string>("ALL");
  const [page, setPage] = useState<number>(1);
  const [limit, setLimit] = useState<number>(20);
  const [pagination, setPagination] = useState<{ total: number; page: number; limit: number; totalPages: number }>({
    total: 0,
    page: 1,
    limit: 20,
    totalPages: 1,
  });
  const [summary, setSummary] = useState<{
    totalUsers: number;
    totalTraders: number;
    totalEssential: number;
    totalProMonthly: number;
    totalProYearly: number;
    totalPremium: number;
    totalIndia?: number;
    totalInternational?: number;
    totalUnspecified?: number;
    countries?: Array<{ code: string; name: string; flag: string; count: number }>;
  }>({
    totalUsers: 0,
    totalTraders: 0,
    totalEssential: 0,
    totalProMonthly: 0,
    totalProYearly: 0,
    totalPremium: 0,
    totalIndia: 0,
    totalInternational: 0,
    totalUnspecified: 0,
    countries: [],
  });
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [openMenuUserId, setOpenMenuUserId] = useState<string | null>(null);
  const [menuPos, setMenuPos] = useState<{ top?: number; bottom?: number; right: number } | null>(null);
  const [deletingUser, setDeletingUser] = useState<AdminUser | null>(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchQuery.trim()) params.set("search", searchQuery.trim());
      if (tierFilter !== "ALL") params.set("tier", tierFilter.toLowerCase());
      if (statusFilter !== "ALL") params.set("status", statusFilter.toLowerCase());
      if (roleFilter !== "all") params.set("role", roleFilter);
      if (countryFilter !== "ALL") params.set("country", countryFilter);
      params.set("page", String(page));
      params.set("limit", String(limit));
      
      const res = await fetch(`/api/admin/users?${params.toString()}`, {
        cache: "no-store",
        headers: { "Cache-Control": "no-cache" },
      });
      if (!res.ok) {
        throw new Error("Failed to load registered users");
      }
      const data = await res.json();
      if (data.success && Array.isArray(data.users)) {
        setUsers(data.users);
        if (data.summary) setSummary(data.summary);
        if (data.pagination) setPagination(data.pagination);
      }
    } catch (err: any) {
      toast.error(err.message || "Error loading user directory");
    } finally {
      setLoading(false);
    }
  }, [searchQuery, tierFilter, statusFilter, roleFilter, countryFilter, page, limit]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  useEffect(() => {
    if (!openMenuUserId) return;
    const close = () => {
      setOpenMenuUserId(null);
      setMenuPos(null);
    };
    window.addEventListener("click", close);
    window.addEventListener("scroll", close, true);
    return () => {
      window.removeEventListener("click", close);
      window.removeEventListener("scroll", close, true);
    };
  }, [openMenuUserId]);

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

  const handleUpdateTier = async (
    id: string,
    newTier: "Free" | "Pro" | "Premium",
    cycle?: "monthly" | "yearly"
  ) => {
    setActionLoading((prev) => ({ ...prev, [id]: true }));
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: id,
          tier: newTier.toLowerCase(),
          ...(cycle ? { cycle } : {}),
        }),
      });
      const rawText = await res.text();
      let data: any = null;
      try {
        data = rawText ? JSON.parse(rawText) : null;
      } catch {
        throw new Error(`Server returned ${res.status}. Please retry in a moment.`);
      }
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || `Failed to update tier (${res.status})`);
      }
      setUsers((prev) =>
        prev.map((u) =>
          u.id === id
            ? {
                ...u,
                tier: newTier,
                billingCycle:
                  cycle || (newTier.toLowerCase() === "premium" ? "yearly" : null),
              }
            : u
        )
      );
      toast.success(
        cycle ? `Updated plan to ${newTier} (${cycle})` : `Updated plan to ${newTier}`
      );
      setEditingUser(null);
      await fetchUsers();
    } catch (err: any) {
      toast.error(err.message || "Failed to update plan");
    } finally {
      setActionLoading((prev) => ({ ...prev, [id]: false }));
    }
  };

  const handleDeleteUser = async (target: AdminUser) => {
    setActionLoading((prev) => ({ ...prev, [target.id]: true }));
    try {
      const res = await fetch(`/api/admin/users?id=${encodeURIComponent(target.id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to delete user account");
      }
      setUsers((prev) => prev.filter((u) => u.id !== target.id));
      toast.success(`Deleted account for ${target.name}`);
      setDeletingUser(null);
    } catch (err: any) {
      toast.error(err.message || "Failed to delete account");
    } finally {
      setActionLoading((prev) => ({ ...prev, [target.id]: false }));
    }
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
    <div className="h-[calc(100dvh-6rem)] sm:h-[calc(100dvh-7rem)] lg:h-[calc(100dvh-8rem)] flex flex-col gap-3 min-h-0 animate-in fade-in duration-200">
      {/* Top Controls: Heading + Compact Summary Pills + Search/Filters */}
      <div className="shrink-0 pb-3 border-b border-border/60 space-y-3">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">User Management</h1>
            <p className="text-muted-foreground text-xs mt-0.5">
              Directory of registered traders, verification controls, account tiers, and access permissions.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => fetchUsers()}
              disabled={loading}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-800 dark:hover:bg-zinc-700 transition-colors cursor-pointer disabled:opacity-50"
              title="Refresh Users"
            >
              <RefreshCw size={12} className={loading ? "animate-spin" : ""} />
              <span>Refresh</span>
            </button>
            <button
              onClick={exportCSV}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer"
            >
              <Download size={13} />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Single-Row Ultra-Compact Summary Cards: Users, Traders, Essential, Pro Monthly, Pro Yearly, Premium */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          <button
            type="button"
            onClick={() => {
              setRoleFilter("all");
              setTierFilter("ALL");
              setPage(1);
            }}
            className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs transition-all cursor-pointer ${
              roleFilter === "all" && tierFilter === "ALL"
                ? "border-primary bg-primary/10 ring-1 ring-primary/20"
                : "border-border bg-card hover:bg-secondary/40"
            }`}
          >
            <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground truncate">
              Users
            </span>
            <span className="text-sm font-bold font-mono text-foreground">
              {summary.totalUsers}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setRoleFilter("trader");
              setTierFilter("ALL");
              setPage(1);
            }}
            className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs transition-all cursor-pointer ${
              roleFilter === "trader" && tierFilter === "ALL"
                ? "border-primary bg-primary/10 ring-1 ring-primary/20"
                : "border-border bg-card hover:bg-secondary/40"
            }`}
          >
            <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground truncate">
              Traders
            </span>
            <span className="text-sm font-bold font-mono text-foreground">
              {summary.totalTraders}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setRoleFilter("all");
              setTierFilter("basic");
              setPage(1);
            }}
            className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs transition-all cursor-pointer ${
              tierFilter === "basic"
                ? "border-zinc-500 bg-zinc-500/10 ring-1 ring-zinc-500/20"
                : "border-border bg-card hover:bg-secondary/40"
            }`}
          >
            <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground truncate">
              Essential
            </span>
            <span className="text-sm font-bold font-mono text-foreground">
              {summary.totalEssential}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setRoleFilter("all");
              setTierFilter("pro");
              setPage(1);
            }}
            className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs transition-all cursor-pointer ${
              tierFilter === "pro"
                ? "border-blue-500 bg-blue-500/10 ring-1 ring-blue-500/20"
                : "border-border bg-card hover:bg-secondary/40"
            }`}
          >
            <span className="text-[10px] font-mono uppercase tracking-wider text-blue-600 dark:text-blue-400 truncate">
              Pro Monthly
            </span>
            <span className="text-sm font-bold font-mono text-foreground">
              {summary.totalProMonthly}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setRoleFilter("all");
              setTierFilter("pro");
              setPage(1);
            }}
            className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs transition-all cursor-pointer ${
              tierFilter === "pro"
                ? "border-blue-500 bg-blue-500/10 ring-1 ring-blue-500/20"
                : "border-border bg-card hover:bg-secondary/40"
            }`}
          >
            <span className="text-[10px] font-mono uppercase tracking-wider text-blue-600 dark:text-blue-400 truncate">
              Pro Yearly
            </span>
            <span className="text-sm font-bold font-mono text-foreground">
              {summary.totalProYearly}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setRoleFilter("all");
              setTierFilter("premium");
              setPage(1);
            }}
            className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs transition-all cursor-pointer ${
              tierFilter === "premium"
                ? "border-amber-500 bg-amber-500/10 ring-1 ring-amber-500/20"
                : "border-border bg-card hover:bg-secondary/40"
            }`}
          >
            <span className="text-[10px] font-mono uppercase tracking-wider text-amber-600 dark:text-amber-400 truncate">
              Premium
            </span>
            <span className="text-sm font-bold font-mono text-foreground">
              {summary.totalPremium}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setCountryFilter((prev) => (prev === "IN" ? "ALL" : "IN"));
              setPage(1);
            }}
            className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs transition-all cursor-pointer ${
              countryFilter === "IN"
                ? "border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500/20"
                : "border-border bg-card hover:bg-secondary/40"
            }`}
          >
            <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground truncate inline-flex items-center gap-1.5">
              <CountryFlag code="IN" name="India" size="xs" />
              <span>India</span>
            </span>
            <span className="text-sm font-bold font-mono text-foreground">
              {summary.totalIndia ?? 0}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setCountryFilter((prev) => (prev === "INTERNATIONAL" ? "ALL" : "INTERNATIONAL"));
              setPage(1);
            }}
            className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs transition-all cursor-pointer ${
              countryFilter === "INTERNATIONAL"
                ? "border-sky-500 bg-sky-500/10 ring-1 ring-sky-500/20"
                : "border-border bg-card hover:bg-secondary/40"
            }`}
          >
            <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground truncate">
              🌍 Other
            </span>
            <span className="text-sm font-bold font-mono text-foreground">
              {summary.totalInternational ?? 0}
            </span>
          </button>
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} />
            <input
              type="text"
              placeholder="Search by name, email, or TL-000001..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-border bg-card text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>

          <div className="flex items-center gap-2 text-xs">
            <select
              value={tierFilter}
              onChange={(e) => {
                setTierFilter(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 rounded-lg border border-border bg-card text-foreground focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Tiers</option>
              <option value="basic">Basic / Free</option>
              <option value="pro">Pro</option>
              <option value="premium">Premium</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 rounded-lg border border-border bg-card text-foreground focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Status</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </select>

            <select
              value={countryFilter}
              onChange={(e) => {
                setCountryFilter(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 rounded-lg border border-border bg-card text-foreground focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Countries</option>
              <option value="IN">🇮🇳 India ({summary.totalIndia ?? 0})</option>
              <option value="INTERNATIONAL">🌍 Other Countries ({summary.totalInternational ?? 0})</option>
              <option value="UNSPECIFIED">❓ Unspecified ({summary.totalUnspecified ?? 0})</option>
              {(summary.countries || [])
                .filter((c) => c.code !== "IN")
                .map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.flag} {c.name} ({c.count})
                  </option>
                ))}
            </select>
          </div>
        </div>
      </div>

      {/* User Directory Table */}
      <div className="flex-1 min-h-0 flex flex-col bg-card border border-border rounded-xl shadow-xs overflow-hidden">
        <div className="flex-1 min-h-0 overflow-auto">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 z-10 bg-card">
              <tr className="border-b border-border bg-muted/30 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                <th className="py-3 px-5">Trader Identity</th>
                <th className="py-3 px-4">Tier</th>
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
                  <td colSpan={7} className="py-12 text-center text-muted-foreground">
                    <Loader2 size={24} className="animate-spin mx-auto mb-2 text-primary" />
                    <span>Loading traders from database...</span>
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-muted-foreground">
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
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-foreground">{u.name}</span>
                          {u.countryCode && (
                            <CountryFlag
                              code={u.countryCode}
                              name={u.countryName || u.countryCode}
                              size="xs"
                            />
                          )}
                          {u.memberNumber && (
                            <span className="px-1.5 py-0.5 rounded bg-secondary border border-border text-[10px] font-mono font-bold text-foreground">
                              {u.memberNumber}
                            </span>
                          )}
                        </div>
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
                        <div className="inline-flex items-center gap-1.5 relative">
                          <button
                            onClick={() => setEditingUser(u)}
                            className="px-2.5 py-1.5 text-[11px] font-semibold rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200 cursor-pointer transition-colors"
                          >
                            Plan
                          </button>

                          {/* Three-Dot Menu: Suspend & Delete Account */}
                          <div className="relative" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={(e) => {
                                if (openMenuUserId === u.id) {
                                  setOpenMenuUserId(null);
                                  setMenuPos(null);
                                  return;
                                }
                                const rect = e.currentTarget.getBoundingClientRect();
                                const spaceBelow = window.innerHeight - rect.bottom;
                                const right = Math.max(12, window.innerWidth - rect.right);
                                if (spaceBelow < 120) {
                                  setMenuPos({
                                    bottom: window.innerHeight - rect.top + 6,
                                    right,
                                  });
                                } else {
                                  setMenuPos({
                                    top: rect.bottom + 6,
                                    right,
                                  });
                                }
                                setOpenMenuUserId(u.id);
                              }}
                              className="p-1.5 rounded-lg bg-secondary hover:bg-zinc-200 dark:hover:bg-zinc-700 text-foreground transition-colors cursor-pointer disabled:opacity-50"
                              aria-label="User actions"
                              title="More actions"
                            >
                              <MoreVertical size={14} />
                            </button>

                            {openMenuUserId === u.id &&
                              menuPos &&
                              typeof document !== "undefined" &&
                              createPortal(
                                <div
                                  onClick={(e) => e.stopPropagation()}
                                  style={{
                                    position: "fixed",
                                    top: menuPos.top,
                                    bottom: menuPos.bottom,
                                    right: menuPos.right,
                                  }}
                                  className="w-44 rounded-xl border border-border bg-card shadow-2xl z-[9999] py-1 text-left"
                                >
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenMenuUserId(null);
                                      setMenuPos(null);
                                      toggleStatus(u.id, u.isBanned, u.name);
                                    }}
                                    className="w-full px-3 py-2 text-xs font-semibold flex items-center gap-2 hover:bg-secondary transition-colors cursor-pointer text-foreground"
                                  >
                                    {!u.isBanned ? (
                                      <>
                                        <Ban size={13} className="text-amber-500" />
                                        <span>Suspend Account</span>
                                      </>
                                    ) : (
                                      <>
                                        <CheckCircle2 size={13} className="text-emerald-500" />
                                        <span>Activate Account</span>
                                      </>
                                    )}
                                  </button>
                                  <div className="my-1 border-t border-border/60" />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenMenuUserId(null);
                                      setMenuPos(null);
                                      setDeletingUser(u);
                                    }}
                                    className="w-full px-3 py-2 text-xs font-semibold flex items-center gap-2 hover:bg-rose-600 hover:text-white text-rose-600 dark:text-rose-400 transition-colors cursor-pointer"
                                  >
                                    <Trash2 size={13} />
                                    <span>Delete Account</span>
                                  </button>
                                </div>,
                                document.body
                              )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination & Page Switcher */}
        <div className="shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 border-t border-border text-xs text-muted-foreground bg-card">
          <div className="flex items-center gap-3">
            <span>
              Showing{" "}
              <strong className="text-foreground">
                {pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1}
              </strong>
              –
              <strong className="text-foreground">
                {Math.min(pagination.page * pagination.limit, pagination.total)}
              </strong>{" "}
              of <strong className="text-foreground">{pagination.total}</strong>
            </span>
            <select
              value={limit}
              onChange={(e) => {
                setLimit(Number(e.target.value));
                setPage(1);
              }}
              className="px-2 py-1 rounded-md border border-border bg-background text-foreground text-xs cursor-pointer"
              aria-label="Rows per page"
            >
              <option value={20}>20 / page</option>
              <option value={50}>50 / page</option>
              <option value={100}>100 / page</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-2.5 py-1 rounded-lg border border-border bg-background hover:bg-secondary text-foreground font-semibold disabled:opacity-40 cursor-pointer"
            >
              Previous
            </button>
            <span className="px-2 font-mono text-foreground">
              Page {pagination.page} of {Math.max(1, pagination.totalPages)}
            </span>
            <button
              type="button"
              disabled={page >= pagination.totalPages || loading}
              onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
              className="px-2.5 py-1 rounded-lg border border-border bg-background hover:bg-secondary text-foreground font-semibold disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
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
              {(
                [
                  { label: "Essential (Free)", tier: "Free", cycle: undefined },
                  { label: "Pro Monthly (30 days)", tier: "Pro", cycle: "monthly" },
                  { label: "Pro Yearly (365 days)", tier: "Pro", cycle: "yearly" },
                  { label: "Premium Yearly (365 days)", tier: "Premium", cycle: "yearly" },
                ] as const
              ).map((opt) => {
                const currentTierLower = (editingUser.tier || "").toLowerCase();
                const currentCycle = editingUser.billingCycle || (currentTierLower === "premium" ? "yearly" : "monthly");
                const isCurrent =
                  opt.tier === "Free"
                    ? currentTierLower === "free" || currentTierLower === "basic"
                    : opt.tier === "Pro"
                    ? currentTierLower === "pro" && currentCycle === opt.cycle
                    : currentTierLower === "premium";
                return (
                  <button
                    key={opt.label}
                    disabled={Boolean(actionLoading[editingUser.id])}
                    onClick={() => handleUpdateTier(editingUser.id, opt.tier, opt.cycle)}
                    className={`w-full text-left px-3 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors disabled:opacity-50 ${
                      isCurrent
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border hover:bg-secondary text-foreground"
                    }`}
                  >
                    <span>{opt.label}</span>
                    {isCurrent && <Check size={14} />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Delete Account Confirmation Modal */}
      {deletingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-card border border-border rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-sm font-bold text-foreground">Delete User Account</h3>
              <button
                type="button"
                onClick={() => setDeletingUser(null)}
                className="text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Are you sure you want to permanently delete <b className="text-foreground">{deletingUser.name}</b> ({deletingUser.email})? All trades, journal entries, and subscription records will be removed.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeletingUser(null)}
                className="px-3.5 py-2 rounded-lg bg-secondary hover:bg-zinc-200 dark:hover:bg-zinc-700 text-foreground text-xs font-semibold cursor-pointer transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={Boolean(actionLoading[deletingUser.id])}
                onClick={() => handleDeleteUser(deletingUser)}
                className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer transition-colors disabled:opacity-50"
              >
                {actionLoading[deletingUser.id] ? "Deleting..." : "Delete Account"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
