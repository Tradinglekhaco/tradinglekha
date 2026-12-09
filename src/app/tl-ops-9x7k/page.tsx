'use client';

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Users,
  TrendingUp,
  Activity,
  AlertTriangle,
  CheckCircle2,
  ShieldCheck,
  ArrowUpRight,
  Clock,
  Database,
  RefreshCw,
  IndianRupee,
  LifeBuoy,
  Flag,
  Receipt,
  Trophy,
  MessageSquareQuote,
  Link2,
  Bell,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { MagicCard } from "@/components/ui/magic-card";

interface AdminOverviewData {
  kpis: {
    totalUsers: number;
    newUsers7d: number;
    newUsers30d: number;
    verifiedUsers: number;
    bannedUsers: number;
    totalTrades: number;
    tradesToday: number;
    tradesLast30d: number;
    paidUsers: number;
    proUsers: number;
    premiumUsers: number;
    basicUsers: number;
    totalRevenueInr: number;
    revenue30dInr: number;
    revenue7dInr: number;
    pendingActions: number;
    pendingRefunds: number;
    openTickets: number;
    flaggedUsersCount: number;
    waitlistCount: number;
    brokerConnectionsCount: number;
    dau: number;
    mau: number;
  };
  dailySeries: {
    date: string;
    label: string;
    users: number;
    trades: number;
    revenue: number;
  }[];
  tierDistribution: { name: string; value: number; color: string }[];
  ingestionBreakdown: { name: string; value: number; color: string }[];
  activityStream: {
    id: string;
    user: string;
    email: string;
    event: string;
    createdAt: string;
    type: "success" | "info" | "warn" | "neutral";
  }[];
  systemHealth: {
    dbLatencyMs: number;
    services: { name: string; configured: boolean; detail: string }[];
  };
}

function formatRelative(iso: string) {
  const diffSec = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const min = Math.floor(diffSec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  return `${Math.floor(hr / 24)}d ago`;
}

export default function AdminOverviewPage() {
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [chartMetric, setChartMetric] = useState<"trades" | "users" | "revenue">("trades");

  const fetchOverview = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `HTTP ${res.status}`);
      }
      const json = await res.json();
      setData(json);
    } catch (err: any) {
      setError(err?.message || "Failed to load admin overview");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  if (loading && !data) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-14 bg-card rounded-2xl border border-border" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 bg-card rounded-2xl border border-border" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 h-80 bg-card rounded-2xl border border-border" />
          <div className="lg:col-span-4 h-80 bg-card rounded-2xl border border-border" />
        </div>
      </div>
    );
  }

  const kpis = data?.kpis;
  const conversionRate =
    kpis && kpis.totalUsers > 0 ? ((kpis.paidUsers / kpis.totalUsers) * 100).toFixed(1) : "0.0";

  const metricConfig = {
    trades: {
      label: "Trades Logged",
      color: "#10b981",
      formatter: (v: number) => `${v} trades`,
    },
    users: {
      label: "New Signups",
      color: "#3b82f6",
      formatter: (v: number) => `${v} users`,
    },
    revenue: {
      label: "Daily Revenue",
      color: "#a855f7",
      formatter: (v: number) => `₹${v.toLocaleString("en-IN")}`,
    },
  }[chartMetric];

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border/60">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Admin Command Center
          </h1>
          <p className="text-muted-foreground text-xs sm:text-sm mt-1">
            Live platform telemetry, user growth, revenue analytics, and moderation queues.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => fetchOverview(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-secondary/80 border border-border text-foreground hover:bg-secondary transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={13} className={refreshing ? "animate-spin" : ""} />
            {refreshing ? "Syncing..." : "Refresh"}
          </button>
          <Link
            href="/tl-ops-9x7k/notifications"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 hover:bg-emerald-500/25 transition-colors"
          >
            <Bell size={13} />
            Push Notification
          </Link>
          <Link
            href="/tl-ops-9x7k/users"
            className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-secondary/80 border border-border text-foreground hover:bg-secondary transition-colors"
          >
            Manage Users
          </Link>
          <Link
            href="/tl-ops-9x7k/subscriptions"
            className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 transition-colors"
          >
            Billing &amp; Revenue
          </Link>
        </div>
      </div>

      {/* Admin Quick Control Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { href: "/tl-ops-9x7k/notifications", label: "Push Notifications", desc: "Broadcast alerts", icon: <Bell size={15} className="text-emerald-500" /> },
          { href: "/tl-ops-9x7k/users", label: "Users & Access", desc: `${kpis?.totalUsers ?? 0} traders`, icon: <Users size={15} className="text-blue-500" /> },
          { href: "/tl-ops-9x7k/subscriptions", label: "Subscriptions", desc: `${kpis?.paidUsers ?? 0} paid`, icon: <Receipt size={15} className="text-emerald-500" /> },
          { href: "/tl-ops-9x7k/flagged", label: "Flagged Trades", desc: "Moderation queue", icon: <Flag size={15} className="text-rose-500" /> },
          { href: "/tl-ops-9x7k/leaderboard", label: "Leaderboard", desc: "Rankings & scoring", icon: <Trophy size={15} className="text-amber-500" /> },
          { href: "/tl-ops-9x7k/testimonials", label: "Testimonials", desc: "Wall of Love", icon: <MessageSquareQuote size={15} className="text-purple-500" /> },
        ].map((ctrl) => (
          <Link
            key={ctrl.href}
            href={ctrl.href}
            className="group p-3.5 rounded-2xl border border-border/70 bg-card/80 hover:border-foreground/30 hover:bg-secondary/40 transition-all flex items-center gap-3"
          >
            <div className="w-8 h-8 rounded-xl bg-secondary border border-border flex items-center justify-center shrink-0">
              {ctrl.icon}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-foreground truncate">{ctrl.label}</div>
              <div className="text-[10px] text-muted-foreground truncate">{ctrl.desc}</div>
            </div>
          </Link>
        ))}
      </div>

      {error && (
        <div className="p-4 rounded-2xl border border-red-500/30 bg-red-500/10 text-red-500 text-xs font-medium">
          {error}
        </div>
      )}

      {/* Top 5 Live KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <MagicCard className="p-5 rounded-2xl border border-border/70 bg-card/80">
          <div className="flex items-center justify-between text-muted-foreground mb-3">
            <span className="text-xs font-semibold">Registered Traders</span>
            <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center">
              <Users size={16} />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono text-foreground">
              {(kpis?.totalUsers ?? 0).toLocaleString("en-IN")}
            </span>
            <span className="text-xs font-semibold text-emerald-500 font-mono">
              +{kpis?.newUsers7d ?? 0} (7d)
            </span>
          </div>
          <div className="text-[11px] text-muted-foreground mt-2 pt-2 border-t border-border/40 flex items-center justify-between">
            <span>{kpis?.verifiedUsers ?? 0} verified</span>
            <span>{kpis?.bannedUsers ?? 0} banned</span>
          </div>
        </MagicCard>

        <MagicCard className="p-5 rounded-2xl border border-border/70 bg-card/80">
          <div className="flex items-center justify-between text-muted-foreground mb-3">
            <span className="text-xs font-semibold">Active Users (DAU / MAU)</span>
            <div className="w-8 h-8 rounded-xl bg-cyan-500/10 text-cyan-500 flex items-center justify-center">
              <TrendingUp size={16} />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono text-foreground">
              {(kpis?.dau ?? 0).toLocaleString("en-IN")}
              <span className="text-xs font-normal text-muted-foreground ml-1">DAU</span>
            </span>
            <span className="text-xs font-semibold text-cyan-500 font-mono">
              {(kpis?.mau ?? 0).toLocaleString("en-IN")} MAU
            </span>
          </div>
          <div className="text-[11px] text-muted-foreground mt-2 pt-2 border-t border-border/40 flex items-center justify-between">
            <span>
              {(kpis?.mau ?? 0) > 0
                ? `${Math.round(((kpis?.dau ?? 0) / (kpis?.mau ?? 1)) * 100)}% stickiness`
                : "0% stickiness"}
            </span>
            <span>30d active</span>
          </div>
        </MagicCard>

        <MagicCard className="p-5 rounded-2xl border border-border/70 bg-card/80">
          <div className="flex items-center justify-between text-muted-foreground mb-3">
            <span className="text-xs font-semibold">Captured Revenue</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
              <IndianRupee size={16} />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono text-foreground">
              ₹{(kpis?.totalRevenueInr ?? 0).toLocaleString("en-IN")}
            </span>
            <span className="text-xs font-semibold text-emerald-500 font-mono">
              ₹{(kpis?.revenue30dInr ?? 0).toLocaleString("en-IN")} (30d)
            </span>
          </div>
          <div className="text-[11px] text-muted-foreground mt-2 pt-2 border-t border-border/40 flex items-center justify-between">
            <span>{kpis?.paidUsers ?? 0} active paid</span>
            <span>{conversionRate}% conversion</span>
          </div>
        </MagicCard>

        <MagicCard className="p-5 rounded-2xl border border-border/70 bg-card/80">
          <div className="flex items-center justify-between text-muted-foreground mb-3">
            <span className="text-xs font-semibold">Total Trades Logged</span>
            <div className="w-8 h-8 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center">
              <Activity size={16} />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono text-foreground">
              {(kpis?.totalTrades ?? 0).toLocaleString("en-IN")}
            </span>
            <span className="text-xs font-semibold text-emerald-500 font-mono">
              +{kpis?.tradesToday ?? 0} today
            </span>
          </div>
          <div className="text-[11px] text-muted-foreground mt-2 pt-2 border-t border-border/40 flex items-center justify-between">
            <span>{kpis?.tradesLast30d ?? 0} in 30d</span>
            <span>{kpis?.brokerConnectionsCount ?? 0} live brokers</span>
          </div>
        </MagicCard>

        <MagicCard className="p-5 rounded-2xl border border-border/70 bg-card/80">
          <div className="flex items-center justify-between text-muted-foreground mb-3">
            <span className="text-xs font-semibold">Moderation &amp; Support</span>
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
              <AlertTriangle size={16} />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono text-foreground">
              {kpis?.pendingActions ?? 0}
            </span>
            <span className="text-xs font-semibold text-amber-500 font-mono">
              {kpis?.pendingRefunds ?? 0} refunds
            </span>
          </div>
          <div className="text-[11px] text-muted-foreground mt-2 pt-2 border-t border-border/40 flex items-center justify-between">
            <span>{kpis?.openTickets ?? 0} open tickets</span>
            <span>{kpis?.flaggedUsersCount ?? 0} flagged</span>
          </div>
        </MagicCard>
      </div>

      {/* Analytics Graphs Row: 30-Day Growth AreaChart + Tier Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 rounded-2xl border border-border/70 bg-card/80 p-5 sm:p-6 shadow-xs flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
                <TrendingUp size={16} className="text-emerald-500" />
                30-Day Platform Trajectory
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Daily {metricConfig.label.toLowerCase()} across Trading Lekha
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-xl bg-secondary/80 border border-border/60 w-fit">
              {(["trades", "users", "revenue"] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setChartMetric(m)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer capitalize ${
                    chartMetric === m
                      ? "bg-card text-foreground shadow-xs border border-border/50"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.dailySeries || []} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="adminMetricGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={metricConfig.color} stopOpacity={0.35} />
                    <stop offset="95%" stopColor={metricConfig.color} stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-border/40" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: "currentColor" }}
                  className="text-muted-foreground"
                  tickLine={false}
                  axisLine={false}
                  interval="preserveStartEnd"
                  minTickGap={24}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "currentColor" }}
                  className="text-muted-foreground"
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    borderColor: "hsl(var(--border))",
                    borderRadius: "12px",
                    fontSize: "12px",
                  }}
                  formatter={(value: any) => [metricConfig.formatter(Number(value || 0)), metricConfig.label]}
                />
                <Area
                  type="monotone"
                  dataKey={chartMetric}
                  stroke={metricConfig.color}
                  strokeWidth={2.2}
                  fill="url(#adminMetricGrad)"
                  activeDot={{ r: 5 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Tier Distribution Donut */}
        <div className="lg:col-span-4 rounded-2xl border border-border/70 bg-card/80 p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-bold text-foreground">Subscription Tier Mix</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Active user distribution across plans
            </p>
          </div>

          <div className="h-48 w-full my-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data?.tierDistribution || []}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={76}
                  paddingAngle={4}
                >
                  {(data?.tierDistribution || []).map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} stroke="transparent" />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    borderColor: "hsl(var(--border))",
                    borderRadius: "12px",
                    fontSize: "12px",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-2 pt-3 border-t border-border/50">
            {(data?.tierDistribution || []).map((item) => (
              <div key={item.name} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-muted-foreground font-medium">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                  {item.name}
                </span>
                <span className="font-mono font-bold text-foreground">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Second Row: Trade Ingestion BarChart + Action Queues */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-2xl border border-border/70 bg-card/80 p-5 sm:p-6 shadow-xs">
          <div className="mb-4">
            <h2 className="text-sm font-bold text-foreground">Trade Ingestion Channels (30d)</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              How traders are logging positions
            </p>
          </div>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.ingestionBreakdown || []} layout="vertical" margin={{ top: 0, right: 16, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-border/40" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} width={84} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    borderColor: "hsl(var(--border))",
                    borderRadius: "12px",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="value" radius={[0, 8, 8, 0]} barSize={20}>
                  {(data?.ingestionBreakdown || []).map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Quick Admin Action Queues */}
        <div className="lg:col-span-7 rounded-2xl border border-border/70 bg-card/80 p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div className="mb-4">
            <h2 className="text-sm font-bold text-foreground">Quick Admin Modules &amp; Queues</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Jump directly into moderation, billing, and user controls
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Link
              href="/tl-ops-9x7k/subscriptions"
              className="p-3.5 rounded-xl border border-border/70 bg-secondary/30 hover:bg-secondary/60 transition-colors flex items-center justify-between group"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
                  <Receipt size={16} />
                </div>
                <div>
                  <div className="text-xs font-bold text-foreground">Refunds &amp; Billing</div>
                  <div className="text-[11px] text-muted-foreground">
                    {kpis?.pendingRefunds ?? 0} pending review
                  </div>
                </div>
              </div>
              <ArrowUpRight size={15} className="text-muted-foreground group-hover:text-foreground transition-colors" />
            </Link>

            <Link
              href="/tl-ops-9x7k/flagged"
              className="p-3.5 rounded-xl border border-border/70 bg-secondary/30 hover:bg-secondary/60 transition-colors flex items-center justify-between group"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-red-500/10 text-red-500 flex items-center justify-center">
                  <Flag size={16} />
                </div>
                <div>
                  <div className="text-xs font-bold text-foreground">Flagged Anomalies</div>
                  <div className="text-[11px] text-muted-foreground">
                    {kpis?.flaggedUsersCount ?? 0} flagged accounts
                  </div>
                </div>
              </div>
              <ArrowUpRight size={15} className="text-muted-foreground group-hover:text-foreground transition-colors" />
            </Link>

            <Link
              href="/tl-ops-9x7k/leaderboard"
              className="p-3.5 rounded-xl border border-border/70 bg-secondary/30 hover:bg-secondary/60 transition-colors flex items-center justify-between group"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                  <Trophy size={16} />
                </div>
                <div>
                  <div className="text-xs font-bold text-foreground">Leaderboard Verification</div>
                  <div className="text-[11px] text-muted-foreground">
                    {kpis?.verifiedUsers ?? 0} verified traders
                  </div>
                </div>
              </div>
              <ArrowUpRight size={15} className="text-muted-foreground group-hover:text-foreground transition-colors" />
            </Link>

            <Link
              href="/tl-ops-9x7k/testimonials"
              className="p-3.5 rounded-xl border border-border/70 bg-secondary/30 hover:bg-secondary/60 transition-colors flex items-center justify-between group"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center">
                  <MessageSquareQuote size={16} />
                </div>
                <div>
                  <div className="text-xs font-bold text-foreground">Testimonials &amp; Waitlist</div>
                  <div className="text-[11px] text-muted-foreground">
                    {kpis?.waitlistCount ?? 0} waitlist signups
                  </div>
                </div>
              </div>
              <ArrowUpRight size={15} className="text-muted-foreground group-hover:text-foreground transition-colors" />
            </Link>
          </div>
        </div>
      </div>

      {/* Bottom Row: Live Activity Stream + System & Integration Health */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-border/70 bg-card/80 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-border/60 pb-3">
            <div className="flex items-center gap-2">
              <LifeBuoy size={16} className="text-emerald-500" />
              <h3 className="text-sm font-bold text-foreground">Recent Platform Activity</h3>
            </div>
            <span className="text-[11px] font-mono text-muted-foreground">Live Postgres Feed</span>
          </div>

          <div className="divide-y divide-border/40">
            {(data?.activityStream || []).length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground">
                No recent platform events recorded yet.
              </div>
            ) : (
              (data?.activityStream || []).map((ev) => (
                <div key={ev.id} className="py-3 flex items-start justify-between gap-3 text-xs">
                  <div className="space-y-0.5 min-w-0">
                    <div className="font-semibold text-foreground truncate">
                      {ev.user}{" "}
                      {ev.email && <span className="text-muted-foreground font-normal">({ev.email})</span>}
                    </div>
                    <div className="text-muted-foreground truncate">{ev.event}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] font-mono text-muted-foreground flex items-center gap-1">
                      <Clock size={11} />
                      {formatRelative(ev.createdAt)}
                    </span>
                    <span
                      className={`w-2 h-2 rounded-full ${
                        ev.type === "success"
                          ? "bg-emerald-500"
                          : ev.type === "warn"
                          ? "bg-amber-500"
                          : ev.type === "info"
                          ? "bg-blue-500"
                          : "bg-zinc-400"
                      }`}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-border/70 bg-card/80 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-border/60 pb-3">
            <div className="flex items-center gap-2">
              <Database size={16} className="text-emerald-500" />
              <h3 className="text-sm font-bold text-foreground">System &amp; Integration Health</h3>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-500 font-semibold">
              <ShieldCheck size={13} />
              {data?.systemHealth.dbLatencyMs ?? 0}ms DB
            </span>
          </div>

          <div className="space-y-2.5">
            {(data?.systemHealth.services || []).map((srv) => (
              <div
                key={srv.name}
                className="flex items-center justify-between p-3 rounded-xl bg-secondary/40 border border-border/50"
              >
                <div className="flex items-center gap-2.5">
                  {srv.configured ? (
                    <CheckCircle2 size={15} className="text-emerald-500 shrink-0" />
                  ) : (
                    <Link2 size={15} className="text-amber-500 shrink-0" />
                  )}
                  <span className="text-xs font-semibold text-foreground">{srv.name}</span>
                </div>
                <span
                  className={`text-[11px] font-mono font-semibold ${
                    srv.configured ? "text-emerald-500" : "text-amber-500"
                  }`}
                >
                  {srv.detail}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
