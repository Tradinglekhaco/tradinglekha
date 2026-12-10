"use client";

import React, { useState, useEffect } from "react";
import { Flag, AlertTriangle, RefreshCw, CheckCircle2, XCircle, Shield } from "lucide-react";
import { toast } from "sonner";

export default function AdminFlaggedTradesPage() {
  const [loading, setLoading] = useState(true);
  const [flagged, setFlagged] = useState<any[]>([]);

  const fetchFlagged = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/leaderboard");
      if (!res.ok) throw new Error("Failed to load flagged reviews");
      const json = await res.json();
      setFlagged(json.flagged || []);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFlagged();
  }, []);

  const handleReview = async (flagId: string, status: "APPROVED" | "REJECTED") => {
    try {
      const res = await fetch("/api/admin/leaderboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "review_flag",
          flagId,
          status,
        }),
      });

      if (!res.ok) throw new Error("Action failed");
      toast.success(`Submission marked as ${status}`);
      fetchFlagged();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleToggleVerify = async (userId: string, currentStatus: boolean) => {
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

      if (!res.ok) throw new Error("Action failed");
      toast.success(`Verification status updated`);
      fetchFlagged();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleToggleBan = async (userId: string, currentBanned: boolean) => {
    try {
      const res = await fetch("/api/admin/leaderboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "toggle_ban",
          targetUserId: userId,
          isBanned: !currentBanned,
          reason: "Leaderboard fair play violation",
        }),
      });

      if (!res.ok) throw new Error("Action failed");
      toast.success(`User ${!currentBanned ? "banned from leaderboard" : "unbanned"}`);
      fetchFlagged();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-500">
      <div className="sticky top-0 z-30 bg-background -mt-4 sm:-mt-6 lg:-mt-8 pt-4 sm:pt-6 lg:pt-8 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 pb-3 border-b border-border/60 flex items-center justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground flex items-center gap-3">
            <Flag className="w-7 h-7 text-amber-500" />
            Flagged Leaderboard Reviews
          </h1>
          <p className="text-muted-foreground text-xs sm:text-sm mt-1">
            Review auto-flagged entries: returns &gt;500% in a week, duplicate CSV uploads, and demo account anomalies.
          </p>
        </div>

        <button
          onClick={fetchFlagged}
          disabled={loading}
          className="p-2.5 rounded-xl border border-border bg-card hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      <div className="bg-card rounded-2xl border border-border shadow-xs overflow-hidden">
        <div className="overflow-auto max-h-[calc(100dvh-230px)]">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="sticky top-0 z-20 bg-card">
              <tr className="bg-secondary/40 border-b border-border text-muted-foreground font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3.5 px-6">Trader</th>
                <th className="py-3.5 px-6">Return %</th>
                <th className="py-3.5 px-6">Issue / Reason</th>
                <th className="py-3.5 px-6">Period</th>
                <th className="py-3.5 px-6">Status</th>
                <th className="py-3.5 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-muted-foreground">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2" />
                    Loading flagged reviews...
                  </td>
                </tr>
              ) : flagged.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-muted-foreground">
                    No flagged submissions pending review.
                  </td>
                </tr>
              ) : (
                flagged.map((f) => (
                  <tr key={f.id} className="hover:bg-secondary/30 transition-colors">
                    <td className="py-4 px-6">
                      <div className="font-bold text-foreground text-sm">{f.userName}</div>
                      <div className="text-[11px] text-muted-foreground font-mono">{f.userEmail}</div>
                    </td>

                    <td className="py-4 px-6 font-mono font-bold text-emerald-500 text-sm whitespace-nowrap">
                      {f.returnPercent ? `+${f.returnPercent}%` : "—"}
                    </td>

                    <td className="py-4 px-6 max-w-sm">
                      <span className="px-2 py-1 rounded bg-amber-500/10 text-amber-600 dark:text-amber-500 font-medium leading-relaxed block">
                        {f.reason}
                      </span>
                    </td>

                    <td className="py-4 px-6 uppercase font-mono text-muted-foreground">{f.period}</td>

                    <td className="py-4 px-6">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                          f.status === "APPROVED"
                            ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                            : f.status === "REJECTED"
                            ? "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                            : "bg-amber-500/15 text-amber-600 dark:text-amber-500"
                        }`}
                      >
                        {f.status}
                      </span>
                    </td>

                    <td className="py-4 px-6 text-right space-x-2">
                      {f.status === "PENDING" && (
                        <>
                          <button
                            onClick={() => handleReview(f.id, "APPROVED")}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs cursor-pointer shadow-xs transition-colors"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => handleReview(f.id, "REJECTED")}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-600 text-white font-bold text-xs cursor-pointer shadow-xs transition-colors"
                          >
                            Reject
                          </button>
                        </>
                      )}

                      <button
                        onClick={() => handleToggleVerify(f.userId, f.isVerified)}
                        className="px-2.5 py-1.5 rounded-lg bg-secondary hover:bg-secondary/80 text-foreground font-semibold text-xs border border-border cursor-pointer transition-colors"
                      >
                        {f.isVerified ? "Revoke Verified" : "Verify Trader"}
                      </button>

                      <button
                        onClick={() => handleToggleBan(f.userId, f.isBanned)}
                        className={`px-2.5 py-1.5 rounded-lg font-bold text-xs border cursor-pointer transition-colors ${
                          f.isBanned
                            ? "bg-rose-500/20 text-rose-600 border-rose-500/30 hover:bg-rose-500/30"
                            : "bg-secondary text-muted-foreground border-border hover:text-rose-500"
                        }`}
                      >
                        {f.isBanned ? "Unban" : "Ban User"}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
