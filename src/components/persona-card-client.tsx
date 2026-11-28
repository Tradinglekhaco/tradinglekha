"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ShieldCheck,
  TrendingUp,
  Activity,
  Award,
  BarChart3,
  Edit3,
  Save,
  X,
  Check,
  Copy,
  Sun,
  Moon,
  Calendar,
  Eye,
  EyeOff,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Camera,
  Plus,
  Trash2,
  Globe,
  Lock,
  Sparkles,
} from "lucide-react";
import { LivePersonaBackground } from "@/components/live-persona-backgrounds";
import { formatSmartCompactPnl } from "@/lib/utils";
import {
  PERSONA_COLOR_PALETTES,
  PERSONA_AVATAR_LIST,
  DEFAULT_STATS_ORDER,
  DEFAULT_SOCIALS_ORDER,
  normalizeSocialUrl,
  type PublicProfileConfigState,
  type StatBlockKey,
  type SocialPlatformKey,
  type TimelineMode,
} from "@/lib/persona-palettes";

export interface SerializedPersonaTrade {
  realizedPnl: number;
  date: string | null; // ISO string
}

export interface PersonaCardClientProps {
  isDemo: boolean;
  isOwner: boolean;
  currentHost: string;
  username: string;
  initialFullName: string;
  initialBio: string;
  initialAvatarUrl: string;
  isVerifiedTrader: boolean;
  subPlan: string;
  disciplineScore: number;
  currency: "USD" | "INR";
  trades: SerializedPersonaTrade[];
  initialConfig: PublicProfileConfigState;
}

const SOCIAL_META: Record<
  SocialPlatformKey,
  { label: string; placeholder: string; short: string }
> = {
  x: { label: "X / Twitter", placeholder: "@handle or x.com/...", short: "X" },
  youtube: { label: "YouTube", placeholder: "@channel or youtube.com/...", short: "YouTube" },
  instagram: { label: "Instagram", placeholder: "@handle or instagram.com/...", short: "Instagram" },
  telegram: { label: "Telegram", placeholder: "@channel or t.me/...", short: "Telegram" },
  whatsapp: { label: "WhatsApp", placeholder: "wa.me/... or phone", short: "WhatsApp" },
};

function SocialIcon({ platform }: { platform: SocialPlatformKey }) {
  switch (platform) {
    case "x":
      return (
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current" aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );
    case "youtube":
      return (
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current" aria-hidden="true">
          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
        </svg>
      );
    case "instagram":
      return (
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current" aria-hidden="true">
          <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
        </svg>
      );
    case "telegram":
      return (
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current" aria-hidden="true">
          <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
        </svg>
      );
    case "whatsapp":
      return (
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current" aria-hidden="true">
          <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.006c.106.005.249-.04.39.298.144.347.491 1.2.534 1.287.043.087.072.188.014.304-.058.116-.087.188-.173.289l-.26.304c-.087.086-.177.18-.076.354.101.174.449.741.964 1.201.662.591 1.221.774 1.394.86s.274.072.376-.043c.101-.116.433-.506.549-.68.116-.173.231-.145.39-.087s1.011.477 1.184.564c.173.087.289.129.332.202.043.073.043.423-.101.827z" />
        </svg>
      );
  }
}

function formatTimelineLabel(timeline?: { mode: TimelineMode; startDate?: string; endDate?: string }) {
  const mode = timeline?.mode || "ALL";
  if (mode === "30D") return "Last 30 Days";
  if (mode === "90D") return "Last 90 Days";
  if (mode === "YTD") return `YTD ${new Date().getFullYear()}`;
  if (mode === "CUSTOM") {
    const s = timeline?.startDate ? new Date(timeline.startDate + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "Start";
    const e = timeline?.endDate ? new Date(timeline.endDate + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "Today";
    return `${s} – ${e}`;
  }
  return "All Time";
}

function swapItems<T>(arr: T[], idxA: number, idxB: number): T[] {
  if (idxA < 0 || idxB < 0 || idxA >= arr.length || idxB >= arr.length) return arr;
  const copy = [...arr];
  const tmp = copy[idxA];
  copy[idxA] = copy[idxB];
  copy[idxB] = tmp;
  return copy;
}

export function PersonaCardClient({
  isDemo,
  isOwner,
  currentHost,
  username,
  initialFullName,
  initialBio,
  initialAvatarUrl,
  isVerifiedTrader,
  subPlan,
  disciplineScore,
  currency,
  trades,
  initialConfig,
}: PersonaCardClientProps) {
  const router = useRouter();

  // Editable state
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [selectedStat, setSelectedStat] = useState<StatBlockKey | null>(null);
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [avatarGenderTab, setAvatarGenderTab] = useState<"male" | "female">("male");
  const [dragStatKey, setDragStatKey] = useState<StatBlockKey | null>(null);

  const [fullName, setFullName] = useState(initialFullName);
  const [bio, setBio] = useState(initialBio);
  const [avatarUrl, setAvatarUrl] = useState(initialAvatarUrl);

  const [config, setConfig] = useState<PublicProfileConfigState>(() => ({
    ...initialConfig,
    colorMode: initialConfig.colorMode || (initialConfig.theme === "swiss-paper" ? "light" : "light"),
    cardColor: initialConfig.cardColor || "ede9fe",
    statsOrder:
      initialConfig.statsOrder && initialConfig.statsOrder.length > 0
        ? initialConfig.statsOrder
        : DEFAULT_STATS_ORDER,
    socialsOrder:
      initialConfig.socialsOrder && initialConfig.socialsOrder.length > 0
        ? initialConfig.socialsOrder
        : DEFAULT_SOCIALS_ORDER,
    timeline: initialConfig.timeline || { mode: "ALL" },
    focusPoints: initialConfig.focusPoints || (isDemo
      ? [
          "Strict 1R risk per setup with hard daily max loss",
          "Trade only A+ London & NY session breakouts",
          "Zero revenge trading after two consecutive losses",
        ]
      : []),
    riskRules: initialConfig.riskRules || (isDemo
      ? [
          "Avoid chasing extended candles outside key zones",
          "No position sizing above 1.5% equity risk",
        ]
      : []),
  }));

  const [newFocusText, setNewFocusText] = useState("");
  const [newRuleText, setNewRuleText] = useState("");

  // Color mode (viewers can also toggle preview, owner's save persists it)
  const [colorMode, setColorMode] = useState<"light" | "dark">(
    config.colorMode || "light"
  );
  const isDark = colorMode === "dark";

  const activePalette = useMemo(
    () =>
      PERSONA_COLOR_PALETTES.find((p) => p.id === config.cardColor) ||
      PERSONA_COLOR_PALETTES[0],
    [config.cardColor]
  );

  // Filter trades by selected timeline
  const filteredTrades = useMemo(() => {
    const mode = config.timeline?.mode || "ALL";
    if (mode === "ALL") return trades;

    const now = Date.now();
    const currentYear = new Date().getFullYear();

    return trades.filter((t) => {
      if (!t.date) return false;
      const time = new Date(t.date).getTime();
      if (isNaN(time)) return false;

      if (mode === "30D") return time >= now - 30 * 86400000;
      if (mode === "90D") return time >= now - 90 * 86400000;
      if (mode === "YTD") return new Date(t.date).getFullYear() === currentYear;
      if (mode === "CUSTOM") {
        const ymd = t.date.slice(0, 10);
        if (config.timeline?.startDate && ymd < config.timeline.startDate) return false;
        if (config.timeline?.endDate && ymd > config.timeline.endDate) return false;
        return true;
      }
      return true;
    });
  }, [trades, config.timeline]);

  // Compute live stats from filteredTrades (or demo values)
  const metrics = useMemo(() => {
    if (isDemo) {
      return {
        netPnl: 18420,
        winRate: 68,
        profitFactor: 2.41,
        totalTrades: 142,
        wins: 97,
        losses: 45,
        grossProfit: 31450,
        grossLoss: 13030,
      };
    }

    let netPnl = 0;
    let wins = 0;
    let losses = 0;
    let grossProfit = 0;
    let grossLoss = 0;

    filteredTrades.forEach((t) => {
      const p = Number(t.realizedPnl ?? 0);
      netPnl += p;
      if (p > 0) {
        wins++;
        grossProfit += p;
      } else if (p < 0) {
        losses++;
        grossLoss += Math.abs(p);
      }
    });

    const totalTrades = filteredTrades.length;
    const winRate = totalTrades > 0 ? Math.round((wins / totalTrades) * 100) : 0;
    const profitFactor =
      grossLoss > 0
        ? Number((grossProfit / grossLoss).toFixed(2))
        : grossProfit > 0
        ? 9.99
        : 0;

    return {
      netPnl,
      winRate,
      profitFactor,
      totalTrades,
      wins,
      losses,
      grossProfit,
      grossLoss,
    };
  }, [isDemo, filteredTrades]);

  const orderedStats = useMemo(() => {
    const base = config.statsOrder && config.statsOrder.length > 0 ? config.statsOrder : DEFAULT_STATS_ORDER;
    const missing = DEFAULT_STATS_ORDER.filter((k) => !base.includes(k));
    return [...base, ...missing];
  }, [config.statsOrder]);

  const orderedSocials = useMemo(() => {
    const base = config.socialsOrder && config.socialsOrder.length > 0 ? config.socialsOrder : DEFAULT_SOCIALS_ORDER;
    const missing = DEFAULT_SOCIALS_ORDER.filter((k) => !base.includes(k));
    return [...base, ...missing];
  }, [config.socialsOrder]);

  const isStatVisible = (key: StatBlockKey) => {
    switch (key) {
      case "pnl":
        return config.showPnl !== false;
      case "winRate":
        return config.showWinRate !== false;
      case "profitFactor":
        return config.showProfitFactor !== false;
      case "discipline":
        return config.showDiscipline !== false;
      case "trades":
        return config.showTrades !== false;
    }
  };

  const toggleStatVisibility = (key: StatBlockKey) => {
    setConfig((prev) => {
      switch (key) {
        case "pnl":
          return { ...prev, showPnl: prev.showPnl === false };
        case "winRate":
          return { ...prev, showWinRate: prev.showWinRate === false };
        case "profitFactor":
          return { ...prev, showProfitFactor: prev.showProfitFactor === false };
        case "discipline":
          return { ...prev, showDiscipline: prev.showDiscipline === false };
        case "trades":
          return { ...prev, showTrades: prev.showTrades === false };
      }
    });
  };

  const handleCopyShareLink = async () => {
    const url = `${window.location.origin}/@${username}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Persona link copied to clipboard!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy link");
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payloadConfig: PublicProfileConfigState = {
        ...config,
        colorMode,
        theme: isDark ? "aurora-silk" : "swiss-paper",
      };
      const res = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim() || null,
          bio,
          avatarUrl,
          publicProfileConfig: payloadConfig,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Failed to update persona");

      window.dispatchEvent(new CustomEvent("userProfileUpdated", { detail: { avatarUrl } }));
      toast.success("Persona updated and profile saved!");
      setEditing(false);
      setShowAvatarPicker(false);
      router.refresh();
    } catch (err: any) {
      toast.error(err.message || "Could not save changes");
    } finally {
      setSaving(false);
    }
  };

  const handleCancelEdit = () => {
    setFullName(initialFullName);
    setBio(initialBio);
    setAvatarUrl(initialAvatarUrl);
    setConfig({
      ...initialConfig,
      colorMode: initialConfig.colorMode || "light",
      cardColor: initialConfig.cardColor || "ede9fe",
      statsOrder: initialConfig.statsOrder || DEFAULT_STATS_ORDER,
      socialsOrder: initialConfig.socialsOrder || DEFAULT_SOCIALS_ORDER,
      timeline: initialConfig.timeline || { mode: "ALL" },
      focusPoints: initialConfig.focusPoints || [],
      riskRules: initialConfig.riskRules || [],
    });
    setColorMode(initialConfig.colorMode || "light");
    setEditing(false);
    setShowAvatarPicker(false);
  };

  const renderStatCard = (key: StatBlockKey, idx: number) => {
    const visible = isStatVisible(key);
    if (!editing && !visible) return null;

    let label = "";
    let valueDisplay: React.ReactNode = "";
    let icon: React.ReactNode = null;
    let detailText = "";
    let valueColor = isDark ? "text-zinc-100" : "text-slate-900";

    if (key === "pnl") {
      label = "Net P&L";
      valueDisplay = formatSmartCompactPnl(metrics.netPnl, currency, false);
      valueColor = metrics.netPnl >= 0 ? "text-emerald-500" : "text-rose-500";
      detailText = `Gross +${formatSmartCompactPnl(metrics.grossProfit, currency, false)} / -${formatSmartCompactPnl(metrics.grossLoss, currency, false)}`;
    } else if (key === "winRate") {
      label = "Win Rate";
      icon = <TrendingUp size={12} />;
      valueDisplay = `${metrics.winRate}%`;
      detailText = `${metrics.wins} Wins • ${metrics.losses} Losses`;
    } else if (key === "profitFactor") {
      label = "Profit Factor";
      icon = <Activity size={12} />;
      valueDisplay = `${metrics.profitFactor}x`;
      detailText = `Ratio of gross profit to gross loss`;
    } else if (key === "discipline") {
      label = "Discipline";
      icon = <Award size={12} />;
      valueDisplay = `${disciplineScore}/100`;
      valueColor = "text-emerald-500";
      detailText = `Execution & plan adherence score`;
    } else if (key === "trades") {
      label = "Total Trades";
      icon = <BarChart3 size={12} />;
      valueDisplay = `${metrics.totalTrades}`;
      detailText = `${formatTimelineLabel(config.timeline)} logged trades`;
    }

    const isSelected = !editing && selectedStat === key;

    return (
      <div
        key={key}
        draggable={editing}
        onDragStart={() => editing && setDragStatKey(key)}
        onDragOver={(e) => editing && e.preventDefault()}
        onDrop={() => {
          if (!editing || !dragStatKey || dragStatKey === key) return;
          const fromIdx = orderedStats.indexOf(dragStatKey);
          const toIdx = orderedStats.indexOf(key);
          setConfig((prev) => ({
            ...prev,
            statsOrder: swapItems(orderedStats, fromIdx, toIdx),
          }));
          setDragStatKey(null);
        }}
        onClick={() => {
          if (!editing) {
            setSelectedStat(isSelected ? null : key);
          }
        }}
        className={`group relative rounded-2xl border p-3.5 sm:p-4 transition-all select-none ${
          editing
            ? "cursor-grab active:cursor-grabbing"
            : "cursor-pointer hover:-translate-y-0.5"
        } ${
          !visible && editing ? "opacity-45" : "opacity-100"
        } ${
          isDark
            ? isSelected
              ? "bg-white/[0.08] border-emerald-500/50 shadow-md"
              : "bg-white/[0.03] border-white/10 hover:border-white/25"
            : isSelected
            ? "bg-slate-100/90 border-emerald-500/60 shadow-sm"
            : "bg-slate-50/80 border-slate-200/90 hover:border-slate-300"
        }`}
      >
        <div className="flex items-center justify-between gap-1">
          <span
            className={`text-[10px] uppercase font-bold tracking-wider flex items-center gap-1 ${
              isDark ? "text-zinc-400" : "text-slate-500"
            }`}
          >
            {icon}
            {label}
          </span>

          {editing && (
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                title="Move Left"
                disabled={idx === 0}
                onClick={(e) => {
                  e.stopPropagation();
                  setConfig((prev) => ({
                    ...prev,
                    statsOrder: swapItems(orderedStats, idx, idx - 1),
                  }));
                }}
                className={`p-1 rounded-md disabled:opacity-25 cursor-pointer ${
                  isDark ? "hover:bg-white/10 text-zinc-300" : "hover:bg-slate-200 text-slate-600"
                }`}
              >
                <ArrowLeft size={11} />
              </button>
              <button
                type="button"
                title="Move Right"
                disabled={idx === orderedStats.length - 1}
                onClick={(e) => {
                  e.stopPropagation();
                  setConfig((prev) => ({
                    ...prev,
                    statsOrder: swapItems(orderedStats, idx, idx + 1),
                  }));
                }}
                className={`p-1 rounded-md disabled:opacity-25 cursor-pointer ${
                  isDark ? "hover:bg-white/10 text-zinc-300" : "hover:bg-slate-200 text-slate-600"
                }`}
              >
                <ArrowRight size={11} />
              </button>
              <button
                type="button"
                title={visible ? "Hide block" : "Show block"}
                onClick={(e) => {
                  e.stopPropagation();
                  toggleStatVisibility(key);
                }}
                className={`p-1 rounded-md cursor-pointer ${
                  isDark ? "hover:bg-white/10 text-zinc-300" : "hover:bg-slate-200 text-slate-600"
                }`}
              >
                {visible ? <Eye size={11} /> : <EyeOff size={11} />}
              </button>
            </div>
          )}
        </div>

        <div className={`text-lg sm:text-xl font-extrabold font-mono mt-1.5 tabular-nums truncate ${valueColor}`}>
          {valueDisplay}
        </div>

        {isSelected && (
          <div className={`mt-1.5 text-[10px] leading-snug ${isDark ? "text-zinc-400" : "text-slate-500"}`}>
            {detailText}
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className={`min-h-screen relative overflow-hidden flex flex-col transition-colors duration-300 ${
        isDark ? "bg-[#09090b] text-zinc-100" : "bg-[#f8fafc] text-slate-900"
      }`}
    >
      <LivePersonaBackground theme={isDark ? "aurora-silk" : "swiss-paper"} />

      <div className="relative z-10 w-full max-w-5xl mx-auto px-4 sm:px-6 py-5 sm:py-8 flex-1 flex flex-col">
        {/* Top Navigation & Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5 sm:mb-7">
          <Link href="/" className="flex items-center gap-2 opacity-90 hover:opacity-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={isDark ? "/images/logo1.png?v=20261128" : "/images/logo.png?v=20261128"}
              alt="TradingLekha"
              className="h-6 w-auto object-contain"
            />
          </Link>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Light / Dark Mode Toggle */}
            <button
              type="button"
              onClick={() => setColorMode((m) => (m === "dark" ? "light" : "dark"))}
              title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                isDark
                  ? "border-white/15 bg-white/5 text-zinc-200 hover:bg-white/10"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100 shadow-2xs"
              }`}
            >
              {isDark ? <Sun size={13} /> : <Moon size={13} />}
              <span className="hidden sm:inline">{isDark ? "Light" : "Dark"}</span>
            </button>

            {/* Share / Copy Link */}
            <button
              type="button"
              onClick={handleCopyShareLink}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                isDark
                  ? "border-white/15 bg-white/5 text-zinc-200 hover:bg-white/10"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100 shadow-2xs"
              }`}
            >
              {copied ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
              <span>{copied ? "Copied" : "Share"}</span>
            </button>

            {isOwner ? (
              <>
                <Link
                  href="/dashboard?welcome=1"
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                    isDark
                      ? "border-white/15 text-zinc-200 hover:bg-white/10"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100 shadow-2xs"
                  }`}
                >
                  Dashboard
                </Link>
                {!editing ? (
                  <button
                    type="button"
                    onClick={() => setEditing(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                  >
                    <Edit3 size={13} />
                    <span>Edit Persona</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleCancelEdit}
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                        isDark
                          ? "border-white/15 text-zinc-300 hover:bg-white/10"
                          : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <X size={13} />
                      <span>Cancel</span>
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleSave}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-60 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                    >
                      <Save size={13} />
                      <span>{saving ? "Saving..." : "Save Changes"}</span>
                    </button>
                  </div>
                )}
              </>
            ) : (
              <Link
                href="/auth/signup"
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                  isDark
                    ? "bg-white text-zinc-950 border-white hover:bg-zinc-200"
                    : "bg-slate-900 text-white border-slate-900 hover:bg-slate-800"
                }`}
              >
                <span>Create Yours</span>
                <ArrowUpRight size={13} />
              </Link>
            )}
          </div>
        </div>

        {/* Inline Edit Toolbar (appears right above the card — no side panel) */}
        {editing && (
          <div
            className={`mb-4 rounded-2xl border p-3.5 sm:p-4 space-y-3 transition-all ${
              isDark
                ? "bg-zinc-900/90 border-white/15 text-zinc-100"
                : "bg-white/95 border-slate-200 text-slate-900 shadow-sm"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Color Swatches */}
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`text-[11px] font-bold uppercase tracking-wider ${isDark ? "text-zinc-400" : "text-slate-500"}`}>
                  Card Color:
                </span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {PERSONA_COLOR_PALETTES.map((pal) => {
                    const active = (config.cardColor || "ede9fe") === pal.id;
                    return (
                      <button
                        key={pal.id}
                        type="button"
                        title={pal.label}
                        onClick={() => setConfig((p) => ({ ...p, cardColor: pal.id }))}
                        className={`w-6 h-6 rounded-full border-2 transition-transform cursor-pointer ${
                          active ? "scale-110 ring-2 ring-emerald-500 ring-offset-1" : "hover:scale-105"
                        } ${isDark ? "border-white/25" : "border-slate-300"}`}
                        style={{
                          backgroundColor:
                            pal.swatchHex === "transparent"
                              ? isDark
                                ? "#27272a"
                                : "#ffffff"
                              : pal.swatchHex,
                        }}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Public / Private Visibility */}
              <button
                type="button"
                onClick={() => setConfig((p) => ({ ...p, enabled: !p.enabled }))}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold border cursor-pointer ${
                  config.enabled !== false
                    ? "bg-emerald-500/15 text-emerald-500 border-emerald-500/30"
                    : "bg-amber-500/15 text-amber-500 border-amber-500/30"
                }`}
              >
                {config.enabled !== false ? <Globe size={12} /> : <Lock size={12} />}
                <span>{config.enabled !== false ? "Public Persona" : "Private Persona"}</span>
              </button>
            </div>

            <div className={`text-[11px] ${isDark ? "text-zinc-400" : "text-slate-500"}`}>
              Click any element on the card below to edit text, swap your profile picture, set the data timeline, or reorder stat blocks and social links.
            </div>
          </div>
        )}

        {/* Main 2-Column Split Persona Card (matching reference design) */}
        <div className="flex-1 flex items-center justify-center py-2 sm:py-4">
          <div
            className="w-full rounded-[28px] p-4 sm:p-6 lg:p-7 border shadow-2xl transition-colors duration-300 flex flex-col lg:flex-row gap-5 lg:gap-6 items-stretch"
            style={{
              backgroundColor: isDark ? activePalette.darkOuterBg : activePalette.lightOuterBg,
              borderColor: isDark ? activePalette.darkOuterBorder : activePalette.lightOuterBorder,
            }}
          >
            {/* LEFT COLUMN: Profile Picture, Name, @handle, Verified by TradingLekha, Socials */}
            <div className="w-full lg:w-[37%] flex flex-col items-center justify-center text-center px-2 py-3 sm:py-5">
              {/* Profile Picture */}
              <div className="relative group">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={
                    avatarUrl ||
                    `https://api.dicebear.com/7.x/notionists/svg?seed=${username}&backgroundColor=transparent`
                  }
                  alt={fullName || `@${username}`}
                  onClick={() => editing && setShowAvatarPicker((s) => !s)}
                  className={`w-40 h-40 sm:w-48 sm:h-48 rounded-3xl object-cover transition-transform ${
                    editing ? "cursor-pointer hover:scale-[1.02] ring-2 ring-emerald-500/60" : ""
                  }`}
                />
                {editing && (
                  <button
                    type="button"
                    onClick={() => setShowAvatarPicker((s) => !s)}
                    className="absolute bottom-2 right-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-900/85 text-white text-[10px] font-bold shadow-md hover:bg-slate-900 cursor-pointer"
                  >
                    <Camera size={11} />
                    <span>Change</span>
                  </button>
                )}
              </div>

              {/* Inline Avatar Picker (replaces avatar & saves as user's profile picture) */}
              {editing && showAvatarPicker && (
                <div
                  className={`mt-3 w-full rounded-2xl border p-3 text-left space-y-2.5 ${
                    isDark
                      ? "bg-zinc-900/95 border-white/15"
                      : "bg-white/95 border-slate-200 shadow-lg"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold">Choose Profile Picture</span>
                    <div className="flex gap-1">
                      {(["male", "female"] as const).map((g) => (
                        <button
                          key={g}
                          type="button"
                          onClick={() => setAvatarGenderTab(g)}
                          className={`px-2 py-0.5 rounded-md text-[10px] font-semibold capitalize cursor-pointer ${
                            avatarGenderTab === g
                              ? "bg-emerald-500 text-white"
                              : isDark
                              ? "bg-white/10 text-zinc-300"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {g}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-6 gap-1.5 max-h-32 overflow-y-auto pr-1">
                    {PERSONA_AVATAR_LIST.filter((a) => a.gender === avatarGenderTab).map((av) => {
                      const bgId = config.cardColor || "transparent";
                      const url = `https://api.dicebear.com/7.x/notionists/svg?seed=${encodeURIComponent(
                        av.seed
                      )}&backgroundColor=${bgId}${av.gender === "female" ? "&beardProbability=0" : ""}`;
                      const isCurrent = avatarUrl.includes(`seed=${encodeURIComponent(av.seed)}`);
                      return (
                        <button
                          key={av.seed}
                          type="button"
                          onClick={() => setAvatarUrl(url)}
                          className={`rounded-xl p-1 border transition-all cursor-pointer ${
                            isCurrent
                              ? "border-emerald-500 ring-1 ring-emerald-500"
                              : isDark
                              ? "border-white/10 hover:border-white/30"
                              : "border-slate-200 hover:border-slate-400"
                          }`}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={url} alt={av.name} className="w-full h-auto rounded-lg" />
                        </button>
                      );
                    })}
                  </div>

                  <input
                    type="url"
                    value={avatarUrl}
                    onChange={(e) => setAvatarUrl(e.target.value)}
                    placeholder="Or paste custom image URL..."
                    className={`w-full px-2.5 py-1.5 rounded-xl border text-[11px] outline-none ${
                      isDark
                        ? "bg-zinc-950 border-white/15 text-zinc-100"
                        : "bg-slate-50 border-slate-200 text-slate-900"
                    }`}
                  />
                </div>
              )}

              {/* Name & @handle */}
              <div className="mt-4 w-full space-y-1">
                {editing ? (
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your Display Name"
                    className={`w-full text-center text-lg font-extrabold px-2.5 py-1 rounded-xl border outline-none ${
                      isDark
                        ? "bg-zinc-900/70 border-white/20 text-white"
                        : "bg-white/80 border-slate-300 text-slate-900"
                    }`}
                  />
                ) : (
                  <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                    {fullName || `@${username}`}
                  </h1>
                )}

                <div className={`text-xs sm:text-sm font-mono ${isDark ? "text-zinc-300/80" : "text-slate-600"}`}>
                  @{username}
                </div>

                {/* Verified by TradingLekha — strictly shown ONLY when verified by TradingLekha admin */}
                {isVerifiedTrader && (
                  <div className="pt-1 flex justify-center">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                      <ShieldCheck size={13} />
                      <span>Verified by TradingLekha</span>
                    </span>
                  </div>
                )}
              </div>

              {/* Social Links (Clickable & Reorderable) */}
              <div className="mt-4 w-full">
                {!editing ? (
                  (() => {
                    const activeSocials = orderedSocials
                      .map((key) => ({
                        key,
                        raw: config.socials?.[key] || "",
                      }))
                      .filter((s) => s.raw.trim().length > 0);

                    if (activeSocials.length === 0) return null;
                    return (
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        {activeSocials.map((s) => (
                          <a
                            key={s.key}
                            href={normalizeSocialUrl(s.key, s.raw)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold border transition-all hover:-translate-y-0.5 ${
                              isDark
                                ? "bg-white/10 border-white/15 text-zinc-100 hover:bg-white/20"
                                : "bg-white/85 border-slate-300/80 text-slate-800 hover:bg-white shadow-2xs"
                            }`}
                          >
                            <SocialIcon platform={s.key} />
                            <span>{SOCIAL_META[s.key].short}</span>
                          </a>
                        ))}
                      </div>
                    );
                  })()
                ) : (
                  <div
                    className={`mt-1 w-full rounded-2xl border p-3 space-y-2 text-left ${
                      isDark
                        ? "bg-zinc-900/85 border-white/15"
                        : "bg-white/90 border-slate-200"
                    }`}
                  >
                    <div className="text-[10px] font-bold uppercase tracking-wider opacity-70">
                      Social Links &amp; Order
                    </div>
                    {orderedSocials.map((key, idx) => (
                      <div key={key} className="flex items-center gap-1.5">
                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() =>
                              setConfig((p) => ({
                                ...p,
                                socialsOrder: swapItems(orderedSocials, idx, idx - 1),
                              }))
                            }
                            className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 disabled:opacity-25 cursor-pointer"
                            title="Move Up"
                          >
                            <ArrowLeft size={10} className="rotate-90" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === orderedSocials.length - 1}
                            onClick={() =>
                              setConfig((p) => ({
                                ...p,
                                socialsOrder: swapItems(orderedSocials, idx, idx + 1),
                              }))
                            }
                            className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 disabled:opacity-25 cursor-pointer"
                            title="Move Down"
                          >
                            <ArrowRight size={10} className="rotate-90" />
                          </button>
                        </div>
                        <span className="w-6 flex justify-center shrink-0 opacity-80">
                          <SocialIcon platform={key} />
                        </span>
                        <input
                          type="text"
                          value={config.socials?.[key] || ""}
                          onChange={(e) =>
                            setConfig((p) => ({
                              ...p,
                              socials: { ...(p.socials || {}), [key]: e.target.value },
                            }))
                          }
                          placeholder={SOCIAL_META[key].placeholder}
                          className={`flex-1 min-w-0 px-2 py-1 rounded-lg border text-[11px] outline-none ${
                            isDark
                              ? "bg-zinc-950 border-white/15 text-zinc-100"
                              : "bg-slate-50 border-slate-200 text-slate-900"
                          }`}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT COLUMN: Elevated Card with Timeline, Headline, Reorderable Stat Blocks, Focus & Rules */}
            <div
              className={`w-full lg:w-[63%] rounded-[22px] border p-5 sm:p-7 flex flex-col justify-between space-y-5 shadow-lg ${
                isDark
                  ? "bg-zinc-950/95 border-white/10 text-zinc-100"
                  : "bg-white border-slate-200/80 text-slate-900"
              }`}
            >
              {/* Top Section: Headline, Bio & Timeline */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex-1 min-w-[200px]">
                    {editing ? (
                      <input
                        type="text"
                        value={config.headline}
                        onChange={(e) => setConfig((p) => ({ ...p, headline: e.target.value }))}
                        placeholder="e.g. Systematic Index & Gold Breakout Trader"
                        className={`w-full text-sm sm:text-base font-bold px-2.5 py-1.5 rounded-xl border outline-none ${
                          isDark
                            ? "bg-zinc-900 border-white/15 text-white"
                            : "bg-slate-50 border-slate-200 text-slate-900"
                        }`}
                      />
                    ) : (
                      <h2 className="text-base sm:text-lg font-bold tracking-tight">
                        {config.headline ||
                          (isDemo
                            ? "Systematic Index & Gold Breakout Trader • Strict 1R Risk"
                            : "Disciplined Execution & Risk Telemetry")}
                      </h2>
                    )}
                  </div>

                  {/* Data Timeline Badge */}
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                        isDark
                          ? "bg-white/5 border-white/10 text-zinc-300"
                          : "bg-slate-100 border-slate-200 text-slate-700"
                      }`}
                    >
                      <Calendar size={11} />
                      <span>{formatTimelineLabel(config.timeline)}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-1 rounded-full bg-amber-500/15 text-amber-500 border border-amber-500/30">
                      <Sparkles size={10} />
                      {isDemo ? "PRO DEMO" : subPlan.toUpperCase()}
                    </span>
                  </div>
                </div>

                {/* Inline Timeline Editor */}
                {editing && (
                  <div
                    className={`rounded-xl border p-2.5 flex flex-wrap items-center gap-2 ${
                      isDark ? "bg-zinc-900/70 border-white/10" : "bg-slate-50 border-slate-200"
                    }`}
                  >
                    <span className="text-[10px] font-bold uppercase tracking-wider opacity-70">
                      Data Timeline:
                    </span>
                    {(["ALL", "30D", "90D", "YTD", "CUSTOM"] as TimelineMode[]).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() =>
                          setConfig((p) => ({
                            ...p,
                            timeline: { ...(p.timeline || {}), mode: m },
                          }))
                        }
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                          (config.timeline?.mode || "ALL") === m
                            ? "bg-emerald-500 text-white"
                            : isDark
                            ? "bg-white/5 text-zinc-300 hover:bg-white/10"
                            : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        {m === "ALL" ? "All Time" : m === "CUSTOM" ? "Custom Dates" : m}
                      </button>
                    ))}
                    {config.timeline?.mode === "CUSTOM" && (
                      <div className="flex items-center gap-1.5 flex-wrap w-full sm:w-auto pt-1 sm:pt-0">
                        <input
                          type="date"
                          value={config.timeline?.startDate || ""}
                          onChange={(e) =>
                            setConfig((p) => ({
                              ...p,
                              timeline: {
                                mode: "CUSTOM",
                                startDate: e.target.value,
                                endDate: p.timeline?.endDate,
                              },
                            }))
                          }
                          className={`px-2 py-1 rounded-lg border text-[11px] outline-none ${
                            isDark
                              ? "bg-zinc-950 border-white/15 text-zinc-100"
                              : "bg-white border-slate-200 text-slate-900"
                          }`}
                        />
                        <span className="text-[11px] opacity-60">to</span>
                        <input
                          type="date"
                          value={config.timeline?.endDate || ""}
                          onChange={(e) =>
                            setConfig((p) => ({
                              ...p,
                              timeline: {
                                mode: "CUSTOM",
                                startDate: p.timeline?.startDate,
                                endDate: e.target.value,
                              },
                            }))
                          }
                          className={`px-2 py-1 rounded-lg border text-[11px] outline-none ${
                            isDark
                              ? "bg-zinc-950 border-white/15 text-zinc-100"
                              : "bg-white border-slate-200 text-slate-900"
                          }`}
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* Bio */}
                {editing ? (
                  <textarea
                    rows={2}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Share your trading philosophy, edge, or risk rules..."
                    className={`w-full px-3 py-2 rounded-xl border text-xs outline-none resize-none ${
                      isDark
                        ? "bg-zinc-900 border-white/15 text-zinc-200"
                        : "bg-slate-50 border-slate-200 text-slate-700"
                    }`}
                  />
                ) : (
                  bio && (
                    <p className={`text-xs leading-relaxed ${isDark ? "text-zinc-400" : "text-slate-600"}`}>
                      {bio}
                    </p>
                  )
                )}
              </div>

              {/* Performance Stat Blocks (Clickable & Reorderable) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-bold ${isDark ? "text-zinc-200" : "text-slate-800"}`}>
                    Performance Telemetry
                  </span>
                  <span className={`text-[10px] ${isDark ? "text-zinc-500" : "text-slate-400"}`}>
                    {editing ? "Drag or use arrows to reorder" : "Click any block for details"}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {orderedStats.map((key, idx) => renderStatCard(key, idx))}
                </div>
              </div>

              {/* Trading Edge & Risk Rules (Matching reference bulleted style) */}
              {((config.focusPoints && config.focusPoints.length > 0) ||
                (config.riskRules && config.riskRules.length > 0) ||
                editing) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  {/* Trading Edge / Goals */}
                  {(editing || (config.focusPoints && config.focusPoints.length > 0)) && (
                    <div className="space-y-2">
                      <h3 className="text-xs font-bold tracking-tight">Trading Edge</h3>
                      <ul className="space-y-1.5">
                        {(config.focusPoints || []).map((pt, i) => (
                          <li key={i} className="flex items-start gap-2 text-xs">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                            <span className={`flex-1 ${isDark ? "text-zinc-300" : "text-slate-600"}`}>
                              {pt}
                            </span>
                            {editing && (
                              <button
                                type="button"
                                onClick={() =>
                                  setConfig((p) => ({
                                    ...p,
                                    focusPoints: (p.focusPoints || []).filter((_, idx) => idx !== i),
                                  }))
                                }
                                className="text-rose-500 hover:opacity-80 cursor-pointer shrink-0"
                              >
                                <Trash2 size={11} />
                              </button>
                            )}
                          </li>
                        ))}
                      </ul>
                      {editing && (
                        <div className="flex gap-1 pt-1">
                          <input
                            type="text"
                            value={newFocusText}
                            onChange={(e) => setNewFocusText(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" && newFocusText.trim()) {
                                e.preventDefault();
                                setConfig((p) => ({
                                  ...p,
                                  focusPoints: [...(p.focusPoints || []), newFocusText.trim()],
                                }));
                                setNewFocusText("");
                              }
                            }}
                            placeholder="Add edge point..."
                            className={`flex-1 px-2 py-1 rounded-lg border text-[11px] outline-none ${
                              isDark
                                ? "bg-zinc-900 border-white/15 text-zinc-100"
                                : "bg-slate-50 border-slate-200 text-slate-900"
                            }`}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (!newFocusText.trim()) return;
                              setConfig((p) => ({
                                ...p,
                                focusPoints: [...(p.focusPoints || []), newFocusText.trim()],
                              }));
                              setNewFocusText("");
                            }}
                            className="p-1.5 rounded-lg bg-emerald-500 text-white cursor-pointer"
                          >
                            <Plus size={12} />
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Risk Rules */}
                  {(editing || (config.riskRules && config.riskRules.length > 0)) && (
                    <div className="space-y-2">
                      <h3 className="text-xs font-bold tracking-tight">Risk Rules</h3>
                      <ul className="space-y-1.5">
                        {(config.riskRules || []).map((rule, i) => (
                          <li key={i} className="flex items-start gap-2 text-xs">
                            <span className="w-2 h-2 rounded-full bg-orange-500 mt-1.5 shrink-0" />
                            <span className={`flex-1 ${isDark ? "text-zinc-300" : "text-slate-600"}`}>
                              {rule}
                            </span>
                            {editing && (
                              <button
                                type="button"
                                onClick={() =>
                                  setConfig((p) => ({
                                    ...p,
                                    riskRules: (p.riskRules || []).filter((_, idx) => idx !== i),
                                  }))
                                }
                                className="text-rose-500 hover:opacity-80 cursor-pointer shrink-0"
                              >
                                <Trash2 size={11} />
                              </button>
                            )}
                          </li>
                        ))}
                      </ul>
                      {editing && (
                        <div className="flex gap-1 pt-1">
                          <input
                            type="text"
                            value={newRuleText}
                            onChange={(e) => setNewRuleText(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" && newRuleText.trim()) {
                                e.preventDefault();
                                setConfig((p) => ({
                                  ...p,
                                  riskRules: [...(p.riskRules || []), newRuleText.trim()],
                                }));
                                setNewRuleText("");
                              }
                            }}
                            placeholder="Add risk rule..."
                            className={`flex-1 px-2 py-1 rounded-lg border text-[11px] outline-none ${
                              isDark
                                ? "bg-zinc-900 border-white/15 text-zinc-100"
                                : "bg-slate-50 border-slate-200 text-slate-900"
                            }`}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (!newRuleText.trim()) return;
                              setConfig((p) => ({
                                ...p,
                                riskRules: [...(p.riskRules || []), newRuleText.trim()],
                              }));
                              setNewRuleText("");
                            }}
                            className="p-1.5 rounded-lg bg-orange-500 text-white cursor-pointer"
                          >
                            <Plus size={12} />
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Footer */}
              <div
                className={`pt-3 border-t flex items-center justify-between text-[11px] font-mono ${
                  isDark ? "border-white/10 text-zinc-500" : "border-slate-200 text-slate-400"
                }`}
              >
                <span>{currentHost}/@{username}</span>
                <span>TradingLekha Persona</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
