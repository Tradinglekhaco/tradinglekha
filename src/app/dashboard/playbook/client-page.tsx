'use client';

import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { createPortal } from "react-dom";
import { SiteConfirmModal } from "@/components/ui/site-confirm-modal";
import { HeadingTooltip } from "@/components/lightswind/tooltip";
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import {
  Plus,
  Search,
  FileText,
  Target,
  RefreshCw,
  CheckCircle2,
  XCircle,
  AlertCircle,
  TrendingUp,
  TrendingDown,
  ShieldAlert,
  ArrowRight,
  Layers,
  Sparkles,
  Edit3,
  Trash2,
  X,
  Sliders,
  DollarSign,
  Calendar,
  Check,
  Camera,
  UploadCloud,
  Image as ImageIcon,
  CheckSquare,
  Crosshair,
  Maximize2,
  LayoutGrid,
  List,
  MoreVertical,
  PauseCircle,
  PlayCircle,
  Archive,
  Eye,
  Zap,
  GitCommitHorizontal,
  Lock,
  Share2,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  HelpCircle,
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  BookmarkCheck,
  BookOpen,
  BarChart3,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Badge } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { toast } from "sonner";
const LogTradeModal = dynamic(
  () => import("@/components/log-trade-modal").then((m) => m.LogTradeModal),
  { ssr: false }
);
import { getAccountName, filterTradesByAccount, getUserProfiles, isAccountReadOnlyForTier } from "@/lib/trade-accounts";
import { addNotification } from "@/lib/notifications";

const getPlaybookStorageKey = (accId: string) => `tradinglekha_playbook_strategies_v2_${accId || "profile_1"}`;
const getMissedTradesStorageKey = (accId: string) => `tradinglekha_missed_trades_${accId || "profile_1"}`;

export type SetupColor = "emerald" | "sky" | "purple" | "amber" | "rose" | "indigo";

export type SetupIconKey =
  | "crosshair"
  | "trending-up"
  | "trending-down"
  | "zap"
  | "target"
  | "layers"
  | "refresh"
  | "git-commit"
  | "sliders"
  | "bar-chart";

const STRATEGY_ICONS: Array<{ key: SetupIconKey; label: string }> = [
  { key: "crosshair", label: "Precision" },
  { key: "trending-up", label: "Breakout" },
  { key: "trending-down", label: "Breakdown" },
  { key: "zap", label: "Scalp / ORB" },
  { key: "target", label: "Target" },
  { key: "layers", label: "VWAP / Gap" },
  { key: "refresh", label: "Reversal" },
  { key: "git-commit", label: "Pullback" },
  { key: "sliders", label: "Range" },
  { key: "bar-chart", label: "Momentum" },
];

export interface PlaybookRuleGroup {
  id: string;
  title: string;
  rules: string[];
}

function renderStrategyIcon(name: string, id?: string, size = 16, iconKey?: SetupIconKey | string) {
  if (iconKey) {
    switch (iconKey) {
      case "trending-up": return <TrendingUp size={size} strokeWidth={1.75} />;
      case "trending-down": return <TrendingDown size={size} strokeWidth={1.75} />;
      case "zap": return <Zap size={size} strokeWidth={1.75} />;
      case "target": return <Target size={size} strokeWidth={1.75} />;
      case "layers": return <Layers size={size} strokeWidth={1.75} />;
      case "refresh": return <RefreshCw size={size} strokeWidth={1.75} />;
      case "git-commit": return <GitCommitHorizontal size={size} strokeWidth={1.75} />;
      case "sliders": return <Sliders size={size} strokeWidth={1.75} />;
      case "bar-chart": return <BarChart3 size={size} strokeWidth={1.75} />;
      case "crosshair": return <Crosshair size={size} strokeWidth={1.75} />;
    }
  }
  const key = `${id || ""} ${name || ""}`.toLowerCase();
  if (key.includes("breakdown") || key.includes("short")) return <TrendingDown size={size} strokeWidth={1.75} />;
  if (key.includes("breakout")) return <TrendingUp size={size} strokeWidth={1.75} />;
  if (key.includes("pullback") || key.includes("retest")) return <GitCommitHorizontal size={size} strokeWidth={1.75} />;
  if (key.includes("reversal") || key.includes("fade")) return <RefreshCw size={size} strokeWidth={1.75} />;
  if (key.includes("scalp") || key.includes("orb") || key.includes("opening")) return <Zap size={size} strokeWidth={1.75} />;
  if (key.includes("gap") || key.includes("vwap")) return <Layers size={size} strokeWidth={1.75} />;
  if (key.includes("range") || key.includes("mean")) return <Sliders size={size} strokeWidth={1.75} />;
  return <Crosshair size={size} strokeWidth={1.75} />;
}

export interface PlaybookStrategy {
  id: string;
  name: string;
  avatarInitial: string;
  avatarColor: SetupColor;
  avatarIcon?: SetupIconKey;
  description: string;
  category: string;
  status: "active" | "paused" | "archived";
  isShared: boolean;
  executedCount: number;
  missedTradesCount: number;
  realizedPnl: number;
  winRate: number;
  profitFactor: number;
  expectancy: number;
  rulesFollowedPct: number;
  avgWin: number;
  avgLoss: number;
  timeframe: string;
  entryPriceMark?: string;
  stopLossMark?: string;
  targetMark?: string;
  riskRewardRatio?: string;
  screenshotUrl?: string;
  ruleGroups: PlaybookRuleGroup[];
  checklist: string[];
  recentTrades: {
    symbol: string;
    side: "Buy" | "Sell";
    pnl: number;
    date: string;
    loss?: boolean;
    rr?: number;
  }[];
  matchingTrades?: any[];
}

export interface MissedTradeRecord {
  id: string;
  setupId: string;
  setupName: string;
  date: string;
  reason: string;
  potentialPnl?: number;
  notes?: string;
}

const COLOR_MAP: Record<SetupColor, {
  bg: string;
  text: string;
  border: string;
  ring: string;
  bar: string;
  label: string;
}> = {
  emerald: {
    bg: "bg-emerald-500/10 dark:bg-emerald-950/40",
    text: "text-emerald-600 dark:text-emerald-400",
    border: "border-emerald-500/30",
    ring: "#10b981",
    bar: "bg-emerald-500",
    label: "Emerald",
  },
  sky: {
    bg: "bg-sky-500/10 dark:bg-sky-950/40",
    text: "text-sky-600 dark:text-sky-400",
    border: "border-sky-500/30",
    ring: "#0ea5e9",
    bar: "bg-sky-500",
    label: "Blue",
  },
  purple: {
    bg: "bg-purple-500/10 dark:bg-purple-950/40",
    text: "text-purple-600 dark:text-purple-400",
    border: "border-purple-500/30",
    ring: "#a855f7",
    bar: "bg-purple-500",
    label: "Purple",
  },
  amber: {
    bg: "bg-amber-500/10 dark:bg-amber-950/40",
    text: "text-amber-600 dark:text-amber-400",
    border: "border-amber-500/30",
    ring: "#f59e0b",
    bar: "bg-amber-500",
    label: "Orange",
  },
  rose: {
    bg: "bg-rose-500/10 dark:bg-rose-950/40",
    text: "text-rose-600 dark:text-rose-400",
    border: "border-rose-500/30",
    ring: "#f43f5e",
    bar: "bg-rose-500",
    label: "Red",
  },
  indigo: {
    bg: "bg-indigo-500/10 dark:bg-indigo-950/40",
    text: "text-indigo-600 dark:text-indigo-400",
    border: "border-indigo-500/30",
    ring: "#6366f1",
    bar: "bg-indigo-500",
    label: "Indigo",
  },
};

const DEFAULT_STRATEGIES: PlaybookStrategy[] = [
  {
    id: "breakout",
    name: "Breakout",
    avatarInitial: "B",
    avatarColor: "emerald",
    description: "Trade confirmed breakouts beyond key support/resistance levels with volume confirmation.",
    category: "Breakout",
    status: "active",
    isShared: false,
    executedCount: 0,
    missedTradesCount: 0,
    realizedPnl: 0,
    winRate: 0,
    profitFactor: 0,
    expectancy: 0,
    rulesFollowedPct: 0,
    avgWin: 0,
    avgLoss: 0,
    timeframe: "15m",
    entryPriceMark: "Break of key level with volume",
    stopLossMark: "Behind breakout candle or support level",
    targetMark: "Minimum 2R target",
    riskRewardRatio: "1 : 2.0",
    ruleGroups: [
      {
        id: "entry",
        title: "Entry criteria",
        rules: [
          "Clear break of key level with volume expansion",
          "Candle close outside the consolidation range",
          "RSI above 55 confirming directional pressure",
        ],
      },
      {
        id: "exit",
        title: "Exit rules",
        rules: [
          "Stop loss behind breakout candle or support level",
          "Target minimum 2R risk-to-reward",
        ],
      },
      {
        id: "risk",
        title: "Risk rules",
        rules: ["Max 1% capital risk per trade"],
      },
    ],
    checklist: [
      "Key level clearly marked before session",
      "Volume expansion confirmed on breakout candle",
      "Stop loss strictly placed before order transmission",
      "Risk strictly clamped to 1.0% equity",
    ],
    recentTrades: [],
  },
  {
    id: "pullback",
    name: "Pullback",
    avatarInitial: "P",
    avatarColor: "sky",
    description: "Enter on retracement to moving average or broken support/resistance level in the direction of the trend.",
    category: "Trend Continuation",
    status: "active",
    isShared: false,
    executedCount: 0,
    missedTradesCount: 0,
    realizedPnl: 0,
    winRate: 0,
    profitFactor: 0,
    expectancy: 0,
    rulesFollowedPct: 0,
    avgWin: 0,
    avgLoss: 0,
    timeframe: "15m",
    entryPriceMark: "Retracement to key moving average or structure",
    stopLossMark: "Beyond swing high/low",
    targetMark: "Recent swing high/low or 2R",
    riskRewardRatio: "1 : 2.0",
    ruleGroups: [
      {
        id: "entry",
        title: "Entry criteria",
        rules: [
          "Price pulls back to key moving average or prior structure",
          "Reversal candlestick confirmation",
        ],
      },
      {
        id: "exit",
        title: "Exit rules",
        rules: [
          "Stop loss beyond the swing high/low",
          "Target recent swing high/low or 2R",
        ],
      },
      {
        id: "risk",
        title: "Risk rules",
        rules: ["Max 1% capital risk per trade"],
      },
    ],
    checklist: [
      "Trend direction identified on higher timeframe",
      "Retracement into value zone confirmed",
      "Reversal trigger candle closed",
      "Risk strictly clamped to 1.0% equity",
    ],
    recentTrades: [],
  },
];

const TEMPLATES = [
  {
    name: "Breakout",
    initial: "B",
    color: "emerald" as SetupColor,
    category: "Breakout",
    timeframe: "15m",
    description: "Trade confirmed breakouts beyond key support/resistance levels with volume confirmation.",
    ruleGroups: [
      {
        id: "entry",
        title: "Entry criteria",
        rules: [
          "Clear break of key level with volume expansion",
          "Candle close outside the consolidation range",
          "RSI above 55 confirming directional pressure",
        ],
      },
      {
        id: "exit",
        title: "Exit rules",
        rules: [
          "Stop loss behind breakout candle or support level",
          "Target minimum 2R risk-to-reward",
        ],
      },
      {
        id: "risk",
        title: "Risk rules",
        rules: ["Max 1% capital risk per trade"],
      },
    ],
  },
  {
    name: "Pullback",
    initial: "P",
    color: "sky" as SetupColor,
    category: "Trend Continuation",
    timeframe: "15m",
    description: "Enter on retracement to moving average or broken support/resistance level in the direction of the trend.",
    ruleGroups: [
      {
        id: "entry",
        title: "Entry criteria",
        rules: [
          "Price pulls back to key moving average or prior structure",
          "Reversal candlestick confirmation",
        ],
      },
      {
        id: "exit",
        title: "Exit rules",
        rules: [
          "Stop loss beyond the swing high/low",
          "Target recent swing high/low or 2R",
        ],
      },
      {
        id: "risk",
        title: "Risk rules",
        rules: ["Max 1% capital risk per trade"],
      },
    ],
  },
];

export function PlaybookClientPage({ userTier = "basic" }: { userTier?: string }) {
  const [clientTierOverride, setClientTierOverride] = useState<string | null>(null);
  useEffect(() => {
    const lsTier = localStorage.getItem("tradinglekha_tier");
    if (lsTier === "premium" || lsTier === "pro") {
      setClientTierOverride(lsTier);
    }
  }, []);

  const effectiveTier = useMemo(() => {
    const normalized = String(userTier || "basic").toLowerCase();
    if (normalized === "premium" || normalized === "pro") return normalized;
    if (clientTierOverride === "premium" || clientTierOverride === "pro") return clientTierOverride;
    return "basic";
  }, [userTier, clientTierOverride]);

  const maxPlaybooks = effectiveTier === "premium" ? 40 : effectiveTier === "pro" ? 10 : 1;

  const [strategies, setStrategies] = useState<PlaybookStrategy[]>(() =>
    String(userTier || "basic").toLowerCase() === "basic" ? DEFAULT_STRATEGIES.slice(0, 1) : DEFAULT_STRATEGIES
  );
  const [activeStrategyId, setActiveStrategyId] = useState<string>("breakout");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "paused" | "archived">("all");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const [sortBy, setSortBy] = useState<"name" | "pnl" | "winRate" | "trades" | "missed">("name");

  // Currency & Account Switcher state
  const [currency, setCurrency] = useState<"INR" | "USD">("INR");
  const [activeAccountId, setActiveAccountId] = useState<string>("profile_1");

  // Drawer & Modal States
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingStrategyId, setEditingStrategyId] = useState<string | null>(null);
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [isMissedModalOpen, setIsMissedModalOpen] = useState(false);
  const [isBlueprintModalOpen, setIsBlueprintModalOpen] = useState(false);
  const [selectedStrategyId, setSelectedStrategyId] = useState<string | null>(null);
  const [userTrades, setUserTrades] = useState<any[]>([]);
  const tradesAccountRef = useRef<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Fetch verified trades to compute live dynamic numbers on playbook tiles & inline analysis
  useEffect(() => {
    let isMounted = true;
    const requestedAccount = activeAccountId;
    // Clear stale trades from previous account immediately so auto-detect never leaks across accounts
    tradesAccountRef.current = null;
    setUserTrades([]);

    async function loadTrades() {
      try {
        const res = await fetch(`/api/trades?account=${encodeURIComponent(requestedAccount)}`, { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          const list = Array.isArray(data) ? data : data.trades || [];
          const scopedList = filterTradesByAccount(list, requestedAccount);
          if (isMounted) {
            tradesAccountRef.current = requestedAccount;
            setUserTrades(scopedList);
          }
        }
      } catch (e) {
        console.error("Failed to load trades for playbook analysis", e);
      }
    }
    loadTrades();

    const handleRefresh = () => {
      loadTrades();
    };
    const handleVisibility = () => {
      if (document.visibilityState === "visible") loadTrades();
    };
    window.addEventListener("tradeSaved", handleRefresh);
    window.addEventListener("tradeUpdated", handleRefresh);
    window.addEventListener("tradeDeleted", handleRefresh);
    window.addEventListener("remoteTradesChanged", handleRefresh);
    window.addEventListener("focus", handleRefresh);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      isMounted = false;
      window.removeEventListener("tradeSaved", handleRefresh);
      window.removeEventListener("tradeUpdated", handleRefresh);
      window.removeEventListener("tradeDeleted", handleRefresh);
      window.removeEventListener("remoteTradesChanged", handleRefresh);
      window.removeEventListener("focus", handleRefresh);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [activeAccountId]);

  // Drawer Form Fields
  const [formName, setFormName] = useState("");
  const [formInitial, setFormInitial] = useState("");
  const [formColor, setFormColor] = useState<SetupColor>("emerald");
  const [formIcon, setFormIcon] = useState<SetupIconKey>("crosshair");
  const [formDescription, setFormDescription] = useState("");
  const [formCategory, setFormCategory] = useState("Breakout • Session");
  const [formTimeframe, setFormTimeframe] = useState("15m");
  const [formRiskReward, setFormRiskReward] = useState("1 : 2.0");
  const [formStopLossMark, setFormStopLossMark] = useState("");
  const [formTargetMark, setFormTargetMark] = useState("");
  const [formRuleGroups, setFormRuleGroups] = useState<PlaybookRuleGroup[]>([
    { id: "entry", title: "Entry criteria", rules: [""] },
    { id: "exit", title: "Exit rules", rules: [""] },
    { id: "risk", title: "Risk rules", rules: [""] },
  ]);

  // Missed Trade Form Fields
  const [missedSetupId, setMissedSetupId] = useState("");
  const [missedReason, setMissedReason] = useState("Hesitation / Fear of pulling trigger");
  const [missedPotentialPnl, setMissedPotentialPnl] = useState("");
  const [missedNotes, setMissedNotes] = useState("");

  // Chart Screenshot & Marks
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [checkedChecklist, setCheckedChecklist] = useState<Record<string, boolean>>({});

  // Account sync listener
  useEffect(() => {
    if (typeof window !== "undefined") {
      const storedCurr = localStorage.getItem("tradinglekha_currency");
      if (storedCurr === "USD" || storedCurr === "INR") setCurrency(storedCurr);
      const storedAcc = localStorage.getItem("tradinglekha_active_account");
      if (storedAcc) setActiveAccountId(storedAcc);
    }
    const handleAccountChange = (e: any) => {
      const newAcc = e?.detail?.id || localStorage.getItem("tradinglekha_active_account") || "profile_1";
      setActiveAccountId(newAcc);
    };
    const handleCurrencyChange = (e: any) => {
      const newCurr = e?.detail?.currency || localStorage.getItem("tradinglekha_currency") || "INR";
      setCurrency(newCurr === "USD" ? "USD" : "INR");
    };

    window.addEventListener("accountChanged", handleAccountChange);
    window.addEventListener("accountProfilesUpdated", handleAccountChange);
    window.addEventListener("currencyChanged", handleCurrencyChange);
    return () => {
      window.removeEventListener("accountChanged", handleAccountChange);
      window.removeEventListener("accountProfilesUpdated", handleAccountChange);
      window.removeEventListener("currencyChanged", handleCurrencyChange);
    };
  }, []);

  // Load persisted setups from localStorage scoped to activeAccountId
  useEffect(() => {
    const accountKey = getPlaybookStorageKey(activeAccountId);
    const DEMO_STRAT_IDS = new Set([
      "mother-candle-breakout",
      "9-20-scalp",
      "gap-fill",
      "vwap-pullback",
      "expiry-day-fade",
    ]);

    const sanitizeLoaded = (list: PlaybookStrategy[]) => {
      // Filter out stale demo mock strategies from prior prototype runs
      const cleaned = list.filter((s) => !DEMO_STRAT_IDS.has(s.id));
      return cleaned.length > 0 ? cleaned : DEFAULT_STRATEGIES;
    };

    const cached = localStorage.getItem(accountKey);
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const sanitized = sanitizeLoaded(parsed);
          setStrategies(sanitized);
          setActiveStrategyId(sanitized[0].id);
          return;
        }
      } catch (e) {
        console.error("Failed to parse cached strategies", e);
      }
    }

    // For profile_1 or fallback, also check legacy un-scoped key
    if (activeAccountId === "profile_1" || !activeAccountId) {
      const legacyCached = localStorage.getItem("tradinglekha_playbook_strategies_v2");
      if (legacyCached) {
        try {
          const parsed = JSON.parse(legacyCached);
          if (Array.isArray(parsed) && parsed.length > 0) {
            const sanitized = sanitizeLoaded(parsed);
            setStrategies(sanitized);
            setActiveStrategyId(sanitized[0].id);
            try {
              localStorage.setItem(accountKey, JSON.stringify(sanitized));
            } catch {}
            return;
          }
        } catch (e) {
          console.error("Failed to migrate legacy strategies", e);
        }
      }
    }

    // Start with empty playbooks so users create their own
    setStrategies([]);
    setActiveStrategyId("");
  }, [activeAccountId, effectiveTier]);

  const saveStrategies = (updated: PlaybookStrategy[]) => {
    setStrategies(updated);
    const accountKey = getPlaybookStorageKey(activeAccountId);
    try {
      localStorage.setItem(accountKey, JSON.stringify(updated));
      if (activeAccountId === "profile_1") {
        localStorage.setItem("tradinglekha_playbook_strategies_v2", JSON.stringify(updated));
      }
    } catch (e: any) {
      console.warn("Storage quota exceeded in saveStrategies, applying safe eviction & sanitization...", e);
      try {
        // 1. Evict ephemeral/stale cache entries
        for (let i = localStorage.length - 1; i >= 0; i--) {
          const key = localStorage.key(i);
          if (
            key &&
            (key.startsWith("tl_cache_") ||
              key.startsWith("discipline_") ||
              key === "tradinglekha_playbook_strategies")
          ) {
            localStorage.removeItem(key);
          }
        }
        // 2. Sanitize any oversized embedded data URLs (>40KB)
        const sanitized = updated.map((s) => ({
          ...s,
          screenshotUrl:
            s.screenshotUrl && s.screenshotUrl.startsWith("data:") && s.screenshotUrl.length > 40000
              ? undefined
              : s.screenshotUrl,
        }));
        localStorage.setItem(accountKey, JSON.stringify(sanitized));
      } catch (innerErr) {
        // 3. Fallback: store in sessionStorage if localStorage is completely full
        try {
          sessionStorage.setItem(accountKey, JSON.stringify(updated));
        } catch {}
        console.warn("Local storage quota completely exceeded; kept in session & memory", innerErr);
      }
    }
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("playbookUpdated", { detail: { accountId: activeAccountId, strategies: updated } }));
    }
  };

  // Auto-create Playbook cards for any setup present on logged/imported trades (keeps Playbook 1:1 with Analytics)
  useEffect(() => {
    if (
      !mounted ||
      userTrades.length === 0 ||
      tradesAccountRef.current !== activeAccountId ||
      activeAccountId === "all" ||
      activeAccountId === "consolidated"
    ) {
      return;
    }
    const discoveredNames = new Set<string>();
    for (const t of userTrades) {
      const sName =
        (typeof t?.setup === "object" && t?.setup !== null ? t.setup.name : t?.setup) ||
        t?.setupLegacy ||
        "";
      const clean = String(sName).trim();
      if (clean && !/^unassigned$/i.test(clean)) {
        discoveredNames.add(clean);
      }
    }
    if (discoveredNames.size === 0) return;

    const existingLower = new Set(strategies.map((s) => s.name.trim().toLowerCase()));
    const missing = [...discoveredNames].filter((name) => !existingLower.has(name.toLowerCase()));
    if (missing.length === 0) return;

    const palette: SetupColor[] = ["emerald", "sky", "amber", "purple", "rose", "indigo"];
    const newEntries: PlaybookStrategy[] = missing.map((name, i) => ({
      id: `auto-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now()}-${i}`,
      name,
      avatarInitial: name.slice(0, 2).toUpperCase(),
      avatarColor: palette[(strategies.length + i) % palette.length],
      description: `Automatically created from logged & imported ${name} trades.`,
      category: "Auto-Detected • Setup",
      status: "active",
      isShared: false,
      executedCount: 0,
      missedTradesCount: 0,
      realizedPnl: 0,
      winRate: 0,
      profitFactor: 0,
      expectancy: 0,
      rulesFollowedPct: 100,
      avgWin: 0,
      avgLoss: 0,
      timeframe: "All",
      ruleGroups: [],
      checklist: [],
      recentTrades: [],
    }));
    const updated = [...newEntries, ...strategies];
    saveStrategies(updated);
    if (!activeStrategyId && updated[0]) {
      setActiveStrategyId(updated[0].id);
    }
  }, [mounted, userTrades, strategies, activeStrategyId]);

  const toggleCurrency = () => {
    const nextCurr = currency === "INR" ? "USD" : "INR";
    setCurrency(nextCurr);
    try {
      localStorage.setItem("tradinglekha_currency", nextCurr);
    } catch {}
    window.dispatchEvent(new CustomEvent("currencyChanged", { detail: { currency: nextCurr } }));
  };

  const formatMoney = (amount: number) => {
    const sym = currency === "USD" ? "$" : "₹";
    const converted = currency === "USD" ? amount / 83 : amount;
    const sign = converted > 0 ? "+" : converted < 0 ? "-" : "";
    const absVal = Math.abs(converted);
    const formatted = absVal.toLocaleString(undefined, {
      minimumFractionDigits: 0,
      maximumFractionDigits: currency === "USD" ? 2 : 0,
    });
    return `${sign}${sym}${formatted}`;
  };

  // Compute dynamic live numbers for each playbook setup from real logged trades
  const liveStrategies = useMemo(() => {
    return strategies.map((strat) => {
      const cleanStratName = strat.name.toLowerCase().trim();
      const cleanStratId = strat.id.toLowerCase().trim();

      const matchingTrades = userTrades.filter((t: any) => {
        const setupVal = (typeof t.setup === "object" && t.setup !== null ? t.setup.name : t.setup) || t.setupLegacy || "";
        if (!setupVal) return false;
        const cleanSetup = String(setupVal).toLowerCase().trim();
        return (
          cleanSetup === cleanStratName ||
          cleanSetup === cleanStratId ||
          cleanSetup.includes(cleanStratName) ||
          cleanStratName.includes(cleanSetup)
        );
      });

      if (matchingTrades.length === 0) {
        return {
          ...strat,
          executedCount: 0,
          missedTradesCount: 0,
          realizedPnl: 0,
          winRate: 0,
          profitFactor: 0,
          expectancy: 0,
          rulesFollowedPct: 0,
          avgWin: 0,
          avgLoss: 0,
          recentTrades: [],
          matchingTrades: [],
        };
      }

      const executedCount = matchingTrades.length;
      const wins = matchingTrades.filter((t: any) => Number(t.realizedPnl ?? t.pnl ?? 0) > 0);
      const losses = matchingTrades.filter((t: any) => Number(t.realizedPnl ?? t.pnl ?? 0) < 0);
      const winRate = Math.round((wins.length / executedCount) * 100);
      const realizedPnl = matchingTrades.reduce((sum: number, t: any) => sum + Number(t.realizedPnl ?? t.pnl ?? 0), 0);
      const grossWins = wins.reduce((sum: number, t: any) => sum + Number(t.realizedPnl ?? t.pnl ?? 0), 0);
      const grossLosses = Math.abs(losses.reduce((sum: number, t: any) => sum + Number(t.realizedPnl ?? t.pnl ?? 0), 0));
      const profitFactor = grossLosses > 0 ? Number((grossWins / grossLosses).toFixed(2)) : (grossWins > 0 ? 9.9 : 0);
      const expectancy = Number((realizedPnl / executedCount).toFixed(2));
      const followedCount = matchingTrades.filter((t: any) => t.followedPlan !== false).length;
      const rulesFollowedPct = Math.round((followedCount / executedCount) * 100);
      const avgWin = wins.length > 0 ? Number((grossWins / wins.length).toFixed(2)) : 0;
      const avgLoss = losses.length > 0 ? Number((grossLosses / losses.length).toFixed(2)) : 0;

      const dynamicRecentTrades = matchingTrades.slice(0, 5).map((t: any) => ({
        symbol: t.symbol || "UNKNOWN",
        side: t.side || "BUY",
        pnl: Number(t.realizedPnl ?? t.pnl ?? 0),
        date: t.openedAt ? new Date(t.openedAt).toLocaleDateString() : "Recent",
        loss: Number(t.realizedPnl ?? t.pnl ?? 0) < 0,
        rr: t.riskRewardRatio ? Number(t.riskRewardRatio) : 1.5,
      }));

      return {
        ...strat,
        executedCount,
        winRate,
        realizedPnl,
        profitFactor,
        expectancy,
        rulesFollowedPct,
        avgWin,
        avgLoss,
        recentTrades: dynamicRecentTrades,
        matchingTrades,
      };
    });
  }, [strategies, userTrades]);

  // Deep link support from Analytics Playbook Report Card (?setup=... or ?id=...)
  const searchParams = useSearchParams();
  const setupParam = searchParams.get("setup") || searchParams.get("id");

  useEffect(() => {
    if (setupParam && liveStrategies.length > 0) {
      const clean = setupParam.toLowerCase().trim();
      const matched = liveStrategies.find(
        (s) =>
          s.id.toLowerCase() === clean ||
          s.name.toLowerCase() === clean ||
          clean.includes(s.name.toLowerCase()) ||
          s.name.toLowerCase().includes(clean)
      );
      if (matched) {
        setSelectedStrategyId(matched.id);
      }
    }
  }, [setupParam, liveStrategies]);

  const currentStrategy = useMemo(() => {
    return liveStrategies.find((s) => s.id === activeStrategyId) || liveStrategies[0] || DEFAULT_STRATEGIES[0];
  }, [liveStrategies, activeStrategyId]);

  // Filter & Sort Setups
  const filteredStrategies = useMemo(() => {
    let result = [...liveStrategies];

    // Status Filter
    if (statusFilter !== "all") {
      result = result.filter((s) => s.status === statusFilter);
    }

    // Search Query
    const q = searchQuery.toLowerCase().trim();
    if (q) {
      result = result.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q) ||
          s.category.toLowerCase().includes(q) ||
          s.ruleGroups.some((g) => g.rules.some((r) => r.toLowerCase().includes(q)))
      );
    }

    // Sort
    result.sort((a, b) => {
      if (sortBy === "name") return a.name.localeCompare(b.name);
      if (sortBy === "pnl") return b.realizedPnl - a.realizedPnl;
      if (sortBy === "winRate") return b.winRate - a.winRate;
      if (sortBy === "trades") return b.executedCount - a.executedCount;
      if (sortBy === "missed") return b.missedTradesCount - a.missedTradesCount;
      return 0;
    });

    return result;
  }, [liveStrategies, statusFilter, searchQuery, sortBy]);

  // Status Counts
  const counts = useMemo(() => {
    const all = liveStrategies.length;
    const active = liveStrategies.filter((s) => s.status === "active").length;
    const paused = liveStrategies.filter((s) => s.status === "paused").length;
    const archived = liveStrategies.filter((s) => s.status === "archived").length;
    const totalMissed = liveStrategies.reduce((acc, s) => acc + (s.missedTradesCount || 0), 0);
    return { all, active, paused, archived, totalMissed };
  }, [liveStrategies]);

  const isAccountReadOnly = useMemo(() => {
    if (isAccountReadOnlyForTier(activeAccountId, effectiveTier)) return true;
    const match = getUserProfiles().find((p) => p.id === activeAccountId);
    return Boolean(match?.isReadOnly);
  }, [activeAccountId, effectiveTier]);

  const lockedSetupIds = useMemo(() => {
    if (isAccountReadOnly) return new Set(strategies.map((s) => s.id));
    if (effectiveTier === "basic" && strategies.length > maxPlaybooks) {
      return new Set(strategies.slice(maxPlaybooks).map((s) => s.id));
    }
    return new Set<string>();
  }, [isAccountReadOnly, effectiveTier, strategies, maxPlaybooks]);

  const isPlaybookLimitReached = isAccountReadOnly || liveStrategies.length >= maxPlaybooks;

  // Open Create Setup Drawer
  const handleOpenCreateDrawer = () => {
    if (isAccountReadOnly) {
      toast.error("This account is read-only on your current plan. Upgrade to Pro to create setups.", {
        action: {
          label: "Get Pro",
          onClick: () => {
            window.location.href = "/dashboard/settings?tab=subscription";
          },
        },
      });
      return;
    }
    if (isPlaybookLimitReached) {
      toast.error(
        effectiveTier === "premium"
          ? "Fair-use cap of 40 playbook setups reached."
          : effectiveTier === "pro"
          ? "Pro plan allows up to 10 playbook setups. Upgrade to Premium for unlimited* setups."
          : "Essential plan allows 1 playbook. Get Pro to unlock more playbooks.",
        effectiveTier !== "premium"
          ? {
              action: {
                label: "Get Pro",
                onClick: () => {
                  window.location.href = "/dashboard/settings?tab=subscription";
                },
              },
            }
          : undefined
      );
      return;
    }
    setEditingStrategyId(null);
    setFormName("");
    setFormInitial("N");
    setFormColor("emerald");
    setFormIcon("crosshair");
    setFormDescription("");
    setFormCategory("Breakout • Session");
    setFormTimeframe("15m");
    setFormRiskReward("1 : 2.0");
    setFormStopLossMark("");
    setFormTargetMark("");
    setFormRuleGroups([
      {
        id: "entry",
        title: "Entry criteria",
        rules: ["Wait for the 9:30 AM candle close", "Close above candle high with volume"],
      },
      {
        id: "exit",
        title: "Exit rules",
        rules: ["Stop loss below the candle low", "Target 2R, trail after 1R"],
      },
      {
        id: "risk",
        title: "Risk rules",
        rules: ["Risk max 1% of capital"],
      },
    ]);
    setIsDrawerOpen(true);
  };

  // Open Edit Setup Drawer
  const handleOpenEditDrawer = (strat: PlaybookStrategy) => {
    if (isAccountReadOnly || lockedSetupIds.has(strat.id)) {
      toast.error(
        isAccountReadOnly
          ? "This account is read-only on your current plan. Upgrade to Pro to edit setups."
          : "Setups beyond your Essential limit (1) are read-only. Upgrade to Pro to edit them."
      );
      return;
    }
    setEditingStrategyId(strat.id);
    setFormName(strat.name);
    setFormInitial(strat.avatarInitial || strat.name.charAt(0).toUpperCase());
    setFormColor(strat.avatarColor || "emerald");
    setFormIcon(strat.avatarIcon || "crosshair");
    setFormDescription(strat.description || "");
    setFormCategory(strat.category || "General Strategy");
    setFormTimeframe(strat.timeframe || "15m");
    setFormRiskReward(strat.riskRewardRatio || "1 : 2.0");
    setFormStopLossMark(strat.stopLossMark || "");
    setFormTargetMark(strat.targetMark || "");
    setFormRuleGroups(
      strat.ruleGroups && strat.ruleGroups.length > 0
        ? JSON.parse(JSON.stringify(strat.ruleGroups))
        : [
            { id: "entry", title: "Entry criteria", rules: [""] },
            { id: "exit", title: "Exit rules", rules: [""] },
            { id: "risk", title: "Risk rules", rules: [""] },
          ]
    );
    setIsDrawerOpen(true);
  };

  // Apply Template
  const handleApplyTemplate = (tmpl: typeof TEMPLATES[0]) => {
    setFormName(tmpl.name);
    setFormInitial(tmpl.initial);
    setFormColor(tmpl.color);
    setFormIcon("trending-up");
    setFormDescription(tmpl.description);
    setFormCategory(tmpl.category);
    setFormTimeframe(tmpl.timeframe);
    setFormRiskReward("1 : 2.0");
    setFormStopLossMark("");
    setFormTargetMark("");
    setFormRuleGroups(JSON.parse(JSON.stringify(tmpl.ruleGroups)));
    setIsTemplateModalOpen(false);
    toast.success(`Template "${tmpl.name}" applied!`);
  };

  // Rule Group Helpers in Form
  const handleAddRuleToGroup = (groupId: string) => {
    setFormRuleGroups((prev) =>
      prev.map((g) => (g.id === groupId ? { ...g, rules: [...g.rules, ""] } : g))
    );
  };

  const handleUpdateRuleInGroup = (groupId: string, index: number, value: string) => {
    setFormRuleGroups((prev) =>
      prev.map((g) =>
        g.id === groupId
          ? { ...g, rules: g.rules.map((r, i) => (i === index ? value : r)) }
          : g
      )
    );
  };

  const handleRemoveRuleFromGroup = (groupId: string, index: number) => {
    setFormRuleGroups((prev) =>
      prev.map((g) =>
        g.id === groupId
          ? { ...g, rules: g.rules.filter((_, i) => i !== index) }
          : g
      )
    );
  };

  const handleAddCustomRuleGroup = () => {
    const id = `group-${Date.now()}`;
    setFormRuleGroups((prev) => [
      ...prev,
      { id, title: "Market conditions & bias", rules: [""] },
    ]);
  };

  // Save Setup from Drawer
  const handleSaveSetup = (e: React.FormEvent) => {
    e.preventDefault();
    if (isAccountReadOnly) {
      toast.error("This account is read-only on your current plan.");
      return;
    }
    if (editingStrategyId && lockedSetupIds.has(editingStrategyId)) {
      toast.error("Setups beyond your Essential limit (1) are read-only.");
      return;
    }
    if (!formName.trim()) {
      toast.error("Please enter a setup name");
      return;
    }
    if (formName.trim().length > 60) {
      toast.error("Setup name is limited to 60 characters.");
      return;
    }

    const cleanedGroups = formRuleGroups.map((g) => ({
      ...g,
      rules: g.rules.map((r) => r.trim()).filter(Boolean),
    }));

    if (editingStrategyId) {
      // Update existing
      const updated = strategies.map((s) => {
        if (s.id === editingStrategyId) {
          return {
            ...s,
            name: formName.trim(),
            avatarInitial: formInitial.trim() || formName.trim().charAt(0).toUpperCase(),
            avatarColor: formColor,
            avatarIcon: formIcon,
            description: formDescription.trim(),
            category: formCategory.trim() || "General Strategy",
            timeframe: formTimeframe.trim() || "15m",
            riskRewardRatio: formRiskReward.trim() || "1 : 2.0",
            stopLossMark: formStopLossMark.trim() || undefined,
            targetMark: formTargetMark.trim() || undefined,
            ruleGroups: cleanedGroups,
            checklist: cleanedGroups.flatMap((g) => g.rules),
          };
        }
        return s;
      });
      saveStrategies(updated);
      toast.success("Setup updated successfully!");
    } else {
      // Enforce tier playbook limit: Basic = 1, Pro (monthly/yearly) = 10, Premium = 40 (fair-use cap)
      if (strategies.length >= maxPlaybooks) {
        toast.error(
          effectiveTier === "premium"
            ? "Fair-use cap of 40 playbook setups reached on Premium."
            : effectiveTier === "pro"
            ? "Pro plan allows up to 10 playbooks. Upgrade to Premium for unlimited* playbooks."
            : "Essential plan allows 1 playbook. Upgrade to Pro (10 playbooks) or Premium (Unlimited*)."
        );
        return;
      }

      // Create new
      const newStrat: PlaybookStrategy = {
        id: `setup-${Date.now()}`,
        name: formName.trim(),
        avatarInitial: formInitial.trim() || formName.trim().charAt(0).toUpperCase(),
        avatarColor: formColor,
        avatarIcon: formIcon,
        description: formDescription.trim(),
        category: formCategory.trim() || "General Strategy",
        status: "active",
        isShared: false,
        executedCount: 0,
        missedTradesCount: 0,
        realizedPnl: 0,
        winRate: 0,
        profitFactor: 0,
        expectancy: 0,
        rulesFollowedPct: 100,
        avgWin: 0,
        avgLoss: 0,
        timeframe: formTimeframe.trim() || "15m",
        riskRewardRatio: formRiskReward.trim() || "1 : 2.0",
        stopLossMark: formStopLossMark.trim() || undefined,
        targetMark: formTargetMark.trim() || undefined,
        ruleGroups: cleanedGroups,
        checklist: cleanedGroups.flatMap((g) => g.rules),
        recentTrades: [],
      };
      const updated = [newStrat, ...strategies];
      saveStrategies(updated);
      setActiveStrategyId(newStrat.id);
      addNotification({
        type: "playbook_added",
        title: "Playbook Created",
        message: `New setup "${newStrat.name}" was added to your playbook.`,
      });
      toast.success("New setup created in Playbook!");
    }

    setIsDrawerOpen(false);
  };

  // Status Toggles
  const handleToggleStatus = (stratId: string, newStatus: "active" | "paused" | "archived") => {
    if (isAccountReadOnly || lockedSetupIds.has(stratId)) {
      toast.error("This setup is read-only on your current plan.");
      return;
    }
    const updated = strategies.map((s) => (s.id === stratId ? { ...s, status: newStatus } : s));
    saveStrategies(updated);
    toast.success(`Setup marked as ${newStatus}`);
  };

  // Delete Setup
  const [pendingDeleteStratId, setPendingDeleteStratId] = useState<string | null>(null);

  const handleDeleteSetup = (stratId: string) => {
    if (isAccountReadOnly || lockedSetupIds.has(stratId)) {
      toast.error("This setup is read-only on your current plan.");
      return;
    }
    setPendingDeleteStratId(stratId);
  };

  const confirmDeleteSetup = () => {
    if (!pendingDeleteStratId) return;
    const stratToDelete = strategies.find((s) => s.id === pendingDeleteStratId);
    const updated = strategies.filter((s) => s.id !== pendingDeleteStratId);
    saveStrategies(updated);
    if (selectedStrategyId === pendingDeleteStratId) {
      setSelectedStrategyId(null);
    }
    addNotification({
      type: "playbook_deleted",
      title: "Playbook Deleted",
      message: `Setup "${stratToDelete?.name || pendingDeleteStratId}" was removed.`,
    });
    setPendingDeleteStratId(null);
    toast.info("Setup removed");
  };

  // Log Missed Trade Submission
  const handleSaveMissedTrade = (e: React.FormEvent) => {
    e.preventDefault();
    if (isAccountReadOnly) {
      toast.error("This account is read-only on your current plan.");
      return;
    }
    if (!missedSetupId) {
      toast.error("Please select a setup");
      return;
    }

    const updated = strategies.map((s) => {
      if (s.id === missedSetupId) {
        return {
          ...s,
          missedTradesCount: (s.missedTradesCount || 0) + 1,
        };
      }
      return s;
    });

    saveStrategies(updated);

    // Save record to local storage log scoped to active account
    try {
      const missedKey = getMissedTradesStorageKey(activeAccountId);
      const existingMissed = JSON.parse(localStorage.getItem(missedKey) || "[]");
      const newRecord: MissedTradeRecord = {
        id: `missed-${Date.now()}`,
        setupId: missedSetupId,
        setupName: strategies.find((s) => s.id === missedSetupId)?.name || "Setup",
        date: new Date().toISOString(),
        reason: missedReason,
        potentialPnl: missedPotentialPnl ? parseFloat(missedPotentialPnl) : undefined,
        notes: missedNotes,
      };
      // Keep only recent 50 missed setups to prevent storage bloat
      const trimmed = [newRecord, ...existingMissed].slice(0, 50);
      localStorage.setItem(missedKey, JSON.stringify(trimmed));
      if (activeAccountId === "profile_1") {
        localStorage.setItem("tradinglekha_missed_trades", JSON.stringify(trimmed));
      }
    } catch (err) {
      console.warn("Could not persist missed trade to storage", err);
    }

    setIsMissedModalOpen(false);
    setMissedPotentialPnl("");
    setMissedNotes("");
    toast.success("Missed setup logged to audit journal!");
  };

  // View Blueprint Handler
  const handleViewBlueprint = (strat: PlaybookStrategy) => {
    setActiveStrategyId(strat.id);
    setIsBlueprintModalOpen(true);
  };

  // Screenshot Upload Handler with Canvas Compression
  const handleScreenshotUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please upload an image file (PNG, JPG, WebP)");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement("canvas");
          const maxDim = 900;
          let width = img.width;
          let height = img.height;

          if (width > height && width > maxDim) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else if (height > maxDim) {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            const compressedDataUrl = canvas.toDataURL("image/jpeg", 0.65);
            const targetId = activeStrategyId || currentStrategy?.id;
            const updated = strategies.map((s) => {
              if (s.id === targetId) {
                return { ...s, screenshotUrl: compressedDataUrl };
              }
              return s;
            });
            saveStrategies(updated);
            toast.success("Setup chart blueprint uploaded!");
            return;
          }
        } catch (err) {
          console.error("Canvas compression error", err);
        }

        // Fallback to raw dataUrl if canvas fails
        const dataUrl = event.target?.result as string;
        const targetId = activeStrategyId || currentStrategy?.id;
        const updated = strategies.map((s) => {
          if (s.id === targetId) {
            return { ...s, screenshotUrl: dataUrl };
          }
          return s;
        });
        saveStrategies(updated);
        toast.success("Setup chart blueprint uploaded!");
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  // Circular Win Rate SVG Ring Component
  const renderWinRateRing = (winRate: number, colorKey: SetupColor) => {
    const size = 52;
    const strokeWidth = 4.5;
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (Math.min(Math.max(winRate, 0), 100) / 100) * circumference;
    const strokeColor = COLOR_MAP[colorKey]?.ring || "#10b981";

    return (
      <div className="relative inline-flex items-center justify-center shrink-0">
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-secondary"
            fill="transparent"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            fill="transparent"
            className="transition-all duration-700 ease-out"
          />
        </svg>
        <span className="absolute font-mono text-[11px] font-bold text-foreground">
          {winRate}%
        </span>
      </div>
    );
  };

  // Render Dedicated Playbook Detail Subpage
  const renderPlaybookDetailView = (strat: PlaybookStrategy) => {
    const colorCfg = COLOR_MAP[strat.avatarColor] || COLOR_MAP.emerald;
    return (
      <div className="w-full space-y-6 text-left animate-in fade-in duration-300">
        {/* Top Header with Prominent Back Button */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSelectedStrategyId(null)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-border bg-card hover:bg-secondary text-xs sm:text-sm font-bold text-foreground transition-all cursor-pointer shadow-xs active:scale-95"
            >
              <ChevronLeft size={16} />
              <span>Back to Playbooks</span>
            </button>
            <div className="flex items-center gap-2.5">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center border shrink-0 ${colorCfg.bg} ${colorCfg.text} ${colorCfg.border}`}
              >
                {renderStrategyIcon(strat.name, strat.id, 16, strat.avatarIcon)}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg sm:text-xl font-extrabold text-foreground tracking-tight">{strat.name}</h2>
                  {strat.status === "paused" && (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-500 border border-amber-500/20 font-bold">
                      Paused
                    </span>
                  )}
                  {strat.status === "active" && (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 font-bold">
                      Active
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">{strat.category} • {strat.timeframe}</p>
              </div>
            </div>
          </div>

          <div className="flex items-center flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleOpenEditDrawer(strat)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-card hover:bg-secondary text-xs font-semibold text-foreground transition-colors cursor-pointer"
            >
              <Edit3 size={13} />
              <span>Edit Setup</span>
            </button>
            <button
              type="button"
              onClick={() => handleDeleteSetup(strat.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-card hover:bg-rose-500/10 hover:border-rose-500/30 text-xs font-semibold text-rose-500 transition-colors cursor-pointer"
            >
              <Trash2 size={13} />
              <span>Delete</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveStrategyId(strat.id);
                fileInputRef.current?.click();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-card hover:bg-secondary text-xs font-semibold text-foreground transition-colors cursor-pointer"
            >
              <Camera size={13} />
              <span>Upload Blueprint</span>
            </button>
          </div>
        </div>

        {/* 2-Column Responsive Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Left Column: Playbook Reference Setup Blueprint (Not Trade Screenshot) */}
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <h4 className="text-xs font-mono uppercase font-bold text-muted-foreground tracking-wider flex items-center gap-1.5">
                  <ImageIcon size={13} />
                  <span>Playbook Setup Blueprint</span>
                </h4>
                <span className="text-[10px] text-muted-foreground italic">
                  Blueprint reference (Trade execution charts are in Trade Log)
                </span>
              </div>

              <div className="rounded-xl border border-border bg-secondary/20 p-3 flex flex-col items-center justify-center min-h-[220px]">
                {strat.screenshotUrl ? (
                  <div className="relative w-full max-h-[300px] flex items-center justify-center rounded-lg overflow-hidden border border-border bg-black/5 dark:bg-black/30">
                    <img
                      src={strat.screenshotUrl}
                      alt={`${strat.name} blueprint`}
                      className="w-full h-full object-contain max-h-[300px]"
                    />
                  </div>
                ) : (
                  <div className="text-center py-6 px-4 space-y-2">
                    <ImageIcon size={28} className="mx-auto text-muted-foreground opacity-50" />
                    <h5 className="text-xs font-bold text-foreground">No Setup Blueprint Attached</h5>
                    <p className="text-[11px] text-muted-foreground max-w-xs leading-relaxed">
                      Upload the ideal chart blueprint for &ldquo;{strat.name}&rdquo;. When logging trades, individual execution charts are logged separately in the Trade Log.
                    </p>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveStrategyId(strat.id);
                        fileInputRef.current?.click();
                      }}
                      className="mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-foreground text-background text-xs font-semibold cursor-pointer"
                    >
                      <UploadCloud size={13} />
                      <span>Upload Blueprint Image</span>
                    </button>
                  </div>
                )}

                {/* Execution Marks HUD */}
                <div className="w-full mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2.5 border-t border-border">
                  <div className="p-2 rounded-lg bg-card border border-border">
                    <span className="text-[9px] font-mono uppercase font-bold text-emerald-500 block">Entry Trigger</span>
                    <span className="text-[11px] font-semibold text-foreground truncate block mt-0.5">
                      {strat.entryPriceMark || "Breakout confirmation"}
                    </span>
                  </div>
                  <div className="p-2 rounded-lg bg-card border border-border">
                    <span className="text-[9px] font-mono uppercase font-bold text-rose-500 block">Invalidation</span>
                    <span className="text-[11px] font-semibold text-foreground truncate block mt-0.5">
                      {strat.stopLossMark || "Beyond invalidation wick"}
                    </span>
                  </div>
                  <div className="p-2 rounded-lg bg-card border border-border">
                    <span className="text-[9px] font-mono uppercase font-bold text-emerald-500 block">Target Level</span>
                    <span className="text-[11px] font-semibold text-foreground truncate block mt-0.5">
                      {strat.targetMark || "2.0R trailing target"}
                    </span>
                  </div>
                  <div className="p-2 rounded-lg bg-card border border-border">
                    <span className="text-[9px] font-mono uppercase font-bold text-muted-foreground block">Risk : Reward</span>
                    <span className="text-[11px] font-mono font-bold text-foreground truncate block mt-0.5">
                      {strat.riskRewardRatio || "1 : 2.0"}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Playbook Rules Checklist */}
            <div className="space-y-2">
              <h4 className="text-xs font-mono uppercase font-bold text-muted-foreground tracking-wider">
                Setup Execution Commandments
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {strat.ruleGroups.map((group) => (
                  <div key={group.id} className="p-3 rounded-xl border border-border bg-card space-y-1.5">
                    <h5 className="font-bold text-[11px] text-foreground capitalize flex items-center gap-1.5">
                      <CheckCircle2 size={12} className="text-emerald-500 shrink-0" />
                      <span className="truncate">{group.title}</span>
                    </h5>
                    <ul className="space-y-1">
                      {group.rules.map((rule, idx) => (
                        <li key={idx} className="text-[11px] text-muted-foreground leading-snug flex items-start gap-1">
                          <span className="text-foreground shrink-0 select-none">•</span>
                          <span>{rule}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Dynamic Analysis & Visual Graphs of Trades Logged with this Setup */}
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <h4 className="text-xs font-mono uppercase font-bold text-muted-foreground tracking-wider flex items-center gap-1.5">
                  <TrendingUp size={13} />
                  <span>Setup Edge & Performance ({strat.executedCount} logged)</span>
                </h4>
                <span className="text-[10px] text-muted-foreground">
                  Live metrics from verified trades
                </span>
              </div>

              {/* Quick Metrics Bar */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">
                <div className="p-2.5 rounded-xl border border-border bg-secondary/30">
                  <span className="text-[10px] text-muted-foreground uppercase font-bold block">Win Rate</span>
                  <span className="font-mono text-sm font-bold text-foreground mt-0.5 block">{strat.winRate}%</span>
                </div>
                <div className="p-2.5 rounded-xl border border-border bg-secondary/30">
                  <span className="text-[10px] text-muted-foreground uppercase font-bold block">Profit Factor</span>
                  <span className="font-mono text-sm font-bold text-foreground mt-0.5 block">{strat.profitFactor.toFixed(2)}</span>
                </div>
                <div className="p-2.5 rounded-xl border border-border bg-secondary/30">
                  <span className="text-[10px] text-muted-foreground uppercase font-bold block">Expectancy</span>
                  <span className={`font-mono text-sm font-bold mt-0.5 block ${strat.expectancy >= 0 ? "text-foreground" : "text-rose-500"}`}>
                    {formatMoney(strat.expectancy)}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl border border-border bg-secondary/30">
                  <span className="text-[10px] text-muted-foreground uppercase font-bold block">Net Realized</span>
                  <span className={`font-mono text-sm font-bold mt-0.5 block ${strat.realizedPnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                    {formatMoney(strat.realizedPnl)}
                  </span>
                </div>
              </div>

              {/* Visual Analysis: Spider Radar & Cumulative Equity Curve */}
              {(() => {
                const tradesList = strat.matchingTrades || [];
                const avgWinVal = strat.avgWin || 0;
                const avgLossVal = strat.avgLoss || 0;
                const winLossRatio = avgLossVal > 0 ? avgWinVal / avgLossVal : (avgWinVal > 0 ? 3.0 : 1.0);

                const wrScore = Math.min(100, Math.max(0, Math.round(strat.winRate)));
                const pfScore = Math.min(100, Math.max(0, Math.round((strat.profitFactor / 2.5) * 100)));
                const wlScore = Math.min(100, Math.max(0, Math.round((winLossRatio / 2.5) * 100)));
                const rulesScore = Math.min(100, Math.max(0, Math.round(strat.rulesFollowedPct || 85)));
                const expScore = strat.expectancy > 0 
                  ? Math.min(100, Math.round(50 + (strat.expectancy / Math.max(1, avgWinVal)) * 50)) 
                  : Math.max(10, Math.round(50 - (Math.abs(strat.expectancy) / Math.max(1, avgLossVal)) * 40));
                const sampleScore = Math.min(100, Math.round((strat.executedCount / 15) * 100));

                const setupRadarData = [
                  { metric: "Win %", value: wrScore },
                  { metric: "PF", value: pfScore },
                  { metric: "Win/Loss", value: wlScore },
                  { metric: "Rules", value: rulesScore },
                  { metric: "Expectancy", value: expScore },
                  { metric: "Sample", value: sampleScore },
                ];

                const compositeScore = tradesList.length > 0
                  ? Math.round((wrScore + pfScore + wlScore + rulesScore + expScore + sampleScore) / 6)
                  : 0;

                let setupRating = "Developing Edge";
                if (compositeScore >= 80) setupRating = "Elite Edge (A+)";
                else if (compositeScore >= 65) setupRating = "Solid Edge (A)";
                else if (compositeScore >= 50) setupRating = "Moderate Edge (B)";
                else if (compositeScore < 35 && tradesList.length > 0) setupRating = "High Leak Risk (F)";

                // Chronological cumulative curve
                const sortedTrades = [...tradesList].sort((a: any, b: any) => {
                  const tA = new Date(a.entryDate || a.openedAt || a.createdAt || 0).getTime();
                  const tB = new Date(b.entryDate || b.openedAt || b.createdAt || 0).getTime();
                  return tA - tB;
                });

                let runningEquity = 0;
                const setupEquityData = sortedTrades.map((t: any, index: number) => {
                  const pnl = Number(t.realizedPnl ?? t.pnl ?? 0);
                  runningEquity += pnl;
                  const d = t.entryDate || t.openedAt || t.createdAt || "";
                  const dateLabel = d ? new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : `#${index + 1}`;
                  return {
                    tradeIndex: index + 1,
                    date: dateLabel,
                    pnl,
                    equity: runningEquity,
                    symbol: t.symbol || "TRADE",
                  };
                });

                const isProfitable = strat.realizedPnl >= 0;

                return (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                    {/* Setup Spider Web Radar */}
                    <div className="p-3 rounded-2xl border border-border bg-card shadow-xs flex flex-col justify-between">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[11px] font-bold text-foreground">Execution Radar</span>
                        {tradesList.length > 0 && (
                          <span className={`text-[9px] font-mono px-2 py-0.5 rounded-full font-bold border ${
                            compositeScore >= 70
                              ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                              : compositeScore >= 50
                              ? "bg-primary/10 text-primary border-primary/20"
                              : "bg-rose-500/10 text-rose-500 border-rose-500/20"
                          }`}>
                            {compositeScore}/100 • {setupRating}
                          </span>
                        )}
                      </div>

                      <div className="h-44 w-full flex items-center justify-center">
                        <ResponsiveContainer width="100%" height="100%">
                          <RadarChart data={setupRadarData} margin={{ top: 5, right: 15, bottom: 5, left: 15 }}>
                            <PolarGrid stroke="rgba(150, 150, 150, 0.2)" />
                            <PolarAngleAxis
                              dataKey="metric"
                              tick={{ fill: "#888888", fontSize: 9, fontWeight: 600 }}
                            />
                            <PolarRadiusAxis
                              domain={[0, 100]}
                              stroke="transparent"
                              tick={false}
                            />
                            <Radar
                              name={strat.name}
                              dataKey="value"
                              stroke="currentColor"
                              fill="currentColor"
                              fillOpacity={0.25}
                              className="text-foreground"
                            />
                          </RadarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    {/* Setup Cumulative Equity Chart */}
                    <div className="p-3 rounded-2xl border border-border bg-card shadow-xs flex flex-col justify-between">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[11px] font-bold text-foreground">Setup Equity Curve</span>
                        <span className={`text-[10px] font-mono font-bold ${isProfitable ? "text-emerald-500" : "text-rose-500"}`}>
                          {formatMoney(strat.realizedPnl)}
                        </span>
                      </div>

                      <div className="h-44 w-full">
                        {setupEquityData.length > 1 ? (
                          <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={setupEquityData} margin={{ top: 10, right: 10, bottom: 0, left: 5 }}>
                              <defs>
                                <linearGradient id={`equityGrad-${strat.id}`} x1="0" y1="0" x2="0" y2="1">
                                  <stop
                                    offset="5%"
                                    stopColor={isProfitable ? "#10b981" : "#f43f5e"}
                                    stopOpacity={0.35}
                                  />
                                  <stop
                                    offset="95%"
                                    stopColor={isProfitable ? "#10b981" : "#f43f5e"}
                                    stopOpacity={0.0}
                                  />
                                </linearGradient>
                              </defs>
                              <XAxis
                                dataKey="tradeIndex"
                                stroke="transparent"
                                tick={{ fill: "#888888", fontSize: 9 }}
                              />
                              <YAxis
                                stroke="transparent"
                                tick={{ fill: "#888888", fontSize: 9 }}
                                width={45}
                                tickFormatter={(v) => (v >= 1000 || v <= -1000 ? `${(v / 1000).toFixed(0)}k` : `${v}`)}
                              />
                              <Tooltip
                                content={({ active, payload }) => {
                                  if (!active || !payload?.length) return null;
                                  const d = payload[0].payload;
                                  return (
                                    <div className="p-2 rounded-lg bg-card/95 border border-border shadow-lg text-[10px] space-y-0.5 font-mono">
                                      <p className="font-bold text-foreground">{d.symbol} ({d.date})</p>
                                      <p className={d.pnl >= 0 ? "text-emerald-500 font-bold" : "text-rose-500 font-bold"}>
                                        Trade P&L: {formatMoney(d.pnl)}
                                      </p>
                                      <p className="text-muted-foreground">Cumulative: {formatMoney(d.equity)}</p>
                                    </div>
                                  );
                                }}
                              />
                              <Area
                                type="monotone"
                                dataKey="equity"
                                stroke={isProfitable ? "#10b981" : "#f43f5e"}
                                strokeWidth={2}
                                fillOpacity={1}
                                fill={`url(#equityGrad-${strat.id})`}
                              />
                            </AreaChart>
                          </ResponsiveContainer>
                        ) : (
                          <div className="h-full flex flex-col items-center justify-center text-center p-3">
                            <BarChart3 size={20} className="text-muted-foreground opacity-40 mb-1" />
                            <p className="text-[10px] text-muted-foreground">
                              {setupEquityData.length === 1
                                ? `1 trade logged (${formatMoney(setupEquityData[0].pnl)}) • Log more to plot curve`
                                : "Log trades to plot equity trajectory"}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Trades Feed */}
              <div className="rounded-xl border border-border bg-secondary/10 p-3 space-y-2 max-h-[340px] overflow-y-auto custom-scrollbar">
                {strat.matchingTrades && strat.matchingTrades.length > 0 ? (
                  strat.matchingTrades.map((trade: any, idx: number) => {
                    const pnl = Number(trade.realizedPnl ?? trade.pnl ?? 0);
                    const isWin = pnl >= 0;
                    const side = trade.side || trade.action || "BUY";
                    const isBuy = side.toUpperCase().includes("BUY");
                    const tradeDate = trade.entryDate || trade.createdAt || trade.date || "";
                    const formattedDate = tradeDate ? new Date(tradeDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "Recent";
                    const userNote = trade.notes || trade.comment || trade.positiveNotes || trade.negativeNotes || "";

                    return (
                      <Link
                        key={trade.id || idx}
                        href={`/dashboard/journal?trade=${trade.id}&account=${trade.accountId || activeAccountId || ""}`}
                        className="p-3 rounded-xl border border-border bg-card hover:bg-secondary/40 hover:border-primary/40 transition-all block group/trade cursor-pointer shadow-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className={`px-1.5 py-0.5 text-[9px] font-mono font-bold rounded ${isBuy ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20" : "bg-rose-500/10 text-rose-500 border border-rose-500/20"}`}>
                              {side}
                            </span>
                            <span className="font-bold text-xs text-foreground font-mono group-hover/trade:text-primary transition-colors">
                              {trade.symbol || "UNKNOWN"}
                            </span>
                            <span className="text-[10px] text-muted-foreground font-mono">
                              {formattedDate}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className={`font-mono font-bold text-xs ${isWin ? "text-emerald-500" : "text-rose-500"}`}>
                              {formatMoney(pnl)}
                            </span>
                            <ArrowUpRight size={13} className="text-muted-foreground group-hover/trade:text-primary transition-colors" />
                          </div>
                        </div>

                        {userNote && (
                          <p className="text-[11px] text-muted-foreground italic mt-1.5 bg-secondary/30 p-1.5 rounded border border-border/50 line-clamp-2">
                            &ldquo;{userNote}&rdquo;
                          </p>
                        )}

                        <div className="flex items-center justify-between mt-1.5 pt-1 border-t border-border/40 text-[9px] text-muted-foreground">
                          <span>{trade.rulesFollowed === false ? "⚠️ Rule Violation Logged" : "✓ Execution plan followed"}</span>
                          <span className="text-primary font-medium group-hover/trade:underline">Click to view in Trade Log →</span>
                        </div>
                      </Link>
                    );
                  })
                ) : (
                  <div className="text-center py-8 space-y-2">
                    <BarChart3 size={24} className="mx-auto text-muted-foreground opacity-40" />
                    <p className="text-xs font-semibold text-foreground">No trades logged with this playbook yet</p>
                    <p className="text-[11px] text-muted-foreground max-w-xs mx-auto">
                      No logged trades for this setup yet. When you select &ldquo;{strat.name}&rdquo; in the Log Trade modal, this live analysis will automatically track your performance.
                    </p>
                    <div className="pt-2">
                      <LogTradeModal
                        customTrigger={
                          <button
                            type="button"
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-foreground text-background text-xs font-semibold cursor-pointer"
                          >
                            <Plus size={12} />
                            <span>Log Trade with this Setup</span>
                          </button>
                        }
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const selectedStrategy = liveStrategies.find((s) => s.id === selectedStrategyId);

  return (
    <div className="min-h-[calc(100vh-80px)] w-full bg-background text-foreground space-y-6 pb-12">
      {/* Hidden file input for screenshot upload */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleScreenshotUpload}
        accept="image/*"
        className="hidden"
      />

      {selectedStrategy ? (
        renderPlaybookDetailView(selectedStrategy)
      ) : (
        <>
          {/* ========================================================================= */}
          {/* HEADER TITLE, VIEW TOGGLE, CURRENCY SLIDER & FILTERS                      */}
          {/* ========================================================================= */}
          <div className="space-y-3">
            {/* Row 1: Heading + Account Pill + Grid/List View Toggle & Currency Symbol Slider */}
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-border/80">
              <div className="flex items-center gap-2 min-w-0">
                <HeadingTooltip tip="Build, organize, and track your custom trading setups and rule checklists to see which setups generate your real edge." side="bottom">
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground shrink-0">
                    Playbook
                  </h1>
                </HeadingTooltip>
                {(String(userTier || "basic").toLowerCase() === "pro" || String(userTier || "basic").toLowerCase() === "premium") && (
                  <span className="text-[11px] font-bold tracking-wider font-mono uppercase text-violet-600 dark:text-violet-400 select-none shrink-0">
                    ADV
                  </span>
                )}
                <span className="px-2 py-0.5 rounded-lg text-[11px] sm:text-xs font-semibold bg-secondary text-foreground border border-border flex items-center gap-1.5 truncate" suppressHydrationWarning>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                  <span className="truncate" suppressHydrationWarning>
                    {mounted ? getAccountName(activeAccountId) : "Primary Account"}
                  </span>
                </span>
              </div>

              {/* Controls beside heading: Grid/List Toggle, Currency Symbol Slider, Missed Trades */}
              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                {/* Currency Symbol Slider ($ / ₹) */}
                <button
                  type="button"
                  onClick={toggleCurrency}
                  title="Toggle Currency (USD / INR)"
                  aria-label="Toggle Currency"
                  className="relative inline-flex items-center p-0.5 rounded-xl bg-secondary/80 border border-border cursor-pointer shadow-xs"
                >
                  <span
                    className={`px-2 py-1 rounded-lg text-xs font-mono font-bold transition-all ${
                      currency === "INR"
                        ? "bg-foreground text-background shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    ₹
                  </span>
                  <span
                    className={`px-2 py-1 rounded-lg text-xs font-mono font-bold transition-all ${
                      currency === "USD"
                        ? "bg-foreground text-background shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    $
                  </span>
                </button>

                {/* Grid / List View Toggle */}
                <div className="inline-flex items-center p-0.5 rounded-xl bg-secondary/80 border border-border">
                  <button
                    type="button"
                    onClick={() => setViewMode("grid")}
                    className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                      viewMode === "grid"
                        ? "bg-foreground text-background shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                    title="Grid Cards View"
                    aria-label="Grid View"
                  >
                    <LayoutGrid size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("table")}
                    className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                      viewMode === "table"
                        ? "bg-foreground text-background shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                    title="List View"
                    aria-label="List View"
                  >
                    <List size={14} />
                  </button>
                </div>
              </div>
            </div>

            {/* Filter Controls Row (Below Heading) */}
            <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5">
              {/* Status Tabs: All, Active, Paused, Archived */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:pb-0">
                {[
                  { id: "all", label: `All setups ${counts.all}` },
                  { id: "active", label: `Active (${counts.active})` },
                  { id: "paused", label: `Paused (${counts.paused})` },
                  { id: "archived", label: `Archived (${counts.archived})` },
                ].map((tab) => {
                  const isActive = statusFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setStatusFilter(tab.id as any)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                        isActive
                          ? "bg-foreground text-background shadow-xs"
                          : "bg-secondary/60 hover:bg-secondary text-muted-foreground hover:text-foreground border border-border/80"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* Search Bar, Compact Sort Dropdown & Icon-Only + Button */}
              <div className="flex items-center gap-1.5">
                <div className="relative flex-1 sm:w-52">
                  <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="Search setups..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-secondary/50 border border-border rounded-xl pl-8 pr-2.5 py-1.5 text-xs outline-none focus:border-foreground transition-colors"
                  />
                </div>

                <div className="flex items-center gap-1 text-[11px] text-muted-foreground bg-secondary/50 border border-border rounded-xl px-2 py-1.5 shrink-0">
                  <span className="hidden sm:inline">Sort:</span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="bg-transparent text-[11px] font-semibold text-foreground outline-none cursor-pointer max-w-[92px] sm:max-w-none"
                  >
                    <option value="name" className="bg-card text-foreground">Name A-Z</option>
                    <option value="pnl" className="bg-card text-foreground">Realized P&L</option>
                    <option value="winRate" className="bg-card text-foreground">Win Rate</option>
                    <option value="trades" className="bg-card text-foreground">Trade Count</option>
                    <option value="missed" className="bg-card text-foreground">Missed Trades</option>
                  </select>
                </div>

                {/* Compact + New Setup / Locked Icon Button beside Sort */}
                <button
                  type="button"
                  onClick={handleOpenCreateDrawer}
                  aria-label={isPlaybookLimitReached ? "Playbook limit reached — Get Pro" : "New setup"}
                  title={
                    isPlaybookLimitReached
                      ? `Locked (${liveStrategies.length}/${maxPlaybooks}) — Get Pro to unlock more`
                      : "New setup"
                  }
                  className={`inline-flex items-center justify-center rounded-xl transition-all active:scale-95 cursor-pointer shadow-xs shrink-0 ${
                    isPlaybookLimitReached
                      ? "h-8 px-2.5 gap-1.5 bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 hover:bg-amber-500/25 text-[11px] font-bold"
                      : "w-8 h-8 bg-foreground text-background hover:bg-foreground/90"
                  }`}
                >
                  {isPlaybookLimitReached ? (
                    <>
                      <Lock size={13} strokeWidth={2.5} />
                      <span className="hidden sm:inline">
                        {effectiveTier === "basic" ? "Get Pro" : "Locked"}
                      </span>
                    </>
                  ) : (
                    <Plus size={15} strokeWidth={2.5} />
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* ========================================================================= */}
          {/* VIEW MODE 1: GRID CARDS VIEW (NO SHUFFLE ANIMATION, CLEAN & CLICKABLE)   */}
          {/* ========================================================================= */}
          {viewMode === "grid" && (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {filteredStrategies.map((strat) => {
                const colorCfg = COLOR_MAP[strat.avatarColor] || COLOR_MAP.emerald;
                const isProfit = strat.realizedPnl >= 0;

                return (
                  <motion.div
                    key={strat.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    onClick={() => {
                      setActiveStrategyId(strat.id);
                      setSelectedStrategyId(strat.id);
                    }}
                    className="group relative rounded-2xl border border-border bg-card p-5 shadow-xs transition-all flex flex-col justify-between hover:shadow-md cursor-pointer hover:border-foreground/30"
                  >
                    <div>
                      {/* Card Header: Avatar Initial, Title, Subtitle & Realized PnL */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          {/* Square Letter Initial Avatar */}
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center border shrink-0 ${colorCfg.bg} ${colorCfg.text} ${colorCfg.border}`}
                          >
                            {renderStrategyIcon(strat.name, strat.id, 16, strat.avatarIcon)}
                          </div>

                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <h3 className="font-bold text-foreground text-sm truncate leading-snug group-hover:text-primary transition-colors">
                                {strat.name}
                              </h3>
                              {strat.status === "paused" && (
                                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-500 border border-amber-500/20 font-bold">
                                  Paused
                                </span>
                              )}
                              {strat.status === "archived" && (
                                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-secondary text-muted-foreground border border-border">
                                  Archived
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-muted-foreground mt-0.5">
                              {strat.executedCount} {strat.executedCount === 1 ? "trade" : "trades"} logged
                            </p>
                          </div>
                        </div>

                        {/* Realized PnL Display */}
                        <div className="text-right shrink-0">
                          <span
                            className={`font-mono font-extrabold text-sm whitespace-nowrap ${
                              isProfit ? "text-emerald-500 dark:text-emerald-400" : "text-rose-500 dark:text-rose-400"
                            }`}
                          >
                            <span className="inline-block whitespace-nowrap">{formatMoney(strat.realizedPnl)}</span>
                          </span>
                          <span className="block text-[10px] font-mono text-muted-foreground">
                            {strat.timeframe}
                          </span>
                        </div>
                      </div>

                      {/* Description Preview */}
                      {strat.description && (
                        <p className="text-xs text-muted-foreground line-clamp-2 mt-3 leading-relaxed">
                          {strat.description}
                        </p>
                      )}

                      {/* Core Metrics Row */}
                      <div className="grid grid-cols-3 gap-2 py-4 my-2 border-y border-border/70 items-center">
                        <div className="flex items-center gap-2">
                          {renderWinRateRing(strat.winRate, strat.avatarColor)}
                          <div className="hidden sm:block">
                            <span className="text-[10px] text-muted-foreground uppercase font-bold block">
                              Win rate
                            </span>
                            <span className="font-mono text-xs font-bold text-foreground">
                              {strat.winRate}%
                            </span>
                          </div>
                        </div>

                        <div className="text-center border-x border-border/70 px-2">
                          <span className="text-[10px] text-muted-foreground uppercase font-bold block">
                            Profit factor
                          </span>
                          <span className="font-mono text-sm font-bold text-foreground mt-0.5 block">
                            {strat.profitFactor.toFixed(1)}
                          </span>
                        </div>

                        <div className="text-right min-w-0">
                          <span className="text-[10px] text-muted-foreground uppercase font-bold block truncate">
                            Expectancy
                          </span>
                          <span
                            className={`font-mono text-sm font-bold mt-0.5 block whitespace-nowrap ${
                              strat.expectancy >= 0 ? "text-foreground" : "text-rose-500"
                            }`}
                          >
                            <span className="inline-block whitespace-nowrap">{formatMoney(strat.expectancy)}</span>
                          </span>
                        </div>
                      </div>

                      {/* Rules Followed Progress Bar */}
                      <div className="space-y-1.5 pt-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[11px] text-muted-foreground font-medium">Rules followed</span>
                          <span className="font-mono text-xs font-bold text-foreground">
                            {strat.rulesFollowedPct}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-700 ${colorCfg.bar}`}
                            style={{ width: `${Math.min(strat.rulesFollowedPct, 100)}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Card Action Footer */}
                    <div className="flex items-center justify-between gap-2 pt-4 mt-3 border-t border-border/70">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveStrategyId(strat.id);
                          setSelectedStrategyId(strat.id);
                        }}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline cursor-pointer"
                      >
                        <BookOpen size={13} />
                        <span>View Details →</span>
                      </button>

                      <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => handleOpenEditDrawer(strat)}
                          className="p-1.5 text-muted-foreground hover:text-foreground rounded-lg hover:bg-secondary transition-colors cursor-pointer"
                          title="Edit Setup"
                        >
                          <Edit3 size={13} />
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            handleToggleStatus(
                              strat.id,
                              strat.status === "active" ? "paused" : "active"
                            )
                          }
                          className="p-1.5 text-muted-foreground hover:text-foreground rounded-lg hover:bg-secondary transition-colors cursor-pointer"
                          title={strat.status === "active" ? "Pause Setup" : "Activate Setup"}
                        >
                          {strat.status === "active" ? <PauseCircle size={13} /> : <PlayCircle size={13} />}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteSetup(strat.id)}
                          className="p-1.5 text-muted-foreground hover:text-rose-500 rounded-lg hover:bg-secondary transition-colors cursor-pointer"
                          title="Delete Setup"
                        >
                          <Trash2 size={13} />
                        </button>

                        <LogTradeModal
                          customTrigger={
                            <button
                              type="button"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-secondary hover:bg-secondary/80 text-foreground text-xs font-bold border border-border transition-all cursor-pointer shadow-xs ml-1"
                            >
                              <Plus size={12} />
                              <span>Log</span>
                            </button>
                          }
                        />
                      </div>
                    </div>
                  </motion.div>
                );
              })}

          {/* "+ Create your own setup" Card (Screenshot 1) */}
          <button
            type="button"
            onClick={handleOpenCreateDrawer}
            className={`rounded-2xl border-2 border-dashed p-8 flex flex-col items-center justify-center text-center transition-all cursor-pointer group min-h-[260px] ${
              isPlaybookLimitReached
                ? "border-amber-500/35 bg-amber-500/5 hover:bg-amber-500/10"
                : "border-border/80 hover:border-foreground/40 bg-card/40 hover:bg-secondary/30"
            }`}
          >
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-all mb-3 ${
                isPlaybookLimitReached
                  ? "bg-amber-500/15 text-amber-500"
                  : "bg-secondary text-muted-foreground group-hover:text-foreground group-hover:bg-foreground group-hover:text-background"
              }`}
            >
              {isPlaybookLimitReached ? <Lock size={18} strokeWidth={2.5} /> : <Plus size={18} strokeWidth={2.5} />}
            </div>
            <h4 className="font-bold text-sm text-foreground group-hover:text-foreground">
              {isPlaybookLimitReached
                ? `Playbook Limit Reached (${liveStrategies.length}/${maxPlaybooks})`
                : "Create your own setup"}
            </h4>
            <p className="text-xs text-muted-foreground mt-1">
              {isPlaybookLimitReached
                ? effectiveTier === "basic"
                  ? "Get Pro to unlock up to 10 playbooks"
                  : effectiveTier === "pro"
                  ? "Get Premium to unlock unlimited* playbooks"
                  : "Fair-use limit reached"
                : "Or start from a template"}
            </p>
            {isPlaybookLimitReached && effectiveTier !== "premium" && (
              <span className="mt-3 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-[11px] font-bold text-amber-600 dark:text-amber-400">
                Get {effectiveTier === "basic" ? "Pro" : "Premium"} to Unlock
              </span>
            )}
          </button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* VIEW MODE 2: HIGH-DENSITY TABLE VIEW (SCREENSHOT 3 MATCHED)               */}
      {/* ========================================================================= */}
      {viewMode === "table" && (
        <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-border bg-secondary/40 text-[11px] font-mono text-muted-foreground uppercase">
                  <th className="py-3 px-4 font-bold">Playbook Name</th>
                  <th className="py-3 px-4 font-bold text-center">Trades</th>
                  <th className="py-3 px-4 font-bold text-center">Expectancy</th>
                  <th className="py-3 px-4 font-bold text-center">Win Rate</th>
                  <th className="py-3 px-4 font-bold text-center">Profit Factor</th>
                  <th className="py-3 px-4 font-bold text-center">Rules Followed</th>
                  <th className="py-3 px-4 font-bold text-center">Missed Trades</th>
                  <th className="py-3 px-4 font-bold text-right">Net P&L</th>
                  <th className="py-3 px-4 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filteredStrategies.map((strat) => {
                  const colorCfg = COLOR_MAP[strat.avatarColor] || COLOR_MAP.emerald;
                  const isProfit = strat.realizedPnl >= 0;

                  return (
                    <tr
                      key={strat.id}
                      className="hover:bg-secondary/40 transition-colors group cursor-pointer"
                      onClick={() => {
                        setActiveStrategyId(strat.id);
                        setSelectedStrategyId(strat.id);
                      }}
                    >
                      {/* Name + Avatar */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-7 h-7 rounded-lg flex items-center justify-center border shrink-0 ${colorCfg.bg} ${colorCfg.text} ${colorCfg.border}`}
                          >
                            {renderStrategyIcon(strat.name, strat.id, 14, strat.avatarIcon)}
                          </div>
                          <div>
                            <span className="font-bold text-foreground text-xs block group-hover:underline">
                              {strat.name}
                            </span>
                            <span className="text-[10px] text-muted-foreground font-mono">
                              {strat.timeframe} • {strat.category}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Executed Trades */}
                      <td className="py-3.5 px-4 text-center font-mono font-semibold text-foreground">
                        {strat.executedCount}
                      </td>

                      {/* Expectancy */}
                      <td className="py-3.5 px-4 text-center font-mono font-semibold whitespace-nowrap">
                        <span className={`whitespace-nowrap ${strat.expectancy >= 0 ? "text-foreground" : "text-rose-500"}`}>
                          {formatMoney(strat.expectancy)}
                        </span>
                      </td>

                      {/* Win Rate */}
                      <td className="py-3.5 px-4 text-center">
                        <span className="font-mono font-bold text-xs px-2 py-0.5 rounded-full bg-secondary border border-border">
                          {strat.winRate}%
                        </span>
                      </td>

                      {/* Profit Factor */}
                      <td className="py-3.5 px-4 text-center font-mono font-semibold text-foreground">
                        {strat.profitFactor.toFixed(2)}
                      </td>

                      {/* Rules Followed */}
                      <td className="py-3.5 px-4 text-center">
                        <div className="inline-flex items-center gap-2">
                          <div className="w-16 h-1.5 rounded-full bg-secondary overflow-hidden">
                            <div
                              className={`h-full ${colorCfg.bar}`}
                              style={{ width: `${Math.min(strat.rulesFollowedPct, 100)}%` }}
                            />
                          </div>
                          <span className="font-mono text-[11px] text-muted-foreground font-semibold">
                            {strat.rulesFollowedPct}%
                          </span>
                        </div>
                      </td>

                      {/* Missed Trades */}
                      <td className="py-3.5 px-4 text-center font-mono text-muted-foreground">
                        {strat.missedTradesCount}
                      </td>

                      {/* Net Realized PnL */}
                      <td className="py-3.5 px-4 text-right font-mono font-bold whitespace-nowrap">
                        <span className={`whitespace-nowrap ${isProfit ? "text-emerald-500" : "text-rose-500"}`}>
                          {formatMoney(strat.realizedPnl)}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenEditDrawer(strat)}
                            className="p-1 text-muted-foreground hover:text-foreground rounded transition-colors cursor-pointer"
                            title="Edit Setup"
                          >
                            <Edit3 size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteSetup(strat.id)}
                            className="p-1 text-muted-foreground hover:text-rose-500 rounded transition-colors cursor-pointer"
                            title="Delete Setup"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
        </>
      )}

      {/* ========================================================================= */}
      {/* SLIDE-OVER DRAWER: "CREATE NEW SETUP" / "EDIT SETUP" (OPENS FROM RIGHT)    */}
      {/* ========================================================================= */}
      {mounted && typeof document !== "undefined" && createPortal(
        <AnimatePresence>
          {isDrawerOpen && (
            <div className="fixed inset-0 z-[100] overflow-hidden flex items-end justify-center md:items-stretch md:justify-end">
              {/* Backdrop */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsDrawerOpen(false)}
                className="fixed inset-0 bg-background/80 backdrop-blur-xs transition-opacity"
              />

              {/* Bottom-sheet on Mobile, Slide-over Drawer on Desktop */}
              <motion.div
                initial={
                  typeof window !== "undefined" && window.innerWidth < 768
                    ? { y: "100%", opacity: 0.9 }
                    : { x: "100%" }
                }
                animate={{ x: 0, y: 0, opacity: 1 }}
                exit={
                  typeof window !== "undefined" && window.innerWidth < 768
                    ? { y: "100%", opacity: 0.9 }
                    : { x: "100%" }
                }
                transition={{ type: "spring", damping: 28, stiffness: 300 }}
                className="relative w-full md:max-w-lg bg-card border-t md:border-t-0 md:border-l border-border rounded-t-3xl md:rounded-none max-h-[92vh] md:max-h-none md:h-full shadow-2xl flex flex-col z-10 overflow-hidden"
              >
              {/* Mobile Drag Handle */}
              <div className="md:hidden flex justify-center pt-2.5 pb-1 shrink-0">
                <div className="w-10 h-1 rounded-full bg-border" />
              </div>
              {/* Drawer Header */}
              <div className="px-5 py-4 md:p-6 border-b border-border flex items-center justify-between shrink-0">
                <div>
                  <h2 className="text-lg font-bold text-foreground">
                    {editingStrategyId ? "Edit Setup" : "Create new setup"}
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Define structured rules to audit your execution quality.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsTemplateModalOpen(true)}
                    className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                  >
                    Start from template
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsDrawerOpen(false)}
                    className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              {/* Drawer Scrollable Body */}
              <form onSubmit={handleSaveSetup} className="flex-1 overflow-y-auto p-6 space-y-5 custom-scrollbar">
                {/* SETUP IDENTITY CARD */}
                <div className="p-4 rounded-2xl border border-border/80 bg-secondary/20 space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-mono uppercase font-bold text-muted-foreground tracking-wider block">
                      Setup Name
                    </label>
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold font-mono text-base border shrink-0 transition-colors ${
                          COLOR_MAP[formColor].bg
                        } ${COLOR_MAP[formColor].text} ${COLOR_MAP[formColor].border}`}
                      >
                        {renderStrategyIcon(formName, undefined, 18, formIcon)}
                      </div>
                      <input
                        type="text"
                        placeholder="e.g. Mother candle breakout"
                        maxLength={60}
                        value={formName}
                        onChange={(e) => {
                          setFormName(e.target.value);
                          if (!formInitial || formInitial === formName.charAt(0).toUpperCase()) {
                            setFormInitial(e.target.value.charAt(0).toUpperCase());
                          }
                        }}
                        required
                        className="flex-1 bg-card border border-border rounded-xl px-3.5 py-2.5 text-xs text-foreground outline-none focus:border-primary transition-colors font-semibold"
                      />
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Pick a clear name—you can select it whenever logging or importing trades.
                    </p>
                  </div>

                  {/* ICON PICKER */}
                  <div className="space-y-2">
                    <label className="text-[10px] font-mono uppercase font-bold text-muted-foreground tracking-wider block">
                      Strategy Icon
                    </label>
                    <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
                      {STRATEGY_ICONS.map((ic) => {
                        const active = formIcon === ic.key;
                        return (
                          <button
                            key={ic.key}
                            type="button"
                            onClick={() => setFormIcon(ic.key)}
                            title={ic.label}
                            className={`h-9 rounded-xl flex items-center justify-center border transition-all cursor-pointer ${
                              active
                                ? `${COLOR_MAP[formColor].bg} ${COLOR_MAP[formColor].text} ${COLOR_MAP[formColor].border} ring-1 ring-foreground/30 scale-105 shadow-xs`
                                : "bg-card/80 border-border/70 text-muted-foreground hover:text-foreground hover:bg-card"
                            }`}
                          >
                            {renderStrategyIcon("", undefined, 15, ic.key)}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* COLOR PALETTE */}
                  <div className="space-y-2">
                    <label className="text-[10px] font-mono uppercase font-bold text-muted-foreground tracking-wider block">
                      Accent Color
                    </label>
                    <div className="flex items-center gap-2.5">
                      {(["emerald", "sky", "purple", "amber", "rose", "indigo"] as SetupColor[]).map((c) => {
                        const isSelected = formColor === c;
                        return (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setFormColor(c)}
                            className={`w-7 h-7 rounded-full transition-all cursor-pointer border-2 border-card ${
                              isSelected ? "ring-2 ring-foreground ring-offset-2 ring-offset-background scale-110" : "opacity-75 hover:opacity-100"
                            }`}
                            style={{ backgroundColor: COLOR_MAP[c].ring }}
                            title={COLOR_MAP[c].label}
                          />
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* DESCRIPTION */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-mono uppercase font-bold text-muted-foreground tracking-wider block">
                    Description
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Trade the break of the first 15-minute candle high or low..."
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    className="w-full bg-secondary/40 border border-border rounded-xl p-3 text-xs text-foreground outline-none focus:border-primary transition-colors resize-none"
                  />
                </div>

                {/* TIMEFRAME & CATEGORY */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono uppercase font-bold text-muted-foreground block">
                      Timeframe
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 15m, 5m, 1h"
                      value={formTimeframe}
                      onChange={(e) => setFormTimeframe(e.target.value)}
                      className="w-full bg-secondary/40 border border-border rounded-xl px-3 py-2 text-xs outline-none focus:border-primary font-mono font-semibold"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono uppercase font-bold text-muted-foreground block">
                      Category
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Breakout, Reversal"
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value)}
                      className="w-full bg-secondary/40 border border-border rounded-xl px-3 py-2 text-xs outline-none focus:border-primary font-medium"
                    />
                  </div>
                </div>

                {/* RISK : REWARD, INVALIDATION & TARGET LEVEL */}
                <div className="p-4 rounded-2xl border border-border/80 bg-secondary/20 space-y-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono uppercase font-bold text-muted-foreground tracking-wider">
                      Risk : Reward &amp; Execution Marks
                    </span>
                    <span className="text-[10px] font-mono text-muted-foreground">Optional</span>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-mono uppercase font-bold text-muted-foreground block">
                      Target Risk : Reward Ratio
                    </label>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {["1 : 1.5", "1 : 2.0", "1 : 2.5", "1 : 3.0", "1 : 4.0"].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setFormRiskReward(preset)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold border transition-all cursor-pointer ${
                            formRiskReward.trim() === preset
                              ? "bg-primary/15 text-primary border-primary/40 shadow-xs"
                              : "bg-card border-border/70 text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          {preset}
                        </button>
                      ))}
                      <input
                        type="text"
                        placeholder="Custom (e.g. 1 : 2.5)"
                        value={formRiskReward}
                        onChange={(e) => setFormRiskReward(e.target.value)}
                        className="flex-1 min-w-[110px] bg-card border border-border rounded-lg px-2.5 py-1 text-[11px] font-mono font-semibold text-foreground outline-none focus:border-primary"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-mono uppercase font-bold text-rose-500 block">
                        Invalidation / Stop Loss
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Below signal candle low"
                        value={formStopLossMark}
                        onChange={(e) => setFormStopLossMark(e.target.value)}
                        className="w-full bg-card border border-border rounded-xl px-3 py-2 text-xs text-foreground outline-none focus:border-rose-500/60"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-mono uppercase font-bold text-emerald-500 block">
                        Target Level
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Next liquidity high / 2.5R"
                        value={formTargetMark}
                        onChange={(e) => setFormTargetMark(e.target.value)}
                        className="w-full bg-card border border-border rounded-xl px-3 py-2 text-xs text-foreground outline-none focus:border-emerald-500/60"
                      />
                    </div>
                  </div>
                </div>

                {/* GROUPED RULES MANAGER (Entry criteria, Exit rules, Risk rules) */}
                <div className="space-y-4 pt-2">
                  <div className="flex items-center justify-between border-b border-border pb-1.5">
                    <span className="text-[11px] font-mono uppercase font-bold text-muted-foreground tracking-wider">
                      Strategy Rules & Criteria
                    </span>
                    <button
                      type="button"
                      onClick={handleAddCustomRuleGroup}
                      className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <Plus size={12} />
                      <span>Add rule group</span>
                    </button>
                  </div>

                  {formRuleGroups.map((group) => (
                    <div key={group.id} className="space-y-2">
                      <div className="flex items-center justify-between text-xs font-bold text-foreground">
                        <span className="capitalize">{group.title}</span>
                        <button
                          type="button"
                          onClick={() => handleAddRuleToGroup(group.id)}
                          className="text-[11px] text-muted-foreground hover:text-foreground font-mono flex items-center gap-1 cursor-pointer"
                        >
                          <Plus size={11} /> Add rule
                        </button>
                      </div>

                      <div className="space-y-2">
                        {group.rules.map((rule, rIdx) => (
                          <div key={rIdx} className="flex items-center gap-2">
                            <span className="text-muted-foreground text-xs select-none">•</span>
                            <input
                              type="text"
                              value={rule}
                              placeholder={`Rule ${rIdx + 1}...`}
                              onChange={(e) =>
                                handleUpdateRuleInGroup(group.id, rIdx, e.target.value)
                              }
                              className="flex-1 bg-secondary/30 border border-border rounded-xl px-3 py-2 text-xs outline-none focus:border-foreground transition-colors"
                            />
                            {group.rules.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleRemoveRuleFromGroup(group.id, rIdx)}
                                className="p-1.5 text-muted-foreground hover:text-rose-500 rounded transition-colors cursor-pointer"
                              >
                                <Trash2 size={12} />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Drawer Footer Buttons */}
                <div className="pt-4 border-t border-border flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setIsDrawerOpen(false)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-muted-foreground hover:text-foreground bg-secondary hover:bg-secondary/80 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 transition-all cursor-pointer shadow-sm"
                  >
                    {editingStrategyId ? "Save changes" : "Create setup"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>,
      document.body
    )}

      {/* ========================================================================= */}
      {/* MODAL: "START FROM TEMPLATE" PICKER                                       */}
      {/* ========================================================================= */}
      {mounted && typeof document !== "undefined" && createPortal(
        <AnimatePresence>
          {isTemplateModalOpen && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsTemplateModalOpen(false)}
                className="fixed inset-0 bg-background/80 backdrop-blur-xs"
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="relative w-full max-w-xl bg-card border border-border rounded-2xl p-6 shadow-2xl space-y-4 z-10"
              >
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div>
                  <h3 className="text-base font-bold text-foreground">Playbook Setup Templates</h3>
                  <p className="text-xs text-muted-foreground">
                    Select a battle-tested rule blueprint to fast-track your setup.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsTemplateModalOpen(false)}
                  className="p-1 rounded-lg text-muted-foreground hover:text-foreground"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1 custom-scrollbar">
                {TEMPLATES.map((tmpl) => {
                  const cfg = COLOR_MAP[tmpl.color];
                  return (
                    <div
                      key={tmpl.name}
                      onClick={() => handleApplyTemplate(tmpl)}
                      className="p-3.5 rounded-xl border border-border bg-secondary/30 hover:bg-secondary hover:border-foreground/40 transition-all cursor-pointer flex items-start gap-3 group"
                    >
                      <div
                        className={`w-9 h-9 rounded-lg flex items-center justify-center font-bold font-mono text-sm border shrink-0 ${cfg.bg} ${cfg.text} ${cfg.border}`}
                      >
                        {tmpl.initial}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <h4 className="font-bold text-foreground text-xs group-hover:text-foreground">
                            {tmpl.name}
                          </h4>
                          <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-card border border-border text-muted-foreground">
                            {tmpl.timeframe}
                          </span>
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1">
                          {tmpl.description}
                        </p>
                        <span className="text-[10px] text-muted-foreground font-mono mt-1 block">
                          {tmpl.ruleGroups.reduce((acc, g) => acc + g.rules.length, 0)} non-negotiable rules
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>,
      document.body
    )}

      {/* ========================================================================= */}
      {/* MODAL: "LOG MISSED TRADE" (PSYCHOLOGY & FORFEITED EDGE AUDIT)              */}
      {/* ========================================================================= */}
      {mounted && typeof document !== "undefined" && createPortal(
        <AnimatePresence>
          {isMissedModalOpen && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsMissedModalOpen(false)}
                className="fixed inset-0 bg-background/80 backdrop-blur-xs"
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="relative w-full max-w-md bg-card border border-border rounded-2xl p-6 shadow-2xl space-y-4 z-10"
              >
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div>
                  <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                    <Clock size={16} className="text-amber-500" />
                    Log Missed Setup Execution
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Record spotted edge you hesitated on or failed to enter.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsMissedModalOpen(false)}
                  className="p-1 rounded-lg text-muted-foreground hover:text-foreground"
                >
                  <X size={16} />
                </button>
              </div>

              <form onSubmit={handleSaveMissedTrade} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[11px] font-mono uppercase font-bold text-muted-foreground block">
                    Playbook Setup
                  </label>
                  <select
                    value={missedSetupId}
                    onChange={(e) => setMissedSetupId(e.target.value)}
                    className="w-full bg-secondary/50 border border-border rounded-xl px-3 py-2 text-xs outline-none focus:border-foreground"
                    required
                  >
                    {strategies.map((s) => (
                      <option key={s.id} value={s.id} className="bg-card">
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-mono uppercase font-bold text-muted-foreground block">
                    Primary Reason for Missing
                  </label>
                  <select
                    value={missedReason}
                    onChange={(e) => setMissedReason(e.target.value)}
                    className="w-full bg-secondary/50 border border-border rounded-xl px-3 py-2 text-xs outline-none focus:border-foreground"
                  >
                    <option value="Hesitation / Fear of pulling trigger">Hesitation / Fear of pulling trigger</option>
                    <option value="Distracted / Away from trading terminal">Distracted / Away from trading terminal</option>
                    <option value="Limit order not filled by 1-2 ticks">Limit order not filled by 1-2 ticks</option>
                    <option value="Rule ambiguity / Second-guessing criteria">Rule ambiguity / Second-guessing criteria</option>
                    <option value="Chased too late / Adverse risk-reward">Chased too late / Adverse risk-reward</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-mono uppercase font-bold text-muted-foreground block">
                    Estimated Potential P&L Forfeited ({currency})
                  </label>
                  <input
                    type="number"
                    step="any"
                    placeholder="e.g. 3500"
                    value={missedPotentialPnl}
                    onChange={(e) => setMissedPotentialPnl(e.target.value)}
                    className="w-full bg-secondary/50 border border-border rounded-xl px-3 py-2 text-xs outline-none focus:border-foreground font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-mono uppercase font-bold text-muted-foreground block">
                    Trader Reflection Notes
                  </label>
                  <textarea
                    rows={2}
                    placeholder="What emotion blocked the trigger? How will you counter this next time?"
                    value={missedNotes}
                    onChange={(e) => setMissedNotes(e.target.value)}
                    className="w-full bg-secondary/50 border border-border rounded-xl p-3 text-xs outline-none focus:border-foreground resize-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsMissedModalOpen(false)}
                    className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-muted-foreground hover:text-foreground bg-secondary"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded-xl text-xs font-bold text-background bg-foreground hover:bg-foreground/90 shadow-sm"
                  >
                    Log Missed Setup
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>,
      document.body
    )}

      {/* ========================================================================= */}
      {/* MODAL: "STRATEGY BLUEPRINT & RECIPE" (CHART SCREENSHOT & HUD EXECUTION)    */}
      {/* ========================================================================= */}
      {mounted && typeof document !== "undefined" && createPortal(
        <AnimatePresence>
          {isBlueprintModalOpen && currentStrategy && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsBlueprintModalOpen(false)}
                className="fixed inset-0 bg-background/80 backdrop-blur-xs"
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="relative w-full max-w-4xl max-h-[90vh] bg-card border border-border rounded-2xl shadow-2xl flex flex-col z-10 overflow-hidden"
              >
              {/* Modal Header */}
              <div className="p-5 border-b border-border flex items-center justify-between shrink-0 bg-secondary/30">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold font-mono text-sm border shrink-0 ${
                      COLOR_MAP[currentStrategy.avatarColor]?.bg
                    } ${COLOR_MAP[currentStrategy.avatarColor]?.text} ${
                      COLOR_MAP[currentStrategy.avatarColor]?.border
                    }`}
                  >
                    {renderStrategyIcon(currentStrategy.name, currentStrategy.id, 16, currentStrategy.avatarIcon)}
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-foreground">
                      {currentStrategy.name} Blueprint
                    </h3>
                    <span className="text-[11px] text-muted-foreground font-mono">
                      {currentStrategy.timeframe} • {currentStrategy.category}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border bg-card hover:bg-secondary text-xs font-semibold cursor-pointer"
                  >
                    <Camera size={13} />
                    <span>Upload Chart</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsBlueprintModalOpen(false)}
                    className="p-1 rounded-lg text-muted-foreground hover:text-foreground"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              {/* Modal Body */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
                {/* Visual Chart Blueprint Area */}
                <div className="rounded-xl border border-border bg-secondary/20 p-4 flex flex-col items-center justify-center overflow-hidden min-h-[260px]">
                  {currentStrategy.screenshotUrl ? (
                    <div className="relative w-full max-h-[380px] flex items-center justify-center rounded-lg overflow-hidden border border-border">
                      <img
                        src={currentStrategy.screenshotUrl}
                        alt={currentStrategy.name}
                        className="w-full h-full object-contain max-h-[380px]"
                      />
                    </div>
                  ) : (
                    <div className="text-center py-8 space-y-2">
                      <ImageIcon size={32} className="mx-auto text-muted-foreground opacity-60" />
                      <h4 className="text-xs font-bold text-foreground">No Chart Blueprint Attached</h4>
                      <p className="text-[11px] text-muted-foreground max-w-xs">
                        Upload an exemplary screenshot marking ideal trigger, invalidation, and profit target.
                      </p>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-foreground text-background text-xs font-semibold cursor-pointer"
                      >
                        <UploadCloud size={13} />
                        <span>Upload Screenshot</span>
                      </button>
                    </div>
                  )}

                  {/* Execution Marks HUD */}
                  <div className="w-full mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-3 border-t border-border">
                    <div className="p-2.5 rounded-xl bg-card border border-border">
                      <span className="text-[10px] font-mono uppercase font-bold text-emerald-500 block">
                        Entry Trigger
                      </span>
                      <span className="text-xs font-semibold text-foreground mt-0.5 block truncate">
                        {currentStrategy.entryPriceMark || "Breakout confirmation"}
                      </span>
                    </div>

                    <div className="p-2.5 rounded-xl bg-card border border-border">
                      <span className="text-[10px] font-mono uppercase font-bold text-rose-500 block">
                        Invalidation / Stop
                      </span>
                      <span className="text-xs font-semibold text-foreground mt-0.5 block truncate">
                        {currentStrategy.stopLossMark || "Beyond invalidation wick"}
                      </span>
                    </div>

                    <div className="p-2.5 rounded-xl bg-card border border-border">
                      <span className="text-[10px] font-mono uppercase font-bold text-emerald-500 block">
                        Target Level
                      </span>
                      <span className="text-xs font-semibold text-foreground mt-0.5 block truncate">
                        {currentStrategy.targetMark || "2.0R trailing target"}
                      </span>
                    </div>

                    <div className="p-2.5 rounded-xl bg-card border border-border">
                      <span className="text-[10px] font-mono uppercase font-bold text-muted-foreground block">
                        Risk : Reward
                      </span>
                      <span className="text-xs font-mono font-bold text-foreground mt-0.5 block">
                        {currentStrategy.riskRewardRatio || "1 : 2.0"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Grouped Rules Audit Checklist */}
                <div className="space-y-4">
                  <h4 className="text-xs font-mono uppercase font-bold text-muted-foreground tracking-wider">
                    Non-Negotiable Execution Commandments
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {currentStrategy.ruleGroups.map((group) => (
                      <div
                        key={group.id}
                        className="p-4 rounded-xl border border-border bg-card space-y-2.5"
                      >
                        <h5 className="font-bold text-xs text-foreground capitalize flex items-center gap-1.5">
                          <CheckCircle2 size={13} className="text-emerald-500" />
                          {group.title}
                        </h5>
                        <ul className="space-y-1.5">
                          {group.rules.map((rule, idx) => (
                            <li
                              key={idx}
                              className="text-xs text-muted-foreground leading-relaxed flex items-start gap-1.5"
                            >
                              <span className="text-foreground shrink-0 select-none">•</span>
                              <span>{rule}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="p-4 border-t border-border bg-secondary/30 flex items-center justify-between">
                <span className="text-xs text-muted-foreground font-mono">
                  {currentStrategy.executedCount} Trades Logged with this edge
                </span>
                <button
                  type="button"
                  onClick={() => setIsBlueprintModalOpen(false)}
                  className="px-4 py-1.5 rounded-xl bg-foreground text-background text-xs font-bold"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>,
      document.body
    )}

    <SiteConfirmModal
      open={Boolean(pendingDeleteStratId)}
      title="Delete Playbook Setup?"
      description="This setup and its rules will be permanently removed from your Playbook."
      confirmLabel="Delete Setup"
      tone="danger"
      onConfirm={confirmDeleteSetup}
      onCancel={() => setPendingDeleteStratId(null)}
    />
    </div>
  );
}
