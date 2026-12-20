"use client";

import React, { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { toPng } from "html-to-image";
import { AnimatePresence, motion } from "framer-motion";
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
  Share2,
  Download,
  ExternalLink,
  LayoutDashboard,
  ChevronDown,
} from "lucide-react";
import dynamic from "next/dynamic";
import { formatSmartCompactPnl } from "@/lib/utils";

const Grainient = dynamic(() => import("@/components/Grainient"), {
  ssr: false,
  loading: () => null,
});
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
  accountId?: string | null;
  realizedPnl: number;
  date: string | null; // ISO string
  followedPlan?: boolean | null;
}

export interface PersonaAccountOption {
  id: string;
  name: string;
  currency: string;
  tradeCount: number;
}

export interface PersonaCardClientProps {
  isDemo: boolean;
  isOwner: boolean;
  embedded?: boolean;
  forceMobile?: boolean;
  currentHost: string;
  username: string;
  initialFullName: string;
  initialBio: string;
  initialAvatarUrl: string;
  isVerifiedTrader: boolean;
  subPlan: string;
  disciplineScore: number;
  currency: "USD" | "INR";
  accounts?: PersonaAccountOption[];
  defaultAccountId?: string | null;
  trades: SerializedPersonaTrade[];
  initialConfig: PublicProfileConfigState;
}

const GRAINIENT_PRESETS: Array<{
  id: string;
  label: string;
  swatch: string;
  dark: string[];
  light: string[];
}> = [
  {
    id: "orange",
    label: "Sunset Orange",
    swatch: "#f97316",
    dark: ["#120f17", "#2a0f0a", "#9a3412", "#f97316", "#fed7aa"],
    light: ["#fed7aa", "#fdba74", "#fb923c", "#f97316", "#ea580c"],
  },
  {
    id: "emerald",
    label: "Emerald Mint",
    swatch: "#10b981",
    dark: ["#071310", "#0b2920", "#047857", "#10b981", "#a7f3d0"],
    light: ["#a7f3d0", "#6ee7b7", "#34d399", "#10b981", "#059669"],
  },
  {
    id: "blue",
    label: "Ocean Blue",
    swatch: "#3b82f6",
    dark: ["#090d16", "#0f1e3d", "#1d4ed8", "#3b82f6", "#bfdbfe"],
    light: ["#bfdbfe", "#93c5fd", "#60a5fa", "#3b82f6", "#2563eb"],
  },
  {
    id: "violet",
    label: "Royal Violet",
    swatch: "#8b5cf6",
    dark: ["#120d1a", "#251442", "#6d28d9", "#8b5cf6", "#ddd6fe"],
    light: ["#ddd6fe", "#c4b5fd", "#a78bfa", "#8b5cf6", "#7c3aed"],
  },
  {
    id: "rose",
    label: "Rose Crimson",
    swatch: "#f43f5e",
    dark: ["#170b10", "#3b0d1e", "#be123c", "#f43f5e", "#fecdd3"],
    light: ["#fecdd3", "#fda4af", "#fb7185", "#f43f5e", "#e11d48"],
  },
];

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

function formatTimelineLabel(timeline?: { mode: TimelineMode; startDate?: string; endDate?: string; month?: string }) {
  const mode = timeline?.mode || "ALL";
  if (mode === "TODAY") return "Today";
  if (mode === "WEEK") return "This Week";
  if (mode === "MONTH") return "This Month";
  if (mode === "30D") return "Last 30 Days";
  if (mode === "90D") return "Last 90 Days";
  if (mode === "YTD") return `YTD ${new Date().getFullYear()}`;
  if (mode === "SPECIFIC_MONTH" && timeline?.month) {
    const [y, m] = timeline.month.split("-").map(Number);
    if (y && m) {
      return new Date(y, m - 1, 1).toLocaleDateString("en-US", { month: "short", year: "numeric" });
    }
  }
  if (mode === "CUSTOM") {
    if (timeline?.startDate && timeline?.endDate && timeline.startDate === timeline.endDate) {
      return new Date(timeline.startDate + "T00:00:00").toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
    }
    const s = timeline?.startDate ? new Date(timeline.startDate + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "Start";
    const e = timeline?.endDate ? new Date(timeline.endDate + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "Today";
    return `${s} – ${e}`;
  }
  return "All Time";
}

function getPersonaHeroTitle(timeline?: { mode: TimelineMode; startDate?: string; endDate?: string; month?: string }): string {
  const mode = timeline?.mode || "ALL";
  if (mode === "TODAY") return "DAILY";
  if (mode === "WEEK") return "WEEKLY";
  if (mode === "MONTH") return "MONTHLY";
  if (mode === "30D") return "30-DAY";
  if (mode === "90D") return "90-DAY";
  if (mode === "YTD") return "YTD";
  if (mode === "SPECIFIC_MONTH" && timeline?.month) {
    const [y, m] = timeline.month.split("-").map(Number);
    if (y && m) {
      return new Date(y, m - 1, 1)
        .toLocaleDateString("en-US", { month: "short", year: "numeric" })
        .toUpperCase();
    }
  }
  if (mode === "CUSTOM" && timeline?.startDate && timeline.startDate === timeline?.endDate) {
    return "DAILY";
  }
  return "TRADING";
}

function getPersonaPillDate(timeline?: { mode: TimelineMode; startDate?: string; endDate?: string; month?: string }): string {
  const mode = timeline?.mode || "ALL";
  const fmt = (d: Date) =>
    d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }).toUpperCase();
  if (mode === "TODAY") return fmt(new Date());
  if (mode === "WEEK") return "THIS WEEK";
  if (mode === "MONTH") return new Date().toLocaleDateString("en-US", { month: "short", year: "numeric" }).toUpperCase();
  if (mode === "30D") return "LAST 30 DAYS";
  if (mode === "90D") return "LAST 90 DAYS";
  if (mode === "ALL") return "ALL TIME";
  if (mode === "SPECIFIC_MONTH" && timeline?.month) {
    const [y, m] = timeline.month.split("-").map(Number);
    if (y && m) {
      return new Date(y, m - 1, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" }).toUpperCase();
    }
  }
  if (mode === "CUSTOM") {
    if (timeline?.startDate && timeline?.endDate && timeline.startDate === timeline.endDate) {
      return fmt(new Date(timeline.startDate + "T00:00:00"));
    }
    const s = timeline?.startDate ? fmt(new Date(timeline.startDate + "T00:00:00")) : "START";
    const e = timeline?.endDate ? fmt(new Date(timeline.endDate + "T00:00:00")) : "TODAY";
    return `${s} – ${e}`;
  }
  return fmt(new Date());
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
  embedded = false,
  forceMobile = false,
  currentHost,
  username,
  initialFullName,
  initialBio,
  initialAvatarUrl,
  isVerifiedTrader,
  subPlan,
  disciplineScore,
  currency,
  accounts = [],
  defaultAccountId = null,
  trades,
  initialConfig,
}: PersonaCardClientProps) {
  const router = useRouter();

  // Editable state
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [showShareCaption, setShowShareCaption] = useState(false);
  const [sharePreviewUrl, setSharePreviewUrl] = useState<string | null>(null);
  const [generatingShot, setGeneratingShot] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const grainientWrapRef = useRef<HTMLDivElement>(null);
  const shareBlobRef = useRef<Blob | null>(null);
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

  const activeGrainient = useMemo(
    () => GRAINIENT_PRESETS.find((g) => g.id === config.cardColor) || GRAINIENT_PRESETS[0],
    [config.cardColor]
  );

  const activeAccountId = config.selectedAccountId ?? defaultAccountId ?? null;
  const activeAccount = useMemo(
    () => accounts.find((a) => a.id === activeAccountId) || null,
    [accounts, activeAccountId]
  );

  // Filter trades strictly by selected account and timeline
  const filteredTrades = useMemo(() => {
    const accountFiltered =
      !isDemo && activeAccountId && activeAccountId !== "ALL" && accounts.length > 0
        ? trades.filter((t) => t.accountId === activeAccountId)
        : trades;

    const mode = config.timeline?.mode || "ALL";
    if (mode === "ALL") return accountFiltered;

    const nowDate = new Date();
    const now = nowDate.getTime();
    const currentYear = nowDate.getFullYear();
    const currentMonth = nowDate.getMonth();
    const todayStr = `${currentYear}-${String(currentMonth + 1).padStart(2, "0")}-${String(nowDate.getDate()).padStart(2, "0")}`;

    // Start of current week (Monday 00:00 local)
    const weekStartDate = new Date(nowDate);
    const dayOfWeek = weekStartDate.getDay();
    const diffToMon = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    weekStartDate.setDate(weekStartDate.getDate() + diffToMon);
    weekStartDate.setHours(0, 0, 0, 0);
    const weekStartMs = weekStartDate.getTime();

    return accountFiltered.filter((t) => {
      if (!t.date) return false;
      const d = new Date(t.date);
      const time = d.getTime();
      if (isNaN(time)) return false;

      if (mode === "TODAY") {
        const ymd = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        return ymd === todayStr || t.date.slice(0, 10) === todayStr;
      }
      if (mode === "WEEK") return time >= weekStartMs;
      if (mode === "MONTH") return d.getFullYear() === currentYear && d.getMonth() === currentMonth;
      if (mode === "30D") return time >= now - 30 * 86400000;
      if (mode === "90D") return time >= now - 90 * 86400000;
      if (mode === "YTD") return d.getFullYear() === currentYear;
      if (mode === "SPECIFIC_MONTH" && config.timeline?.month) {
        const [y, m] = config.timeline.month.split("-").map(Number);
        return d.getFullYear() === y && d.getMonth() === m - 1;
      }
      if (mode === "CUSTOM") {
        const ymd = t.date.slice(0, 10);
        if (config.timeline?.startDate && ymd < config.timeline.startDate) return false;
        if (config.timeline?.endDate && ymd > config.timeline.endDate) return false;
        return true;
      }
      return true;
    });
  }, [isDemo, activeAccountId, accounts.length, trades, config.timeline]);

  // Compute live stats from filteredTrades (never show fake data for real owners, even while editing)
  const metrics = useMemo(() => {
    if (isDemo && !isOwner) {
      return {
        netPnl: 18420,
        winRate: 68,
        profitFactor: 2.41,
        totalTrades: 142,
        wins: 97,
        losses: 45,
        grossProfit: 31450,
        grossLoss: 13030,
        bestTrade: 4850,
      };
    }

    let netPnl = 0;
    let wins = 0;
    let losses = 0;
    let grossProfit = 0;
    let grossLoss = 0;
    let bestTrade = 0;

    filteredTrades.forEach((t) => {
      const p = Number(t.realizedPnl ?? 0);
      netPnl += p;
      if (p > bestTrade) bestTrade = p;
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
      bestTrade,
    };
  }, [isDemo, filteredTrades]);

  // Live discipline score for the selected timeline (uses actual Discipline Engine score on All Time)
  const liveDisciplineScore = useMemo(() => {
    if (isDemo && !isOwner) return disciplineScore;
    if (!config.timeline?.mode || config.timeline.mode === "ALL") return disciplineScore;
    const evaluated = filteredTrades.filter(
      (t) => t.followedPlan === true || t.followedPlan === false
    );
    if (evaluated.length === 0) return disciplineScore;
    const followed = evaluated.filter((t) => t.followedPlan === true).length;
    return Math.round((followed / evaluated.length) * 100);
  }, [isDemo, isOwner, config.timeline?.mode, filteredTrades, disciplineScore]);

  // Real cumulative P&L curve for the chosen period (used for smooth reveal chart)
  const equityCurve = useMemo(() => {
    const W = 320;
    const H = 104;
    const PAD_Y = 10;

    let points: Array<{ val: number; label: string }> = [];
    if (isDemo && !isOwner) {
      const demoVals = [0, 1200, 950, 2650, 3400, 2900, 5100, 6800, 6200, 9400, 11200, 10800, 13900, 15600, 18420];
      points = demoVals.map((val, i) => ({
        val,
        label: i === 0 ? "Start" : i === demoVals.length - 1 ? "Now" : `P${i}`,
      }));
    } else if (filteredTrades.length > 0) {
      const sorted = [...filteredTrades].sort((a, b) => {
        const tA = a.date ? new Date(a.date).getTime() : 0;
        const tB = b.date ? new Date(b.date).getTime() : 0;
        return tA - tB;
      });
      let cum = 0;
      const firstDate = sorted[0]?.date ? new Date(sorted[0].date) : null;
      points.push({
        val: 0,
        label:
          firstDate && !isNaN(firstDate.getTime())
            ? firstDate.toLocaleDateString("en-US", { month: "short", day: "numeric" })
            : "Start",
      });
      sorted.forEach((t) => {
        cum += Number(t.realizedPnl ?? 0);
        const dt = t.date ? new Date(t.date) : null;
        points.push({
          val: Number(cum.toFixed(2)),
          label:
            dt && !isNaN(dt.getTime())
              ? dt.toLocaleDateString("en-US", { month: "short", day: "numeric" })
              : "",
        });
      });
    }

    if (points.length < 2) {
      return {
        hasData: false,
        linePath: "",
        areaPath: "",
        zeroY: H - PAD_Y,
        lastX: W,
        lastY: H - PAD_Y,
        startLabel: "",
        endLabel: "",
        minVal: 0,
        maxVal: 0,
        isPositive: true,
        W,
        H,
      };
    }

    const vals = points.map((p) => p.val);
    const minVal = Math.min(0, ...vals);
    const maxVal = Math.max(0, ...vals);
    const range = maxVal - minVal || 1;
    const usableH = H - PAD_Y * 2;
    const toX = (i: number) => (i / Math.max(1, points.length - 1)) * W;
    const toY = (v: number) => PAD_Y + (1 - (v - minVal) / range) * usableH;

    const coords = points.map((p, i) => ({ x: toX(i), y: toY(p.val) }));
    const linePath = coords
      .map((c, i) => `${i === 0 ? "M" : "L"} ${c.x.toFixed(2)} ${c.y.toFixed(2)}`)
      .join(" ");
    const zeroY = toY(0);
    const last = coords[coords.length - 1];
    const areaPath = `${linePath} L ${last.x.toFixed(2)} ${H} L 0 ${H} Z`;
    const isPositive = points[points.length - 1].val >= 0;

    return {
      hasData: true,
      linePath,
      areaPath,
      zeroY,
      lastX: last.x,
      lastY: last.y,
      startLabel: points[0].label || "Start",
      endLabel: points[points.length - 1].label || "Latest",
      minVal,
      maxVal,
      isPositive,
      W,
      H,
    };
  }, [isDemo, isOwner, filteredTrades]);

  const orderedStats = useMemo(() => {
    const allowed: StatBlockKey[] = ["pnl", "winRate", "trades"];
    const base = (config.statsOrder && config.statsOrder.length > 0 ? config.statsOrder : DEFAULT_STATS_ORDER).filter((k) =>
      allowed.includes(k)
    );
    const missing = allowed.filter((k) => !base.includes(k));
    return [...base, ...missing];
  }, [config.statsOrder]);

  const orderedSocials = useMemo(() => {
    const base = config.socialsOrder && config.socialsOrder.length > 0 ? config.socialsOrder : DEFAULT_SOCIALS_ORDER;
    const missing = DEFAULT_SOCIALS_ORDER.filter((k) => !base.includes(k));
    return [...base, ...missing];
  }, [config.socialsOrder]);

  const STAT_LABELS: Record<StatBlockKey, string> = {
    pnl: "Net P&L",
    winRate: "Win Rate",
    profitFactor: "Profit Factor",
    discipline: "Discipline",
    trades: "Total Trades",
  };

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

  const visibleStatsCount = orderedStats.filter(isStatVisible).length;

  const toggleStatVisibility = (key: StatBlockKey) => {
    const currentlyVisible = isStatVisible(key);
    if (!currentlyVisible && visibleStatsCount >= 3) {
      toast.info("You can show up to 3 stats on your Persona card. Hide one first.");
      return;
    }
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

  const getShareUrl = useCallback(() => {
    const origin =
      typeof window !== "undefined" ? window.location.origin : `https://${currentHost}`;
    return `${origin}/@${username}?bg=${encodeURIComponent(activeGrainient.id)}&mode=${encodeURIComponent(colorMode)}`;
  }, [currentHost, username, activeGrainient.id, colorMode]);

  const buildShareMetadataText = useCallback(() => {
    const shareUrl = getShareUrl();
    return `See how @${username} is trading on TradingLekha.\nLog your trades, track your edge, and start building real consistency at www.tradinglekha.com\n\nView @${username}'s page: ${shareUrl}`;
  }, [username, getShareUrl]);

  const generatePersonaScreenshotBlob = useCallback(async (): Promise<Blob | null> => {
    const W = 1080;
    const H = 1920;

    const loadImage = (src: string) =>
      new Promise<HTMLImageElement | null>((resolve) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = src;
      });

    const [trophyImg, logoImg] = await Promise.all([
      loadImage("/images/persona-trophy.png?v=cutout"),
      loadImage("/images/logo.png?v=20261207"),
    ]);

    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    // Wait briefly for web fonts so typography matches the app
    try {
      await document.fonts?.ready;
    } catch {}

    const fontFamily = '"Inter", "SF Pro Display", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    const currSym = currency === "INR" ? "₹" : "$";
    const fmtPnl = (val: number) => {
      const abs = Math.abs(Math.round(val));
      const formatted = abs.toLocaleString(currency === "INR" ? "en-IN" : "en-US");
      const sign = val > 0 ? "+" : val < 0 ? "-" : "";
      return `${sign}${currSym}${formatted}`;
    };

    // 1. Clean studio off-white background
    ctx.fillStyle = "#F4F5F7";
    ctx.fillRect(0, 0, W, H);

    // 2. Top brand logo (enlarged light-mode wordmark)
    if (logoImg && logoImg.width > 0 && logoImg.height > 0) {
      const maxLogoW = 720;
      const maxLogoH = 164;
      const ratio = logoImg.width / logoImg.height;
      let lw = maxLogoW;
      let lh = lw / ratio;
      if (lh > maxLogoH) {
        lh = maxLogoH;
        lw = lh * ratio;
      }
      ctx.drawImage(logoImg, (W - lw) / 2, 134 - lh / 2, lw, lh);
    } else {
      ctx.save();
      ctx.fillStyle = "#0F172A";
      ctx.font = `800 38px ${fontFamily}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("T R A D I N G   L E K H A", W / 2, 140);
      ctx.restore();
    }

    // 3. Bold Hero Title
    const line1 = getPersonaHeroTitle(config.timeline);
    const line2 = "P&L CARD";

    ctx.save();
    ctx.fillStyle = "#0B0F17";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `900 124px ${fontFamily}`;
    ctx.fillText(line1, W / 2, 272);
    ctx.fillText(line2, W / 2, 404);
    ctx.restore();

    // 4. Auto-sized Dark Name & Date Pill (never clips text!)
    const displayName = (fullName || username || "TRADER").trim().toUpperCase();
    const dateLabel = getPersonaPillDate(config.timeline);
    const pillText = `${displayName}  •  ${dateLabel}`;

    ctx.save();
    let pillFontSize = 30;
    ctx.font = `700 ${pillFontSize}px ${fontFamily}`;
    let pillTextW = ctx.measureText(pillText).width;
    const maxPillW = W - 120;
    while (pillTextW + 96 > maxPillW && pillFontSize > 18) {
      pillFontSize -= 2;
      ctx.font = `700 ${pillFontSize}px ${fontFamily}`;
      pillTextW = ctx.measureText(pillText).width;
    }
    const pillW = Math.min(maxPillW, Math.max(420, pillTextW + 96));
    const pillH = 72;
    const pillX = (W - pillW) / 2;
    const pillY = 486;

    ctx.fillStyle = "#1F2329";
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, pillH, 16);
    ctx.fill();

    ctx.fillStyle = "#FFFFFF";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(pillText, W / 2, pillY + pillH / 2 + 1);
    ctx.restore();

    // 4b. Subtle @username directly below the name/date pill
    ctx.save();
    ctx.fillStyle = "#475569";
    ctx.font = `700 28px ${fontFamily}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`@${username}`, W / 2, pillY + pillH + 34);
    ctx.restore();

    // 5. Diagonal White Footer Sweep (placed behind the trophy base for natural depth)
    ctx.save();
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.moveTo(0, 1592);
    ctx.lineTo(W, 1492);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 6. Centered Transparent TL Trophy directly on card (no gray box!)
    if (trophyImg && trophyImg.width > 0 && trophyImg.height > 0) {
      const targetH = 920;
      const tRatio = trophyImg.width / trophyImg.height;
      const drawH = targetH;
      const drawW = Math.round(drawH * tRatio);
      const drawX = Math.round((W - drawW) / 2);
      const drawY = 612;

      // Soft contact shadow directly under the pedestal
      ctx.save();
      const shadowGrad = ctx.createRadialGradient(
        W / 2,
        drawY + drawH - 12,
        12,
        W / 2,
        drawY + drawH - 12,
        drawW * 0.56
      );
      shadowGrad.addColorStop(0, "rgba(15, 23, 42, 0.24)");
      shadowGrad.addColorStop(0.55, "rgba(15, 23, 42, 0.10)");
      shadowGrad.addColorStop(1, "rgba(15, 23, 42, 0)");
      ctx.fillStyle = shadowGrad;
      ctx.beginPath();
      ctx.ellipse(W / 2, drawY + drawH - 8, drawW * 0.54, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.drawImage(trophyImg, drawX, drawY, drawW, drawH);
    }

    // 7. Exact Box-Aligned Editorial Metrics flanking the dead-center transparent trophy
    // Row 1 (Box 3 Left ↔ Box 4 Right): Net P&L | Win Rate
    // Row 2 (Box 5 Left ↔ Box 6 Right): Best Trade | Trades
    const isProfit = metrics.netPnl >= 0;
    const pnlColor = isProfit ? "#16A34A" : "#E11D48";
    const row1Y = 1005;
    const row2Y = 1170;
    const leftX = 90;
    const rightX = W - 90;

    ctx.save();
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";

    // Box 3: Net P&L
    ctx.fillStyle = "#334155";
    ctx.font = `700 32px ${fontFamily}`;
    ctx.fillText("Net P&L", leftX, row1Y);

    const netPnlStr = fmtPnl(metrics.netPnl);
    let pnlSize = 68;
    ctx.font = `900 ${pnlSize}px ${fontFamily}`;
    while (ctx.measureText(netPnlStr).width > 300 && pnlSize > 36) {
      pnlSize -= 2;
      ctx.font = `900 ${pnlSize}px ${fontFamily}`;
    }
    ctx.fillStyle = pnlColor;
    ctx.fillText(netPnlStr, leftX, row1Y + 66);

    // Box 5: Best Trade
    ctx.fillStyle = "#475569";
    ctx.font = `700 30px ${fontFamily}`;
    ctx.fillText("Best Trade", leftX, row2Y);

    const bestStr = fmtPnl(metrics.bestTrade);
    let bestSize = 52;
    ctx.font = `900 ${bestSize}px ${fontFamily}`;
    while (ctx.measureText(bestStr).width > 290 && bestSize > 28) {
      bestSize -= 2;
      ctx.font = `900 ${bestSize}px ${fontFamily}`;
    }
    ctx.fillStyle = "#0F172A";
    ctx.fillText(bestStr, leftX, row2Y + 58);

    // Box 4: Win Rate (exact same Y as Box 3)
    ctx.textAlign = "right";
    ctx.fillStyle = "#334155";
    ctx.font = `700 32px ${fontFamily}`;
    ctx.fillText("Win Rate", rightX, row1Y);

    ctx.fillStyle = "#0F172A";
    ctx.font = `900 72px ${fontFamily}`;
    ctx.fillText(`${metrics.winRate}%`, rightX, row1Y + 66);

    // Box 6: Trades count (exact same Y as Box 5)
    ctx.fillStyle = "#475569";
    ctx.font = `700 30px ${fontFamily}`;
    ctx.fillText("Trades", rightX, row2Y);

    ctx.fillStyle = "#0F172A";
    ctx.font = `900 58px ${fontFamily}`;
    ctx.fillText(`${metrics.totalTrades}`, rightX, row2Y + 58);
    ctx.restore();

    // 8. Bottom Emerald CTA Pill: tradinglekha.com
    const ctaW = 590;
    const ctaH = 112;
    const ctaX = (W - ctaW) / 2;
    const ctaY = 1690;
    ctx.save();
    ctx.shadowColor = "rgba(22, 163, 74, 0.25)";
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 10;
    ctx.fillStyle = "#16A34A";
    ctx.beginPath();
    ctx.roundRect(ctaX, ctaY, ctaW, ctaH, 56);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = `800 44px ${fontFamily}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("tradinglekha.com", W / 2, ctaY + ctaH / 2 + 1);
    ctx.restore();

    return new Promise<Blob | null>((resolve) => {
      canvas.toBlob((blob) => resolve(blob), "image/png");
    });
  }, [config.timeline, currency, fullName, username, metrics]);

  useEffect(() => {
    if (!shareModalOpen) return;
    let active = true;
    let objectUrl: string | null = null;
    setGeneratingShot(true);
    shareBlobRef.current = null;
    generatePersonaScreenshotBlob()
      .then((blob) => {
        if (!active || !blob) return;
        shareBlobRef.current = blob;
        objectUrl = URL.createObjectURL(blob);
        setSharePreviewUrl(objectUrl);
      })
      .finally(() => {
        if (active) setGeneratingShot(false);
      });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [shareModalOpen, generatePersonaScreenshotBlob]);

  const handleDownloadScreenshot = async () => {
    const blob = await generatePersonaScreenshotBlob();
    if (!blob) {
      toast.error("Could not generate screenshot");
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tradinglekha-${username}-persona.png`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Persona screenshot downloaded!");
  };

  const handleCopyScreenshot = async () => {
    const blob = await generatePersonaScreenshotBlob();
    if (!blob) return;
    try {
      if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
        toast.success("Screenshot copied! Paste directly into your post.");
        return;
      }
    } catch {}
    await handleDownloadScreenshot();
  };

  const handleShareToPlatform = async (
    platform: "x" | "whatsapp" | "linkedin" | "telegram" | "copy" | "native"
  ) => {
    const shareUrl = getShareUrl();
    const caption = buildShareMetadataText();

    if (platform === "copy") {
      try {
        await navigator.clipboard.writeText(caption);
        toast.success("Share caption & link copied!");
      } catch {
        toast.error("Could not copy caption");
      }
      return;
    }

    const blob = shareBlobRef.current || (await generatePersonaScreenshotBlob());
    const imageFile = blob
      ? new File([blob], `tradinglekha-${username}-persona.png`, { type: "image/png" })
      : null;

    // 1. Native Web Share API with attached PNG image + metadata + site URL (mobile & supported desktop browsers)
    if (
      imageFile &&
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function" &&
      navigator.canShare?.({ files: [imageFile] })
    ) {
      try {
        await navigator.share({
          files: [imageFile],
          title: `${fullName || `@${username}`} · TradingLekha Persona`,
          text: caption,
          url: shareUrl,
        });
        return;
      } catch (err: any) {
        if (err?.name === "AbortError") return; // User dismissed native share sheet
      }
    } else if (platform === "native" && typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: `${fullName || `@${username}`} · TradingLekha Persona`,
          text: caption,
          url: shareUrl,
        });
        return;
      } catch (err: any) {
        if (err?.name === "AbortError") return;
      }
    }

    // 2. Desktop / non-file-share fallback: copy PNG image to clipboard so user can paste directly, then open platform URL
    if (blob && typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
      try {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
        toast.success("Card image copied! Paste (Ctrl+V) to attach it with your link.");
      } catch {}
    }

    if (platform === "native") return;

    const encoded = encodeURIComponent(caption);
    const urlEncoded = encodeURIComponent(shareUrl);
    let targetUrl = "";
    if (platform === "x") {
      targetUrl = `https://twitter.com/intent/tweet?text=${encoded}`;
    } else if (platform === "whatsapp") {
      targetUrl = `https://wa.me/?text=${encoded}`;
    } else if (platform === "linkedin") {
      targetUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${urlEncoded}`;
    } else if (platform === "telegram") {
      targetUrl = `https://t.me/share/url?url=${urlEncoded}&text=${encoded}`;
    }
    if (targetUrl) {
      window.open(targetUrl, "_blank", "noopener,noreferrer");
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
      valueDisplay = `${liveDisciplineScore}/100`;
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
        className={`group relative rounded-2xl border p-2.5 sm:p-4 transition-all select-none ${
          idx === 0 ? "lg:col-span-2" : ""
        } ${
          editing
            ? "cursor-grab active:cursor-grabbing"
            : "cursor-pointer hover:-translate-y-0.5"
        } ${
          !visible && editing ? "opacity-45" : "opacity-100"
        } ${
          isDark
            ? isSelected
              ? "bg-[#19191f] border-emerald-500/60 shadow-md"
              : "bg-[#121216] border-white/10 hover:border-white/25"
            : isSelected
            ? "bg-white border-emerald-500/60 shadow-sm"
            : "bg-white border-slate-200 hover:border-slate-300 shadow-2xs"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-1 min-w-0">
          <span
            className={`text-[10px] uppercase font-bold tracking-wider flex items-center gap-1 min-w-0 ${
              isDark ? "text-zinc-400" : "text-slate-500"
            }`}
          >
            <span className="shrink-0">{icon}</span>
            <span className="truncate">{label}</span>
          </span>

          {editing && (
            <div className="flex items-center gap-0.5 shrink-0">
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

        <div className={`text-base sm:text-xl font-extrabold font-mono mt-1 sm:mt-1.5 tabular-nums truncate ${valueColor}`}>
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
      className={`${embedded ? "relative rounded-3xl" : "min-h-screen relative"} overflow-hidden flex flex-col transition-colors duration-300 ${
        isDark ? "dark bg-[#09090b] text-zinc-100" : "bg-[#f8fafc] text-slate-900"
      }`}
    >
      <div ref={grainientWrapRef} className={`${embedded ? "absolute" : "fixed"} inset-0 z-0`}>
        <Grainient
          key={`${isDark ? "dark" : "light"}-${activeGrainient.id}`}
          colors={isDark ? activeGrainient.dark : activeGrainient.light}
          angle={55}
          flow={0.8}
          silk={0.35}
          grainAmount={0.08}
          type="linear"
          bands={1}
          softness={1}
          scale={1}
          speed={1}
          grainSize={1.2}
          grainAnimated
          contrast={1}
          saturation={1}
          variation={0}
          interactive
          stir={1}
          clickSwirl
          intro
          lightMode={false}
          dpr={undefined}
          style={{ width: "100%", height: "100%" }}
        />
      </div>

      <div className={`relative z-10 w-full max-w-5xl mx-auto ${embedded ? "px-2.5 sm:px-5 py-2 sm:py-3" : "px-3 sm:px-6 py-2 sm:py-4"} flex-1 flex flex-col`}>
        {/* Top Navigation & Controls */}
        <div className={`flex flex-nowrap items-center ${embedded ? "justify-end" : "justify-between"} gap-1.5 sm:gap-3 ${embedded ? "mb-2" : "mb-2 sm:mb-3"}`}>
          {!embedded && (
            <Link href="/" className="flex items-center gap-2 opacity-95 hover:opacity-100 scale-[1.2] sm:scale-[1.15] origin-left ml-1.5 sm:ml-1 shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={isDark ? "/images/logo1.png?v=20261206" : "/images/logo.png?v=20261206"}
                alt="TradingLekha"
                className="h-11 sm:h-10 md:h-11 w-auto object-contain"
              />
            </Link>
          )}

          <div className="flex items-center gap-1.5 sm:gap-2 flex-nowrap shrink-0">
            {/* Light / Dark Mode Toggle */}
            <button
              type="button"
              onClick={() => setColorMode((m) => (m === "dark" ? "light" : "dark"))}
              title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
              className={`inline-flex items-center justify-center gap-1.5 p-2 sm:px-3 sm:py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                isDark
                  ? "border-white/15 bg-white/5 text-zinc-200 hover:bg-white/10"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100 shadow-2xs"
              }`}
            >
              {isDark ? <Sun size={14} className="sm:w-[13px] sm:h-[13px]" /> : <Moon size={14} className="sm:w-[13px] sm:h-[13px]" />}
              <span className="hidden sm:inline">{isDark ? "Light" : "Dark"}</span>
            </button>

            {/* Share */}
            <button
              type="button"
              onClick={() => setShareModalOpen(true)}
              title="Share Persona"
              className={`inline-flex items-center justify-center gap-1.5 p-2 sm:px-3 sm:py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                isDark
                  ? "border-white/15 bg-white/5 text-zinc-200 hover:bg-white/10"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100 shadow-2xs"
              }`}
            >
              <Share2 size={14} className="sm:w-[13px] sm:h-[13px]" />
              <span className="hidden sm:inline">Share</span>
            </button>

            {isOwner ? (
              <>
                {!embedded && (
                  <Link
                    href="/dashboard?welcome=1"
                    title="Dashboard"
                    className={`inline-flex items-center justify-center gap-1.5 p-2 sm:px-3 sm:py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                      isDark
                        ? "border-white/15 text-zinc-200 hover:bg-white/10"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100 shadow-2xs"
                    }`}
                  >
                    <LayoutDashboard size={14} className="sm:hidden" />
                    <span className="hidden sm:inline">Dashboard</span>
                  </Link>
                )}
                {!editing ? (
                  <button
                    type="button"
                    onClick={() => setEditing(true)}
                    title="Edit Persona"
                    className="inline-flex items-center justify-center gap-1.5 p-2 sm:px-3.5 sm:py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                  >
                    <Edit3 size={14} className="sm:w-[13px] sm:h-[13px]" />
                    <span className="hidden sm:inline">Edit Persona</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleCancelEdit}
                      title="Cancel"
                      className={`inline-flex items-center justify-center gap-1 p-2 sm:px-3 sm:py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                        isDark
                          ? "border-white/15 text-zinc-300 hover:bg-white/10"
                          : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <X size={14} className="sm:w-[13px] sm:h-[13px]" />
                      <span className="hidden sm:inline">Cancel</span>
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleSave}
                      title={saving ? "Saving..." : "Save Changes"}
                      className="inline-flex items-center justify-center gap-1.5 p-2 sm:px-3.5 sm:py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-60 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                    >
                      <Save size={14} className="sm:w-[13px] sm:h-[13px]" />
                      <span className="hidden sm:inline">{saving ? "Saving..." : "Save Changes"}</span>
                    </button>
                  </div>
                )}
              </>
            ) : (
              <Link
                href="/auth/signup"
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 sm:px-3.5 sm:py-1.5 rounded-xl text-[11px] sm:text-xs font-bold border transition-colors ${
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
              {/* Background Grainient Color Swatches */}
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`text-[11px] font-bold uppercase tracking-wider ${isDark ? "text-zinc-400" : "text-slate-500"}`}>
                  Background Color:
                </span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {GRAINIENT_PRESETS.map((preset) => {
                    const active = activeGrainient.id === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        title={preset.label}
                        onClick={() => setConfig((p) => ({ ...p, cardColor: preset.id }))}
                        className={`w-6 h-6 rounded-full border-2 transition-transform cursor-pointer ${
                          active ? "scale-110 ring-2 ring-emerald-500 ring-offset-1" : "hover:scale-105"
                        } ${isDark ? "border-white/25" : "border-slate-300"}`}
                        style={{ backgroundColor: preset.swatch }}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Trading Account Selector (defaults to most-traded main account) */}
              {accounts.length > 0 && (
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`text-[11px] font-bold uppercase tracking-wider ${isDark ? "text-zinc-400" : "text-slate-500"}`}>
                    Account:
                  </span>
                  <select
                    value={activeAccountId || "ALL"}
                    onChange={(e) =>
                      setConfig((p) => ({
                        ...p,
                        selectedAccountId: e.target.value,
                      }))
                    }
                    className={`max-w-full min-w-0 px-2.5 py-1 rounded-xl text-xs font-semibold border outline-none cursor-pointer ${
                      isDark
                        ? "bg-zinc-950 border-white/15 text-zinc-100"
                        : "bg-white border-slate-200 text-slate-800"
                    }`}
                  >
                    {accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.name} ({acc.tradeCount} trades)
                      </option>
                    ))}
                    {accounts.length > 1 && <option value="ALL">All Accounts Combined</option>}
                  </select>
                </div>
              )}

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
          </div>
        )}

        {/* Compact Owner Quick Switcher: Account + Period / Specific Date */}
        {isOwner && !editing && (
          <div className="w-full max-w-[468px] mx-auto flex flex-wrap items-center justify-center gap-2 pb-2">
            {accounts.length > 0 && (
              <div className="relative inline-flex items-center">
                <select
                  value={activeAccountId || "ALL"}
                  onChange={(e) =>
                    setConfig((p) => ({
                      ...p,
                      selectedAccountId: e.target.value,
                    }))
                  }
                  aria-label="Select trading account"
                  className={`appearance-none pl-3.5 pr-8 py-2 rounded-xl text-xs font-bold border outline-none cursor-pointer backdrop-blur-md transition-colors shadow-xs ${
                    isDark
                      ? "bg-zinc-950/85 border-white/15 text-zinc-100 hover:border-white/30 focus:border-emerald-500"
                      : "bg-white/95 border-slate-200/90 text-slate-800 hover:border-slate-300 focus:border-emerald-500"
                  }`}
                >
                  {accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name} ({acc.tradeCount})
                    </option>
                  ))}
                  {accounts.length > 1 && <option value="ALL">All Accounts</option>}
                </select>
                <ChevronDown
                  size={14}
                  className={`pointer-events-none absolute right-2.5 ${
                    isDark ? "text-zinc-400" : "text-slate-500"
                  }`}
                />
              </div>
            )}

            <div className="relative inline-flex items-center">
              <select
                value={config.timeline?.mode || "ALL"}
                onChange={(e) => {
                  const nextMode = e.target.value as TimelineMode;
                  const today = new Date();
                  const todayYmd = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
                  const thisMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
                  setConfig((p) => ({
                    ...p,
                    timeline: {
                      ...(p.timeline || {}),
                      mode: nextMode,
                      ...(nextMode === "CUSTOM" && !p.timeline?.startDate
                        ? { startDate: todayYmd, endDate: todayYmd }
                        : {}),
                      ...(nextMode === "SPECIFIC_MONTH" && !p.timeline?.month
                        ? { month: thisMonth }
                        : {}),
                    },
                  }));
                }}
                aria-label="Select period"
                className={`appearance-none pl-3.5 pr-8 py-2 rounded-xl text-xs font-bold border outline-none cursor-pointer backdrop-blur-md transition-colors shadow-xs ${
                  isDark
                    ? "bg-zinc-950/85 border-white/15 text-zinc-100 hover:border-white/30 focus:border-emerald-500"
                    : "bg-white/95 border-slate-200/90 text-slate-800 hover:border-slate-300 focus:border-emerald-500"
                }`}
              >
                <option value="TODAY">Today</option>
                <option value="WEEK">This Week</option>
                <option value="MONTH">This Month</option>
                <option value="30D">30 Days</option>
                <option value="90D">90 Days</option>
                <option value="ALL">All Time</option>
                <option value="SPECIFIC_MONTH">Pick Month</option>
                <option value="CUSTOM">Pick Date</option>
              </select>
              <ChevronDown
                size={14}
                className={`pointer-events-none absolute right-2.5 ${
                  isDark ? "text-zinc-400" : "text-slate-500"
                }`}
              />
            </div>

            {config.timeline?.mode === "SPECIFIC_MONTH" && (
              <input
                type="month"
                value={config.timeline?.month || ""}
                onChange={(e) =>
                  setConfig((p) => ({
                    ...p,
                    timeline: { mode: "SPECIFIC_MONTH", month: e.target.value },
                  }))
                }
                aria-label="Choose month"
                className={`px-3 py-2 rounded-xl text-xs font-bold border outline-none backdrop-blur-md shadow-xs transition-colors ${
                  isDark
                    ? "bg-zinc-950/85 border-white/15 text-zinc-100 focus:border-emerald-500 [color-scheme:dark]"
                    : "bg-white/95 border-slate-200/90 text-slate-800 focus:border-emerald-500"
                }`}
              />
            )}

            {config.timeline?.mode === "CUSTOM" && (
              <input
                type="date"
                value={config.timeline?.startDate || ""}
                onChange={(e) =>
                  setConfig((p) => ({
                    ...p,
                    timeline: {
                      mode: "CUSTOM",
                      startDate: e.target.value,
                      endDate: e.target.value,
                    },
                  }))
                }
                aria-label="Choose specific date"
                className={`px-3 py-2 rounded-xl text-xs font-bold border outline-none backdrop-blur-md shadow-xs transition-colors ${
                  isDark
                    ? "bg-zinc-950/85 border-white/15 text-zinc-100 focus:border-emerald-500 [color-scheme:dark]"
                    : "bg-white/95 border-slate-200/90 text-slate-800 focus:border-emerald-500"
                }`}
              />
            )}
          </div>
        )}

        {/* Main @aicanvas Glassmorphic Persona Card */}
        <div className="flex-1 flex flex-col items-center justify-center py-0.5 sm:py-1">
          <div
            ref={cardRef}
            className={`relative isolate ${
              !editing
                ? "w-full max-w-[420px] sm:max-w-[468px]"
                : forceMobile
                ? "w-full max-w-[440px]"
                : "w-full max-w-[440px] lg:max-w-[880px]"
            } rounded-[28px] overflow-hidden transition-colors duration-300 ${
              isDark ? "dark text-zinc-100" : "text-slate-950"
            }`}
            style={{
              background: isDark ? "#121215" : "#ffffff",
              border: isDark
                ? "1px solid rgba(255, 255, 255, 0.10)"
                : "1px solid rgba(15, 23, 42, 0.08)",
              boxShadow: isDark
                ? "0 20px 60px rgba(0, 0, 0, 0.55)"
                : "0 20px 50px rgba(15, 23, 42, 0.14)",
            }}
          >
            {/* Card Top Bar (hidden in trophy view mode because logo is integrated in the card hero) */}
            {editing && (
              <div
                className="relative z-10 flex items-center justify-center px-4 h-11 overflow-visible"
                style={{
                  borderBottom: isDark
                    ? "1px solid rgba(255, 255, 255, 0.07)"
                    : "1px solid rgba(15, 23, 42, 0.07)",
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={isDark ? "/images/logo1.png?v=20261206" : "/images/logo.png?v=20261206"}
                  alt="TradingLekha"
                  className="h-14 sm:h-[60px] w-auto object-contain pointer-events-none select-none shrink-0"
                />

                {activeAccount && (
                  <span
                    className={`absolute right-3.5 text-[10px] font-mono truncate max-w-[110px] ${
                      isDark ? "text-zinc-500" : "text-slate-400"
                    }`}
                  >
                    {activeAccount.name}
                  </span>
                )}
              </div>
            )}

            {/* Card Body: Exact Trophy P&L Card Format (matches share card 1:1) */}
            {!editing ? (
              (() => {
                const mode = config.timeline?.mode || "ALL";
                const heroLine1 = getPersonaHeroTitle(config.timeline);
                const currSym = currency === "INR" ? "₹" : "$";
                const fmtFullPnl = (val: number) => {
                  const abs = Math.abs(Math.round(val));
                  const num = abs.toLocaleString(currency === "INR" ? "en-IN" : "en-US");
                  const sign = val > 0 ? "+" : val < 0 ? "-" : "";
                  return `${sign}${currSym}${num}`;
                };
                const displayName = (fullName || username || "TRADER").trim().toUpperCase();
                const dateLabel = getPersonaPillDate(config.timeline);
                const isProfit = metrics.netPnl >= 0;

                return (
                  <motion.div
                    key={`${activeAccountId}-${mode}-${metrics.totalTrades}`}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                    className="relative w-full bg-[#F4F5F7] text-[#0B0F17] overflow-hidden select-none flex flex-col items-center pt-5 sm:pt-7"
                  >
                    {/* Top Enlarged Logo */}
                    <div className="w-full px-6 flex justify-center mb-1">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/images/logo.png?v=20261207"
                        alt="TradingLekha"
                        className="h-12 sm:h-14 w-auto object-contain select-none pointer-events-none"
                      />
                    </div>

                    {/* Bold Hero Title */}
                    <div className="text-center leading-[0.96] tracking-tight px-4 mt-1">
                      <div className="text-[34px] sm:text-[42px] font-black text-[#0B0F17]">
                        {heroLine1}
                      </div>
                      <div className="text-[34px] sm:text-[42px] font-black text-[#0B0F17]">
                        P&amp;L CARD
                      </div>
                    </div>

                    {/* Auto-sized Dark Name • Date Pill (never clips!) + @username below */}
                    <div className="mt-3 px-4 w-full flex flex-col items-center gap-1.5">
                      <div className="max-w-full px-4 py-1.5 rounded-lg bg-[#1F2329] text-white text-[11px] sm:text-xs font-bold tracking-wider uppercase whitespace-nowrap truncate">
                        {displayName} • {dateLabel}
                      </div>
                      <div className="text-xs sm:text-[13px] font-mono font-bold text-slate-600">
                        @{username}
                      </div>
                    </div>

                    {/* Dead-center Transparent TL Trophy + Exact Box-Aligned Left/Right Metrics */}
                    <div className="relative w-full mt-4 sm:mt-5 flex items-center justify-center z-10">
                      {/* Left Column: Box 3 (Net P&L) & Box 5 (Best Trade) */}
                      <div className="absolute left-3.5 sm:left-5 top-[56%] -translate-y-1/2 text-left flex flex-col gap-5 sm:gap-6 z-20">
                        <div className="space-y-0.5">
                          <div className="text-[11px] sm:text-xs font-bold text-slate-600 leading-none">
                            Net P&amp;L
                          </div>
                          <div
                            className={`text-xl sm:text-[26px] font-black leading-tight tabular-nums tracking-tight whitespace-nowrap ${
                              isProfit ? "text-[#16A34A]" : "text-rose-600"
                            }`}
                          >
                            {fmtFullPnl(metrics.netPnl)}
                          </div>
                        </div>
                        <div className="space-y-0.5">
                          <div className="text-[11px] sm:text-xs font-bold text-slate-600 leading-none">
                            Best Trade
                          </div>
                          <div className="text-base sm:text-xl font-black text-slate-900 leading-tight tabular-nums whitespace-nowrap">
                            {fmtFullPnl(metrics.bestTrade)}
                          </div>
                        </div>
                      </div>

                      {/* Transparent TL Trophy Cutout - ALWAYS 100% dead center */}
                      <div className="relative mx-auto flex flex-col items-center justify-center shrink-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src="/images/persona-trophy.png?v=cutout"
                          alt="Trading Award Trophy"
                          className="h-[clamp(245px,39vh,360px)] w-auto object-contain select-none pointer-events-none relative z-10 drop-shadow-[0_14px_22px_rgba(15,23,42,0.18)]"
                        />
                        <div
                          aria-hidden="true"
                          className="-mt-3 w-28 h-3.5 rounded-full bg-slate-900/20 blur-[6px]"
                        />
                      </div>

                      {/* Right Column: Box 4 (Win Rate) & Box 6 (Trades) - exact same vertical rows as Left */}
                      <div className="absolute right-3.5 sm:right-5 top-[56%] -translate-y-1/2 text-right flex flex-col gap-5 sm:gap-6 z-20">
                        <div className="space-y-0.5">
                          <div className="text-[11px] sm:text-xs font-bold text-slate-600 leading-none">
                            Win Rate
                          </div>
                          <div className="text-xl sm:text-[26px] font-black text-slate-950 leading-tight tabular-nums tracking-tight whitespace-nowrap">
                            {metrics.winRate}%
                          </div>
                        </div>
                        <div className="space-y-0.5">
                          <div className="text-[11px] sm:text-xs font-bold text-slate-600 leading-none">
                            Trades
                          </div>
                          <div className="text-base sm:text-xl font-black text-slate-900 leading-tight tabular-nums whitespace-nowrap">
                            {metrics.totalTrades}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Diagonal White Footer Sweep + Green CTA Pill */}
                    <div className="relative w-full -mt-5 pt-10 pb-7 bg-white flex flex-col items-center">
                      <div
                        aria-hidden="true"
                        className="absolute -top-6 left-0 right-0 h-12 bg-white"
                        style={{ clipPath: "polygon(0 65%, 100% 0, 100% 100%, 0% 100%)" }}
                      />
                      <a
                        href="https://tradinglekha.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="relative z-10 px-9 py-2.5 rounded-full bg-[#16A34A] hover:bg-[#15803D] text-white text-sm sm:text-base font-extrabold tracking-tight shadow-md shadow-emerald-600/20 transition-colors"
                      >
                        tradinglekha.com
                      </a>
                    </div>
                  </motion.div>
                );
              })()
            ) : (
            <div className={`relative z-10 p-3.5 sm:p-7 flex flex-col ${forceMobile ? "" : "lg:grid lg:grid-cols-12 lg:gap-7"} gap-3 sm:gap-5 items-stretch min-w-0`}>
              {/* LEFT / TOP: Avatar, Name, Handle, Bio, Socials */}
              <div className="lg:col-span-5 flex flex-col justify-between space-y-2.5 sm:space-y-4 min-w-0">
                <div className="space-y-2.5 sm:space-y-4">
                  {/* Avatar + (Mobile View Mode: Name & Handle beside Avatar) */}
                  <div className={`flex items-center sm:items-end justify-between gap-3 ${!editing ? "flex-row" : ""}`}>
                    <div className="relative group shrink-0">
                      <div
                        className={`${editing ? "w-16 h-16 sm:w-24 sm:h-24" : "w-14 h-14 sm:w-24 sm:h-24"} rounded-full p-[3px] ${
                          isVerifiedTrader
                            ? "bg-gradient-to-tr from-emerald-500 via-sky-500 to-violet-500"
                            : isDark
                            ? "bg-white/20"
                            : "bg-slate-200"
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={
                            avatarUrl ||
                            `https://api.dicebear.com/7.x/notionists/svg?seed=${username}&backgroundColor=transparent`
                          }
                          alt={fullName || `@${username}`}
                          onClick={() => editing && setShowAvatarPicker((s) => !s)}
                          className={`w-full h-full rounded-full object-cover ${
                            isDark ? "bg-zinc-900" : "bg-white"
                          } ${editing ? "cursor-pointer hover:opacity-90" : ""}`}
                        />
                      </div>
                      {editing && (
                        <button
                          type="button"
                          onClick={() => setShowAvatarPicker((s) => !s)}
                          className="absolute -bottom-1 -right-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-bold shadow cursor-pointer"
                        >
                          <Camera size={10} />
                          <span>Edit</span>
                        </button>
                      )}
                    </div>

                    {/* Mobile-only compact Name & @handle beside Avatar in view mode */}
                    {!editing && (
                      <div className="sm:hidden min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h1 className="text-lg font-bold tracking-tight truncate">
                            {fullName || `@${username}`}
                          </h1>
                          {isVerifiedTrader && (
                            <span className="inline-flex items-center gap-0.5 text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 shrink-0">
                              <ShieldCheck size={10} />
                              <span>Verified</span>
                            </span>
                          )}
                        </div>
                        <div className={`text-[11px] font-mono truncate ${isDark ? "text-zinc-400" : "text-slate-500"}`}>
                          @{username} · {isDemo && !isOwner ? "PRO DEMO" : subPlan.toUpperCase()}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Inline Avatar Picker */}
                  {editing && showAvatarPicker && (
                    <div
                      className={`w-full rounded-2xl border p-3 text-left space-y-2.5 ${
                        isDark
                          ? "bg-[#121216] border-white/15"
                          : "bg-white border-slate-200 shadow-sm"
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

                  {/* Name, @handle, Bio */}
                  <div className="space-y-1.5">
                    {editing ? (
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Your Display Name"
                        className={`w-full text-lg font-bold px-2.5 py-1 rounded-xl border outline-none ${
                          isDark
                            ? "bg-[#121216] border-white/15 text-white"
                            : "bg-white border-slate-200 text-slate-900"
                        }`}
                      />
                    ) : (
                      <div className="hidden sm:flex items-center gap-2 flex-wrap">
                        <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
                          {fullName || `@${username}`}
                        </h1>
                        {isVerifiedTrader && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">
                            <ShieldCheck size={11} />
                            <span>Verified</span>
                          </span>
                        )}
                      </div>
                    )}

                    <div className={`${!editing ? "hidden sm:block" : ""} text-xs font-mono ${isDark ? "text-zinc-400" : "text-slate-500"}`}>
                      @{username} · {isDemo && !isOwner ? "PRO DEMO" : subPlan.toUpperCase()}
                    </div>

                    {editing ? (
                      <div className="space-y-1.5 pt-1.5">
                        <label className={`text-[10px] font-bold uppercase tracking-wider ${isDark ? "text-zinc-400" : "text-slate-500"}`}>
                          Tagline
                        </label>
                        <input
                          type="text"
                          maxLength={80}
                          value={config.headline}
                          onChange={(e) => setConfig((p) => ({ ...p, headline: e.target.value }))}
                          placeholder="e.g. Systematic Index & Gold Trader"
                          className={`w-full text-xs font-semibold px-2.5 py-2 rounded-xl border outline-none ${
                            isDark
                              ? "bg-[#121216] border-white/15 text-white"
                              : "bg-white border-slate-200 text-slate-900"
                          }`}
                        />
                      </div>
                    ) : (
                      <p className={`text-xs sm:text-sm leading-snug pt-0.5 ${isDark ? "text-zinc-400" : "text-slate-600"}`}>
                        {config.headline || ""}
                      </p>
                    )}

                    {/* Inline Simplified Timeline Editor */}
                    {editing && (
                      <div
                        className={`rounded-xl border p-2.5 flex flex-wrap items-center gap-1.5 mt-2 ${
                          isDark ? "bg-[#121216] border-white/10" : "bg-white border-slate-200"
                        }`}
                      >
                        <span className="text-[10px] font-bold uppercase tracking-wider opacity-70 mr-1">
                          Period:
                        </span>
                        {(
                          [
                            { id: "TODAY", label: "Today" },
                            { id: "WEEK", label: "This Week" },
                            { id: "MONTH", label: "This Month" },
                            { id: "30D", label: "30 Days" },
                            { id: "90D", label: "90 Days" },
                            { id: "ALL", label: "All Time" },
                            { id: "SPECIFIC_MONTH", label: "Pick Month" },
                            { id: "CUSTOM", label: "Custom" },
                          ] as Array<{ id: TimelineMode; label: string }>
                        ).map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() =>
                              setConfig((p) => ({
                                ...p,
                                timeline: {
                                  ...(p.timeline || {}),
                                  mode: item.id,
                                  ...(item.id === "SPECIFIC_MONTH" && !p.timeline?.month
                                    ? {
                                        month: `${new Date().getFullYear()}-${String(
                                          new Date().getMonth() + 1
                                        ).padStart(2, "0")}`,
                                      }
                                    : {}),
                                },
                              }))
                            }
                            className={`px-2 py-0.5 rounded-lg text-[10px] font-bold cursor-pointer ${
                              (config.timeline?.mode || "ALL") === item.id
                                ? "bg-emerald-500 text-white"
                                : isDark
                                ? "bg-white/5 text-zinc-300 hover:bg-white/10"
                                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                            }`}
                          >
                            {item.label}
                          </button>
                        ))}
                        {config.timeline?.mode === "SPECIFIC_MONTH" && (
                          <div className="flex items-center gap-1.5 w-full pt-1">
                            <input
                              type="month"
                              value={config.timeline?.month || ""}
                              onChange={(e) =>
                                setConfig((p) => ({
                                  ...p,
                                  timeline: {
                                    mode: "SPECIFIC_MONTH",
                                    month: e.target.value,
                                  },
                                }))
                              }
                              className={`flex-1 min-w-0 px-2 py-1 rounded-lg border text-[11px] outline-none ${
                                isDark
                                  ? "bg-zinc-950 border-white/15 text-zinc-100"
                                  : "bg-slate-50 border-slate-200 text-slate-900"
                              }`}
                            />
                          </div>
                        )}
                        {config.timeline?.mode === "CUSTOM" && (
                          <div className="flex items-center gap-1.5 flex-wrap w-full pt-1">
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
                              className={`flex-1 min-w-0 px-2 py-1 rounded-lg border text-[11px] outline-none ${
                                isDark
                                  ? "bg-zinc-950 border-white/15 text-zinc-100"
                                  : "bg-slate-50 border-slate-200 text-slate-900"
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
                              className={`flex-1 min-w-0 px-2 py-1 rounded-lg border text-[11px] outline-none ${
                                isDark
                                  ? "bg-zinc-950 border-white/15 text-zinc-100"
                                  : "bg-slate-50 border-slate-200 text-slate-900"
                              }`}
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Desktop Social Links (Bottom Left) */}
                <div className={`${forceMobile ? "hidden" : "hidden lg:block"} pt-2`}>
                  {!editing ? (
                    (() => {
                      const activeSocials = orderedSocials
                        .map((key) => ({ key, raw: config.socials?.[key] || "" }))
                        .filter((s) => s.raw.trim().length > 0);
                      if (activeSocials.length === 0) return null;
                      return (
                        <div className="flex items-center gap-2 flex-wrap">
                          {activeSocials.map((s) => (
                            <a
                              key={s.key}
                              href={normalizeSocialUrl(s.key, s.raw)}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={SOCIAL_META[s.key].short}
                              className={`inline-flex items-center justify-center p-2 rounded-xl border transition-colors ${
                                isDark
                                  ? "bg-[#121216] border-white/10 text-zinc-300 hover:text-white hover:border-white/25"
                                  : "bg-white border-slate-200 text-slate-600 hover:text-slate-950"
                              }`}
                            >
                              <SocialIcon platform={s.key} />
                            </a>
                          ))}
                        </div>
                      );
                    })()
                  ) : null}
                </div>
              </div>

              {/* RIGHT / MIDDLE: Opaque Stat Tiles */}
              <div className={forceMobile ? "flex flex-col justify-center" : "lg:col-span-7 flex flex-col justify-center"}>
                <div className={`grid grid-cols-2 ${forceMobile ? "" : "sm:grid-cols-3 lg:grid-cols-2"} gap-2 sm:gap-3`}>
                  {orderedStats.map((key, idx) => renderStatCard(key, idx))}
                </div>
              </div>

              {/* Trading Edge, Risk Rules & Social Links removed — keep Persona card clean & focused */}
            </div>
            )}
          </div>

          <div className={`mt-4 text-[11px] font-mono ${isDark ? "text-zinc-500" : "text-slate-400"}`}>
            {currentHost}/@{username} · TradingLekha Persona
          </div>
        </div>
      </div>

      {/* Share Persona Window / Mobile Bottom Sheet (Portaled to document.body for full-page viewport) */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {shareModalOpen && (
              <motion.div
                key="persona-share-backdrop"
                data-lenis-prevent="true"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22, ease: "easeOut" }}
                className="fixed inset-0 z-[10050] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/65 backdrop-blur-sm overscroll-contain"
                onClick={() => setShareModalOpen(false)}
              >
                <motion.div
                  key="persona-share-sheet"
                  initial={{ y: "100%", opacity: 0.6 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: "100%", opacity: 0 }}
                  transition={{ type: "spring", stiffness: 320, damping: 32, mass: 0.85 }}
                  onClick={(e) => e.stopPropagation()}
                  data-lenis-prevent="true"
                  className={`w-full max-w-xl max-h-[88dvh] flex flex-col rounded-t-3xl sm:rounded-3xl border shadow-2xl overflow-hidden ${
                    isDark
                      ? "bg-zinc-950 border-white/15 text-white"
                      : "bg-white border-slate-200 text-slate-900"
                  }`}
                >
            <div className="w-10 h-1 rounded-full bg-zinc-400/40 mx-auto mt-2.5 sm:hidden shrink-0" />
            <div
              className={`shrink-0 flex items-center justify-between px-4 sm:px-6 py-2.5 sm:py-4 border-b ${
                isDark ? "border-white/10" : "border-slate-200"
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-orange-500/10 text-orange-500 flex items-center justify-center shrink-0">
                  <Share2 size={15} className="sm:w-[17px] sm:h-[17px]" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold truncate">Share Persona</h3>
                  <p className={`text-[10px] sm:text-[11px] truncate ${isDark ? "text-zinc-400" : "text-slate-500"}`}>
                    Trophy P&amp;L card &amp; live stats
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShareModalOpen(false)}
                className={`p-1.5 rounded-xl cursor-pointer transition-colors shrink-0 ${
                  isDark ? "hover:bg-white/10 text-zinc-400" : "hover:bg-slate-100 text-slate-500"
                }`}
              >
                <X size={18} />
              </button>
            </div>

            <div
              data-lenis-prevent="true"
              className="flex-1 min-h-0 p-3.5 sm:p-6 pb-[calc(env(safe-area-inset-bottom,0px)+14px)] sm:pb-6 space-y-3 sm:space-y-5 overflow-y-auto overscroll-contain"
              style={{ WebkitOverflowScrolling: "touch", touchAction: "pan-y" }}
            >
              {/* Card Screenshot Preview */}
              <div
                className={`rounded-2xl border overflow-hidden p-1.5 sm:p-0 ${
                  isDark ? "border-white/10 bg-zinc-900" : "border-slate-200 bg-slate-50"
                }`}
              >
                {generatingShot || !sharePreviewUrl ? (
                  <div className="h-36 sm:h-52 flex items-center justify-center text-xs text-muted-foreground">
                    Generating persona screenshot...
                  </div>
                ) : (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={sharePreviewUrl}
                    alt="Persona Screenshot Preview"
                    className="max-h-[340px] sm:max-h-[420px] w-auto mx-auto block rounded-xl object-contain"
                  />
                )}
              </div>

              {/* Quick Actions Row on Mobile (Copy Link / Copy Image / Save PNG) */}
              <div className="grid grid-cols-3 sm:hidden gap-1.5">
                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  className={`flex flex-col items-center justify-center gap-1 py-2 px-2 rounded-xl border text-[11px] font-semibold cursor-pointer transition-colors ${
                    isDark
                      ? "border-white/15 bg-white/5 hover:bg-white/10 text-zinc-200"
                      : "border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800"
                  }`}
                >
                  {copied ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                  <span>{copied ? "Copied" : "Copy Link"}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyScreenshot}
                  className={`flex flex-col items-center justify-center gap-1 py-2 px-2 rounded-xl border text-[11px] font-semibold cursor-pointer transition-colors ${
                    isDark
                      ? "border-white/15 bg-white/5 hover:bg-white/10 text-zinc-200"
                      : "border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800"
                  }`}
                >
                  <Copy size={14} />
                  <span>Copy Image</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadScreenshot}
                  className="flex flex-col items-center justify-center gap-1 py-2 px-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-[11px] font-bold cursor-pointer transition-colors"
                >
                  <Download size={14} />
                  <span>Save PNG</span>
                </button>
              </div>

              {/* Social Platform Share Buttons */}
              <div className="space-y-1.5 sm:space-y-2.5">
                {typeof navigator !== "undefined" && typeof navigator.share === "function" && (
                  <button
                    type="button"
                    disabled={generatingShot}
                    onClick={() => handleShareToPlatform("native")}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white text-xs font-bold shadow-xs cursor-pointer transition-colors"
                  >
                    <Share2 size={14} />
                    <span>{generatingShot ? "Preparing Card Image..." : "Share Card Image + Link"}</span>
                  </button>
                )}
                <p className={`text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider ${isDark ? "text-zinc-400" : "text-slate-500"}`}>
                  Share directly to
                </p>
                <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={() => handleShareToPlatform("x")}
                    className={`flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 py-2 sm:py-2.5 px-2 sm:px-3 rounded-xl border text-[10px] sm:text-xs font-semibold cursor-pointer transition-colors ${
                      isDark
                        ? "border-white/15 bg-white/5 hover:bg-white/10 text-white"
                        : "border-slate-200 bg-white hover:bg-slate-50 text-slate-900"
                    }`}
                  >
                    <span className="truncate">X</span>
                    <ExternalLink size={11} className="hidden sm:inline shrink-0" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleShareToPlatform("whatsapp")}
                    className={`flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 py-2 sm:py-2.5 px-2 sm:px-3 rounded-xl border text-[10px] sm:text-xs font-semibold cursor-pointer transition-colors ${
                      isDark
                        ? "border-white/15 bg-white/5 hover:bg-white/10 text-white"
                        : "border-slate-200 bg-white hover:bg-slate-50 text-slate-900"
                    }`}
                  >
                    <span className="truncate">WhatsApp</span>
                    <ExternalLink size={11} className="hidden sm:inline shrink-0" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleShareToPlatform("linkedin")}
                    className={`flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 py-2 sm:py-2.5 px-2 sm:px-3 rounded-xl border text-[10px] sm:text-xs font-semibold cursor-pointer transition-colors ${
                      isDark
                        ? "border-white/15 bg-white/5 hover:bg-white/10 text-white"
                        : "border-slate-200 bg-white hover:bg-slate-50 text-slate-900"
                    }`}
                  >
                    <span className="truncate">LinkedIn</span>
                    <ExternalLink size={11} className="hidden sm:inline shrink-0" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleShareToPlatform("telegram")}
                    className={`flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 py-2 sm:py-2.5 px-2 sm:px-3 rounded-xl border text-[10px] sm:text-xs font-semibold cursor-pointer transition-colors ${
                      isDark
                        ? "border-white/15 bg-white/5 hover:bg-white/10 text-white"
                        : "border-slate-200 bg-white hover:bg-slate-50 text-slate-900"
                    }`}
                  >
                    <span className="truncate">Telegram</span>
                    <ExternalLink size={11} className="hidden sm:inline shrink-0" />
                  </button>
                </div>
                <p className={`hidden sm:block text-[11px] ${isDark ? "text-zinc-400" : "text-slate-500"}`}>
                  Shares as a single rich card message (like Spotify) — the platform automatically attaches your Persona card image and metadata together.
                </p>
              </div>

              {/* Metadata Caption Preview (hidden by default; click to reveal) */}
              <div
                className={`rounded-2xl border text-[11px] sm:text-xs leading-relaxed overflow-hidden ${
                  isDark
                    ? "bg-white/[0.03] border-white/10 text-zinc-300"
                    : "bg-slate-50 border-slate-200 text-slate-700"
                }`}
              >
                <div className="flex items-center justify-between px-3 sm:px-3.5 py-2.5">
                  <button
                    type="button"
                    onClick={() => setShowShareCaption((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-orange-500 cursor-pointer"
                  >
                    <span>Share Caption &amp; Metadata</span>
                    <ChevronDown
                      size={13}
                      className={`transition-transform duration-200 ${showShareCaption ? "rotate-180" : ""}`}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleShareToPlatform("copy")}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-orange-500 hover:underline cursor-pointer"
                  >
                    <Copy size={11} />
                    Copy text
                  </button>
                </div>
                {showShareCaption && (
                  <p className="px-3 sm:px-3.5 pb-3 pt-0.5 whitespace-pre-line border-t border-border/30">
                    {buildShareMetadataText()}
                  </p>
                )}
              </div>

              {/* Desktop Screenshot Actions */}
              <div className="hidden sm:flex flex-wrap items-center gap-2 pt-2 border-t border-border/40">
                <button
                  type="button"
                  onClick={handleCopyScreenshot}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                    isDark
                      ? "border-white/15 bg-white/5 hover:bg-white/10 text-zinc-200"
                      : "border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800"
                  }`}
                >
                  <Copy size={13} />
                  Copy Screenshot
                </button>
                <button
                  type="button"
                  onClick={handleDownloadScreenshot}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                    isDark
                      ? "border-white/15 bg-white/5 hover:bg-white/10 text-zinc-200"
                      : "border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800"
                  }`}
                >
                  <Download size={13} />
                  Download PNG
                </button>
              </div>
                </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}
