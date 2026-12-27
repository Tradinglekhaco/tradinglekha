"use client";

import React, { useState, useEffect } from "react";
import { Trophy, ShieldCheck, Flag, MousePointer, Users, RefreshCw, Save, CheckCircle, AlertTriangle, ExternalLink } from "lucide-react";
import { toast } from "sonner";

export default function AdminLeaderboardPage() {
  const [loading, setLoading] = useState(true);
  const [recalculating, setRecalculating] = useState(false);
  const [data, setData] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<"overview" | "verifications" | "fairness">("overview");
  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(null);
  const [sponsorForm, setSponsorForm] = useState<any>({
    name: "",
    logoUrl: "",
    affiliateUrl: "",
    ctaText: "Open Account",
    isActive: false,
    prize1: "₹25,000",
    prize2: "₹15,000",
    prize3: "₹10,000",
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/leaderboard");
      if (!res.ok) throw new Error("Failed to load admin data");
      const json = await res.json();
      setData(json);

      if (json.sponsor) {
        setSponsorForm({
          id: json.sponsor.id,
          name: json.sponsor.name || "",
          logoUrl: json.sponsor.logoUrl || "",
          affiliateUrl: json.sponsor.affiliateUrl || "",
          ctaText: json.sponsor.ctaText || "Open Account",
          isActive: Boolean(json.sponsor.isActive),
          prize1: json.sponsor.topPrizes?.[0]?.prize || "₹25,000",
          prize2: json.sponsor.topPrizes?.[1]?.prize || "₹15,000",
          prize3: json.sponsor.topPrizes?.[2]?.prize || "₹10,000",
        });
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to fetch admin settings");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleRecalculate = async () => {
    try {
      setRecalculating(true);
      const res = await fetch("/api/leaderboard/recalculate", { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Recalculation failed");
      toast.success("Leaderboard rankings successfully recalculated!");
      fetchData();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setRecalculating(false);
    }
  };

  const handleReviewVerification = async (
    requestId: string,
    decision: "APPROVED" | "REJECTED"
  ) => {
    try {
      const res = await fetch("/api/admin/leaderboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "review_verification",
          requestId,
          decision,
        }),
      });
      if (!res.ok) throw new Error("Failed to review verification request");
      toast.success(
        decision === "APPROVED"
          ? "Trader approved & listed with verified trades!"
          : "Verification request rejected."
      );
      setData((prev: any) => {
        if (!prev) return prev;
        const target = (prev.verificationRequests || []).find((v: any) => v.id === requestId);
        const wasPending = target?.status === "PENDING";
        return {
          ...prev,
          verificationRequests: (prev.verificationRequests || []).map((v: any) =>
            v.id === requestId
              ? { ...v, status: decision, ...(decision === "APPROVED" ? { isVerifiedTrader: true } : {}) }
              : v
          ),
          stats: {
            ...(prev.stats || {}),
            pendingVerificationsCount: wasPending
              ? Math.max(0, (prev.stats?.pendingVerificationsCount || 0) - 1)
              : prev.stats?.pendingVerificationsCount || 0,
          },
        };
      });
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleSaveSponsor = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        action: "update_sponsor",
        id: sponsorForm.id,
        name: sponsorForm.name,
        logoUrl: sponsorForm.logoUrl,
        affiliateUrl: sponsorForm.affiliateUrl,
        ctaText: sponsorForm.ctaText,
        isActive: sponsorForm.isActive,
        topPrizes: [
          { rank: 1, prize: sponsorForm.prize1 },
          { rank: 2, prize: sponsorForm.prize2 },
          { rank: 3, prize: sponsorForm.prize3 },
        ],
      };

      const res = await fetch("/api/admin/leaderboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error("Failed to update sponsor config");
      toast.success("Sponsor & contest configuration saved!");
      fetchData();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleReviewFlag = async (flagId: string, status: "APPROVED" | "REJECTED") => {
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
      toast.success(`Flagged entry marked as ${status}`);
      setData((prev: any) => {
        if (!prev) return prev;
        const target = (prev.flagged || []).find((f: any) => f.id === flagId);
        const wasPending = target?.status === "PENDING";
        return {
          ...prev,
          flagged: (prev.flagged || []).map((f: any) =>
            f.id === flagId ? { ...f, status } : f
          ),
          stats: {
            ...(prev.stats || {}),
            pendingFlagsCount: wasPending
              ? Math.max(0, (prev.stats?.pendingFlagsCount || 0) - 1)
              : prev.stats?.pendingFlagsCount || 0,
          },
        };
      });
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

      if (!res.ok) throw new Error("Verification update failed");
      toast.success(`User verification ${!currentStatus ? "Granted (VERIFIED)" : "Revoked (UNVERIFIED)"}`);
      setData((prev: any) => {
        if (!prev) return prev;
        return {
          ...prev,
          flagged: (prev.flagged || []).map((f: any) =>
            f.userId === userId ? { ...f, isVerified: !currentStatus } : f
          ),
          verificationRequests: (prev.verificationRequests || []).map((v: any) =>
            v.userId === userId ? { ...v, isVerifiedTrader: !currentStatus } : v
          ),
        };
      });
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <RefreshCw className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="h-[calc(100dvh-6rem)] sm:h-[calc(100dvh-7rem)] lg:h-[calc(100dvh-8rem)] flex flex-col gap-5 min-h-0 animate-in fade-in duration-500">
      {/* Top Header */}
      <div className="shrink-0 flex flex-col gap-4 border-b border-border/60 pb-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-3">
              <Trophy className="text-amber-500 w-8 h-8" />
              Leaderboard &amp; Contests
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              Manage multi-account Return % formula rankings, sponsor configurations, and anti-cheat reviews.
            </p>
          </div>

          <button
            onClick={handleRecalculate}
            disabled={recalculating}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition-colors cursor-pointer disabled:opacity-50 self-start sm:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${recalculating ? "animate-spin" : ""}`} />
            <span>{recalculating ? "Recalculating..." : "Recalculate Rankings"}</span>
          </button>
        </div>

        {/* Section Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("overview")}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              activeTab === "overview"
                ? "bg-foreground text-background shadow-xs"
                : "bg-secondary/70 text-muted-foreground hover:text-foreground border border-border"
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>Overview &amp; Sponsor</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("verifications")}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              activeTab === "verifications"
                ? "bg-foreground text-background shadow-xs"
                : "bg-secondary/70 text-muted-foreground hover:text-foreground border border-border"
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Verification Requests</span>
            {(data?.stats?.pendingVerificationsCount || 0) > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-emerald-500/20 text-emerald-500">
                {data.stats.pendingVerificationsCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("fairness")}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              activeTab === "fairness"
                ? "bg-foreground text-background shadow-xs"
                : "bg-secondary/70 text-muted-foreground hover:text-foreground border border-border"
            }`}
          >
            <Flag className="w-3.5 h-3.5 text-amber-500" />
            <span>Anti-Cheat &amp; Fairness Review</span>
            {(data?.stats?.pendingFlagsCount || 0) > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-amber-500/20 text-amber-500">
                {data.stats.pendingFlagsCount}
              </span>
            )}
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto space-y-6 pr-1">
      {activeTab === "overview" && (
        <>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl border border-border bg-card shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Ranked</span>
            <Trophy className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-black text-foreground">{data?.stats?.totalEntries ?? 0}</div>
          <div className="text-[11px] text-muted-foreground mt-1">Across 3 accounts</div>
        </div>

        <div className="p-5 rounded-2xl border border-border bg-card shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Pending Flags</span>
            <AlertTriangle className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black text-amber-500">{data?.stats?.pendingFlagsCount ?? 0}</div>
          <div className="text-[11px] text-muted-foreground mt-1">Require anti-cheat review</div>
        </div>

        <div className="p-5 rounded-2xl border border-border bg-card shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Affiliate Clicks</span>
            <MousePointer className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-black text-foreground">{data?.stats?.totalAffiliateClicks ?? 0}</div>
          <div className="text-[11px] text-muted-foreground mt-1">Tracked outbound broker clicks</div>
        </div>

        <div className="p-5 rounded-2xl border border-border bg-card shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Referrals</span>
            <Users className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-2xl font-black text-foreground">{data?.stats?.totalReferrals ?? 0}</div>
          <div className="text-[11px] text-muted-foreground mt-1">Trader invitations</div>
        </div>
      </div>

      {/* Sponsor & Contest Controls */}
      <div className="p-6 rounded-2xl border border-border bg-card space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
          <div>
            <h2 className="text-lg font-bold text-foreground">Sponsor &amp; Contest Engine</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Configure &quot;Presented by&quot; broker sponsor, affiliate link tracking, and weekly/monthly prize pools.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-muted-foreground">Sponsor Visibility:</span>
            <button
              type="button"
              onClick={() => setSponsorForm((prev: any) => ({ ...prev, isActive: !prev.isActive }))}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                sponsorForm.isActive
                  ? "bg-emerald-500 text-white shadow-xs"
                  : "bg-secondary text-muted-foreground border border-border"
              }`}
            >
              {sponsorForm.isActive ? "ACTIVE (Visible on Leaderboard)" : "HIDDEN (Turned Off)"}
            </button>
          </div>
        </div>

        <form onSubmit={handleSaveSponsor} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-foreground block mb-1">Sponsor Brand Name</label>
              <input
                type="text"
                value={sponsorForm.name}
                onChange={(e) => setSponsorForm({ ...sponsorForm, name: e.target.value })}
                placeholder="e.g. Zerodha, Binance, Exness"
                className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/50 border border-border text-xs text-foreground outline-none focus:border-foreground/40 font-medium"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-foreground block mb-1">Affiliate Outbound URL</label>
              <input
                type="url"
                value={sponsorForm.affiliateUrl}
                onChange={(e) => setSponsorForm({ ...sponsorForm, affiliateUrl: e.target.value })}
                placeholder="https://broker.com/open-account?ref=tradinglekha"
                className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/50 border border-border text-xs text-foreground outline-none focus:border-foreground/40 font-mono"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-foreground block mb-1">Logo URL (Optional)</label>
              <input
                type="text"
                value={sponsorForm.logoUrl}
                onChange={(e) => setSponsorForm({ ...sponsorForm, logoUrl: e.target.value })}
                placeholder="https://.../logo.png"
                className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/50 border border-border text-xs text-foreground outline-none focus:border-foreground/40"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-foreground block mb-1">CTA Button Text</label>
              <input
                type="text"
                value={sponsorForm.ctaText}
                onChange={(e) => setSponsorForm({ ...sponsorForm, ctaText: e.target.value })}
                placeholder="e.g. Open Free Demat, Join Contest"
                className="w-full px-3.5 py-2.5 rounded-xl bg-secondary/50 border border-border text-xs text-foreground outline-none focus:border-foreground/40 font-medium"
              />
            </div>
          </div>

          {/* Prize pool inputs */}
          <div className="pt-2">
            <span className="text-xs font-bold text-foreground block mb-2">Top 3 Contest Prize Showcase</span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <span className="text-[11px] font-mono font-bold text-amber-500 block mb-1">Rank 1 Prize</span>
                <input
                  type="text"
                  value={sponsorForm.prize1}
                  onChange={(e) => setSponsorForm({ ...sponsorForm, prize1: e.target.value })}
                  placeholder="₹25,000 Cash Prize"
                  className="w-full px-3 py-2 rounded-xl bg-secondary/50 border border-border text-xs text-foreground"
                />
              </div>
              <div>
                <span className="text-[11px] font-mono font-bold text-slate-400 block mb-1">Rank 2 Prize</span>
                <input
                  type="text"
                  value={sponsorForm.prize2}
                  onChange={(e) => setSponsorForm({ ...sponsorForm, prize2: e.target.value })}
                  placeholder="₹15,000 Cash Prize"
                  className="w-full px-3 py-2 rounded-xl bg-secondary/50 border border-border text-xs text-foreground"
                />
              </div>
              <div>
                <span className="text-[11px] font-mono font-bold text-amber-700 dark:text-amber-600 block mb-1">Rank 3 Prize</span>
                <input
                  type="text"
                  value={sponsorForm.prize3}
                  onChange={(e) => setSponsorForm({ ...sponsorForm, prize3: e.target.value })}
                  placeholder="₹10,000 Cash Prize"
                  className="w-full px-3 py-2 rounded-xl bg-secondary/50 border border-border text-xs text-foreground"
                />
              </div>
            </div>
          </div>

          <div className="pt-3 flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-sm transition-all cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Configuration</span>
            </button>
          </div>
        </form>
      </div>

      {/* Verification Requests Queue (Pro & Premium) */}
      </>
      )}

      {activeTab === "verifications" && (
      <div className="bg-card border border-border rounded-2xl p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
              <ShieldCheck size={18} className="text-emerald-500" />
              Leaderboard Verification Requests
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Inspect Pro &amp; Premium applicants&apos; trade history before approving their verified leaderboard listing.
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 text-xs font-mono font-bold">
            {data?.stats?.pendingVerificationsCount || 0} Pending
          </span>
        </div>

        <div className="space-y-3">
          {!data?.verificationRequests?.length ? (
            <div className="py-8 text-center text-xs text-muted-foreground border border-dashed border-border rounded-xl">
              No verification requests yet.
            </div>
          ) : (
            data.verificationRequests.map((vr: any) => {
              const isExpanded = expandedHistoryId === vr.id;
              return (
                <div
                  key={vr.id}
                  className="rounded-xl border border-border bg-secondary/20 p-4 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-foreground">{vr.userName}</span>
                        <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20 font-bold">
                          {vr.tier}
                        </span>
                        <span
                          className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                            vr.status === "APPROVED"
                              ? "bg-emerald-500/15 text-emerald-500"
                              : vr.status === "REJECTED"
                              ? "bg-rose-500/15 text-rose-500"
                              : "bg-amber-500/15 text-amber-500"
                          }`}
                        >
                          {vr.status}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {vr.userEmail} · Broker: <strong className="text-foreground">{vr.brokerName || "N/A"}</strong> ·{" "}
                        {vr.totalTradesAtReq} trades · {vr.winRateAtReq}% WR · Net P&amp;L: ${vr.netPnlAtReq.toFixed(2)}
                      </p>
                      {vr.accountProofNote && (
                        <p className="text-xs text-foreground/90 bg-card/70 border border-border/60 rounded-lg px-3 py-2 mt-1">
                          {vr.accountProofNote}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setExpandedHistoryId(isExpanded ? null : vr.id)}
                        className="px-3 py-1.5 rounded-lg border border-border bg-card hover:bg-secondary text-xs font-semibold text-foreground cursor-pointer"
                      >
                        {isExpanded ? "Hide Trade History" : `Inspect Trades (${vr.recentTrades?.length || 0})`}
                      </button>
                      {vr.status === "PENDING" && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleReviewVerification(vr.id, "APPROVED")}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                          >
                            Approve &amp; List
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReviewVerification(vr.id, "REJECTED")}
                            className="px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-500 text-xs font-bold cursor-pointer"
                          >
                            Reject
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="pt-2 border-t border-border/60 overflow-x-auto">
                      {vr.recentTrades?.length === 0 ? (
                        <p className="text-xs text-muted-foreground py-3">No closed trades logged yet.</p>
                      ) : (
                        <table className="w-full text-left text-[11px] border-collapse">
                          <thead>
                            <tr className="border-b border-border text-muted-foreground">
                              <th className="py-2 pr-3">Symbol</th>
                              <th className="py-2 pr-3">Side</th>
                              <th className="py-2 pr-3">Entry → Exit</th>
                              <th className="py-2 pr-3">P&amp;L</th>
                              <th className="py-2 pr-3">Grade</th>
                              <th className="py-2 pr-3">Source</th>
                              <th className="py-2">Closed</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border/50">
                            {vr.recentTrades.map((t: any) => (
                              <tr key={t.id}>
                                <td className="py-1.5 pr-3 font-bold text-foreground">{t.symbol}</td>
                                <td className="py-1.5 pr-3 font-mono">{t.side}</td>
                                <td className="py-1.5 pr-3 font-mono text-muted-foreground">
                                  {t.entryPrice ?? "—"} → {t.exitPrice ?? "—"}
                                </td>
                                <td
                                  className={`py-1.5 pr-3 font-mono font-bold ${
                                    t.pnl >= 0 ? "text-emerald-500" : "text-rose-500"
                                  }`}
                                >
                                  {t.pnl >= 0 ? "+" : ""}
                                  {t.pnl.toFixed(2)} {t.currency || "USD"}
                                </td>
                                <td className="py-1.5 pr-3 font-mono">{t.grade || "—"}</td>
                                <td className="py-1.5 pr-3 uppercase font-mono text-muted-foreground">
                                  {t.source || "manual"}
                                </td>
                                <td className="py-1.5 text-muted-foreground font-mono">
                                  {t.closedAt ? new Date(t.closedAt).toLocaleDateString() : "—"}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      )}

      {/* Flagged Submissions Review Table */}
      {activeTab === "fairness" && (
      <div className="p-6 rounded-2xl border border-border bg-card space-y-4">
        <div>
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            <Flag className="w-5 h-5 text-amber-500" />
            Anti-Cheat &amp; Fairness Reviews
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Entries auto-flagged for high return anomalies (&gt;500% in a week), duplicate CSV files, or demo account defaults.
          </p>
        </div>

        <div className="overflow-auto max-h-[420px]">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="sticky top-0 z-20 bg-card">
              <tr className="border-b border-border text-muted-foreground font-semibold">
                <th className="py-3 px-4">Trader</th>
                <th className="py-3 px-4">Return %</th>
                <th className="py-3 px-4">Reason / Details</th>
                <th className="py-3 px-4">Period</th>
                <th className="py-3 px-4">Flagged At</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data?.flagged?.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-muted-foreground">
                    No flagged submissions pending review.
                  </td>
                </tr>
              ) : (
                data?.flagged?.map((f: any) => (
                  <tr key={f.id} className="hover:bg-secondary/40 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-bold text-foreground">{f.userName}</div>
                      <div className="text-[10px] text-muted-foreground">{f.userEmail}</div>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-emerald-500 whitespace-nowrap">
                      {f.returnPercent ? `+${f.returnPercent}%` : "N/A"}
                    </td>
                    <td className="py-3 px-4 text-muted-foreground max-w-sm space-y-1">
                      <div>{f.reason}</div>
                      {f.details && (
                        <div className="text-[10.5px] space-y-0.5">
                          <div>
                            Trades: <span className="font-mono font-semibold text-foreground">{f.details.totalClosedTrades}</span>
                            {f.details.latestTradeAt && (
                              <> · Latest: <span className="font-mono">{new Date(f.details.latestTradeAt).toLocaleString()}</span></>
                            )}
                          </div>
                          {f.details.duplicateSamples?.map((d: any, i: number) => (
                            <div key={i} className="font-mono text-amber-600 dark:text-amber-400">
                              Dup ×{d.count}: {d.symbol} {d.side} {d.size} @ {d.entryPrice} ({new Date(d.closedAt).toLocaleString()})
                            </div>
                          ))}
                          {f.details.impossibleSamples?.map((t: any, i: number) => (
                            <div key={i} className="font-mono text-rose-500">
                              Bad timestamp: {t.symbol} ({new Date(t.closedAt).toLocaleString()})
                            </div>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 uppercase font-mono">{f.period}</td>
                    <td className="py-3 px-4 font-mono text-[11px] text-muted-foreground whitespace-nowrap">
                      {f.createdAt ? new Date(f.createdAt).toLocaleString() : "—"}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                          f.status === "APPROVED"
                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                            : f.status === "REJECTED"
                            ? "bg-rose-500/10 text-rose-600 dark:text-rose-400"
                            : "bg-amber-500/10 text-amber-600 dark:text-amber-500"
                        }`}
                      >
                        {f.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      {f.status === "PENDING" && (
                        <>
                          <button
                            onClick={() => handleReviewFlag(f.id, "APPROVED")}
                            className="px-2.5 py-1 rounded bg-emerald-500/15 text-emerald-600 hover:bg-emerald-500/25 font-bold cursor-pointer"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => handleReviewFlag(f.id, "REJECTED")}
                            className="px-2.5 py-1 rounded bg-rose-500/15 text-rose-600 hover:bg-rose-500/25 font-bold cursor-pointer"
                          >
                            Reject
                          </button>
                        </>
                      )}
                      <button
                        onClick={() => handleToggleVerify(f.userId, f.isVerified)}
                        className="px-2.5 py-1 rounded bg-secondary hover:bg-secondary/80 text-foreground font-semibold cursor-pointer border border-border"
                      >
                        {f.isVerified ? "Revoke Verified" : "Grant Verified"}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
      )}
      </div>
    </div>
  );
}
