"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { useTheme } from "next-themes";
import { formatNumberSystem, formatCompactNumber } from "@/lib/utils";
import { useExchangeRate, detectTradeCurrency, convertPnl } from "@/lib/exchange-rate";
import { 
  dedupedFetch, 
  reconcileTrades, 
  invalidateClientCache,
  getTradesFromMemory,
  setTradesInMemory,
  clearTradesMemory,
  hasUserChangePending,
  clearUserChangePending,
  DB_SYNC_INTERVAL_MS,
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
  Filter,
  RefreshCw,
  Target,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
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
  Scale
} from "lucide-react";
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
  ReferenceLine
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
  const [windowMode, setWindowMode] = useState<"month" | "week" | "custom" | "all">("month");
  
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

  // User subscription tier for gating advanced insights without blur
  const [userTier, setUserTier] = useState<"basic" | "pro" | "premium">("pro");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const storedTier = localStorage.getItem("tradinglekha_tier") as any;
      if (storedTier === "premium" || storedTier === "pro" || storedTier === "basic") {
        setUserTier(storedTier);
      }
      const params = new URLSearchParams(window.location.search);
      const tab = params.get("tab");
      if (tab === "leak" || tab === "edge") {
        setBehavioralTab(tab);
      }
    }

    fetch("/api/jobs/data-retention")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.tier) {
          setUserTier(data.tier);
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
      try {
        localStorage.removeItem("tradinglekha_trades");
      } catch {}
    }

    // Only show loading if there are ZERO trades in memory or cache!
    if (tradesRef.current.length === 0 && !force) {
      setLoading(true);
    }

    try {
      const tradesData = await dedupedFetch<any[]>("/api/trades", { 
        tags: ["trades"],
        forceRefresh: force,
        cacheTtlMs: DB_SYNC_INTERVAL_MS,
      });
      if (Array.isArray(tradesData)) {
        clearUserChangePending();
        tradesRef.current = tradesData;
        setTradesInMemory(tradesData);
        syncDominantCurrency(tradesData);
        setTrades((current) => {
          const { items, changed } = reconcileTrades(current, tradesData);
          if (!changed && !force) return current;
          try {
            localStorage.setItem("tradinglekha_trades", JSON.stringify(items));
          } catch {}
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
        const cached = localStorage.getItem("tradinglekha_trades");
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) {
            initialTrades = parsed;
            setTradesInMemory(parsed);
          }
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
        if (hasUserChangePending() || timeSince >= DB_SYNC_INTERVAL_MS) {
          fetchTrades(false);
        }
      }
    };

    // 2-Minute Smart Auto-Refresh: Only queries DB if user changes occurred or cache expired
    const autoRefreshTimer = setInterval(() => {
      const timeSince = Date.now() - lastFetchedRef.current;
      if (hasUserChangePending() || timeSince >= AUTO_REFRESH_INTERVAL) {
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
            localStorage.setItem("tradinglekha_trades", JSON.stringify(combined));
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
            localStorage.setItem("tradinglekha_trades", JSON.stringify(combined));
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
            localStorage.setItem("tradinglekha_trades", JSON.stringify(next));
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
            localStorage.setItem("tradinglekha_trades", JSON.stringify(next));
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
            localStorage.setItem("tradinglekha_trades", JSON.stringify(next));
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

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", handleVisibilityChange);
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

  // Filter trades based on the active timeframe window
  const filteredTrades = useMemo(() => {
    if (windowMode === "all") return accountTrades;

    return accountTrades.filter((t) => {
      const d = getTradeDate(t);
      if (!d) return false;

      if (windowMode === "month") {
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
        return key === selectedMonth;
      }

      if (windowMode === "week") {
        return d >= currentWeekRange.start && d <= currentWeekRange.end;
      }

      if (windowMode === "custom") {
        if (!customStartDate && !customEndDate) return true;
        const start = customStartDate ? new Date(customStartDate) : new Date(0);
        start.setHours(0, 0, 0, 0);
        const end = customEndDate ? new Date(customEndDate) : new Date();
        end.setHours(23, 59, 59, 999);
        return d >= start && d <= end;
      }

      return true;
    });
  }, [accountTrades, windowMode, selectedMonth, customStartDate, customEndDate, currentWeekRange]);

  // Convert each trade's P&L and fees to the active currency
  const convertedTrades = useMemo(() => {
    return filteredTrades.map((t) => {
      const rawPnl = Number(t.realizedPnl ?? t.pnl ?? 0);
      const fees = Number(t.fees ?? 0);
      const origPnl = rawPnl - fees;
      const origCurr = detectTradeCurrency(t);
      const convPnl = convertPnl(origPnl, origCurr, currency, rate);

      return {
        ...t,
        netPnl: convPnl,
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
      const hasStop = Number(t.stopLoss || 0) > 0 || (t as any).hasStop === true;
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
      const rawPnl = Number(t.realizedPnl ?? t.pnl ?? 0);
      const fees = Number(t.fees ?? 0);
      const origPnl = rawPnl - fees;
      const origCurr = detectTradeCurrency(t);
      return acc + convertPnl(origPnl, origCurr, currency, rate);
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
      const rawPnl = Number(t.realizedPnl ?? t.pnl ?? 0);
      const fees = Number(t.fees ?? 0);
      const origPnl = rawPnl - fees;
      const origCurr = detectTradeCurrency(t);
      return acc + convertPnl(origPnl, origCurr, currency, rate);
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

      if (planBroken || hasBrokenRules || hasExplicitMistake || (pnl < 0 && isNegativeEmotion) || hasNegativeNote || tag) {
        let vType = tag || "Plan Deviation";
        if (hasExplicitMistake) vType = t.mistakes[0];
        else if (hasBrokenRules) vType = `${t.brokenRuleIds.length} Rule(s) Broken`;
        else if (planBroken) vType = "Plan Not Followed";
        else if (isNegativeEmotion) vType = `${t.emotion} Emotion`;

        const userNote = t.negativeNotes?.trim() || t.notes?.trim() || t.entryReason?.trim() || "Execution breach logged during trade.";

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

  return (
    <div className="space-y-6 animate-in fade-in duration-300 pb-16 transition-all">
      
      {/* 1. Header & Time Window Selection Bar with Currency Toggle */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-card/60 p-4 sm:p-5 rounded-2xl border border-border shadow-xs backdrop-blur-xs">
        <div className="space-y-2">
          {/* Row 1: Analytics Title + Currency Switcher */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 sm:gap-3">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">Analytics</h1>
              
              {/* Currency Switcher directly beside Analytics Title */}
              <div className="flex items-center gap-0.5 bg-secondary p-0.5 sm:p-1 rounded-xl border border-border shadow-2xs">
                {orderedCurrencies.map((curr) => (
                  <button
                    key={curr}
                    onClick={() => handleCurrencyChange(curr)}
                    className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                      currency === curr
                        ? "bg-card text-foreground shadow-xs font-bold"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {curr}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Row 2: Account Badge, Timeframe Badge, Month P&L & Account P&L placed below title */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-secondary text-foreground border border-border flex items-center gap-1.5" suppressHydrationWarning>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span suppressHydrationWarning>{activeProfileName}</span>
            </span>
            <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-primary/10 text-primary border border-primary/20">
              {windowLabel}
            </span>
            <div className="flex items-center gap-1.5 bg-secondary/60 px-2 py-0.5 rounded-md border border-border/60">
              <span className="text-[11px] text-muted-foreground font-medium">Month P&L:</span>
              <span className={`text-[11px] font-bold ${currentMonthPnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                {formatMoney(currentMonthPnl)}
              </span>
            </div>
            <div className="flex items-center gap-1.5 bg-secondary/60 px-2 py-0.5 rounded-md border border-border/60">
              <span className="text-[11px] text-muted-foreground font-medium">Account P&L:</span>
              <span className={`text-[11px] font-bold ${totalAccountPnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                {formatMoney(totalAccountPnl)}
              </span>
            </div>
          </div>
        </div>

        {/* Time Window Controls */}
        <div className="flex flex-wrap items-center gap-3">

          {/* Mobile Timeframe Dropdown + Month/Week Arrow Stepper + Dates + Refresh */}
          <div className="flex md:hidden items-center gap-1.5 w-full">
            {/* 1. Timeframe Mode Dropdown: Month, Week, All Time */}
            <MobileDropdown
              label={
                windowMode === "month"
                  ? "Month"
                  : windowMode === "week"
                  ? "Week"
                  : windowMode === "all"
                  ? "All Time"
                  : "Custom"
              }
              icon={
                windowMode === "month" ? (
                  <Calendar size={13} className="text-primary" />
                ) : windowMode === "week" ? (
                  <Clock size={13} className="text-primary" />
                ) : (
                  <Layers size={13} className="text-primary" />
                )
              }
              headerTitle="Select Timeframe"
              popoverWidth="w-44"
              items={[
                {
                  id: "month",
                  label: "Month",
                  icon: <Calendar size={14} />,
                  isSelected: windowMode === "month",
                  onSelect: () => {
                    setWindowMode("month");
                  },
                },
                {
                  id: "week",
                  label: "Week",
                  icon: <Clock size={14} />,
                  isSelected: windowMode === "week",
                  onSelect: () => {
                    setWindowMode("week");
                  },
                },
                {
                  id: "all",
                  label: "All Time",
                  icon: <Layers size={14} />,
                  isSelected: windowMode === "all",
                  onSelect: () => {
                    setWindowMode("all");
                  },
                },
              ]}
            />

            {/* 2. Month / Week Stepper with Arrow Buttons */}
            {windowMode !== "all" ? (
              <div className="flex items-center bg-secondary/80 rounded-xl border border-border p-0.5 min-w-0 flex-1 justify-between shadow-2xs">
                <button
                  type="button"
                  onClick={handlePrevPeriod}
                  aria-label="Previous period"
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-card transition-colors cursor-pointer active:scale-90 shrink-0"
                >
                  <ChevronLeft size={14} />
                </button>
                <span className="px-1 text-xs font-bold text-foreground truncate text-center">
                  {periodStepperLabel}
                </span>
                <button
                  type="button"
                  onClick={handleNextPeriod}
                  aria-label="Next period"
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-card transition-colors cursor-pointer active:scale-90 shrink-0"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-center bg-secondary/80 rounded-xl border border-border h-9 px-3 min-w-0 flex-1 shadow-2xs">
                <span className="text-xs font-bold text-muted-foreground truncate">All Trades</span>
              </div>
            )}

            {/* 3. Mobile Dates Button (Toggles Custom Date Range) */}
            <button
              onClick={() => setWindowMode(windowMode === "custom" ? "month" : "custom")}
              className={`h-9 px-2.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer flex items-center gap-1 shrink-0 ${
                windowMode === "custom"
                  ? "bg-primary text-primary-foreground border-primary shadow-xs"
                  : "bg-secondary text-muted-foreground hover:text-foreground border-border"
              }`}
              title="Custom Date Range"
            >
              <Calendar size={13} />
              <span className="hidden xs:inline">Dates</span>
            </button>

            {/* 4. Desktop Refresh Button */}
            <button
              onClick={() => fetchTrades(true)}
              disabled={isRefreshing || loading}
              className="hidden md:flex w-9 h-9 rounded-xl items-center justify-center text-muted-foreground hover:bg-secondary hover:text-foreground transition-all active:scale-95 border border-border/80 cursor-pointer shrink-0"
              title="Refresh Data"
            >
              <RefreshCw size={14} className={isRefreshing ? "animate-spin text-emerald-500" : ""} />
            </button>
          </div>

          {/* Desktop Quick Preset Buttons & Month Dropdown (Preserved for md+) */}
          <div className="hidden md:flex bg-secondary p-1 rounded-xl border border-border">
            <button
              onClick={() => {
                setWindowMode("month");
                const now = new Date();
                setSelectedMonth(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                windowMode === "month" && selectedMonth === `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}`
                  ? "bg-card text-foreground shadow-xs font-bold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              This Month
            </button>
            <button
              onClick={() => {
                setWindowMode("week");
                setWeekOffset(0);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                windowMode === "week" && weekOffset === 0 ? "bg-card text-foreground shadow-xs font-bold" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              This Week
            </button>
            <button
              onClick={() => setWindowMode("all")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                windowMode === "all" ? "bg-card text-foreground shadow-xs font-bold" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              All Time
            </button>
          </div>

          {/* Desktop Choose Month Dropdown (Preserved for md+) */}
          <div className="hidden md:block z-50 relative">
            <BlurGlideMenu
              triggerClassName="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-foreground bg-secondary hover:bg-secondary/80 border border-border rounded-xl shadow-xs transition-all cursor-pointer"
              triggerText={
                <>
                  <Calendar size={14} className="text-primary" />
                  <span>{windowMode === "month" ? windowLabel : "Choose Month"}</span>
                </>
              }
              menuData={monthFilterMenuData}
            />
          </div>

          {/* Desktop Custom Date Range Toggle */}
          <button
            onClick={() => setWindowMode(windowMode === "custom" ? "month" : "custom")}
            className={`hidden md:flex px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer items-center gap-1.5 ${
              windowMode === "custom"
                ? "bg-primary text-primary-foreground border-primary shadow-xs"
                : "bg-secondary text-muted-foreground hover:text-foreground border-border"
            }`}
          >
            <Calendar size={13} />
            <span>Dates</span>
          </button>

          {/* Desktop Refresh Button */}
          <button
            onClick={() => fetchTrades(true)}
            disabled={isRefreshing || loading}
            className="hidden md:flex p-2 rounded-xl text-muted-foreground hover:bg-secondary hover:text-foreground transition-all active:scale-95 border border-border/80 cursor-pointer"
            title="Refresh Data"
          >
            <RefreshCw size={15} className={isRefreshing ? "animate-spin text-emerald-500" : ""} />
          </button>
        </div>
      </div>

      {/* Custom Date Range Picker Strip (if active) */}
      <AnimatePresence>
        {windowMode === "custom" && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="flex flex-wrap items-center gap-3 p-4 rounded-xl bg-secondary/40 border border-border text-xs">
              <span className="font-semibold text-foreground flex items-center gap-1">
                <Calendar size={14} className="text-primary" /> Filter Period:
              </span>
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground">From:</span>
                <input
                  type="date"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className="bg-card px-2.5 py-1.5 rounded-lg border border-border text-foreground font-mono focus:outline-hidden"
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground">To:</span>
                <input
                  type="date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="bg-card px-2.5 py-1.5 rounded-lg border border-border text-foreground font-mono focus:outline-hidden"
                />
              </div>
              {(customStartDate || customEndDate) && (
                <button
                  onClick={() => {
                    setCustomStartDate("");
                    setCustomEndDate("");
                  }}
                  className="text-xs text-muted-foreground hover:text-foreground underline ml-auto cursor-pointer"
                >
                  Clear dates
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {loading && trades.length === 0 ? (
        <AnalyticsSkeleton />
      ) : (
        <>
          {/* 2. Core Financial KPI Cards (Strictly for this window) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Card 1: Net P&L in Indian or USD Numbering System */}
        <div className="rounded-2xl border border-border bg-card p-3.5 sm:p-5 shadow-xs relative overflow-hidden flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-1 text-[11px] sm:text-xs text-muted-foreground font-semibold mb-1">
              <span className="truncate">Net Realized P&L</span>
              <span
                className={`px-1.5 sm:px-2 py-0.5 rounded text-[9px] sm:text-[10px] font-bold shrink-0 ${
                  netPnl >= 0 ? "bg-emerald-500/10 text-emerald-500" : "bg-rose-500/10 text-rose-500"
                }`}
              >
                {netPnl >= 0 ? "PROFIT" : "DRAWDOWN"}
              </span>
            </div>
            <div
              className={`text-base sm:text-xl lg:text-2xl font-bold font-mono tracking-tight my-1 whitespace-nowrap overflow-hidden text-ellipsis ${
                netPnl >= 0 ? "text-emerald-500" : "text-rose-500"
              }`}
              title={formatMoney(netPnl)}
            >
              <span className="inline-block whitespace-nowrap">
                {formatMoney(netPnl)}
              </span>
            </div>
          </div>
          <div className="text-[11px] sm:text-xs text-muted-foreground flex items-center gap-1 sm:gap-1.5 mt-2 flex-wrap">
            <span className="text-emerald-500 font-semibold whitespace-nowrap">{winningCount}W</span>
            <span>•</span>
            <span className="text-rose-500 font-semibold whitespace-nowrap">{losingCount}L</span>
            <span className="text-muted-foreground/60 whitespace-nowrap">({totalTrades} trades)</span>
          </div>
        </div>

        {/* Card 2: Win Rate */}
        <div className="rounded-2xl border border-border bg-card p-3.5 sm:p-5 shadow-xs relative overflow-hidden flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-1 text-[11px] sm:text-xs text-muted-foreground font-semibold mb-1">
              <span className="truncate">Win Rate</span>
              <span className="text-[11px] sm:text-xs font-mono font-bold text-foreground shrink-0">
                {winRate.toFixed(1)}%
              </span>
            </div>
            <div className="text-base sm:text-xl lg:text-2xl font-bold font-mono text-foreground tracking-tight my-1 whitespace-nowrap">
              {winRate.toFixed(1)}%
            </div>
          </div>
          <div className="w-full bg-secondary h-2 rounded-full mt-3 overflow-hidden">
            <div
              className="bg-emerald-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, Math.max(0, winRate))}%` }}
            />
          </div>
        </div>

        {/* Card 3: Profit Factor */}
        <div className="rounded-2xl border border-border bg-card p-3.5 sm:p-5 shadow-xs relative overflow-hidden flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-1 text-[11px] sm:text-xs text-muted-foreground font-semibold mb-1">
              <span className="truncate">Profit Factor</span>
              <span
                className={`px-1.5 sm:px-2 py-0.5 rounded text-[9px] sm:text-[10px] font-bold shrink-0 ${
                  totalTrades === 0
                    ? "bg-muted text-muted-foreground"
                    : profitFactor >= 2.0 || grossLoss === 0
                    ? "bg-emerald-500/10 text-emerald-500"
                    : profitFactor >= 1.3
                    ? "bg-blue-500/10 text-blue-500"
                    : profitFactor >= 1.0
                    ? "bg-amber-500/10 text-amber-500"
                    : "bg-rose-500/10 text-rose-500"
                }`}
              >
                {totalTrades === 0 ? "NO DATA" : (profitFactor >= 2.0 || grossLoss === 0) ? "ELITE" : profitFactor >= 1.3 ? "SOLID" : profitFactor >= 1.0 ? "EVEN" : "DRAG"}
              </span>
            </div>
            <div className="text-base sm:text-xl lg:text-2xl font-bold font-mono text-foreground tracking-tight my-1 whitespace-nowrap">
              {totalTrades === 0 ? "--" : (grossLoss === 0 && grossProfit > 0) ? "MAX" : profitFactor.toFixed(2)}
            </div>
          </div>
          <div className="text-[11px] sm:text-xs text-muted-foreground mt-2 truncate">
            Gross: <span className="text-emerald-500 whitespace-nowrap">+{currSym}{formatCompactNumber(grossProfit, currency)}</span> / <span className="text-rose-500 whitespace-nowrap">-{currSym}{formatCompactNumber(grossLoss, currency)}</span>
          </div>
        </div>

        {/* Card 4: Trade Extremes & Average */}
        <div className="rounded-2xl border border-border bg-card p-3.5 sm:p-5 shadow-xs relative overflow-hidden flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-1 text-[11px] sm:text-xs text-muted-foreground font-semibold mb-1">
              <span className="truncate">Average Trade P&L</span>
              <span className="text-[9px] sm:text-[10px] font-mono text-muted-foreground shrink-0">EXTREMES</span>
            </div>
            <div
              className={`text-base sm:text-xl lg:text-2xl font-bold font-mono tracking-tight my-1 whitespace-nowrap overflow-hidden text-ellipsis ${
                avgTradePnl >= 0 ? "text-emerald-500" : "text-rose-500"
              }`}
              title={formatMoney(avgTradePnl)}
            >
              <span className="inline-block whitespace-nowrap">
                {formatMoney(avgTradePnl)}
              </span>
            </div>
          </div>
          <div className="text-[11px] sm:text-xs text-muted-foreground mt-2 flex flex-col xs:flex-row justify-between gap-1 xs:gap-2">
            {bestTrade !== null ? (
              <span className="text-emerald-500 font-semibold truncate whitespace-nowrap">Best: +{currSym}{formatCompactNumber(bestTrade, currency)}</span>
            ) : (
              <span className="text-muted-foreground font-semibold truncate whitespace-nowrap">Best: --</span>
            )}
            {worstTrade !== null ? (
              <span className="text-rose-500 font-semibold truncate whitespace-nowrap">Worst: -{currSym}{formatCompactNumber(Math.abs(worstTrade), currency)}</span>
            ) : winningCount > 0 ? (
              <span className="text-emerald-500 font-semibold truncate whitespace-nowrap">Worst: Zero Losses</span>
            ) : (
              <span className="text-muted-foreground font-semibold truncate whitespace-nowrap">Worst: --</span>
            )}
          </div>
        </div>
      </div>

      {/* 3. Behavioral Discipline & Habits Analysis (Dashboard Style for this window) */}
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <Award className="text-primary" size={18} />
              <h2 className="text-base font-bold text-foreground">Behavioral Discipline &amp; Habit Audit</h2>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Psychological note tracking and rule compliance for {windowLabel}.
            </p>
          </div>

          {/* Positive vs Negative Notes Toggle */}
          <div className="flex items-center gap-2">
            <div className="flex bg-secondary p-1 rounded-xl border border-border text-xs">
              <button
                onClick={() => setBehavioralTab("edge")}
                className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                  behavioralTab === "edge"
                    ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <span>🟢 Strengths &amp; Edges</span>
              </button>
              <button
                onClick={() => setBehavioralTab("leak")}
                className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                  behavioralTab === "leak"
                    ? "bg-rose-500/15 text-rose-500 shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <span>🔴 Leaks &amp; Anomalies</span>
              </button>
            </div>
          </div>
        </div>

        {/* Plan Compliance Meter */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-secondary/30 border border-border/70">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
              Trading Plan Compliance
            </span>
            <div className="flex items-center gap-2">
              {followedPlanCount > 0 || deviatedCount > 0 ? (
                <>
                  <span className={`text-xl font-bold font-mono ${planAdherenceRate >= 80 ? "text-emerald-500" : "text-amber-500"}`}>
                    {planAdherenceRate.toFixed(1)}% Followed Plan
                  </span>
                  <span className="text-xs text-muted-foreground">
                    ({followedPlanCount} followed, {deviatedCount} deviated of {totalTrades} executions)
                  </span>
                </>
              ) : (
                <>
                  <span className="text-xl font-bold font-mono text-muted-foreground">
                    Unverified
                  </span>
                  <span className="text-xs text-muted-foreground">
                    (0 of {totalTrades} tagged with Plan Followed)
                  </span>
                </>
              )}
            </div>
          </div>
          <div className="w-full sm:w-64 bg-secondary h-2.5 rounded-full overflow-hidden border border-border/50">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                planAdherenceRate >= 80 ? "bg-emerald-500" : "bg-amber-500"
              }`}
              style={{ width: `${Math.min(100, Math.max(0, planAdherenceRate))}%` }}
            />
          </div>
        </div>

        {/* Behavioral Items Grid: Strengths vs Leaks */}
        <div>
          {behavioralTab === "edge" ? (
            <div>
              {sortedEdges.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {sortedEdges.map(([edgeName, edgeData]) => (
                    <div
                      key={edgeName}
                      onClick={() => setSelectedBehavior({
                        type: "edge",
                        name: edgeName,
                        count: edgeData.count,
                        totalAmount: edgeData.totalGain,
                        trades: edgeData.trades || []
                      })}
                      className="p-3.5 sm:p-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 hover:bg-emerald-500/10 hover:border-emerald-500/40 transition-all cursor-pointer group space-y-2 relative"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-xs text-emerald-600 dark:text-emerald-400 truncate group-hover:underline flex items-center gap-1.5">
                          <CheckCircle2 size={13} className="text-emerald-500 shrink-0" />
                          {edgeName}
                        </span>
                        <span className="text-xs font-mono font-bold text-emerald-500 shrink-0 whitespace-nowrap">
                          +{currSym}{formatCompactNumber(edgeData.totalGain, currency)}
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        Maintained across <span className="font-bold text-foreground">{edgeData.count}</span> trades in this timeframe.
                      </p>
                      <div className="pt-1 flex items-center justify-between text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
                        <span>View Deep Behavioral Audit</span>
                        <ArrowRight size={12} className="group-hover:translate-x-1 transition-transform" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-xs text-muted-foreground border border-dashed border-border rounded-xl">
                  No positive habit notes recorded for this period. Mark trades with positive execution notes to track strengths.
                </div>
              )}
            </div>
          ) : (
            <div>
              {sortedLeaks.length > 0 ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {sortedLeaks.map(([leakName, leakData]) => (
                      <div
                        key={leakName}
                        onClick={() => setSelectedBehavior({
                          type: "leak",
                          name: leakName,
                          count: leakData.count,
                          totalAmount: leakData.totalCost,
                          trades: leakData.trades || []
                        })}
                        className="p-3.5 sm:p-4 rounded-xl border border-rose-500/20 bg-rose-500/5 hover:bg-rose-500/10 hover:border-rose-500/40 transition-all cursor-pointer group space-y-2 relative"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-xs text-rose-500 truncate group-hover:underline flex items-center gap-1.5">
                            <AlertTriangle size={13} className="text-rose-500 shrink-0" />
                            {leakName}
                          </span>
                          <span className="text-xs font-mono font-bold text-rose-500 shrink-0 whitespace-nowrap">
                            -{currSym}{formatCompactNumber(leakData.totalCost, currency)}
                          </span>
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                          Triggered in <span className="font-bold text-foreground">{leakData.count}</span> trades in this timeframe.
                        </p>
                        <div className="pt-1 flex items-center justify-between text-[10px] text-rose-500 font-medium">
                          <span>View Root-Cause &amp; Remediation</span>
                          <ArrowRight size={12} className="group-hover:translate-x-1 transition-transform" />
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Compact Rule Violations & Mistakes Feed with Prepared Notes */}
                  {tradeViolationsList.length > 0 && (
                    <div className="pt-3 border-t border-border/60 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <ShieldAlert size={14} className="text-rose-500" />
                          <span className="text-xs font-bold text-foreground">Rule Violations & Mistakes Audit</span>
                        </div>
                        <span className="text-[10px] font-mono text-muted-foreground">{tradeViolationsList.length} recorded</span>
                      </div>

                      <div className="space-y-2 max-h-64 overflow-y-auto custom-scrollbar pr-1">
                        {tradeViolationsList.map((v) => {
                          const matchingTrade = convertedTrades.find((t) => t.id === v.tradeId);
                          return (
                            <div
                              key={v.id}
                              onClick={() => setSelectedBehavior({
                                type: "leak",
                                name: v.violationType,
                                count: 1,
                                totalAmount: v.cost,
                                trades: matchingTrade ? [matchingTrade] : []
                              })}
                              className="p-3 rounded-xl border border-rose-500/20 bg-rose-500/5 hover:bg-rose-500/10 hover:border-rose-500/40 transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs group"
                            >
                              <div className="min-w-0 space-y-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-bold text-rose-500 text-[11px] px-2 py-0.5 rounded-md bg-rose-500/10 border border-rose-500/20 group-hover:underline">
                                    {v.violationType}
                                  </span>
                                  <span className="font-mono font-bold text-foreground text-xs">
                                    {v.symbol} ({v.side})
                                  </span>
                                  <span className="text-[10px] text-muted-foreground font-mono">
                                    {new Date(v.dateTime).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                                  </span>
                                </div>
                                <p className="text-[11px] text-muted-foreground italic truncate max-w-xl">
                                  &quot;{v.reason}&quot;
                                </p>
                              </div>
                              {v.cost > 0 && (
                                <div className="text-left sm:text-right shrink-0">
                                  <span className="text-[9px] font-mono text-muted-foreground uppercase block font-medium">Capital Leak</span>
                                  <span className="font-mono font-bold text-rose-500 text-xs">
                                    -{currSym}{v.cost.toFixed(2)}
                                  </span>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-8 text-xs text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 bg-emerald-500/5 rounded-xl font-medium">
                  ✓ Zero behavioral leaks or rule breaches detected during {windowLabel}!
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 4. Advanced Edge Intelligence (Deep Multi-Dimensional Analytics) */}
      <div className="rounded-2xl border border-primary/20 bg-card p-5 sm:p-6 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="text-primary" size={18} />
              <h2 className="text-base font-bold text-foreground">Advanced Edge Intelligence</h2>
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                PRO INTELLIGENCE ACTIVE
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Deep behavioral, execution quality, temporal, and holding insights derived from your trade history.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {/* Component A: Best & Worst Days of Week */}
          <div className="p-4 rounded-xl border border-border bg-secondary/30 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <Calendar size={14} className="text-primary" />
                Day-of-Week Edge
              </span>
              <span className="text-[10px] font-mono text-muted-foreground">Mon – Fri</span>
            </div>

            {!weekdayAnalysis.hasSufficientData ? (
              <div className="py-6 px-3 rounded-lg border border-dashed border-border text-center text-xs text-muted-foreground space-y-1">
                <Clock size={16} className="mx-auto text-amber-500 mb-1" />
                <p className="font-semibold text-foreground">Awaiting Minimum Trades</p>
                <p className="text-[11px]">
                  Requires at least 2 trades to evaluate your best and worst days (currently {convertedTrades.length} trade{convertedTrades.length === 1 ? "" : "s"}).
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {weekdayAnalysis.bestDay && (
                    <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25">
                      <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-600 dark:text-emerald-400 block">Best Day</span>
                      <span className="font-bold text-sm text-foreground">{weekdayAnalysis.bestDay.name}</span>
                      <span className="text-[11px] font-mono text-emerald-500 block">
                        {weekdayAnalysis.bestDay.winRate.toFixed(0)}% Win ({formatMoney(weekdayAnalysis.bestDay.netPnl)})
                      </span>
                    </div>
                  )}
                  {weekdayAnalysis.worstDay && (
                    <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/25">
                      <span className="text-[10px] uppercase font-bold tracking-wider text-rose-500 block">Worst Day</span>
                      <span className="font-bold text-sm text-foreground">{weekdayAnalysis.worstDay.name}</span>
                      <span className="text-[11px] font-mono text-rose-500 block">
                        {weekdayAnalysis.worstDay.winRate.toFixed(0)}% Win ({formatMoney(weekdayAnalysis.worstDay.netPnl)})
                      </span>
                    </div>
                  )}
                </div>

                {/* Weekday breakdown list */}
                <div className="space-y-1.5 pt-1">
                  {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"].map((dName) => {
                    const stat = weekdayAnalysis.dayStats[dName];
                    const wr = stat.trades > 0 ? (stat.wins / stat.trades) * 100 : 0;
                    return (
                      <div key={dName} className="flex items-center justify-between text-xs py-1 px-2 rounded-md hover:bg-secondary/60">
                        <span className="font-medium text-foreground w-20">{dName}</span>
                        <span className="text-muted-foreground text-[11px]">{stat.trades} tr</span>
                        <span className="font-mono text-[11px] w-12 text-right">{stat.trades > 0 ? `${wr.toFixed(0)}%` : "—"}</span>
                        <span className={`font-mono font-semibold text-right text-[11px] w-20 ${stat.netPnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                          {stat.trades > 0 ? formatMoney(stat.netPnl) : "—"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Component B: Hourly Winning Time Distribution */}
          <div className="p-4 rounded-xl border border-border bg-secondary/30 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <Clock size={14} className="text-primary" />
                Optimal Execution Hours
              </span>
              <span className="text-[10px] font-mono text-muted-foreground">Intraday</span>
            </div>

            {hourlyAnalysis.totalTimedTrades < 2 ? (
              <div className="py-6 px-3 rounded-lg border border-dashed border-border text-center text-xs text-muted-foreground space-y-1">
                <Clock size={16} className="mx-auto text-muted-foreground mb-1" />
                <p className="font-semibold text-foreground">Need More Timestamped Trades</p>
                <p className="text-[11px]">Log trades with entry times to analyze your most profitable execution windows.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {hourlyAnalysis.bestHour && (
                  <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25">
                    <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-600 dark:text-emerald-400 block">Peak Performance Window</span>
                    <span className="font-bold text-sm text-foreground">{hourlyAnalysis.bestHour.label}</span>
                    <span className="text-[11px] font-mono text-emerald-500 block">
                      {((hourlyAnalysis.bestHour.wins / hourlyAnalysis.bestHour.trades) * 100).toFixed(0)}% Win Rate ({formatMoney(hourlyAnalysis.bestHour.netPnl)})
                    </span>
                  </div>
                )}

                <div className="space-y-1.5 pt-1">
                  {hourlyAnalysis.buckets.map((b) => {
                    const wr = b.trades > 0 ? (b.wins / b.trades) * 100 : 0;
                    return (
                      <div key={b.label} className="flex items-center justify-between text-xs py-1 px-2 rounded-md hover:bg-secondary/60">
                        <span className="font-medium text-foreground text-[11px]">{b.label}</span>
                        <span className="text-muted-foreground text-[11px]">{b.trades} tr</span>
                        <span className="font-mono text-[11px]">{b.trades > 0 ? `${wr.toFixed(0)}%` : "—"}</span>
                        <span className={`font-mono font-semibold text-right text-[11px] ${b.netPnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                          {b.trades > 0 ? formatMoney(b.netPnl) : "—"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Component C: Best & Worst Trade Outliers */}
          <div className="p-4 rounded-xl border border-border bg-secondary/30 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <Flame size={14} className="text-primary" />
                Key Trade Outliers
              </span>
              <span className="text-[10px] font-mono text-muted-foreground">Historical</span>
            </div>

            <div className="space-y-2.5">
              {outliersAnalysis.bestTrade ? (
                <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 space-y-1">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-600 dark:text-emerald-400 block">
                    Best Realized Trade
                  </span>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-foreground font-mono">{outliersAnalysis.bestTrade.symbol} ({outliersAnalysis.bestTrade.side})</span>
                    <span className="font-mono font-bold text-emerald-500 text-xs">+{formatMoney(outliersAnalysis.bestTrade.netPnl)}</span>
                  </div>
                </div>
              ) : (
                <div className="p-2.5 rounded-lg border border-dashed border-border text-center text-xs text-muted-foreground">
                  No winning trade recorded
                </div>
              )}

              {outliersAnalysis.worstTrade ? (
                <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/25 space-y-1">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-rose-500 block">
                    Worst Realized Trade
                  </span>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-foreground font-mono">{outliersAnalysis.worstTrade.symbol} ({outliersAnalysis.worstTrade.side})</span>
                    <span className="font-mono font-bold text-rose-500 text-xs">{formatMoney(outliersAnalysis.worstTrade.netPnl)}</span>
                  </div>
                </div>
              ) : (
                <div className="p-2.5 rounded-lg border border-dashed border-border text-center text-xs text-muted-foreground">
                  No losing trade recorded
                </div>
              )}

              {outliersAnalysis.worstDay && (
                <div className="p-2.5 rounded-lg bg-secondary border border-border space-y-1">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground block">
                    Largest Drawdown Day
                  </span>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-foreground">{outliersAnalysis.worstDay.date}</span>
                    <span className="font-mono font-bold text-rose-500 text-xs">{formatMoney(outliersAnalysis.worstDay.loss)}</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Component D: Duration & Holding Expectancy */}
          <div className="p-4 rounded-xl border border-border bg-secondary/30 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <Clock size={14} className="text-primary" />
                Hold Time Expectancy
              </span>
              <span className="text-[10px] font-mono text-muted-foreground">Disparity: {durationAnalysis.holdRatio}x</span>
            </div>

            {!durationAnalysis.hasDurationData ? (
              <div className="py-6 px-3 rounded-lg border border-dashed border-border text-center text-xs text-muted-foreground space-y-1">
                <Clock size={16} className="mx-auto text-muted-foreground mb-1" />
                <p className="font-semibold text-foreground">Duration Telemetry</p>
                <p className="text-[11px]">Hold times will compute automatically as entry &amp; exit timestamps are recorded.</p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/25">
                    <span className="text-[9px] uppercase font-bold text-emerald-600 dark:text-emerald-400 block">Avg Win Hold</span>
                    <span className="font-bold text-xs text-foreground font-mono">{durationAnalysis.avgWinHold} mins</span>
                  </div>
                  <div className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/25">
                    <span className="text-[9px] uppercase font-bold text-rose-500 block">Avg Loss Hold</span>
                    <span className="font-bold text-xs text-foreground font-mono">{durationAnalysis.avgLossHold} mins</span>
                  </div>
                </div>

                <div className="space-y-1.5 pt-1">
                  {durationAnalysis.buckets.map((b) => {
                    const wr = b.trades > 0 ? (b.wins / b.trades) * 100 : 0;
                    return (
                      <div key={b.label} className="flex items-center justify-between text-xs py-1 px-2 rounded-md hover:bg-secondary/60">
                        <span className="font-medium text-foreground text-[11px] truncate">{b.label}</span>
                        <span className="text-muted-foreground text-[10px]">{b.trades} tr</span>
                        <span className="font-mono text-[10px]">{b.trades > 0 ? `${wr.toFixed(0)}%` : "—"}</span>
                        <span className={`font-mono font-semibold text-right text-[11px] ${b.netPnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                          {b.trades > 0 ? formatMoney(b.netPnl) : "—"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Component E: Execution Quality Index (EQI) & Tilt Resilience */}
          <div className="p-4 rounded-xl border border-border bg-secondary/30 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <ShieldAlert size={14} className="text-primary" />
                Execution Quality Index (EQI)
              </span>
              <span className="text-[10px] font-mono text-emerald-500 font-bold">{eqiAnalysis.rating}</span>
            </div>

            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-card border border-border/80 flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase font-mono text-muted-foreground block">Composite Discipline</span>
                  <span className="text-2xl font-bold font-mono text-primary">{eqiAnalysis.score}<span className="text-xs font-normal text-muted-foreground">/100</span></span>
                </div>
                <div className="text-right text-[11px] space-y-0.5">
                  <div className="text-muted-foreground">Plan: <span className="font-mono font-bold text-foreground">{eqiAnalysis.planPct}%</span></div>
                  <div className="text-muted-foreground">Stop: <span className="font-mono font-bold text-foreground">{eqiAnalysis.stopLossPct}%</span></div>
                  <div className="text-muted-foreground">Tilt Control: <span className="font-mono font-bold text-foreground">{eqiAnalysis.tiltPct}%</span></div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2 rounded-lg bg-secondary/50 border border-border">
                  <span className="text-[9px] uppercase font-bold text-muted-foreground block">Max Loss Streak</span>
                  <span className="font-bold text-xs text-foreground font-mono">{eqiAnalysis.consecutiveLosses} trades</span>
                </div>
                <div className="p-2 rounded-lg bg-secondary/50 border border-border">
                  <span className="text-[9px] uppercase font-bold text-muted-foreground block">Post-Loss Bounce Win %</span>
                  <span className={`font-bold text-xs font-mono ${eqiAnalysis.postLossWinRate >= 50 ? "text-emerald-500" : "text-amber-500"}`}>
                    {eqiAnalysis.postLossWinRate}%
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 5. Real Interactive Performance Charts for this Window */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart A: Cumulative Equity Curve */}
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-sm text-foreground">Cumulative P&amp;L Trajectory</h3>
              <p className="text-xs text-muted-foreground mt-0.5">Sequential realized returns ({currency}) during {windowLabel}</p>
            </div>
            <Activity className="text-primary" size={16} />
          </div>

          <div className="h-64 w-full min-w-0">
            {mounted && equityChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                <AreaChart data={equityChartData} margin={{ top: 10, right: 12, left: 2, bottom: 26 }}>
                  <defs>
                    <linearGradient id="equityGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={netPnl >= 0 ? "#10b981" : "#f43f5e"} stopOpacity={0.25} />
                      <stop offset="95%" stopColor={netPnl >= 0 ? "#10b981" : "#f43f5e"} stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} opacity={0.6} />
                  <XAxis
                    dataKey="tradeIndex"
                    ticks={xAxisTicks}
                    tickFormatter={formatXAxisTick}
                    tickLine={false}
                    axisLine={{ stroke: axisLineColor }}
                    tick={{ fontSize: 10, fill: scaleColor, fontWeight: 500 }}
                    height={26}
                    dy={5}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    width={54}
                    tick={{ fontSize: 10, fill: scaleColor, fontWeight: 500 }}
                    tickFormatter={(val: number) => {
                      if (val === 0) return `${currSym}0`;
                      const sign = val < 0 ? "-" : "";
                      return `${sign}${currSym}${formatCompactNumber(Math.abs(val), currency)}`;
                    }}
                  />
                  <ReferenceLine y={0} stroke={zeroLineColor} strokeDasharray="2 2" strokeWidth={1.5} />
                  <Tooltip
                    cursor={{
                      stroke: netPnl >= 0 ? "rgba(16, 185, 129, 0.4)" : "rgba(244, 63, 94, 0.4)",
                      strokeWidth: 1.5,
                      strokeDasharray: "3 3",
                    }}
                    content={({ active, payload }: any) => {
                      if (active && payload && payload.length) {
                        const d = payload[0].payload;
                        if (d.isBaseline) {
                          return (
                            <div className="bg-popover/95 backdrop-blur-md border border-border p-2.5 rounded-xl shadow-lg text-xs font-mono">
                              <p className="text-muted-foreground font-sans">Initial Baseline</p>
                              <p className="font-bold text-foreground">{currSym}0.00</p>
                            </div>
                          );
                        }
                        const isProfit = d.equity >= 0;
                        const isTradeProfit = d.tradePnl >= 0;
                        return (
                          <div className="bg-popover/95 backdrop-blur-md border border-border p-2.5 rounded-xl shadow-lg text-xs font-mono min-w-[190px]">
                            <div className="flex items-center justify-between gap-2 mb-1.5 pb-1 border-b border-border/50">
                              <span className="font-bold text-foreground font-sans">Trade #{d.tradeIndex}</span>
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground font-sans font-medium">
                                {d.symbol} • {d.side}
                              </span>
                            </div>
                            <div className="space-y-1">
                              <div className="flex items-center justify-between text-muted-foreground text-[11px]">
                                <span>Date:</span>
                                <span className="text-foreground">{d.fullTime || d.date}</span>
                              </div>
                              <div className="flex items-center justify-between gap-2 text-[11px]">
                                <span className="text-muted-foreground">Trade P&amp;L:</span>
                                <span className={`font-semibold shrink-0 whitespace-nowrap ${isTradeProfit ? "text-emerald-500" : "text-rose-500"}`}>
                                  {formatMoney(d.tradePnl)}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-2 pt-1 border-t border-border/40 font-bold">
                                <span className="text-muted-foreground">Cumulative:</span>
                                <span className={`shrink-0 whitespace-nowrap ${isProfit ? "text-emerald-500" : "text-rose-500"}`}>
                                  {formatMoney(d.equity)}
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="equity"
                    stroke={netPnl >= 0 ? "#10b981" : "#f43f5e"}
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#equityGrad)"
                    activeDot={{
                      r: 4.5,
                      fill: netPnl >= 0 ? "#10b981" : "#f43f5e",
                      stroke: "#ffffff",
                      strokeWidth: 2,
                    }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-xs text-muted-foreground border border-dashed border-border rounded-xl">
                No closed trades during this period
              </div>
            )}
          </div>
        </div>

        {/* Chart B: Daily Net P&L Distribution (Fixed for all PnL magnitudes with minPointSize & ReferenceLine) */}
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-sm text-foreground">Daily Net P&amp;L Distribution</h3>
              <p className="text-xs text-muted-foreground mt-0.5">Day-by-day profits and drawdowns ({currency})</p>
            </div>
            <BarChart3 className="text-primary" size={16} />
          </div>

          <div className="h-64 w-full min-w-0">
            {mounted && dailyPnlData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                <BarChart
                  data={dailyPnlData}
                  maxBarSize={38}
                  margin={{ top: 15, right: 15, left: 2, bottom: 26 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} opacity={0.6} />
                  <XAxis
                    dataKey="displayDate"
                    tickLine={false}
                    axisLine={{ stroke: axisLineColor }}
                    tick={{ fontSize: 10, fill: scaleColor, fontWeight: 500 }}
                    height={26}
                    dy={5}
                    interval="preserveStartEnd"
                    minTickGap={12}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    width={54}
                    tick={{ fontSize: 10, fill: scaleColor, fontWeight: 500 }}
                    tickFormatter={(val: number) => {
                      if (val === 0) return `${currSym}0`;
                      const sign = val < 0 ? "-" : "";
                      return `${sign}${currSym}${formatCompactNumber(Math.abs(val), currency)}`;
                    }}
                  />
                  <ReferenceLine y={0} stroke={zeroLineColor} strokeDasharray="2 2" strokeWidth={1.5} />
                  <Tooltip
                    content={({ active, payload }: any) => {
                      if (active && payload && payload.length) {
                        const d = payload[0].payload;
                        return (
                          <div className="bg-popover/95 backdrop-blur-md border border-border p-2.5 rounded-xl shadow-lg text-xs font-mono">
                            <p className="text-muted-foreground mb-1 font-sans font-medium">{d.displayDate}</p>
                            <p className={`font-bold text-sm whitespace-nowrap ${d.pnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                              {formatMoney(d.pnl)}
                            </p>
                            <p className="text-[10px] text-muted-foreground mt-1 font-sans">
                              {d.tradesCount} trade{d.tradesCount !== 1 ? "s" : ""} ({d.wins}W • {d.losses}L)
                            </p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar
                    dataKey="pnl"
                    maxBarSize={38}
                    minPointSize={6}
                    radius={[4, 4, 0, 0]}
                  >
                    {dailyPnlData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={entry.pnl >= 0 ? "#10b981" : "#f43f5e"}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-xs text-muted-foreground border border-dashed border-border rounded-xl">
                No trading activity on these dates
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 5. Setups & Strategy Attribution */}
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-border/60 pb-3">
          <div>
            <h3 className="text-sm font-bold text-foreground">Strategy &amp; Setup Attribution</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Net performance by setup for {windowLabel}.
            </p>
          </div>
          <Target size={16} className="text-primary" />
        </div>

        {setupPerformance.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
            {setupPerformance.map(([setupName, s]) => {
              const setupWinRate = s.count > 0 ? (s.wins / s.count) * 100 : 0;
              return (
                <div
                  key={setupName}
                  className="p-4 rounded-xl border border-border bg-secondary/30 space-y-2 hover:border-border/80 transition-all"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-xs text-foreground truncate">{setupName}</span>
                    <span className={`text-xs font-mono font-bold shrink-0 whitespace-nowrap ${s.pnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                      {formatMoney(s.pnl)}
                    </span>
                  </div>
                  <div className="text-[11px] text-muted-foreground flex justify-between">
                    <span>{s.count} trades</span>
                    <span>
                      {s.wins}W - {s.losses}L ({setupWinRate.toFixed(0)}%)
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-xs text-muted-foreground py-8 text-center border border-dashed border-border rounded-xl">
            No tagged setups found in this timeframe. Tag trades with setups in your playbook to see attribution.
          </div>
        )}
      </div>
      </>
      )}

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

    </div>
  );
}
