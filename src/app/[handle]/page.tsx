import React from "react";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getUser } from "@/lib/auth";
import { formatSmartCompactPnl } from "@/lib/utils";
import { PublicProfileEditor } from "@/components/public-profile-editor";
import {
  ShieldCheck,
  TrendingUp,
  Award,
  Activity,
  Lock,
  ArrowUpRight,
  Sparkles,
} from "lucide-react";

export const dynamic = "force-dynamic";

function parseHandle(raw: string): string | null {
  const decoded = decodeURIComponent(raw || "").trim();
  if (!decoded.startsWith("@")) return null;
  const clean = decoded.slice(1).toLowerCase();
  if (!/^[a-z0-9_]{3,24}$/.test(clean)) return null;
  return clean;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>;
}): Promise<Metadata> {
  const { handle } = await params;
  const username = parseHandle(handle);
  if (!username) return { title: "Not Found | TradingLekha" };

  if (username === "demo_trader") {
    return {
      title: "@demo_trader — TradingLekha Public Profile",
      description: "Verified execution telemetry & trading discipline profile on TradingLekha.",
      openGraph: {
        title: "@demo_trader — TradingLekha",
        description: "Verified execution telemetry & trading discipline profile.",
        images: [`/api/og?name=Alex%20Mercer&pnl=%2B%2418.4K&wr=68%25&pf=2.41x&disc=89%2F100&trades=142`],
      },
      twitter: {
        card: "summary_large_image",
        images: [`/api/og?name=Alex%20Mercer&pnl=%2B%2418.4K&wr=68%25&pf=2.41x&disc=89%2F100&trades=142`],
      },
    };
  }

  const user = await prisma.user.findUnique({
    where: { username },
    select: { fullName: true, username: true, bio: true },
  });

  if (!user) return { title: "Trader Not Found | TradingLekha" };

  const ogUrl = `/api/og?u=${encodeURIComponent(username)}`;
  return {
    title: `${user.fullName || `@${user.username}`} (@${user.username}) | TradingLekha`,
    description: user.bio || `Verified trading performance & discipline telemetry for @${user.username} on TradingLekha.`,
    openGraph: {
      title: `${user.fullName || `@${user.username}`} (@${user.username})`,
      description: user.bio || "Verified trading performance & discipline telemetry on TradingLekha.",
      images: [ogUrl],
    },
    twitter: {
      card: "summary_large_image",
      title: `${user.fullName || `@${user.username}`} (@${user.username})`,
      images: [ogUrl],
    },
  };
}

export default async function PublicTraderProfilePage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  const username = parseHandle(handle);
  if (!username) notFound();

  const reqHeaders = await headers();
  const currentHost = reqHeaders.get("x-forwarded-host") || reqHeaders.get("host") || "tradinglekha.com";

  const isDemo = username === "demo_trader";
  const viewer = isDemo ? null : await getUser();

  const user = isDemo
    ? null
    : await prisma.user.findUnique({
        where: { username },
        select: {
          id: true,
          username: true,
          fullName: true,
          bio: true,
          avatarUrl: true,
          disciplineScore: true,
          defaultCurrency: true,
          isVerifiedTrader: true,
          publicProfileConfig: true,
          createdAt: true,
          subscriptions: {
            where: { status: { in: ["active", "trialing"] } },
            orderBy: { createdAt: "desc" },
            take: 1,
          },
          trades: {
            select: { realizedPnl: true, symbol: true },
          },
        },
      });

  if (!isDemo && !user) {
    notFound();
  }

  const subPlan = (user?.subscriptions?.[0]?.planType || "basic").toLowerCase();
  const hasProOrPremium = isDemo || subPlan === "pro" || subPlan === "premium";
  const isOwner = Boolean(viewer && user && viewer.id === user.id);
  const cfg = ((user?.publicProfileConfig as any) || {}) as {
    enabled?: boolean;
    headline?: string;
    theme?: string;
    showPnl?: boolean;
    showWinRate?: boolean;
    showProfitFactor?: boolean;
    showDiscipline?: boolean;
    showTrades?: boolean;
  };

  if (!isDemo && (!hasProOrPremium || (cfg.enabled === false && !isOwner))) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-3xl border border-border bg-card p-8 text-center space-y-4 shadow-xl">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-500 flex items-center justify-center mx-auto">
            <Lock size={22} />
          </div>
          <h1 className="text-xl font-bold">@{username}&apos;s Profile Is Private</h1>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Public Trader Persona pages are exclusive to Pro &amp; Premium members who have enabled their public profile.
          </p>
          <div className="pt-2 flex items-center justify-center gap-3">
            <Link
              href="/@demo_trader"
              className="px-4 py-2 rounded-xl border border-border bg-secondary text-xs font-semibold hover:bg-secondary/80"
            >
              View Demo Profile
            </Link>
            <Link
              href="/"
              className="px-4 py-2 rounded-xl bg-foreground text-background text-xs font-bold hover:opacity-90"
            >
              Go Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Compute real stats (or demo stats for @demo_trader)
  let netPnl = 18420;
  let winRate = 68;
  let profitFactor = 2.41;
  let totalTrades = 142;
  let disciplineScore = 89;
  const currency = (user?.defaultCurrency || "USD").toUpperCase() === "INR" ? "INR" : "USD";

  if (!isDemo && user) {
    totalTrades = user.trades.length;
    disciplineScore = user.disciplineScore ?? 50;
    let wins = 0;
    let gw = 0;
    let gl = 0;
    netPnl = 0;
    user.trades.forEach((t) => {
      const p = Number(t.realizedPnl ?? 0);
      netPnl += p;
      if (p > 0) {
        wins++;
        gw += p;
      } else if (p < 0) {
        gl += Math.abs(p);
      }
    });
    winRate = totalTrades > 0 ? Math.round((wins / totalTrades) * 100) : 0;
    profitFactor = gl > 0 ? Number((gw / gl).toFixed(2)) : gw > 0 ? 9.99 : 0;
  }

  const theme = cfg.theme || "obsidian-grid";
  const isLight = theme === "swiss-paper";
  const bgStyle =
    theme === "swiss-paper"
      ? "bg-[#f8fafc] text-slate-900"
      : theme === "terminal-blueprint"
      ? "bg-[#091322] text-sky-50"
      : theme === "emerald-ledger"
      ? "bg-[#081712] text-emerald-50"
      : "bg-[#0b0b0e] text-zinc-100";

  const cardStyle = isLight
    ? "bg-white border-slate-200 shadow-sm"
    : "bg-white/[0.04] border-white/10 backdrop-blur-md";

  const displayName = isDemo ? "Alex Mercer (Demo)" : user?.fullName || `@${username}`;
  const headline =
    cfg.headline ||
    (isDemo
      ? "Systematic Index & Gold Breakout Trader • Strict 1R Risk"
      : "Verified Trader on TradingLekha");
  const bio =
    user?.bio ||
    (isDemo
      ? "Tracking execution discipline, emotional control, and expectancy curves on TradingLekha."
      : "Disciplined execution & risk telemetry.");

  return (
    <div className={`min-h-screen ${bgStyle} relative overflow-hidden`}>
      {/* Subtle architectural background grid */}
      <div
        className="pointer-events-none fixed inset-0 opacity-30"
        style={{
          backgroundImage: isLight
            ? "linear-gradient(to right, rgba(15,23,42,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(15,23,42,0.05) 1px, transparent 1px)"
            : "linear-gradient(to right, rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.04) 1px, transparent 1px)",
          backgroundSize: "36px 36px",
        }}
      />

      <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-8">
        {/* Top Navigation */}
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 opacity-90 hover:opacity-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={isLight ? "/images/logo.png" : "/images/logo1.png"}
              alt="TradingLekha"
              className="h-6 w-auto object-contain"
            />
          </Link>
          <div className="flex items-center gap-2">
            {isOwner && user ? (
              <>
                <Link
                  href="/dashboard"
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                    isLight
                      ? "border-slate-300 text-slate-700 hover:bg-slate-100"
                      : "border-white/15 text-zinc-300 hover:bg-white/10"
                  }`}
                >
                  Dashboard
                </Link>
                <PublicProfileEditor
                  username={username}
                  initialBio={user.bio || ""}
                  initialConfig={{
                    enabled: cfg.enabled !== false,
                    headline: cfg.headline || "",
                    theme: cfg.theme || "obsidian-grid",
                    showPnl: cfg.showPnl !== false,
                    showWinRate: cfg.showWinRate !== false,
                    showProfitFactor: cfg.showProfitFactor !== false,
                    showDiscipline: cfg.showDiscipline !== false,
                    showTrades: cfg.showTrades !== false,
                  }}
                />
              </>
            ) : (
              <Link
                href="/auth/signup"
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                  isLight
                    ? "bg-slate-900 text-white border-slate-900 hover:bg-slate-800"
                    : "bg-white text-zinc-950 border-white hover:bg-zinc-200"
                }`}
              >
                <span>Create Yours</span>
                <ArrowUpRight size={13} />
              </Link>
            )}
          </div>
        </div>

        {/* Hero Persona Card */}
        <div className={`rounded-3xl border p-6 sm:p-8 space-y-6 ${cardStyle}`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={
                  user?.avatarUrl ||
                  `https://api.dicebear.com/7.x/notionists/svg?seed=${username}&backgroundColor=transparent`
                }
                alt={displayName}
                className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border object-cover ${
                  isLight ? "border-slate-200 bg-slate-100" : "border-white/15 bg-white/5"
                }`}
              />
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                    {displayName}
                  </h1>
                  {(isDemo || user?.isVerifiedTrader) && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">
                      <ShieldCheck size={11} />
                      Verified
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-500 border border-amber-500/30">
                    <Sparkles size={10} />
                    {isDemo ? "PRO DEMO" : subPlan.toUpperCase()}
                  </span>
                </div>
                <div className={`text-xs font-mono ${isLight ? "text-slate-500" : "text-zinc-400"}`}>
                  {currentHost}/@{username}
                </div>
                <p className={`text-xs sm:text-sm font-medium pt-0.5 ${isLight ? "text-slate-700" : "text-zinc-300"}`}>
                  {headline}
                </p>
              </div>
            </div>
          </div>

          <p className={`text-xs sm:text-sm leading-relaxed ${isLight ? "text-slate-600" : "text-zinc-400"}`}>
            {bio}
          </p>

          {/* Verified Stats Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            {cfg.showPnl !== false && (
              <div className={`p-4 rounded-2xl border ${cardStyle}`}>
                <div className={`text-[10px] uppercase font-bold tracking-wider ${isLight ? "text-slate-500" : "text-zinc-400"}`}>
                  Net P&amp;L
                </div>
                <div className={`text-xl sm:text-2xl font-extrabold font-mono mt-1 tabular-nums ${netPnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                  {formatSmartCompactPnl(netPnl, currency, false)}
                </div>
              </div>
            )}

            {cfg.showWinRate !== false && (
              <div className={`p-4 rounded-2xl border ${cardStyle}`}>
                <div className={`text-[10px] uppercase font-bold tracking-wider flex items-center gap-1 ${isLight ? "text-slate-500" : "text-zinc-400"}`}>
                  <TrendingUp size={11} /> Win Rate
                </div>
                <div className="text-xl sm:text-2xl font-extrabold font-mono mt-1 tabular-nums">
                  {winRate}%
                </div>
              </div>
            )}

            {cfg.showProfitFactor !== false && (
              <div className={`p-4 rounded-2xl border ${cardStyle}`}>
                <div className={`text-[10px] uppercase font-bold tracking-wider flex items-center gap-1 ${isLight ? "text-slate-500" : "text-zinc-400"}`}>
                  <Activity size={11} /> Profit Factor
                </div>
                <div className="text-xl sm:text-2xl font-extrabold font-mono mt-1 tabular-nums">
                  {profitFactor}x
                </div>
              </div>
            )}

            {cfg.showDiscipline !== false && (
              <div className={`p-4 rounded-2xl border ${cardStyle}`}>
                <div className={`text-[10px] uppercase font-bold tracking-wider flex items-center gap-1 ${isLight ? "text-slate-500" : "text-zinc-400"}`}>
                  <Award size={11} /> Discipline
                </div>
                <div className="text-xl sm:text-2xl font-extrabold font-mono mt-1 tabular-nums text-emerald-500">
                  {disciplineScore}/100
                </div>
              </div>
            )}
          </div>

          {cfg.showTrades !== false && (
            <div className={`pt-4 border-t flex items-center justify-between text-xs font-mono ${isLight ? "border-slate-200 text-slate-500" : "border-white/10 text-zinc-400"}`}>
              <span>{totalTrades} verified trades logged</span>
              <span>Powered by TradingLekha</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
