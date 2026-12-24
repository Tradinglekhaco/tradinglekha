"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useTheme } from "next-themes";
import { formatNumberSystem, formatCompactNumber } from "@/lib/utils";
import { useExchangeRate, detectTradeCurrency, convertPnl, getTradeFxRate } from "@/lib/exchange-rate";
import { 
  dedupedFetch, 
  reconcileTrades, 
  invalidateClientCache,
  getTradesFromMemory,
  setTradesInMemory,
  clearTradesMemory,
  hasUserChangePending,
  clearUserChangePending,
  isPageDataStale,
  markPageDataSynced,
  DB_SYNC_INTERVAL_MS,
  getStoredTrades,
  setStoredTrades,
  clearStoredTrades,
} from "@/lib/client-cache";
import { toast } from "sonner";
import { getCurrencyBreakdown, getActiveCurrency, setActiveCurrency, syncDominantCurrency } from "@/lib/currency";
import { getTradeAccountCategory, getUserProfiles, filterTradesByAccount } from "@/lib/trade-accounts";
import { analyzeBehavioralHabits } from "@/lib/behavioral-audit";
import { BlurGlideMenu } from "@/components/microkit/blur-glide-menu";
import { MobileDropdown } from "@/components/mobile/mobile-selectors";
import { playSound } from "@/lib/sound";
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Calendar,
  Calendar as CalendarIcon,
  Filter,
  RefreshCw,
  Target,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ArrowUpRight,
  Activity,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Layers,
  Flame,
  Award,
  X,
  BookOpen,
  ArrowRight,
  Brain,
  Scale,
  Lock,
  Crosshair,
  Gauge,
  Eye,
  EyeOff,
  SlidersHorizontal,
} from "lucide-react";
import {
  AnalyticsFiltersModal,
  AnalyticsFilterState,
  DEFAULT_FILTERS,
} from "@/components/analytics/analytics-filters-modal";
import { AnalyticsFiltersDropdown } from "@/components/analytics/analytics-filters-dropdown";
import { HeadingTooltip } from "@/components/lightswind/tooltip";
const TabOverview = dynamic(
  () => import("@/components/analytics/tab-overview").then((m) => m.TabOverview),
  { ssr: false }
);
const TabPerformance = dynamic(
  () => import("@/components/analytics/tab-performance").then((m) => m.TabPerformance),
  { ssr: false }
);
const TabTime = dynamic(
  () => import("@/components/analytics/tab-time").then((m) => m.TabTime),
  { ssr: false }
);
const TabHabits = dynamic(
  () => import("@/components/analytics/tab-habits").then((m) => m.TabHabits),
  { ssr: false }
);
const TabInsights = dynamic(
  () => import("@/components/analytics/tab-insights").then((m) => m.TabInsights),
  { ssr: false }
);
const TabRisk = dynamic(
  () => import("@/components/analytics/tab-risk").then((m) => m.TabRisk),
  { ssr: false }
);
import { HorizontalTabSlide } from "@/components/motion/horizontal-tab-slide";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  CartesianGrid,
  AreaChart,
  Area,
  ReferenceLine,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar
} from "recharts";
import { motion, AnimatePresence } from "framer-motion";

const AnalyticsSkeleton = () => (
  <div className="space-y-6 animate-pulse">
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="rounded-2xl border border-border bg-card p-3.5 sm:p-5 space-y-3">
          <div className="flex justify-between items-center">
            <div className="h-3 w-16 sm:w-24 bg-muted rounded" />
            <div className="h-4 w-10 sm:w-12 bg-muted/60 rounded" />
          </div>
          <div className="h-6 sm:h-7 w-20 sm:w-28 bg-muted rounded-md" />
          <div className="h-3 w-24 sm:w-32 bg-muted/50 rounded" />
        </div>
      ))}
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-8 rounded-2xl border border-border bg-card p-6 h-80 flex flex-col justify-between">
        <div className="h-4 w-40 bg-muted rounded" />
        <div className="h-48 w-full bg-muted/30 rounded-xl" />
      </div>
      <div className="lg:col-span-4 rounded-2xl border border-border bg-card p-6 h-80 flex flex-col justify-between">
        <div className="h-4 w-32 bg-muted rounded" />
        <div className="h-48 w-full bg-muted/30 rounded-xl" />
      </div>
    </div>
  </div>
);

interface WeekdayEdgeStat {
  name: string;
  winRate: number;
  netPnl: number;
  trades: number;
}

interface HourlyEdgeBucket {
  label: string;
  trades: number;
  wins: number;
  losses: number;
  netPnl: number;
}

interface WorstDayEdgeStat {
  date: string;
  loss: number;
}

const BEHAVIORAL_REMEDIATION: Record<string, {
  rootCause: string;
  bias: string;
  guardrail: string;
  steps: string[];
}> = {
  "Revenge Trading": {
    rootCause: "Urgency to recover losses immediately after a deficit, leading to impulse trades without setup criteria.",
    bias: "Loss Aversion & Amygdala Hijack (Kahneman & Tversky)",
    guardrail: "Hard 2-Loss Daily Lockout: Lock terminal for minimum 2 hours upon absorbing 2 consecutive losses.",
    steps: [
      "Step away from the trading desk immediately after an unexpected loss",
      "Perform a 10-minute nervous system reset (breathing, walk) before reviewing any chart",
      "Require a signed checklist entry before transmitting any subsequent order"
    ]
  },
  "FOMO Entry": {
    rootCause: "Impulsively chasing green/red candles mid-expansion due to fear of missing out on market gains.",
    bias: "Anticipatory Regret & Social Proof Bias",
    guardrail: "Zero-Chase Invalidation Bracket: Refuse any order where stop distance exceeds 1.5x technical setup average.",
    steps: [
      "Only place orders via limit orders at predefined key level pullbacks",
      "Treat missed moves as capital preserved rather than profit missed",
      "Wait for the closing 30 seconds of the confirmation candle before entering"
    ]
  },
  "Missing Stop Loss": {
    rootCause: "Executing market orders without defining a protective stop-loss prior to fill, leaving positions exposed to uncapped tail risk and severe capital drawdown.",
    bias: "Optimism Bias & Denial of Tail Risk",
    guardrail: "Pre-Trade Invalidation Enforcement: No order may be transmitted without hard stop-loss coordinates in the order ticket.",
    steps: [
      "Always calculate and enter stop-loss before calculating quantity",
      "Treat unprotected trades as automatic discipline breaches regardless of outcome",
      "Use platform bracket orders (OCO) so stop-loss is placed simultaneously with entry"
    ]
  },
  "Moved Stop Loss": {
    rootCause: "Widening or canceling stop loss orders when price nears invalidation to avoid realizing a loss.",
    bias: "Disposition Effect & Sunk Cost Fallacy",
    guardrail: "Automated OCO Bracket Enforcement: Stop loss must be sent with entry order and can NEVER be moved wider.",
    steps: [
      "Calculate risk in monetary units before clicking buy/sell",
      "Accept that a hit stop loss is successful risk control, not a personal failure",
      "Disable chart drag-to-modify stops during active trade management"
    ]
  },
  "Overtrading": {
    rootCause: "Excessive execution frequency during choppy regimes driven by restlessness, boredom, or dopamine chasing.",
    bias: "Action Bias & Hyperactive Agency",
    guardrail: "3-Trade Max Quota: Maximum 3 executions per session. Once filled, switch platform to read-only.",
    steps: [
      "Trade only during the primary high-liquidity session window (first 90 mins)",
      "Log expected R:R and confluence count before every order",
      "Review broker commission costs each weekend to quantify churn drag"
    ]
  },
  "Premature Exit": {
    rootCause: "Taking profits too quickly due to anxiety that unrealized gains will reverse, collapsing your profit factor.",
    bias: "Myopic Loss Aversion & Certainty Effect",
    guardrail: "2-Tier Scale-Out Protocol: Take 40% at 1.5R to lock baseline profit, move stop to BE, and let remainder run to full target.",
    steps: [
      "Use predetermined limit orders for exits rather than manual market clicks",
      "Switch to higher timeframe during active hold to filter out noise",
      "Compare actual exit price vs initial planned target in your weekly journal"
    ]
  },
  "Oversized Position": {
    rootCause: "Allocating disproportionate lot size after a win streak or to make back a loss rapidly.",
    bias: "Overconfidence Bias & Gambler's Fallacy",
    guardrail: "Fixed 1% Account Risk Model: Position size = (Account Capital × 0.01) / (Entry - Stop Distance).",
    steps: [
      "Always compute position size with the risk calculator prior to opening an order",
      "Never round position sizes up when between lot intervals",
      "Enforce maximum lot caps directly in your broker or execution tool"
    ]
  },
  "Ignored Checklist": {
    rootCause: "Submitting orders without checking mandatory technical preconditions or risk parameters.",
    bias: "Action Bias & Heuristic Substitution",
    guardrail: "Mandatory Pre-Flight Validation: Physically check all 4 criteria before pressing send.",
    steps: [
      "Keep checklist taped to the monitor frame",
      "If 1 criterion is missing, the trade is mathematically invalid",
      "Record checklist completion in trade journal"
    ]
  },
  "Rule Breach / Plan Deviation": {
    rootCause: "Taking unvetted setups, entering outside strategy rules, or deviating from your playbook.",
    bias: "Confirmation Bias & Selective Rationalization",
    guardrail: "Zero-Discretion Entry Gate: A setup is invalid unless all 4 core playbook criteria are satisfied.",
    steps: [
      "Keep your trading rules printed within direct eyesight of your monitors",
      "Grade every trade on execution quality (0-100) independent of whether it won or lost",
      "Mandate a 24-hour timeout after any deliberate rule violation"
    ]
  },
  "Followed Plan Strictly": {
    rootCause: "Disciplined execution conforming strictly to your rules regardless of the trade's P&L outcome.",
    bias: "High Executive Function & Probabilistic Edge Thinking",
    guardrail: "Compound Consistency Routine: Maintain consistent sizing and execution cadence.",
    steps: [
      "Celebrate compliant losses as proof of discipline",
      "Aim for 90%+ plan adherence rate across rolling 50-trade blocks",
      "Document high-conviction compliant trades in your playbook archive"
    ]
  },
  "Patient Confirmation": {
    rootCause: "Waiting for complete candle closes, key level retests, and multi-timeframe confluence before execution.",
    bias: "Delayed Gratification & Impulse Regulation",
    guardrail: "Confirmation Gatekeeper: Only enter after candle close confirmation at defined levels.",
    steps: [
      "Set alerts 5-10 ticks before the level to prepare without premature clicking",
      "Maintain strict refusal to anticipate closes during high-volatility prints",
      "Review win rate on confirmed vs anticipatory entries"
    ]
  },
  "Let Winner Run": {
    rootCause: "Allowing trending setups to reach extended targets without succumbing to the urge to snatch profit.",
    bias: "Asymmetric Upside Capture",
    guardrail: "Trailing Structural Pivots: Trail stops behind swing highs/lows rather than arbitrary fixed dollar amounts.",
    steps: [
      "Trail protective stops behind higher-timeframe swing pivots",
      "Track R-multiples rather than raw monetary gains to remain emotionally neutral",
      "Quantify runner payoff percentage in your monthly review"
    ]
  },
  "A+ Setup Execution": {
    rootCause: "Executing solely when highest confluence factors align with playbook models.",
    bias: "Selective Patience & High Expectancy Discipline",
    guardrail: "Playbook Confluence Anchor: Restrict highest risk tier strictly to Grade-A setups.",
    steps: [
      "Categorize setup grades before order transmission",
      "Allocate full risk only when minimum 3 timeframe alignments agree",
      "Log playbook screenshot for post-session study"
    ]
  },
  "Honored Stop Loss": {
    rootCause: "Executing the exit at the exact planned invalidation level with zero hesitation or regret.",
    bias: "Radical Acceptance of Risk",
    guardrail: "Operational Cost Framing: A stop loss is an inventory fee for finding the next trending trade.",
    steps: [
      "Never view a stopped trade as a personal defeat",
      "Take 5 minutes away from the screen before scanning for new opportunities",
      "Log the exit reason cleanly in your trade notes"
    ]
  },
  "Disciplined Sizing": {
    rootCause: "Position sizing strictly matched to dollar risk rather than emotional conviction.",
    bias: "Mathematical Expectancy Neutrality",
    guardrail: "Consistent R-Unit Sizing: Keep risk per trade standardized between 0.5% and 1.0%.",
    steps: [
      "Size inversely proportional to stop distance",
      "Never double position size after a win or loss",
      "Review standard deviation of trade risk weekly"
    ]
  }
};

const getBehavioralRemediation = (name: string) => {
  if (BEHAVIORAL_REMEDIATION[name]) return BEHAVIORAL_REMEDIATION[name];
  for (const [key, val] of Object.entries(BEHAVIORAL_REMEDIATION)) {
    if (name.toLowerCase().includes(key.toLowerCase()) || key.toLowerCase().includes(name.toLowerCase())) {
      return val;
    }
  }
  return {
    rootCause: "Deviating from systematic trading execution rules or edge parameters.",
    bias: "Emotional Reactivity & Discretionary Drift",
    guardrail: "Systematic Rule Check: Require trade entry criteria to be explicitly verified before execution.",
    steps: [
      "Audit trade against playbook parameters",
      "Define explicit stop and target prior to order submission",
      "Review execution notes to prevent recurring leaks"
    ]
  };
};

export default function AnalyticsPage() {
  const [mounted, setMounted] = useState(false);
  const [trades, setTrades] = useState<any[]>([]);
  const tradesRef = useRef<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [currency, setCurrency] = useState<"USD" | "INR">("USD");
  const { orderedCurrencies } = useMemo(() => getCurrencyBreakdown(trades), [trades]);
  const { rate } = useExchangeRate();

  // Dark/light mode theme awareness for SVG chart scales
  const { resolvedTheme } = useTheme();
  const [isDark, setIsDark] = useState<boolean>(true);

  useEffect(() => {
    setMounted(true);
    const updateTheme = () => {
      const isDarkMode =
        document.documentElement.classList.contains("dark") ||
        resolvedTheme === "dark";
      setIsDark(isDarkMode);
    };
    updateTheme();
    const observer = new MutationObserver(updateTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => observer.disconnect();
  }, [resolvedTheme]);

  // Pure white in dark mode, dark slate in light mode
  const scaleColor = isDark ? "#FFFFFF" : "#1F2937";
  const gridColor = isDark ? "rgba(255, 255, 255, 0.12)" : "rgba(0, 0, 0, 0.08)";
  const zeroLineColor = isDark ? "rgba(255, 255, 255, 0.45)" : "rgba(0, 0, 0, 0.35)";
  const axisLineColor = isDark ? "rgba(255, 255, 255, 0.25)" : "rgba(0, 0, 0, 0.15)";

  // Window selection state: "month" | "week" | "custom" | "all"
  const [windowMode, setWindowMode] = useState<"month" | "week" | "custom" | "all">("all");
  
  // Default selected month is current month in YYYY-MM
  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });

  // Week offset for weekly navigation (0 = current week, -1 = previous week, +1 = next week)
  const [weekOffset, setWeekOffset] = useState<number>(0);

  // Custom date range state
  const [customStartDate, setCustomStartDate] = useState<string>("");
  const [customEndDate, setCustomEndDate] = useState<string>("");

  // Behavioral mode toggle: "edge" (Positive Notes) | "leak" (Negative Notes)
  const [behavioralTab, setBehavioralTab] = useState<"edge" | "leak">("edge");

  // Selected behavioral habit for deep audit drilldown modal
  const [selectedBehavior, setSelectedBehavior] = useState<{
    type: "leak" | "edge";
    name: string;
    count: number;
    totalAmount: number;
    trades: any[];
  } | null>(null);

  // Modern Screenshot-matching Section Tabs
  const [activeTab, setActiveTab] = useState<
    "overview" | "performance" | "time" | "habits" | "insights" | "risk"
  >("overview");

  // Privacy: Hide / Show P&L toggle
  const [hidePnl, setHidePnl] = useState<boolean>(false);

  // Filter Popover Modal & State
  const [isFilterModalOpen, setIsFilterModalOpen] = useState<boolean>(false);
  const [filterState, setFilterState] = useState<AnalyticsFilterState>(DEFAULT_FILTERS);

  // User subscription tier for gating advanced insights
  const [userTier, setUserTier] = useState<"basic" | "pro" | "premium">("basic");

  useEffect(() => {
    let resolvedTier: "basic" | "pro" | "premium" = "basic";
    if (typeof window !== "undefined") {
      const storedTier = localStorage.getItem("tradinglekha_tier") as any;
      if (storedTier === "premium" || storedTier === "pro" || storedTier === "basic") {
        resolvedTier = storedTier;
        setUserTier(storedTier);
      }
      const params = new URLSearchParams(window.location.search);
      const tab = params.get("tab");
      if (resolvedTier !== "basic") {
        if (tab === "habits") {
          setActiveTab("habits");
        } else if (tab === "leak" || tab === "edge") {
          setActiveTab("habits");
          setBehavioralTab(tab);
        } else if (tab && ["overview", "performance", "time", "habits", "insights", "risk"].includes(tab)) {
          setActiveTab(tab as any);
        }
      }
    }

    fetch("/api/jobs/data-retention")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.tier) {
          setUserTier(data.tier);
          if (data.tier === "basic") {
            setActiveTab("overview");
          }
          try {
            localStorage.setItem("tradinglekha_tier", data.tier);
          } catch {}
        }
      })
      .catch(() => {});
  }, []);

  // Selected Active Account state
  const [activeAccountId, setActiveAccountId] = useState<string>("profile_1");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("tradinglekha_active_account");
      if (stored) setActiveAccountId(stored);
    }
    const onAccountChanged = (e: any) => {
      const newAcc = e?.detail?.id || localStorage.getItem("tradinglekha_active_account") || "profile_1";
      setActiveAccountId(newAcc);
    };
    window.addEventListener("accountChanged", onAccountChanged);
    window.addEventListener("accountProfilesUpdated", onAccountChanged);
    return () => {
      window.removeEventListener("accountChanged", onAccountChanged);
      window.removeEventListener("accountProfilesUpdated", onAccountChanged);
    };
  }, []);

  // Sync currency from local storage & window events
  useEffect(() => {
    const active = getActiveCurrency();
    setCurrency(active);

    const onCurrencyChanged = (e: any) => {
      if (e.detail?.currency && (e.detail.currency === "USD" || e.detail.currency === "INR")) {
        setCurrency(e.detail.currency);
      }
    };
    window.addEventListener("currencyChanged", onCurrencyChanged);
    return () => window.removeEventListener("currencyChanged", onCurrencyChanged);
  }, []);

  const handleCurrencyChange = (newCurr: "USD" | "INR") => {
    setActiveCurrency(newCurr, true);
    setCurrency(newCurr);
  };

  const [isRefreshing, setIsRefreshing] = useState(false);
  const lastFetchedRef = useRef<number>(Date.now());
  const AUTO_REFRESH_INTERVAL = DB_SYNC_INTERVAL_MS; // 2 minutes (120,000ms) background sync

  const fetchTrades = async (force = false) => {
    lastFetchedRef.current = Date.now();
    if (force) {
      setIsRefreshing(true);
      invalidateClientCache(["trades", "analytics"]);
      clearTradesMemory();
      clearStoredTrades();
    }

    // Only show loading if there are ZERO trades in memory or cache!
    if (tradesRef.current.length === 0 && !force) {
      setLoading(true);
    }

    try {
      const isStale = isPageDataStale("analytics");
      const tradesData = await dedupedFetch<any[]>("/api/trades", { 
        tags: ["trades"],
        forceRefresh: force || isStale,
        cacheTtlMs: DB_SYNC_INTERVAL_MS,
      });
      if (Array.isArray(tradesData)) {
        clearUserChangePending();
        markPageDataSynced("analytics");
        tradesRef.current = tradesData;
        setTradesInMemory(tradesData);
        syncDominantCurrency(tradesData);
        setTrades((current) => {
          const { items, changed } = reconcileTrades(current, tradesData);
          if (!changed && !force && !isStale) return current;
          setStoredTrades(items);
          return items;
        });
        if (force) toast.success("Analytics data refreshed");
      }
    } catch (err) {
      console.error("Failed to fetch trades for analytics", err);
      if (force) toast.error("Failed to refresh analytics data");
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    // 1. Instant Cache Hydration: RAM memory first (0.001ms), then localStorage (0.5ms)
    let initialTrades: any[] = [];
    try {
      const memTrades = getTradesFromMemory();
      if (memTrades && memTrades.length > 0) {
        initialTrades = memTrades;
      } else {
        const cached = getStoredTrades();
        if (cached && cached.length > 0) {
          initialTrades = cached;
          setTradesInMemory(cached);
        }
      }
    } catch {}

    if (initialTrades.length > 0) {
      tradesRef.current = initialTrades;
      setTrades(initialTrades);
      setLoading(false); // Instantly render at 0.0ms!
      fetchTrades(false); // Silent SWR background revalidation
    } else {
      setLoading(true);
      fetchTrades(true);
    }

    // Multi-Device Instant Sync: silent 304 revalidation when switching tabs or focusing window
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' || document.hasFocus()) {
        const timeSince = Date.now() - lastFetchedRef.current;
        if (hasUserChangePending() || isPageDataStale("analytics") || timeSince >= DB_SYNC_INTERVAL_MS) {
          fetchTrades(false);
        }
      }
    };

    // 2-Minute Smart Auto-Refresh: Only queries DB if user changes occurred or cache expired
    const autoRefreshTimer = setInterval(() => {
      const timeSince = Date.now() - lastFetchedRef.current;
      if (hasUserChangePending() || isPageDataStale("analytics") || timeSince >= AUTO_REFRESH_INTERVAL) {
        fetchTrades(false);
      }
    }, AUTO_REFRESH_INTERVAL);

    const onTradesBatchLogged = (e: any) => {
      if (e?.detail?.trades && Array.isArray(e.detail.trades)) {
        setTrades((current) => {
          const existingIds = new Set(current.map((t: any) => t.id));
          const newItems = e.detail.trades.filter((t: any) => !existingIds.has(t.id));
          const combined = [...newItems, ...current];
          try {
            setStoredTrades(combined);
          } catch {}
          return combined;
        });
      }
    };

    const onTradesBatchConfirmed = (e: any) => {
      const { tempIds, confirmedTrades } = e?.detail || {};
      if (Array.isArray(tempIds)) {
        const tempSet = new Set(tempIds);
        setTrades((current) => {
          const withoutTemp = current.filter((t) => !tempSet.has(t.id));
          const confirmedIds = new Set((confirmedTrades || []).map((c: any) => c.id));
          const preserved = withoutTemp.filter((t) => !confirmedIds.has(t.id));
          const combined = [...(confirmedTrades || []), ...preserved];
          try {
            setStoredTrades(combined);
          } catch {}
          return combined;
        });
      }
    };

    const onTradeDeleted = (e: any) => {
      const delId = e?.detail?.id;
      if (delId) {
        setTrades((current) => {
          const next = current.filter((t) => t.id !== delId);
          try {
            setStoredTrades(next);
          } catch {}
          return next;
        });
      }
    };

    const onTradesBatchDeleted = (e: any) => {
      const ids = e?.detail?.ids;
      if (Array.isArray(ids) && ids.length > 0) {
        const idSet = new Set(ids);
        setTrades((current) => {
          const next = current.filter((t) => !idSet.has(t.id));
          try {
            setStoredTrades(next);
          } catch {}
          return next;
        });
      }
    };

    const onTradesBatchMoved = (e: any) => {
      const { ids, targetCategory, targetAccountName } = e?.detail || {};
      if (Array.isArray(ids) && ids.length > 0 && targetCategory) {
        const idSet = new Set(ids);
        setTrades((current) => {
          const next = current.map((t) => {
            if (!idSet.has(t.id)) return t;
            const accName = targetAccountName || t.accountName || targetCategory;
            return {
              ...t,
              accountCategory: targetCategory,
              accountCategorySlot: targetCategory,
              accountId: targetCategory,
              accountName: accName,
              account: { id: targetCategory, name: accName },
              tradeMetadata: {
                ...(typeof t.tradeMetadata === "object" && t.tradeMetadata !== null ? t.tradeMetadata : {}),
                accountCategory: targetCategory,
                accountId: targetCategory,
                accountName: accName,
              },
            };
          });
          try {
            setStoredTrades(next);
          } catch {}
          return next;
        });
      }
    };

    const onTradeSaved = (e: any) => {
      if (e?.detail) {
        setTrades((current) => {
          const idx = current.findIndex((t) => t.id === e.detail.id);
          if (idx !== -1) {
            const next = [...current];
            next[idx] = { ...next[idx], ...e.detail };
            return next;
          }
          return [e.detail, ...current];
        });
      }
    };

    const onRemoteTradesChanged = () => {
      fetchTrades(false);
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", handleVisibilityChange);
    window.addEventListener("remoteTradesChanged", onRemoteTradesChanged);
    window.addEventListener("tradesBatchLogged", onTradesBatchLogged);
    window.addEventListener("tradesBatchConfirmed", onTradesBatchConfirmed);
    window.addEventListener("tradeSaved", onTradeSaved);
    window.addEventListener("tradeDeleted", onTradeDeleted);
    window.addEventListener("tradesBatchDeleted", onTradesBatchDeleted);
    window.addEventListener("tradesBatchMoved", onTradesBatchMoved);

    return () => {
      clearInterval(autoRefreshTimer);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", handleVisibilityChange);
      window.removeEventListener("remoteTradesChanged", onRemoteTradesChanged);
      window.removeEventListener("tradesBatchLogged", onTradesBatchLogged);
      window.removeEventListener("tradesBatchConfirmed", onTradesBatchConfirmed);
      window.removeEventListener("tradeSaved", onTradeSaved);
      window.removeEventListener("tradeDeleted", onTradeDeleted);
      window.removeEventListener("tradesBatchDeleted", onTradesBatchDeleted);
      window.removeEventListener("tradesBatchMoved", onTradesBatchMoved);
    };
  }, []);

  // Helper to reliably extract date/timestamp from trade across various sources
  const getTradeDate = (t: any): Date | null => {
    const raw = t.closedAt || t.exitTime || t.openedAt || t.entryTime || t.createdAt;
    if (!raw) return null;
    const d = new Date(raw);
    return isNaN(d.getTime()) ? null : d;
  };

  const getTradeTimestamp = (t: any): number => {
    const d = getTradeDate(t);
    return d ? d.getTime() : 0;
  };

  // Filter trades strictly to the selected active account with deduplication protection
  const accountTrades = useMemo(() => {
    // Defensively deduplicate trades by unique id
    const seenIds = new Set<string>();
    const uniqueTrades = trades.filter((t) => {
      if (!t || !t.id) return false;
      if (seenIds.has(t.id)) return false;
      seenIds.add(t.id);
      return true;
    });

    return filterTradesByAccount(uniqueTrades, activeAccountId);
  }, [trades, activeAccountId]);

  const activeProfileName = useMemo(() => {
    const profs = getUserProfiles();
    const match = profs.find((p) => p.id === activeAccountId);
    return match?.name || (activeAccountId === "profile_2" ? "Secondary Account" : activeAccountId === "profile_3" ? "Additional Account" : "Primary Account");
  }, [activeAccountId]);

  // Compute available calendar months from trades history
  const availableMonths = useMemo(() => {
    const monthSet = new Set<string>();
    const now = new Date();
    const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    monthSet.add(currentMonthKey);

    accountTrades.forEach((t) => {
      const d = getTradeDate(t);
      if (d) {
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
        monthSet.add(key);
      }
    });

    return Array.from(monthSet).sort((a, b) => b.localeCompare(a));
  }, [accountTrades]);

  // Active week range calculation
  const currentWeekRange = useMemo(() => {
    const now = new Date();
    const startOfWeek = new Date(now);
    const day = startOfWeek.getDay();
    const diff = startOfWeek.getDate() - day + (day === 0 ? -6 : 1) + (weekOffset * 7); // Monday
    startOfWeek.setDate(diff);
    startOfWeek.setHours(0, 0, 0, 0);
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);
    endOfWeek.setHours(23, 59, 59, 999);

    const sameMonth = startOfWeek.getMonth() === endOfWeek.getMonth();
    const shortLabel = sameMonth
      ? `${startOfWeek.toLocaleDateString("en-US", { month: "short" })} ${startOfWeek.getDate()}–${endOfWeek.getDate()}`
      : `${startOfWeek.toLocaleDateString("en-US", { month: "short", day: "numeric" })}–${endOfWeek.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;

    return {
      start: startOfWeek,
      end: endOfWeek,
      label: weekOffset === 0 ? "Current Week" : `Week of ${startOfWeek.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`,
      shortLabel,
    };
  }, [weekOffset]);

  // Window title / label
  const windowLabel = useMemo(() => {
    if (windowMode === "month") {
      const [year, month] = selectedMonth.split("-");
      const date = new Date(parseInt(year), parseInt(month) - 1, 1);
      return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
    }
    if (windowMode === "week") return currentWeekRange.label;
    if (windowMode === "all") return "All Time";
    if (windowMode === "custom") {
      if (customStartDate && customEndDate) return `${customStartDate} → ${customEndDate}`;
      if (customStartDate) return `From ${customStartDate}`;
      if (customEndDate) return `Up to ${customEndDate}`;
      return "Custom Period";
    }
    return "Selected Window";
  }, [windowMode, selectedMonth, customStartDate, customEndDate, currentWeekRange]);

  // Handlers for month/week arrow switcher
  const handlePrevPeriod = () => {
    playSound("toggle");
    if (windowMode === "week") {
      setWeekOffset((prev) => prev - 1);
    } else {
      const [year, month] = selectedMonth.split("-").map(Number);
      const prevDate = new Date(year, month - 2, 1);
      const prevKey = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, "0")}`;
      setSelectedMonth(prevKey);
      setWindowMode("month");
    }
  };

  const handleNextPeriod = () => {
    playSound("toggle");
    if (windowMode === "week") {
      setWeekOffset((prev) => prev + 1);
    } else {
      const [year, month] = selectedMonth.split("-").map(Number);
      const nextDate = new Date(year, month, 1);
      const nextKey = `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, "0")}`;
      setSelectedMonth(nextKey);
      setWindowMode("month");
    }
  };

  const periodStepperLabel = useMemo(() => {
    if (windowMode === "month") {
      const [year, month] = selectedMonth.split("-");
      const date = new Date(parseInt(year), parseInt(month) - 1, 1);
      return date.toLocaleDateString("en-US", { month: "short", year: "numeric" });
    }
    if (windowMode === "week") {
      return currentWeekRange.shortLabel;
    }
    return "All Time";
  }, [windowMode, selectedMonth, currentWeekRange]);

  // Filter trades based on the active timeframe window & full filter state
  const filteredTrades = useMemo(() => {
    return accountTrades.filter((t) => {
      // 1. Account Filter
      if (filterState.accountId !== "all") {
        const cat = t.accountCategory || t.accountId || "";
        if (cat !== filterState.accountId) return false;
      }

      // 2. Date Filtering (driven by filterState)
      const d = getTradeDate(t);
      if (d) {
        const now = new Date();
        if (filterState.datePreset === "today") {
          if (d.toDateString() !== now.toDateString()) return false;
        } else if (filterState.datePreset === "week") {
          if (d < currentWeekRange.start || d > currentWeekRange.end) return false;
        } else if (filterState.datePreset === "month") {
          const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
          if (key !== selectedMonth) return false;
        } else if (filterState.datePreset === "last30") {
          const thirtyDaysAgo = new Date(now.getTime() - 30 * 86400000);
          if (d < thirtyDaysAgo) return false;
        } else if (filterState.datePreset === "ytd") {
          const startOfYear = new Date(now.getFullYear(), 0, 1);
          if (d < startOfYear) return false;
        } else if (filterState.datePreset === "custom") {
          if (filterState.customStartDate) {
            const start = new Date(filterState.customStartDate);
            start.setHours(0, 0, 0, 0);
            if (d < start) return false;
          }
          if (filterState.customEndDate) {
            const end = new Date(filterState.customEndDate);
            end.setHours(23, 59, 59, 999);
            if (d > end) return false;
          }
        }
        // If filterState.datePreset is "all", all dates are accepted
      }

      // 3. Direction Filter
      if (filterState.direction !== "all") {
        const side = String(t.side || "").toUpperCase();
        const isLong = side === "BUY" || side === "LONG";
        if (filterState.direction === "long" && !isLong) return false;
        if (filterState.direction === "short" && isLong) return false;
      }

      // 4. Trade Type Filter
      if (filterState.tradeType !== "all") {
        const explicitType = String((t.tradeMetadata as any)?.tradeType || "").toLowerCase();
        if (explicitType) {
          if (explicitType !== filterState.tradeType) return false;
        } else {
          const hold = Number(t.holdMinutes ?? 0);
          if (filterState.tradeType === "scalp" && hold > 5) return false;
          if (filterState.tradeType === "day" && (hold <= 5 || hold > 240)) return false;
          if (filterState.tradeType === "swing" && hold <= 240) return false;
          if (filterState.tradeType === "positional" && hold <= 1440) return false;
        }
      }

      // 5. Market / Asset Class Filter
      if (filterState.assetClass !== "all") {
        const asset = String(t.assetClass || "").toLowerCase();
        if (!asset.includes(filterState.assetClass)) return false;
      }

      // 6. Outcome Filter
      if (filterState.outcome !== "all") {
        const pnl = Number(t.realizedPnl ?? t.pnl ?? 0);
        if (filterState.outcome === "win" && pnl <= 0) return false;
        if (filterState.outcome === "loss" && pnl >= 0) return false;
        if (filterState.outcome === "breakeven" && pnl !== 0) return false;
      }

      // 7. Emotion / Mood Filter
      if (filterState.emotion && filterState.emotion !== "all") {
        const emo = String(t.emotion || t.psychology?.afterMood || t.psychology?.beforeMood || "").toLowerCase();
        if (!emo.includes(filterState.emotion)) return false;
      }

      // 8. Plan Adherence Filter
      if (filterState.planAdherence && filterState.planAdherence !== "all") {
        const followed = t.followedPlan !== false && (!Array.isArray(t.brokenRuleIds) || t.brokenRuleIds.length === 0);
        if (filterState.planAdherence === "followed" && !followed) return false;
        if (filterState.planAdherence === "broke" && followed) return false;
      }

      // 9. Source Filter
      if (filterState.source && filterState.source !== "all") {
        const src = String(t.source || "manual").toLowerCase();
        if (filterState.source === "csv" && !src.includes("csv")) return false;
        if (filterState.source === "ocr" && !src.includes("ocr") && !src.includes("ai")) return false;
        if (filterState.source === "broker" && !src.includes("broker") && !src.includes("webhook") && !src.includes("sync")) return false;
        if (filterState.source === "manual" && (src.includes("csv") || src.includes("ocr") || src.includes("broker") || src.includes("webhook"))) return false;
      }

      // 10. Setup Tag Filter
      if (filterState.setupStatus && filterState.setupStatus !== "all") {
        const hasSetup = Boolean(t.setup || t.setupId || t.setupLegacy);
        if (filterState.setupStatus === "tagged" && !hasSetup) return false;
        if (filterState.setupStatus === "untagged" && hasSetup) return false;
      }

      return true;
    });
  }, [
    accountTrades,
    filterState,
    windowMode,
    selectedMonth,
    customStartDate,
    customEndDate,
    currentWeekRange,
  ]);

  // Convert each trade's P&L to the active currency (realizedPnl is already net of fees)
  const convertedTrades = useMemo(() => {
    return filteredTrades.map((t) => {
      const origPnl = Number(t.originalPnl ?? t.realizedPnl ?? t.pnl ?? 0);
      const origFees = Number(t.fees ?? (t as any).brokerage ?? 0);
      const rawGross =
        (t as any).grossPnl != null && !Number.isNaN(Number((t as any).grossPnl))
          ? Number((t as any).grossPnl)
          : (t as any).tradeMetadata?.grossPnl != null && !Number.isNaN(Number((t as any).tradeMetadata.grossPnl))
          ? Number((t as any).tradeMetadata.grossPnl)
          : origPnl + origFees;
      const origCurr = detectTradeCurrency(t);
      const fx = getTradeFxRate(t, rate);
      const convPnl = convertPnl(origPnl, origCurr, currency, fx);
      const convGrossPnl = convertPnl(rawGross, origCurr, currency, fx);

      return {
        ...t,
        netPnl: convPnl,
        grossPnl: convGrossPnl,
        origPnl,
        origCurr,
      };
    });
  }, [filteredTrades, currency, rate]);

  // Financial Metrics for the chosen window
  const currSym = currency === "USD" ? "$" : "₹";
  const numLocale = currency === "INR" ? "en-IN" : "en-US";

  const {
    totalTrades,
    grossProfit,
    grossLoss,
    netPnl,
    winningCount,
    losingCount,
    winRate,
    planAdherenceRate,
    followedPlanCount,
    deviatedCount,
    profitFactor,
    avgTradePnl,
    bestTrade,
    worstTrade,
  } = useMemo(() => {
    let grossProfit = 0;
    let grossLoss = 0;
    let netPnl = 0;
    let winningCount = 0;
    let losingCount = 0;
    let explicitFollowedPlan = 0;
    let explicitDeviated = 0;
    let bestTrade: number | null = null;
    let worstTrade: number | null = null;

    convertedTrades.forEach((t) => {
      const tradeNet = t.netPnl;
      netPnl += tradeNet;

      if (tradeNet > 0) {
        winningCount++;
        grossProfit += tradeNet;
        if (bestTrade === null || tradeNet > bestTrade) bestTrade = tradeNet;
      } else if (tradeNet < 0) {
        losingCount++;
        grossLoss += Math.abs(tradeNet);
        if (worstTrade === null || tradeNet < worstTrade) worstTrade = tradeNet;
      }

      if (t.followedPlan === true || (t.psychology && t.psychology.followedPlan === true)) {
        explicitFollowedPlan++;
      } else if (
        t.followedPlan === false ||
        (Array.isArray(t.brokenRuleIds) && t.brokenRuleIds.length > 0) ||
        (Array.isArray(t.mistakes) && t.mistakes.length > 0) ||
        (t.psychology && t.psychology.followedPlan === false)
      ) {
        explicitDeviated++;
      }
    });

    const totalTrades = convertedTrades.length;
    const winRate = totalTrades > 0 ? (winningCount / totalTrades) * 100 : 0;
    const evaluatedCount = explicitFollowedPlan + explicitDeviated;
    const planAdherenceRate = evaluatedCount > 0 ? (explicitFollowedPlan / evaluatedCount) * 100 : 0;
    const profitFactor = grossLoss === 0 ? (grossProfit > 0 ? 99.99 : 0) : grossProfit / grossLoss;
    const avgTradePnl = totalTrades > 0 ? netPnl / totalTrades : 0;

    return {
      totalTrades,
      grossProfit,
      grossLoss,
      netPnl,
      winningCount,
      losingCount,
      winRate,
      planAdherenceRate,
      followedPlanCount: explicitFollowedPlan,
      deviatedCount: explicitDeviated,
      profitFactor,
      avgTradePnl,
      bestTrade,
      worstTrade,
    };
  }, [convertedTrades]);

  // Synchronized Behavioral Audit Engine (Eliminates discrepancies between Dashboard & Analytics)
  const behavioralResult = useMemo(() => {
    return analyzeBehavioralHabits(convertedTrades as any, currency, rate);
  }, [convertedTrades, currency, rate]);

  // Pro & Premium Edge Intelligence: Day-of-Week Edge (Mon-Fri) with Data Sufficiency Guard
  const weekdayAnalysis = useMemo(() => {
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

    const dayStats: Record<string, { trades: number; wins: number; losses: number; netPnl: number; dates: Set<string> }> = {
      Monday: { trades: 0, wins: 0, losses: 0, netPnl: 0, dates: new Set() },
      Tuesday: { trades: 0, wins: 0, losses: 0, netPnl: 0, dates: new Set() },
      Wednesday: { trades: 0, wins: 0, losses: 0, netPnl: 0, dates: new Set() },
      Thursday: { trades: 0, wins: 0, losses: 0, netPnl: 0, dates: new Set() },
      Friday: { trades: 0, wins: 0, losses: 0, netPnl: 0, dates: new Set() },
    };

    const calendarWeeks = new Set<string>();

    convertedTrades.forEach((t) => {
      const d = getTradeDate(t);
      if (!d) return;
      const dayName = days[d.getDay()];
      if (!dayStats[dayName]) return;

      const dateStr = d.toISOString().split("T")[0];
      dayStats[dayName].dates.add(dateStr);

      const year = d.getFullYear();
      const firstJan = new Date(year, 0, 1);
      const weekNum = Math.ceil(((d.getTime() - firstJan.getTime()) / 86400000 + firstJan.getDay() + 1) / 7);
      calendarWeeks.add(`${year}-W${weekNum}`);

      const pnl = t.netPnl;
      dayStats[dayName].trades += 1;
      dayStats[dayName].netPnl += pnl;
      if (pnl > 0) dayStats[dayName].wins += 1;
      else if (pnl < 0) dayStats[dayName].losses += 1;
    });

    const totalDaysRecorded = Object.values(dayStats).reduce((acc, d) => acc + d.dates.size, 0);
    // Requires at least 2 trades total
    const hasSufficientData = convertedTrades.length >= 2;

    let bestDay: WeekdayEdgeStat | null = null;
    let worstDay: WeekdayEdgeStat | null = null;

    if (hasSufficientData) {
      weekdays.forEach((dayName) => {
        const s = dayStats[dayName];
        if (s.trades >= 1) {
          const winRate = (s.wins / s.trades) * 100;
          const current: WeekdayEdgeStat = { name: dayName, winRate, netPnl: s.netPnl, trades: s.trades };
          if (!bestDay || current.netPnl > bestDay.netPnl) bestDay = current;
          if (!worstDay || current.netPnl < worstDay.netPnl) worstDay = current;
        }
      });
    }

    return {
      hasSufficientData,
      calendarWeeksCount: calendarWeeks.size,
      totalDaysRecorded,
      dayStats,
      bestDay: bestDay as WeekdayEdgeStat | null,
      worstDay: worstDay as WeekdayEdgeStat | null,
    };
  }, [convertedTrades]);

  // Pro & Premium Edge Intelligence: Optimal Execution Hours Distribution
  const hourlyAnalysis = useMemo(() => {
    const buckets: Record<string, { label: string; trades: number; wins: number; losses: number; netPnl: number }> = {
      "09": { label: "09:00 - 10:00", trades: 0, wins: 0, losses: 0, netPnl: 0 },
      "10": { label: "10:00 - 11:00", trades: 0, wins: 0, losses: 0, netPnl: 0 },
      "11": { label: "11:00 - 12:00", trades: 0, wins: 0, losses: 0, netPnl: 0 },
      "12": { label: "12:00 - 13:00", trades: 0, wins: 0, losses: 0, netPnl: 0 },
      "13": { label: "13:00 - 14:00", trades: 0, wins: 0, losses: 0, netPnl: 0 },
      "14": { label: "14:00 - 15:00", trades: 0, wins: 0, losses: 0, netPnl: 0 },
      "15": { label: "15:00 - 16:00", trades: 0, wins: 0, losses: 0, netPnl: 0 },
    };

    convertedTrades.forEach((t) => {
      const d = getTradeDate(t);
      if (!d) return;
      const hourStr = String(d.getHours()).padStart(2, "0");
      if (buckets[hourStr]) {
        const pnl = t.netPnl;
        buckets[hourStr].trades += 1;
        buckets[hourStr].netPnl += pnl;
        if (pnl > 0) buckets[hourStr].wins += 1;
        else if (pnl < 0) buckets[hourStr].losses += 1;
      }
    });

    const validBuckets = Object.values(buckets).filter((b) => b.trades > 0);
    let bestHour: HourlyEdgeBucket | null = null;
    validBuckets.forEach((b) => {
      if (!bestHour || b.netPnl > bestHour.netPnl) bestHour = b;
    });

    return {
      buckets: Object.values(buckets),
      bestHour: bestHour as HourlyEdgeBucket | null,
      totalTimedTrades: validBuckets.reduce((acc, b) => acc + b.trades, 0),
    };
  }, [convertedTrades]);

  // Pro & Premium Edge Intelligence: Key Trade & Drawdown Outliers
  const outliersAnalysis = useMemo(() => {
    if (convertedTrades.length === 0) return { bestTrade: null, worstTrade: null, worstDay: null as WorstDayEdgeStat | null };

    const sortedByPnl = [...convertedTrades].sort((a, b) => b.netPnl - a.netPnl);
    const bestTrade = sortedByPnl.find((t) => t.netPnl > 0) || null;
    const worstTrade = [...sortedByPnl].reverse().find((t) => t.netPnl < 0) || null;

    const dayPnlMap: Record<string, number> = {};
    convertedTrades.forEach((t) => {
      const d = getTradeDate(t);
      if (!d) return;
      const dateStr = d.toISOString().split("T")[0];
      dayPnlMap[dateStr] = (dayPnlMap[dateStr] || 0) + t.netPnl;
    });

    let worstDay: WorstDayEdgeStat | null = null;
    Object.entries(dayPnlMap).forEach(([date, pnl]) => {
      if (pnl < 0 && (!worstDay || pnl < worstDay.loss)) {
        worstDay = { date, loss: pnl };
      }
    });

    return { bestTrade, worstTrade, worstDay: worstDay as WorstDayEdgeStat | null };
  }, [convertedTrades]);

  // Advanced Edge Intelligence: Trade Duration & Holding Expectancy
  const durationAnalysis = useMemo(() => {
    const buckets: Record<string, { label: string; min: number; max: number; trades: number; wins: number; losses: number; netPnl: number }> = {
      scalp: { label: "Scalp (< 15 min)", min: 0, max: 15, trades: 0, wins: 0, losses: 0, netPnl: 0 },
      short: { label: "Intraday (15 - 60 min)", min: 15, max: 60, trades: 0, wins: 0, losses: 0, netPnl: 0 },
      session: { label: "Session (1 - 4 hrs)", min: 60, max: 240, trades: 0, wins: 0, losses: 0, netPnl: 0 },
      swing: { label: "Swing (> 4 hrs)", min: 240, max: Infinity, trades: 0, wins: 0, losses: 0, netPnl: 0 },
    };

    let totalWinHoldMins = 0;
    let totalWinCount = 0;
    let totalLossHoldMins = 0;
    let totalLossCount = 0;

    convertedTrades.forEach((t) => {
      let holdMins = Number(t.holdMinutes || 0);
      if (!holdMins && t.entryTime && t.exitTime) {
        const start = new Date(t.entryTime).getTime();
        const end = new Date(t.exitTime).getTime();
        if (end > start) holdMins = Math.round((end - start) / 60000);
      } else if (!holdMins && t.openedAt && t.closedAt) {
        const start = new Date(t.openedAt).getTime();
        const end = new Date(t.closedAt).getTime();
        if (end > start) holdMins = Math.round((end - start) / 60000);
      }

      const pnl = t.netPnl;
      if (pnl > 0) {
        totalWinHoldMins += holdMins;
        totalWinCount++;
      } else if (pnl < 0) {
        totalLossHoldMins += holdMins;
        totalLossCount++;
      }

      if (holdMins > 0) {
        if (holdMins < 15) {
          buckets.scalp.trades++;
          buckets.scalp.netPnl += pnl;
          if (pnl > 0) buckets.scalp.wins++; else if (pnl < 0) buckets.scalp.losses++;
        } else if (holdMins <= 60) {
          buckets.short.trades++;
          buckets.short.netPnl += pnl;
          if (pnl > 0) buckets.short.wins++; else if (pnl < 0) buckets.short.losses++;
        } else if (holdMins <= 240) {
          buckets.session.trades++;
          buckets.session.netPnl += pnl;
          if (pnl > 0) buckets.session.wins++; else if (pnl < 0) buckets.session.losses++;
        } else {
          buckets.swing.trades++;
          buckets.swing.netPnl += pnl;
          if (pnl > 0) buckets.swing.wins++; else if (pnl < 0) buckets.swing.losses++;
        }
      }
    });

    const avgWinHold = totalWinCount > 0 ? Math.round(totalWinHoldMins / totalWinCount) : 0;
    const avgLossHold = totalLossCount > 0 ? Math.round(totalLossHoldMins / totalLossCount) : 0;
    const holdRatio = avgWinHold > 0 && avgLossHold > 0 ? (avgLossHold / avgWinHold).toFixed(1) : "1.0";

    return {
      buckets: Object.values(buckets),
      avgWinHold,
      avgLossHold,
      holdRatio,
      hasDurationData: Object.values(buckets).some(b => b.trades > 0)
    };
  }, [convertedTrades]);

  // Advanced Edge Intelligence: Execution Quality Index (EQI) & Tilt Resilience
  const eqiAnalysis = useMemo(() => {
    if (convertedTrades.length === 0) {
      return { score: 100, rating: "Optimal", planPct: 100, stopLossPct: 100, tiltPct: 100, consecutiveLosses: 0, postLossWinRate: 0 };
    }

    const planTrades = convertedTrades.filter(t => t.followedPlan === true || (t.psychology && t.psychology.followedPlan === true));
    const deviatedTrades = convertedTrades.filter(t => 
      t.followedPlan === false || 
      (Array.isArray(t.brokenRuleIds) && t.brokenRuleIds.length > 0) || 
      (Array.isArray(t.mistakes) && t.mistakes.length > 0) || 
      (t.psychology && t.psychology.followedPlan === false)
    );
    const planPct = (planTrades.length + deviatedTrades.length) > 0
      ? Math.round((planTrades.length / (planTrades.length + deviatedTrades.length)) * 100)
      : 85;

    let missingStopCount = 0;
    convertedTrades.forEach(t => {
      const isBinaryTrade = t.assetClass === "Binary" || t.tradeMode === "BINARY";
      const hasStop = Number(t.stopLoss || 0) > 0 || (t as any).hasStop === true || isBinaryTrade;
      if (!hasStop && t.netPnl < 0) missingStopCount++;
    });
    const stopLossPct = convertedTrades.length > 0
      ? Math.max(0, Math.round(((convertedTrades.length - missingStopCount) / convertedTrades.length) * 100))
      : 100;

    const tiltTrades = convertedTrades.filter(t => {
      const em = String(t.emotion || "").toLowerCase();
      const tag = String(t.psychology?.behavioralTag || t.psychology?.negativeTag || "").toLowerCase();
      return em.includes("fomo") || em.includes("revenge") || em.includes("angry") || tag.includes("fomo") || tag.includes("revenge");
    });
    const tiltPct = Math.max(0, Math.round(((convertedTrades.length - tiltTrades.length) / convertedTrades.length) * 100));

    const compositeScore = Math.round((planPct * 0.4) + (stopLossPct * 0.3) + (tiltPct * 0.3));

    let maxConsecutiveLosses = 0;
    let currentLossStreak = 0;
    let postLossTradesCount = 0;
    let postLossWins = 0;

    for (let i = 0; i < convertedTrades.length; i++) {
      const pnl = convertedTrades[i].netPnl;
      if (pnl < 0) {
        currentLossStreak++;
        if (currentLossStreak > maxConsecutiveLosses) maxConsecutiveLosses = currentLossStreak;
      } else {
        currentLossStreak = 0;
      }

      if (i > 0 && convertedTrades[i - 1].netPnl < 0) {
        postLossTradesCount++;
        if (pnl > 0) postLossWins++;
      }
    }

    const postLossWinRate = postLossTradesCount > 0 ? Math.round((postLossWins / postLossTradesCount) * 100) : 50;

    let rating = "Elite Execution";
    if (compositeScore < 60) rating = "High Leakage Risk";
    else if (compositeScore < 75) rating = "Vulnerable to Tilt";
    else if (compositeScore < 85) rating = "Disciplined";

    return {
      score: compositeScore,
      rating,
      planPct,
      stopLossPct,
      tiltPct,
      consecutiveLosses: maxConsecutiveLosses,
      postLossWinRate
    };
  }, [convertedTrades]);

  // Total Brokerage & Platform Fees for paid users
  const totalBrokerage = useMemo(() => {
    return convertedTrades.reduce((acc, t) => {
      const fee = Number(t.fees || (t as any).brokerage || 0);
      return acc + (fee > 0 ? convertPnl(fee, detectTradeCurrency(t), currency, getTradeFxRate(t, rate)) : 0);
    }, 0);
  }, [convertedTrades, currency, rate]);

  // Pre-Trade Checklist Compliance Analytics (Migrated from Discipline Tracker)
  const checklistCompliance = useMemo(() => {
    if (convertedTrades.length === 0) return { total: 0, compliantCount: 0, rate: 0, compliantWinRate: 0, skippedWinRate: 0 };
    const compliantTrades = convertedTrades.filter(
      (t) => t.followedPlan === true || (t.psychology && t.psychology.followedPlan === true)
    );
    const skippedTrades = convertedTrades.filter(
      (t) => t.followedPlan === false || (t.psychology && t.psychology.followedPlan === false)
    );
    const compliantWins = compliantTrades.filter((t) => t.netPnl > 0).length;
    const skippedWins = skippedTrades.filter((t) => t.netPnl > 0).length;
    const rate = Math.round((compliantTrades.length / convertedTrades.length) * 100);
    const compliantWinRate = compliantTrades.length > 0 ? Math.round((compliantWins / compliantTrades.length) * 100) : 0;
    const skippedWinRate = skippedTrades.length > 0 ? Math.round((skippedWins / skippedTrades.length) * 100) : 0;

    return {
      total: convertedTrades.length,
      compliantCount: compliantTrades.length,
      rate,
      compliantWinRate,
      skippedWinRate,
    };
  }, [convertedTrades]);

  // 6-Axis Performance Radar Data & Composite Score (TradeZella-style)
  const radarMetrics = useMemo(() => {
    if (convertedTrades.length === 0) {
      return {
        radarData: [
          { metric: "Win %", value: 0, rawText: "0%" },
          { metric: "Profit Factor", value: 0, rawText: "0.00" },
          { metric: "Avg Win/Loss", value: 0, rawText: "0.00" },
          { metric: "Recovery", value: 0, rawText: "0.00" },
          { metric: "DD Control", value: 0, rawText: "100%" },
          { metric: "Consistency", value: 0, rawText: "0%" },
        ],
        compositeScore: 0,
        avgWin: 0,
        avgLoss: 0,
        winLossRatio: 0,
        recoveryFactor: 0,
        maxDD: 0,
      };
    }

    const wrScore = Math.min(100, Math.max(0, Math.round(winRate)));
    const pfScore = Math.min(100, Math.max(0, Math.round((profitFactor / 2.5) * 100)));

    const winTrades = convertedTrades.filter((t) => t.netPnl > 0);
    const lossTrades = convertedTrades.filter((t) => t.netPnl < 0);
    const avgWin = winTrades.length > 0 ? grossProfit / winTrades.length : 0;
    const avgLoss = lossTrades.length > 0 ? grossLoss / lossTrades.length : 0;
    const winLossRatio = avgLoss > 0 ? avgWin / avgLoss : (avgWin > 0 ? 3 : 1);
    const winLossScore = Math.min(100, Math.max(0, Math.round((winLossRatio / 2.5) * 100)));

    let peak = 0;
    let maxDD = 0;
    let cum = 0;
    convertedTrades.forEach((t) => {
      cum += t.netPnl;
      if (cum > peak) peak = cum;
      const dd = peak - cum;
      if (dd > maxDD) maxDD = dd;
    });

    const recoveryFactor = maxDD > 0 ? netPnl / maxDD : (netPnl > 0 ? 3 : 0);
    const recoveryScore = Math.min(100, Math.max(0, Math.round((Math.max(0, recoveryFactor) / 2.5) * 100)));

    const ddContainment = grossProfit > 0 
      ? Math.max(0, Math.min(100, Math.round((1 - (maxDD / (grossProfit + maxDD))) * 100))) 
      : (netPnl >= 0 ? 80 : 35);

    const consistencyScore = Math.min(100, Math.max(0, Math.round(planAdherenceRate || (winRate * 0.7 + 20))));

    const radarData = [
      { metric: "Win %", value: wrScore, rawText: `${winRate.toFixed(1)}%` },
      { metric: "Profit Factor", value: pfScore, rawText: grossLoss === 0 && grossProfit > 0 ? "∞" : profitFactor.toFixed(2) },
      { metric: "Avg Win/Loss", value: winLossScore, rawText: avgLoss === 0 && avgWin > 0 ? "All Wins" : avgWin === 0 && avgLoss > 0 ? "All Losses" : `${winLossRatio.toFixed(2)}x` },
      { metric: "Recovery", value: recoveryScore, rawText: `${Math.max(0, recoveryFactor).toFixed(2)}` },
      { metric: "DD Control", value: ddContainment, rawText: `${ddContainment}%` },
      { metric: "Consistency", value: consistencyScore, rawText: `${consistencyScore}%` },
    ];

    const compositeScore = Math.round(
      (wrScore + pfScore + winLossScore + recoveryScore + ddContainment + consistencyScore) / 6
    );

    return {
      radarData,
      compositeScore,
      avgWin,
      avgLoss,
      winLossRatio,
      recoveryFactor,
      maxDD,
    };
  }, [convertedTrades, winRate, profitFactor, grossProfit, grossLoss, netPnl, planAdherenceRate]);

  // Format Helper with Indian numbering support
  const formatMoney = (val: number) => {
    if (val === 0 || isNaN(val)) return `${currSym}0.00`;
    const isNeg = val < 0;
    const abs = Math.abs(val);
    const formatted = abs.toLocaleString(numLocale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return `${isNeg ? "-" : "+"}${currSym}${formatted}`;
  };

  // Lifetime P&L for the active account
  const totalAccountPnl = useMemo(() => {
    return accountTrades.reduce((acc, t) => {
      const origPnl = Number(t.originalPnl ?? t.realizedPnl ?? t.pnl ?? 0);
      const origCurr = detectTradeCurrency(t);
      return acc + convertPnl(origPnl, origCurr, currency, getTradeFxRate(t, rate));
    }, 0);
  }, [accountTrades, currency, rate]);

  // Current calendar month P&L for the active account
  const currentMonthPnl = useMemo(() => {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();
    return accountTrades.reduce((acc, t) => {
      const d = getTradeDate(t);
      if (!d || d.getFullYear() !== currentYear || d.getMonth() !== currentMonth) return acc;
      const origPnl = Number(t.originalPnl ?? t.realizedPnl ?? t.pnl ?? 0);
      const origCurr = detectTradeCurrency(t);
      return acc + convertPnl(origPnl, origCurr, currency, getTradeFxRate(t, rate));
    }, 0);
  }, [accountTrades, currency, rate]);

  // Behavioral Habit & Discipline Calculations for this window
  const { leakCounts, edgeCounts } = useMemo(() => {
    const leaks: Record<string, { count: number; totalCost: number; trades: any[] }> = {};
    const edges: Record<string, { count: number; totalGain: number; trades: any[] }> = {};

    convertedTrades.forEach((t) => {
      const pnl = t.netPnl;
      const tag = String(t.psychology?.behavioralTag || t.psychology?.negativeTag || (t.mistakes && t.mistakes[0]) || "").toLowerCase();
      const notes = String(t.negativeNotes || t.notes || t.entryReason || t.lessonLearned || "").toLowerCase();
      const mistakes = Array.isArray(t.mistakes) ? t.mistakes.map((m: any) => String(m).toLowerCase()) : [];
      const emotion = String(t.emotion || "").toLowerCase();

      const matches = (key: string) => {
        return tag.includes(key) || notes.includes(key) || mistakes.some((m: string) => m.includes(key)) || emotion.includes(key);
      };

      const checkLeak = (key: string, name: string) => {
        if (matches(key)) {
          if (!leaks[name]) leaks[name] = { count: 0, totalCost: 0, trades: [] };
          leaks[name].count += 1;
          if (pnl < 0) leaks[name].totalCost += Math.abs(pnl);
          leaks[name].trades.push(t);
        }
      };

      const checkEdge = (key: string, name: string) => {
        if (matches(key)) {
          if (!edges[name]) edges[name] = { count: 0, totalGain: 0, trades: [] };
          edges[name].count += 1;
          if (pnl > 0) edges[name].totalGain += pnl;
          edges[name].trades.push(t);
        }
      };

      checkLeak("revenge", "Revenge Trading");
      checkLeak("fomo", "FOMO Entry");
      checkLeak("moved stop", "Moved Stop Loss");
      checkLeak("overtrad", "Overtrading");
      checkLeak("early exit", "Premature Exit");
      checkLeak("oversize", "Oversized Position");
      checkLeak("checklist", "Ignored Checklist");

      // Missing Stop Loss: losing trades executed without hard stop loss (excluding binary options)
      const isBinary = t.assetClass === "Binary" || t.tradeMode === "BINARY";
      const stopLossVal = Number(t.stopLoss || 0);
      const hasExplicitStop = stopLossVal > 0 || (t as any).hasStop === true;
      if (!isBinary && (!hasExplicitStop || matches("no stop") || matches("missing stop")) && pnl < 0) {
        if (!leaks["Missing Stop Loss"]) leaks["Missing Stop Loss"] = { count: 0, totalCost: 0, trades: [] };
        leaks["Missing Stop Loss"].count += 1;
        leaks["Missing Stop Loss"].totalCost += Math.abs(pnl);
        leaks["Missing Stop Loss"].trades.push(t);
      }

      checkEdge("followed plan", "Followed Plan Strictly");
      checkEdge("patient", "Patient Confirmation");
      checkEdge("let winner", "Let Winner Run");
      checkEdge("a+ setup", "A+ Setup Execution");
      checkEdge("honored stop", "Honored Stop Loss");
      checkEdge("disciplin", "Disciplined Sizing");

      // Only count trades explicitly marked as 'Plan Followed' for positive edge adherence
      if (t.followedPlan === true || (t.psychology && t.psychology.followedPlan === true)) {
        if (!edges["Followed Trading Plan"]) {
          edges["Followed Trading Plan"] = { count: 0, totalGain: 0, trades: [] };
        }
        edges["Followed Trading Plan"].count += 1;
        if (pnl > 0) edges["Followed Trading Plan"].totalGain += pnl;
        edges["Followed Trading Plan"].trades.push(t);
      } else if (
        t.followedPlan === false || 
        (Array.isArray(t.brokenRuleIds) && t.brokenRuleIds.length > 0) || 
        (Array.isArray(t.mistakes) && t.mistakes.length > 0) || 
        (t.psychology && t.psychology.followedPlan === false)
      ) {
        // Anomalies strictly when user marked plan not followed or checklist/rule breach
        if (!leaks["Rule Breach / Plan Deviation"]) {
          leaks["Rule Breach / Plan Deviation"] = { count: 0, totalCost: 0, trades: [] };
        }
        leaks["Rule Breach / Plan Deviation"].count += 1;
        if (pnl < 0) leaks["Rule Breach / Plan Deviation"].totalCost += Math.abs(pnl);
        leaks["Rule Breach / Plan Deviation"].trades.push(t);
      }
    });

    return { leakCounts: leaks, edgeCounts: edges };
  }, [convertedTrades]);

  const sortedLeaks = useMemo(() => {
    return Object.entries(leakCounts).sort((a, b) => b[1].count - a[1].count);
  }, [leakCounts]);

  const sortedEdges = useMemo(() => {
    return Object.entries(edgeCounts).sort((a, b) => b[1].count - a[1].count);
  }, [edgeCounts]);

  // Granular Rule Violations & Mistakes with user prepared notes (compact view)
  const tradeViolationsList = useMemo(() => {
    const list: Array<{
      id: string;
      tradeId: string;
      symbol: string;
      side: string;
      dateTime: string;
      violationType: string;
      reason: string;
      cost: number;
      severity: "HIGH" | "MEDIUM" | "LOW";
    }> = [];

    convertedTrades.forEach((t) => {
      const pnl = t.netPnl;
      const hasExplicitMistake = Array.isArray(t.mistakes) && t.mistakes.length > 0;
      const hasBrokenRules = Array.isArray(t.brokenRuleIds) && t.brokenRuleIds.length > 0;
      const planBroken = t.followedPlan === false || (t.psychology && t.psychology.followedPlan === false);
      const hasNegativeNote = !!(t.negativeNotes?.trim());
      const isNegativeEmotion = t.emotion && /FOMO|REVENGE|ANGRY|FEAR|GREED|TILT/i.test(String(t.emotion));
      const tag = t.psychology?.negativeTag || t.psychology?.behavioralTag || (t.mistakes && t.mistakes[0]);
      const isBinaryTrade = t.assetClass === "Binary" || t.tradeMode === "BINARY";
      const stopLossVal = Number(t.stopLoss || 0);
      const hasStop = stopLossVal > 0 || (t as any).hasStop === true;
      const isMissingStop = !isBinaryTrade && !hasStop && pnl < 0;

      if (planBroken || hasBrokenRules || hasExplicitMistake || (pnl < 0 && isNegativeEmotion) || hasNegativeNote || tag || isMissingStop) {
        let vType = tag || "Plan Deviation";
        if (isMissingStop && !tag && !hasExplicitMistake) vType = "Missing Stop Loss";
        else if (hasExplicitMistake) vType = t.mistakes[0];
        else if (hasBrokenRules) vType = `${t.brokenRuleIds.length} Rule(s) Broken`;
        else if (planBroken) vType = "Plan Not Followed";
        else if (isNegativeEmotion) vType = `${t.emotion} Emotion`;

        const userNote = isMissingStop
          ? "Executed market order without defining protective stop-loss."
          : (t.negativeNotes?.trim() || t.notes?.trim() || t.entryReason?.trim() || "Execution breach logged during trade.");

        list.push({
          id: `viol-${t.id}`,
          tradeId: t.id,
          symbol: t.symbol || "TRADE",
          side: (t.side || "LONG").toUpperCase(),
          dateTime: t.closedAt || t.openedAt || t.entryTime || new Date().toISOString(),
          violationType: vType,
          reason: userNote,
          cost: pnl < 0 ? Math.abs(pnl) : 0,
          severity: pnl < 0 ? "HIGH" : "MEDIUM",
        });
      }
    });

    return list.sort((a, b) => new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime());
  }, [convertedTrades]);

  // Equity Trajectory Data for the window
  const equityChartData = useMemo(() => {
    if (convertedTrades.length === 0) return [];

    const sorted = [...convertedTrades].sort(
      (a, b) => getTradeTimestamp(a) - getTradeTimestamp(b)
    );

    let cumulative = 0;
    const points = sorted.map((t, idx) => {
      cumulative += t.netPnl;
      const d = getTradeDate(t) || new Date();
      const dateLabel = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      const fullTimeLabel = d.toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });

      return {
        tradeIndex: idx + 1,
        tradeId: t.id || `trade-${idx + 1}`,
        date: dateLabel,
        fullTime: fullTimeLabel,
        symbol: t.symbol || "Trade",
        side: t.side || (t.tradeMetadata as any)?.optionType || (t.tradeMetadata as any)?.type || "Trade",
        tradePnl: Math.round(t.netPnl * 100) / 100,
        equity: Math.round(cumulative * 100) / 100,
        isBaseline: false,
      };
    });

    if (points.length === 1) {
      return [
        {
          tradeIndex: 0,
          tradeId: "baseline-0",
          date: "Start",
          fullTime: "Initial Baseline",
          symbol: "Baseline",
          side: "Origin",
          tradePnl: 0,
          equity: 0,
          isBaseline: true,
        },
        points[0],
      ];
    }

    return points;
  }, [convertedTrades]);

  // X-Axis ticks calculation for equity trajectory chart
  const xAxisTicks = useMemo(() => {
    const n = equityChartData.length;
    if (n === 0) return [];
    if (n <= 5) return equityChartData.map((d) => d.tradeIndex);

    const minIdx = equityChartData[0]?.tradeIndex ?? 1;
    const maxIdx = equityChartData[n - 1]?.tradeIndex ?? n;
    const count = 4;
    const step = (maxIdx - minIdx) / (count - 1);
    const ticks: number[] = [];
    for (let i = 0; i < count; i++) {
      ticks.push(Math.round(minIdx + i * step));
    }
    return Array.from(new Set(ticks)).sort((a, b) => a - b);
  }, [equityChartData]);

  const formatXAxisTick = (val: number) => {
    if (val === 0) return "Start";
    const item = equityChartData.find((d) => d.tradeIndex === val);
    if (!item) return "";

    const firstDate = equityChartData.find((d) => !d.isBaseline)?.date;
    const allSameDate = equityChartData.every((d) => d.isBaseline || d.date === firstDate);
    if (allSameDate) {
      return val === 1 ? item.date : `#${val}`;
    }
    return item.date;
  };

  // Daily P&L Distribution Data (Fixed for all PnL magnitudes with trade counts)
  const dailyPnlData = useMemo(() => {
    const map: Record<string, { date: string; displayDate: string; pnl: number; tradesCount: number; wins: number; losses: number }> = {};

    convertedTrades.forEach((t) => {
      const d = getTradeDate(t);
      if (!d) return;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const displayDate = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });

      if (!map[key]) {
        map[key] = { date: key, displayDate, pnl: 0, tradesCount: 0, wins: 0, losses: 0 };
      }
      map[key].pnl += t.netPnl;
      map[key].tradesCount += 1;
      if (t.netPnl > 0) map[key].wins += 1;
      else if (t.netPnl < 0) map[key].losses += 1;
    });

    return Object.values(map).sort((a, b) => a.date.localeCompare(b.date));
  }, [convertedTrades]);

  // Setup / Strategy Performance for this window
  const setupPerformance = useMemo(() => {
    const map: Record<string, { count: number; wins: number; losses: number; pnl: number }> = {};

    convertedTrades.forEach((t) => {
      const name = (typeof t.setup === "object" && t.setup !== null ? t.setup.name : t.setup) || t.setupLegacy || "Discretionary";
      const pnl = t.netPnl;

      if (!map[name]) {
        map[name] = { count: 0, wins: 0, losses: 0, pnl: 0 };
      }
      map[name].count += 1;
      map[name].pnl += pnl;
      if (pnl > 0) map[name].wins += 1;
      else if (pnl < 0) map[name].losses += 1;
    });

    return Object.entries(map).sort((a, b) => b[1].pnl - a[1].pnl);
  }, [convertedTrades]);

  // BlurGlideMenu data for "Choose Month" and Timeframes matching the Trade Logs style
  const monthFilterMenuData = useMemo(() => {
    return {
      rows: [
        {
          id: "timeframe-presets",
          label: "Timeframe Presets",
          icon: Clock,
          panel: {
            rows: [
              {
                id: "this-month-preset",
                label: "This Month",
                action: () => {
                  const now = new Date();
                  setSelectedMonth(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`);
                  setWindowMode("month");
                },
              },
              {
                id: "last-month-preset",
                label: "Last Month",
                action: () => {
                  const now = new Date();
                  const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
                  setSelectedMonth(`${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, "0")}`);
                  setWindowMode("month");
                },
              },
              {
                id: "this-week-preset",
                label: "This Week",
                action: () => setWindowMode("week"),
              },
              {
                id: "all-time-preset",
                label: "All Time",
                action: () => setWindowMode("all"),
              },
            ],
          },
        },
        {
          id: "calendar-months",
          label: "Choose Calendar Month",
          icon: Calendar,
          panel: {
            search: "Search month...",
            rows: availableMonths.map((m) => {
              const [year, month] = m.split("-");
              const label = new Date(parseInt(year), parseInt(month) - 1, 1).toLocaleDateString("en-US", {
                month: "long",
                year: "numeric",
              });
              return {
                id: m,
                label,
                action: () => {
                  setSelectedMonth(m);
                  setWindowMode("month");
                },
              };
            }),
          },
        },
      ],
    };
  }, [availableMonths]);

  const profiles = useMemo(() => getUserProfiles(), []);
  const activeFilterCount = useMemo(() => {
    return [
      filterState.datePreset !== "all",
      filterState.direction !== "all",
      filterState.tradeType !== "all",
      filterState.assetClass !== "all",
      filterState.outcome !== "all",
      filterState.accountId !== "all",
      (filterState.emotion ?? "all") !== "all",
      (filterState.planAdherence ?? "all") !== "all",
      (filterState.source ?? "all") !== "all",
      (filterState.setupStatus ?? "all") !== "all",
    ].filter(Boolean).length;
  }, [filterState]);

  return (
    <div className="space-y-6 animate-in fade-in duration-300 pb-16 transition-all">
      {/* 1. Clean Open Header Bar (Mobile: compact 1-line title + icon controls above slider; Desktop: Title+trades left, Slider middle, Labeled controls right) */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 sm:gap-4">
        {/* Left: Title + Analyzed count (+ Mobile-only compact icon controls) */}
        <div className="flex flex-col gap-2 w-full lg:w-auto lg:order-1 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-baseline gap-2 min-w-0 shrink-0">
              <HeadingTooltip tip="Deep performance telemetry across your trades, time windows, risk multiples, and execution habits. Hover on desktop or tap on mobile." side="bottom">
                <h1 className="text-lg sm:text-2xl font-bold tracking-tight text-foreground">Analytics</h1>
              </HeadingTooltip>
              <Link
                href="/dashboard/support?section=analytics"
                title="How Analytics & Performance metrics are calculated"
                aria-label="Analytics help"
                className="w-6 h-6 rounded-full border border-border bg-card flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors shrink-0 self-center"
              >
                <span className="text-[11px] font-bold">?</span>
              </Link>
              <span className="text-[11px] sm:text-xs text-muted-foreground font-mono font-semibold px-1.5 lg:px-2 py-0.5 rounded-md bg-secondary/70 border border-border/60 shrink-0">
                {convertedTrades.length}
                <span className="hidden lg:inline"> trades</span>
              </span>
            </div>

            {/* Mobile-only compact controls (kept exact) */}
            <div className="flex lg:hidden items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  playSound("click");
                  setIsFilterModalOpen(true);
                }}
                title="Filters"
                aria-label="Filters"
                className={`relative p-1.5 rounded-xl border transition-all active:scale-95 cursor-pointer ${
                  activeFilterCount > 0
                    ? "bg-primary/10 border-primary/40 text-primary"
                    : "bg-secondary/80 border-border text-muted-foreground hover:text-foreground hover:bg-secondary"
                }`}
              >
                <SlidersHorizontal size={14} />
                {activeFilterCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[14px] h-3.5 px-1 rounded-full bg-primary text-primary-foreground text-[9px] font-bold flex items-center justify-center">
                    {activeFilterCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  playSound("click");
                  setHidePnl(!hidePnl);
                }}
                title={hidePnl ? "Show P&L" : "Hide P&L"}
                aria-label={hidePnl ? "Show P&L" : "Hide P&L"}
                className="p-1.5 rounded-xl border text-muted-foreground hover:text-foreground bg-secondary/80 hover:bg-secondary border-border transition-all active:scale-95 cursor-pointer"
              >
                {hidePnl ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>

              <div className="flex items-center bg-secondary p-0.5 rounded-xl border border-border">
                {orderedCurrencies.map((curr) => (
                  <button
                    key={curr}
                    type="button"
                    onClick={() => handleCurrencyChange(curr)}
                    className={`px-2 py-1 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                      currency === curr
                        ? "bg-card text-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {curr === "INR" ? "₹" : "$"}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => fetchTrades(true)}
                disabled={isRefreshing || loading}
                className="p-1.5 rounded-xl text-muted-foreground hover:bg-secondary hover:text-foreground border border-border transition-all active:scale-95 cursor-pointer"
                title="Refresh Data"
                aria-label="Refresh Data"
              >
                <RefreshCw size={14} className={isRefreshing ? "animate-spin text-emerald-500" : ""} />
              </button>
            </div>
          </div>

          {/* Custom Date Inputs if custom range selected */}
          {filterState.datePreset === "custom" && (
            <div className="flex items-center gap-1.5 bg-secondary/80 px-2 py-1 rounded-xl border border-border text-xs animate-in fade-in w-fit">
              <span className="text-[10px] text-muted-foreground uppercase font-bold">From</span>
              <input
                type="date"
                value={filterState.customStartDate}
                onChange={(e) => setFilterState((prev) => ({ ...prev, customStartDate: e.target.value }))}
                className="bg-transparent border-none text-foreground font-mono text-xs outline-none cursor-pointer"
              />
              <span className="text-[10px] text-muted-foreground uppercase font-bold">To</span>
              <input
                type="date"
                value={filterState.customEndDate}
                onChange={(e) => setFilterState((prev) => ({ ...prev, customEndDate: e.target.value }))}
                className="bg-transparent border-none text-foreground font-mono text-xs outline-none cursor-pointer"
              />
            </div>
          )}
        </div>

        {/* Desktop-only Right Controls with Labels (Filters, Hide P&L, Currency, Refresh) */}
        <div className="hidden lg:flex items-center gap-2 shrink-0 lg:order-3">
          <button
            type="button"
            onClick={() => {
              playSound("click");
              setIsFilterModalOpen(true);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all active:scale-95 cursor-pointer ${
              activeFilterCount > 0
                ? "bg-primary/10 border-primary/40 text-primary"
                : "bg-secondary/80 border-border text-muted-foreground hover:text-foreground hover:bg-secondary"
            }`}
          >
            <SlidersHorizontal size={13} />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-primary text-primary-foreground text-[10px] font-bold">
                {activeFilterCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              playSound("click");
              setHidePnl(!hidePnl);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold text-muted-foreground hover:text-foreground bg-secondary/80 hover:bg-secondary border-border transition-all active:scale-95 cursor-pointer"
          >
            {hidePnl ? <EyeOff size={13} /> : <Eye size={13} />}
            <span>{hidePnl ? "Show P&L" : "Hide P&L"}</span>
          </button>

          <div className="flex items-center bg-secondary p-0.5 rounded-xl border border-border">
            {orderedCurrencies.map((curr) => (
              <button
                key={curr}
                type="button"
                onClick={() => handleCurrencyChange(curr)}
                className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                  currency === curr
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {curr === "INR" ? "₹ INR" : "$ USD"}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => fetchTrades(true)}
            disabled={isRefreshing || loading}
            className="p-2 rounded-xl text-muted-foreground hover:bg-secondary hover:text-foreground border border-border transition-all active:scale-95 cursor-pointer"
            title="Refresh Data"
            aria-label="Refresh Data"
          >
            <RefreshCw size={14} className={isRefreshing ? "animate-spin text-emerald-500" : ""} />
          </button>
        </div>

        {/* Center: Minimal Pill Navigation Tabs (auto-centers active tab on mobile, sits in middle on desktop) */}
        <div className="flex items-center gap-1 bg-secondary/80 p-1 rounded-2xl border border-border/60 overflow-x-auto no-scrollbar scroll-smooth lg:order-2 lg:mx-auto">
          {[
            { id: "overview", label: "Overview", tip: "High-level P&L, win rate, Payoff Ratio, Profit Factor, equity curve, and execution radar." },
            { id: "performance", label: "Performance", tip: "Strategy win rates, Playbook report card, traded instruments, and profitable confluences." },
            { id: "time", label: "Time", tip: "Session rankings, hour-by-weekday heatmaps, and hold-time profitability." },
            { id: "habits", label: "Habits", tip: "Rule adherence, day shape, trade number impact, sizing ladder, and mistake cost analysis." },
            { id: "insights", label: "Insights", tip: "AI-surfaced behavioral patterns, biases, and actionable edge recommendations." },
            { id: "risk", label: "Risk", tip: "Plain-numbers R-multiple breakdown and underwater equity drawdown." },
          ].map((tab) => {
            const isLocked = userTier === "basic" && tab.id !== "overview";
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  if (activeTab === tab.id && el) {
                    el.scrollIntoView({
                      behavior: "smooth",
                      inline: "center",
                      block: "nearest",
                    });
                  }
                }}
                onClick={(e) => {
                  playSound("click");
                  if (isLocked) {
                    toast.info("Upgrade to Pro or Premium to unlock " + tab.label);
                    return;
                  }
                  setActiveTab(tab.id as any);
                  e.currentTarget.scrollIntoView({
                    behavior: "smooth",
                    inline: "center",
                    block: "nearest",
                  });
                }}
                className={`relative px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all shrink-0 cursor-pointer inline-flex items-center gap-1.5 ${
                  activeTab === tab.id
                    ? "text-foreground font-bold"
                    : isLocked
                    ? "text-muted-foreground/70 hover:text-muted-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {activeTab === tab.id && (
                  <motion.div
                    layoutId="activeAnalyticsTab"
                    className="absolute inset-0 bg-card rounded-xl shadow-xs border border-border/60"
                    transition={{ type: "spring", stiffness: 450, damping: 35 }}
                  />
                )}
                <HeadingTooltip tip={tab.tip} side="bottom" showIndicator={false}>
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    {isLocked && <Lock size={11} className="text-amber-500 shrink-0" />}
                    {tab.label}
                  </span>
                </HeadingTooltip>
              </button>
            );
          })}
        </div>

      </div>

      {/* Active Filter Chips */}
      {activeFilterCount > 0 && (
        <div className="flex items-center gap-2 flex-wrap text-xs">
          <span className="text-[11px] text-muted-foreground font-medium">Active filters:</span>
          {filterState.datePreset !== "all" && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-secondary border border-border text-foreground font-mono text-[11px]">
              Date: {filterState.datePreset}
              <button
                onClick={() => setFilterState((prev) => ({ ...prev, datePreset: "all" }))}
                className="hover:text-rose-500 ml-1 cursor-pointer"
              >
                <X size={11} />
              </button>
            </span>
          )}
          {filterState.direction !== "all" && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-secondary border border-border text-foreground font-mono text-[11px]">
              Direction: {filterState.direction}
              <button
                onClick={() => setFilterState((prev) => ({ ...prev, direction: "all" }))}
                className="hover:text-rose-500 ml-1 cursor-pointer"
              >
                <X size={11} />
              </button>
            </span>
          )}
          {filterState.tradeType !== "all" && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-secondary border border-border text-foreground font-mono text-[11px]">
              Type: {filterState.tradeType}
              <button
                onClick={() => setFilterState((prev) => ({ ...prev, tradeType: "all" }))}
                className="hover:text-rose-500 ml-1 cursor-pointer"
              >
                <X size={11} />
              </button>
            </span>
          )}
          {filterState.assetClass !== "all" && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-secondary border border-border text-foreground font-mono text-[11px]">
              Market: {filterState.assetClass}
              <button
                onClick={() => setFilterState((prev) => ({ ...prev, assetClass: "all" }))}
                className="hover:text-rose-500 ml-1 cursor-pointer"
              >
                <X size={11} />
              </button>
            </span>
          )}
          {filterState.outcome !== "all" && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-secondary border border-border text-foreground font-mono text-[11px]">
              Outcome: {filterState.outcome}
              <button
                onClick={() => setFilterState((prev) => ({ ...prev, outcome: "all" }))}
                className="hover:text-rose-500 ml-1 cursor-pointer"
              >
                <X size={11} />
              </button>
            </span>
          )}
          {filterState.accountId !== "all" && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-secondary border border-border text-foreground font-mono text-[11px]">
              Account: {filterState.accountId}
              <button
                onClick={() => setFilterState((prev) => ({ ...prev, accountId: "all" }))}
                className="hover:text-rose-500 ml-1 cursor-pointer"
              >
                <X size={11} />
              </button>
            </span>
          )}
          <button
            onClick={() => setFilterState(DEFAULT_FILTERS)}
            className="text-[11px] text-muted-foreground hover:text-foreground underline ml-1 cursor-pointer"
          >
            Clear all
          </button>
        </div>
      )}

      {/* 2. Dynamic Tab Sections with Smooth Horizontal Slide */}
      <HorizontalTabSlide
        activeKey={activeTab}
        tabOrder={["overview", "performance", "time", "habits", "insights", "risk"]}
      >
        {activeTab === "overview" && (
          <TabOverview
            trades={convertedTrades}
            currencySymbol={currSym}
            hidePnl={hidePnl}
            formatMoney={formatMoney}
          />
        )}

        {activeTab === "performance" && userTier !== "basic" && (
          <TabPerformance
            trades={convertedTrades}
            currencySymbol={currSym}
            hidePnl={hidePnl}
            formatMoney={formatMoney}
          />
        )}

        {activeTab === "time" && userTier !== "basic" && (
          <TabTime
            trades={convertedTrades}
            currencySymbol={currSym}
            hidePnl={hidePnl}
            formatMoney={formatMoney}
          />
        )}

        {activeTab === "habits" && userTier !== "basic" && (
          <TabHabits
            trades={convertedTrades}
            currencySymbol={currSym}
            hidePnl={hidePnl}
            formatMoney={formatMoney}
          />
        )}

        {activeTab === "insights" && userTier !== "basic" && (
          <TabInsights
            trades={convertedTrades}
            currencySymbol={currSym}
            hidePnl={hidePnl}
            formatMoney={formatMoney}
            timeframeLabel={
              filterState.datePreset === "all"
                ? "All Time"
                : filterState.datePreset === "today"
                ? "Today"
                : filterState.datePreset === "week"
                ? "This Week"
                : filterState.datePreset === "month"
                ? "This Month"
                : filterState.datePreset === "last30"
                ? "30 Days"
                : filterState.datePreset === "ytd"
                ? "YTD"
                : "Custom"
            }
          />
        )}

        {activeTab === "risk" && userTier !== "basic" && (
          <TabRisk
            trades={convertedTrades}
            currencySymbol={currSym}
            hidePnl={hidePnl}
            formatMoney={formatMoney}
          />
        )}
      </HorizontalTabSlide>


      {/* Deep Behavioral Habit & Discipline Drilldown Modal */}
      {selectedBehavior && (
        <div 
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-200"
          onClick={() => setSelectedBehavior(null)}
        >
          <div 
            className="bg-card border border-border rounded-2xl w-full max-w-3xl max-h-[90vh] shadow-2xl overflow-hidden flex flex-col my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className={`p-4 sm:p-5 border-b border-border/70 flex items-start justify-between gap-3 ${
              selectedBehavior.type === "edge" ? "bg-emerald-500/10" : "bg-rose-500/10"
            }`}>
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                    selectedBehavior.type === "edge"
                      ? "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                      : "bg-rose-500/20 text-rose-500 border-rose-500/30"
                  }`}>
                    {selectedBehavior.type === "edge" ? "POSITIVE STRENGTH / EDGE" : "BEHAVIORAL CAPITAL LEAK"}
                  </span>
                  <span className="text-xs text-muted-foreground font-mono">
                    {selectedBehavior.count} occurrence{selectedBehavior.count === 1 ? "" : "s"}
                  </span>
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-foreground truncate">
                  {selectedBehavior.name}
                </h3>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <div className="text-right">
                  <span className="text-[10px] uppercase font-mono text-muted-foreground block">Net Financial Impact</span>
                  <span className={`text-base sm:text-lg font-bold font-mono ${
                    selectedBehavior.type === "edge" ? "text-emerald-500" : "text-rose-500"
                  }`}>
                    {selectedBehavior.type === "edge" ? "+" : "-"}{currSym}{formatCompactNumber(selectedBehavior.totalAmount, currency)}
                  </span>
                </div>
                <button
                  onClick={() => setSelectedBehavior(null)}
                  className="p-1.5 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                  aria-label="Close modal"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-4 sm:p-6 overflow-y-auto space-y-5 custom-scrollbar">
              {(() => {
                const habitTrades = selectedBehavior.trades || [];
                const habitWins = habitTrades.filter((t: any) => (t.netPnl || 0) > 0).length;
                const habitWinRate = habitTrades.length > 0 ? (habitWins / habitTrades.length) * 100 : (selectedBehavior.type === "edge" ? 100 : 0);
                const avgImpact = habitTrades.length > 0 ? selectedBehavior.totalAmount / habitTrades.length : selectedBehavior.totalAmount;
                const remediation = getBehavioralRemediation(selectedBehavior.name);

                return (
                  <>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      <div className="p-3 rounded-xl bg-secondary/40 border border-border/60">
                        <span className="text-[10px] uppercase font-mono text-muted-foreground block">Audited Trades</span>
                        <span className="text-base font-bold font-mono text-foreground">{habitTrades.length}</span>
                      </div>
                      <div className="p-3 rounded-xl bg-secondary/40 border border-border/60">
                        <span className="text-[10px] uppercase font-mono text-muted-foreground block">Habit Win Rate</span>
                        <span className={`text-base font-bold font-mono ${habitWinRate >= 50 ? "text-emerald-500" : "text-rose-500"}`}>
                          {habitWinRate.toFixed(0)}%
                        </span>
                      </div>
                      <div className="p-3 rounded-xl bg-secondary/40 border border-border/60">
                        <span className="text-[10px] uppercase font-mono text-muted-foreground block">Avg per Trade</span>
                        <span className={`text-base font-bold font-mono ${selectedBehavior.type === "edge" ? "text-emerald-500" : "text-rose-500"}`}>
                          {selectedBehavior.type === "edge" ? "+" : "-"}{currSym}{formatCompactNumber(avgImpact, currency)}
                        </span>
                      </div>
                      <div className="p-3 rounded-xl bg-secondary/40 border border-border/60">
                        <span className="text-[10px] uppercase font-mono text-muted-foreground block">Discipline Status</span>
                        <span className="text-xs font-bold text-foreground flex items-center gap-1 mt-1">
                          {selectedBehavior.type === "edge" ? (
                            <><CheckCircle2 size={13} className="text-emerald-500 shrink-0" /> Compounding</>
                          ) : (
                            <><AlertTriangle size={13} className="text-rose-500 shrink-0" /> Drain Active</>
                          )}
                        </span>
                      </div>
                    </div>

                    {/* Root Cause & Psychological Mechanism */}
                    <div className="p-4 rounded-xl border border-border bg-secondary/20 space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                        <Brain size={15} className="text-primary" />
                        <span>Root Trigger &amp; Psychological Mechanism</span>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {remediation.rootCause}
                      </p>
                      <div className="pt-1.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                        <span className="font-semibold text-foreground font-mono">Cognitive Bias:</span>
                        <span className="px-2 py-0.5 rounded bg-muted/80 text-foreground font-medium">
                          {remediation.bias}
                        </span>
                      </div>
                    </div>

                    {/* Prescriptive Guardrail & Recommended Protocol */}
                    <div className={`p-4 rounded-xl border space-y-2.5 ${
                      selectedBehavior.type === "edge"
                        ? "border-emerald-500/30 bg-emerald-500/5"
                        : "border-rose-500/30 bg-rose-500/5"
                    }`}>
                      <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                        <Scale size={15} className={selectedBehavior.type === "edge" ? "text-emerald-500" : "text-rose-500"} />
                        <span>Prescriptive Execution Guardrail</span>
                      </div>
                      <p className="text-xs font-medium text-foreground">
                        {remediation.guardrail}
                      </p>
                      <div className="space-y-1.5 pt-1">
                        <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground block">
                          Action Checklist
                        </span>
                        {remediation.steps.map((step, idx) => (
                          <div key={idx} className="flex items-start gap-2 text-xs text-muted-foreground">
                            <span className="font-mono text-primary font-bold text-[11px] mt-0.5">{idx + 1}.</span>
                            <span>{step}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Linked Trades Audit Feed */}
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <BookOpen size={14} className="text-primary" />
                          <span className="text-xs font-bold text-foreground">
                            Audited Trade Log ({habitTrades.length})
                          </span>
                        </div>
                        <span className="text-[10px] font-mono text-muted-foreground">
                          Chronological executions
                        </span>
                      </div>

                      {habitTrades.length > 0 ? (
                        <div className="space-y-2 max-h-56 overflow-y-auto custom-scrollbar pr-1">
                          {habitTrades.map((t: any) => {
                            const tPnl = Number(t.netPnl !== undefined ? t.netPnl : (t.realizedPnl ?? t.pnl ?? 0));
                            const tDate = t.closedAt || t.openedAt || t.entryTime || t.createdAt;
                            const noteText = t.negativeNotes || t.notes || t.entryReason || t.lessonLearned || "No execution note recorded";
                            return (
                              <div
                                key={t.id}
                                className="p-3 rounded-xl border border-border bg-secondary/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                              >
                                <div className="min-w-0 space-y-1">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="font-mono font-bold text-foreground">
                                      {t.symbol || "TRADE"}
                                    </span>
                                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                      (t.side || "LONG").toUpperCase() === "BUY" || (t.side || "LONG").toUpperCase() === "LONG"
                                        ? "bg-emerald-500/10 text-emerald-500"
                                        : "bg-rose-500/10 text-rose-500"
                                    }`}>
                                      {(t.side || "LONG").toUpperCase()}
                                    </span>
                                    {tDate && (
                                      <span className="text-[10px] text-muted-foreground font-mono">
                                        {new Date(tDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[11px] text-muted-foreground italic truncate max-w-lg">
                                    &quot;{noteText}&quot;
                                  </p>
                                </div>
                                <div className="text-left sm:text-right shrink-0">
                                  <span className={`font-mono font-bold text-xs ${tPnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                                    {formatMoney(tPnl)}
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="p-4 rounded-xl border border-dashed border-border text-center text-xs text-muted-foreground">
                          Trades logged in this category match aggregate behavioral filters. Continue logging trade reflections to populate individual trade line items.
                        </div>
                      )}
                    </div>
                  </>
                );
              })()}
            </div>

            {/* Modal Footer */}
            <div className="p-3.5 sm:p-4 border-t border-border/70 bg-secondary/20 flex justify-end">
              <button
                onClick={() => setSelectedBehavior(null)}
                className="px-4 py-1.5 rounded-lg bg-primary text-primary-foreground font-semibold text-xs hover:bg-primary/90 transition-colors cursor-pointer"
              >
                Close Audit
              </button>
            </div>
          </div>
        </div>
      )}

      <AnalyticsFiltersModal
        isOpen={isFilterModalOpen}
        onClose={() => setIsFilterModalOpen(false)}
        filters={filterState}
        onApplyFilters={setFilterState}
        matchingCount={convertedTrades.length}
      />

    </div>
  );
}
