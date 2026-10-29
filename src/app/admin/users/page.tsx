'use client';

import React, { useState, useMemo } from "react";
import { 
  Search, 
  Filter, 
  Download, 
  ShieldCheck, 
  MoreVertical, 
  UserCheck, 
  UserX, 
  Check, 
  X,
  Plus
} from "lucide-react";
import { toast } from "sonner";

interface AdminUser {
  id: string;
  name: string;
  email: string;
  tier: "Free" | "Pro" | "Premium";
  status: "Active" | "Suspended" | "Pending";
  joinedDate: string;
  totalTrades: number;
  disciplineScore: number;
  currency: string;
}

const INITIAL_USERS: AdminUser[] = [
  {
    id: "usr-1",
    name: "Trader Alpha",
    email: "alpha@example.com",
    tier: "Pro",
    status: "Active",
    joinedDate: "Oct 12, 2026",
    totalTrades: 142,
    disciplineScore: 88,
    currency: "INR",
  },
  {
    id: "usr-2",
    name: "Vikram Sethi",
    email: "vikram.sethi@gmail.com",
    tier: "Premium",
    status: "Active",
    joinedDate: "Oct 05, 2026",
    totalTrades: 384,
    disciplineScore: 94,
    currency: "INR",
  },
  {
    id: "usr-3",
    name: "Zenith Scalper",
    email: "zenith@crypto.org",
    tier: "Free",
    status: "Active",
    joinedDate: "Sep 28, 2026",
    totalTrades: 45,
    disciplineScore: 72,
    currency: "USD",
  },
  {
    id: "usr-4",
    name: "Rohit Deshmukh",
    email: "rohit.d@tradelog.in",
    tier: "Pro",
    status: "Suspended",
    joinedDate: "Aug 15, 2026",
    totalTrades: 89,
    disciplineScore: 54,
    currency: "INR",
  },
  {
    id: "usr-5",
    name: "Elena Rostova",
    email: "elena.r@fxscalp.net",
    tier: "Pro",
    status: "Active",
    joinedDate: "Oct 19, 2026",
    totalTrades: 62,
    disciplineScore: 91,
    currency: "USD",
  },
  {
    id: "usr-6",
    name: "Kiran Patel",
    email: "kiran@growwtraders.com",
    tier: "Free",
    status: "Active",
    joinedDate: "Oct 21, 2026",
    totalTrades: 12,
    disciplineScore: 80,
    currency: "INR",
  },
];

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>(INITIAL_USERS);
  const [searchQuery, setSearchQuery] = useState("");
  const [tierFilter, setTierFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match = u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
        if (!match) return false;
      }
      if (tierFilter !== "ALL" && u.tier !== tierFilter) return false;
      if (statusFilter !== "ALL" && u.status !== statusFilter) return false;
      return true;
    });
  }, [users, searchQuery, tierFilter, statusFilter]);

  const toggleStatus = (id: string) => {
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id === id) {
          const nextStatus = u.status === "Active" ? "Suspended" : "Active";
          toast.success(`User ${u.name} is now ${nextStatus}`);
          return { ...u, status: nextStatus };
        }
        return u;
      })
    );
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
    const headers = "ID,Name,Email,Tier,Status,JoinedDate,TotalTrades,DisciplineScore\n";
    const rows = users
      .map(
        (u) =>
          `"${u.id}","${u.name}","${u.email}","${u.tier}","${u.status}","${u.joinedDate}",${u.totalTrades},${u.disciplineScore}`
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
            Directory of registered traders, account tiers, and access permissions.
          </p>
        </div>

        <div className="flex items-center gap-2">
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
            <option value="Free">Free</option>
            <option value="Pro">Pro</option>
            <option value="Premium">Premium</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-border bg-card text-foreground focus:outline-none cursor-pointer"
          >
            <option value="ALL">All Status</option>
            <option value="Active">Active</option>
            <option value="Suspended">Suspended</option>
          </select>
        </div>
      </div>

      {/* User Directory Table */}
      <div className="bg-card border border-border rounded-xl overflow-hidden shadow-xs">
        <table className="w-full text-left border-collapse">
          <thead>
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
            {filteredUsers.map((u) => (
              <tr key={u.id} className="hover:bg-secondary/30 transition-colors">
                <td className="py-3.5 px-5">
                  <div className="font-semibold text-foreground">{u.name}</div>
                  <div className="text-[11px] text-muted-foreground font-mono">{u.email}</div>
                </td>
                <td className="py-3.5 px-4">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                      u.tier === "Premium"
                        ? "bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20"
                        : u.tier === "Pro"
                        ? "bg-primary/10 text-primary border border-primary/20"
                        : "bg-secondary text-muted-foreground border border-border"
                    }`}
                  >
                    {u.tier}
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
                      u.status === "Active"
                        ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20"
                        : "bg-rose-500/10 text-rose-500 border border-rose-500/20"
                    }`}
                  >
                    {u.status}
                  </span>
                </td>
                <td className="py-3.5 px-4 text-muted-foreground font-mono text-[11px]">
                  {u.joinedDate}
                </td>
                <td className="py-3.5 px-5 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      onClick={() => setEditingUser(u)}
                      className="px-2 py-1 text-[11px] font-semibold rounded bg-secondary hover:bg-secondary/80 text-foreground border border-border cursor-pointer transition-colors"
                    >
                      Plan
                    </button>
                    <button
                      onClick={() => toggleStatus(u.id)}
                      className={`px-2 py-1 text-[11px] font-semibold rounded border cursor-pointer transition-colors ${
                        u.status === "Active"
                          ? "hover:bg-rose-500/10 text-rose-500 border-rose-500/20"
                          : "hover:bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                      }`}
                    >
                      {u.status === "Active" ? "Suspend" : "Activate"}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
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
                    editingUser.tier === tier
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border hover:bg-secondary text-foreground"
                  }`}
                >
                  <span>{tier} Tier</span>
                  {editingUser.tier === tier && <Check size={14} />}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
