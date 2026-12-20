import React, { cache } from "react";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getUser } from "@/lib/auth";
import { PersonaCardClient } from "@/components/persona-card-client";
import { LivePersonaBackground } from "@/components/live-persona-backgrounds";
import type { PublicProfileConfigState } from "@/lib/persona-palettes";
import { Lock, ArrowUpRight } from "lucide-react";

export const dynamic = "force-dynamic";

let cachedUsdToInr: { rate: number; ts: number } | null = null;
let fxRefreshInFlight: Promise<void> | null = null;
const FX_CACHE_TTL_MS = 10 * 60 * 1000;

function refreshFxRateInBackground() {
  if (fxRefreshInFlight) return;
  fxRefreshInFlight = fetch("https://open.er-api.com/v6/latest/USD", {
    next: { revalidate: 600 },
    signal: AbortSignal.timeout(2500),
  })
    .then(async (rateRes) => {
      if (!rateRes.ok) return;
      const rateData = await rateRes.json().catch(() => null);
      if (typeof rateData?.rates?.INR === "number") {
        cachedUsdToInr = { rate: Number(rateData.rates.INR.toFixed(2)), ts: Date.now() };
      }
    })
    .catch(() => {})
    .finally(() => {
      fxRefreshInFlight = null;
    });
}

function parseHandle(raw: string): string | null {
  const decoded = decodeURIComponent(raw || "").trim();
  if (!decoded.startsWith("@")) return null;
  const clean = decoded.slice(1).toLowerCase();
  if (!/^[a-z0-9_.-]{2,32}$/.test(clean)) return null;
  return clean;
}

const getPersonaUserByUsername = cache(async (username: string) => {
  return prisma.user.findFirst({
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
        select: { planType: true },
      },
      accounts: {
        select: {
          id: true,
          name: true,
          currency: true,
        },
        orderBy: { createdAt: "asc" },
      },
      trades: {
        select: {
          accountId: true,
          realizedPnl: true,
          currency: true,
          symbol: true,
          openedAt: true,
          closedAt: true,
          createdAt: true,
          followedPlan: true,
        },
      },
    },
  });
});

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ handle: string }>;
  searchParams: Promise<{ bg?: string; mode?: string }>;
}): Promise<Metadata> {
  const { handle } = await params;
  const sp = await searchParams;
  const username = parseHandle(handle);
  if (!username) return { title: "Not Found | TradingLekha" };

  const hdrs = await headers();
  const host = hdrs.get("x-forwarded-host") || hdrs.get("host") || "tradinglekha.com";
  const proto = hdrs.get("x-forwarded-proto") || (host.includes("localhost") ? "http" : "https");
  const origin = process.env.NEXT_PUBLIC_APP_URL || `${proto}://${host}`;

  const presetQ = sp?.bg ? `&preset=${encodeURIComponent(sp.bg)}` : "";
  const modeQ = sp?.mode ? `&mode=${encodeURIComponent(sp.mode)}` : "";
  const pageUrl = `${origin}/@${username}${sp?.bg || sp?.mode ? `?bg=${encodeURIComponent(sp?.bg || "orange")}&mode=${encodeURIComponent(sp?.mode || "dark")}` : ""}`;

  if (username === "demo_trader") {
    const demoOg = `${origin}/api/og?name=demo_trader&pnl=%2B%2418.4K&wr=68%25&pf=2.41x&trades=142${presetQ}${modeQ}`;
    const demoDesc = "See how traders track their journey on TradingLekha. Start yours at www.tradinglekha.com";
    return {
      title: "@demo_trader on TradingLekha",
      description: demoDesc,
      openGraph: {
        type: "website",
        siteName: "TradingLekha",
        url: pageUrl,
        title: "@demo_trader on TradingLekha",
        description: demoDesc,
        images: [{ url: demoOg, width: 1200, height: 630, alt: "@demo_trader on TradingLekha" }],
      },
      twitter: {
        card: "summary_large_image",
        title: "@demo_trader on TradingLekha",
        description: demoDesc,
        images: [demoOg],
      },
    };
  }

  const user = await getPersonaUserByUsername(username);

  if (!user) return { title: `@${username} | TradingLekha` };

  const ogUrl = `${origin}/api/og?u=${encodeURIComponent(user.username || username)}${presetQ}${modeQ}`;
  const metaDesc = user.bio
    ? `${user.bio} · See the full page & start yours at www.tradinglekha.com`
    : `See how @${user.username} is trading on TradingLekha. Log your trades and build consistency at www.tradinglekha.com`;
  return {
    title: `@${user.username} on TradingLekha`,
    description: metaDesc,
    openGraph: {
      type: "website",
      siteName: "TradingLekha",
      url: pageUrl,
      title: `@${user.username} on TradingLekha`,
      description: metaDesc,
      images: [{ url: ogUrl, width: 1200, height: 630, alt: `@${user.username} on TradingLekha` }],
    },
    twitter: {
      card: "summary_large_image",
      title: `@${user.username} on TradingLekha`,
      description: metaDesc,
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
  const [viewer, user] = isDemo
    ? [null, null]
    : await Promise.all([getUser(), getPersonaUserByUsername(username)]);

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

  if (!isDemo && cfg.enabled === false && !isOwner) {
    return (
      <div className="min-h-screen bg-[#0b0b0e] text-zinc-100 flex items-center justify-center p-6 relative overflow-hidden">
        <LivePersonaBackground theme="aurora-silk" />
        <div className="relative z-10 max-w-md w-full rounded-3xl border border-white/10 bg-white/[0.04] backdrop-blur-xl p-8 text-center space-y-4 shadow-2xl">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-500 flex items-center justify-center mx-auto">
            <Lock size={22} />
          </div>
          <h1 className="text-xl font-bold">@{username}&apos;s Persona Is Private</h1>
          <p className="text-xs text-zinc-400 leading-relaxed">
            This trader has set their public Persona page to private.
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

  const currency = (user?.defaultCurrency || "USD").toUpperCase() === "INR" ? "INR" : "USD";
  const disciplineScore = isDemo ? 89 : user?.disciplineScore ?? 50;

  const usdToInr = cachedUsdToInr?.rate ?? 95.0;
  const needsFx =
    !isDemo &&
    user &&
    user.trades.some((t) => (t.currency || "USD").toUpperCase() !== currency);
  const fxFresh = cachedUsdToInr && Date.now() - cachedUsdToInr.ts < FX_CACHE_TTL_MS;
  if (needsFx && !fxFresh) {
    // Non-blocking refresh so SSR never stalls waiting on external FX API
    refreshFxRateInBackground();
  }

  const convertPnl = (val: number, fromCurr: string, toCurr: string) => {
    const from = (fromCurr || "USD").toUpperCase();
    const to = (toCurr || "USD").toUpperCase();
    if (from === to) return val;
    if (from === "USD" && to === "INR") return val * usdToInr;
    if (from === "INR" && to === "USD") return val / usdToInr;
    return val;
  };

  const accountTradeCounts = new Map<string, number>();
  if (!isDemo && user) {
    for (const t of user.trades) {
      if (t.accountId) {
        accountTradeCounts.set(t.accountId, (accountTradeCounts.get(t.accountId) || 0) + 1);
      }
    }
  }

  const personaAccounts =
    !isDemo && user
      ? (user.accounts || []).map((acc) => ({
          id: acc.id,
          name: acc.name,
          currency: acc.currency || currency,
          tradeCount: accountTradeCounts.get(acc.id) || 0,
        }))
      : [];

  const mostTradedAccount =
    personaAccounts.length > 0
      ? [...personaAccounts].sort((a, b) => b.tradeCount - a.tradeCount)[0]
      : null;
  const defaultAccountId = mostTradedAccount?.id || null;

  const serializedTrades =
    !isDemo && user
      ? user.trades.map((t) => {
          const d = t.closedAt || t.openedAt || t.createdAt;
          const nativeCurr = (
            t.currency || (t.symbol?.endsWith(".NS") || t.symbol?.endsWith(".BO") ? "INR" : "USD")
          ).toUpperCase();
          const rawPnl = Number(t.realizedPnl ?? 0);
          return {
            accountId: t.accountId ?? null,
            realizedPnl: Number(convertPnl(rawPnl, nativeCurr, currency).toFixed(2)),
            date: d ? new Date(d).toISOString() : null,
            followedPlan: t.followedPlan ?? null,
          };
        })
      : [];

  const initialConfig: PublicProfileConfigState = {
    enabled: cfg.enabled !== false,
    headline: cfg.headline || "",
    theme: cfg.theme || "swiss-paper",
    colorMode: (cfg as any).colorMode || (cfg.theme === "swiss-paper" ? "light" : "light"),
    cardColor: (cfg as any).cardColor || "ede9fe",
    showPnl: cfg.showPnl !== false,
    showWinRate: cfg.showWinRate !== false,
    showProfitFactor: cfg.showProfitFactor !== false,
    showDiscipline: cfg.showDiscipline !== false,
    showTrades: cfg.showTrades !== false,
    statsOrder: (cfg as any).statsOrder,
    socials: cfg.socials || {},
    socialsOrder: (cfg as any).socialsOrder,
    timeline: (cfg as any).timeline || { mode: "ALL" },
    selectedAccountId: (cfg as any).selectedAccountId ?? defaultAccountId,
    focusPoints: (cfg as any).focusPoints,
    riskRules: (cfg as any).riskRules,
  };

  const defaultAvatar = `https://api.dicebear.com/7.x/notionists/svg?seed=${username}&backgroundColor=transparent`;

  return (
    <PersonaCardClient
      isDemo={isDemo}
      isOwner={isOwner}
      currentHost={currentHost}
      username={username}
      initialFullName={isDemo ? "Demo Trader" : user?.fullName || ""}
      initialBio={
        user?.bio ||
        (isDemo
          ? "Tracking execution discipline, emotional control, and expectancy curves on TradingLekha."
          : "")
      }
      initialAvatarUrl={user?.avatarUrl || defaultAvatar}
      isVerifiedTrader={Boolean(!isDemo && user?.isVerifiedTrader)}
      subPlan={subPlan}
      disciplineScore={disciplineScore}
      currency={currency}
      accounts={personaAccounts}
      defaultAccountId={defaultAccountId}
      trades={serializedTrades}
      initialConfig={initialConfig}
    />
  );
}
