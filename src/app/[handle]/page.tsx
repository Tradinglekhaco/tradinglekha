import React from "react";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getUser } from "@/lib/auth";
import { formatSmartCompactPnl } from "@/lib/utils";
import { PublicProfileEditor } from "@/components/public-profile-editor";
import { LivePersonaBackground } from "@/components/live-persona-backgrounds";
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
  if (!/^[a-z0-9_.-]{2,32}$/.test(clean)) return null;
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
      title: "@demo_trader — TradingLekha Persona",
      description: "Verified execution telemetry & trading discipline persona on TradingLekha.",
      openGraph: {
        title: "@demo_trader — TradingLekha",
        description: "Verified execution telemetry & trading discipline persona.",
        images: [`/api/og?name=demo_trader&pnl=%2B%2418.4K&wr=68%25&pf=2.41x&disc=89%2F100&trades=142`],
      },
      twitter: {
        card: "summary_large_image",
        images: [`/api/og?name=demo_trader&pnl=%2B%2418.4K&wr=68%25&pf=2.41x&disc=89%2F100&trades=142`],
      },
    };
  }

  const user = await prisma.user.findFirst({
    where: { username: { equals: username, mode: "insensitive" } },
    select: { fullName: true, username: true, bio: true },
  });

  if (!user) return { title: `@${username} | TradingLekha` };

  const ogUrl = `/api/og?u=${encodeURIComponent(user.username || username)}`;
  return {
    title: `@${user.username} | TradingLekha`,
    description: user.bio || `Verified trading performance & discipline telemetry for @${user.username}.`,
    openGraph: {
      title: `@${user.username} — TradingLekha`,
      description: user.bio || "Verified trading performance & discipline telemetry.",
      images: [ogUrl],
    },
    twitter: {
      card: "summary_large_image",
      title: `@${user.username} — TradingLekha`,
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
    : await prisma.user.findFirst({
        where: { username: { equals: username, mode: "insensitive" } },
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
    // If a logged-in user visits a handle that hasn't been claimed yet, guide them instead of 404
    if (viewer && !viewer.username) {
      return (
        <div className="min-h-screen bg-[#0b0b0e] text-zinc-100 flex items-center justify-center p-6 relative overflow-hidden">
          <LivePersonaBackground theme="aurora-silk" />
          <div className="relative z-10 max-w-md w-full rounded-3xl border border-white/10 bg-white/[0.04] backdrop-blur-xl p-8 text-center space-y-4 shadow-2xl">
            <h1 className="text-xl font-bold">@{username} is available!</h1>
            <p className="text-xs text-zinc-400 leading-relaxed">
              You haven&apos;t claimed a unique username yet. Set your username in Settings to launch your live Persona page.
            </p>
            <div className="pt-2 flex items-center justify-center gap-3">
              <Link
                href="/dashboard/settings"
                className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold"
              >
                Claim Username in Settings
              </Link>
              <Link
                href="/dashboard?welcome=1"
                className="px-4 py-2 rounded-xl border border-white/15 text-xs font-semibold hover:bg-white/10"
              >
                Dashboard
              </Link>
            </div>
          </div>
        </div>
      );
    }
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
    socials?: {
      youtube?: string;
      instagram?: string;
      x?: string;
      telegram?: string;
      whatsapp?: string;
    };
  };

  if (!isDemo && (!hasProOrPremium || (cfg.enabled === false && !isOwner))) {
    return (
      <div className="min-h-screen bg-[#0b0b0e] text-zinc-100 flex items-center justify-center p-6 relative overflow-hidden">
        <LivePersonaBackground theme="aurora-silk" />
        <div className="relative z-10 max-w-md w-full rounded-3xl border border-white/10 bg-white/[0.04] backdrop-blur-xl p-8 text-center space-y-4 shadow-2xl">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-500 flex items-center justify-center mx-auto">
            <Lock size={22} />
          </div>
          <h1 className="text-xl font-bold">@{username}&apos;s Persona Is Private</h1>
          <p className="text-xs text-zinc-400 leading-relaxed">
            Public Trader Persona pages are exclusive to Pro &amp; Premium members who have enabled their public profile.
          </p>
          <div className="pt-2 flex items-center justify-center gap-3">
            <Link
              href="/@demo_trader"
              className="px-4 py-2 rounded-xl border border-white/15 bg-white/5 text-xs font-semibold hover:bg-white/10"
            >
              View Demo Persona
            </Link>
            <Link
              href="/dashboard?welcome=1"
              className="px-4 py-2 rounded-xl bg-white text-zinc-950 text-xs font-bold hover:opacity-90"
            >
              Dashboard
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

  const theme = cfg.theme || "aurora-silk";
  const isLight = theme === "swiss-paper";
  const bgClass = isLight ? "bg-[#f8fafc] text-slate-900" : "bg-[#09090b] text-zinc-100";
  const cardStyle = isLight
    ? "bg-white/80 border-slate-200/80 backdrop-blur-xl shadow-xl"
    : "bg-zinc-950/65 border-white/10 backdrop-blur-xl shadow-2xl";
  const statBoxStyle = isLight
    ? "bg-slate-50/90 border-slate-200/80"
    : "bg-white/[0.03] border-white/10";

  const headline =
    cfg.headline ||
    (isDemo
      ? "Systematic Index & Gold Breakout Trader • Strict 1R Risk"
      : "Disciplined Execution & Risk Telemetry");
  const bio =
    user?.bio ||
    (isDemo
      ? "Tracking execution discipline, emotional control, and expectancy curves on TradingLekha."
      : "");

  const visibleStatsCount = [
    cfg.showPnl !== false,
    cfg.showWinRate !== false,
    cfg.showProfitFactor !== false,
    cfg.showDiscipline !== false,
  ].filter(Boolean).length;

  return (
    <div className={`min-h-screen ${bgClass} relative overflow-hidden flex flex-col`}>
      {/* Live React Bits-style Interactive Background */}
      <LivePersonaBackground theme={theme} />

      <div className="relative z-10 w-full max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-10 flex-1 flex flex-col">
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-3">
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
                  href="/dashboard?welcome=1"
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                    isLight
                      ? "border-slate-300 text-slate-700 hover:bg-slate-100"
                      : "border-white/15 text-zinc-200 hover:bg-white/10"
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
                    theme: cfg.theme || "aurora-silk",
                    showPnl: cfg.showPnl !== false,
                    showWinRate: cfg.showWinRate !== false,
                    showProfitFactor: cfg.showProfitFactor !== false,
                    showDiscipline: cfg.showDiscipline !== false,
                    showTrades: cfg.showTrades !== false,
                    socials: cfg.socials || {},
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

        {/* Centered Persona Showcase */}
        <div className="flex-1 flex items-center justify-center py-8 sm:py-12">
          <div className={`w-full rounded-3xl border p-6 sm:p-10 text-center space-y-6 ${cardStyle}`}>
            {/* Centered Profile Pic */}
            <div className="flex flex-col items-center space-y-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={
                  user?.avatarUrl ||
                  `https://api.dicebear.com/7.x/notionists/svg?seed=${username}&backgroundColor=transparent`
                }
                alt={`@${username}`}
                className={`w-24 h-24 sm:w-28 sm:h-28 rounded-3xl border-2 object-cover shadow-lg ${
                  isLight ? "border-slate-200 bg-slate-100" : "border-white/15 bg-white/5"
                }`}
              />

              {/* Username & Badges */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-center gap-2 flex-wrap">
                  <h1 className="text-2xl sm:text-3xl font-extrabold font-mono tracking-tight">
                    @{username}
                  </h1>
                  {(isDemo || user?.isVerifiedTrader) && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">
                      <ShieldCheck size={11} />
                      Verified
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-500 border border-amber-500/30">
                    <Sparkles size={10} />
                    {isDemo ? "PRO DEMO" : subPlan.toUpperCase()}
                  </span>
                </div>

                <div className={`text-[11px] font-mono ${isLight ? "text-slate-500" : "text-zinc-500"}`}>
                  {currentHost}/@{username}
                </div>
              </div>

              <p className={`text-xs sm:text-sm font-medium max-w-lg ${isLight ? "text-slate-700" : "text-zinc-200"}`}>
                {headline}
              </p>

              {bio && (
                <p className={`text-xs leading-relaxed max-w-md ${isLight ? "text-slate-600" : "text-zinc-400"}`}>
                  {bio}
                </p>
              )}

              {/* Connected Social & Channel Links */}
              {(() => {
                const socialLinks = [
                  { key: "youtube", label: "YouTube", url: cfg.socials?.youtube },
                  { key: "instagram", label: "Instagram", url: cfg.socials?.instagram },
                  { key: "x", label: "X", url: cfg.socials?.x },
                  { key: "telegram", label: "Telegram", url: cfg.socials?.telegram },
                  { key: "whatsapp", label: "WhatsApp", url: cfg.socials?.whatsapp },
                ].filter((s) => s.url && s.url.trim().length > 0);
                if (socialLinks.length === 0) return null;
                return (
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    {socialLinks.map((s) => (
                      <a
                        key={s.key}
                        href={s.url!.startsWith("http") ? s.url! : `https://${s.url!}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`inline-flex items-center gap-1 px-3 py-1 rounded-full border text-[11px] font-semibold transition-colors ${
                          isLight
                            ? "border-slate-300 bg-slate-100 text-slate-800 hover:bg-slate-200"
                            : "border-white/15 bg-white/[0.06] text-zinc-200 hover:bg-white/15"
                        }`}
                      >
                        <span>{s.label}</span>
                        <ArrowUpRight size={11} />
                      </a>
                    ))}
                  </div>
                );
              })()}
            </div>

            {/* Centered Stats Chosen by User (Responsive 2x2 mobile, 4-col desktop) */}
            {visibleStatsCount > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 pt-2 text-left">
                {cfg.showPnl !== false && (
                  <div className={`p-4 rounded-2xl border ${statBoxStyle}`}>
                    <div className={`text-[10px] uppercase font-bold tracking-wider ${isLight ? "text-slate-500" : "text-zinc-400"}`}>
                      Net P&amp;L
                    </div>
                    <div className={`text-lg sm:text-2xl font-extrabold font-mono mt-1 tabular-nums truncate ${netPnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                      {formatSmartCompactPnl(netPnl, currency, false)}
                    </div>
                  </div>
                )}

                {cfg.showWinRate !== false && (
                  <div className={`p-4 rounded-2xl border ${statBoxStyle}`}>
                    <div className={`text-[10px] uppercase font-bold tracking-wider flex items-center gap-1 ${isLight ? "text-slate-500" : "text-zinc-400"}`}>
                      <TrendingUp size={11} /> Win Rate
                    </div>
                    <div className="text-lg sm:text-2xl font-extrabold font-mono mt-1 tabular-nums">
                      {winRate}%
                    </div>
                  </div>
                )}

                {cfg.showProfitFactor !== false && (
                  <div className={`p-4 rounded-2xl border ${statBoxStyle}`}>
                    <div className={`text-[10px] uppercase font-bold tracking-wider flex items-center gap-1 ${isLight ? "text-slate-500" : "text-zinc-400"}`}>
                      <Activity size={11} /> Profit Factor
                    </div>
                    <div className="text-lg sm:text-2xl font-extrabold font-mono mt-1 tabular-nums">
                      {profitFactor}x
                    </div>
                  </div>
                )}

                {cfg.showDiscipline !== false && (
                  <div className={`p-4 rounded-2xl border ${statBoxStyle}`}>
                    <div className={`text-[10px] uppercase font-bold tracking-wider flex items-center gap-1 ${isLight ? "text-slate-500" : "text-zinc-400"}`}>
                      <Award size={11} /> Discipline
                    </div>
                    <div className="text-lg sm:text-2xl font-extrabold font-mono mt-1 tabular-nums text-emerald-500">
                      {disciplineScore}/100
                    </div>
                  </div>
                )}
              </div>
            )}

            {cfg.showTrades !== false && (
              <div className={`pt-4 border-t flex items-center justify-between text-[11px] font-mono ${isLight ? "border-slate-200 text-slate-500" : "border-white/10 text-zinc-400"}`}>
                <span>{totalTrades} verified trades logged</span>
                <span>{currentHost}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
