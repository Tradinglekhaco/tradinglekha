'use client';

import React from "react";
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
  Zap, 
  RefreshCw,
  FileSpreadsheet
} from "lucide-react";

export default function AdminOverviewPage() {
  const stats = [
    {
      label: "Total Registered Traders",
      value: "2,492",
      change: "+128 this week",
      isPositive: true,
      sub: "78% 30d retention",
      icon: <Users size={18} className="text-primary" />,
    },
    {
      label: "Monthly Run-Rate (MRR)",
      value: "₹4,82,450",
      change: "+14.2% MoM",
      isPositive: true,
      sub: "≈ $5,810 USD",
      icon: <TrendingUp size={18} className="text-emerald-500" />,
    },
    {
      label: "Trades Ingested Today",
      value: "3,842",
      change: "412/hr peak",
      isPositive: true,
      sub: "74% manual, 26% OCR slips",
      icon: <Activity size={18} className="text-blue-500" />,
    },
    {
      label: "Flagged Exception Queue",
      value: "3",
      change: "2 new alerts",
      isPositive: false,
      sub: "Requires moderator review",
      icon: <AlertTriangle size={18} className="text-amber-500" />,
    },
  ];

  const recentEvents = [
    {
      id: "ev-1",
      user: "Trader Alpha (alpha@gmail.com)",
      event: "Upgraded subscription to Pro Tier (₹199/mo)",
      time: "4 mins ago",
      type: "success",
    },
    {
      id: "ev-2",
      user: "Vikram S. (vikram@outlook.com)",
      event: "Uploaded Zerodha terminal slip via AI Vision (OCR success)",
      time: "12 mins ago",
      type: "info",
    },
    {
      id: "ev-3",
      user: "ApexTrader99 (apex@yahoo.com)",
      event: "Discipline Alert: Max daily loss limit hit (-₹15,000)",
      time: "28 mins ago",
      type: "warn",
    },
    {
      id: "ev-4",
      user: "Rohit K. (rohit@tradelog.in)",
      event: "Generated CA Audit Pack for FY 2025-26",
      time: "42 mins ago",
      type: "neutral",
    },
    {
      id: "ev-5",
      user: "Kiran Patel (kiran@growwtraders.com)",
      event: "New account registered & completed Onboarding Stage 2",
      time: "1 hour ago",
      type: "info",
    },
  ];

  const systemServices = [
    { name: "PostgreSQL Database Pool", status: "Operational", latency: "14ms", uptime: "99.99%" },
    { name: "Gemini Vision AI (OCR Cluster)", status: "Operational", latency: "640ms", uptime: "99.94%" },
    { name: "Razorpay / Stripe Webhook Gateway", status: "Operational", latency: "42ms", uptime: "100%" },
    { name: "Auth & Session JWT Validator", status: "Operational", latency: "8ms", uptime: "100%" },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60 pb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Admin Overview</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Platform health, revenue telemetry, user access, and active exceptions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/admin/testimonials"
            className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-secondary border border-border text-foreground hover:bg-secondary/80 transition-colors"
          >
            Testimonials
          </Link>
          <Link
            href="/admin/users"
            className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-secondary border border-border text-foreground hover:bg-secondary/80 transition-colors"
          >
            Manage Users
          </Link>
          <Link
            href="/admin/subscriptions"
            className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-xs"
          >
            Billing & Invoices
          </Link>
        </div>
      </div>

      {/* Top 4 KPI Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s, i) => (
          <div key={i} className="bg-card border border-border rounded-xl p-4 shadow-xs space-y-2">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-xs font-medium">{s.label}</span>
              {s.icon}
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-bold font-mono text-foreground tracking-tight">{s.value}</span>
              <span
                className={`text-xs font-bold font-mono ${
                  s.isPositive ? "text-emerald-500" : "text-amber-500"
                }`}
              >
                {s.change}
              </span>
            </div>
            <div className="text-[11px] text-muted-foreground pt-1 border-t border-border/40">
              {s.sub}
            </div>
          </div>
        ))}
      </div>

      {/* Operational 2-Column Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Live Event Stream (7 Cols) */}
        <div className="lg:col-span-7 bg-card border border-border rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-border/60 pb-3">
            <div className="flex items-center gap-2">
              <Activity size={16} className="text-primary" />
              <h3 className="text-sm font-bold text-foreground">Real-Time Ingestion & Event Stream</h3>
            </div>
            <span className="flex items-center gap-1.5 text-[11px] font-mono text-emerald-500 font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live WebSocket
            </span>
          </div>

          <div className="divide-y divide-border/40">
            {recentEvents.map((ev) => (
              <div key={ev.id} className="py-3 flex items-start justify-between gap-3 text-xs">
                <div className="space-y-0.5">
                  <div className="font-semibold text-foreground">{ev.user}</div>
                  <div className="text-muted-foreground">{ev.event}</div>
                </div>
                <span className="text-[11px] font-mono text-muted-foreground whitespace-nowrap">
                  {ev.time}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-2 text-center">
            <Link
              href="/admin/flagged"
              className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1"
            >
              <span>View full moderation audit queue</span>
              <ArrowUpRight size={13} />
            </Link>
          </div>
        </div>

        {/* Right Column: Platform Services Status & Actions (5 Cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Services Card */}
          <div className="bg-card border border-border rounded-xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div className="flex items-center gap-2">
                <Database size={16} className="text-primary" />
                <h3 className="text-sm font-bold text-foreground">Microservices Telemetry</h3>
              </div>
              <span className="text-[11px] font-mono text-muted-foreground">All Healthy</span>
            </div>

            <div className="space-y-3">
              {systemServices.map((srv, idx) => (
                <div key={idx} className="p-2.5 rounded-lg bg-secondary/40 border border-border/50 text-xs flex items-center justify-between">
                  <div className="space-y-0.5">
                    <div className="font-semibold text-foreground">{srv.name}</div>
                    <div className="text-[10px] text-muted-foreground font-mono">
                      Latency: <span className="text-foreground">{srv.latency}</span> • Uptime: {srv.uptime}
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                    {srv.status}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Operations Strip */}
          <div className="bg-card border border-border rounded-xl p-5 shadow-xs space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Administrative Operations</h4>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <Link
                href="/admin/users"
                className="p-2.5 rounded-lg bg-secondary hover:bg-secondary/80 text-foreground font-medium text-center border border-border transition-colors"
              >
                Inspect Users
              </Link>
              <Link
                href="/admin/subscriptions"
                className="p-2.5 rounded-lg bg-secondary hover:bg-secondary/80 text-foreground font-medium text-center border border-border transition-colors"
              >
                Dispute Resolver
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
