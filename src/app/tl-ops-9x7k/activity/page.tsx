'use client';

import React, { useEffect, useState, useCallback } from "react";
import {
  History,
  Users,
  Eye,
  Activity,
  IndianRupee,
  RefreshCw,
  Search,
  Download,
  Calendar,
  TrendingUp,
  CreditCard,
  UserPlus,
  MessageSquare,
  LifeBuoy,
  BookOpen,
  X,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { MagicCard } from "@/components/ui/magic-card";

interface DailySummaryRow {
  date: string;
  label: string;
  fullDate: string;
  uniqueVisitors: number;
  newSignups: number;
  activeUsers: number;
  trades: number;
  paymentsCount: number;
  revenueInr: number;
}

interface ActivityRow {
  id: string;
  kind: "trades" | "payments" | "signups" | "feedback" | "tickets" | "journals";
  user: string;
  email: string;
  action: string;
  detail: string;
  meta: string;
  status: "positive" | "negative" | "info" | "warn" | "neutral";
  createdAt: string;
}

interface AdminActivityData {
  range: { startKey: string; endKey: string; rangeParam: string };
  selectedDay: { date: string; label: string } | null;
  totals: {
    visitors: number;
    signups: number;
    trades: number;
    paymentsCount: number;
    revenueInr: number;
    activeDays: number;
  };
  dailySummary: DailySummaryRow[];
  dailySummaryDesc: DailySummaryRow[];
  activities: ActivityRow[];
  totalActivityMatches: number;
}

type RangePreset = "today" | "7d" | "30d" | "90d" | "all" | "custom";
type ActivityKind = "all" | "trades" | "payments" | "signups" | "feedback" | "tickets" | "journals";
type ChartMetric = "uniqueVisitors" | "newSignups" | "activeUsers" | "trades" | "revenueInr";

function formatIstTime(iso: string) {
  return new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  });
}

function getKindBadge(kind: ActivityRow["kind"]) {
  switch (kind) {
    case "trades":
      return { icon: <TrendingUp size={11} />, label: "Trade", cls: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" };
    case "payments":
      return { icon: <CreditCard size={11} />, label: "Payment", cls: "bg-purple-500/10 text-purple-500 border-purple-500/20" };
    case "signups":
      return { icon: <UserPlus size={11} />, label: "Signup", cls: "bg-blue-500/10 text-blue-500 border-blue-500/20" };
    case "feedback":
      return { icon: <MessageSquare size={11} />, label: "Feedback", cls: "bg-cyan-500/10 text-cyan-500 border-cyan-500/20" };
    case "tickets":
      return { icon: <LifeBuoy size={11} />, label: "Ticket", cls: "bg-amber-500/10 text-amber-500 border-amber-500/20" };
    case "journals":
      return { icon: <BookOpen size={11} />, label: "Journal", cls: "bg-zinc-500/10 text-zinc-400 border-zinc-500/20" };
  }
}

export default function AdminActivityPage() {
  const [range, setRange] = useState<RangePreset>("30d");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [selectedDay, setSelectedDay] = useState<string>("");
  const [typeFilter, setTypeFilter] = useState<ActivityKind>("all");
  const [search, setSearch] = useState("");
  const [chartMetric, setChartMetric] = useState<ChartMetric>("uniqueVisitors");

  const [data, setData] = useState<AdminActivityData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchActivity = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else if (!data) setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        params.set("range", range);
        if (range === "custom") {
          if (customStart) params.set("start", customStart);
          if (customEnd) params.set("end", customEnd);
        }
        if (selectedDay) params.set("date", selectedDay);
        if (typeFilter !== "all") params.set("type", typeFilter);
        if (search.trim()) params.set("search", search.trim());

        const res = await fetch(`/api/admin/activity?${params.toString()}`, {
          cache: "no-store",
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || `HTTP ${res.status}`);
        }
        const json = await res.json();
        setData(json);
      } catch (err: any) {
        setError(err?.message || "Failed to load activity history");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [range, customStart, customEnd, selectedDay, typeFilter, search, data]
  );

  useEffect(() => {
    const t = setTimeout(() => {
      fetchActivity(Boolean(data));
    }, search ? 250 : 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range, customStart, customEnd, selectedDay, typeFilter, search]);

  const metricConfig = {
    uniqueVisitors: { label: "Unique Visitors", color: "#06b6d4", fmt: (v: number) => `${v} visitors` },
    newSignups: { label: "New Signups", color: "#3b82f6", fmt: (v: number) => `${v} signups` },
    activeUsers: { label: "Active Users (DAU)", color: "#10b981", fmt: (v: number) => `${v} active` },
    trades: { label: "Trades Logged", color: "#22c55e", fmt: (v: number) => `${v} trades` },
    revenueInr: { label: "Revenue (INR)", color: "#a855f7", fmt: (v: number) => `₹${v.toLocaleString("en-IN")}` },
  }[chartMetric];

  const exportDailyCsv = () => {
    if (!data?.dailySummaryDesc?.length) return;
    const header = ["Date (IST)", "Unique Visitors", "New Signups", "Active Users", "Trades", "Payments", "Revenue (INR)"];
    const rows = data.dailySummaryDesc.map((d) => [
      d.date,
      d.uniqueVisitors,
      d.newSignups,
      d.activeUsers,
      d.trades,
      d.paymentsCount,
      d.revenueInr,
    ]);
    const csv = [header, ...rows].map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tradinglekha-history-${data.range.startKey}-to-${data.range.endKey}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border/60">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
            <History size={24} className="text-emerald-500" />
            History &amp; Activity Logs
          </h1>
          <p className="text-muted-foreground text-xs sm:text-sm mt-1">
            Day-by-day IST visitors, signups, trades, payments &amp; full user activity table.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={exportDailyCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border/70 bg-card hover:bg-secondary text-xs font-semibold cursor-pointer transition-colors"
          >
            <Download size={14} />
            Export CSV
          </button>
          <button
            onClick={() => fetchActivity(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-foreground text-background hover:opacity-90 text-xs font-semibold cursor-pointer transition-opacity disabled:opacity-60"
          >
            <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="rounded-2xl border border-border/70 bg-card/80 p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            {(["today", "7d", "30d", "90d", "all", "custom"] as RangePreset[]).map((r) => (
              <button
                key={r}
                onClick={() => {
                  setRange(r);
                  if (r === "today") setSelectedDay("");
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                  range === r
                    ? "bg-foreground text-background"
                    : "bg-secondary/60 text-muted-foreground hover:text-foreground border border-border/50"
                }`}
              >
                {r === "today" ? "Today" : r === "all" ? "All (1Y)" : r === "custom" ? "Custom" : r.toUpperCase()}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {range === "custom" && (
              <>
                <input
                  type="date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="px-2.5 py-1.5 rounded-xl border border-border bg-secondary/50 text-xs text-foreground outline-none"
                />
                <span className="text-xs text-muted-foreground">to</span>
                <input
                  type="date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="px-2.5 py-1.5 rounded-xl border border-border bg-secondary/50 text-xs text-foreground outline-none"
                />
              </>
            )}

            <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-border bg-secondary/40 text-xs">
              <Calendar size={13} className="text-muted-foreground" />
              <input
                type="date"
                aria-label="Inspect specific day"
                value={selectedDay}
                onChange={(e) => setSelectedDay(e.target.value)}
                className="bg-transparent text-foreground outline-none text-xs cursor-pointer"
              />
              {selectedDay && (
                <button
                  type="button"
                  onClick={() => setSelectedDay("")}
                  className="text-muted-foreground hover:text-foreground cursor-pointer"
                  title="Clear day filter"
                >
                  <X size={12} />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-2 border-t border-border/50">
          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                { id: "all", label: "All Events" },
                { id: "trades", label: "Trades" },
                { id: "payments", label: "Payments" },
                { id: "signups", label: "Signups" },
                { id: "journals", label: "Journals" },
                { id: "feedback", label: "Feedback" },
                { id: "tickets", label: "Tickets" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => setTypeFilter(t.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                  typeFilter === t.id
                    ? "bg-emerald-500/15 text-emerald-500 border border-emerald-500/30"
                    : "bg-secondary/40 text-muted-foreground hover:text-foreground border border-border/40"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search user, email, symbol, plan..."
              className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-border bg-background text-xs text-foreground outline-none focus:border-emerald-500"
            />
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 text-rose-500 text-xs font-semibold">
          {error}
        </div>
      )}

      {/* Totals KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MagicCard className="p-4 rounded-2xl border border-border/70 bg-card/80">
          <div className="flex items-center justify-between text-muted-foreground mb-2">
            <span className="text-xs font-semibold">Unique Visitors</span>
            <Eye size={15} className="text-cyan-500" />
          </div>
          <div className="text-2xl font-bold font-mono text-foreground">
            {(data?.totals.visitors ?? 0).toLocaleString("en-IN")}
          </div>
          <div className="text-[11px] text-muted-foreground mt-1">Across selected range</div>
        </MagicCard>

        <MagicCard className="p-4 rounded-2xl border border-border/70 bg-card/80">
          <div className="flex items-center justify-between text-muted-foreground mb-2">
            <span className="text-xs font-semibold">New Signups</span>
            <Users size={15} className="text-blue-500" />
          </div>
          <div className="text-2xl font-bold font-mono text-foreground">
            {(data?.totals.signups ?? 0).toLocaleString("en-IN")}
          </div>
          <div className="text-[11px] text-muted-foreground mt-1">{data?.totals.activeDays ?? 0} active days</div>
        </MagicCard>

        <MagicCard className="p-4 rounded-2xl border border-border/70 bg-card/80">
          <div className="flex items-center justify-between text-muted-foreground mb-2">
            <span className="text-xs font-semibold">Trades Logged</span>
            <Activity size={15} className="text-emerald-500" />
          </div>
          <div className="text-2xl font-bold font-mono text-foreground">
            {(data?.totals.trades ?? 0).toLocaleString("en-IN")}
          </div>
          <div className="text-[11px] text-muted-foreground mt-1">All sources combined</div>
        </MagicCard>

        <MagicCard className="p-4 rounded-2xl border border-border/70 bg-card/80">
          <div className="flex items-center justify-between text-muted-foreground mb-2">
            <span className="text-xs font-semibold">Captured Revenue</span>
            <IndianRupee size={15} className="text-purple-500" />
          </div>
          <div className="text-2xl font-bold font-mono text-foreground">
            ₹{(data?.totals.revenueInr ?? 0).toLocaleString("en-IN")}
          </div>
          <div className="text-[11px] text-muted-foreground mt-1">
            {data?.totals.paymentsCount ?? 0} payments captured
          </div>
        </MagicCard>
      </div>

      {/* Historic Trend Chart */}
      <div className="rounded-2xl border border-border/70 bg-card/80 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-foreground">Daily Historic Breakdown</h2>
            <p className="text-xs text-muted-foreground">
              Click any date in the table below to inspect that exact day&apos;s user activity logs.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-secondary/80 border border-border/60 w-fit flex-wrap">
            {(
              [
                { id: "uniqueVisitors", label: "Visitors" },
                { id: "newSignups", label: "Signups" },
                { id: "activeUsers", label: "DAU" },
                { id: "trades", label: "Trades" },
                { id: "revenueInr", label: "Revenue" },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                onClick={() => setChartMetric(m.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-all ${
                  chartMetric === m.id
                    ? "bg-card text-foreground shadow-xs border border-border/50"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data?.dailySummary || []} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <defs>
                <linearGradient id="histGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={metricConfig.color} stopOpacity={0.35} />
                  <stop offset="95%" stopColor={metricConfig.color} stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-border/40" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: "currentColor" }} className="text-muted-foreground" tickLine={false} axisLine={false} minTickGap={24} />
              <YAxis tick={{ fontSize: 11, fill: "currentColor" }} className="text-muted-foreground" tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  borderColor: "hsl(var(--border))",
                  borderRadius: "12px",
                  fontSize: "12px",
                }}
                formatter={(value: any) => [metricConfig.fmt(Number(value || 0)), metricConfig.label]}
              />
              <Area type="monotone" dataKey={chartMetric} stroke={metricConfig.color} strokeWidth={2.2} fill="url(#histGrad)" activeDot={{ r: 5 }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Daily Historic Summary Table */}
      <div className="rounded-2xl border border-border/70 bg-card/80 p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-foreground">Daily Summary Table (IST)</h2>
          {selectedDay && (
            <button
              onClick={() => setSelectedDay("")}
              className="text-xs font-semibold text-emerald-500 hover:underline cursor-pointer"
            >
              Show full range ({data?.range.startKey} → {data?.range.endKey})
            </button>
          )}
        </div>

        <div className="overflow-x-auto max-h-[340px] overflow-y-auto rounded-xl border border-border/60">
          <table className="w-full text-xs text-left">
            <thead className="bg-secondary/80 text-muted-foreground sticky top-0 z-10">
              <tr>
                <th className="px-3.5 py-2.5 font-semibold">Date (IST)</th>
                <th className="px-3.5 py-2.5 font-semibold text-right">Visitors</th>
                <th className="px-3.5 py-2.5 font-semibold text-right">New Signups</th>
                <th className="px-3.5 py-2.5 font-semibold text-right">Active Users</th>
                <th className="px-3.5 py-2.5 font-semibold text-right">Trades</th>
                <th className="px-3.5 py-2.5 font-semibold text-right">Payments</th>
                <th className="px-3.5 py-2.5 font-semibold text-right">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40">
              {(data?.dailySummaryDesc || []).map((row) => {
                const isActive = selectedDay === row.date;
                return (
                  <tr
                    key={row.date}
                    onClick={() => setSelectedDay(isActive ? "" : row.date)}
                    className={`cursor-pointer transition-colors ${
                      isActive ? "bg-emerald-500/10" : "hover:bg-secondary/40"
                    }`}
                  >
                    <td className="px-3.5 py-2.5 font-semibold text-foreground whitespace-nowrap">
                      {row.fullDate}
                    </td>
                    <td className="px-3.5 py-2.5 font-mono text-right text-cyan-500 font-semibold">
                      {row.uniqueVisitors}
                    </td>
                    <td className="px-3.5 py-2.5 font-mono text-right text-blue-500 font-semibold">
                      {row.newSignups}
                    </td>
                    <td className="px-3.5 py-2.5 font-mono text-right text-foreground">
                      {row.activeUsers}
                    </td>
                    <td className="px-3.5 py-2.5 font-mono text-right text-emerald-500 font-semibold">
                      {row.trades}
                    </td>
                    <td className="px-3.5 py-2.5 font-mono text-right text-muted-foreground">
                      {row.paymentsCount}
                    </td>
                    <td className="px-3.5 py-2.5 font-mono text-right font-semibold text-foreground">
                      ₹{row.revenueInr.toLocaleString("en-IN")}
                    </td>
                  </tr>
                );
              })}
              {!loading && (data?.dailySummaryDesc || []).length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                    No historic data in this range.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Activity Log Table for Selected Day / Range */}
      <div className="rounded-2xl border border-border/70 bg-card/80 p-5 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-foreground">
              {data?.selectedDay
                ? `Activity Logs — ${data.selectedDay.label} (IST)`
                : "Activity Logs — Selected Range"}
            </h2>
            <p className="text-xs text-muted-foreground">
              Showing {data?.activities.length ?? 0} of {data?.totalActivityMatches ?? 0} matching events
            </p>
          </div>
          {loading && <span className="text-xs text-muted-foreground animate-pulse">Loading...</span>}
        </div>

        <div className="overflow-x-auto max-h-[520px] overflow-y-auto rounded-xl border border-border/60">
          <table className="w-full text-xs text-left">
            <thead className="bg-secondary/80 text-muted-foreground sticky top-0 z-10">
              <tr>
                <th className="px-3.5 py-2.5 font-semibold">Time (IST)</th>
                <th className="px-3.5 py-2.5 font-semibold">Type</th>
                <th className="px-3.5 py-2.5 font-semibold">User</th>
                <th className="px-3.5 py-2.5 font-semibold">Action</th>
                <th className="px-3.5 py-2.5 font-semibold">Details</th>
                <th className="px-3.5 py-2.5 font-semibold text-right">Tag</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40">
              {(data?.activities || []).map((ev) => {
                const badge = getKindBadge(ev.kind);
                return (
                  <tr key={ev.id} className="hover:bg-secondary/30 transition-colors">
                    <td className="px-3.5 py-2.5 font-mono text-[11px] text-muted-foreground whitespace-nowrap">
                      {formatIstTime(ev.createdAt)}
                    </td>
                    <td className="px-3.5 py-2.5 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-semibold ${badge.cls}`}>
                        {badge.icon}
                        {badge.label}
                      </span>
                    </td>
                    <td className="px-3.5 py-2.5">
                      <div className="font-semibold text-foreground">{ev.user}</div>
                      {ev.email && <div className="text-[10px] text-muted-foreground">{ev.email}</div>}
                    </td>
                    <td className="px-3.5 py-2.5 text-foreground font-medium">{ev.action}</td>
                    <td className={`px-3.5 py-2.5 font-mono text-[11px] ${ev.status === "positive" ? "text-emerald-500 font-semibold" : ev.status === "negative" ? "text-rose-500 font-semibold" : "text-muted-foreground"}`}>
                      {ev.detail}
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-mono text-[10px] text-muted-foreground whitespace-nowrap">
                      {ev.meta}
                    </td>
                  </tr>
                );
              })}
              {!loading && (data?.activities || []).length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">
                    No activity logs found for this filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
