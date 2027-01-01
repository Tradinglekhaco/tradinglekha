"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { motion, AnimatePresence, PanInfo, useDragControls } from "framer-motion";
import { createPortal } from "react-dom";
import { SiteConfirmModal } from "@/components/ui/site-confirm-modal";
import { normalizeTimeframe, deriveTimeframeFromTiming } from "@/lib/timeframe";
import {
  Plus,
  ChevronDown,
  ChevronUp,
  X,
  UploadCloud,
  FileSpreadsheet,
  Activity,
  Target,
  FileText,
  Hash,
  Clock,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Zap,
  CheckSquare,
  Square,
  Check,
  ListFilter,
  Search,
  Image as ImageIcon,
  ZoomIn,
  ExternalLink,
  Camera,
  BookOpen,
  Lock,
  Trash2,
  FileEdit,
} from "lucide-react";
import {
  getTradeDrafts,
  saveTradeDraft,
  deleteTradeDraft,
  formatDraftTimestamp,
  syncTradeDraftsFromServer,
  TRADE_DRAFTS_EVENT,
  type TradeDraft,
} from "@/lib/trade-drafts";
import { toast } from "sonner";
import { TradeLogProgressToast } from "@/components/trade-log-progress-toast";
import { formatNumberSystem, safeParseDateToIso } from "@/lib/utils";
import { getTradeAccountCategory, getUserProfiles, saveUserProfiles, getAccountName, UserProfileAccount } from "@/lib/trade-accounts";
import { getCurrencyBreakdown, getActiveCurrency, setActiveCurrency } from "@/lib/currency";
import { invalidateClientCache, getStoredTrades, setStoredTrades } from "@/lib/client-cache";
import { TradeScreenshotModal } from "@/components/trade-screenshot-modal";
import { detectBrokerFromHeadersAndSymbols, classifyCsvHeaders } from "@/lib/csv/header-intelligence";
import { isExecutionLogCsv, matchOrderExecutions, RawExecutionFill } from "@/lib/csv/order-matcher";
import JSZip from "jszip";
import { extractXlsxRows, rowsToCsvText, extractPdfStatementRows } from "@/lib/csv/xlsx-reader";
import {
  decodeBuffer,
  detectDelim,
  parseCSV,
  isHtmlStatement,
  extractHtmlTableRows,
  cleanCell as tlCleanCell,
  num as tlNum,
  isExactDecimal,
  add as tlAdd,
  sub as tlSub,
  mul as tlMul,
  within as tlWithin,
  ZERO as TL_ZERO,
  mk as tlMk,
  TOL as TL_TOL,
  splitDT,
  detectOrder,
  parseDT,
  normHeader,
  TL_ALIAS,
  type DateOrder,
  type ExactDecimal,
} from "@/lib/csv/tl-parser";
import { getTradeScreenshots } from "@/lib/screenshots/trade-screenshots";
import { detectIntraBatchDuplicates, DuplicateStatus } from "@/lib/csv/trade-deduplication";
import {
  MARKET_TYPE_OPTIONS,
  MarketTypeOption,
  TradeGrade,
  normalizeMarketType,
  resolveMarketMultiplier,
  computeGrossPnl,
  computeNetPnl,
  computeRiskAmount,
  computePlannedReward,
  computePlannedRr,
  computeRealizedR,
  computeAutoTradeGrade,
  deriveTradeTypeFromHold,
} from "@/lib/trade-math";
import { addNotification } from "@/lib/notifications";
import { playSound } from "@/lib/sound";
import { MobileDropdown } from "@/components/mobile/mobile-selectors";

export interface ParsedCsvTrade {
  id: string;
  rowNumber: number;
  symbol: string;
  side: "LONG" | "SHORT";
  size: number;
  multiplier?: number | null;
  entryPrice: number | null;
  exitPrice: number | null;
  entryTime: string;
  exitTime: string;
  fees: number;
  commission?: number | null;
  swap?: number | null;
  grossPnl?: number | null;
  accountTag?: string | null;
  stopLoss: number | null;
  target: number | null;
  realizedPnl: number | null;
  riskAmount: number | null;
  plannedReward?: number | null;
  plannedRr?: number | null;
  rMultiple?: number | null;
  riskReward: number | null;
  grade?: TradeGrade | string | null;
  tradeType?: "Scalp" | "Day" | "Swing" | "Positional" | string | null;
  timeframe: string;
  assetClass: string;
  currency: "USD" | "INR";
  selected: boolean;
  stake?: number | null;
  income?: number | null;
  setup?: string;
  notes?: string;
  emotion?: string;
  screenshotUrl?: string;
  brokerTradeId?: string | null;
  brokerName?: string | null;
  tradeMode?: "NORMAL" | "BINARY";
  optionType?: "Call" | "Put" | null;
  binaryResult?: "Win" | "Loss" | "Tie" | null;
  payoutPercent?: number | null;
  duplicateInfo?: DuplicateStatus;
  rowWarnings?: string[];
}

interface CsvTradeRowProps {
  t: ParsedCsvTrade;
  idx: number;
  isSelected: boolean;
  tradeCurrency: string;
  onToggleSelection: (idx: number) => void;
  onSelectTrade: (idx: number) => void;
  onOpenLightbox: (idx: number) => void;
  onAttachChart: (idx: number) => void;
  onToggleCurrency?: (idx: number) => void;
}

const CsvTradeRow = React.memo(function CsvTradeRow({
  t,
  idx,
  isSelected,
  tradeCurrency,
  onToggleSelection,
  onSelectTrade,
  onOpenLightbox,
  onAttachChart,
  onToggleCurrency,
}: CsvTradeRowProps) {
  const isDup = Boolean(t.duplicateInfo?.isDuplicate);
  return (
    <tr
      style={{ contentVisibility: "auto", containIntrinsicSize: "37px" }}
      className={`hover:bg-secondary/20 ${
        isSelected ? "bg-secondary/40 font-semibold" : ""
      } ${isDup ? "opacity-75 bg-amber-500/5 dark:bg-amber-500/10" : ""}`}
    >
      <td className="py-2 px-3">
        <input
          type="checkbox"
          checked={t.selected}
          onChange={() => onToggleSelection(idx)}
          className="cursor-pointer"
        />
      </td>
      <td className="py-2 px-3 font-mono text-muted-foreground">#{idx + 1}</td>
      <td className="py-2 px-3">
        <div className="flex items-center gap-1.5">
          <span className="font-bold text-foreground">{t.symbol}</span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleCurrency?.(idx);
            }}
            title="Click to toggle currency for this trade"
            className={`text-[9px] font-mono font-bold px-1.5 py-0.2 rounded border transition-colors cursor-pointer ${
              (t.currency || tradeCurrency) === "INR"
                ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30 hover:bg-amber-500/25"
                : "bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30 hover:bg-blue-500/25"
            }`}
          >
            {t.currency || tradeCurrency}
          </button>
        </div>
      </td>
      <td className="py-2 px-3">
        <span
          className={`text-[10px] font-mono font-bold px-1.5 py-0.2 rounded ${
            t.side === "LONG"
              ? "bg-emerald-500/10 text-emerald-500"
              : "bg-rose-500/10 text-rose-500"
          }`}
        >
          {t.side}
        </span>
      </td>
      <td className="py-2 px-3">
        {t.duplicateInfo?.duplicateType === "ALREADY_LOGGED" ? (
          <span
            className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-purple-500/15 text-purple-600 dark:text-purple-400 border border-purple-500/30 whitespace-nowrap"
            title={t.duplicateInfo.message}
          >
            In Journal
          </span>
        ) : t.duplicateInfo?.duplicateType === "CSV_DUPLICATE" ? (
          <span
            className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 whitespace-nowrap"
            title={t.duplicateInfo.message}
          >
            {t.duplicateInfo.duplicateOfIndex !== undefined
              ? `Dup of #${t.duplicateInfo.duplicateOfIndex + 1}`
              : "Duplicate"}
          </span>
        ) : (
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 whitespace-nowrap">
            Unique
          </span>
        )}
      </td>
      <td className="py-2 px-3 font-mono">{t.size}</td>
      <td className="py-2 px-3 font-mono">{t.entryPrice ?? "--"}</td>
      <td className="py-2 px-3 font-mono">{t.exitPrice ?? "--"}</td>
      <td className="py-2 px-3 text-right font-mono font-bold">
        <span className={(t.realizedPnl ?? 0) >= 0 ? "text-emerald-500" : "text-rose-500"}>
          {(t.realizedPnl ?? 0) >= 0 ? "+" : ""}
          {formatNumberSystem(t.realizedPnl ?? 0, t.currency || tradeCurrency)}
        </span>
      </td>
      <td className="py-2 px-3 text-center">
        {t.screenshotUrl ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenLightbox(idx);
            }}
            className="p-1 rounded-md bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20 transition-colors inline-flex items-center gap-1 text-[10px] font-semibold cursor-pointer"
            title="View attached chart"
          >
            <Camera size={12} />
            <span>View</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onAttachChart(idx);
            }}
            className="p-1 rounded-md hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors inline-flex items-center gap-1 text-[10px] cursor-pointer"
            title="Attach chart screenshot to this trade"
          >
            <Camera size={12} />
            <span className="hidden sm:inline">+ Chart</span>
          </button>
        )}
      </td>
      <td className="py-2 px-3 text-right">
        <button
          type="button"
          onClick={() => onSelectTrade(idx)}
          className="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
        >
          Inspect
        </button>
      </td>
    </tr>
  );
});

export function LogTradeModal({
  customTrigger,
  existingTrade,
  initialDraft,
  initialFastLog,
  onTradeSaved,
  isOpen: externalIsOpen,
  onClose: externalOnClose,
  onTradeLogged,
}: {
  customTrigger?: React.ReactNode;
  existingTrade?: any;
  initialDraft?: TradeDraft | null;
  initialFastLog?: boolean;
  onTradeSaved?: (trade: any) => void;
  isOpen?: boolean;
  onClose?: () => void;
  onTradeLogged?: () => void;
}) {
  const [internalIsOpen, setInternalIsOpen] = useState(false);
  const isOpen = externalIsOpen !== undefined ? externalIsOpen : internalIsOpen;
  const setIsOpen = (val: boolean) => {
    setInternalIsOpen(val);
    if (!val && externalOnClose) externalOnClose();
  };
  const [activeDraftId, setActiveDraftId] = useState<string | null>(initialDraft?.id ?? null);
  const [drafts, setDrafts] = useState<TradeDraft[]>([]);
  const [showDraftPicker, setShowDraftPicker] = useState(false);
  const draftPickerRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  const [availableSetups, setAvailableSetups] = useState<any[]>([]);
  const [isSetupDropdownOpen, setIsSetupDropdownOpen] = useState(false);
  const [setupSearchQuery, setSetupSearchQuery] = useState("");
  const setupDropdownRef = useRef<HTMLDivElement>(null);
  const [availableRules, setAvailableRules] = useState<any[]>([]);
  const [newRuleText, setNewRuleText] = useState("");
  const [isAddingRule, setIsAddingRule] = useState(false);
  const [brokenRuleIds, setBrokenRuleIds] = useState<string[]>([]);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Listen for trade deletion events to close modal or sync state if active trade was deleted
  useEffect(() => {
    const handleTradeDeleted = (e: any) => {
      if (existingTrade && (e.detail?.id === existingTrade.id || (Array.isArray(e.detail?.ids) && e.detail.ids.includes(existingTrade.id)))) {
        setIsOpen(false);
      }
    };
    window.addEventListener("tradeDeleted", handleTradeDeleted);
    window.addEventListener("tradesBatchDeleted", handleTradeDeleted);
    return () => {
      window.removeEventListener("tradeDeleted", handleTradeDeleted);
      window.removeEventListener("tradesBatchDeleted", handleTradeDeleted);
    };
  }, [existingTrade]);

  const loadPlaybookSetups = useCallback((accountOverride?: string) => {
    const list: any[] = [];
    const seenNames = new Set<string>();
    const accId =
      accountOverride ||
      (typeof window !== "undefined" ? localStorage.getItem("tradinglekha_active_account") : null) ||
      "profile_1";

    const DEMO_SETUP_NAMES = new Set([
      "mother candle breakout",
      "breakout & retest",
      "9:20 scalp",
      "9-20 scalp",
      "vwap pullback",
      "opening range gap fill",
      "ict liquidity sweep",
      "expiry day zero-hero fade",
    ]);
    const DEMO_SETUP_IDS = new Set([
      "mother-candle-breakout",
      "breakout-pullback",
      "9-20-scalp",
      "gap-fill",
      "vwap-pullback",
      "expiry-day-fade",
      "ict-liquidity-sweep",
    ]);

    const addSetup = (
      item: { id?: string; name?: string; category?: string; timeframe?: string },
      source: "playbook" | "api"
    ) => {
      const trimmed = (item?.name || "").trim();
      if (!trimmed) return;
      const normalized = trimmed.toLowerCase();
      // Exclude demo/mock setups so only genuine user setups are listed
      if (DEMO_SETUP_NAMES.has(normalized) || (item.id && DEMO_SETUP_IDS.has(item.id))) {
        return;
      }
      if (seenNames.has(normalized)) return;
      seenNames.add(normalized);
      list.push({
        id: item.id || `setup-${normalized.replace(/\s+/g, "-")}`,
        name: trimmed,
        category: item.category || "General Strategy",
        timeframe: item.timeframe || "15m",
        source,
      });
    };

    // 1. Playbook Strategies in LocalStorage scoped strictly to the selected trading account
    if (typeof window !== "undefined") {
      try {
        const scopedRaw = localStorage.getItem(`tradinglekha_playbook_strategies_v2_${accId}`);
        if (scopedRaw) {
          const parsed = JSON.parse(scopedRaw);
          if (Array.isArray(parsed)) {
            parsed.forEach((s) => addSetup(s, "playbook"));
          }
        } else if (accId === "profile_1") {
          const storedV2 = localStorage.getItem("tradinglekha_playbook_strategies_v2");
          if (storedV2) {
            const parsed = JSON.parse(storedV2);
            if (Array.isArray(parsed)) {
              parsed.forEach((s) => addSetup(s, "playbook"));
            }
          }
        }
      } catch (e) {
        console.error("Error reading stored playbook strategies:", e);
      }

      if (accId === "profile_1") {
        try {
          const storedLegacy = localStorage.getItem("tradinglekha_playbook_strategies");
          if (storedLegacy) {
            const parsed = JSON.parse(storedLegacy);
            if (Array.isArray(parsed)) {
              parsed.forEach((s) => addSetup(s, "playbook"));
            }
          }
        } catch {}
      }
    }

    setAvailableSetups([...list]);

    // 2. Fetch user's genuine setups from /api/setups scoped to the selected trading account
    fetch(`/api/setups?account=${encodeURIComponent(accId)}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          data.forEach((s: any) => addSetup(s, "api"));
          setAvailableSetups([...list]);
        }
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (setupDropdownRef.current && !setupDropdownRef.current.contains(e.target as Node)) {
        setIsSetupDropdownOpen(false);
      }
    };
    if (isSetupDropdownOpen) {
      document.addEventListener("mousedown", handleOutsideClick);
    }
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [isSetupDropdownOpen]);

  useEffect(() => {
    if (isOpen) {
      const origOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") setIsOpen(false);
      };
      window.addEventListener("keydown", handleKeyDown);
      return () => {
        document.body.style.overflow = origOverflow;
        window.removeEventListener("keydown", handleKeyDown);
      };
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      loadPlaybookSetups();
      fetch("/api/user/rules")
        .then((res) => res.json())
        .then((data) => {
          if (Array.isArray(data)) setAvailableRules(data);
        })
        .catch(console.error);

      const onPlaybookUpdated = () => {
        loadPlaybookSetups();
      };
      const onRulesUpdated = () => {
        fetch("/api/user/rules")
          .then((res) => res.json())
          .then((data) => {
            if (Array.isArray(data)) setAvailableRules(data);
          })
          .catch(console.error);
      };
      window.addEventListener("playbookUpdated", onPlaybookUpdated);
      window.addEventListener("rulesUpdated", onRulesUpdated);
      return () => {
        window.removeEventListener("playbookUpdated", onPlaybookUpdated);
        window.removeEventListener("rulesUpdated", onRulesUpdated);
      };
    }
  }, [isOpen, loadPlaybookSetups]);

  const [isProcessing, setIsProcessing] = useState(false);
  const [processStep, setProcessStep] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [saveButtonState, setSaveButtonState] = useState<"idle" | "saving" | "success" | "error">("idle");
  const [mobileActiveTab, setMobileActiveTab] = useState<"manual" | "csv" | "ai">("manual");
  const [isFastLog, setIsFastLog] = useState<boolean>(Boolean(initialFastLog));

  useEffect(() => {
    if (externalIsOpen && !existingTrade && typeof initialFastLog === "boolean") {
      setIsFastLog(initialFastLog);
      setMobileActiveTab("manual");
    }
  }, [externalIsOpen, existingTrade, initialFastLog]);
  const [userTier, setUserTier] = useState<string>("basic");
  const [aiHighlightedFields, setAiHighlightedFields] = useState<string[]>([]);

  const [ingestionTab, setIngestionTab] = useState<"CSV">("CSV");

  // Helper to normalize dates for datetime-local input (YYYY-MM-DDTHH:mm) in user's local timezone
  const formatForDateTimeInput = (dateInput?: string | Date | null): string => {
    if (!dateInput) return "";
    try {
      if (typeof dateInput === "string") {
        const trimmed = dateInput.trim();
        const hasExplicitTz = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(trimmed);
        if (!hasExplicitTz) {
          // Wall-clock local string without timezone offset: preserve exact literal HH:mm
          const isoMatch = trimmed.match(/^(\d{4}-\d{2}-\d{2})[T\s]+(\d{2}:\d{2})/);
          if (isoMatch) return `${isoMatch[1]}T${isoMatch[2]}`;
        }
      }

      const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
      if (!d || isNaN(d.getTime())) return "";

      const pad = (n: number) => String(n).padStart(2, "0");
      const year = d.getFullYear();
      const month = pad(d.getMonth() + 1);
      const day = pad(d.getDate());
      const hours = pad(d.getHours());
      const minutes = pad(d.getMinutes());
      return `${year}-${month}-${day}T${hours}:${minutes}`;
    } catch {
      return "";
    }
  };

  const getInitialEntryTime = (trade?: any): string => {
    if (!trade) return formatForDateTimeInput(new Date());
    const raw = trade.entryTime || trade.openedAt || trade.createdAt;
    return raw ? formatForDateTimeInput(raw) : formatForDateTimeInput(new Date());
  };

  const getInitialExitTime = (trade?: any): string => {
    if (!trade) return "";
    const raw = trade.exitTime || trade.closedAt;
    return raw ? formatForDateTimeInput(raw) : "";
  };

  const getInitialStake = (trade?: any): string => {
    if (!trade) return "";
    const meta = trade.tradeMetadata || {};
    if (meta.stake !== undefined && meta.stake !== null && Number(meta.stake) > 0) return String(meta.stake);
    if (meta.amount !== undefined && meta.amount !== null && Number(meta.amount) > 0) return String(meta.amount);
    if (trade.stake !== undefined && trade.stake !== null && Number(trade.stake) > 0) return String(trade.stake);
    if (trade.riskAmount !== undefined && trade.riskAmount !== null && Number(trade.riskAmount) > 1) return String(trade.riskAmount);
    const pnl = Number(trade.realizedPnl ?? trade.pnl);
    const payout = Number(meta.payoutPercent ?? meta.payoutPercentage);
    if (!isNaN(pnl) && pnl > 0 && !isNaN(payout) && payout > 0) {
      const calc = Math.round((pnl / (payout / 100)) * 100) / 100;
      if (calc > 0) return String(calc);
    }
    if (!isNaN(pnl) && pnl < 0) return String(Math.abs(pnl));
    if (trade.riskAmount !== undefined && trade.riskAmount !== null && Number(trade.riskAmount) > 1) return String(trade.riskAmount);
    if (trade.size !== undefined && trade.size !== null && Number(trade.size) > 1) return String(trade.size);
    return "";
  };

  const getInitialPayoutPercent = (trade?: any): string => {
    if (!trade) return "";
    const meta = trade.tradeMetadata || {};
    if (meta.payoutPercent !== undefined && meta.payoutPercent !== null && Number(meta.payoutPercent) > 0) {
      return String(meta.payoutPercent);
    }
    if (meta.payoutPercentage !== undefined && meta.payoutPercentage !== null && Number(meta.payoutPercentage) > 0) {
      return String(meta.payoutPercentage);
    }
    if (meta.profit && String(meta.profit).includes("%")) {
      const clean = parseFloat(String(meta.profit).replace(/[^0-9.]/g, ""));
      if (!isNaN(clean) && clean > 0) return String(clean);
    }
    const pnl = Number(trade.realizedPnl ?? trade.pnl);
    const stake = Number(meta.stake ?? meta.amount ?? trade.stake ?? (Number(trade.riskAmount) > 1 ? trade.riskAmount : null));
    if (!isNaN(pnl) && pnl > 0 && !isNaN(stake) && stake > 0) {
      const calcPct = Math.round((pnl / stake) * 100);
      if (calcPct > 0) return String(calcPct);
    }
    return "";
  };

  const getInitialOptionType = (trade?: any): string => {
    if (!trade) return "Call";
    const meta = trade.tradeMetadata || {};
    if (meta.optionType) {
      const ot = String(meta.optionType).toLowerCase();
      if (ot.includes("put") || ot.includes("down") || ot.includes("fall") || ot.includes("low")) return "Put";
      return "Call";
    }
    const side = String(trade.side || "").toUpperCase();
    if (side === "SHORT" || side === "SELL" || side === "PUT" || side === "DOWN") return "Put";
    return "Call";
  };

  const getInitialBinaryResult = (trade?: any): string => {
    if (!trade) return "Win";
    const meta = trade.tradeMetadata || {};
    const res = meta.result || meta.binaryResult;
    if (res === "Loss" || res === "OTM") return "Loss";
    if (res === "Win" || res === "ITM") return "Win";
    const pnl = Number(trade.realizedPnl ?? trade.pnl);
    if (!isNaN(pnl)) {
      return pnl < 0 ? "Loss" : "Win";
    }
    return "Win";
  };

  // Target Portfolio Account & Profiles
  const [targetAccount, setTargetAccount] = useState<string>("profile_1");
  useEffect(() => {
    if (isOpen) {
      loadPlaybookSetups(targetAccount);
    }
  }, [isOpen, targetAccount, loadPlaybookSetups]);
  const [availableProfiles, setAvailableProfiles] = useState<UserProfileAccount[]>([]);

  const permittedProfiles = useMemo(() => {
    const base = availableProfiles.length > 0 ? availableProfiles : getUserProfiles();
    let maxAllowed = 1;
    if (typeof window !== 'undefined') {
      const storedTier = localStorage.getItem('tradinglekha_tier');
      if (storedTier === 'premium' || (typeof document !== 'undefined' && document.cookie.includes('mock_tier=premium'))) maxAllowed = 3;
      else if (storedTier === 'pro' || (typeof document !== 'undefined' && (document.cookie.includes('mock_pro=true') || document.cookie.includes('mock_tier=pro')))) maxAllowed = 2;
    }
    return base.slice(0, maxAllowed);
  }, [availableProfiles]);

  // Trade Mode & Currency
  const [tradeMode, setTradeMode] = useState<"NORMAL" | "BINARY">(
    existingTrade?.assetClass === "Binary" ||
    existingTrade?.tradeMode === "BINARY" ||
    existingTrade?.tradeMetadata?.tradeMode === "BINARY" ||
    Boolean(existingTrade?.tradeMetadata?.payoutPercent)
      ? "BINARY"
      : "NORMAL"
  );
  const [tradeCurrency, setTradeCurrency] = useState<"USD" | "INR">(() => {
    if (existingTrade?.currency === "INR" || existingTrade?.currency === "USD") {
      return existingTrade.currency;
    }
    const bd = getCurrencyBreakdown();
    return bd.counts.INR > bd.counts.USD ? "INR" : "USD";
  });
  const orderedCurrencies: ["USD", "INR"] = ["USD", "INR"];

  const handleAccountChange = (accId: string) => {
    setTargetAccount(accId);
    const profs = availableProfiles.length > 0 ? availableProfiles : getUserProfiles();
    const selected = profs.find((p) => p.id === accId);
    if (selected) {
      const isBinary =
        selected.name.toLowerCase().includes("binary") ||
        Boolean(selected.marketType && selected.marketType.toLowerCase().includes("binary"));

      if (isBinary) {
        setTradeMode("BINARY");
      } else {
        setTradeMode("NORMAL");
      }

      const bd = getCurrencyBreakdown(undefined, accId);
      const nextAccCurr: "USD" | "INR" = bd.counts.INR > bd.counts.USD ? "INR" : "USD";
      if (nextAccCurr !== tradeCurrency) {
        handleCurrencyToggle(nextAccCurr, accId);
      }
    }
  };

  const handleCurrencyToggle = (newCurr: "USD" | "INR", forAccountId?: string) => {
    if (newCurr === tradeCurrency && !forAccountId) return;
    const targetId = forAccountId || targetAccount;
    const rate = 84.0;

    const convertValue = (valStr: string, to: "USD" | "INR") => {
      if (!valStr || isNaN(Number(valStr))) return valStr;
      const num = Number(valStr);
      if (num === 0) return valStr;
      if (to === "USD") {
        const converted = num / rate;
        return converted >= 10 ? converted.toFixed(2) : converted.toFixed(4);
      } else {
        return (num * rate).toFixed(2);
      }
    };

    if (newCurr !== tradeCurrency) {
      if (entryPrice) setEntryPrice(convertValue(entryPrice, newCurr));
      if (exitPrice) setExitPrice(convertValue(exitPrice, newCurr));
      if (stopLoss) setStopLoss(convertValue(stopLoss, newCurr));
      if (target) setTarget(convertValue(target, newCurr));
      if (fees && fees !== "0") setFees(convertValue(fees, newCurr));
      if (stakeAmount) setStakeAmount(convertValue(stakeAmount, newCurr));
      setTradeCurrency(newCurr);
    }

    // Synchronize account profile currency so the pill immediately displays the updated currency
    const profs = availableProfiles.length > 0 ? availableProfiles : getUserProfiles();
    const updated = profs.map((p) =>
      p.id === targetId ? { ...p, currency: newCurr } : p
    );
    setAvailableProfiles(updated);

    // Asynchronously persist profile and dispatch events outside React's render phase
    if (typeof window !== "undefined") {
      setTimeout(() => {
        try {
          saveUserProfiles(updated);
          localStorage.setItem("tradinglekha_currency", newCurr);
        } catch (err) {
          console.error("Failed to persist user profile currency:", err);
        }
      }, 0);
    }
  };

  // Shared Fields
  const [symbol, setSymbol] = useState(existingTrade?.symbol || "");
  const [timeframe, setTimeframe] = useState(existingTrade?.timeframe || "");
  const [setup, setSetup] = useState(
    typeof existingTrade?.setup === "object" && existingTrade.setup !== null
      ? existingTrade.setup.name || ""
      : (existingTrade?.setup || existingTrade?.setupLegacy || "")
  );
  const [notes, setNotes] = useState(existingTrade?.entryReason || "");
  
  // Independent Positive & Negative Trade Notes
  const [positiveNotes, setPositiveNotes] = useState(
    existingTrade?.positiveNotes ||
      existingTrade?.psychology?.positiveNotes ||
      existingTrade?.tradeMetadata?.positiveNotes ||
      (existingTrade?.psychology?.noteSentiment === "POSITIVE" ? (existingTrade?.entryReason || "") : "")
  );
  const [negativeNotes, setNegativeNotes] = useState(
    existingTrade?.negativeNotes ||
      existingTrade?.psychology?.negativeNotes ||
      existingTrade?.tradeMetadata?.negativeNotes ||
      (existingTrade?.psychology?.noteSentiment === "NEGATIVE" ? (existingTrade?.entryReason || "") : "")
  );
  const [selectedPositiveTags, setSelectedPositiveTags] = useState<string[]>(() => {
    if (Array.isArray(existingTrade?.psychology?.positiveTags)) return existingTrade.psychology.positiveTags;
    if (existingTrade?.psychology?.positiveTag) return existingTrade.psychology.positiveTag.split(",").map((s: string) => s.trim()).filter(Boolean);
    return [];
  });
  const [selectedNegativeTags, setSelectedNegativeTags] = useState<string[]>(() => {
    if (Array.isArray(existingTrade?.psychology?.negativeTags)) return existingTrade.psychology.negativeTags;
    if (Array.isArray(existingTrade?.mistakes) && existingTrade.mistakes.length > 0) return existingTrade.mistakes;
    if (existingTrade?.psychology?.negativeTag) return existingTrade.psychology.negativeTag.split(",").map((s: string) => s.trim()).filter(Boolean);
    if (existingTrade?.psychology?.behavioralTag) return [existingTrade.psychology.behavioralTag];
    return [];
  });
  const selectedPositiveTag = selectedPositiveTags.join(", ");
  const selectedNegativeTag = selectedNegativeTags.join(", ");
  const [activeNoteTab, setActiveNoteTab] = useState<"POSITIVE" | "NEGATIVE">("POSITIVE");
  const [noteSentiment, setNoteSentiment] = useState<"POSITIVE" | "NEGATIVE">(
    existingTrade?.psychology?.noteSentiment ||
      (existingTrade?.realizedPnl && Number(existingTrade.realizedPnl) < 0 ? "NEGATIVE" : "POSITIVE")
  );
  const [selectedBehavioralTag, setSelectedBehavioralTag] = useState<string>(
    existingTrade?.psychology?.behavioralTag ||
      (existingTrade?.mistakes && existingTrade.mistakes[0]) ||
      ""
  );

  const positiveHabitTags = [
    "Followed plan strictly",
    "Patient entry",
    "Let winner run",
    "A+ setup execution",
    "Honored stop loss",
    "Disciplined sizing",
  ];

  const negativeLeakTags = [
    "Revenge trade",
    "FOMO entry",
    "Moved stop loss",
    "Overtrading",
    "Early exit",
    "Ignored checklist",
    "Oversized position",
  ];
  const [entryTime, setEntryTime] = useState(getInitialEntryTime(existingTrade));
  const [exitTime, setExitTime] = useState(getInitialExitTime(existingTrade));
  const [fees, setFees] = useState(existingTrade?.fees !== undefined && existingTrade?.fees !== null ? String(existingTrade.fees) : "0");
  const [emotion, setEmotion] = useState(existingTrade?.emotion || "Calm");
  const [dailyMoodPreset, setDailyMoodPreset] = useState<string | null>(null);
  const [emotionSelectedManually, setEmotionSelectedManually] = useState<boolean>(!!existingTrade?.emotion);

  useEffect(() => {
    if (existingTrade || typeof window === "undefined") return;
    try {
      const today = new Date().toISOString().slice(0, 10);
      let foundLabel: string | null = null;
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith("tradinglekha_daily_mood_") && k.endsWith(`_${today}`)) {
          const raw = localStorage.getItem(k);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed?.label) {
              foundLabel = String(parsed.label);
              break;
            }
          }
        }
      }
      if (foundLabel) {
        setDailyMoodPreset(foundLabel);
        const mapped = foundLabel === "Revenge" ? "Angry/Revenge" : foundLabel;
        setEmotion(mapped);
        setEmotionSelectedManually(true);
      } else {
        setDailyMoodPreset(null);
      }
    } catch {}
  }, [existingTrade, isOpen]);
  const [grade, setGrade] = useState<string>(existingTrade?.grade || "B");
  const [gradeSelectedManually, setGradeSelectedManually] = useState<boolean>(
    Boolean(existingTrade?.grade)
  );
  const [followedPlan, setFollowedPlan] = useState(existingTrade?.followedPlan ?? true);
  const [multiplier, setMultiplier] = useState(
    existingTrade?.multiplier ? String(existingTrade.multiplier) : "1"
  );
  const [expiryDuration, setExpiryDuration] = useState(
    existingTrade?.tradeMetadata?.expiryDuration || ""
  );

  // Normal Trade Fields
  const [side, setSide] = useState<"LONG" | "SHORT">(
    existingTrade?.side === "SHORT" || existingTrade?.side === "Short" ? "SHORT" : "LONG"
  );
  const [entryPrice, setEntryPrice] = useState(
    existingTrade?.entryPrice !== undefined && existingTrade?.entryPrice !== null ? String(existingTrade.entryPrice) : ""
  );
  const [exitPrice, setExitPrice] = useState(
    existingTrade?.exitPrice !== undefined && existingTrade?.exitPrice !== null ? String(existingTrade.exitPrice) : ""
  );
  const [size, setSize] = useState(
    existingTrade?.size !== undefined && existingTrade?.size !== null ? String(existingTrade.size) : "1"
  );
  const [stopLoss, setStopLoss] = useState(
    existingTrade?.stopLoss !== undefined && existingTrade?.stopLoss !== null ? String(existingTrade.stopLoss) : ""
  );
  const [target, setTarget] = useState(
    existingTrade?.target !== undefined && existingTrade?.target !== null ? String(existingTrade.target) : ""
  );
  const [riskAmount, setRiskAmount] = useState(
    existingTrade?.riskAmount !== undefined && existingTrade?.riskAmount !== null ? String(existingTrade.riskAmount) : ""
  );
  const [plannedReward, setPlannedReward] = useState(
    existingTrade?.tradeMetadata?.plannedReward !== undefined && existingTrade?.tradeMetadata?.plannedReward !== null
      ? String(existingTrade.tradeMetadata.plannedReward)
      : ""
  );
  const [riskReward, setRiskReward] = useState(
    existingTrade?.riskReward !== undefined && existingTrade?.riskReward !== null ? String(existingTrade.riskReward) : ""
  );
  const [marketType, setMarketType] = useState<MarketTypeOption>(
    normalizeMarketType(existingTrade?.assetClass)
  );
  const [othersPnlMode, setOthersPnlMode] = useState<"manual" | "linear">(
    existingTrade?.tradeMetadata?.othersPnlMode === "linear" ? "linear" : "manual"
  );
  const [manualGrossPnl, setManualGrossPnl] = useState(
    existingTrade?.tradeMetadata?.manualGrossPnl !== undefined && existingTrade?.tradeMetadata?.manualGrossPnl !== null
      ? String(existingTrade.tradeMetadata.manualGrossPnl)
      : ""
  );
  const [manualNetPnl, setManualNetPnl] = useState(
    existingTrade?.tradeMetadata?.manualNetPnl !== undefined && existingTrade?.tradeMetadata?.manualNetPnl !== null
      ? String(existingTrade.tradeMetadata.manualNetPnl)
      : ""
  );
  const [tradeType, setTradeType] = useState<string>(
    existingTrade?.tradeMetadata?.tradeType || existingTrade?.tradeType || "Scalp"
  );

  // Binary Options Fields
  const [optionType, setOptionType] = useState<string>(
    getInitialOptionType(existingTrade)
  );
  const [stakeAmount, setStakeAmount] = useState<string>(
    getInitialStake(existingTrade)
  );
  const [payoutPercent, setPayoutPercent] = useState<string>(
    getInitialPayoutPercent(existingTrade)
  );
  const [binaryResult, setBinaryResult] = useState<string>(
    getInitialBinaryResult(existingTrade)
  );

  // Trade Screenshot & Lightbox View State
  const [screenshotUrl, setScreenshotUrl] = useState<string>(
    existingTrade ? (getTradeScreenshots(existingTrade)[0] || "") : ""
  );
  const [extraScreenshotUrl, setExtraScreenshotUrl] = useState<string>(
    existingTrade ? (getTradeScreenshots(existingTrade)[1] || "") : ""
  );
  const [isLightboxOpen, setIsLightboxOpen] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const ocrFileInputRef = useRef<HTMLInputElement | null>(null);
  const attachFileInputRef = useRef<HTMLInputElement | null>(null);
  const attachSlotRef = useRef<0 | 1>(0);
  const targetCsvIndexRef = useRef<number | null>(null);
  const csvInputRef = useRef<HTMLInputElement | null>(null);

  // Multi-Trade CSV Parsing & Batch Logging State
  const [csvTrades, setCsvTrades] = useState<ParsedCsvTrade[]>([]);
  const [selectedCsvIndex, setSelectedCsvIndex] = useState<number>(0);
  const [isCsvDropdownOpen, setIsCsvDropdownOpen] = useState<boolean>(false);
  const [isCsvTableExpanded, setIsCsvTableExpanded] = useState<boolean>(false);
  const [csvTableRenderLimit, setCsvTableRenderLimit] = useState<number>(50);
  const [csvFileName, setCsvFileName] = useState<string>("");
  const [csvSearchFilter, setCsvSearchFilter] = useState<string>("");
  const [isBatchSaving, setIsBatchSaving] = useState<boolean>(false);
  const [csvDateOrder, setCsvDateOrder] = useState<DateOrder | "">("");
  const [csvDateOrderAmbiguous, setCsvDateOrderAmbiguous] = useState<boolean>(false);
  const [csvDateFormatNote, setCsvDateFormatNote] = useState<string>("");
  const [csvParserWarnings, setCsvParserWarnings] = useState<string[]>([]);
  const [isCsvDragging, setIsCsvDragging] = useState<boolean>(false);
  const csvRawBufferRef = useRef<ArrayBuffer | null>(null);
  const csvBatchBuffersRef = useRef<Array<{ name: string; buf: ArrayBuffer }>>([]);
  const csvDropdownRef = useRef<HTMLDivElement | null>(null);

  // Computed CSV Metrics & Filtered Views
  const currentCsvTrade = csvTrades[selectedCsvIndex] || null;
  const selectedCsvTradesCount = csvTrades.filter((t) => t.selected).length;
  const totalSelectedCsvPnl = csvTrades
    .filter((t) => t.selected)
    .reduce((sum, t) => {
      const pnl = t.realizedPnl ?? 0;
      const tCurr = t.currency || tradeCurrency;
      if (tCurr === tradeCurrency) return sum + pnl;
      const tradeRate = Number((t as any).usdInrRate || (t as any).fxRate) || 95.0;
      if (tradeCurrency === "INR" && tCurr === "USD") return sum + pnl * tradeRate;
      if (tradeCurrency === "USD" && tCurr === "INR") return sum + pnl / tradeRate;
      return sum + pnl;
    }, 0);

  const handleTradeCurrencyChange = (newCurr: "USD" | "INR") => {
    if (newCurr === tradeCurrency && csvTrades[selectedCsvIndex]?.currency === newCurr) return;

    setTradeCurrency(newCurr);

    if (csvTrades.length > 0 && selectedCsvIndex >= 0 && selectedCsvIndex < csvTrades.length) {
      setCsvTrades((prev) =>
        prev.map((t, idx) => (idx === selectedCsvIndex ? { ...t, currency: newCurr } : t))
      );
      toast.info(`Trade #${selectedCsvIndex + 1} (${currentCsvTrade?.symbol || "Trade"}) currency set to ${newCurr}`);
    } else {
      handleCurrencyToggle(newCurr);
    }
  };
  const csvWinsCount = csvTrades.filter((t) => (t.realizedPnl ?? 0) > 0).length;
  const csvLossesCount = csvTrades.filter((t) => (t.realizedPnl ?? 0) < 0).length;
  const csvDuplicatesCount = csvTrades.filter((t) => t.duplicateInfo?.duplicateType === "CSV_DUPLICATE").length;
  const alreadyLoggedCount = csvTrades.filter((t) => t.duplicateInfo?.duplicateType === "ALREADY_LOGGED").length;
  const totalDuplicatesCount = csvDuplicatesCount + alreadyLoggedCount;
  const uniqueTradesCount = Math.max(0, csvTrades.length - totalDuplicatesCount);
  const filteredCsvTrades = csvTrades.filter((t: ParsedCsvTrade) => {
    if (!csvSearchFilter.trim()) return true;
    const q = csvSearchFilter.toLowerCase();
    return (
      t.symbol.toLowerCase().includes(q) ||
      t.side.toLowerCase().includes(q) ||
      Boolean(
        (() => {
          const s = typeof t.setup === "object" && t.setup !== null ? (t.setup as any).name : t.setup;
          return typeof s === "string" && s.toLowerCase().includes(q);
        })()
      )
    );
  });

  const isExistingPricingUnchanged = (() => {
    if (!existingTrade) return false;
    const origPnl = existingTrade.realizedPnl ?? existingTrade.pnl;
    if (origPnl === undefined || origPnl === null || isNaN(Number(origPnl))) return false;
    const origEntry = existingTrade.entryPrice !== undefined && existingTrade.entryPrice !== null ? Number(existingTrade.entryPrice) : NaN;
    const origExit = existingTrade.exitPrice !== undefined && existingTrade.exitPrice !== null ? Number(existingTrade.exitPrice) : NaN;
    const origSize = existingTrade.size !== undefined && existingTrade.size !== null ? Number(existingTrade.size) : NaN;
    const origMult = existingTrade.multiplier !== undefined && existingTrade.multiplier !== null ? Number(existingTrade.multiplier) : 1;
    const origFees = existingTrade.fees !== undefined && existingTrade.fees !== null ? Number(existingTrade.fees) : 0;
    const origSide = existingTrade.side || "LONG";

    return (
      side === origSide &&
      parseFloat(entryPrice) === origEntry &&
      parseFloat(exitPrice) === origExit &&
      parseFloat(size) === origSize &&
      (parseFloat(multiplier) || 1) === origMult &&
      (parseFloat(fees) || 0) === origFees
    );
  })();

  const isEditableMultiplierMarket =
    marketType === "Futures" ||
    marketType === "Options" ||
    marketType === "Commodities" ||
    marketType === "Index" ||
    marketType === "Others";

  const handleMarketTypeChange = (nextMarket: MarketTypeOption) => {
    setMarketType(nextMarket);
    if (nextMarket === "Binary") {
      setTradeMode("BINARY");
      setMultiplier("1");
      return;
    }
    setTradeMode("NORMAL");
    const autoMult = resolveMarketMultiplier(nextMarket, symbol);
    setMultiplier(String(autoMult));
  };

  const isCsvPricingUnchanged = (() => {
    if (!currentCsvTrade) return false;
    const cSide = currentCsvTrade.side || "LONG";
    const cEntry = currentCsvTrade.entryPrice ?? null;
    const cExit = currentCsvTrade.exitPrice ?? null;
    const cSize = currentCsvTrade.size ?? 1;
    const cMult =
      currentCsvTrade.multiplier && currentCsvTrade.multiplier > 0
        ? currentCsvTrade.multiplier
        : resolveMarketMultiplier(normalizeMarketType(currentCsvTrade.assetClass), currentCsvTrade.symbol);
    const cFees = currentCsvTrade.fees ?? 0;
    return (
      side === cSide &&
      (cEntry === null ? entryPrice.trim() === "" : parseFloat(entryPrice) === cEntry) &&
      (cExit === null ? exitPrice.trim() === "" : parseFloat(exitPrice) === cExit) &&
      parseFloat(size) === cSize &&
      (parseFloat(multiplier) || 1) === cMult &&
      (parseFloat(fees) || 0) === cFees
    );
  })();

  // Dynamic Gross & Net P&L Calculation
  const autoGrossPnl = (() => {
    if (isCsvPricingUnchanged && currentCsvTrade?.grossPnl !== undefined && currentCsvTrade?.grossPnl !== null) {
      return currentCsvTrade.grossPnl;
    }
    const e = parseFloat(entryPrice);
    const ex = parseFloat(exitPrice);
    const s = parseFloat(size);
    const m = parseFloat(multiplier) || 1;
    if (isNaN(e) || isNaN(ex) || isNaN(s)) return null;
    return computeGrossPnl({ side, entryPrice: e, exitPrice: ex, size: s, multiplier: m });
  })();

  const effectiveGrossPnl = (() => {
    if (marketType === "Others" && othersPnlMode === "manual") {
      const mNet = parseFloat(manualNetPnl);
      const f = parseFloat(fees) || 0;
      if (!isNaN(mNet)) return Number((mNet + f).toFixed(2));
    }
    const mGross = parseFloat(manualGrossPnl);
    if (manualGrossPnl.trim() !== "" && !isNaN(mGross)) return Number(mGross.toFixed(2));
    return autoGrossPnl;
  })();

  const calcNormalPnl = (() => {
    if (
      isCsvPricingUnchanged &&
      manualGrossPnl.trim() === "" &&
      manualNetPnl.trim() === "" &&
      currentCsvTrade?.realizedPnl !== undefined &&
      currentCsvTrade?.realizedPnl !== null
    ) {
      return currentCsvTrade.realizedPnl;
    }
    if (marketType === "Others" && othersPnlMode === "manual") {
      const mNet = parseFloat(manualNetPnl);
      if (!isNaN(mNet)) return Number(mNet.toFixed(2));
      return null;
    }
    const mNet = parseFloat(manualNetPnl);
    if (manualNetPnl.trim() !== "" && !isNaN(mNet)) return Number(mNet.toFixed(2));
    if (isExistingPricingUnchanged && manualGrossPnl.trim() === "") {
      return Number(existingTrade.realizedPnl ?? existingTrade.pnl);
    }
    return computeNetPnl({ grossPnl: effectiveGrossPnl, fees: parseFloat(fees) || 0 });
  })();

  const canUseProMetrics = true;

  const autoSlRisk = canUseProMetrics
    ? computeRiskAmount({
        side,
        entryPrice: parseFloat(entryPrice),
        stopLoss: parseFloat(stopLoss),
        size: parseFloat(size) || 1,
        multiplier: parseFloat(multiplier) || 1,
      })
    : null;

  const autoTpReward = canUseProMetrics
    ? computePlannedReward({
        side,
        entryPrice: parseFloat(entryPrice),
        target: parseFloat(target),
        size: parseFloat(size) || 1,
        multiplier: parseFloat(multiplier) || 1,
      })
    : null;

  const effectiveRiskAmount = canUseProMetrics
    ? computeRiskAmount({
        side,
        entryPrice: parseFloat(entryPrice),
        stopLoss: parseFloat(stopLoss),
        size: parseFloat(size) || 1,
        multiplier: parseFloat(multiplier) || 1,
        explicitRiskAmount: parseFloat(riskAmount),
      })
    : null;

  const effectivePlannedReward = canUseProMetrics
    ? computePlannedReward({
        side,
        entryPrice: parseFloat(entryPrice),
        target: parseFloat(target),
        size: parseFloat(size) || 1,
        multiplier: parseFloat(multiplier) || 1,
        explicitPlannedReward: parseFloat(plannedReward),
      })
    : null;

  const plannedRrVal = canUseProMetrics
    ? computePlannedRr(effectiveRiskAmount, effectivePlannedReward, {
        side,
        entryPrice: parseFloat(entryPrice),
        stopLoss: parseFloat(stopLoss),
        target: parseFloat(target),
      }) ??
      (riskReward && parseFloat(riskReward) > 0 && effectiveRiskAmount === null
        ? Number(parseFloat(riskReward).toFixed(2))
        : null)
    : null;

  const realizedRVal = canUseProMetrics
    ? computeRealizedR(calcNormalPnl, effectiveRiskAmount)
    : null;

  // Live Risk : Reward Summary (Pro / Premium only)
  const calculatedRR = (() => {
    if (!canUseProMetrics || !effectiveRiskAmount || effectiveRiskAmount <= 0) return null;
    if (calcNormalPnl !== null) {
      const actualRatio = calcNormalPnl / effectiveRiskAmount;
      return {
        mode: "ACTUAL" as const,
        ratio: actualRatio.toFixed(2),
        ratioNum: actualRatio,
        plannedRatio: plannedRrVal,
        riskAmount: effectiveRiskAmount,
        rewardAmount: calcNormalPnl,
        plannedRewardAmount: effectivePlannedReward,
      };
    }
    if (plannedRrVal !== null && effectivePlannedReward !== null) {
      return {
        mode: "PLANNED" as const,
        ratio: plannedRrVal.toFixed(2),
        ratioNum: plannedRrVal,
        plannedRatio: plannedRrVal,
        riskAmount: effectiveRiskAmount,
        rewardAmount: effectivePlannedReward,
        plannedRewardAmount: effectivePlannedReward,
      };
    }
    return null;
  })();

  const calcBinaryPnl = (() => {
    if (currentCsvTrade?.realizedPnl !== undefined && currentCsvTrade?.realizedPnl !== null) {
      return currentCsvTrade.realizedPnl;
    }
    const st = parseFloat(stakeAmount);
    const po = parseFloat(payoutPercent);
    if (!isNaN(st)) {
      if (binaryResult === "Win" || binaryResult === "ITM") {
        return !isNaN(po) ? Number((st * (po / 100)).toFixed(2)) : null;
      } else if (binaryResult === "Loss" || binaryResult === "OTM") {
        return -st;
      }
    }
    return null;
  })();

  const autoComputedGrade = useMemo(() => {
    const isBin = tradeMode === "BINARY" || marketType === "Binary";
    return computeAutoTradeGrade({
      realizedPnl: isBin ? calcBinaryPnl : calcNormalPnl,
      grossPnl: isBin ? calcBinaryPnl : effectiveGrossPnl,
      fees: parseFloat(fees) || 0,
      riskAmount: isBin ? (parseFloat(stakeAmount) || null) : effectiveRiskAmount,
      plannedRr: isBin
        ? (parseFloat(payoutPercent) > 0 ? Number((parseFloat(payoutPercent) / 100).toFixed(2)) : null)
        : plannedRrVal,
      realizedR: isBin
        ? (calcBinaryPnl !== null && parseFloat(stakeAmount) > 0
            ? Number((calcBinaryPnl / parseFloat(stakeAmount)).toFixed(2))
            : null)
        : realizedRVal,
      riskReward: riskReward ? parseFloat(riskReward) : null,
      stopLoss: stopLoss ? parseFloat(stopLoss) : null,
      target: target ? parseFloat(target) : null,
      followedPlan,
      brokenRulesCount: brokenRuleIds.length,
      mistakesCount: selectedNegativeTags.length,
      emotion,
      entryPrice: parseFloat(entryPrice),
      exitPrice: parseFloat(exitPrice),
      size: parseFloat(size) || 1,
      multiplier: parseFloat(multiplier) || 1,
      marketType,
      tradeMode,
      payoutPercent: parseFloat(payoutPercent) || null,
    });
  }, [
    tradeMode,
    marketType,
    calcBinaryPnl,
    calcNormalPnl,
    effectiveGrossPnl,
    fees,
    stakeAmount,
    effectiveRiskAmount,
    payoutPercent,
    plannedRrVal,
    realizedRVal,
    riskReward,
    stopLoss,
    target,
    followedPlan,
    brokenRuleIds.length,
    selectedNegativeTags.length,
    emotion,
    entryPrice,
    exitPrice,
    size,
    multiplier,
  ]);

  useEffect(() => {
    if (!existingTrade && !gradeSelectedManually) {
      setGrade(autoComputedGrade);
    }
  }, [autoComputedGrade, existingTrade, gradeSelectedManually]);

  // Close CSV dropdown on outside click
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (csvDropdownRef.current && !csvDropdownRef.current.contains(e.target as Node)) {
        setIsCsvDropdownOpen(false);
      }
    };
    if (isCsvDropdownOpen) {
      document.addEventListener("mousedown", handleOutsideClick);
    }
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, [isCsvDropdownOpen]);

  useEffect(() => {
    const onProfilesUpdated = (e: any) => {
      if (Array.isArray(e.detail)) setAvailableProfiles(e.detail);
    };
    window.addEventListener("accountProfilesUpdated", onProfilesUpdated);
    return () => window.removeEventListener("accountProfilesUpdated", onProfilesUpdated);
  }, []);

  // Re-synchronize full form state whenever modal is opened or existingTrade updates
  useEffect(() => {
    if (isOpen) {
      if (existingTrade) {
        const cat = getTradeAccountCategory(existingTrade);
        setTargetAccount(cat);
        const isBin =
          existingTrade.assetClass === "Binary" ||
          existingTrade.tradeMode === "BINARY" ||
          existingTrade.tradeMetadata?.tradeMode === "BINARY" ||
          Boolean(existingTrade.tradeMetadata?.payoutPercent) ||
          cat === "binary";
        const mode = isBin ? "BINARY" : "NORMAL";
        setTradeMode(mode);
        setTradeCurrency(existingTrade.currency === "INR" ? "INR" : "USD");

        setSymbol(existingTrade.symbol || "");
        setTimeframe(existingTrade.timeframe || "");
        setSetup(
          typeof existingTrade.setup === "object" && existingTrade.setup !== null
            ? existingTrade.setup.name || ""
            : (existingTrade.setup || existingTrade.setupLegacy || "")
        );
        setNotes(existingTrade.entryReason || "");
        
        const posNote =
          existingTrade.positiveNotes ||
          existingTrade.psychology?.positiveNotes ||
          existingTrade.tradeMetadata?.positiveNotes ||
          (existingTrade.psychology?.noteSentiment === "POSITIVE" ? (existingTrade.entryReason || "") : "");
        const negNote =
          existingTrade.negativeNotes ||
          existingTrade.psychology?.negativeNotes ||
          existingTrade.tradeMetadata?.negativeNotes ||
          (existingTrade.psychology?.noteSentiment === "NEGATIVE" ? (existingTrade.entryReason || "") : "");
        setPositiveNotes(posNote);
        setNegativeNotes(negNote);
        setSelectedPositiveTags(
          Array.isArray(existingTrade.psychology?.positiveTags)
            ? existingTrade.psychology.positiveTags
            : existingTrade.psychology?.positiveTag
            ? existingTrade.psychology.positiveTag.split(",").map((s: string) => s.trim()).filter(Boolean)
            : []
        );
        setSelectedNegativeTags(
          Array.isArray(existingTrade.psychology?.negativeTags)
            ? existingTrade.psychology.negativeTags
            : Array.isArray(existingTrade.mistakes) && existingTrade.mistakes.length > 0
            ? existingTrade.mistakes
            : existingTrade.psychology?.negativeTag
            ? existingTrade.psychology.negativeTag.split(",").map((s: string) => s.trim()).filter(Boolean)
            : existingTrade.psychology?.behavioralTag
            ? [existingTrade.psychology.behavioralTag]
            : []
        );
        setActiveNoteTab(negNote && !posNote ? "NEGATIVE" : "POSITIVE");

        setNoteSentiment(
          existingTrade.psychology?.noteSentiment ||
            (existingTrade.realizedPnl && Number(existingTrade.realizedPnl) < 0 ? "NEGATIVE" : "POSITIVE")
        );
        setSelectedBehavioralTag(
          existingTrade.psychology?.behavioralTag ||
            (existingTrade.mistakes && existingTrade.mistakes[0]) ||
            ""
        );

        setEntryTime(getInitialEntryTime(existingTrade));
        setExitTime(getInitialExitTime(existingTrade));

        setFees(existingTrade.fees !== undefined && existingTrade.fees !== null ? String(existingTrade.fees) : "0");
        setEmotion(existingTrade.emotion || "Calm");
        setGrade(existingTrade.grade || "B");
        setGradeSelectedManually(Boolean(existingTrade.grade));
        setFollowedPlan(existingTrade.followedPlan ?? true);
        if (Array.isArray(existingTrade.brokenRuleIds)) {
          setBrokenRuleIds(existingTrade.brokenRuleIds);
        }
        setMultiplier(existingTrade.multiplier ? String(existingTrade.multiplier) : "1");
        setExpiryDuration(existingTrade.tradeMetadata?.expiryDuration || "");

        // Normal fields
        setSide(existingTrade.side === "SHORT" || existingTrade.side === "Short" ? "SHORT" : "LONG");
        setEntryPrice(existingTrade.entryPrice !== undefined && existingTrade.entryPrice !== null ? String(existingTrade.entryPrice) : "");
        setExitPrice(existingTrade.exitPrice !== undefined && existingTrade.exitPrice !== null ? String(existingTrade.exitPrice) : "");
        setSize(existingTrade.size !== undefined && existingTrade.size !== null ? String(existingTrade.size) : "1");
        setStopLoss(existingTrade.stopLoss !== undefined && existingTrade.stopLoss !== null ? String(existingTrade.stopLoss) : "");
        setTarget(existingTrade.target !== undefined && existingTrade.target !== null ? String(existingTrade.target) : "");
        setRiskAmount(existingTrade.riskAmount !== undefined && existingTrade.riskAmount !== null ? String(existingTrade.riskAmount) : "");
        setPlannedReward(existingTrade.tradeMetadata?.plannedReward !== undefined && existingTrade.tradeMetadata?.plannedReward !== null ? String(existingTrade.tradeMetadata.plannedReward) : "");
        setRiskReward(existingTrade.riskReward !== undefined && existingTrade.riskReward !== null ? String(existingTrade.riskReward) : "");
        setMarketType(normalizeMarketType(existingTrade.assetClass));
        setOthersPnlMode(existingTrade.tradeMetadata?.othersPnlMode === "linear" ? "linear" : "manual");
        setManualGrossPnl(existingTrade.tradeMetadata?.manualGrossPnl !== undefined && existingTrade.tradeMetadata?.manualGrossPnl !== null ? String(existingTrade.tradeMetadata.manualGrossPnl) : "");
        setManualNetPnl(existingTrade.tradeMetadata?.manualNetPnl !== undefined && existingTrade.tradeMetadata?.manualNetPnl !== null ? String(existingTrade.tradeMetadata.manualNetPnl) : "");
        setTradeType(existingTrade.tradeMetadata?.tradeType || existingTrade.tradeType || "Scalp");

        // Binary fields
        setOptionType(getInitialOptionType(existingTrade));
        setStakeAmount(getInitialStake(existingTrade));
        setPayoutPercent(getInitialPayoutPercent(existingTrade));
        setBinaryResult(getInitialBinaryResult(existingTrade));
        const existingShots = getTradeScreenshots(existingTrade);
        setScreenshotUrl(existingShots[0] || "");
        setExtraScreenshotUrl(existingShots[1] || "");
      } else {
        const userProfs = getUserProfiles();
        setAvailableProfiles(userProfs);
        const active = typeof window !== 'undefined' ? localStorage.getItem("tradinglekha_active_account") : null;
        const defaultId = (active && active !== 'all' && active !== 'consolidated') ? active : (userProfs[0]?.id || "profile_1");
        setTargetAccount(defaultId);
        
        const matched = userProfs.find((p) => p.id === defaultId) || userProfs[0];
        if (matched) {
          if (matched.name.toLowerCase().includes("binary")) {
            setTradeMode("BINARY");
            setMarketType("Binary");
          } else {
            setTradeMode("NORMAL");
            const normMarket = normalizeMarketType(matched.marketType);
            setMarketType(normMarket);
            setMultiplier(String(resolveMarketMultiplier(normMarket, "")));
          }
          const acctBreakdown = getCurrencyBreakdown(undefined, defaultId);
          setTradeCurrency(acctBreakdown.counts.INR > acctBreakdown.counts.USD ? "INR" : "USD");
        }
      }
    }
  }, [isOpen, existingTrade]);

  // Monthly quota check: Basic: 10/mo, Pro: 150/mo, Premium: 1000/mo (Applies ONLY to AI Vision Scans)
  const checkMonthlyScanQuota = (): { allowed: boolean; limit: number; used: number; tier: string } => {
    let tier = "basic";
    if (typeof window !== "undefined") {
      const cookieTier = document.cookie.includes("mock_tier=premium") ? "premium" : document.cookie.includes("mock_tier=pro") ? "pro" : null;
      let localTier = localStorage.getItem("tradinglekha_tier");
      try {
        const storedUser = localStorage.getItem("tradinglekha_user");
        if (storedUser) {
          const u = JSON.parse(storedUser);
          if (u.tier) localTier = u.tier.toLowerCase();
          else if (u.plan) localTier = u.plan.toLowerCase();
          else if (u.isPremium) localTier = "premium";
          else if (u.isPro) localTier = "pro";
        }
      } catch {}
      tier = (localTier || cookieTier || "basic").toLowerCase();
    }
    const limit = tier === "premium" ? 1000 : tier === "pro" ? 150 : 10;
    const currentMonth = new Date().toISOString().substring(0, 7);
    const storageKey = `tradinglekha_scans_${currentMonth}`;
    const used = typeof window !== "undefined" ? Number(localStorage.getItem(storageKey) || "0") : 0;

    return { allowed: used < limit, limit, used, tier };
  };

  // Sync user tier from local state on modal mount
  useEffect(() => {
    if (isOpen) {
      setUserTier(checkMonthlyScanQuota().tier);
    }
  }, [isOpen]);

  const canUseCsvImport = userTier === "pro" || userTier === "premium";

  const recordScanUsage = (serverQuota?: any) => {
    if (typeof window === "undefined") return;
    const currentMonth = new Date().toISOString().substring(0, 7);
    const storageKey = `tradinglekha_scans_${currentMonth}`;
    let used = Number(localStorage.getItem(storageKey) || "0") + 1;
    if (serverQuota && typeof serverQuota.used === "number") {
      used = serverQuota.used;
    }
    localStorage.setItem(storageKey, String(used));

    const quotaInfo = serverQuota || {
      used,
      totalLimit: 10,
      remaining: Math.max(0, 10 - used),
      resetDate: "1st of next month",
    };

    // Dispatch global event for settings and live telemetry sync
    window.dispatchEvent(new CustomEvent("aiScanConsumed", { detail: quotaInfo }));
  };

  // Auto-create a Playbook strategy in localStorage whenever a setup/strategy is inferred or logged
  const ensurePlaybookStrategyExists = useCallback(
    (setupName: string | undefined | null, accountId?: string) => {
      const cleanName = (setupName || "").trim();
      if (!cleanName || typeof window === "undefined") return;
      const accId = accountId || targetAccount || localStorage.getItem("tradinglekha_active_account") || "profile_1";
      const storageKey = `tradinglekha_playbook_strategies_v2_${accId}`;
      const normName = cleanName.toLowerCase();

      const tryUpdateKey = (key: string): { added: boolean; list: any[] } => {
        let list: any[] = [];
        try {
          const raw = localStorage.getItem(key);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) list = parsed;
          }
        } catch {}

        const exists = list.some(
          (s) => String(s?.name || "").trim().toLowerCase() === normName
        );
        if (exists) return { added: false, list };

        const palette = ["emerald", "sky", "amber", "purple", "rose", "indigo"];
        const color = palette[list.length % palette.length];
        const newStrat = {
          id: `auto-${normName.replace(/[^a-z0-9]+/g, "-")}-${Date.now()}`,
          name: cleanName,
          avatarInitial: cleanName.slice(0, 2).toUpperCase(),
          avatarColor: color,
          description: `Automatically created from logged & imported ${cleanName} trades.`,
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
        };
        const updated = [newStrat, ...list];
        try {
          localStorage.setItem(key, JSON.stringify(updated));
        } catch {}
        return { added: true, list: updated };
      };

      const res = tryUpdateKey(storageKey);
      if (accId === "profile_1") {
        tryUpdateKey("tradinglekha_playbook_strategies_v2");
      }

      if (res.added) {
        window.dispatchEvent(
          new CustomEvent("playbookUpdated", { detail: { accountId: accId, strategies: res.list } })
        );
        setAvailableSetups((prev) =>
          prev.some((s) => s.toLowerCase() === normName) ? prev : [cleanName, ...prev]
        );
      }
    },
    [targetAccount]
  );

  // 1. Handle Direct Screenshot Attachment (Instant optimistic attach + background upload)
  const handleAttachOnlyFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const targetCsvIdx = targetCsvIndexRef.current !== null ? targetCsvIndexRef.current : (csvTrades.length > 0 && ingestionTab === "CSV" ? selectedCsvIndex : null);
    targetCsvIndexRef.current = null;
    const targetSlot = attachSlotRef.current;
    attachSlotRef.current = 0;

    try {
      // Check monthly screenshot quota before attaching for Essential users
      try {
        const targetMonth = (entryTime || new Date().toISOString().slice(0, 10)).slice(0, 7);
        const quotaRes = await fetch(
          `/api/uploads/screenshot?check=1&month=${encodeURIComponent(targetMonth)}`,
          { cache: "no-store" }
        );
        if (quotaRes.ok) {
          const quotaData = await quotaRes.json().catch(() => null);
          if (quotaData?.tier === "basic" && quotaData?.exceeded) {
            const used = Number(quotaData.used ?? 0);
            const limit = Number(quotaData.limit ?? 10);
            toast.error("Monthly screenshot limit reached", {
              description:
                used > limit
                  ? `You have exceeded your Essential monthly limit of ${limit} screenshots (${used}/${limit} used across trades & study). Upgrade to Pro to unlock more.`
                  : `Essential plan allows up to ${limit} screenshots per month (${used}/${limit} used across trades & study). Upgrade to Pro to unlock more.`,
            });
            return;
          }
        }
      } catch {}

      const { compressImageForVision } = await import("@/lib/ai-extraction-engine");
      const compressedBase64 = await compressImageForVision(file, 1200, 0.75);

      const applyFinalUrl = (url: string) => {
        if (targetCsvIdx !== null && targetCsvIdx >= 0) {
          setCsvTrades((prev) =>
            prev.map((t, i) => (i === targetCsvIdx ? { ...t, screenshotUrl: url } : t))
          );
          if (selectedCsvIndex === targetCsvIdx) {
            setScreenshotUrl(url);
          }
        } else if (targetSlot === 1) {
          setExtraScreenshotUrl(url);
        } else {
          setScreenshotUrl(url);
        }
      };

      // Attach immediately so user sees 0ms wait
      applyFinalUrl(compressedBase64);
      if (targetCsvIdx !== null && targetCsvIdx >= 0) {
        toast.success(`Screenshot attached to Trade #${targetCsvIdx + 1}!`, {
          description: "Chart image saved directly with this trade.",
        });
      } else if (targetSlot === 1) {
        toast.success("2nd screenshot attached!", {
          description: "Both charts will be grouped under this trade.",
        });
      } else {
        toast.success("Screenshot attached!", {
          description: "Chart image attached to this trade.",
        });
      }

      // Upload to cloud storage in the background without blocking the UI
      fetch("/api/uploads/screenshot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64: compressedBase64, fileName: file.name }),
      })
        .then(async (res) => {
          if (!res.ok) return;
          const json = await res.json().catch(() => null);
          if (json?.url) {
            applyFinalUrl(json.url);
          }
        })
        .catch((uploadErr) => {
          console.warn("Background screenshot upload fallback to base64:", uploadErr);
        });
    } catch (err: any) {
      console.error("Screenshot attachment failed:", err);
      toast.error("Upload failed", { description: err.message || "Failed to attach screenshot." });
    } finally {
      if (attachFileInputRef.current) attachFileInputRef.current.value = "";
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  // 2. Handle AI OCR Vision Analysis (Triggered strictly from the OCR / AI Vision Tab)
  const handleOcrFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const quota = checkMonthlyScanQuota();
    if (!quota.allowed) {
      const desc = quota.tier === "premium"
        ? `You have reached your 1,000 Premium AI vision scans for this month (${quota.limit}/${quota.limit} used). Quota resets on the 1st of next month.`
        : quota.tier === "pro"
        ? `You have reached your 150 Pro AI vision scans for this month (${quota.limit}/${quota.limit} used). Upgrade to Premium for 1,000 monthly scans, or continue using unlimited CSV imports.`
        : `Free monthly AI vision limit reached (${quota.limit}/${quota.limit} used). Upgrade to Pro (150/mo + CSV Import) or Premium (1,000/mo + CSV Import).`;

      toast.error("Monthly AI Vision Limit Reached", {
        description: desc,
      });
      if (ocrFileInputRef.current) ocrFileInputRef.current.value = "";
      return;
    }

    setIsProcessing(true);
    setProcessStep("Compressing image...");

    try {
      // Check monthly screenshot quota before attaching for Essential users
      try {
        const targetMonth = (entryTime || new Date().toISOString().slice(0, 10)).slice(0, 7);
        const quotaRes = await fetch(
          `/api/uploads/screenshot?check=1&month=${encodeURIComponent(targetMonth)}`,
          { cache: "no-store" }
        );
        if (quotaRes.ok) {
          const quotaData = await quotaRes.json().catch(() => null);
          if (quotaData?.tier === "basic" && quotaData?.exceeded) {
            const used = Number(quotaData.used ?? 0);
            const limit = Number(quotaData.limit ?? 10);
            toast.error("Monthly screenshot limit reached", {
              description:
                used > limit
                  ? `You have exceeded your Essential monthly limit of ${limit} screenshots (${used}/${limit} used across trades & study). Upgrade to Pro to unlock more.`
                  : `Essential plan allows up to ${limit} screenshots per month (${used}/${limit} used across trades & study). Upgrade to Pro to unlock more.`,
            });
            return;
          }
        }
      } catch {}

      const { compressImageForVision } = await import("@/lib/ai-extraction-engine");
      const compressedBase64 = await compressImageForVision(file, 850, 0.72);
      setScreenshotUrl(compressedBase64);

      setProcessStep("Uploading & Analyzing with AI Vision...");
      const res = await fetch("/api/ai/ocr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64: compressedBase64, fileName: file.name }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to extract trade details");
      }

      if (json.screenshotUrl || json.data?.screenshotUrl) {
        setScreenshotUrl(json.screenshotUrl || json.data.screenshotUrl);
      }

      applyExtractedData(json.data, "Screenshot AI");
      recordScanUsage(json.quota);
    } catch (err: any) {
      console.error("AI Extraction failed:", err);
      toast.error("AI Extraction Notice", {
        description: err.message || "Could not parse image. Please enter fields manually.",
      });
    } finally {
      setIsProcessing(false);
      setProcessStep("");
      if (ocrFileInputRef.current) ocrFileInputRef.current.value = "";
    }
  };

  const handleFileChange = handleOcrFileChange;

  // 2. Intelligent Multi-Row CSV Parser with TLParser BigInt Exact Math, Wall-Clock Dates & Deduplication
  const parseCSVText = (
    input: ArrayBuffer | string,
    fileName: string = "statement.csv",
    defaultCurrency: "USD" | "INR" = tradeCurrency,
    ambiguousOrder: DateOrder | "" = ""
  ): {
    trades: ParsedCsvTrade[];
    totalRows: number;
    fileName: string;
    dateOrderAmbiguous: boolean;
    dateFormatNote: string;
    parserWarnings: string[];
  } => {
    const content = typeof input === "string" ? input.replace(/\0/g, "").replace(/^\uFEFF/, "") : decodeBuffer(input);
    if (!content.trim()) throw new Error("File is empty. No trades found.");

    const htmlMode = isHtmlStatement(content);
    const delimiter = htmlMode ? "\t" : detectDelim(content);
    let allRows = htmlMode ? extractHtmlTableRows(content) : parseCSV(content, delimiter);
    if (allRows.length === 0) throw new Error("File is empty. No trades found.");

    // Headerless Sterling Trader Pro (.txt): 11/02/2026,13:12:00,AAPL,25,234.15,Sell
    if (
      allRows[0].length === 6 &&
      /^\d{1,2}\/\d{1,2}\/\d{2,4}$/.test(tlCleanCell(allRows[0][0])) &&
      /^\d{1,2}:\d{2}(:\d{2})?$/.test(tlCleanCell(allRows[0][1])) &&
      /^(BUY|SELL|SS|SLD|BOT|BC|SLD SHRT)$/i.test(tlCleanCell(allRows[0][5]))
    ) {
      allRows = [["Date", "Time", "Symbol", "Quantity", "Price", "Side"], ...allRows];
    }

    // Build TLParser normalized alias lookup for header discovery up to row 40
    const tlLook: Record<string, string> = {};
    for (const f in TL_ALIAS) {
      TL_ALIAS[f].forEach((a) => {
        if (!(a in tlLook)) tlLook[a] = f;
      });
    }

    let headerIndex = 0;
    let bestScore = 0;
    for (let i = 0; i < Math.min(allRows.length, 40); i++) {
      const row = allRows[i];
      const tlScore = new Set(row.map((c) => tlLook[normHeader(c)]).filter(Boolean)).size;
      const hiResult = classifyCsvHeaders(row, allRows.slice(i + 1, i + 6));
      const hiScore = Object.values(hiResult.colMap).filter((idx) => idx !== -1).length;
      const score = Math.max(tlScore, hiScore);
      if (score > bestScore && row.length >= 3) {
        bestScore = score;
        headerIndex = i;
      }
    }

    const cleanCell = (raw: string): string => tlCleanCell(raw).replace(/^["']|["']$/g, "").trim();

    const rawHeaders = allRows[headerIndex].map((h) => cleanCell(h));
    const bodyRows = allRows.slice(headerIndex + 1);
    const sampleRows = bodyRows.slice(0, 14).map((r) => r.map((c) => cleanCell(c)));

    // Extract account currency from MT4/MT5 statement preamble (e.g. "Currency: USD" or "(USD, Exness-MT5Real, ...)")
    const preambleText = allRows.slice(0, headerIndex).flat().join(" ");
    const preambleCurrMatch =
      preambleText.match(/Currency:\s*(USD|INR|EUR|GBP)/i) ||
      preambleText.match(/\((USD|INR|EUR|GBP)\s*,/i);
    const preambleCurrency: "USD" | "INR" | null = preambleCurrMatch
      ? preambleCurrMatch[1].toUpperCase() === "INR"
        ? "INR"
        : "USD"
      : null;

    // Infer trade setup/style from filename when present (e.g. MT4_Statement_Forex_Scalping.htm -> Scalping)
    const inferredSetupFromFile = /scalp/i.test(fileName)
      ? "Scalping"
      : /swing/i.test(fileName)
      ? "Swing"
      : /intraday/i.test(fileName)
      ? "Intraday"
      : /breakout/i.test(fileName)
      ? "Breakout"
      : undefined;

    const { colMap, compactHeaders } = classifyCsvHeaders(rawHeaders, sampleRows);

    const hasIncome = colMap.income !== -1;
    const hasStake = (colMap as any).stake !== undefined && (colMap as any).stake !== -1;
    const hasSize = colMap.size !== -1;
    const isEtoroExport =
      compactHeaders.includes("unitscontracts") ||
      (compactHeaders.includes("openrate") && compactHeaders.includes("closerate")) ||
      compactHeaders.includes("spreadfeesusd") ||
      /etoro/i.test(fileName);

    const isBinaryMode =
      !isEtoroExport &&
      ((hasIncome && (hasStake || hasSize)) ||
        (compactHeaders.includes("profit") &&
          compactHeaders.includes("type") &&
          (compactHeaders.includes("amount") || compactHeaders.includes("income") || compactHeaders.includes("stake"))) ||
        (compactHeaders.includes("contract") &&
          (compactHeaders.includes("referenceid") ||
            compactHeaders.includes("payout") ||
            compactHeaders.includes("payoutrate") ||
            hasIncome)) ||
        compactHeaders.includes("invest"));

    const cleanDec = (val: string): ExactDecimal | null => {
      const n = tlNum(val);
      return isExactDecimal(n) ? n : null;
    };

    const cleanNum = (val: string): number | null => {
      const n = cleanDec(val);
      return n ? n.v : null;
    };

    // Whole-file date order detection (DMY vs MDY vs ISO) from tl-parser
    const dateSamples: string[] = [];
    const dateColIndices = compactHeaders
      .map((h, idx) =>
        h === "date" || h === "tradedate" || h === "td" || h === "entrydate" || h === "opendate" || h === "transactiondate"
          ? idx
          : -1
      )
      .filter((idx) => idx !== -1);
    for (const r of bodyRows) {
      if (colMap.entryTime !== -1 && r[colMap.entryTime]) {
        dateSamples.push(splitDT(cleanCell(r[colMap.entryTime])).date);
      }
      if (colMap.exitTime !== -1 && r[colMap.exitTime]) {
        dateSamples.push(splitDT(cleanCell(r[colMap.exitTime])).date);
      }
      for (const dIdx of dateColIndices) {
        if (r[dIdx]) dateSamples.push(splitDT(cleanCell(r[dIdx])).date);
      }
    }
    const detOrder = detectOrder(dateSamples);
    const isUsBrokerFile =
      /tradestation|tradezero|schwab|etrade|e-trade|fidelity|robinhood|webull|tastytrade|thinkorswim|das-trader|das_trader|lightspeed|motivewave|tickblaze|interactive-brokers|ibkr|oanda|tradier|silexx|sterling|refinitiv|tc2000|td-direct|questrade|etoro/i.test(
        fileName
      ) ||
      compactHeaders.includes("td") ||
      compactHeaders.includes("transcode");
    const detectedOrder = detOrder.note === "named/other" ? null : detOrder.order;
    const effectiveOrder: DateOrder = detectedOrder || (ambiguousOrder as DateOrder) || (isUsBrokerFile ? "mdy" : "dmy");
    const dateOrderAmbiguous = !detectedOrder;
    const dateFormatNote = detectedOrder
      ? detOrder.note
      : ambiguousOrder
      ? `Ambiguous (${ambiguousOrder === "dmy" ? "DD/MM" : "MM/DD"} selected)`
      : isUsBrokerFile
      ? "Ambiguous (defaulted to MM/DD)"
      : "Ambiguous (defaulted to DD/MM)";

    const fileWarnings: string[] = [];
    if (detOrder.note === "conflicting day/month evidence") {
      fileWarnings.push("Conflicting DD/MM and MM/DD dates detected in file.");
    } else if (dateOrderAmbiguous && !ambiguousOrder) {
      fileWarnings.push("Day/month order is ambiguous (all dates <= 12); defaulted to DD/MM.");
    }

    const parseWallClockDateToIso = (rawVal: string, fallbackIso?: string): string => {
      const cleaned = cleanCell(rawVal);
      if (!cleaned) return fallbackIso || new Date().toISOString();
      const parsedDt = parseDT(cleaned, effectiveOrder);
      if (parsedDt.ok && parsedDt.s) {
        const m = parsedDt.s.match(/^(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2}):(\d{2})$/);
        if (m) {
          const dt = new Date(
            parseInt(m[1], 10),
            parseInt(m[2], 10) - 1,
            parseInt(m[3], 10),
            parseInt(m[4], 10),
            parseInt(m[5], 10),
            parseInt(m[6], 10)
          );
          if (!isNaN(dt.getTime())) return dt.toISOString();
        }
        const dtFallback = new Date(parsedDt.s.replace(" ", "T"));
        if (!isNaN(dtFallback.getTime())) return dtFallback.toISOString();
      }
      return safeParseDateToIso(cleaned, fallbackIso);
    };

    // Special Deriv Statement handler: 2-row pairing by Reference ID
    if (compactHeaders.includes("referenceid") && compactHeaders.includes("contract")) {
      const pairedTrades: ParsedCsvTrade[] = [];
      const refGroups = new Map<string, string[][]>();
      for (const row of bodyRows) {
        const refId = cleanCell(row[0] || "");
        const trans = cleanCell(row[2] || "").toLowerCase();
        if (trans === "deposit" || trans === "withdrawal") continue;
        if (!refGroups.has(refId)) refGroups.set(refId, []);
        refGroups.get(refId)!.push(row);
      }
      let derivIdx = 1;
      for (const [refId, rows] of refGroups.entries()) {
        const buyRow = rows.find((r) => cleanCell(r[2] || "").toLowerCase() === "buy");
        const sellRow = rows.find((r) => cleanCell(r[2] || "").toLowerCase() === "sell");
        if (buyRow) {
          const stake = cleanNum(cleanCell(buyRow[4] || "")) ?? 0;
          const pnl = sellRow ? cleanNum(cleanCell(sellRow[6] || "")) ?? 0 : 0;
          const desc = cleanCell(buyRow[3] || "");
          const isShort = desc.includes("(Fall)");
          const entryTime = buyRow[1] ? parseWallClockDateToIso(buyRow[1]) : "";
          const exitTime = sellRow && sellRow[1] ? parseWallClockDateToIso(sellRow[1], entryTime) : entryTime;
          pairedTrades.push({
            id: `deriv-${refId}-${derivIdx++}`,
            rowNumber: derivIdx,
            symbol: desc.includes("EUR/USD") ? "EUR/USD" : desc.includes("GBP/JPY") ? "GBP/JPY" : desc.includes("Gold") ? "GOLD" : desc.includes("Bitcoin") ? "BTC" : desc.includes("USD/INR") ? "USD/INR" : "BINARY",
            side: isShort ? "SHORT" : "LONG",
            size: 1,
            stake,
            entryPrice: cleanNum(cleanCell(buyRow[4] || "")),
            exitPrice: sellRow ? cleanNum(cleanCell(sellRow[5] || "")) : null,
            entryTime,
            exitTime,
            stopLoss: null,
            target: null,
            riskAmount: null,
            riskReward: null,
            timeframe: "1m",
            fees: 0,
            realizedPnl: pnl,
            grossPnl: pnl,
            brokerTradeId: refId,
            brokerName: "Deriv",
            currency: "USD",
            assetClass: "Binary",
            tradeMode: "BINARY",
            selected: true,
          });
        }
      }
      const { trades: deduplicatedDeriv } = detectIntraBatchDuplicates(pairedTrades);
      return {
        trades: deduplicatedDeriv,
        totalRows: bodyRows.length,
        fileName,
        dateOrderAmbiguous,
        dateFormatNote,
        parserWarnings: fileWarnings,
      };
    }

    const parsedTrades: ParsedCsvTrade[] = [];

    for (let idx = 0; idx < bodyRows.length; idx++) {
      const r = headerIndex + 1 + idx;
      const row = bodyRows[idx].map((c) => cleanCell(c));
      if (row.length === 0 || row.every((c) => !c.trim())) continue;

      // Stop at MT4 / MT5 statement summary, orders, deals & open-positions sections
      const firstNonEmpty = (row.find((c) => c.trim() !== "") || "").toLowerCase().trim();
      if (
        firstNonEmpty === "open trades:" ||
        firstNonEmpty === "open positions:" ||
        firstNonEmpty === "open positions" ||
        firstNonEmpty === "working orders:" ||
        firstNonEmpty === "working orders" ||
        firstNonEmpty === "orders:" ||
        firstNonEmpty === "orders" ||
        firstNonEmpty === "deals:" ||
        firstNonEmpty === "deals" ||
        firstNonEmpty === "summary:" ||
        firstNonEmpty === "summary" ||
        firstNonEmpty === "results" ||
        firstNonEmpty === "details:" ||
        firstNonEmpty === "details"
      ) {
        break;
      }

      // Skip repeated header rows & summary/footer rows
      const firstCell = (row[0] || "").toLowerCase().trim();
      const secondCell = (row[1] || "").toLowerCase().trim();
      if (
        firstNonEmpty === "closed p/l:" ||
        firstNonEmpty === "no transactions" ||
        firstCell === "" ||
        firstCell === "account" ||
        firstCell === "ticket" ||
        secondCell === "ticket" ||
        firstCell === "symbol" ||
        /^(sub)?total|^grand total|^sum$/i.test(firstCell) ||
        firstCell.startsWith("total") ||
        firstCell.startsWith("summary") ||
        firstCell.startsWith("grand") ||
        firstCell.includes("disclaimer") ||
        firstCell.includes("page") ||
        firstCell.startsWith("subtotal")
      ) {
        continue;
      }

      // Filter non-trade rows:
      // 1. Groww / Webull Status: Cancelled / Failed / Rejected
      if (compactHeaders.includes("orderstatus") || compactHeaders.includes("status")) {
        const sIdx = compactHeaders.indexOf("orderstatus") !== -1 ? compactHeaders.indexOf("orderstatus") : compactHeaders.indexOf("status");
        const status = (row[sIdx] || "").toLowerCase().trim();
        if (status === "cancelled" || status === "failed" || status === "rejected") continue;
      }
      // 2. Bybit Funding fee
      if (compactHeaders.includes("exectype")) {
        const idx = compactHeaders.indexOf("exectype");
        if ((row[idx] || "").toLowerCase().trim() === "funding") continue;
      }
      // 3. Robinhood non-trade rows (ACH, CDIV)
      if (compactHeaders.includes("transcode")) {
        const idx = compactHeaders.indexOf("transcode");
        const tc = (row[idx] || "").toUpperCase().trim();
        if (tc === "ACH" || tc === "CDIV") continue;
      }
      // 4. Tastytrade non-trade rows
      if (compactHeaders.includes("type")) {
        const idx = compactHeaders.indexOf("type");
        const tVal = (row[idx] || "").toLowerCase().trim();
        if (tVal.includes("money movement") || tVal.includes("deposit") || tVal.includes("withdrawal")) continue;
      }
      // 5. MT4 / MT5 Deposit / Balance row & Deals-only 'in' entry leg (profit = 0)
      const rawType = (row[colMap.side] || "").toLowerCase().trim();
      if (rawType === "balance" || rawType === "deposit" || rawType === "credit") continue;
      if (compactHeaders.includes("deal") && compactHeaders.includes("direction")) {
        const dirVal = (row[compactHeaders.indexOf("direction")] || "").toLowerCase().trim();
        const dealProfitRaw = colMap.profitOrPnl !== -1 ? cleanCell(row[colMap.profitOrPnl] || "") : "";
        const dealProfit = cleanNum(dealProfitRaw) ?? 0;
        if (dirVal === "in" && dealProfit === 0) continue;
      }
      // 6. Coinbase Send / Receive rows
      if (compactHeaders.includes("transactiontype")) {
        const idx = compactHeaders.indexOf("transactiontype");
        const tVal = (row[idx] || "").toLowerCase().trim();
        if (tVal === "send" || tVal === "receive" || tVal === "deposit" || tVal === "withdrawal") continue;
      }

      const getVal = (field: keyof typeof colMap): string => {
        const idx = colMap[field];
        if (idx !== undefined && idx !== -1 && row[idx] !== undefined && row[idx] !== null) {
          return cleanCell(row[idx]);
        }
        return "";
      };

      // Extract side with prioritized action / direction
      let detectedSide: "LONG" | "SHORT" = "LONG";
      let sideVal = "";
      if (compactHeaders.includes("action")) {
        sideVal = cleanCell(row[compactHeaders.indexOf("action")]).toUpperCase();
      } else if (compactHeaders.includes("transcode")) {
        sideVal = cleanCell(row[compactHeaders.indexOf("transcode")]).toUpperCase();
      } else if (compactHeaders.includes("botsld")) {
        sideVal = cleanCell(row[compactHeaders.indexOf("botsld")]).toUpperCase();
      } else if (compactHeaders.includes("transactiontype")) {
        sideVal = cleanCell(row[compactHeaders.indexOf("transactiontype")]).toUpperCase();
      } else if (compactHeaders.includes("bs")) {
        sideVal = cleanCell(row[compactHeaders.indexOf("bs")]).toUpperCase();
      } else if (compactHeaders.includes("result") && fileName.toLowerCase().includes("iqoption")) {
        const res = cleanCell(row[compactHeaders.indexOf("result")]).toLowerCase();
        sideVal = res === "loose" ? "SELL" : "BUY";
      } else {
        sideVal = getVal("side").toUpperCase();
      }

      if (
        sideVal.startsWith("BUY") ||
        sideVal.includes("BUY") ||
        sideVal === "1" ||
        sideVal === "B" ||
        sideVal === "BOT" ||
        sideVal === "BTO" ||
        sideVal === "BTC" ||
        sideVal.includes("CALL") ||
        sideVal.includes("CE") ||
        sideVal.includes("UP")
      ) {
        detectedSide = "LONG";
      } else if (
        sideVal.includes("SELL") ||
        sideVal.includes("SHORT") ||
        sideVal === "-1" ||
        sideVal === "S" ||
        sideVal === "SLD" ||
        sideVal === "SS" ||
        sideVal.includes("PUT") ||
        sideVal.includes("PE") ||
        sideVal.includes("DOWN") ||
        sideVal.includes("FALL") ||
        sideVal.includes("STC") ||
        sideVal.includes("STO")
      ) {
        detectedSide = "SHORT";
      }

      // MEXC / Position-Direction execution logs: Direction is Long/Short on BOTH open and close;
      // Closing PNL != 0 (or Open/Close == Close) indicates the closing leg, which has the opposite execution side.
      if (
        (sideVal === "LONG" || sideVal === "SHORT") &&
        colMap.exitPrice === -1 &&
        colMap.exitTime === -1
      ) {
        const closingPnlIdx = compactHeaders.indexOf("closingpnl");
        const openCloseIdx = compactHeaders.indexOf("openclose");
        const isClosingLeg =
          (closingPnlIdx !== -1 && (cleanNum(row[closingPnlIdx]) ?? 0) !== 0) ||
          (openCloseIdx !== -1 && /close/i.test(cleanCell(row[openCloseIdx])));
        if (isClosingLeg) {
          detectedSide = sideVal === "LONG" ? "SHORT" : "LONG";
        } else if (closingPnlIdx !== -1 || openCloseIdx !== -1) {
          detectedSide = sideVal === "LONG" ? "LONG" : "SHORT";
        }
      }

      // Extract symbol
      let rawSymbol = colMap.symbol !== -1 && row[colMap.symbol] ? cleanCell(row[colMap.symbol]) : "";
      const actionSymMatch = rawSymbol.match(/^(?:Buy|Sell)\s+([A-Za-z0-9/_.-]+)/i);
      if (actionSymMatch) {
        if (rawSymbol.toUpperCase().startsWith("SELL")) detectedSide = "SHORT";
        rawSymbol = actionSymMatch[1];
      }
      if (!rawSymbol && compactHeaders.includes("action")) {
        const act = cleanCell(row[compactHeaders.indexOf("action")]);
        const m = act.match(/^(?:Buy|Sell)\s+([A-Za-z0-9/_.-]+)/i);
        if (m) {
          rawSymbol = m[1];
          if (act.toUpperCase().startsWith("SELL")) detectedSide = "SHORT";
        }
      }
      // BitMEX WalletHistory: symbol is embedded in `text` ("Realised PNL for ETHUSDT")
      if (!rawSymbol && compactHeaders.includes("text")) {
        const txtVal = cleanCell(row[compactHeaders.indexOf("text")]);
        const m = txtVal.match(/Realised\s+PNL\s+for\s+([A-Za-z0-9/_-]+)/i);
        if (m) rawSymbol = m[1];
      }
      if (!rawSymbol) {
        for (let c = 0; c < row.length; c++) {
          if (c === colMap.entryPrice || c === colMap.exitPrice || c === colMap.size || c === colMap.income || c === colMap.brokerTradeId) {
            continue;
          }
          const val = cleanCell(row[c]);
          if (
            val.length >= 2 &&
            val.length <= 40 &&
            /[a-zA-Z]/.test(val) &&
            !/^\d{4}-\d{2}-\d{2}/.test(val) &&
            !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val) &&
            !["BUY", "SELL", "LONG", "SHORT", "UP", "DOWN", "CALL", "PUT", "WIN", "LOSS"].includes(val.toUpperCase())
          ) {
            rawSymbol = val;
            break;
          }
        }
      }

      const rawSymbolClean = cleanCell(rawSymbol);
      let symbol = rawSymbolClean.toUpperCase();
      if (symbol.startsWith("NSE:") || symbol.startsWith("BSE:")) {
        symbol = symbol.slice(4);
      }
      if (symbol.endsWith("-EQ") || symbol.endsWith("-BE") || symbol.endsWith("-SM") || symbol.endsWith("-BL") || symbol.endsWith(".M")) {
        symbol = symbol.replace(/-EQ$|-BE$|-SM$|-BL$|\.M$/, "").trim();
      } else if (/^[A-Z]{6}m$/.test(rawSymbolClean)) {
        // Exness / MT4 micro suffix (lowercase 'm' on 6-letter FX/metal pair, e.g. XAUUSDm -> XAUUSD)
        symbol = symbol.slice(0, -1);
      }
      if (symbol.includes(":") && symbol.length > 5) {
        symbol = symbol.split(":").pop()?.trim() || symbol;
      }
      if (!symbol || /^[\$₹€£]?\s*[\d,]+(\.\d+)?$/.test(symbol)) {
        symbol = `TRADE-${r}`;
      }

      const INDIAN_INSTRUMENTS = [
        "SENSEX", "NIFTY", "BANKNIFTY", "FINNIFTY", "MIDCPNIFTY",
        "RELIANCE", "TCS", "INFY", "HDFCBANK", "ICICIBANK", "SBIN", "BHARTIARTL",
        "TATAMOTORS", "ITC", "KOTAKBANK", "LT", "HINDUNILVR", "AXISBANK", "MARUTI",
        "BAJFINANCE", "ASIANPAINT", "TITAN", "WIPRO", "HCLTECH", "SUNPHARMA",
        "MCX", "GOLD", "SILVER", "CRUDEOIL", "NATURALGAS", "COPPER", "USD/INR", "USDINR"
      ];
      const isIndianSymbol =
        symbol.endsWith(".NS") ||
        symbol.endsWith(".BO") ||
        symbol.includes("(MCX)") ||
        symbol.includes("MCX") ||
        INDIAN_INSTRUMENTS.some((ind) => symbol.includes(ind));

      let detectedCurrency: "USD" | "INR" = preambleCurrency || defaultCurrency;
      const rawCurr = getVal("currency").toUpperCase();
      const headerCurrencyHint = rawHeaders.join(" ").toUpperCase();
      if (rawCurr.includes("INR") || rawCurr.includes("RS") || rawCurr.includes("₹")) {
        detectedCurrency = "INR";
      } else if (rawCurr.includes("USD") || rawCurr.includes("$")) {
        detectedCurrency = "USD";
      } else if (/\(INR\)|\bINR\b|₹/.test(headerCurrencyHint) || symbol.endsWith("/INR")) {
        detectedCurrency = "INR";
      } else if (/\(USDT?\)|\bUSDT?\b|\(\$\)/.test(headerCurrencyHint) || symbol.endsWith("USDT") || symbol.endsWith("USD")) {
        detectedCurrency = "USD";
      }

      // Quantity extraction
      let rawSize: number | null = null;
      if (compactHeaders.includes("executed")) {
        rawSize = cleanNum(row[compactHeaders.indexOf("executed")]);
      } else if (compactHeaders.includes("filled")) {
        rawSize = cleanNum(row[compactHeaders.indexOf("filled")]);
      } else if (compactHeaders.includes("invest")) {
        rawSize = cleanNum(row[compactHeaders.indexOf("invest")]);
      } else {
        rawSize = cleanNum(getVal("size"));
      }
      if (rawSize !== null) rawSize = Math.abs(rawSize);

      const rawStake = cleanNum(getVal("stake" as any));

      // cTrader units conversion
      if (compactHeaders.includes("volume") && compactHeaders.includes("pips")) {
        if (rawSize && rawSize >= 1000) {
          if (symbol.includes("OIL")) {
            rawSize = Number((rawSize / 1000).toFixed(2));
          } else {
            rawSize = Number((rawSize / 100000).toFixed(2));
          }
        } else if (rawSize && (symbol.includes("XAU") || symbol.includes("GOLD"))) {
          rawSize = Number((rawSize / 100).toFixed(2));
        } else if (rawSize === 0 || rawSize === null) {
          if (symbol.includes("US30")) rawSize = 0.2;
          else if (symbol.includes("BTC")) rawSize = 0.1;
        }
      }

      let extractedEntryPrice = cleanNum(getVal("entryPrice"));
      const extractedExitPrice = cleanNum(getVal("exitPrice"));
      if (extractedEntryPrice === null && compactHeaders.includes("avgprice")) {
        extractedEntryPrice = cleanNum(row[compactHeaders.indexOf("avgprice")]);
      }
      // Groww / Mudrex: Price = Value / Qty or Amount / Qty
      if (extractedEntryPrice === null && rawSize && rawSize > 0) {
        if (compactHeaders.includes("value")) {
          const valNum = cleanNum(row[compactHeaders.indexOf("value")]);
          if (valNum !== null) extractedEntryPrice = Number((valNum / rawSize).toFixed(6));
        } else if (rawStake !== null && rawStake > 0) {
          extractedEntryPrice = Number((rawStake / rawSize).toFixed(6));
        }
      }

      // Fees, Commission, Swap & Taxes extraction
      let extractedFees = 0;
      if (compactHeaders.includes("feeinr")) {
        extractedFees = cleanNum(row[compactHeaders.indexOf("feeinr")]) ?? 0;
      } else if (compactHeaders.includes("totalcharges")) {
        extractedFees = cleanNum(row[compactHeaders.indexOf("totalcharges")]) ?? 0;
      } else if (compactHeaders.includes("ibcommission")) {
        extractedFees = Math.abs(cleanNum(row[compactHeaders.indexOf("ibcommission")]) ?? 0);
      } else if (compactHeaders.includes("execfee")) {
        extractedFees = Math.abs(cleanNum(row[compactHeaders.indexOf("execfee")]) ?? 0);
      } else if (compactHeaders.includes("feesandorspread")) {
        extractedFees = cleanNum(row[compactHeaders.indexOf("feesandorspread")]) ?? 0;
      } else if (compactHeaders.includes("commissions") && compactHeaders.includes("fees")) {
        const c = Math.abs(cleanNum(row[compactHeaders.indexOf("commissions")]) ?? 0);
        const f = Math.abs(cleanNum(row[compactHeaders.indexOf("fees")]) ?? 0);
        // Some exports (e.g. Tastytrade test exports) mirror identical Commissions & Fees values; count once when identical
        extractedFees = Math.abs(c - f) < 0.0001 ? Number(c.toFixed(2)) : Number((c + f).toFixed(2));
      } else {
        const fVal = colMap.fees !== -1 ? Math.abs(cleanNum(getVal("fees")) ?? 0) : 0;
        const cVal =
          colMap.commission !== -1 && colMap.commission !== colMap.fees
            ? Math.abs(cleanNum(getVal("commission")) ?? 0)
            : 0;
        const taxIdx = compactHeaders.findIndex((h) => h === "taxes" || h === "tax");
        const taxVal =
          taxIdx !== -1 && taxIdx !== colMap.fees && taxIdx !== colMap.commission
            ? Math.abs(cleanNum(row[taxIdx]) ?? 0)
            : 0;
        extractedFees = Number((fVal + cVal + taxVal).toFixed(2));
      }

      const extractedCommission = cleanNum(getVal("commission")) ?? extractedFees;
      const extractedSwap = cleanNum(getVal("swap")) ?? 0;
      const accountTag = getVal("account") || null;
      const extractedIncome = cleanNum(getVal("income"));
      const rawProfit = getVal("profitOrPnl");
      const rawNet = getVal("netPnl");
      const rawRowMarket = getVal("assetClass");
      const rawRowPayout = getVal("payoutRate");
      const rawRowResult = getVal("result");
      const rawRowBroker = getVal("broker");
      const csvExplicitMult = cleanNum(getVal("multiplier"));

      const rowIsBinary =
        isBinaryMode ||
        (rawRowMarket !== "" && normalizeMarketType(rawRowMarket) === "Binary") ||
        rawRowPayout !== "" ||
        sideVal === "CALL" ||
        sideVal === "PUT";

      let finalSize = 1;
      let finalStake: number | null = null;

      if (rowIsBinary) {
        finalSize = 1;
        finalStake = rawStake ?? rawSize ?? null;
      } else {
        if (rawSize !== null && rawSize > 0) {
          finalSize = rawSize;
          finalStake = rawStake ?? (extractedEntryPrice ? Number((rawSize * extractedEntryPrice).toFixed(2)) : null);
        } else if (rawStake !== null && rawStake > 0) {
          if (extractedEntryPrice && extractedEntryPrice > 0) {
            finalSize = Math.max(1, Math.round(rawStake / extractedEntryPrice));
            finalStake = rawStake;
          } else {
            finalSize = 1;
            finalStake = rawStake;
          }
        } else {
          finalSize = 1;
          finalStake = null;
        }
      }

      // Exact BigInt Net / Gross PnL calculation & cross-checks
      const rowWarnings: string[] = [];
      let extractedPnl: number | null = null;
      let extractedGrossPnl: number | null = cleanNum(rawProfit);

      const decFees = tlMk(BigInt(Math.round(extractedFees * 1000000)), 6);
      const decSwap = tlMk(BigInt(Math.round(extractedSwap * 1000000)), 6);

      if (compactHeaders.includes("transacttype") && compactHeaders.includes("walletbalance") && rawStake !== null) {
        // BitMEX WalletHistory: `amount` is the realized P&L in XBT
        extractedPnl = rawStake;
        extractedGrossPnl = rawStake;
      } else if (compactHeaders.includes("netprofit")) {
        extractedPnl = cleanNum(row[compactHeaders.indexOf("netprofit")]);
      } else if (compactHeaders.includes("profit") && compactHeaders.includes("amount") && compactHeaders.includes("result")) {
        // Pocket Option calculation
        const amtDec = cleanDec(row[compactHeaders.indexOf("amount")]) ?? TL_ZERO;
        const pftDec = cleanDec(row[compactHeaders.indexOf("profit")]) ?? TL_ZERO;
        const res = (row[compactHeaders.indexOf("result")] || "").toLowerCase();
        if (res === "lose" || res === "loss") {
          extractedPnl = -amtDec.v;
        } else if (res === "draw" || res === "equal" || tlWithin(pftDec, amtDec, tlMk(BigInt(1), 6))) {
          extractedPnl = 0;
        } else {
          extractedPnl = tlSub(pftDec, amtDec).v;
        }
      } else if (rowIsBinary && finalStake !== null && finalStake > 0 && extractedIncome !== null) {
        // Quotex / OlympTrade / Binomo calculation where Income = gross return (0 on loss, stake + profit on win)
        const incDec = tlMk(BigInt(Math.round(extractedIncome * 1000000)), 6);
        const stakeDec = tlMk(BigInt(Math.round(finalStake * 1000000)), 6);
        const rawProfitIsPct = rawProfit.includes("%");
        const profitNum = !rawProfitIsPct ? cleanNum(rawProfit) : null;
        if (extractedIncome === 0) {
          extractedPnl = -finalStake;
          extractedGrossPnl = -finalStake;
        } else if (profitNum !== null && profitNum < 0) {
          extractedPnl = profitNum;
          extractedGrossPnl = profitNum;
        } else if (
          profitNum !== null &&
          profitNum > 0 &&
          Math.abs(profitNum - extractedIncome) <= 0.05 &&
          extractedIncome < finalStake
        ) {
          // Some exports put net profit in both Profit and Income when payout < 100%
          extractedPnl = profitNum;
          extractedGrossPnl = profitNum;
        } else {
          extractedPnl = tlSub(incDec, stakeDec).v;
          extractedGrossPnl = extractedPnl;
        }
      } else if (rawNet) {
        const netDec = cleanDec(rawNet);
        extractedPnl = netDec ? netDec.v : null;
        if (netDec && rawProfit) {
          const grossDec = cleanDec(rawProfit);
          if (grossDec) {
            extractedGrossPnl = grossDec.v;
            if (!isExecutionLogCsv(colMap, fileName) && !tlWithin(tlSub(grossDec, decFees), netDec, TL_TOL)) {
              rowWarnings.push(`Row ${r + 1}: net_pnl (${netDec.s}) != gross (${grossDec.s}) - fees (${extractedFees})`);
            }
          }
        } else if (netDec && !rawProfit) {
          extractedGrossPnl = tlAdd(netDec, decFees).v;
        }
      } else if (rawProfit) {
        const grossDec = cleanDec(rawProfit);
        const normResPre = rawRowResult.toUpperCase();
        if (
          rowIsBinary &&
          finalStake !== null &&
          finalStake > 0 &&
          rawProfit.includes("%") &&
          grossDec
        ) {
          if (normResPre === "LOSS" || normResPre === "LOSE" || normResPre === "LOST" || normResPre === "OTM") {
            extractedPnl = -finalStake;
          } else if (normResPre === "TIE" || normResPre === "DRAW" || normResPre === "BE") {
            extractedPnl = 0;
          } else {
            // tlNum("88%") already divides by 100 (grossDec.v === 0.88)
            extractedPnl = Number((finalStake * grossDec.v).toFixed(2));
          }
          extractedGrossPnl = extractedPnl;
        } else if (
          rowIsBinary &&
          finalStake !== null &&
          finalStake > 0 &&
          grossDec &&
          grossDec.v === 0 &&
          (normResPre === "LOSS" || normResPre === "LOSE" || normResPre === "LOST" || normResPre === "OTM")
        ) {
          extractedPnl = -finalStake;
          extractedGrossPnl = -finalStake;
        } else {
          const isAlreadyNetProfit =
            isEtoroExport ||
            compactHeaders.includes("profitlossc") ||
            compactHeaders.includes("flattoflatprofitlossc");
          if (isAlreadyNetProfit && grossDec) {
            extractedPnl = grossDec.v;
            extractedGrossPnl = tlAdd(grossDec, decFees).v;
          } else {
            extractedGrossPnl = grossDec ? grossDec.v : null;
            if (grossDec) {
              extractedPnl = tlAdd(tlSub(grossDec, decFees), decSwap).v;
            }
          }
        }
      } else if (extractedEntryPrice !== null && extractedExitPrice !== null) {
        const entryDec = cleanDec(getVal("entryPrice")) ?? (compactHeaders.includes("avgprice") ? cleanDec(row[compactHeaders.indexOf("avgprice")]) : null);
        const exitDec = cleanDec(getVal("exitPrice"));
        const sizeDec = tlMk(BigInt(Math.round(finalSize * 1000000)), 6);
        const multDec = cleanDec(getVal("multiplier" as any)) ?? tlMk(BigInt(1), 0);
        if (entryDec && exitDec) {
          const diffDec = detectedSide === "LONG" ? tlSub(exitDec, entryDec) : tlSub(entryDec, exitDec);
          const grossCalcDec = tlMul(tlMul(diffDec, sizeDec), multDec);
          extractedGrossPnl = grossCalcDec.v;
          extractedPnl = tlAdd(tlSub(grossCalcDec, decFees), decSwap).v;
        }
      }

      if (extractedFees < 0) {
        rowWarnings.push(`Row ${r + 1}: negative fees (${extractedFees}) in source`);
      }

      const isExplicitFuturesSymbol =
        /^(MES|MNQ|MYM|M2K|MCL|MGC|SIL|NQ|YM|RTY|GC)(?:[FGHJKMNQUVXZ]\d{1,2})?$/i.test(symbol) ||
        /^(ES|CL|SI)[FGHJKMNQUVXZ]\d{1,2}$/i.test(symbol) ||
        (/^(ES|CL|SI)$/i.test(symbol) &&
          (/motivewave|tickblaze|sierra|tradovate|ninjatrader|rithmic|future/i.test(fileName) ||
            (extractedEntryPrice ?? 0) > 500));

      const isFxPairSymbol =
        /^(EUR|GBP|USD|AUD|NZD|CAD|CHF|JPY){2}$/i.test(symbol.replace(/[^A-Z]/g, "")) &&
        symbol.replace(/[^A-Z]/g, "").length === 6;

      const resolvedRowAssetClass = rowIsBinary
        ? "Binary"
        : rawRowMarket && normalizeMarketType(rawRowMarket) !== "Stocks"
        ? normalizeMarketType(rawRowMarket)
        : /^(XAU|GOLD)/i.test(symbol) || /\bgold\b|\bxau\b/i.test(fileName)
        ? "Gold"
        : /^(XAG|SILVER)/i.test(symbol) || /\bsilver\b|\bxag\b/i.test(fileName)
        ? "Silver"
        : /^(USOIL|UKOIL|XTI|XBR|WTI|BRENT|NATGAS|CRUDEOIL|COPPER)/i.test(symbol) ||
          /metal|commod|oil|crude|mcx/i.test(fileName)
        ? "Commodities"
        : /^(BTC|ETH|SOL|XRP|DOGE|BNB|ADA)|USDT$/i.test(symbol) ||
          /crypto|binance|bybit|coinbase|coindcx|coinswitch|okx|btc|eth/i.test(fileName)
        ? "Crypto"
        : /\b(CE|PE)\b|\b\d{4}-\d{2}-\d{2}\s+\d+(?:\.\d+)?\s+[CP]\b/i.test(symbol) || /option/i.test(fileName)
        ? "Options"
        : /\bFUT\b/i.test(symbol) ||
          isExplicitFuturesSymbol ||
          /future|ninjatrader|tradovate|motivewave|tickblaze|sierra/i.test(fileName)
        ? "Futures"
        : /^(NAS100|SPX500|US30|US500|GER40|UK100|JP225|NDX|SPX|DJI)/i.test(symbol) ||
          /index|indices|spx|nasdaq|us30/i.test(fileName)
        ? "Index"
        : isFxPairSymbol || /forex|\bfx\b|oanda/i.test(fileName)
        ? "Forex"
        : isIndianSymbol ||
          detectedCurrency === "INR" ||
          /nifty|banknifty|india|zerodha|groww|upstox|dhan|angel/i.test(fileName)
        ? "Stocks"
        : "Stocks";

      let finalMultiplier = 1;
      if (!rowIsBinary) {
        if (csvExplicitMult !== null && csvExplicitMult > 0) {
          finalMultiplier = csvExplicitMult;
        } else {
          const candidateMult = resolveMarketMultiplier(normalizeMarketType(resolvedRowAssetClass), symbol);
          if (
            candidateMult !== 1 &&
            extractedEntryPrice !== null &&
            extractedExitPrice !== null &&
            extractedGrossPnl !== null &&
            finalSize > 0
          ) {
            const rawDiff = Math.abs(extractedExitPrice - extractedEntryPrice) * finalSize;
            const errWithMult = Math.abs(rawDiff * candidateMult - Math.abs(extractedGrossPnl));
            const errWithOne = Math.abs(rawDiff - Math.abs(extractedGrossPnl));
            finalMultiplier = errWithMult <= errWithOne ? candidateMult : 1;
          } else {
            finalMultiplier = candidateMult;
          }
        }
      }

      const rawSl = cleanNum(getVal("stopLoss"));
      const rawTp = cleanNum(getVal("target"));
      const extractedStopLoss = rawSl !== null && rawSl > 0 ? rawSl : null;
      const extractedTarget = rawTp !== null && rawTp > 0 ? rawTp : null;
      const csvExplicitRisk = cleanNum(getVal("riskAmount"));
      const csvExplicitPlannedReward = cleanNum(getVal("plannedReward"));
      const rawCsvRr = getVal("riskReward");
      let csvExplicitRr: number | null = null;
      if (rawCsvRr) {
        const colonMatch = rawCsvRr.match(/1\s*:\s*([+-]?\d+(?:\.\d+)?)/);
        csvExplicitRr = colonMatch ? cleanNum(colonMatch[1]) : cleanNum(rawCsvRr.replace(/R$/i, ""));
      }

      const tradeId = getVal("brokerTradeId") || null;
      const rawPayoutNum = cleanNum(rawRowPayout);
      // Payout %: tlNum("88%") already divides by 100 (returns 0.88), so multiply by 100 when "%" is present
      const rawProfitPctNum = rawProfit.includes("%") ? cleanNum(rawProfit) : null;
      const payoutPct = rowIsBinary
        ? rawPayoutNum !== null && rawPayoutNum > 0
          ? rawPayoutNum <= 1.5 && !rawRowPayout.includes("%")
            ? Number((rawPayoutNum * 100).toFixed(2))
            : rawRowPayout.includes("%")
            ? Number((rawPayoutNum * 100).toFixed(2))
            : Number(rawPayoutNum.toFixed(2))
          : rawProfitPctNum !== null && rawProfitPctNum > 0
          ? Number((rawProfitPctNum * 100).toFixed(2))
          : extractedPnl !== null && extractedPnl > 0 && finalStake !== null && finalStake > 0
          ? Number(((extractedPnl / finalStake) * 100).toFixed(2))
          : null
        : null;
      const optionType = rowIsBinary ? (detectedSide === "SHORT" ? "Put" : "Call") : null;
      const normResUpper = rawRowResult.toUpperCase();
      const binaryResult: "Win" | "Loss" | "Tie" | null = rowIsBinary
        ? normResUpper === "WIN" || normResUpper === "WON" || normResUpper === "ITM"
          ? "Win"
          : normResUpper === "LOSS" || normResUpper === "LOSE" || normResUpper === "LOST" || normResUpper === "OTM"
          ? "Loss"
          : normResUpper === "TIE" || normResUpper === "DRAW" || normResUpper === "BE"
          ? "Tie"
          : extractedPnl !== null
          ? extractedPnl > 0
            ? "Win"
            : extractedPnl < 0
            ? "Loss"
            : "Tie"
          : null
        : null;

      let extractedRisk: number | null = null;
      let extractedPlannedReward: number | null = null;
      let extractedPlannedRr: number | null = null;
      let extractedRealizedR: number | null = null;

      if (rowIsBinary) {
        extractedRisk = finalStake;
        extractedPlannedReward =
          finalStake !== null && payoutPct !== null && payoutPct > 0
            ? Number((finalStake * (payoutPct / 100)).toFixed(2))
            : null;
        extractedPlannedRr =
          payoutPct !== null && payoutPct > 0 ? Number((payoutPct / 100).toFixed(2)) : null;
        extractedRealizedR =
          finalStake !== null && finalStake > 0 && extractedPnl !== null
            ? Number((extractedPnl / finalStake).toFixed(2))
            : null;
      } else {
        extractedRisk = computeRiskAmount({
          side: detectedSide,
          entryPrice: extractedEntryPrice,
          stopLoss: extractedStopLoss,
          size: finalSize,
          multiplier: finalMultiplier,
          explicitRiskAmount: csvExplicitRisk,
        });
        extractedPlannedReward = computePlannedReward({
          side: detectedSide,
          entryPrice: extractedEntryPrice,
          target: extractedTarget,
          size: finalSize,
          multiplier: finalMultiplier,
          explicitPlannedReward: csvExplicitPlannedReward,
        });
        extractedPlannedRr =
          computePlannedRr(extractedRisk, extractedPlannedReward, {
            side: detectedSide,
            entryPrice: extractedEntryPrice,
            stopLoss: extractedStopLoss,
            target: extractedTarget,
          }) ?? (csvExplicitRr !== null && csvExplicitRr > 0 ? Number(csvExplicitRr.toFixed(2)) : null);
        extractedRealizedR = computeRealizedR(extractedPnl, extractedRisk);
      }

      const extractedRr: number | null =
        extractedPlannedRr ??
        extractedRealizedR ??
        (csvExplicitRr !== null ? Number(csvExplicitRr.toFixed(2)) : null);

      // Timestamp assembly with split Date and Time support (FundingPips, Quotex, MT4/MT5, cTrader, custom CSVs)
      let rawEntryTime = getVal("entryTime");
      let rawExitTime = getVal("exitTime");
      let entryTimeOnlyVal = "";
      let exitTimeOnlyVal = "";
      for (let c = 0; c < row.length; c++) {
        if (c === colMap.entryTime || c === colMap.exitTime || c === colMap.symbol || c === colMap.entryPrice || c === colMap.size) continue;
        const h = compactHeaders[c] || "";
        if (
          !entryTimeOnlyVal &&
          (h === "tradetime" ||
            h === "time" ||
            h === "ordertime" ||
            h === "filltime" ||
            h === "executiontime" ||
            h === "exectime" ||
            h === "opentime" ||
            h === "entrytime" ||
            h === "entrytimeonly")
        ) {
          entryTimeOnlyVal = cleanCell(row[c]);
        } else if (
          !exitTimeOnlyVal &&
          (h === "exittime" ||
            h === "closetime" ||
            h === "closingtime" ||
            h === "exittimeonly" ||
            h === "closetimeonly")
        ) {
          exitTimeOnlyVal = cleanCell(row[c]);
        }
      }
      if (rawEntryTime && entryTimeOnlyVal && !rawEntryTime.includes(":")) {
        rawEntryTime = `${rawEntryTime} ${entryTimeOnlyVal}`;
      }
      if (rawExitTime && exitTimeOnlyVal && !rawExitTime.includes(":")) {
        rawExitTime = `${rawExitTime} ${exitTimeOnlyVal}`;
      }

      const isTimeOnly = (v: string) => /^\d{1,2}:\d{1,2}(?::\d{1,2})?(?:\s*(?:AM|PM|am|pm))?$/.test(v.trim());
      if (rawEntryTime && isTimeOnly(rawEntryTime)) {
        for (let c = 0; c < row.length; c++) {
          if (c === colMap.entryTime || c === colMap.exitTime) continue;
          const h = compactHeaders[c] || "";
          if (h === "date" || h === "tradedate" || h === "td" || h === "entrydate" || h === "opendate" || h === "transactiondate") {
            const dVal = cleanCell(row[c]);
            if (dVal) {
              rawEntryTime = `${dVal} ${rawEntryTime}`;
              break;
            }
          }
        }
      }
      const todayYmd = new Date().toISOString().slice(0, 10);
      if (rawEntryTime && isTimeOnly(rawEntryTime)) {
        rawEntryTime = `${todayYmd} ${rawEntryTime}`;
      }
      if (rawExitTime && isTimeOnly(rawExitTime)) {
        rawExitTime = `${todayYmd} ${rawExitTime}`;
      }

      let normalizedEntryTime = "";
      let normalizedExitTime = "";

      if (rawEntryTime && !isTimeOnly(rawEntryTime)) {
        normalizedEntryTime = parseWallClockDateToIso(rawEntryTime);
        normalizedExitTime = rawExitTime
          ? parseWallClockDateToIso(rawExitTime, normalizedEntryTime)
          : "";
      } else {
        normalizedExitTime = rawExitTime ? parseWallClockDateToIso(rawExitTime) : "";
        normalizedEntryTime = rawEntryTime
          ? parseWallClockDateToIso(rawEntryTime, normalizedExitTime || undefined)
          : (normalizedExitTime || "");
      }
      const finalExitTime = normalizedExitTime || normalizedEntryTime;

      const autoGrade = computeAutoTradeGrade({
        realizedPnl: extractedPnl,
        grossPnl: extractedGrossPnl,
        fees: extractedFees,
        riskAmount: extractedRisk,
        plannedRr: extractedPlannedRr,
        realizedR: extractedRealizedR,
        riskReward: extractedRr,
        stopLoss: extractedStopLoss,
        target: extractedTarget,
        followedPlan: true,
        entryPrice: extractedEntryPrice,
        exitPrice: extractedExitPrice,
        size: finalSize,
        multiplier: finalMultiplier,
        marketType: resolvedRowAssetClass,
        tradeMode: rowIsBinary ? "BINARY" : "NORMAL",
        payoutPercent: payoutPct,
      });

      const derivedTradeType = deriveTradeTypeFromHold(normalizedEntryTime, finalExitTime, fileName);

      parsedTrades.push({
        id: `csv-trade-${r}-${Date.now()}`,
        rowNumber: r,
        symbol: symbol || `TRADE-${r}`,
        brokerTradeId: tradeId,
        brokerName: rawRowBroker || null,
        tradeMode: rowIsBinary ? "BINARY" : "NORMAL",
        optionType,
        binaryResult,
        payoutPercent: payoutPct,
        side: detectedSide,
        size: finalSize,
        multiplier: finalMultiplier,
        stake: finalStake,
        income: extractedIncome,
        entryPrice: extractedEntryPrice,
        exitPrice: extractedExitPrice,
        entryTime: normalizedEntryTime,
        exitTime: finalExitTime,
        fees: extractedFees,
        commission: extractedCommission,
        swap: extractedSwap,
        grossPnl: extractedGrossPnl,
        accountTag: accountTag,
        stopLoss: extractedStopLoss,
        target: extractedTarget,
        realizedPnl: extractedPnl,
        riskAmount: extractedRisk,
        plannedReward: extractedPlannedReward,
        plannedRr: extractedPlannedRr,
        rMultiple: extractedRealizedR,
        riskReward: extractedRr,
        grade: autoGrade,
        tradeType: derivedTradeType,
        timeframe:
          normalizeTimeframe(getVal("timeframe")) ||
          deriveTimeframeFromTiming(normalizedEntryTime, finalExitTime) ||
          "",
        assetClass: resolvedRowAssetClass,
        setup: inferredSetupFromFile,
        currency: detectedCurrency,
        selected: true,
        rowWarnings: rowWarnings.length > 0 ? rowWarnings : undefined,
      });
      if (rowWarnings.length > 0) fileWarnings.push(...rowWarnings);
    }

    if (parsedTrades.length === 0) {
      throw new Error("No valid trade rows detected in CSV. Please verify column headers.");
    }

    const finalSymbols = parsedTrades.slice(0, 15).map((t) => t.symbol);
    const anyBinaryTrades = parsedTrades.some((t) => t.tradeMode === "BINARY");
    const finalBroker = detectBrokerFromHeadersAndSymbols(rawHeaders, finalSymbols, anyBinaryTrades, fileName);
    for (const trade of parsedTrades) {
      if (!trade.brokerName) {
        trade.brokerName = finalBroker;
      }
    }

    // Execution-log FIFO matching (e.g. Zerodha Tradebook, Upstox, Groww, Dhan, etc.)
    // Pairs individual BUY/SELL fills (including partial/batched exits) into round-trip trades.
    let finalTrades = parsedTrades;
    if (!anyBinaryTrades && isExecutionLogCsv(colMap, finalBroker)) {
      const isOandaNetPl = /oanda/i.test(finalBroker) || /oanda/i.test(fileName);
      const fills: RawExecutionFill[] = parsedTrades
        .filter((t) => t.entryPrice !== null && t.entryPrice > 0 && t.size > 0)
        .map((t) => ({
          rowNumber: t.rowNumber,
          symbol: t.symbol,
          side: t.side === "SHORT" ? "SELL" : "BUY",
          quantity: t.size,
          price: t.entryPrice!,
          timestamp: t.entryTime,
          orderId: t.brokerTradeId || null,
          tradeId: t.brokerTradeId || null,
          fees: t.fees ?? 0,
          reportedGrossPnl: isOandaNetPl ? null : t.grossPnl,
          reportedNetPnl: colMap.netPnl !== -1 ? t.realizedPnl : isOandaNetPl ? t.grossPnl : null,
          sideUnknown: colMap.side === -1,
          brokerName: t.brokerName || finalBroker,
          assetClass: t.assetClass,
          currency: t.currency,
          accountTag: t.accountTag,
          timeframe: t.timeframe,
        }));

      if (fills.length > 0) {
        const matched = matchOrderExecutions(fills);
        finalTrades = matched.map((m) => {
          const isClosed = m.exitPrice !== null && m.exitTime !== "";
          const derivedType = deriveTradeTypeFromHold(m.entryTime, m.exitTime || m.entryTime, fileName);
          const autoGrade = computeAutoTradeGrade({
            realizedPnl: m.realizedPnl,
            grossPnl: m.grossPnl,
            fees: m.fees,
            riskAmount: m.riskAmount,
            plannedRr: null,
            realizedR: null,
            riskReward: null,
            stopLoss: null,
            target: null,
            followedPlan: true,
            entryPrice: m.entryPrice,
            exitPrice: m.exitPrice,
            size: m.size,
            multiplier: m.multiplier || 1,
            marketType: m.assetClass,
            tradeMode: "NORMAL",
          });
          return {
            ...m,
            exitTime: isClosed ? m.exitTime : m.entryTime,
            tradeType: derivedType,
            grade: autoGrade,
            setup: inferredSetupFromFile,
          };
        });
      }
    }

    // Intra-CSV Duplicate Detection
    const { trades: deduplicatedTrades } = detectIntraBatchDuplicates(finalTrades);

    return {
      trades: deduplicatedTrades,
      totalRows: bodyRows.length,
      fileName,
      dateOrderAmbiguous,
      dateFormatNote,
      parserWarnings: fileWarnings,
    };
  };

  // Helper to load a selected CSV trade into form state
  const loadCsvTradeIntoForm = (trade: ParsedCsvTrade, preserveBatchCurrency = false) => {
    if (!trade) return;
    const normMarket = normalizeMarketType(trade.assetClass);
    const isBinary = trade.tradeMode === "BINARY" || normMarket === "Binary";
    setSymbol(trade.symbol.toUpperCase());
    setSide(trade.side);
    setSize(String(isBinary ? 1 : trade.size));
    const resolvedMult = isBinary
      ? 1
      : trade.multiplier && trade.multiplier > 0
      ? trade.multiplier
      : resolveMarketMultiplier(normMarket, trade.symbol);
    setMultiplier(String(resolvedMult));
    setEntryPrice(trade.entryPrice !== null ? String(trade.entryPrice) : "");
    setExitPrice(trade.exitPrice !== null ? String(trade.exitPrice) : "");
    setManualGrossPnl("");
    setManualNetPnl("");
    if (normMarket === "Others" && trade.entryPrice !== null && trade.exitPrice !== null) {
      setOthersPnlMode("linear");
    }

    if (trade.entryTime) {
      const formatted = formatForDateTimeInput(trade.entryTime);
      if (formatted) setEntryTime(formatted);
    }
    if (trade.exitTime) {
      const formatted = formatForDateTimeInput(trade.exitTime);
      if (formatted) setExitTime(formatted);
    }

    setFees(String(trade.fees ?? 0));
    setStopLoss(trade.stopLoss !== null ? String(trade.stopLoss) : "");
    setTarget(trade.target !== null ? String(trade.target) : "");
    setPlannedReward(
      trade.plannedReward !== undefined && trade.plannedReward !== null
        ? String(trade.plannedReward)
        : ""
    );
    if (isBinary) {
      const bStake = trade.stake ?? trade.riskAmount;
      if (bStake !== undefined && bStake !== null) {
        setStakeAmount(String(bStake));
        setRiskAmount(String(bStake));
      }
      if (trade.payoutPercent !== undefined && trade.payoutPercent !== null) {
        setPayoutPercent(String(trade.payoutPercent));
      }
      if (trade.optionType) {
        setOptionType(trade.optionType);
      }
      if (trade.binaryResult) {
        setBinaryResult(trade.binaryResult);
      }
    } else if (trade.riskAmount !== null && trade.stopLoss === null) {
      setRiskAmount(String(trade.riskAmount));
    } else {
      setRiskAmount("");
    }
    setRiskReward(trade.riskReward !== null ? String(trade.riskReward) : "");
    setTimeframe(trade.timeframe || "");
    if (trade.tradeType) setTradeType(String(trade.tradeType));
    if (trade.currency && !preserveBatchCurrency) setTradeCurrency(trade.currency);
    if (trade.assetClass) setMarketType(normMarket);
    if (trade.grade) {
      setGrade(String(trade.grade));
      setGradeSelectedManually(false);
    }
    if (trade.setup) {
      setSetup(typeof trade.setup === "object" && trade.setup !== null ? (trade.setup as any).name || "" : trade.setup);
    }
    if (trade.notes) setNotes(trade.notes);
    if (trade.emotion) setEmotion(trade.emotion);
    setScreenshotUrl(trade.screenshotUrl || "");
    setTradeMode(isBinary ? "BINARY" : "NORMAL");
  };

  const handleSelectCsvTrade = useCallback((idx: number) => {
    setCsvTrades((currentTrades) => {
      if (idx < 0 || idx >= currentTrades.length) return currentTrades;
      setSelectedCsvIndex(idx);
      loadCsvTradeIntoForm(currentTrades[idx]);
      setIsCsvDropdownOpen(false);
      return currentTrades;
    });
  }, []);

  const handleToggleTradeSelection = useCallback((idx: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setCsvTrades((prev) => {
      const copy = [...prev];
      if (copy[idx]) {
        copy[idx] = { ...copy[idx], selected: !copy[idx].selected };
      }
      return copy;
    });
  }, []);

  const handleOpenCsvLightbox = useCallback((idx: number) => {
    setSelectedCsvIndex(idx);
    setIsLightboxOpen(true);
  }, []);

  const handleAttachChartToCsvTrade = useCallback((idx: number) => {
    targetCsvIndexRef.current = idx;
    setSelectedCsvIndex(idx);
    setTimeout(() => {
      attachFileInputRef.current?.click();
    }, 10);
  }, []);

  const handleToggleTradeCurrencyInRow = useCallback((idx: number) => {
    setCsvTrades((prev) => {
      const copy = [...prev];
      if (copy[idx]) {
        const current = copy[idx].currency || "USD";
        const next: "USD" | "INR" = current === "USD" ? "INR" : "USD";
        copy[idx] = { ...copy[idx], currency: next };
        if (idx === selectedCsvIndex) {
          setTradeCurrency(next);
        }
        toast.info(`Trade #${idx + 1} (${copy[idx].symbol}) currency switched to ${next}`);
      }
      return copy;
    });
  }, [selectedCsvIndex]);

  const handleToggleAllCsvTrades = (selectAll: boolean) => {
    setCsvTrades((prev) =>
      prev.map((t) => ({
        ...t,
        selected: selectAll ? !t.duplicateInfo?.isDuplicate : false,
      }))
    );
  };

  const handleSelectUniqueOnly = () => {
    setCsvTrades((prev) =>
      prev.map((t) => ({
        ...t,
        selected: !t.duplicateInfo?.isDuplicate,
      }))
    );
    toast.info("Selected Unique Trades Only", {
      description: `Excluded ${totalDuplicatesCount} duplicates to prevent redundancy.`,
    });
  };

  const handleSelectSetup = (setupName: string) => {
    setSetup(setupName);
    setIsSetupDropdownOpen(false);
    setSetupSearchQuery("");
    if (csvTrades.length > 0 && selectedCsvIndex >= 0 && selectedCsvIndex < csvTrades.length) {
      setCsvTrades((prev) =>
        prev.map((t, idx) => (idx === selectedCsvIndex ? { ...t, setup: setupName } : t))
      );
    }
  };

  const handleClearSetup = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSetup("");
    setSetupSearchQuery("");
    if (csvTrades.length > 0 && selectedCsvIndex >= 0 && selectedCsvIndex < csvTrades.length) {
      setCsvTrades((prev) =>
        prev.map((t, idx) => (idx === selectedCsvIndex ? { ...t, setup: undefined } : t))
      );
    }
  };

  const handleApplySetupToAllSelectedCsv = (setupName: string) => {
    if (!setupName) return;
    setCsvTrades((prev) =>
      prev.map((t) => (t.selected ? { ...t, setup: setupName } : t))
    );
    toast.success(`Assigned "${setupName}" to ${selectedCsvTradesCount} selected trades`);
  };

  const handleClearCsv = () => {
    setCsvTrades([]);
    setCsvFileName("");
    setSelectedCsvIndex(0);
    setIsCsvDropdownOpen(false);
    setIsCsvTableExpanded(false);
    setCsvDateOrder("");
    setCsvDateOrderAmbiguous(false);
    setCsvDateFormatNote("");
    setCsvParserWarnings([]);
    csvRawBufferRef.current = null;
    csvBatchBuffersRef.current = [];
    if (csvInputRef.current) csvInputRef.current.value = "";
    toast.info("CSV cleared from modal");
  };

  const parseBatchEntries = (
    entries: Array<{ name: string; buf: ArrayBuffer }>,
    displayFileName: string,
    order: DateOrder | ""
  ) => {
    const allTrades: ParsedCsvTrade[] = [];
    const allWarnings: string[] = [];
    let anyAmbiguous = false;
    const notes: string[] = [];

    for (let entryIdx = 0; entryIdx < entries.length; entryIdx++) {
      const entry = entries[entryIdx];
      try {
        const res = parseCSVText(entry.buf, entry.name, tradeCurrency, order);
        allTrades.push(
          ...res.trades.map((t, tIdx) => ({
            ...t,
            id: `${entryIdx}-${tIdx}-${t.id}`,
          }))
        );
        if (res.dateOrderAmbiguous) anyAmbiguous = true;
        if (res.dateFormatNote && !notes.includes(res.dateFormatNote)) notes.push(res.dateFormatNote);
        if (res.parserWarnings.length > 0) {
          allWarnings.push(...res.parserWarnings.map((w) => (entries.length > 1 ? `[${entry.name}] ${w}` : w)));
        }
      } catch (entryErr: any) {
        allWarnings.push(`${entry.name}: ${entryErr?.message || "Skipped"}`);
      }
    }

    if (allTrades.length === 0) {
      throw new Error(`No valid trade rows detected in ${displayFileName}.`);
    }

    const { trades: deduplicatedTrades } = detectIntraBatchDuplicates(allTrades);
    // Ensure any inferred/detected setups (e.g. Scalping from MT4_Statement_Forex_Scalping) exist as Playbook cards
    const uniqueSetups = new Set<string>();
    deduplicatedTrades.forEach((t) => {
      if (t.setup && typeof t.setup === "string" && t.setup.trim()) {
        uniqueSetups.add(t.setup.trim());
      }
    });
    uniqueSetups.forEach((setupName) => ensurePlaybookStrategyExists(setupName));
    return {
      trades: deduplicatedTrades,
      dateOrderAmbiguous: anyAmbiguous,
      dateFormatNote: notes.join(" · "),
      parserWarnings: allWarnings,
    };
  };

  const handleDateOrderChange = (order: DateOrder) => {
    const entries =
      csvBatchBuffersRef.current.length > 0
        ? csvBatchBuffersRef.current
        : csvRawBufferRef.current
        ? [{ name: csvFileName || "statement.csv", buf: csvRawBufferRef.current }]
        : [];
    if (entries.length === 0) return;
    try {
      setCsvDateOrder(order);
      const parsed = parseBatchEntries(entries, csvFileName || "statement.csv", order);
      setCsvTrades(parsed.trades);
      setCsvDateOrderAmbiguous(parsed.dateOrderAmbiguous);
      setCsvDateFormatNote(parsed.dateFormatNote);
      setCsvParserWarnings(parsed.parserWarnings);
      setSelectedCsvIndex(0);
      if (parsed.trades[0]) loadCsvTradeIntoForm(parsed.trades[0]);
      toast.success(`Re-parsed dates as ${order === "dmy" ? "DD/MM/YYYY" : "MM/DD/YYYY"}`);
    } catch (err: any) {
      toast.error("Date Re-parse Error", { description: err.message });
    }
  };

  const handleBatchSaveCsvTrades = async () => {
    const selectedTrades = csvTrades.filter((t) => t.selected);
    if (selectedTrades.length === 0) {
      toast.error("No trades selected", { description: "Please select at least one trade to log." });
      return;
    }

    // Exclude any duplicate trades from being saved to ensure zero data redundancy
    const validTradesToSave = selectedTrades.filter((t) => !t.duplicateInfo?.isDuplicate);
    const skippedCount = selectedTrades.length - validTradesToSave.length;

    if (validTradesToSave.length === 0) {
      toast.error("All selected trades are duplicates", {
        description: "The trades you selected are already logged in your journal or duplicated within this CSV.",
      });
      return;
    }

    setIsBatchSaving(true);
    const profs = availableProfiles.length > 0 ? availableProfiles : getUserProfiles();
    const matchedProf = profs.find((p) => p.id === targetAccount);

    const payloads = validTradesToSave.map((t) => {
      const isCurrentTrade = Boolean(currentCsvTrade && t === currentCsvTrade);
      const entry = isCurrentTrade && entryPrice ? parseFloat(entryPrice) : (t.entryPrice || 0);
      const exit = isCurrentTrade && exitPrice ? parseFloat(exitPrice) : (t.exitPrice ?? null);

      const normAsset = normalizeMarketType(t.assetClass);
      const isBinaryTrade = t.tradeMode === "BINARY" || normAsset === "Binary";
      const s = isBinaryTrade ? 1 : (isCurrentTrade && size ? parseFloat(size) : (t.size || 1));
      const m = isBinaryTrade
        ? 1
        : isCurrentTrade && multiplier && parseFloat(multiplier) > 0
        ? parseFloat(multiplier)
        : t.multiplier && t.multiplier > 0
        ? t.multiplier
        : resolveMarketMultiplier(normAsset, t.symbol);
      const f = isCurrentTrade && fees ? parseFloat(fees) : (t.fees || 0);
      const sym = isCurrentTrade && symbol ? symbol.toUpperCase() : t.symbol.toUpperCase();
      const currentSide = isCurrentTrade ? side : t.side;
      const currentSl = isCurrentTrade && stopLoss ? parseFloat(stopLoss) : t.stopLoss;
      const currentTp = isCurrentTrade && target ? parseFloat(target) : t.target;

      // Preserve exact second-level CSV timestamps unless the user explicitly changed the datetime input on the active row
      const exitEdited =
        isCurrentTrade &&
        exitTime &&
        (!t.exitTime || exitTime !== formatForDateTimeInput(t.exitTime));
      const entryEdited =
        isCurrentTrade &&
        entryTime &&
        (!t.entryTime || entryTime !== formatForDateTimeInput(t.entryTime));

      const parsedClosedAt = exitEdited
        ? safeParseDateToIso(exitTime)
        : t.exitTime
        ? safeParseDateToIso(t.exitTime)
        : null;
      const parsedOpenedAt = entryEdited
        ? safeParseDateToIso(entryTime, parsedClosedAt || undefined)
        : t.entryTime
        ? safeParseDateToIso(t.entryTime, parsedClosedAt || undefined)
        : (parsedClosedAt || safeParseDateToIso(""));
      const finalClosedAt = parsedClosedAt || parsedOpenedAt;

      const resolvedAssetClass = isBinaryTrade
        ? "Binary"
        : t.assetClass
        ? normAsset
        : (matchedProf?.marketType || "Stocks");
      // Use the account chosen by the user in the CSV selector for all trades in this batch
      const resolvedAccount = targetAccount;
      const resolvedAccountName = matchedProf?.name || "Primary Profile";
      const effectiveStake = isBinaryTrade
        ? (t.stake ?? t.riskAmount ?? (isCurrentTrade && riskAmount ? parseFloat(riskAmount) : null))
        : (isCurrentTrade ? (riskAmount.trim() !== "" ? parseFloat(riskAmount) : null) : t.riskAmount);

      const currentRowRecalc = isCurrentTrade && !isBinaryTrade && (!isCsvPricingUnchanged || manualNetPnl.trim() !== "" || manualGrossPnl.trim() !== "");
      const finalRealizedPnl = currentRowRecalc
        ? (calcNormalPnl ?? 0)
        : t.realizedPnl !== null
        ? t.realizedPnl
        : isBinaryTrade
        ? 0
        : currentSide === "LONG"
        ? exit !== null
          ? Number(((exit - entry) * s * m - f).toFixed(2))
          : 0
        : exit !== null
        ? Number(((entry - exit) * s * m - f).toFixed(2))
        : 0;

      const finalGrossPnl = currentRowRecalc
        ? (effectiveGrossPnl ?? Number((finalRealizedPnl + f).toFixed(2)))
        : t.grossPnl !== undefined && t.grossPnl !== null
        ? t.grossPnl
        : Number((finalRealizedPnl + f).toFixed(2));

      const finalPlannedReward = isBinaryTrade
        ? (t.plannedReward ??
            (effectiveStake && t.payoutPercent
              ? Number((effectiveStake * (t.payoutPercent / 100)).toFixed(2))
              : null))
        : (isCurrentTrade && plannedReward
            ? parseFloat(plannedReward)
            : (t.plannedReward ??
                computePlannedReward({
                  side: currentSide,
                  entryPrice: entry,
                  target: currentTp,
                  size: s,
                  multiplier: m,
                })));

      const finalRiskAmt = isBinaryTrade
        ? effectiveStake
        : computeRiskAmount({
            side: currentSide,
            entryPrice: entry,
            stopLoss: currentSl,
            size: s,
            multiplier: m,
            explicitRiskAmount: effectiveStake ?? undefined,
          });

      const finalPlannedRr = isBinaryTrade
        ? (t.payoutPercent && t.payoutPercent > 0 ? Number((t.payoutPercent / 100).toFixed(2)) : (t.plannedRr ?? null))
        : (computePlannedRr(finalRiskAmt, finalPlannedReward, {
            side: currentSide,
            entryPrice: entry,
            stopLoss: currentSl,
            target: currentTp,
          }) ?? t.plannedRr ?? null);

      const finalRMultiple = computeRealizedR(finalRealizedPnl, finalRiskAmt) ?? t.rMultiple ?? null;
      const finalFollowedPlan = isCurrentTrade ? followedPlan : true;
      const finalEmotion = isCurrentTrade && emotion ? emotion : (t.emotion || "Disciplined");
      const finalBrokenRules = isCurrentTrade ? brokenRuleIds : [];

      const finalGrade =
        isCurrentTrade && gradeSelectedManually
          ? grade
          : (t.grade ||
              computeAutoTradeGrade({
                realizedPnl: finalRealizedPnl,
                grossPnl: finalGrossPnl,
                fees: f,
                riskAmount: finalRiskAmt,
                plannedRr: finalPlannedRr,
                realizedR: finalRMultiple,
                riskReward: t.riskReward,
                stopLoss: currentSl,
                target: currentTp,
                followedPlan: finalFollowedPlan,
                brokenRulesCount: finalBrokenRules.length,
                emotion: finalEmotion,
                entryPrice: entry,
                exitPrice: exit,
                size: s,
                multiplier: m,
                marketType: resolvedAssetClass,
                tradeMode: isBinaryTrade ? "BINARY" : "NORMAL",
                payoutPercent: t.payoutPercent,
              }));

      const resolvedTradeType =
        (isCurrentTrade && tradeType ? tradeType : t.tradeType) ||
        deriveTradeTypeFromHold(parsedOpenedAt, finalClosedAt, csvFileName);

      return {
        symbol: sym,
        side: currentSide,
        assetClass: resolvedAssetClass,
        entryPrice: entry,
        exitPrice: exit,
        size: s,
        multiplier: m,
        fees: f,
        stopLoss: currentSl,
        target: currentTp,
        riskAmount: finalRiskAmt,
        plannedReward: finalPlannedReward,
        plannedRr: finalPlannedRr,
        rMultiple: finalRMultiple,
        riskReward: finalPlannedRr ?? t.riskReward ?? finalRMultiple,
        grossPnl: finalGrossPnl,
        realizedPnl: finalRealizedPnl,
        grade: finalGrade,
        timeframe:
          normalizeTimeframe(t.timeframe) ||
          deriveTimeframeFromTiming(parsedOpenedAt, finalClosedAt) ||
          null,
        setup: isCurrentTrade && setup.trim() ? setup.trim() : (typeof t.setup === "object" && t.setup !== null ? (t.setup as any).name : (t.setup || null)),
        entryReason: isCurrentTrade && (notes.trim() || selectedBehavioralTag) ? (notes.trim() || selectedBehavioralTag) : (t.notes || null),
        emotion: finalEmotion,
        followedPlan: finalFollowedPlan,
        brokenRuleIds: finalBrokenRules,
        entryTime: parsedOpenedAt,
        exitTime: finalClosedAt,
        openedAt: parsedOpenedAt,
        closedAt: finalClosedAt,
        currency: isCurrentTrade ? tradeCurrency : (t.currency || tradeCurrency),
        status: "CLOSED",
        accountId: resolvedAccount,
        accountCategory: resolvedAccount,
        brokerTradeId: t.brokerTradeId || null,
        brokerName: t.brokerName || null,
        source: "csv_import",
        screenshotUrl: isCurrentTrade && screenshotUrl ? screenshotUrl : (t.screenshotUrl || null),
        tradeMetadata: {
          accountCategory: resolvedAccount,
          accountId: resolvedAccount,
          accountName: resolvedAccountName,
          marketType: resolvedAssetClass,
          tradeType: resolvedTradeType,
          grossPnl: finalGrossPnl,
          plannedReward: finalPlannedReward,
          csvFileName,
          csvRowNumber: t.rowNumber,
          brokerTradeId: t.brokerTradeId || null,
          brokerName: t.brokerName || null,
          tradeMode: isBinaryTrade ? "BINARY" : "NORMAL",
          optionType: t.optionType || null,
          result: t.binaryResult || null,
          binaryResult: t.binaryResult || null,
          payoutPercent: t.payoutPercent || null,
          stake: effectiveStake,
          amount: effectiveStake,
          income: t.income,
        },
      };
    });

    // 1. Generate 0ms Optimistic Trades
    const tempPrefix = `temp-csv-${Date.now()}`;
    const optimisticTrades = payloads.map((p, idx) => ({
      ...p,
      id: `${tempPrefix}-${idx}`,
      isOptimistic: true,
      originalPnl: p.realizedPnl,
      originalCurrency: p.currency,
      accountCategory: p.accountId,
    }));
    const tempIds = optimisticTrades.map(t => t.id);

    // Persist to Database in resilient chunks (prevents timeouts & payload limits on large CSV/ZIP batches)
    const capturedFileName = csvFileName;
    const capturedDraftId = activeDraftId;
    const totalToLog = payloads.length;
    const batchToastId = `csv-log-${Date.now()}`;
    const showBatchProgress = (
      progress: number,
      message: string,
      status: "loading" | "success" | "error" = "loading",
      subtitle?: string,
      duration: number = Infinity
    ) => {
      toast.custom(
        () => (
          <TradeLogProgressToast
            progress={progress}
            message={message}
            subtitle={subtitle}
            status={status}
          />
        ),
        { id: batchToastId, duration, position: "bottom-right" }
      );
    };

    // Close the modal and hold journal list in importing state until 100% of trades are confirmed
    setIsOpen(false);
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("tradesBatchLoggingStart", {
          detail: { count: totalToLog },
        })
      );
    }
    showBatchProgress(
      10,
      "Preparing CSV trades...",
      "loading",
      `${totalToLog} trade${totalToLog === 1 ? "" : "s"} queued`
    );

    try {
      const CLIENT_BATCH_CHUNK = 100;
      const confirmedTrades: any[] = [];
      let totalSkippedByServer = 0;
      const chunks: any[][] = [];
      for (let c = 0; c < payloads.length; c += CLIENT_BATCH_CHUNK) {
        chunks.push(payloads.slice(c, c + CLIENT_BATCH_CHUNK));
      }
      const totalChunks = chunks.length;
      let completedChunks = 0;

      showBatchProgress(
        20,
        totalChunks > 1 ? `Saving ${totalChunks} batches (${totalToLog} trades)...` : `Saving ${totalToLog} trade${totalToLog === 1 ? "" : "s"}...`,
        "loading",
        `0/${totalChunks} batches completed`
      );

      const responses = await Promise.all(
        chunks.map((chunkPayloads) =>
          fetch("/api/trades", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ batch: true, trades: chunkPayloads }),
          }).then((res) => {
            completedChunks += 1;
            const pct = 20 + Math.round((completedChunks / totalChunks) * 65);
            showBatchProgress(
              pct,
              `Saving trades (${completedChunks}/${totalChunks})...`,
              "loading",
              `${Math.min(completedChunks * CLIENT_BATCH_CHUNK, totalToLog)}/${totalToLog} trades processed`
            );
            return res;
          })
        )
      );

      for (let i = 0; i < responses.length; i++) {
        const res = responses[i];
        if (!res.ok) {
          if (res.status === 401) {
            setIsBatchSaving(false);
            if (typeof window !== "undefined") {
              window.dispatchEvent(new CustomEvent("tradesBatchLoggingEnd"));
            }
            showBatchProgress(50, "Session expired. Please log in again.", "error", undefined, 5000);
            if (typeof window !== "undefined") {
              setTimeout(() => window.location.replace("/auth/login"), 1200);
            }
            return;
          }
          const rawText = await res.text().catch(() => "");
          let errMsg = `Failed to save batch ${i + 1}/${totalChunks}. Please try again.`;
          try {
            const parsed = JSON.parse(rawText);
            if (parsed?.details && parsed?.error === "Internal Server Error") {
              errMsg = parsed.details;
            } else if (parsed?.error) {
              errMsg = parsed.error;
            }
          } catch {}
          setIsBatchSaving(false);
          if (typeof window !== "undefined") {
            window.dispatchEvent(new CustomEvent("tradesBatchLoggingEnd"));
          }
          showBatchProgress(50, "Batch log failed", "error", errMsg, 5500);
          return;
        }
        const data = await res.json();
        const chunkConfirmed = (data.trades || []).map((t: any) => ({ ...t, isOptimistic: false }));
        confirmedTrades.push(...chunkConfirmed);
        if (typeof data.skippedDuplicates === "number" && data.skippedDuplicates > 0) {
          totalSkippedByServer += data.skippedDuplicates;
        }
      }

      showBatchProgress(
        95,
        "Updating analytics & discipline...",
        "loading",
        `${confirmedTrades.length}/${totalToLog} trades ready`
      );

      try {
        const list = getStoredTrades() || [];
        const tempIdSet = new Set(tempIds);
        const withoutTemp = list.filter((t: any) => !tempIdSet.has(t.id));
        const confirmedIds = new Set(confirmedTrades.map((c: any) => c.id));
        const preserved = withoutTemp.filter((t: any) => !confirmedIds.has(t.id));
        setStoredTrades([...confirmedTrades, ...preserved]);
      } catch {}

      invalidateClientCache(["trades", "discipline", "analytics", "dashboard", "leaderboard"]);

      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("tradesBatchConfirmed", {
            detail: { tempIds, confirmedTrades },
          })
        );
        window.dispatchEvent(new CustomEvent("tradesBatchLoggingEnd"));
      }
      if (onTradeLogged) onTradeLogged();
      if (onTradeSaved && confirmedTrades[0]) onTradeSaved(confirmedTrades[0]);

      if (capturedDraftId) {
        deleteTradeDraft(capturedDraftId);
        setActiveDraftId(null);
      }
      resetNewTradeForm();
      setCsvTrades([]);
      setCsvFileName("");
      setIsBatchSaving(false);

      addNotification({
        type: "trade_added",
        title: "Trades Logged",
        message: `${confirmedTrades.length} trades imported from ${capturedFileName || "CSV file"}.`,
        meta: { count: confirmedTrades.length, fileName: capturedFileName },
      });

      showBatchProgress(
        100,
        confirmedTrades.length === 1
          ? "1 trade logged successfully!"
          : `${confirmedTrades.length} trades logged successfully!`,
        "success",
        totalSkippedByServer > 0
          ? `${totalSkippedByServer} duplicate${totalSkippedByServer === 1 ? "" : "s"} skipped by server`
          : capturedFileName
          ? `Imported from ${capturedFileName}`
          : "Journal & analytics updated",
        totalSkippedByServer > 0 ? 5500 : 3800
      );
      if (totalSkippedByServer > 0) {
        toast.warning(
          `${totalSkippedByServer} of ${totalToLog} trade${totalToLog === 1 ? "" : "s"} were skipped as duplicates already in this account.`
        );
      }
    } catch (err: any) {
      console.error("Batch save error:", err);
      setIsBatchSaving(false);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("tradesBatchLoggingEnd"));
      }
      showBatchProgress(
        0,
        "Failed to save trades from CSV",
        "error",
        err?.message || "Network or server error. Please retry.",
        5500
      );
    }
  };

  const processCsvFiles = async (files: File[]) => {
    if (!files || files.length === 0) return;
    if (!canUseCsvImport) {
      if (csvInputRef.current) csvInputRef.current.value = "";
      toast.error("CSV Import is a Pro & Premium feature", {
        description: "Upgrade to Pro or Premium to import broker CSV statements.",
      });
      return;
    }

    const displayFileName =
      files.length === 1 ? files[0].name : `${files.length} files (${files[0].name}, ...)`;

    setIsProcessing(true);
    setProcessStep("Parsing CSV columns & rows...");

    try {
      // 1. Instant local extraction (0ms lag) with BigInt exact math, multi-file & ZIP support
      const entries: Array<{ name: string; buf: ArrayBuffer }> = [];
      let validationText = "";

      for (const file of files) {
        const buf = await file.arrayBuffer();
        if (files.length === 1) {
          csvRawBufferRef.current = buf;
        }
        if (/\.zip$/i.test(file.name)) {
          setProcessStep(`Unpacking ${file.name}...`);
          const zip = await JSZip.loadAsync(buf);
          const names = Object.keys(zip.files).sort();
          for (const entryPath of names) {
            const zEntry = zip.files[entryPath];
            if (zEntry.dir || /(^|\/)(__MACOSX|\.)/.test(entryPath)) continue;
            if (!/\.(csv|tsv|txt|html|htm|xlsx|pdf)$/i.test(entryPath)) continue;
            let entryBuf = await zEntry.async("arraybuffer");
            let entryName = entryPath;
            if (/\.xlsx$/i.test(entryPath)) {
              const xRows = await extractXlsxRows(entryBuf);
              if (xRows.length > 0) {
                entryBuf = new TextEncoder().encode(rowsToCsvText(xRows)).buffer;
                entryName = entryPath.replace(/\.xlsx$/i, ".csv");
              }
            } else if (/\.pdf$/i.test(entryPath)) {
              const pRows = await extractPdfStatementRows(entryBuf);
              if (pRows.length > 0) {
                entryBuf = new TextEncoder().encode(rowsToCsvText(pRows)).buffer;
                entryName = entryPath.replace(/\.pdf$/i, ".csv");
              }
            }
            entries.push({ name: entryName, buf: entryBuf });
            if (!validationText) validationText = decodeBuffer(entryBuf);
          }
        } else if (/\.xlsx$/i.test(file.name)) {
          const xRows = await extractXlsxRows(buf);
          const csvText = rowsToCsvText(xRows);
          const csvBuf = new TextEncoder().encode(csvText).buffer;
          entries.push({ name: file.name, buf: csvBuf });
          if (!validationText) validationText = csvText;
        } else if (/\.pdf$/i.test(file.name)) {
          const pRows = await extractPdfStatementRows(buf);
          const csvText = rowsToCsvText(pRows);
          const csvBuf = new TextEncoder().encode(csvText).buffer;
          entries.push({ name: file.name, buf: csvBuf });
          if (!validationText) validationText = csvText;
        } else if (/\.(csv|tsv|txt|html|htm)$/i.test(file.name)) {
          entries.push({ name: file.name, buf });
          if (!validationText) validationText = decodeBuffer(buf);
        }
      }

      if (entries.length === 0) {
        throw new Error("No CSV, TSV, TXT, XLSX, PDF, or HTML statement files found.");
      }

      csvBatchBuffersRef.current = entries;
      const text = validationText;

      setProcessStep("Extracting trades...");
      const parsed = parseBatchEntries(entries, displayFileName, csvDateOrder);

      setCsvTrades(parsed.trades);
      setCsvFileName(displayFileName);
      setCsvDateOrderAmbiguous(parsed.dateOrderAmbiguous);
      setCsvDateFormatNote(parsed.dateFormatNote);
      setCsvParserWarnings(parsed.parserWarnings);
      setSelectedCsvIndex(0);
      setMobileActiveTab("csv");
      setIngestionTab("CSV");
      const hasMixedBatchCurrencies = new Set(parsed.trades.map((t) => t.currency)).size > 1;
      loadCsvTradeIntoForm(parsed.trades[0], hasMixedBatchCurrencies);
      playSound("success_extract");
      setIsProcessing(false);
      setProcessStep("");

      toast.success(`Parsed ${parsed.trades.length} trades from ${displayFileName}!`, {
        description: `Trade 1 loaded into form. Use the trade dropdown to inspect any trade or log all trades at once.`,
      });

      if (parsed.dateOrderAmbiguous) {
        toast.warning("Choose Date Format (DD/MM vs MM/DD)", {
          description: "All dates in this file have day and month ≤ 12. Please verify or switch DD/MM vs MM/DD in the CSV bar.",
        });
      }

      const intraDupCount = parsed.trades.filter((t) => t.duplicateInfo?.duplicateType === "CSV_DUPLICATE").length;
      if (intraDupCount > 0) {
        toast.warning("Duplicate Trades in CSV", {
          description: `${intraDupCount} duplicate trades were found repeated inside this batch and automatically unselected.`,
        });
      }

      // 2. Background Security & Anti-Cheat Validation
      fetch("/api/trades/csv-validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileContent: text, fileName: files[0].name }),
      })
        .then((res) => res.json())
        .then((valData) => {
          if (valData && valData.flagged) {
            toast.info("CSV Imported as Unverified", {
              description: "Trades imported from CSV are marked Unverified until BrokerSync is connected.",
            });
          }
        })
        .catch((valErr) => {
          console.warn("CSV validation offline check:", valErr);
        });

      // Asynchronous Database Duplicate Check
      fetch("/api/trades/check-duplicates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetAccount,
          trades: parsed.trades.map((t) => ({
            brokerTradeId: t.brokerTradeId,
            symbol: t.symbol,
            side: t.side,
            entryPrice: t.entryPrice,
            size: t.size,
            realizedPnl: t.realizedPnl,
            entryTime: safeParseDateToIso(t.entryTime),
            openedAt: safeParseDateToIso(t.entryTime),
            exitTime: t.exitTime ? safeParseDateToIso(t.exitTime) : null,
            closedAt: t.exitTime ? safeParseDateToIso(t.exitTime) : null,
            rowNumber: t.rowNumber,
          })),
        }),
      })
        .then(async (dupRes) => {
          if (!dupRes.ok) return;
          const dupData = await dupRes.json();
          if (dupData.systemDuplicates && Array.isArray(dupData.systemDuplicates)) {
            const sysMap = new Map<number, DuplicateStatus>();
            dupData.systemDuplicates.forEach((item: any) => {
              sysMap.set(item.index, item.status);
            });

            setCsvTrades((prev) =>
              prev.map((t, idx) => {
                if (sysMap.has(idx)) {
                  return {
                    ...t,
                    selected: false,
                    duplicateInfo: sysMap.get(idx),
                  };
                }
                return t;
              })
            );

            if (dupData.systemDuplicates.length > 0) {
              const otherAccCount = dupData.systemDuplicates.filter(
                (item: any) => item?.status?.isOtherAccount
              ).length;
              const sameAccCount = dupData.systemDuplicates.length - otherAccCount;
              const desc =
                otherAccCount > 0 && sameAccCount === 0
                  ? `${otherAccCount} trade${otherAccCount === 1 ? " is" : "s are"} already logged in another of your trading accounts and have been unchecked.`
                  : otherAccCount > 0
                  ? `${sameAccCount} already in this account and ${otherAccCount} already in another of your accounts — unchecked to prevent duplicate logging.`
                  : `${dupData.systemDuplicates.length} trades are already logged in this account and have been automatically unchecked to prevent redundancy.`;
              toast.info("Existing Trades Detected", {
                description: desc,
              });
            }
          }
        })
        .catch((dupErr) => console.warn("Check duplicates error:", dupErr));
    } catch (err: any) {
      toast.error("CSV Parse Error", { description: err.message || "Failed to parse CSV columns." });
    } finally {
      setIsProcessing(false);
      setProcessStep("");
      if (csvInputRef.current) csvInputRef.current.value = "";
    }
  };

  const handleCSVChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files ? Array.from(e.target.files) : [];
    if (fileList.length === 0) return;
    await processCsvFiles(fileList);
  };

  const handleCsvDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsCsvDragging(false);
    if (isProcessing) return;
    const dropped = e.dataTransfer?.files ? Array.from(e.dataTransfer.files) : [];
    if (dropped.length === 0) return;
    const supported = dropped.filter((f) => /\.(csv|tsv|txt|html|htm|xlsx|pdf|zip)$/i.test(f.name));
    if (supported.length === 0) {
      toast.error("Unsupported File Type", {
        description: "Drop .csv, .tsv, .txt, .xlsx, .pdf, .html/.htm (MT4/MT5), or .zip archive files.",
      });
      return;
    }
    await processCsvFiles(supported);
  };

  // Shared extraction applicator: auto-fills all parameters, leaving setup, notes, emotion & rules manual
  const applyExtractedData = (data: any, sourceName: string = "source") => {
    if (!data) return;

    if (data.symbol) setSymbol(data.symbol.toUpperCase());
    if (data.entryPrice) setEntryPrice(String(data.entryPrice));
    if (data.exitPrice) setExitPrice(String(data.exitPrice));
    if (data.size) setSize(String(data.size));
    if (data.side) {
      const s = String(data.side).toUpperCase();
      setSide(s.includes("SHORT") || s.includes("SELL") || s === "S" || s.includes("PUT") || s.includes("PE") ? "SHORT" : "LONG");
    } else if (data.optionType) {
      setSide(data.optionType === "Put" ? "SHORT" : "LONG");
    }
    if (data.stopLoss) setStopLoss(String(data.stopLoss));
    if (data.target) setTarget(String(data.target));
    if (data.fees !== undefined && data.fees !== null) setFees(String(data.fees));
    if (data.timeframe) {
      setTimeframe(data.timeframe);
    } else {
      setTimeframe("5m");
    }

    if (data.stopLoss !== undefined && data.stopLoss !== null && String(data.stopLoss).trim() !== "") {
      setStopLoss(String(data.stopLoss));
    } else if (data.entryPrice) {
      const ep = Number(data.entryPrice);
      const isShort = (data.side === "SHORT");
      const defaultSl = isShort ? ep * 1.015 : ep * 0.985;
      setStopLoss(defaultSl.toFixed(2));
    }

    if (data.riskAmount !== undefined && data.riskAmount !== null && String(data.riskAmount).trim() !== "") {
      setRiskAmount(String(data.riskAmount));
    }
    if (data.riskReward !== undefined && data.riskReward !== null && String(data.riskReward).trim() !== "") {
      setRiskReward(String(data.riskReward));
    }

    // Capture Entry & Exit Time accurately
    if (data.entryTime) {
      const formattedEntry = formatForDateTimeInput(data.entryTime);
      if (formattedEntry) setEntryTime(formattedEntry);
    }
    if (data.exitTime) {
      const formattedExit = formatForDateTimeInput(data.exitTime);
      if (formattedExit) setExitTime(formattedExit);
    }

    // Auto-detect Currency
    if (data.currency) {
      const c = String(data.currency).toUpperCase();
      if (c.includes("INR") || c.includes("₹")) setTradeCurrency("INR");
      else setTradeCurrency("USD");
    } else if (data.symbol) {
      const s = String(data.symbol).toUpperCase();
      if (
        s.endsWith(".NS") ||
        s.endsWith(".BO") ||
        ["RELIANCE", "TCS", "INFY", "HDFCBANK", "ICICIBANK", "NIFTY", "BANKNIFTY", "TATAMOTORS", "SBIN"].includes(s)
      ) {
        setTradeCurrency("INR");
      }
    }

    // Binary Options Mode detection
    if (data.tradeMode === "BINARY" || data.assetClass === "Binary") {
      setTradeMode("BINARY");
      if (data.optionType) {
        const opt = String(data.optionType).toUpperCase();
        setOptionType(opt.includes("PUT") || opt.includes("DOWN") || opt.includes("FALL") ? "Put" : "Call");
      }
      if (data.binaryResult) {
        const res = String(data.binaryResult).toUpperCase();
        setBinaryResult(res.includes("WIN") || res.includes("ITM") ? "Win" : "Loss");
      }
      if (data.stake !== undefined && data.stake !== null && Number(data.stake) > 0) {
        setStakeAmount(String(data.stake));
      } else if (data.size !== undefined && data.size !== null && Number(data.size) > 0) {
        setStakeAmount(String(data.size));
      }
      if (data.payoutPercent !== undefined && data.payoutPercent !== null && Number(data.payoutPercent) > 0) {
        setPayoutPercent(String(data.payoutPercent));
      }
    } else {
      setTradeMode("NORMAL");
    }

    // Capture Screenshot if returned
    if (data.screenshotUrl) {
      setScreenshotUrl(data.screenshotUrl);
    }

    const highlighted: string[] = [];
    if (data.symbol) highlighted.push("symbol");
    if (data.entryPrice) highlighted.push("entryPrice");
    if (data.exitPrice) highlighted.push("exitPrice");
    if (data.size) highlighted.push("size");
    if (data.side) highlighted.push("side");
    setAiHighlightedFields(highlighted);
    playSound("success_extract");
    setMobileActiveTab("manual");

    toast.success(`Trade auto-filled from ${sourceName}!`, {
      description: `${data.symbol || "Asset"} ${data.side || "Trade"} • Entry: ${data.entryPrice || "--"} | Exit: ${data.exitPrice || "--"} • Timestamps extracted.`,
    });
  };

  const handleQuickPreset = async (presetKey: string) => {
    setIsProcessing(true);
    setProcessStep(`Loading sample ${presetKey} slip...`);
    const sampleImages: Record<string, string> = {
      zerodha: "https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&w=1600&q=80",
      groww: "https://images.unsplash.com/photo-1642543492481-44e81e3914a7?auto=format&fit=crop&w=1600&q=80",
      mt5: "https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?auto=format&fit=crop&w=1600&q=80",
      quotex: "https://images.unsplash.com/photo-1621416894569-0f39ed31d247?auto=format&fit=crop&w=1600&q=80",
    };
    if (sampleImages[presetKey]) {
      setScreenshotUrl(sampleImages[presetKey]);
    }
    try {
      const res = await fetch("/api/ai/ocr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ preset: presetKey }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load sample slip");
      applyExtractedData(json.data, `${presetKey} Slip`);
      recordScanUsage(json.quota);
    } catch (err: any) {
      toast.error("Preset notice", { description: err.message });
    } finally {
      setIsProcessing(false);
      setProcessStep("");
    }
  };

  const handleSaveTrade = async () => {
    if (tradeMode === "NORMAL") {
      if (!symbol || !entryPrice || !exitPrice) {
        playSound("error");
        setSaveButtonState("error");
        setTimeout(() => setSaveButtonState("idle"), 800);
        toast.error("Required fields missing", { description: "Please provide Symbol, Entry Price, and Exit Price." });
        return;
      }
    } else {
      if (!symbol || !stakeAmount || !payoutPercent) {
        playSound("error");
        setSaveButtonState("error");
        setTimeout(() => setSaveButtonState("idle"), 800);
        toast.error("Required fields missing", { description: "Please provide Asset, Stake Amount, and Payout %." });
        return;
      }
    }

    setIsSaving(true);
    setSaveButtonState("saving");

    const parsedOpenedAt = safeParseDateToIso(
      entryTime,
      existingTrade?.openedAt || existingTrade?.entryTime || new Date().toISOString()
    );

    const parsedClosedAt = safeParseDateToIso(
      exitTime,
      existingTrade?.closedAt || existingTrade?.exitTime || parsedOpenedAt
    );

    const parsedEntryTime = safeParseDateToIso(
      entryTime,
      existingTrade?.entryTime || parsedOpenedAt
    );

    const parsedExitTime = exitTime 
      ? safeParseDateToIso(exitTime, existingTrade?.exitTime || parsedOpenedAt)
      : (existingTrade?.exitTime || null);

    const maxShots = userTier === "premium" ? 2 : 1;
    const allShots = [screenshotUrl, extraScreenshotUrl]
      .map((u) => (u || "").trim())
      .filter(Boolean)
      .slice(0, maxShots);

    const tradePayload: any = {
      ...(existingTrade?.tradeMetadata || {}),
      symbol: symbol.toUpperCase(),
      openedAt: parsedOpenedAt,
      closedAt: parsedClosedAt,
      entryTime: parsedEntryTime,
      exitTime: parsedExitTime,
      currency: tradeCurrency,
      screenshotUrl: allShots[0] || null,
      status: "CLOSED",
      timeframe,
      setup: setup.trim() || null,
      positiveNotes: positiveNotes.trim() || null,
      negativeNotes: negativeNotes.trim() || null,
      entryReason: notes.trim() || [positiveNotes.trim(), negativeNotes.trim()].filter(Boolean).join(" • ") || null,
      psychology: {
        ...(typeof existingTrade?.psychology === "object" ? existingTrade.psychology : {}),
        positiveNotes: positiveNotes.trim() || null,
        negativeNotes: negativeNotes.trim() || null,
        positiveTag: selectedPositiveTag || null,
        negativeTag: selectedNegativeTag || null,
        positiveTags: selectedPositiveTags,
        negativeTags: selectedNegativeTags,
        behavioralTag: selectedNegativeTag || selectedPositiveTag || null,
        noteSentiment: negativeNotes.trim() ? "NEGATIVE" : "POSITIVE",
      },
      mistakes:
        selectedNegativeTags.length > 0
          ? selectedNegativeTags
          : (existingTrade?.mistakes || []),
      fees: parseFloat(fees) || 0,
      emotion,
      grade,
      followedPlan,
      brokenRuleIds,
      multiplier: parseFloat(multiplier) || 1,
    };

    if (tradeMode === "NORMAL") {
      const e = parseFloat(entryPrice);
      const ex = parseFloat(exitPrice);
      const s = parseFloat(size) || 1;
      const m = parseFloat(multiplier) || 1;
      const f = parseFloat(fees) || 0;

      tradePayload.side = side;
      tradePayload.entryPrice = e;
      tradePayload.exitPrice = ex;
      tradePayload.size = s;
      tradePayload.stopLoss = stopLoss ? parseFloat(stopLoss) : null;
      tradePayload.target = target ? parseFloat(target) : null;
      const explicitRiskVal = riskAmount ? parseFloat(riskAmount) : null;
      const explicitPlannedRewVal = plannedReward ? parseFloat(plannedReward) : null;
      tradePayload.riskAmount = canUseProMetrics
        ? effectiveRiskAmount
        : explicitRiskVal !== null && !isNaN(explicitRiskVal) && explicitRiskVal > 0
        ? Number(explicitRiskVal.toFixed(2))
        : null;
      tradePayload.plannedReward = canUseProMetrics
        ? effectivePlannedReward
        : explicitPlannedRewVal !== null && !isNaN(explicitPlannedRewVal) && explicitPlannedRewVal > 0
        ? Number(explicitPlannedRewVal.toFixed(2))
        : null;
      tradePayload.plannedRr = canUseProMetrics ? plannedRrVal : null;
      tradePayload.rMultiple = canUseProMetrics ? realizedRVal : null;
      tradePayload.riskReward = canUseProMetrics
        ? (realizedRVal ?? plannedRrVal ?? (riskReward ? parseFloat(riskReward) : null))
        : null;
      tradePayload.grossPnl = effectiveGrossPnl;
      tradePayload.realizedPnl =
        calcNormalPnl !== null
          ? calcNormalPnl
          : isExistingPricingUnchanged
          ? Number(existingTrade.realizedPnl ?? existingTrade.pnl)
          : (side === "LONG" ? (ex - e) * s * m - f : (e - ex) * s * m - f);
      const profs = availableProfiles.length > 0 ? availableProfiles : getUserProfiles();
      const matchedProf = profs.find((p) => p.id === targetAccount);
      const targetAccName = matchedProf?.name || getAccountName(targetAccount);
      tradePayload.assetClass = marketType;
      tradePayload.accountCategory = targetAccount;
      tradePayload.accountCategorySlot = targetAccount;
      tradePayload.accountId = targetAccount;
      tradePayload.accountName = targetAccName;
      tradePayload.account = { id: targetAccount, name: targetAccName };
      tradePayload.tradeMetadata = {
        ...(tradePayload.tradeMetadata || {}),
        accountCategory: targetAccount,
        accountId: targetAccount,
        accountName: targetAccName,
        marketType,
        grossPnl: effectiveGrossPnl,
        plannedReward: tradePayload.plannedReward,
        screenshotUrls: allShots,
        ...(tradeType ? { tradeType } : {}),
        ...(marketType === "Others" ? { othersPnlMode } : {}),
        ...(manualGrossPnl.trim() !== "" ? { manualGrossPnl: parseFloat(manualGrossPnl) } : {}),
        ...(manualNetPnl.trim() !== "" ? { manualNetPnl: parseFloat(manualNetPnl) } : {}),
      };
    } else {
      const stake = parseFloat(stakeAmount) || 0;
      const payout = parseFloat(payoutPercent) || 0;
      const profs = availableProfiles.length > 0 ? availableProfiles : getUserProfiles();
      const matchedProf = profs.find((p) => p.id === targetAccount);
      const targetAccName = matchedProf?.name || getAccountName(targetAccount);

      tradePayload.side = optionType === "Call" || optionType === "High" ? "LONG" : "SHORT";
      tradePayload.assetClass = "Binary";
      tradePayload.tradeMode = "BINARY";
      tradePayload.size = 1;
      tradePayload.riskAmount = stake;
      tradePayload.entryPrice = existingTrade?.entryPrice !== undefined && existingTrade?.entryPrice !== null ? existingTrade.entryPrice : stake;
      tradePayload.exitPrice = existingTrade?.exitPrice !== undefined && existingTrade?.exitPrice !== null ? existingTrade.exitPrice : null;
      if (binaryResult === "Win" || binaryResult === "ITM") {
        tradePayload.realizedPnl = Number((stake * (payout / 100)).toFixed(2));
      } else if (binaryResult === "Tie") {
        tradePayload.realizedPnl = 0;
      } else {
        tradePayload.realizedPnl = -stake;
      }
      tradePayload.pnl = tradePayload.realizedPnl;
      tradePayload.rMultiple = stake > 0 ? Number((tradePayload.realizedPnl / stake).toFixed(2)) : 0;
      tradePayload.plannedRr = payout > 0 ? Number((payout / 100).toFixed(2)) : null;
      tradePayload.riskReward = tradePayload.plannedRr;
      tradePayload.accountCategory = targetAccount;
      tradePayload.accountCategorySlot = targetAccount;
      tradePayload.accountId = targetAccount;
      tradePayload.accountName = targetAccName;
      tradePayload.account = { id: targetAccount, name: targetAccName };

      const computedIncome =
        binaryResult === "Win" || binaryResult === "ITM"
          ? Number((stake + stake * (payout / 100)).toFixed(2))
          : binaryResult === "Tie"
          ? stake
          : 0;

      tradePayload.tradeMetadata = {
        ...(existingTrade?.tradeMetadata || {}),
        expiryDuration,
        optionType,
        payoutPercent: payout,
        result: binaryResult,
        binaryResult,
        stake: stake,
        amount: stake,
        income: computedIncome,
        tradeMode: "BINARY",
        accountCategory: targetAccount,
        accountId: targetAccount,
        accountName: targetAccName,
        screenshotUrls: allShots,
      };
    }

    if (csvTrades.length > 0) {
      tradePayload.source = "csv_import";
      tradePayload.allowDuplicate = true;
      tradePayload.tradeMetadata = {
        ...(tradePayload.tradeMetadata || {}),
        csvFileName: csvFileName || undefined,
        csvRowNumber: currentCsvTrade?.rowNumber || undefined,
      };
    }

    const profs = availableProfiles.length > 0 ? availableProfiles : getUserProfiles();
    const matchedProf = profs.find((p) => p.id === targetAccount);
    const resolvedAccountName = matchedProf?.name || getAccountName(targetAccount);

    // Optimistic Update
    const optimisticTrade = {
      ...(existingTrade || {}),
      ...tradePayload,
      accountCategory: targetAccount,
      accountCategorySlot: targetAccount,
      accountName: resolvedAccountName,
      account: { id: targetAccount, name: resolvedAccountName },
      tradeMetadata: {
        ...((existingTrade && existingTrade.tradeMetadata) || {}),
        ...(tradePayload.tradeMetadata || {}),
        accountCategory: targetAccount,
        accountId: targetAccount,
        accountName: resolvedAccountName,
      },
      id:
        existingTrade
          ? existingTrade.id
          : typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `temp-${Date.now()}`,
      isOptimistic: true,
      originalPnl: tradePayload.realizedPnl,
      originalCurrency: tradePayload.currency,
    };

    // Persist to Database in background with minimized modal + bottom-right circular progress toast
    const singleToastId = `trade-log-${Date.now()}`;
    const capturedSymbol = symbol;
    const capturedMode = tradeMode;
    const capturedSide = tradeMode === "NORMAL" ? side : optionType;
    const capturedCurrency = tradeCurrency === "USD" ? "$" : "₹";
    const capturedPnl = Math.abs(tradePayload.realizedPnl).toFixed(2);
    const capturedDraftId = activeDraftId;
    const capturedIsExisting = Boolean(existingTrade);
    const showSingleProgress = (
      progress: number,
      message: string,
      status: "loading" | "success" | "error" = "loading",
      subtitle?: string,
      duration: number = Infinity
    ) => {
      toast.custom(
        () => (
          <TradeLogProgressToast
            progress={progress}
            message={message}
            subtitle={subtitle}
            status={status}
          />
        ),
        { id: singleToastId, duration, position: "bottom-right" }
      );
    };

    const progressSteps = [
      { pct: 18, msg: capturedIsExisting ? "Validating trade updates..." : "Logging your trade..." },
      { pct: 44, msg: "Checking risk, R:R & P&L math..." },
      { pct: 68, msg: "Saving to your journal..." },
      { pct: 86, msg: "Updating analytics & discipline..." },
    ];
    let stepCursor = 0;

    // Minimize modal immediately so user isn't blocked waiting on the form
    setIsOpen(false);
    showSingleProgress(
      progressSteps[0].pct,
      progressSteps[0].msg,
      "loading",
      `${capturedSymbol} • ${capturedSide}`
    );

    const progressTimer = setInterval(() => {
      stepCursor = Math.min(stepCursor + 1, progressSteps.length - 1);
      const step = progressSteps[stepCursor];
      showSingleProgress(step.pct, step.msg, "loading", `${capturedSymbol} • ${capturedSide}`);
      if (stepCursor >= progressSteps.length - 1) {
        clearInterval(progressTimer);
      }
    }, 650);

    try {
      const isUuid = !!(
        existingTrade?.id &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(existingTrade.id)
      );
      const isExisting = isUuid;
      const bodyPayload = isExisting ? tradePayload : { ...tradePayload, id: optimisticTrade.id };
      const res = await fetch(
        isExisting ? `/api/trades/${existingTrade.id}` : "/api/trades",
        {
          method: isExisting ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(bodyPayload),
        }
      );

      if (!res.ok) {
        clearInterval(progressTimer);
        if (res.status === 401) {
          setIsSaving(false);
          setSaveButtonState("idle");
          showSingleProgress(0, "Session expired. Please log in again.", "error", undefined, 5000);
          if (typeof window !== "undefined") {
            setTimeout(() => window.location.replace("/auth/login"), 1200);
          }
          return;
        }
        const rawText = await res.text().catch(() => "");
        let errMsg =
          res.status === 409
            ? "Duplicate Trade: This trade has already been logged."
            : "Failed to save trade to server. Please try again.";
        try {
          const parsed = JSON.parse(rawText);
          if (parsed?.details && parsed?.error === "Internal Server Error") {
            errMsg = parsed.details;
          } else if (parsed?.error) {
            errMsg = parsed.error;
          }
        } catch {}

        setIsSaving(false);
        setSaveButtonState("idle");
        showSingleProgress(0, "Could not save trade", "error", errMsg, 5500);
        return;
      }

      const dbTrade = await res.json();
      const confirmedTrade = {
        ...dbTrade,
        accountCategory: targetAccount,
        accountCategorySlot: targetAccount,
        accountName: resolvedAccountName,
        account: { id: targetAccount, name: resolvedAccountName },
        isOptimistic: false,
      };

      try {
        const list = getStoredTrades() || [];
        const idx = list.findIndex((t: any) => t.id === optimisticTrade.id || t.id === dbTrade.id);
        const updated = [...list];
        if (idx !== -1) {
          updated[idx] = { ...updated[idx], ...confirmedTrade };
        } else {
          updated.unshift(confirmedTrade);
        }
        setStoredTrades(updated);
      } catch {}

      if (onTradeSaved) onTradeSaved(confirmedTrade);
      if (onTradeLogged) onTradeLogged();
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("tradeSaved", { detail: confirmedTrade }));
        window.dispatchEvent(
          new CustomEvent("tradeConfirmed", {
            detail: { tempId: optimisticTrade.id, dbTrade: confirmedTrade },
          })
        );
      }

      invalidateClientCache(["trades", "discipline", "analytics", "dashboard", "leaderboard"]);

      clearInterval(progressTimer);
      setSaveButtonState("success");
      playSound("success_trade_added");

      if (capturedDraftId) {
        deleteTradeDraft(capturedDraftId);
        setActiveDraftId(null);
      }
      resetNewTradeForm();
      setIsSaving(false);
      setSaveButtonState("idle");

      if (capturedIsExisting && existingTrade) {
        addNotification({
          type: "trade_updated",
          title: "Trade Updated",
          message: `${capturedSymbol} (${capturedSide}) updated.`,
          meta: { tradeId: existingTrade.id, symbol: capturedSymbol },
        });
      } else {
        addNotification({
          type: "trade_added",
          title: "Trade Logged",
          message: `${capturedSymbol} (${capturedSide}) logged to ${resolvedAccountName}.`,
          meta: { symbol: capturedSymbol, pnl: tradePayload.realizedPnl },
        });
      }

      showSingleProgress(
        100,
        capturedIsExisting ? "Trade updated!" : "Trade logged successfully!",
        "success",
        `${capturedSymbol} • ${capturedCurrency}${capturedPnl} (${capturedSide})`,
        3600
      );
    } catch (error: any) {
      clearInterval(progressTimer);
      console.error("Trade save error:", error);
      setIsSaving(false);
      setSaveButtonState("idle");
      showSingleProgress(
        0,
        "Failed to save trade",
        "error",
        error?.message || "Network or server error. Please retry.",
        5500
      );
    }
  };

  // Check if form has unsaved changes before closing
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);
  const [isMobileSheet, setIsMobileSheet] = useState(false);
  const sheetDragControls = useDragControls();
  const tradeSheetRef = useRef<HTMLDivElement>(null);

  const buildCurrentDraft = useCallback((): TradeDraft => {
    return {
      id: activeDraftId || `draft-${Date.now()}`,
      savedAt: Date.now(),
      targetAccount,
      tradeMode,
      tradeCurrency,
      symbol,
      timeframe,
      setup,
      notes,
      positiveNotes,
      negativeNotes,
      selectedPositiveTags,
      selectedNegativeTags,
      activeNoteTab,
      entryTime,
      exitTime,
      fees,
      emotion,
      grade,
      followedPlan,
      multiplier,
      expiryDuration,
      side,
      entryPrice,
      exitPrice,
      size,
      stopLoss,
      target,
      riskAmount,
      plannedReward,
      riskReward,
      marketType,
      othersPnlMode,
      manualGrossPnl,
      manualNetPnl,
      stakeAmount,
      payoutPercent,
      optionType,
      binaryResult,
      screenshotUrl,
      ingestionTab,
      ...(csvTrades.length > 0
        ? {
            csvFileName,
            csvTrades,
            selectedCsvIndex,
            csvDateOrder,
            csvDateOrderAmbiguous,
            csvDateFormatNote,
            csvParserWarnings,
          }
        : {}),
    };
  }, [
    activeDraftId, targetAccount, tradeMode, tradeCurrency, symbol, timeframe, setup,
    notes, positiveNotes, negativeNotes, selectedPositiveTags, selectedNegativeTags,
    activeNoteTab, entryTime, exitTime, fees, emotion, grade, followedPlan,
    multiplier, expiryDuration, side, entryPrice, exitPrice, size, stopLoss, target,
    riskAmount, plannedReward, riskReward, marketType, othersPnlMode, manualGrossPnl,
    manualNetPnl, stakeAmount, payoutPercent, optionType, binaryResult, screenshotUrl,
    ingestionTab, csvFileName, csvTrades, selectedCsvIndex, csvDateOrder,
    csvDateOrderAmbiguous, csvDateFormatNote, csvParserWarnings,
  ]);

  const applyDraft = useCallback((d: TradeDraft) => {
    setActiveDraftId(d.id);
    if (d.targetAccount) setTargetAccount(d.targetAccount);
    if (d.tradeMode) setTradeMode(d.tradeMode);
    if (d.tradeCurrency) setTradeCurrency(d.tradeCurrency);
    setSymbol(d.symbol || "");
    setTimeframe(d.timeframe || "");
    setSetup(d.setup || "");
    setNotes(d.notes || "");
    setPositiveNotes(d.positiveNotes || "");
    setNegativeNotes(d.negativeNotes || "");
    setSelectedPositiveTags(Array.isArray(d.selectedPositiveTags) ? d.selectedPositiveTags : []);
    setSelectedNegativeTags(Array.isArray(d.selectedNegativeTags) ? d.selectedNegativeTags : []);
    if (d.activeNoteTab) setActiveNoteTab(d.activeNoteTab);
    if (d.entryTime) setEntryTime(d.entryTime);
    setExitTime(d.exitTime || "");
    setFees(d.fees ?? "0");
    if (d.emotion) setEmotion(d.emotion);
    if (d.grade) setGrade(d.grade);
    setFollowedPlan(d.followedPlan ?? true);
    setMultiplier(d.multiplier || "1");
    setExpiryDuration(d.expiryDuration || "");
    if (d.side) setSide(d.side);
    setEntryPrice(d.entryPrice || "");
    setExitPrice(d.exitPrice || "");
    setSize(d.size || "1");
    setStopLoss(d.stopLoss || "");
    setTarget(d.target || "");
    setRiskAmount(d.riskAmount || "");
    setPlannedReward(d.plannedReward || "");
    setRiskReward(d.riskReward || "");
    if (d.marketType) setMarketType(normalizeMarketType(d.marketType));
    if (d.othersPnlMode) setOthersPnlMode(d.othersPnlMode);
    setManualGrossPnl(d.manualGrossPnl || "");
    setManualNetPnl(d.manualNetPnl || "");
    setStakeAmount(d.stakeAmount || "");
    setPayoutPercent(d.payoutPercent || "");
    if (d.optionType) setOptionType(d.optionType);
    if (d.binaryResult) setBinaryResult(d.binaryResult);
    setScreenshotUrl(d.screenshotUrl || "");

    if (Array.isArray(d.csvTrades) && d.csvTrades.length > 0) {
      const idx = Math.max(0, Math.min(d.selectedCsvIndex ?? 0, d.csvTrades.length - 1));
      setCsvTrades(d.csvTrades);
      setCsvFileName(d.csvFileName || "draft.csv");
      setSelectedCsvIndex(idx);
      setCsvDateOrder(d.csvDateOrder || "");
      setCsvDateOrderAmbiguous(Boolean(d.csvDateOrderAmbiguous));
      setCsvDateFormatNote(d.csvDateFormatNote || "");
      setCsvParserWarnings(Array.isArray(d.csvParserWarnings) ? d.csvParserWarnings : []);
      setIngestionTab("CSV");
      setMobileActiveTab("csv");
    } else {
      setCsvTrades([]);
      setCsvFileName("");
      setSelectedCsvIndex(0);
      setCsvDateOrder("");
      setCsvDateOrderAmbiguous(false);
      setCsvDateFormatNote("");
      setCsvParserWarnings([]);
      setIngestionTab("CSV");
    }
  }, []);

  const resetNewTradeForm = useCallback(() => {
    setActiveDraftId(null);
    setGradeSelectedManually(false);
    setSymbol("");
    setTimeframe("");
    setSetup("");
    setNotes("");
    setPositiveNotes("");
    setNegativeNotes("");
    setSelectedPositiveTags([]);
    setSelectedNegativeTags([]);
    setEntryTime(formatForDateTimeInput(new Date()));
    setExitTime("");
    setFees("0");
    setEntryPrice("");
    setExitPrice("");
    setSize("1");
    setStopLoss("");
    setTarget("");
    setRiskAmount("");
    setPlannedReward("");
    setRiskReward("");
    setManualGrossPnl("");
    setManualNetPnl("");
    setStakeAmount("");
    setPayoutPercent("");
    setScreenshotUrl("");
    setExtraScreenshotUrl("");
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setDrafts(getTradeDrafts());
    syncTradeDraftsFromServer().then((serverDrafts) => {
      setDrafts(serverDrafts);
    });
    const onDraftsUpdated = (e: any) => {
      if (Array.isArray(e?.detail)) setDrafts(e.detail);
      else setDrafts(getTradeDrafts());
    };
    window.addEventListener(TRADE_DRAFTS_EVENT, onDraftsUpdated);
    return () => window.removeEventListener(TRADE_DRAFTS_EVENT, onDraftsUpdated);
  }, []);

  const activeDraftIdRef = useRef(activeDraftId);
  activeDraftIdRef.current = activeDraftId;

  useEffect(() => {
    if (isOpen && initialDraft && !existingTrade) {
      applyDraft(initialDraft);
    } else if (isOpen && initialDraft === null && !existingTrade && activeDraftIdRef.current) {
      resetNewTradeForm();
    }
  }, [isOpen, initialDraft, existingTrade, applyDraft, resetNewTradeForm]);

  useEffect(() => {
    if (!showDraftPicker) return;
    const handleOutside = (e: MouseEvent) => {
      if (draftPickerRef.current && !draftPickerRef.current.contains(e.target as Node)) {
        setShowDraftPicker(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [showDraftPicker]);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const update = () => setIsMobileSheet(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const hasDraftContent = Boolean(
    symbol.trim() ||
      entryPrice.trim() ||
      exitPrice.trim() ||
      (size.trim() && size.trim() !== "1") ||
      notes.trim() ||
      stakeAmount.trim() ||
      payoutPercent.trim() ||
      positiveNotes.trim() ||
      negativeNotes.trim() ||
      setup.trim() ||
      timeframe.trim() ||
      stopLoss.trim() ||
      target.trim() ||
      riskAmount.trim() ||
      plannedReward.trim() ||
      manualGrossPnl.trim() ||
      manualNetPnl.trim() ||
      screenshotUrl.trim() ||
      selectedPositiveTags.length > 0 ||
      selectedNegativeTags.length > 0 ||
      emotionSelectedManually ||
      (fees.trim() && fees.trim() !== "0") ||
      csvTrades.length > 0
  );
  const isDirty = hasDraftContent;

  // Keep latest draft builder in a ref so tab-switch, unload, and unmount always flush synchronously
  const isCsvMode = csvTrades.length > 0;
  const draftAutoSaveRef = useRef({
    isOpen,
    existingTrade,
    hasDraftContent,
    isCsvMode,
    isSaving,
    isBatchSaving,
    activeDraftId,
    buildCurrentDraft,
  });
  draftAutoSaveRef.current = {
    isOpen,
    existingTrade,
    hasDraftContent,
    isCsvMode,
    isSaving,
    isBatchSaving,
    activeDraftId,
    buildCurrentDraft,
  };

  // 1. Silent debounced auto-save to draft while editing (no user prompt needed)
  useEffect(() => {
    if (!isOpen || existingTrade || !hasDraftContent || isSaving || isBatchSaving || typeof window === "undefined") return;
    const timer = window.setTimeout(() => {
      const draft = buildCurrentDraft();
      saveTradeDraft(draft);
      if (!activeDraftId) setActiveDraftId(draft.id);
    }, 600);
    return () => window.clearTimeout(timer);
  }, [isOpen, existingTrade, hasDraftContent, isSaving, isBatchSaving, buildCurrentDraft, activeDraftId]);

  // 2. Immediate silent auto-save on browser tab switch (visibilitychange), page unload, or route unmount
  useEffect(() => {
    if (typeof window === "undefined") return;
    const flushDraft = () => {
      const cur = draftAutoSaveRef.current;
      if (cur.isOpen && !cur.existingTrade && cur.hasDraftContent && !cur.isSaving && !cur.isBatchSaving) {
        const draft = cur.buildCurrentDraft();
        saveTradeDraft(draft);
      }
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") flushDraft();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("beforeunload", flushDraft);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("beforeunload", flushDraft);
      flushDraft();
    };
  }, []);
  const handleSafeClose = useCallback(() => {
    if (isDirty && typeof window !== "undefined" && !existingTrade) {
      setShowDiscardConfirm(true);
      return;
    }
    setIsOpen(false);
  }, [isDirty, existingTrade, setIsOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleSafeClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, handleSafeClose]);

  const handleSheetDragEnd = (_: any, info: PanInfo) => {
    if (!isMobileSheet) return;
    const sheetH =
      tradeSheetRef.current?.offsetHeight ||
      (typeof window !== "undefined" ? window.innerHeight * 0.9 : 650);
    if (info.offset.y > sheetH * 0.88 || (info.velocity.y > 1100 && info.offset.y > sheetH * 0.42)) {
      handleSafeClose();
    }
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) handleSafeClose();
  };

  const openTriggerWithDraftCheck = () => {
    const latestDrafts = getTradeDrafts();
    setDrafts(latestDrafts);
    if (!existingTrade && externalIsOpen === undefined) {
      setShowDraftPicker((prev) => !prev);
      return;
    }
    setIsOpen(true);
  };

  const renderDraftPickerContent = () => (
    <>
      <div className="px-3.5 py-2.5 border-b border-border/60 flex items-center justify-between bg-muted/40">
        <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
          Log Trade
        </span>
        {customTrigger && (
          <button
            type="button"
            onClick={() => setShowDraftPicker(false)}
            className="p-1 rounded-md text-muted-foreground hover:text-foreground cursor-pointer"
            aria-label="Close log trade menu"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {/* Primary Log Mode Choices: Fast Log vs Normal Log */}
      <div className="p-2 space-y-1.5">
        <button
          type="button"
          onClick={() => {
            resetNewTradeForm();
            setIsFastLog(true);
            setMobileActiveTab("manual");
            setShowDraftPicker(false);
            setIsOpen(true);
          }}
          className="w-full px-3 py-2.5 rounded-lg bg-primary/10 hover:bg-primary/15 border border-primary/25 text-left flex items-center gap-2.5 transition-colors cursor-pointer"
        >
          <div className="w-7 h-7 rounded-md bg-primary/15 text-primary flex items-center justify-center shrink-0">
            <Zap size={15} />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-foreground">Fast Log</p>
            <p className="text-[10px] text-muted-foreground truncate">
              Market, asset, currency, side, entry/exit &amp; brokerage
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            resetNewTradeForm();
            setIsFastLog(false);
            setMobileActiveTab("manual");
            setShowDraftPicker(false);
            setIsOpen(true);
          }}
          className="w-full px-3 py-2.5 rounded-lg bg-secondary/50 hover:bg-secondary border border-border/70 text-left flex items-center gap-2.5 transition-colors cursor-pointer"
        >
          <div className="w-7 h-7 rounded-md bg-secondary text-foreground flex items-center justify-center shrink-0">
            <FileText size={15} />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-foreground">Normal Log</p>
            <p className="text-[10px] text-muted-foreground truncate">
              Full details, risk, psychology, notes &amp; CSV
            </p>
          </div>
        </button>
      </div>

      {drafts.length > 0 && (
        <>
          <div className="px-3.5 py-1.5 border-t border-b border-border/60 bg-muted/30">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Saved Drafts ({drafts.length})
            </span>
          </div>
          <div className="max-h-48 overflow-y-auto divide-y divide-border/50">
            {drafts.map((d) => (
              <div
                key={d.id}
                onClick={() => {
                  applyDraft(d);
                  setIsFastLog(false);
                  setShowDraftPicker(false);
                  setIsOpen(true);
                }}
                className="px-3.5 py-2.5 flex items-center justify-between gap-2 hover:bg-secondary/60 cursor-pointer transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-foreground truncate">
                    {Array.isArray(d.csvTrades) && d.csvTrades.length > 0
                      ? `${d.csvFileName || "CSV Batch"} (${d.csvTrades.length} trades)`
                      : d.symbol?.trim() || "Untitled Trade"}
                  </p>
                  <p className="text-[10px] text-muted-foreground truncate">
                    {Array.isArray(d.csvTrades) && d.csvTrades.length > 0
                      ? `CSV Batch · ${d.csvTrades.length} trades`
                      : d.tradeMode === "BINARY"
                      ? d.optionType || "Binary"
                      : d.side}{" "}
                    · {formatDraftTimestamp(d.savedAt)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    const next = deleteTradeDraft(d.id);
                    setDrafts(next);
                  }}
                  className="p-1.5 rounded-md text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                  aria-label="Delete draft"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );

  const triggerElement = customTrigger ? (
    React.isValidElement(customTrigger) ? (
      React.cloneElement(customTrigger as React.ReactElement<any>, {
        onClick: (e: React.MouseEvent) => {
          const existingOnClick = (customTrigger.props as any)?.onClick;
          existingOnClick?.(e);
          openTriggerWithDraftCheck();
        },
      })
    ) : (
      <div onClick={openTriggerWithDraftCheck} className="cursor-pointer">
        {customTrigger}
      </div>
    )
  ) : (
    <div ref={draftPickerRef} className="relative w-full">
      <button
        type="button"
        onClick={openTriggerWithDraftCheck}
        className="w-full flex items-center justify-center gap-2 py-2.5 bg-zinc-900 hover:bg-zinc-800 dark:bg-[#2E5D9F] dark:hover:bg-[#5B8DEF] text-white rounded-lg text-sm font-semibold transition-all shadow-sm cursor-pointer"
      >
        <Plus size={16} />
        <span>Log Trade</span>
        {drafts.length > 0 && !existingTrade && (
          <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-400/20 text-amber-200 border border-amber-400/30">
            {drafts.length}
          </span>
        )}
      </button>

      <AnimatePresence>
        {showDraftPicker && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            className="absolute bottom-full left-0 right-0 mb-2 z-[900] rounded-xl border border-border bg-card shadow-2xl overflow-hidden"
          >
            {renderDraftPickerContent()}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  return (
    <>
      {triggerElement}
      {mounted &&
        typeof document !== "undefined" &&
        Boolean(customTrigger) &&
        showDraftPicker &&
        createPortal(
          <div
            className="fixed inset-0 z-[998] bg-black/35 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-4"
            onClick={() => setShowDraftPicker(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 14, scale: 0.96 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xs rounded-2xl border border-border bg-card shadow-2xl overflow-hidden mb-2 sm:mb-0"
            >
              {renderDraftPickerContent()}
            </motion.div>
          </div>,
          document.body
        )}
      {mounted &&
        typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {isOpen && (
              <div
                className="fixed inset-0 z-[999] flex items-end sm:items-center justify-center p-0 sm:p-6 touch-manipulation"
                data-lenis-prevent="true"
              >
                {/* Dimmed Scrim */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2, ease: "easeOut" }}
                  onClick={handleBackdropClick}
                  onPointerDown={(e) => {
                    if (e.target === e.currentTarget) handleSafeClose();
                  }}
                  className="fixed inset-0 bg-black/65 dark:bg-black/80 sm:backdrop-blur-md cursor-pointer"
                />

                <motion.div
                  ref={tradeSheetRef}
                  key={isMobileSheet ? "trade-mobile-sheet" : "trade-desktop-modal"}
                  initial={
                    isMobileSheet
                      ? { y: "100%", opacity: 0.96 }
                      : { y: 18, scale: 0.97, opacity: 0 }
                  }
                  animate={
                    isMobileSheet
                      ? { y: 0, opacity: 1 }
                      : { y: 0, scale: 1, opacity: 1 }
                  }
                  exit={
                    isMobileSheet
                      ? { y: "100%", opacity: 0.96 }
                      : { y: 12, scale: 0.97, opacity: 0 }
                  }
                  transition={{
                    type: "spring",
                    stiffness: 480,
                    damping: 36,
                    mass: 0.65,
                  }}
                  drag={isMobileSheet ? "y" : false}
                  dragControls={sheetDragControls}
                  dragListener={false}
                  dragConstraints={{ top: 0 }}
                  dragElastic={{ top: 0.03, bottom: 0.08 }}
                  dragMomentum={false}
                  onDragEnd={handleSheetDragEnd}
                  onClick={(e) => e.stopPropagation()}
                  onPointerDown={(e) => e.stopPropagation()}
                  style={{ willChange: "transform, opacity" }}
                  className="relative z-10 bg-card border-t sm:border border-border rounded-t-2xl sm:rounded-2xl w-full max-w-4xl lg:max-w-5xl shadow-2xl overflow-hidden flex flex-col h-[92dvh] sm:h-auto sm:max-h-[92vh] pb-[env(safe-area-inset-bottom,0px)] sm:pb-0"
                >
                  {/* Drag Handle on Mobile */}
                  <div
                    onPointerDown={(e) => {
                      if (isMobileSheet) sheetDragControls.start(e);
                    }}
                    className="w-full flex sm:hidden items-center justify-center pt-2.5 pb-1 shrink-0 cursor-grab active:cursor-grabbing touch-none select-none"
                  >
                    <div className="w-12 h-1 bg-muted-foreground/30 rounded-full" />
                  </div>

                  {/* Header */}
                  <div
                    onPointerDown={(e) => {
                      if (!isMobileSheet) return;
                      if ((e.target as HTMLElement)?.closest("button, a, input, select")) return;
                      sheetDragControls.start(e);
                    }}
                    className="relative overflow-hidden px-4 sm:px-6 py-3 sm:py-4 border-b border-border flex justify-between items-center bg-card shrink-0 select-none"
                  >
                    <div className="min-w-0 pr-2">
                      <h2 className="text-base sm:text-lg font-bold text-foreground">
                        {existingTrade ? `Edit Trade — ${symbol || existingTrade.symbol}` : "Log Execution"}
                      </h2>
                      <p className="text-[11px] sm:text-xs text-muted-foreground line-clamp-1 sm:line-clamp-none">
                        {existingTrade ? `Modifying existing trade record (${existingTrade.symbol || 'Trade'}). Changes update this trade directly in your journal.` : "Enter trade metrics, import from broker CSV, or extract from screenshot."}
                      </p>
                    </div>
                    <button
                      type="button"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={handleSafeClose}
                      aria-label="Close trade log form"
                      className="relative z-20 p-2 rounded-xl bg-secondary/70 hover:bg-muted text-muted-foreground hover:text-foreground transition-all active:scale-95 cursor-pointer touch-manipulation shrink-0"
                    >
                      <X size={18} />
                    </button>

                    {/* Horizontal expanding close-confirmation bar (expands right-to-left inside the header) */}
                    <AnimatePresence>
                      {showDiscardConfirm && (
                        <motion.div
                          initial={{ scaleX: 0.15, opacity: 0 }}
                          animate={{ scaleX: 1, opacity: 1 }}
                          exit={{ scaleX: 0.15, opacity: 0 }}
                          transition={{ duration: 0.18, ease: "easeOut" }}
                          style={{ transformOrigin: "right center" }}
                          onPointerDown={(e) => e.stopPropagation()}
                          className="absolute inset-0 z-30 bg-card/98 backdrop-blur-sm px-3 sm:px-6 flex items-center justify-between gap-2"
                        >
                          <span className="text-xs font-semibold text-muted-foreground truncate hidden sm:inline">
                            Save incomplete trade?
                          </span>
                          <div className="flex items-center justify-end gap-1.5 sm:gap-2 flex-1">
                            <button
                              type="button"
                              onClick={() => {
                                const draft = buildCurrentDraft();
                                saveTradeDraft(draft);
                                setShowDiscardConfirm(false);
                                setIsOpen(false);
                                toast.success("Trade saved as draft");
                              }}
                              className="px-3 py-1.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 shrink-0"
                            >
                              <FileEdit size={13} />
                              <span>Save as Draft</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (activeDraftId) {
                                  deleteTradeDraft(activeDraftId);
                                  setActiveDraftId(null);
                                }
                                resetNewTradeForm();
                                setShowDiscardConfirm(false);
                                setIsOpen(false);
                              }}
                              className="px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 border border-rose-500/25 text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 shrink-0"
                            >
                              <Trash2 size={13} />
                              <span>Discard</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setShowDiscardConfirm(false)}
                              className="p-2 rounded-xl bg-secondary hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer shrink-0"
                              aria-label="Keep editing"
                              title="Keep editing"
                            >
                              <X size={16} />
                            </button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

              {/* Mobile Account & Currency Subheader */}
              <div className="flex sm:hidden items-center justify-between border-b border-border bg-secondary/30 px-3 py-2 gap-2 shrink-0">
                <MobileDropdown
                  label={
                    permittedProfiles.find(
                      (p) => p.id === targetAccount
                    )?.name || "Target Account"
                  }
                  icon={
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        targetAccount === "profile_1"
                          ? "bg-emerald-500"
                          : targetAccount === "profile_2"
                          ? "bg-blue-500"
                          : "bg-amber-500"
                      }`}
                    />
                  }
                  headerTitle="Target Account"
                  headerSubtitle="Choose account for this trade"
                  items={permittedProfiles.map((acc) => ({
                    id: acc.id,
                    label: acc.name,
                    badge: targetAccount === acc.id ? tradeCurrency : (acc.currency || tradeCurrency),
                    isSelected: targetAccount === acc.id,
                    onSelect: () => handleAccountChange(acc.id),
                  }))}
                />

                {/* Mobile Currency Switcher */}
                <div className="flex bg-secondary p-0.5 rounded-xl border border-border shadow-2xs">
                  {orderedCurrencies.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => handleCurrencyToggle(c)}
                      className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                        tradeCurrency === c ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {c === "USD" ? "USD ($)" : "INR (₹)"}
                    </button>
                  ))}
                </div>
              </div>

              {/* Desktop Account & Currency Switcher Bar (Preserved for sm+) */}
              <div className="hidden sm:flex flex-wrap items-center justify-between border-b border-border bg-secondary/30 px-6 py-2.5 gap-2 shrink-0 overflow-x-auto">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <span className="text-[11px] font-semibold text-muted-foreground uppercase shrink-0">
                    Account:
                  </span>
                  <div className="flex bg-secondary/80 p-1 rounded-lg border border-border/80 relative overflow-x-auto max-w-full items-center">
                    {permittedProfiles.map((acc, idx) => {
                      const isSelected = targetAccount === acc.id;
                      const accCurrency = isSelected ? tradeCurrency : (acc.currency || tradeCurrency);
                      const dotColor =
                        acc.id === "profile_1" || acc.slotNumber === 1 || idx === 0
                          ? "bg-emerald-500"
                          : acc.id === "profile_2" || acc.slotNumber === 2 || idx === 1
                          ? "bg-blue-500"
                          : "bg-amber-500";

                      return (
                        <button
                          key={acc.id}
                          type="button"
                          onClick={() => handleAccountChange(acc.id)}
                          className={`relative px-3 py-1.5 text-xs font-bold rounded-md transition-colors cursor-pointer shrink-0 ${
                            isSelected
                              ? "text-foreground"
                              : "text-muted-foreground hover:text-foreground"
                          }`}
                          title={`${acc.name} (${acc.marketType} • ${accCurrency})`}
                        >
                          {isSelected && (
                            <motion.div
                              layoutId="trade-modal-account-pill"
                              className="absolute inset-0 bg-card rounded-md shadow-xs border border-border/80"
                              transition={{ type: "spring", bounce: 0.15, duration: 0.45 }}
                            />
                          )}
                          <span className="relative z-10 flex items-center gap-1.5">
                            <span className={`w-2 h-2 rounded-full shrink-0 ${dotColor}`} />
                            <span>{acc.shortName || acc.name}</span>
                            <span className="text-[10px] opacity-60 font-mono">({accCurrency})</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Default Currency Switcher (Visible before CSV upload so user can choose default currency) */}
                {csvTrades.length === 0 && (
                  <div className="flex items-center gap-2 shrink-0 animate-in fade-in duration-200">
                    <span className="text-[11px] font-semibold text-muted-foreground uppercase">
                      Currency:
                    </span>
                    <div className="flex bg-secondary/80 p-0.5 rounded-lg border border-border relative">
                      {orderedCurrencies.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => handleCurrencyToggle(c)}
                          className={`relative px-2.5 py-1 text-xs font-bold rounded-md transition-colors cursor-pointer ${
                            tradeCurrency === c ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          {tradeCurrency === c && (
                            <motion.div
                              layoutId="trade-modal-header-currency-pill"
                              className="absolute inset-0 bg-card rounded-md shadow-xs border border-border/70"
                              transition={{ type: "spring", bounce: 0.15, duration: 0.35 }}
                            />
                          )}
                          <span className="relative z-10">
                            {c === "USD" ? "USD ($)" : "INR (₹)"}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Mode Tabs: Manual Entry | CSV Import | (AI Scan) (Shown for fresh trades) */}
              {!existingTrade && (
                <div className="flex items-center justify-between gap-2 border-b border-border bg-card px-3 sm:px-4 py-2 shrink-0">
                  {isFastLog ? (
                    <>
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/10 border border-primary/25 text-xs font-bold text-primary">
                          <Zap size={13} />
                          <span>Fast Log</span>
                        </span>
                        <span className="text-[11px] text-muted-foreground hidden sm:inline">
                          Essential fields only
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          playSound("toggle");
                          setIsFastLog(false);
                        }}
                        className="text-xs font-semibold text-muted-foreground hover:text-foreground px-2.5 py-1 rounded-lg border border-border bg-secondary/60 hover:bg-secondary transition-colors cursor-pointer"
                      >
                        Switch to Normal Log
                      </button>
                    </>
                  ) : (
                  <div className="flex items-center justify-between gap-2 w-full">
                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden sm:inline">
                      Entry Mode:
                    </span>
                    <div className="grid grid-cols-2 sm:flex w-full sm:w-auto bg-secondary/80 p-0.5 rounded-xl border border-border/70 relative">
                      {[
                        { id: "manual", label: "Manual Entry", icon: <FileText size={13} /> },
                        { id: "csv", label: "CSV File Import", icon: <FileSpreadsheet size={13} />, count: csvTrades.length, proOnly: !canUseCsvImport },
                      ].map((tab: any) => {
                        const isSelected = mobileActiveTab === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => {
                              playSound("toggle");
                              setMobileActiveTab(tab.id as any);
                              if (tab.id === "csv") setIngestionTab("CSV");
                            }}
                            className={`relative py-1.5 px-3 sm:px-3.5 text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer touch-manipulation ${
                              isSelected ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            {isSelected && (
                              <motion.div
                                layoutId="log-trade-tab-pill"
                                className="absolute inset-0 bg-card rounded-lg shadow-2xs border border-border/80"
                                transition={{ type: "spring", bounce: 0.15, duration: 0.35 }}
                              />
                            )}
                            <span className="relative z-10 flex items-center gap-1.5">
                              {tab.icon}
                              <span>{tab.label}</span>
                              {Boolean(tab.count) && (
                                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-primary/10 text-primary font-bold">
                                  {tab.count}
                                </span>
                              )}
                              {tab.proOnly && (
                                <span className="text-[9px] font-mono px-1.5 py-0.2 rounded-full bg-amber-500/15 text-amber-500 border border-amber-500/30 font-bold uppercase">
                                  Pro
                                </span>
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      playSound("toggle");
                      setMobileActiveTab("manual");
                      setIsFastLog(true);
                    }}
                    className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-primary hover:text-primary/80 px-2.5 py-1 rounded-lg border border-primary/25 bg-primary/5 hover:bg-primary/10 transition-colors cursor-pointer shrink-0"
                  >
                    <Zap size={12} />
                    <span>Fast Log</span>
                  </button>
                  </div>
                  )}
                </div>
              )}

              {/* Scrollable Form Body */}
              <div
                className="p-4 sm:p-6 overflow-y-auto custom-scrollbar flex-1 min-h-0 space-y-6"
                data-lenis-prevent="true"
                style={{ overscrollBehavior: "contain", WebkitOverflowScrolling: "touch" }}
              >
                {/* Always-accessible hidden file input for screenshot attachment without AI OCR */}
                <input
                  type="file"
                  ref={attachFileInputRef}
                  onChange={handleAttachOnlyFileChange}
                  accept="image/png,image/jpeg,image/webp,image/jpg"
                  className="hidden"
                />

                {/* Direct Screenshot Attachment Card (Simple Image Upload - No AI; hidden in Fast Log, available when editing) */}
                {((mobileActiveTab === "manual" && !isFastLog) || existingTrade) && (
                  <div className="rounded-2xl border border-border/80 bg-card p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <ImageIcon size={14} className="text-primary" />
                        <span className="text-xs font-bold text-foreground">
                          {existingTrade ? "Trade Chart Screenshot" : "Attach Chart / Execution Screenshot"}
                        </span>
                        <span className="text-[10px] text-muted-foreground font-mono">
                          (Chart / Execution Image)
                        </span>
                      </div>
                      {screenshotUrl && (
                        <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-md flex items-center gap-1">
                          <CheckCircle2 size={11} /> Attached
                        </span>
                      )}
                    </div>

                    {screenshotUrl ? (
                      <div className="rounded-xl border border-border bg-secondary/30 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            onClick={() => setIsLightboxOpen(true)}
                            className="relative aspect-video w-24 sm:w-32 rounded-lg overflow-hidden border border-border bg-black/60 shrink-0 cursor-pointer group shadow-2xs hover:ring-2 hover:ring-primary transition-all"
                            title="Click to enlarge trade screenshot"
                          >
                            <img
                              src={screenshotUrl}
                              alt="Trade Screenshot Preview"
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                            />
                            <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                              <span className="flex items-center gap-1 text-[10px] font-bold text-white bg-black/60 px-1.5 py-0.5 rounded backdrop-blur-xs">
                                <ZoomIn size={11} /> Enlarge
                              </span>
                            </div>
                          </div>

                          <div className="min-w-0">
                            <p className="text-xs font-bold text-foreground">Screenshot attached to trade</p>
                            <p className="text-[11px] text-muted-foreground mt-0.5 leading-relaxed line-clamp-2">
                              Stored directly with this trade record. Viewable anytime from your journal.
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-auto">
                          <button
                            type="button"
                            onClick={() => setIsLightboxOpen(true)}
                            className="px-2.5 py-1.5 rounded-lg bg-secondary hover:bg-secondary/80 border border-border text-xs font-semibold text-foreground flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                          >
                            <ZoomIn size={12} />
                            <span>Inspect</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => attachFileInputRef.current?.click()}
                            className="px-2.5 py-1.5 rounded-lg bg-secondary hover:bg-secondary/80 border border-border text-xs font-semibold text-foreground flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                          >
                            <UploadCloud size={12} />
                            <span>Replace</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setScreenshotUrl("");
                              if (attachFileInputRef.current) attachFileInputRef.current.value = "";
                              toast.info("Screenshot removed from trade");
                            }}
                            className="p-1.5 rounded-lg hover:bg-rose-500/10 text-muted-foreground hover:text-rose-500 transition-colors cursor-pointer"
                            title="Remove screenshot"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div
                        onClick={() => attachFileInputRef.current?.click()}
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          const file = e.dataTransfer.files?.[0];
                          if (file && file.type.startsWith("image/")) {
                            const fakeEvent = { target: { files: [file] } } as any;
                            handleAttachOnlyFileChange(fakeEvent);
                          }
                        }}
                        className="border-2 border-dashed border-border/80 hover:border-primary/50 rounded-xl p-4 sm:p-5 text-center hover:bg-secondary/30 transition-all cursor-pointer flex flex-col items-center justify-center gap-2 group"
                      >
                        <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center text-muted-foreground group-hover:text-primary group-hover:scale-105 transition-all">
                          <UploadCloud size={20} />
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-foreground">
                            Click to upload or drag &amp; drop chart screenshot
                          </p>
                          <p className="text-[11px] text-muted-foreground mt-0.5">
                            PNG, JPG, or WebP • Attach execution or chart image directly to this trade
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* DUAL INGESTION ZONE: SCREENSHOT OCR & CSV UPLOAD (Only shown when logging fresh trades, NEVER when editing) */}
                {!existingTrade && mobileActiveTab !== "manual" && (
                <div className="bg-secondary/40 border border-border/80 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between border-b border-border/60 pb-2">
                    <div className="flex items-center gap-2">
                      <FileSpreadsheet size={14} className="text-foreground" />
                      <span className="text-xs font-bold text-foreground uppercase tracking-wide">
                        Import Trades from CSV
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold rounded-md bg-secondary/80 border border-border/60 text-foreground">
                      <FileSpreadsheet size={13} />
                      <span>CSV File Import</span>
                    </div>
                  </div>

                  {/* CSV Tab */}
                  {ingestionTab === "CSV" && (
                    <div className="space-y-3.5">
                      {!canUseCsvImport ? (
                        <div className="border border-amber-500/30 bg-amber-500/5 rounded-xl p-5 flex flex-col items-center justify-center text-center gap-2">
                          <div className="w-10 h-10 rounded-full bg-amber-500/15 flex items-center justify-center text-amber-500 mb-0.5">
                            <FileSpreadsheet size={20} />
                          </div>
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-[10px] font-bold uppercase tracking-wider text-amber-500">
                            Pro &amp; Premium Feature
                          </div>
                          <h3 className="text-sm font-bold text-foreground">
                            CSV Trade Import Requires Pro or Premium
                          </h3>
                          <p className="text-xs text-muted-foreground max-w-md">
                            Essential plan includes Manual Trade Entry. Upgrade to Pro or Premium to bulk-import trades from any broker CSV statement.
                          </p>
                          <a
                            href="/dashboard/settings?tab=subscription"
                            onClick={() => setIsOpen(false)}
                            className="mt-1 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:opacity-90 transition-opacity"
                          >
                            Upgrade to Pro / Premium
                          </a>
                        </div>
                      ) : (
                      <>
                      <input
                        type="file"
                        ref={csvInputRef}
                        onChange={handleCSVChange}
                        multiple
                        accept=".csv,.tsv,.txt,.xlsx,.pdf,.html,.htm,.zip,text/csv,text/html,application/zip,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/pdf"
                        className="hidden"
                      />
                      {csvTrades.length === 0 ? (
                        <div
                          onClick={!isProcessing ? () => csvInputRef.current?.click() : undefined}
                          onDragOver={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            if (!isProcessing) setIsCsvDragging(true);
                          }}
                          onDragEnter={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            if (!isProcessing) setIsCsvDragging(true);
                          }}
                          onDragLeave={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setIsCsvDragging(false);
                          }}
                          onDrop={handleCsvDrop}
                          className={`border-2 border-dashed rounded-xl p-5 flex flex-col items-center justify-center text-center transition-all cursor-pointer group ${
                            isCsvDragging
                              ? "border-emerald-500 bg-emerald-500/10 scale-[1.01]"
                              : "border-emerald-500/30 hover:bg-emerald-500/5 hover:border-emerald-500/50"
                          }`}
                        >
                          {isProcessing ? (
                            <div className="flex flex-col items-center py-2">
                              <div className="w-8 h-8 border-3 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin mb-2" />
                              <p className="text-xs text-emerald-500 font-bold">{processStep || "Parsing CSV..."}</p>
                            </div>
                          ) : (
                            <>
                              <div className="w-10 h-10 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-500 mb-2 group-hover:scale-110 transition-transform">
                                <FileSpreadsheet size={20} />
                              </div>
                              <h3 className="text-sm font-bold text-foreground">
                                {isCsvDragging ? "Drop Statement or ZIP Here" : "Drop or Upload Broker Statement / ZIP"}
                              </h3>
                              <p className="text-xs text-muted-foreground mt-0.5 max-w-md">
                                Drag &amp; drop CSV, MT4/MT5 HTML, or ZIP archives to auto-detect trades, quantities, prices, fees, and timestamps.
                              </p>
                            </>
                          )}
                        </div>
                      ) : (
                        <div className="p-3.5 rounded-xl border border-emerald-500/30 bg-emerald-500/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
                              <FileSpreadsheet size={16} />
                            </div>
                            <div className="min-w-0">
                              <span className="text-xs font-bold text-foreground truncate block">
                                {csvFileName || "statement.csv"}
                              </span>
                              <span className="text-[10px] text-muted-foreground font-mono">
                                {csvTrades.length} Trades Parsed • {csvWinsCount}W / {csvLossesCount}L • Target: {(availableProfiles.length > 0 ? availableProfiles : getUserProfiles()).find((p) => p.id === targetAccount)?.name || "Primary Profile"}
                              </span>
                              {(csvDateFormatNote || csvParserWarnings.length > 0) && (
                                <div className="flex items-center gap-1.5 flex-wrap mt-1">
                                  {csvDateFormatNote && (
                                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-secondary text-muted-foreground border border-border">
                                      Dates: {csvDateFormatNote}
                                    </span>
                                  )}
                                  {csvDateOrderAmbiguous && (
                                    <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/30 text-[10px] font-mono">
                                      <span className="text-amber-600 dark:text-amber-400 font-semibold">
                                        Choose date format:
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => handleDateOrderChange("dmy")}
                                        className={`px-1.5 py-0.5 rounded border cursor-pointer transition-colors ${
                                          csvDateOrder !== "mdy"
                                            ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-500 font-bold"
                                            : "bg-secondary border-border text-muted-foreground hover:text-foreground"
                                        }`}
                                      >
                                        DD/MM
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDateOrderChange("mdy")}
                                        className={`px-1.5 py-0.5 rounded border cursor-pointer transition-colors ${
                                          csvDateOrder === "mdy"
                                            ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-500 font-bold"
                                            : "bg-secondary border-border text-muted-foreground hover:text-foreground"
                                        }`}
                                      >
                                        MM/DD
                                      </button>
                                    </div>
                                  )}
                                  {csvParserWarnings.length > 0 && (
                                    <span
                                      title={csvParserWarnings.slice(0, 5).join("\n")}
                                      className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/25 inline-flex items-center gap-1"
                                    >
                                      <AlertTriangle size={10} />
                                      {csvParserWarnings.length} check{csvParserWarnings.length > 1 ? "s" : ""}
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => csvInputRef.current?.click()}
                              className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-secondary border border-border text-foreground hover:bg-secondary/80 transition-colors cursor-pointer"
                            >
                              Upload Different
                            </button>
                            <button
                              type="button"
                              onClick={handleClearCsv}
                              className="p-1 rounded-lg text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                              title="Clear CSV"
                            >
                              <X size={14} />
                            </button>
                          </div>
                        </div>
                      )}
                      </>
                      )}
                    </div>
                  )}
                </div>
                )}

                {/* MULTI-TRADE CSV BATCH INSPECTOR & DROPDOWN (Displays whenever CSV trades are present) */}
                {csvTrades.length > 0 && (
                  <div className="p-4 rounded-2xl border border-emerald-500/30 bg-card shadow-sm space-y-3.5 relative">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/80 pb-2.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                        <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                          CSV Multi-Trade Inspector
                        </span>
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                          {selectedCsvTradesCount} of {csvTrades.length} Selected
                        </span>
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-secondary text-foreground border border-border">
                          Target Account: {(availableProfiles.length > 0 ? availableProfiles : getUserProfiles()).find((p) => p.id === targetAccount)?.name || "Primary Profile"}
                        </span>
                        {csvDuplicatesCount > 0 && (
                          <span
                            className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/25 flex items-center gap-1"
                            title={`${csvDuplicatesCount} trade rows are identical to earlier rows in this CSV and auto-unchecked`}
                          >
                            <AlertTriangle size={10} />
                            {csvDuplicatesCount} CSV Duplicate{csvDuplicatesCount > 1 ? "s" : ""}
                          </span>
                        )}
                        {alreadyLoggedCount > 0 && (
                          <span
                            className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/25 flex items-center gap-1"
                            title={`${alreadyLoggedCount} trades were already logged in your Journal previously and auto-unchecked`}
                          >
                            <CheckCircle2 size={10} />
                            {alreadyLoggedCount} Already Logged
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3 text-xs shrink-0 whitespace-nowrap">
                        {totalDuplicatesCount > 0 && (
                          <button
                            type="button"
                            onClick={handleSelectUniqueOnly}
                            className="text-[11px] font-bold text-primary hover:underline flex items-center gap-1 cursor-pointer whitespace-nowrap"
                            title="Auto-select only unique trades and exclude duplicates"
                          >
                            <span>Select Unique Only ({uniqueTradesCount})</span>
                          </button>
                        )}
                        <span className="text-muted-foreground whitespace-nowrap">Batch Net P&amp;L:</span>
                        <span className={`font-mono font-bold whitespace-nowrap ${totalSelectedCsvPnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                          {totalSelectedCsvPnl >= 0 ? "+" : ""}
                          {formatNumberSystem(totalSelectedCsvPnl, tradeCurrency)}
                        </span>
                      </div>
                    </div>

                    {/* THE TRADE DROPDOWN SELECTOR (The central request!) */}
                    <div className="space-y-1.5" ref={csvDropdownRef}>
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider block">
                          Select Trade from CSV to View / Edit in Form:
                        </label>

                        {/* Optional Camera Button to attach screenshot to chosen CSV trade */}
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              targetCsvIndexRef.current = selectedCsvIndex;
                              attachFileInputRef.current?.click();
                            }}
                            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                              screenshotUrl
                                ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/30 hover:bg-emerald-500/20"
                                : "bg-secondary hover:bg-secondary/80 text-foreground border-border"
                            }`}
                            title={screenshotUrl ? "Replace screenshot for this trade" : "Attach chart screenshot to this trade"}
                          >
                            <Camera size={13} className={screenshotUrl ? "text-emerald-500" : "text-muted-foreground"} />
                            <span>{screenshotUrl ? "Chart Attached" : "+ Attach Screenshot"}</span>
                          </button>
                          {screenshotUrl && (
                            <>
                              <button
                                type="button"
                                onClick={() => setIsLightboxOpen(true)}
                                className="p-1 rounded-lg bg-secondary hover:bg-secondary/80 text-muted-foreground hover:text-foreground text-xs border border-border cursor-pointer"
                                title="Enlarge screenshot"
                              >
                                <ZoomIn size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setScreenshotUrl("");
                                  if (attachFileInputRef.current) attachFileInputRef.current.value = "";
                                  setCsvTrades((prev) =>
                                    prev.map((t, i) => (i === selectedCsvIndex ? { ...t, screenshotUrl: undefined } : t))
                                  );
                                  toast.info("Screenshot removed");
                                }}
                                className="p-1 rounded-lg hover:bg-rose-500/10 text-muted-foreground hover:text-rose-500 text-xs border border-transparent transition-colors cursor-pointer"
                                title="Remove screenshot"
                              >
                                <X size={13} />
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      {screenshotUrl && (
                        <div className="flex items-center gap-2.5 p-2 rounded-xl border border-emerald-500/25 bg-emerald-500/5">
                          <button
                            type="button"
                            onClick={() => setIsLightboxOpen(true)}
                            className="relative aspect-video w-20 rounded-lg overflow-hidden border border-border bg-black/60 shrink-0 cursor-pointer group"
                            title="Tap to preview full chart"
                          >
                            <img
                              src={screenshotUrl}
                              alt="Attached trade chart preview"
                              className="w-full h-full object-cover"
                            />
                          </button>
                          <div className="min-w-0 flex-1">
                            <p className="text-[11px] font-semibold text-foreground truncate">
                              Chart attached ({currentCsvTrade?.symbol || symbol || "Trade"})
                            </p>
                            <button
                              type="button"
                              onClick={() => setIsLightboxOpen(true)}
                              className="text-[10px] font-semibold text-primary hover:underline cursor-pointer"
                            >
                              Tap to preview full image
                            </button>
                          </div>
                        </div>
                      )}

                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setIsCsvDropdownOpen(!isCsvDropdownOpen)}
                          className="w-full flex items-center justify-between p-3 rounded-xl border border-border bg-secondary/40 hover:bg-secondary/60 text-left transition-all cursor-pointer group"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-foreground text-background shrink-0">
                              #{selectedCsvIndex + 1}
                            </span>
                            <span className="font-bold text-sm text-foreground truncate">
                              {currentCsvTrade?.symbol}
                            </span>
                            <span className={`text-[9px] font-mono font-bold px-1.5 py-0.2 rounded border shrink-0 ${
                              (currentCsvTrade?.currency || tradeCurrency) === "INR"
                                ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30"
                                : "bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30"
                            }`}>
                              {currentCsvTrade?.currency || tradeCurrency}
                            </span>
                            <span className={`text-[10px] font-mono font-bold px-1.5 py-0.2 rounded shrink-0 ${
                              currentCsvTrade?.side === "LONG" ? "bg-emerald-500/10 text-emerald-500" : "bg-rose-500/10 text-rose-500"
                            }`}>
                              {currentCsvTrade?.side}
                            </span>
                            <span className="text-xs text-muted-foreground font-mono hidden sm:inline">
                              Qty: {currentCsvTrade?.size}
                            </span>
                            {currentCsvTrade?.entryPrice !== null && (
                              <span className="text-xs text-muted-foreground font-mono hidden sm:inline">
                                @ {currentCsvTrade?.entryPrice} → {currentCsvTrade?.exitPrice ?? "--"}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            <span className={`text-xs font-mono font-bold ${
                              (currentCsvTrade?.realizedPnl ?? 0) >= 0 ? "text-emerald-500" : "text-rose-500"
                            }`}>
                              {(currentCsvTrade?.realizedPnl ?? 0) >= 0 ? "+" : ""}
                              {formatNumberSystem(currentCsvTrade?.realizedPnl ?? 0, currentCsvTrade?.currency || tradeCurrency)}
                            </span>
                            <ChevronDown
                              size={16}
                              className={`text-muted-foreground transition-transform duration-200 ${
                                isCsvDropdownOpen ? "rotate-180 text-foreground" : ""
                              }`}
                            />
                          </div>
                        </button>

                        {/* Floating Dropdown Menu */}
                        <AnimatePresence>
                          {isCsvDropdownOpen && (
                            <motion.div
                              initial={{ opacity: 0, y: -6, scale: 0.98 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              exit={{ opacity: 0, y: -6, scale: 0.98 }}
                              transition={{ duration: 0.15 }}
                              className="absolute left-0 right-0 top-full mt-2 z-50 rounded-2xl border border-border bg-card/95 backdrop-blur-md shadow-2xl p-2.5 space-y-2 max-h-80 flex flex-col"
                            >
                              {/* Search & Bulk Select Controls */}
                              <div className="flex items-center justify-between gap-2 border-b border-border/70 pb-2">
                                <div className="relative flex-1">
                                  <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                                  <input
                                    type="text"
                                    placeholder="Filter by symbol, direction..."
                                    value={csvSearchFilter}
                                    onChange={(e) => setCsvSearchFilter(e.target.value)}
                                    className="w-full pl-8 pr-2 py-1 text-xs bg-secondary/50 border border-border rounded-lg outline-none focus:border-foreground"
                                  />
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0 text-[11px] font-semibold">
                                  <button
                                    type="button"
                                    onClick={() => handleToggleAllCsvTrades(true)}
                                    className="px-2 py-1 rounded bg-secondary hover:bg-secondary/80 text-foreground transition-colors cursor-pointer"
                                  >
                                    All
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleToggleAllCsvTrades(false)}
                                    className="px-2 py-1 rounded bg-secondary hover:bg-secondary/80 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                                  >
                                    None
                                  </button>
                                </div>
                              </div>

                              {/* Scrollable Trades List */}
                              <div className="overflow-y-auto space-y-1.5 pr-1 flex-1 custom-scrollbar">
                                {filteredCsvTrades.map((t) => {
                                  const origIdx = csvTrades.findIndex((x) => x.id === t.id);
                                  const isSelected = origIdx === selectedCsvIndex;
                                  return (
                                    <div
                                      key={t.id}
                                      onClick={() => handleSelectCsvTrade(origIdx)}
                                      className={`p-2.5 rounded-xl border flex items-center justify-between gap-3 text-xs transition-all cursor-pointer ${
                                        isSelected
                                          ? "bg-secondary border-foreground/30 shadow-xs"
                                          : "bg-card hover:bg-secondary/40 border-border/70"
                                      }`}
                                    >
                                      <div className="flex items-center gap-2.5 min-w-0">
                                        {/* Batch inclusion checkbox */}
                                        <button
                                          type="button"
                                          onClick={(e) => handleToggleTradeSelection(origIdx, e)}
                                          className={`w-4 h-4 rounded border flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                                            t.selected
                                              ? "bg-foreground border-foreground text-background"
                                              : "border-border hover:border-foreground/60"
                                          }`}
                                          title={t.selected ? "Included in batch log" : "Excluded from batch log"}
                                        >
                                          {t.selected && <Check size={11} strokeWidth={3} />}
                                        </button>

                                        <span className="text-[10px] font-mono text-muted-foreground w-4 shrink-0">
                                          #{origIdx + 1}
                                        </span>

                                        <div className="min-w-0">
                                          <div className="flex items-center gap-1.5">
                                            <span className="font-bold text-foreground truncate">
                                              {t.symbol}
                                            </span>
                                            <span className={`text-[9px] font-mono font-bold px-1.5 py-0.2 rounded border shrink-0 ${
                                              (t.currency || tradeCurrency) === "INR"
                                                ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30"
                                                : "bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30"
                                            }`}>
                                              {t.currency || tradeCurrency}
                                            </span>
                                            <span className={`text-[9px] font-mono font-bold px-1.5 py-0.2 rounded ${
                                              t.side === "LONG" ? "bg-emerald-500/10 text-emerald-500" : "bg-rose-500/10 text-rose-500"
                                            }`}>
                                              {t.side}
                                            </span>
                                            {isSelected && (
                                              <span className="text-[9px] font-mono font-bold px-1 py-0.2 rounded bg-foreground text-background">
                                                Editing
                                              </span>
                                            )}
                                            {t.screenshotUrl && (
                                              <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-emerald-500/10 text-emerald-500 flex items-center gap-0.5">
                                                <Camera size={10} /> Chart
                                              </span>
                                            )}
                                            {t.duplicateInfo?.duplicateType === "CSV_DUPLICATE" && (
                                              <span
                                                className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/25 shrink-0"
                                                title={t.duplicateInfo.message}
                                              >
                                                Dup of #{t.duplicateInfo.duplicateOfIndex !== undefined ? t.duplicateInfo.duplicateOfIndex + 1 : ""}
                                              </span>
                                            )}
                                            {t.duplicateInfo?.duplicateType === "ALREADY_LOGGED" && (
                                              <span
                                                className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-purple-500/15 text-purple-600 dark:text-purple-400 border border-purple-500/25 shrink-0"
                                                title={t.duplicateInfo.message}
                                              >
                                                In Journal
                                              </span>
                                            )}
                                          </div>
                                          <div className="text-[10px] text-muted-foreground font-mono mt-0.5 flex items-center gap-1">
                                            <span>Qty: {t.size}</span>
                                            <span>•</span>
                                            <span>{t.entryPrice ?? "--"} → {t.exitPrice ?? "--"}</span>
                                          </div>
                                        </div>
                                      </div>

                                      <div className="text-right shrink-0">
                                        <span className={`font-mono font-bold block ${
                                          (t.realizedPnl ?? 0) >= 0 ? "text-emerald-500" : "text-rose-500"
                                        }`}>
                                          {(t.realizedPnl ?? 0) >= 0 ? "+" : ""}
                                          {formatNumberSystem(t.realizedPnl ?? 0, t.currency || tradeCurrency)}
                                        </span>
                                        <span className="text-[9px] text-muted-foreground font-mono">
                                          {t.entryTime ? new Date(t.entryTime).toLocaleDateString() : ""}
                                        </span>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>

                    {/* Duplicate Warning Banner */}
                    {currentCsvTrade?.duplicateInfo?.isDuplicate && (
                      <div className={`p-3 rounded-xl border flex items-start gap-2.5 text-xs transition-all ${
                        currentCsvTrade.duplicateInfo.duplicateType === "ALREADY_LOGGED"
                          ? "bg-purple-500/10 border-purple-500/30 text-purple-700 dark:text-purple-300"
                          : "bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300"
                      }`}>
                        <AlertTriangle size={16} className={`shrink-0 mt-0.5 ${
                          currentCsvTrade.duplicateInfo.duplicateType === "ALREADY_LOGGED" ? "text-purple-500" : "text-amber-500"
                        }`} />
                        <div className="flex-1 min-w-0">
                          <span className="font-bold block text-foreground">
                            {currentCsvTrade.duplicateInfo.duplicateType === "ALREADY_LOGGED"
                              ? "Trade Already Logged in Journal"
                              : "Duplicate Trade Row Detected in CSV"}
                          </span>
                          <p className="text-[11px] opacity-90 mt-0.5 font-mono leading-relaxed">
                            {currentCsvTrade.duplicateInfo.message}
                          </p>
                          <p className="text-[10px] text-muted-foreground mt-1">
                            This trade is automatically excluded from batch logging to avoid duplicate and redundant data.
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Table View Toggle */}
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setCsvTableRenderLimit(50);
                          setIsCsvTableExpanded(!isCsvTableExpanded);
                        }}
                        className="text-xs font-semibold text-muted-foreground hover:text-foreground flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        {isCsvTableExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                        <span>
                          {isCsvTableExpanded ? "Hide Full Trades Table" : `View Full Table (${csvTrades.length} Trades)`}
                        </span>
                      </button>

                      {isCsvTableExpanded && (
                        <div
                          data-lenis-prevent="true"
                          onScroll={(e) => {
                            const el = e.currentTarget;
                            if (
                              csvTableRenderLimit < csvTrades.length &&
                              el.scrollTop + el.clientHeight >= el.scrollHeight - 120
                            ) {
                              setCsvTableRenderLimit((prev) => Math.min(csvTrades.length, prev + 50));
                            }
                          }}
                          className="mt-2.5 border border-border rounded-xl overflow-auto max-h-60 overscroll-contain custom-scrollbar bg-card"
                        >
                          <table className="w-full text-left text-xs border-collapse">
                            <thead className="bg-secondary border-b border-border text-[10px] uppercase font-mono text-muted-foreground sticky top-0 z-20 shadow-[0_1px_0_0_var(--border)]">
                              <tr className="bg-secondary">
                                <th className="py-2 px-3 w-8 bg-secondary">
                                  <input
                                    type="checkbox"
                                    checked={csvTrades.length > 0 && csvTrades.every((t) => t.selected)}
                                    onChange={(e) => handleToggleAllCsvTrades(e.target.checked)}
                                    className="cursor-pointer"
                                  />
                                </th>
                                <th className="py-2 px-3 bg-secondary">#</th>
                                <th className="py-2 px-3 bg-secondary">Symbol</th>
                                <th className="py-2 px-3 bg-secondary">Side</th>
                                <th className="py-2 px-3 bg-secondary">Status</th>
                                <th className="py-2 px-3 bg-secondary">Qty</th>
                                <th className="py-2 px-3 bg-secondary">Entry</th>
                                <th className="py-2 px-3 bg-secondary">Exit</th>
                                <th className="py-2 px-3 text-right bg-secondary">P&amp;L</th>
                                <th className="py-2 px-3 text-center bg-secondary">Chart</th>
                                <th className="py-2 px-3 text-right bg-secondary">Action</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                              {csvTrades.slice(0, csvTableRenderLimit).map((t, idx) => (
                                <CsvTradeRow
                                  key={t.id || idx}
                                  t={t}
                                  idx={idx}
                                  isSelected={idx === selectedCsvIndex}
                                  tradeCurrency={tradeCurrency}
                                  onToggleSelection={handleToggleTradeSelection}
                                  onSelectTrade={handleSelectCsvTrade}
                                  onOpenLightbox={handleOpenCsvLightbox}
                                  onAttachChart={handleAttachChartToCsvTrade}
                                  onToggleCurrency={handleToggleTradeCurrencyInRow}
                                />
                              ))}
                            </tbody>
                          </table>
                          {csvTableRenderLimit < csvTrades.length && (
                            <div className="py-2 px-3 text-center border-t border-border bg-secondary/40">
                              <button
                                type="button"
                                onClick={() => setCsvTableRenderLimit((prev) => Math.min(csvTrades.length, prev + 100))}
                                className="text-[11px] font-mono font-semibold text-primary hover:underline cursor-pointer"
                              >
                                Showing {csvTableRenderLimit} of {csvTrades.length} trades — Scroll or click to load more
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* CONDITIONAL TRADING FIELDS WITH MAGNETIC TRANSITION */}
                <AnimatePresence mode="wait">
                  {tradeMode === "NORMAL" ? (
                    <motion.div key="normal-fields" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }} className="space-y-4">
                    <div className="border-b border-border/60 pb-1 flex justify-between items-center">
                      <h4 className="text-xs font-bold text-foreground uppercase tracking-widest flex items-center gap-1.5">
                        <Activity size={13} className="text-primary" /> Execution Details
                      </h4>
                      <div className="flex items-center gap-2">
                        {/* Attach Screenshot Triggers (1 for Essential/Pro, up to 2 for Premium) */}
                        <button
                          type="button"
                          onClick={() => {
                            targetCsvIndexRef.current = null;
                            attachSlotRef.current = 0;
                            attachFileInputRef.current?.click();
                          }}
                          className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold border flex items-center gap-1 transition-all cursor-pointer ${
                            screenshotUrl
                              ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/30"
                              : "bg-secondary hover:bg-secondary/80 text-muted-foreground hover:text-foreground border-border"
                          }`}
                          title="Attach execution or chart screenshot"
                        >
                          <Camera size={12} className={screenshotUrl ? "text-emerald-500" : "text-muted-foreground"} />
                          <span>
                            {screenshotUrl
                              ? extraScreenshotUrl && userTier === "premium"
                                ? "2 Charts ✓"
                                : "Chart 1 ✓"
                              : "+ Chart"}
                          </span>
                        </button>
                        {userTier === "premium" && screenshotUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              targetCsvIndexRef.current = null;
                              attachSlotRef.current = 1;
                              attachFileInputRef.current?.click();
                            }}
                            className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold border flex items-center gap-1 transition-all cursor-pointer ${
                              extraScreenshotUrl
                                ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/30"
                                : "bg-secondary hover:bg-secondary/80 text-muted-foreground hover:text-foreground border-border"
                            }`}
                            title="Attach a 2nd chart screenshot for this trade (Premium)"
                          >
                            <Camera size={12} className={extraScreenshotUrl ? "text-emerald-500" : "text-muted-foreground"} />
                            <span>{extraScreenshotUrl ? "Replace #2" : "+ 2nd Chart"}</span>
                          </button>
                        )}
                        <span className="text-[11px] text-muted-foreground font-mono hidden sm:inline">
                          {symbol || "UNTITLED"} • {side}
                        </span>
                      </div>
                    </div>

                    {screenshotUrl && csvTrades.length === 0 && (
                      <div className="flex items-center gap-2.5 p-2 rounded-xl border border-emerald-500/25 bg-emerald-500/5">
                        <button
                          type="button"
                          onClick={() => setIsLightboxOpen(true)}
                          className="relative aspect-video w-20 rounded-lg overflow-hidden border border-border bg-black/60 shrink-0 cursor-pointer"
                          title="Tap to preview full chart"
                        >
                          <img
                            src={screenshotUrl}
                            alt="Attached chart preview"
                            className="w-full h-full object-cover"
                          />
                        </button>
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-semibold text-foreground truncate">
                            Chart screenshot attached
                          </p>
                          <button
                            type="button"
                            onClick={() => setIsLightboxOpen(true)}
                            className="text-[10px] font-semibold text-primary hover:underline cursor-pointer"
                          >
                            Tap to preview
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setScreenshotUrl("");
                            if (attachFileInputRef.current) attachFileInputRef.current.value = "";
                          }}
                          className="p-1.5 rounded-lg hover:bg-rose-500/10 text-muted-foreground hover:text-rose-500 transition-colors cursor-pointer"
                          aria-label="Remove chart screenshot"
                        >
                          <X size={13} />
                        </button>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                      {/* Row 1: Market Type, Asset / Symbol */}
                      <div className="sm:col-span-1 lg:col-span-1">
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider flex items-center justify-between">
                          <span>Market Type *</span>
                          <span className="text-[9px] text-primary font-mono">
                            {marketType === "Others" && othersPnlMode === "manual"
                              ? "Manual P&L"
                              : `${multiplier}x`}
                          </span>
                        </label>
                        <select
                          value={marketType}
                          onChange={(e) => handleMarketTypeChange(e.target.value as MarketTypeOption)}
                          className="w-full px-3 py-2 bg-secondary/30 border border-border rounded-xl text-base sm:text-sm outline-none focus:border-primary text-foreground font-semibold cursor-pointer h-[38px]"
                        >
                          {MARKET_TYPE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value} className="bg-card text-foreground">
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-1 lg:col-span-1">
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                          Asset / Symbol *
                        </label>
                        <div className="relative">
                          <Activity className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} />
                          <input
                            value={symbol}
                            onChange={(e) => {
                              const nextSym = e.target.value.toUpperCase();
                              setSymbol(nextSym);
                              if (
                                marketType === "Forex" ||
                                marketType === "Commodities" ||
                                marketType === "Futures" ||
                                marketType === "Index"
                              ) {
                                setMultiplier(String(resolveMarketMultiplier(marketType, nextSym)));
                              }
                            }}
                            type="text"
                            placeholder="e.g. XAUUSD, RELIANCE, NIFTY, BTC"
                            className="w-full pl-9 pr-3 py-2 bg-secondary/30 border border-border rounded-xl text-base sm:text-sm outline-none focus:border-primary text-foreground font-semibold"
                          />
                        </div>
                      </div>

                      {/* Currency (1 col on lg) */}
                      <div className="sm:col-span-1 lg:col-span-1">
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider flex items-center justify-between">
                          <span>Currency *</span>
                          {csvTrades.length > 0 && (
                            <span className="text-[9px] text-emerald-500 font-semibold lowercase">Per-trade</span>
                          )}
                        </label>
                        <div className="flex bg-secondary/80 p-0.5 rounded-xl border border-border relative h-[38px] items-center">
                          {orderedCurrencies.map((curr) => {
                            const isSelected = tradeCurrency === curr;
                            return (
                              <button
                                key={curr}
                                type="button"
                                onClick={() => handleTradeCurrencyChange(curr)}
                                className={`relative flex-1 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer text-center ${
                                  isSelected ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                                }`}
                              >
                                {isSelected && (
                                  <motion.div
                                    layoutId="execution-normal-currency-pill"
                                    className="absolute inset-0 bg-card rounded-lg shadow-xs border border-border/80"
                                    transition={{ type: "spring", bounce: 0.15, duration: 0.35 }}
                                  />
                                )}
                                <span className="relative z-10 font-mono">
                                  {curr === "USD" ? "USD ($)" : "INR (₹)"}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Timeframe (1 col) - Normal Log only */}
                      {(!isFastLog || Boolean(existingTrade)) && (
                      <div className="sm:col-span-1 lg:col-span-1">
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider flex items-center justify-between">
                          <span>Timeframe *</span>
                          <span className="text-[9px] text-emerald-500 font-semibold lowercase">Auto-filled</span>
                        </label>
                        <div className="flex gap-1.5 items-center">
                          <input
                            value={timeframe}
                            onChange={(e) => setTimeframe(e.target.value)}
                            type="text"
                            placeholder="5m"
                            className="w-16 px-2.5 py-2 bg-secondary/30 border border-border rounded-xl text-xs outline-none focus:border-foreground/30 text-foreground font-mono font-semibold"
                          />
                          <div className="flex gap-1 flex-wrap">
                            {["1m", "3m", "5m", "15m", "30m", "45m", "1h", "4h", "1D"].map((tf) => (
                              <button
                                key={tf}
                                type="button"
                                onClick={() => setTimeframe(tf)}
                                className={`px-1.5 py-1 text-[9px] font-bold rounded-md border transition-all ${
                                  (timeframe || "").toLowerCase() === tf.toLowerCase()
                                    ? "bg-secondary text-foreground border-border shadow-xs"
                                    : "text-muted-foreground border-transparent hover:text-foreground hover:bg-secondary/50"
                                }`}
                              >
                                {tf}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                      )}

                      {/* Direction / Side (1 col) */}
                      <div className="sm:col-span-1 lg:col-span-1">
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                          Direction / Side *
                        </label>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setSide("LONG");
                              if (stopLoss.trim() !== "") setRiskAmount("");
                              if (target.trim() !== "") setPlannedReward("");
                            }}
                            className={`py-2 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                              side === "LONG"
                                ? "bg-emerald-500/15 text-emerald-500 border-emerald-500/40 shadow-xs"
                                : "bg-secondary text-muted-foreground border-border hover:bg-secondary/80"
                            }`}
                          >
                            Buy / Long
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSide("SHORT");
                              if (stopLoss.trim() !== "") setRiskAmount("");
                              if (target.trim() !== "") setPlannedReward("");
                            }}
                            className={`py-2 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                              side === "SHORT"
                                ? "bg-rose-500/15 text-rose-500 border-rose-500/40 shadow-xs"
                                : "bg-secondary text-muted-foreground border-border hover:bg-secondary/80"
                            }`}
                          >
                            Sell / Short
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                          Trade Type
                        </label>
                        <select
                          value={tradeType}
                          onChange={(e) => setTradeType(e.target.value)}
                          className="w-full px-3 py-2 bg-secondary/30 border border-border rounded-xl text-base sm:text-sm outline-none focus:border-primary text-foreground font-semibold cursor-pointer h-[38px]"
                        >
                          <option value="Scalp" className="bg-card text-foreground">Scalp</option>
                          <option value="Day" className="bg-card text-foreground">Day / Intraday</option>
                          <option value="Swing" className="bg-card text-foreground">Swing</option>
                          <option value="Positional" className="bg-card text-foreground">Positional</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider flex items-center justify-between">
                          <span>Multiplier</span>
                          <span className="text-[9px] font-mono text-muted-foreground/80">
                            {isEditableMultiplierMarket ? "Editable" : "Fixed"}
                          </span>
                        </label>
                        <input
                          value={multiplier}
                          onChange={(e) => {
                            if (isEditableMultiplierMarket) {
                              setMultiplier(e.target.value);
                            }
                          }}
                          readOnly={!isEditableMultiplierMarket}
                          disabled={!isEditableMultiplierMarket}
                          type="number"
                          step="any"
                          placeholder="1"
                          className={`w-full px-3 py-2 border border-border rounded-xl text-base sm:text-sm outline-none font-mono font-semibold h-[38px] ${
                            isEditableMultiplierMarket
                              ? "bg-secondary/30 focus:border-primary text-foreground"
                              : "bg-secondary/60 text-muted-foreground cursor-not-allowed opacity-80"
                          }`}
                        />
                      </div>

                      {/* Row 2: Quantity, Entry, Exit */}
                      <div>
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                          Quantity / Lots *
                        </label>
                        <div className="relative">
                          <Hash className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} />
                          <input
                            value={size}
                            onChange={(e) => {
                              setSize(e.target.value);
                              if (stopLoss.trim() !== "") setRiskAmount("");
                              if (target.trim() !== "") setPlannedReward("");
                            }}
                            type="number"
                            step="any"
                            placeholder="1"
                            className="w-full pl-9 pr-3 py-2 bg-secondary/30 border border-border rounded-xl text-base sm:text-sm outline-none focus:border-primary text-foreground font-mono"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                          Entry Price ({tradeCurrency === "USD" ? "$" : "₹"}) *
                        </label>
                        <div className="relative">
                          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground font-mono select-none">
                            {tradeCurrency === "USD" ? "$" : "₹"}
                          </span>
                          <input
                            value={entryPrice}
                            onChange={(e) => {
                              setEntryPrice(e.target.value);
                              if (stopLoss.trim() !== "") setRiskAmount("");
                              if (target.trim() !== "") setPlannedReward("");
                            }}
                            type="number"
                            step="any"
                            placeholder="0.00"
                            className="w-full pl-9 pr-3 py-2 bg-secondary/30 border border-border rounded-xl text-base sm:text-sm outline-none focus:border-primary text-foreground font-mono font-semibold"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                          Exit Price ({tradeCurrency === "USD" ? "$" : "₹"}) *
                        </label>
                        <div className="relative">
                          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground font-mono select-none">
                            {tradeCurrency === "USD" ? "$" : "₹"}
                          </span>
                          <input
                            value={exitPrice}
                            onChange={(e) => setExitPrice(e.target.value)}
                            type="number"
                            step="any"
                            placeholder="0.00"
                            className="w-full pl-9 pr-3 py-2 bg-secondary/30 border border-border rounded-xl text-base sm:text-sm outline-none focus:border-primary text-foreground font-mono font-semibold"
                          />
                        </div>
                      </div>

                      {/* Others / Custom P&L Mode Selector */}
                      {marketType === "Others" && (
                        <div className="sm:col-span-2 lg:col-span-4 p-3 rounded-xl border border-border bg-secondary/25 space-y-2.5">
                          <label className="block text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                            Profit &amp; Loss Calculation
                          </label>
                          <div className="flex flex-wrap gap-3 text-xs font-semibold">
                            <button
                              type="button"
                              onClick={() => setOthersPnlMode("manual")}
                              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border cursor-pointer transition-colors ${
                                othersPnlMode === "manual"
                                  ? "bg-primary/10 border-primary text-foreground"
                                  : "bg-card border-border text-muted-foreground hover:text-foreground"
                              }`}
                            >
                              <span className={`w-2.5 h-2.5 rounded-full border ${othersPnlMode === "manual" ? "bg-primary border-primary" : "border-muted-foreground"}`} />
                              Enter Actual P&amp;L
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOthersPnlMode("linear");
                                setManualNetPnl("");
                              }}
                              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border cursor-pointer transition-colors ${
                                othersPnlMode === "linear"
                                  ? "bg-primary/10 border-primary text-foreground"
                                  : "bg-card border-border text-muted-foreground hover:text-foreground"
                              }`}
                            >
                              <span className={`w-2.5 h-2.5 rounded-full border ${othersPnlMode === "linear" ? "bg-primary border-primary" : "border-muted-foreground"}`} />
                              Calculate Using Contract Size (Linear)
                            </button>
                          </div>
                          {othersPnlMode === "manual" ? (
                            <p className="text-[11px] text-muted-foreground">
                              Enter the exact net profit or loss shown by your broker in the Net P&amp;L field below.
                            </p>
                          ) : (
                            <div className="pt-1 max-w-xs">
                              <label className="block text-[10px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                                Contract Size / Multiplier
                              </label>
                              <input
                                value={multiplier}
                                onChange={(e) => setMultiplier(e.target.value)}
                                type="number"
                                step="any"
                                placeholder="1"
                                className="w-full px-3 py-1.5 bg-secondary/30 border border-border rounded-lg text-sm outline-none focus:border-primary text-foreground font-mono"
                              />
                            </div>
                          )}
                        </div>
                      )}

                      {/* Brokerage & Fees — always shown in both Fast Log and Normal Log so Analytics stays accurate */}
                      <div>
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                          Brokerage &amp; Fees ({tradeCurrency === "USD" ? "$" : "₹"})
                        </label>
                        <input
                          value={fees}
                          onChange={(e) => setFees(e.target.value)}
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          className="w-full px-3 py-2 bg-secondary/30 border border-border rounded-xl text-base sm:text-sm outline-none focus:border-primary text-foreground font-mono"
                        />
                      </div>

                      {/* Row 3: Stop Loss, Take Profit, Calculated P&L Preview (Normal Log only) */}
                      {(!isFastLog || Boolean(existingTrade)) && (
                      <>
                      <div>
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                          Stop Loss (SL)
                        </label>
                        <div className="relative">
                          <Target className="absolute left-3 top-1/2 -translate-y-1/2 text-rose-500/70" size={14} />
                          <input
                            value={stopLoss}
                            onChange={(e) => {
                              setStopLoss(e.target.value);
                              if (e.target.value.trim() !== "") setRiskAmount("");
                            }}
                            type="number"
                            step="any"
                            placeholder="Optional"
                            className="w-full pl-9 pr-3 py-2 bg-secondary/30 border border-border rounded-xl text-base sm:text-sm outline-none focus:border-foreground/30 text-foreground font-mono font-semibold"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                          Take Profit (TP)
                        </label>
                        <div className="relative">
                          <Target className="absolute left-3 top-1/2 -translate-y-1/2 text-emerald-500/70" size={14} />
                          <input
                            value={target}
                            onChange={(e) => {
                              setTarget(e.target.value);
                              if (e.target.value.trim() !== "") setPlannedReward("");
                            }}
                            type="number"
                            step="any"
                            placeholder="Optional"
                            className="w-full pl-9 pr-3 py-2 bg-secondary/30 border border-border rounded-xl text-base sm:text-sm outline-none focus:border-primary text-foreground font-mono"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                          Risk Amount ({tradeCurrency === "USD" ? "$" : "₹"})
                        </label>
                        <div className="relative">
                          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-rose-500/80 font-mono select-none">
                            {tradeCurrency === "USD" ? "$" : "₹"}
                          </span>
                          <input
                            value={riskAmount}
                            onChange={(e) => setRiskAmount(e.target.value)}
                            type="number"
                            step="any"
                            min="0"
                            placeholder={canUseProMetrics && autoSlRisk !== null ? `Auto: ${autoSlRisk}` : "Optional"}
                            className="w-full pl-9 pr-3 py-2 bg-secondary/30 border border-border rounded-xl text-base sm:text-sm outline-none focus:border-primary text-foreground font-mono font-semibold"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                          Planned Reward ({tradeCurrency === "USD" ? "$" : "₹"})
                        </label>
                        <div className="relative">
                          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-emerald-500/80 font-mono select-none">
                            {tradeCurrency === "USD" ? "$" : "₹"}
                          </span>
                          <input
                            value={plannedReward}
                            onChange={(e) => setPlannedReward(e.target.value)}
                            type="number"
                            step="any"
                            min="0"
                            placeholder={canUseProMetrics && autoTpReward !== null ? `Auto: ${autoTpReward}` : "Optional"}
                            className="w-full pl-9 pr-3 py-2 bg-secondary/30 border border-border rounded-xl text-base sm:text-sm outline-none focus:border-primary text-foreground font-mono font-semibold"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                          Gross P&amp;L ({tradeCurrency === "USD" ? "$" : "₹"})
                        </label>
                        <input
                          value={manualGrossPnl}
                          onChange={(e) => setManualGrossPnl(e.target.value)}
                          type="number"
                          step="any"
                          placeholder={effectiveGrossPnl !== null ? `Auto: ${effectiveGrossPnl}` : "Auto / Manual"}
                          className="w-full px-3 py-2 bg-secondary/30 border border-border rounded-xl text-base sm:text-sm outline-none focus:border-primary text-foreground font-mono font-semibold"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                          {marketType === "Others" && othersPnlMode === "manual"
                            ? `Actual Net P&L (${tradeCurrency === "USD" ? "$" : "₹"}) *`
                            : `Net P&L (${tradeCurrency === "USD" ? "$" : "₹"})`}
                        </label>
                        <input
                          value={manualNetPnl}
                          onChange={(e) => setManualNetPnl(e.target.value)}
                          type="number"
                          step="any"
                          placeholder={calcNormalPnl !== null ? `Auto: ${calcNormalPnl}` : "Auto / Manual"}
                          className={`w-full px-3 py-2 border rounded-xl text-base sm:text-sm outline-none focus:border-primary font-mono font-bold ${
                            calcNormalPnl !== null
                              ? calcNormalPnl >= 0
                                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-500"
                                : "bg-rose-500/10 border-rose-500/30 text-rose-500"
                              : "bg-secondary/30 border-border text-foreground"
                          }`}
                        />
                      </div>

                      <div className="sm:col-span-1 lg:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                            Planned R:R (Auto)
                          </label>
                          <div className="w-full px-3 py-2 rounded-xl border border-border bg-secondary/30 text-sm font-mono font-bold flex items-center justify-between h-[38px]">
                            {canUseProMetrics ? (
                              <span className="text-foreground">
                                {plannedRrVal !== null ? `1 : ${plannedRrVal.toFixed(2)}` : "--"}
                              </span>
                            ) : (
                              <span className="text-muted-foreground text-xs font-sans">Pro Plan</span>
                            )}
                            <span className="text-[10px] font-sans font-normal opacity-60">
                              {canUseProMetrics ? "Target / Risk" : "Locked"}
                            </span>
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                            Realized R-Multiple (Auto)
                          </label>
                          <div className="w-full px-3 py-2 rounded-xl border border-border bg-secondary/30 text-sm font-mono font-bold flex items-center justify-between h-[38px]">
                            {canUseProMetrics ? (
                              <span
                                className={
                                  realizedRVal !== null
                                    ? realizedRVal >= 0
                                      ? "text-emerald-500"
                                      : "text-rose-500"
                                    : "text-muted-foreground"
                                }
                              >
                                {realizedRVal !== null
                                  ? `${realizedRVal >= 0 ? "+" : ""}${realizedRVal.toFixed(2)}R`
                                  : "--"}
                              </span>
                            ) : (
                              <span className="text-muted-foreground text-xs font-sans">Pro Plan</span>
                            )}
                            <span className="text-[10px] font-sans font-normal opacity-60">
                              {canUseProMetrics ? "Net P&L / Risk" : "Locked"}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Live Risk : Reward Ratio (Pro / Premium only) */}
                      {canUseProMetrics && calculatedRR && (
                        <div className="sm:col-span-2 lg:col-span-4 p-2.5 rounded-xl bg-secondary/50 border border-border flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-bold text-muted-foreground uppercase">
                              {calculatedRR.mode === "ACTUAL" ? "Actual Risk : Reward" : "Planned Risk : Reward"}
                            </span>
                            <span className={`px-2 py-0.5 rounded-md font-bold text-xs ${
                              calculatedRR.ratioNum >= 1.5
                                ? "bg-emerald-500/15 text-emerald-500 border border-emerald-500/30"
                                : calculatedRR.ratioNum >= 0
                                ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30"
                                : "bg-rose-500/15 text-rose-500 border border-rose-500/30"
                            }`}>
                              {calculatedRR.ratioNum >= 0 ? `1 : ${calculatedRR.ratio}` : `${calculatedRR.ratio}R`}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                            <span>Risk: <b className="text-rose-500 font-bold">{tradeCurrency === "USD" ? "$" : "₹"}{formatNumberSystem(calculatedRR.riskAmount, tradeCurrency)}</b></span>
                            <span>•</span>
                            <span>
                              {calculatedRR.mode === "ACTUAL" ? "Net P&L: " : "Target: "}
                              <b className={`font-bold ${calculatedRR.rewardAmount >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                                {calculatedRR.rewardAmount < 0 ? "-" : ""}{tradeCurrency === "USD" ? "$" : "₹"}{formatNumberSystem(Math.abs(calculatedRR.rewardAmount), tradeCurrency)}
                              </b>
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Row 4: Timestamps (2 cols each on lg) */}
                      <div className="sm:col-span-1 lg:col-span-2">
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider flex items-center gap-1">
                          <Clock size={12} className="text-primary" /> Entry Timestamp
                        </label>
                        <input
                          value={entryTime}
                          onChange={(e) => setEntryTime(e.target.value.replace(/^(\d{4})\d+/, "$1"))}
                          type="datetime-local"
                          min="1900-01-01T00:00"
                          max="9999-12-31T23:59"
                          className="w-full px-3 py-2 bg-secondary/30 border border-border rounded-xl text-xs outline-none focus:border-primary text-foreground font-mono"
                        />
                      </div>

                      <div className="sm:col-span-1 lg:col-span-2">
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider flex items-center gap-1">
                          <Clock size={12} className="text-primary" /> Exit Timestamp
                        </label>
                        <input
                          value={exitTime}
                          onChange={(e) => setExitTime(e.target.value.replace(/^(\d{4})\d+/, "$1"))}
                          type="datetime-local"
                          min="1900-01-01T00:00"
                          max="9999-12-31T23:59"
                          className="w-full px-3 py-2 bg-secondary/30 border border-border rounded-xl text-xs outline-none focus:border-primary text-foreground font-mono"
                        />
                      </div>
                      </>
                      )}
                    </div>
                  </motion.div>
                  ) : (
                    <motion.div key="binary-fields" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }} className="space-y-4">
                    <div className="border-b border-border/60 pb-1 flex justify-between items-center">
                      <h4 className="text-xs font-bold text-foreground uppercase tracking-widest flex items-center gap-1.5">
                        <Activity size={13} className="text-primary" /> Binary Contract Details
                      </h4>
                      <span className="text-[11px] text-muted-foreground font-mono">{symbol || "BINARY ASSET"}</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                      {/* Market Type (kept visible in Binary mode so user can switch back) */}
                      <div className="sm:col-span-1 lg:col-span-1">
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                          Market Type *
                        </label>
                        <select
                          value={marketType}
                          onChange={(e) => handleMarketTypeChange(e.target.value as MarketTypeOption)}
                          className="w-full px-3 py-2 bg-secondary/30 border border-border rounded-xl text-base sm:text-sm outline-none focus:border-primary text-foreground font-semibold cursor-pointer h-[38px]"
                        >
                          {MARKET_TYPE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value} className="bg-card text-foreground">
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Asset / Pair (1 col on lg) */}
                      <div className="sm:col-span-1 lg:col-span-1">
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                          Asset / Pair *
                        </label>
                        <input
                          value={symbol}
                          onChange={(e) => setSymbol(e.target.value.toUpperCase())}
                          type="text"
                          placeholder="e.g. EURUSD_OTC, BTCUSD"
                          className="w-full px-3 py-2 bg-secondary/30 border border-border rounded-xl text-base sm:text-sm outline-none focus:border-primary text-foreground font-semibold"
                        />
                      </div>

                      {/* Currency (1 col on lg) */}
                      <div className="sm:col-span-1 lg:col-span-1">
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider flex items-center justify-between">
                          <span>Currency *</span>
                          {csvTrades.length > 0 && (
                            <span className="text-[9px] text-emerald-500 font-semibold lowercase">Per-trade</span>
                          )}
                        </label>
                        <div className="flex bg-secondary/80 p-0.5 rounded-xl border border-border relative h-[38px] items-center">
                          {orderedCurrencies.map((curr) => {
                            const isSelected = tradeCurrency === curr;
                            return (
                              <button
                                key={curr}
                                type="button"
                                onClick={() => handleTradeCurrencyChange(curr)}
                                className={`relative flex-1 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer text-center ${
                                  isSelected ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                                }`}
                              >
                                {isSelected && (
                                  <motion.div
                                    layoutId="execution-binary-currency-pill"
                                    className="absolute inset-0 bg-card rounded-lg shadow-xs border border-border/80"
                                    transition={{ type: "spring", bounce: 0.15, duration: 0.35 }}
                                  />
                                )}
                                <span className="relative z-10 font-mono">
                                  {curr === "USD" ? "USD ($)" : "INR (₹)"}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Expiry Duration (1 col) - Normal Log only */}
                      {(!isFastLog || Boolean(existingTrade)) && (
                      <div className="sm:col-span-1 lg:col-span-1">
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                          Expiry Duration
                        </label>
                        <input
                          value={expiryDuration}
                          onChange={(e) => setExpiryDuration(e.target.value)}
                          type="text"
                          placeholder="e.g. 60s, 5m, 1h"
                          className="w-full px-3 py-2 bg-secondary/30 border border-border rounded-xl text-base sm:text-sm outline-none focus:border-primary text-foreground font-mono"
                        />
                      </div>
                      )}

                      {/* Option Type (1 col) */}
                      <div className="sm:col-span-1 lg:col-span-1">
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                          Option Type *
                        </label>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => setOptionType("Call")}
                            className={`py-2 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                              optionType === "Call" || optionType === "High"
                                ? "bg-emerald-500/15 text-emerald-500 border-emerald-500/40 shadow-xs"
                                : "bg-secondary text-muted-foreground border-border hover:bg-secondary/80"
                            }`}
                          >
                            Call
                          </button>
                          <button
                            type="button"
                            onClick={() => setOptionType("Put")}
                            className={`py-2 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                              optionType === "Put" || optionType === "Low"
                                ? "bg-rose-500/15 text-rose-500 border-rose-500/40 shadow-xs"
                                : "bg-secondary text-muted-foreground border-border hover:bg-secondary/80"
                            }`}
                          >
                            Put
                          </button>
                        </div>
                      </div>

                      {/* Row 2: Result, Stake, Payout %, Binary Net Return */}
                      <div>
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                          Result *
                        </label>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => setBinaryResult("Win")}
                            className={`py-2 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                              binaryResult === "Win" || binaryResult === "ITM"
                                ? "bg-emerald-500 text-white border-emerald-600 shadow-xs"
                                : "bg-secondary text-muted-foreground border-border hover:bg-secondary/80"
                            }`}
                          >
                            Win
                          </button>
                          <button
                            type="button"
                            onClick={() => setBinaryResult("Loss")}
                            className={`py-2 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                              binaryResult === "Loss" || binaryResult === "OTM"
                                ? "bg-rose-500 text-white border-rose-600 shadow-xs"
                                : "bg-secondary text-muted-foreground border-border hover:bg-secondary/80"
                            }`}
                          >
                            Loss
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                          Stake ({tradeCurrency === "USD" ? "$" : "₹"}) *
                        </label>
                        <input
                          value={stakeAmount}
                          onChange={(e) => setStakeAmount(e.target.value)}
                          type="number"
                          step="any"
                          placeholder="100.00"
                          className="w-full px-3 py-2 bg-secondary/30 border border-border rounded-xl text-base sm:text-sm outline-none focus:border-primary text-foreground font-mono"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                          Payout % *
                        </label>
                        <input
                          value={payoutPercent}
                          onChange={(e) => setPayoutPercent(e.target.value)}
                          type="number"
                          step="1"
                          placeholder="85"
                          className="w-full px-3 py-2 bg-secondary/30 border border-border rounded-xl text-base sm:text-sm outline-none focus:border-primary text-foreground font-mono"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                          Binary Net Return
                        </label>
                        <div className={`w-full px-3 py-2 rounded-xl border text-sm font-mono font-bold flex items-center justify-between ${
                          calcBinaryPnl !== null
                            ? calcBinaryPnl >= 0
                              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-500"
                              : "bg-rose-500/10 border-rose-500/30 text-rose-500"
                            : "bg-secondary/30 border-border text-muted-foreground"
                        }`}>
                          <span>{calcBinaryPnl !== null ? (calcBinaryPnl >= 0 ? "+" : "") + formatNumberSystem(calcBinaryPnl, tradeCurrency) : "--"}</span>
                          <span className="text-[10px] font-sans font-normal opacity-60">Result</span>
                        </div>
                      </div>

                      {/* Row 3: Timestamps (2 cols each on lg) - Normal Log only */}
                      {(!isFastLog || Boolean(existingTrade)) && (
                      <>
                      <div className="sm:col-span-1 lg:col-span-2">
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider flex items-center gap-1">
                          <Clock size={12} className="text-primary" /> Entry Timestamp
                        </label>
                        <input
                          value={entryTime}
                          onChange={(e) => setEntryTime(e.target.value.replace(/^(\d{4})\d+/, "$1"))}
                          type="datetime-local"
                          min="1900-01-01T00:00"
                          max="9999-12-31T23:59"
                          className="w-full px-3 py-2 bg-secondary/30 border border-border rounded-xl text-xs outline-none focus:border-primary text-foreground font-mono"
                        />
                      </div>

                      <div className="sm:col-span-1 lg:col-span-2">
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider flex items-center gap-1">
                          <Clock size={12} className="text-primary" /> Exit Timestamp
                        </label>
                        <input
                          value={exitTime}
                          onChange={(e) => setExitTime(e.target.value.replace(/^(\d{4})\d+/, "$1"))}
                          type="datetime-local"
                          min="1900-01-01T00:00"
                          max="9999-12-31T23:59"
                          className="w-full px-3 py-2 bg-secondary/30 border border-border rounded-xl text-xs outline-none focus:border-primary text-foreground font-mono"
                        />
                      </div>
                      </>
                      )}
                    </div>
                  </motion.div>
                  )}
                </AnimatePresence>

                {/* JOURNALING, REASONING & DISCIPLINE CHECKLIST (Normal Log or Edit only) */}
                {(!isFastLog || Boolean(existingTrade)) && (
                <div className="space-y-4 pt-2">
                  <div className="border-b border-border/60 pb-1 flex justify-between items-center">
                    <h4 className="text-xs font-bold text-foreground uppercase tracking-widest flex items-center gap-1.5">
                      <FileText size={13} className="text-primary" /> Execution Grade &amp; Psychology
                    </h4>
                    <span className="text-[11px] text-muted-foreground">Self-Reflection</span>
                  </div>

                  {/* Trade Grade Selector (Auto-calculated from R:R & Discipline, with Manual Override) */}
                  <div className="rounded-2xl border border-border/80 bg-secondary/25 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-bold text-foreground uppercase tracking-wider">
                          Trade Grade
                        </span>
                        {!gradeSelectedManually ? (
                          <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25">
                            Auto-rated
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              playSound("click");
                              setGradeSelectedManually(false);
                              setGrade(autoComputedGrade);
                            }}
                            className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded-md bg-secondary text-muted-foreground hover:text-foreground border border-border cursor-pointer transition-colors"
                            title="Reset to automatic R:R & discipline grade"
                          >
                            Reset to Auto ({autoComputedGrade})
                          </button>
                        )}
                      </div>
                      <span className="text-[11px] text-muted-foreground">
                        Auto-scored by R:R, plan adherence &amp; discipline — click to override
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 bg-secondary/70 p-1 rounded-xl border border-border/70">
                      {(["A+", "A", "B", "C", "F"] as const).map((g) => {
                        const selected = grade === g;
                        const activeColor =
                          g === "A+" || g === "A"
                            ? "bg-emerald-500 text-white shadow-xs"
                            : g === "B"
                            ? "bg-blue-500 text-white shadow-xs"
                            : g === "C"
                            ? "bg-amber-500 text-white shadow-xs"
                            : "bg-rose-500 text-white shadow-xs";
                        return (
                          <button
                            key={g}
                            type="button"
                            onClick={() => {
                              playSound("click");
                              setGrade(g);
                              setGradeSelectedManually(true);
                            }}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all active:scale-95 cursor-pointer ${
                              selected
                                ? activeColor
                                : "text-muted-foreground hover:text-foreground hover:bg-card/60"
                            }`}
                          >
                            {g}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <label className="block text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                          Trading Emotion
                        </label>
                        {dailyMoodPreset ? (
                          <span className="text-[10px] font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                            From check-in: {dailyMoodPreset}
                          </span>
                        ) : !existingTrade && !emotionSelectedManually ? (
                          <span className="text-[10px] font-mono font-bold text-amber-600 dark:text-amber-400 animate-pulse">
                            Select mood
                          </span>
                        ) : null}
                      </div>
                      <div className="relative">
                        <select
                          value={emotion}
                          onChange={(e) => {
                            setEmotion(e.target.value);
                            setEmotionSelectedManually(true);
                          }}
                          className={`w-full px-3.5 py-2.5 rounded-xl text-xs outline-none text-foreground font-semibold appearance-none cursor-pointer pr-8 transition-all ${
                            !existingTrade && !dailyMoodPreset && !emotionSelectedManually
                              ? "bg-amber-500/10 border-2 border-amber-500/70 ring-2 ring-amber-500/20"
                              : "bg-secondary/30 border border-border focus:border-foreground/30"
                          }`}
                        >
                          <option value="Calm">Calm — Balanced &amp; objective</option>
                          <option value="Focused">Focused — Sharp &amp; patient</option>
                          <option value="Confident">Confident — A+ setup criteria met</option>
                          <option value="Anxious">Anxious — Hesitant or rushing entries</option>
                          <option value="FOMO">FOMO — Chased extended price</option>
                          <option value="Regret">Regret — Second-guessing exits</option>
                          <option value="Angry/Revenge">Revenge — Emotional retaliation</option>
                          <option value="Bored">Boredom — Off-session impatience</option>
                          <option value="Other">Neutral / Other</option>
                        </select>
                        <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                          Playbook Setup / Strategy
                        </label>
                        {csvTrades.length > 1 && (typeof setup === "string" ? setup.trim() : (setup as any)?.name) && (
                          <button
                            type="button"
                            onClick={() => handleApplySetupToAllSelectedCsv(typeof setup === "string" ? setup.trim() : ((setup as any)?.name || ""))}
                            className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 hover:underline font-bold cursor-pointer"
                            title={`Apply "${typeof setup === "string" ? setup : (setup as any)?.name}" to all ${selectedCsvTradesCount} selected CSV trades`}
                          >
                            Apply to all {selectedCsvTradesCount} selected
                          </button>
                        )}
                      </div>

                      <div className="relative" ref={setupDropdownRef}>
                        {setup ? (
                          <div className="flex items-center justify-between w-full px-3 py-2 bg-secondary/40 border border-primary/30 rounded-xl">
                            <div className="flex items-center gap-2 min-w-0">
                              <BookOpen size={14} className="text-primary shrink-0" />
                              <span className="text-xs font-bold text-foreground truncate">
                                {typeof setup === "object" && setup !== null ? (setup as any).name : setup}
                              </span>
                              {(() => {
                                const setupStr = typeof setup === "object" && setup !== null ? (setup as any).name : setup;
                                const matched = availableSetups.find(
                                  (s) => (s.name || "").toLowerCase() === (setupStr || "").trim().toLowerCase()
                                );
                                if (matched?.category) {
                                  return (
                                    <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-card border border-border text-muted-foreground truncate hidden sm:inline">
                                      {matched.category}
                                    </span>
                                  );
                                }
                                return null;
                              })()}
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={handleClearSetup}
                                className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
                                title="Remove setup"
                              >
                                <X size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() => setIsSetupDropdownOpen((prev) => !prev)}
                                className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
                                title="Change setup"
                              >
                                <ChevronDown size={14} />
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div
                            onClick={() => setIsSetupDropdownOpen((prev) => !prev)}
                            className="flex items-center justify-between w-full px-3 py-2.5 bg-secondary/30 border border-border rounded-xl text-xs text-muted-foreground hover:border-foreground/30 transition-colors cursor-pointer select-none"
                          >
                            <span className="truncate">Select or search playbook setup...</span>
                            <ChevronDown size={14} className="shrink-0 text-muted-foreground" />
                          </div>
                        )}

                        {/* Dropdown Menu */}
                        {isSetupDropdownOpen && (
                          <div className="absolute top-full left-0 right-0 mt-1.5 z-50 bg-card border border-border rounded-xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                            {/* Search box inside dropdown */}
                            <div className="p-2 border-b border-border bg-secondary/30 flex items-center gap-2">
                              <Search size={13} className="text-muted-foreground shrink-0" />
                              <input
                                type="text"
                                value={setupSearchQuery}
                                onChange={(e) => setSetupSearchQuery(e.target.value)}
                                placeholder="Search setups or type custom name..."
                                className="w-full bg-transparent text-xs text-foreground placeholder:text-muted-foreground outline-none font-medium"
                              />
                              {setupSearchQuery && (
                                <button
                                  type="button"
                                  onClick={() => setSetupSearchQuery("")}
                                  className="text-muted-foreground hover:text-foreground cursor-pointer"
                                >
                                  <X size={12} />
                                </button>
                              )}
                            </div>

                            {/* Setups List */}
                            <div className="max-h-56 overflow-y-auto p-1.5 space-y-0.5 custom-scrollbar">
                              {(() => {
                                const q = setupSearchQuery.trim().toLowerCase();
                                const filtered = availableSetups.filter((s) => {
                                  if (!q) return true;
                                  return (
                                    (s.name && s.name.toLowerCase().includes(q)) ||
                                    (s.category && s.category.toLowerCase().includes(q))
                                  );
                                });

                                const exactMatch = availableSetups.some(
                                  (s) => (s.name || "").toLowerCase() === q
                                );

                                return (
                                  <>
                                    {q && !exactMatch && (
                                      <div
                                        onClick={() => handleSelectSetup(setupSearchQuery.trim())}
                                        className="p-2 rounded-lg bg-primary/10 border border-primary/20 text-xs font-semibold text-primary hover:bg-primary/20 transition-colors cursor-pointer flex items-center justify-between"
                                      >
                                        <span>Use &ldquo;{setupSearchQuery.trim()}&rdquo; as custom setup</span>
                                        <Plus size={13} />
                                      </div>
                                    )}

                                    {filtered.length === 0 && !q && (
                                      <div className="p-4 text-center text-xs text-muted-foreground">
                                        No setups found in Playbook.
                                      </div>
                                    )}

                                    {filtered.map((s) => {
                                      const isCurrent =
                                        (s.name || "").toLowerCase() === setup.trim().toLowerCase();
                                      return (
                                        <div
                                          key={s.id || s.name}
                                          onClick={() => handleSelectSetup(s.name)}
                                          className={`px-2.5 py-2 rounded-lg text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                            isCurrent
                                              ? "bg-secondary font-bold text-foreground"
                                              : "hover:bg-secondary/60 text-foreground"
                                          }`}
                                        >
                                          <div className="flex items-center gap-2 min-w-0">
                                            <BookOpen size={13} className="text-muted-foreground shrink-0" />
                                            <span className="truncate">{s.name}</span>
                                            {s.category && (
                                              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-secondary/80 border border-border/80 text-muted-foreground truncate hidden sm:inline">
                                                {s.category}
                                              </span>
                                            )}
                                          </div>
                                          <div className="flex items-center gap-1.5 shrink-0">
                                            {s.timeframe && (
                                              <span className="text-[10px] font-mono text-muted-foreground">
                                                {s.timeframe}
                                              </span>
                                            )}
                                            {isCurrent && <Check size={13} className="text-emerald-500" />}
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </>
                                );
                              })()}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* SIDE-BY-SIDE: PRE-TRADE DISCIPLINE CHECKLIST & BEHAVIORAL REFLECTION */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
                    {/* Left Column: Pre-Trade Discipline Checklist (Gated for Pro/Premium) */}
                    {checkMonthlyScanQuota().tier === "basic" ? (
                      <div className="bg-secondary/20 border border-border/60 rounded-2xl p-4 flex flex-col items-start justify-between space-y-3">
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                            <Lock size={13} className="text-sky-500" />
                            <span>Pre-Trade Discipline Checklist</span>
                            <span className="text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20">
                              Pro
                            </span>
                          </div>
                          <p className="text-[11px] text-muted-foreground leading-relaxed">
                            Create custom pre-trade rules, tick them before execution, and track compliance in Analytics.
                          </p>
                        </div>
                        <a
                          href="/pricing"
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-500/10 hover:bg-sky-500 text-sky-600 dark:text-sky-400 hover:text-white border border-sky-500/25 text-xs font-bold transition-all"
                        >
                          <Sparkles size={13} />
                          <span>Upgrade to Pro to Unlock</span>
                        </a>
                      </div>
                    ) : (
                    <div className="bg-secondary/30 border border-border/80 rounded-2xl p-4 space-y-3 flex flex-col justify-between">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                              <CheckCircle2 size={14} className={followedPlan ? "text-emerald-500" : "text-amber-500"} />
                              Pre-Trade Discipline Checklist
                            </label>
                            <p className="text-[11px] text-muted-foreground">
                              {availableRules.length === 0
                                ? "Add checklist rules below or confirm plan adherence."
                                : `${availableRules.length - brokenRuleIds.length} of ${availableRules.length} rules adhered to.`}
                            </p>
                          </div>

                          {availableRules.length > 0 && (
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                                brokenRuleIds.length === 0
                                  ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/30"
                                  : "bg-rose-500/10 text-rose-500 border-rose-500/30"
                              }`}
                            >
                              {brokenRuleIds.length === 0 ? "100% Adherence" : `${brokenRuleIds.length} Violated`}
                            </span>
                          )}
                        </div>

                        {/* Quick Inline Rule Creator */}
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={newRuleText}
                            onChange={(e) => setNewRuleText(e.target.value)}
                            onKeyDown={async (e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                const trimmed = newRuleText.trim();
                                if (!trimmed || isAddingRule) return;
                                setIsAddingRule(true);
                                try {
                                  const res = await fetch("/api/user/rules", {
                                    method: "POST",
                                    headers: { "Content-Type": "application/json" },
                                    body: JSON.stringify({ text: trimmed }),
                                  });
                                  if (res.ok) {
                                    const created = await res.json();
                                    setAvailableRules((prev) => [...prev, created]);
                                    setNewRuleText("");
                                    window.dispatchEvent(new Event("rulesUpdated"));
                                  }
                                } finally {
                                  setIsAddingRule(false);
                                }
                              }
                            }}
                            placeholder="Add checklist rule (e.g. Wait for 15m close)..."
                            className="flex-1 h-8 px-2.5 rounded-lg border border-border bg-card text-[11px] text-foreground placeholder:text-muted-foreground/70 outline-none focus:border-primary"
                          />
                          <button
                            type="button"
                            disabled={isAddingRule || !newRuleText.trim()}
                            onClick={async () => {
                              const trimmed = newRuleText.trim();
                              if (!trimmed || isAddingRule) return;
                              setIsAddingRule(true);
                              try {
                                const res = await fetch("/api/user/rules", {
                                  method: "POST",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ text: trimmed }),
                                });
                                if (res.ok) {
                                  const created = await res.json();
                                  setAvailableRules((prev) => [...prev, created]);
                                  setNewRuleText("");
                                  window.dispatchEvent(new Event("rulesUpdated"));
                                }
                              } finally {
                                setIsAddingRule(false);
                              }
                            }}
                            className="h-8 px-2.5 rounded-lg bg-foreground text-background text-[11px] font-bold hover:opacity-90 disabled:opacity-40 cursor-pointer shrink-0"
                          >
                            + Add
                          </button>
                        </div>

                        {availableRules.length === 0 ? (
                          <div className="flex gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => setFollowedPlan(true)}
                              className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                                followedPlan
                                  ? "bg-emerald-500/15 text-emerald-500 border-emerald-500/40 shadow-xs"
                                  : "bg-card text-muted-foreground border-border hover:bg-secondary"
                              }`}
                            >
                              Followed Plan 100%
                            </button>
                            <button
                              type="button"
                              onClick={() => setFollowedPlan(false)}
                              className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                                !followedPlan
                                  ? "bg-rose-500/15 text-rose-500 border-rose-500/40 shadow-xs"
                                  : "bg-card text-muted-foreground border-border hover:bg-secondary"
                              }`}
                            >
                              Broke Plan / Mistake
                            </button>
                          </div>
                        ) : (
                          <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1 custom-scrollbar">
                            {availableRules.map((r) => {
                              const isFollowed = !brokenRuleIds.includes(r.id);
                              return (
                                <button
                                  key={r.id}
                                  type="button"
                                  onClick={() => {
                                    let updated: string[];
                                    if (isFollowed) {
                                      updated = [...brokenRuleIds, r.id];
                                    } else {
                                      updated = brokenRuleIds.filter((id) => id !== r.id);
                                    }
                                    setBrokenRuleIds(updated);
                                    setFollowedPlan(updated.length === 0);
                                  }}
                                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-all border cursor-pointer ${
                                    isFollowed
                                      ? "bg-emerald-500/5 hover:bg-emerald-500/10 border-emerald-500/20 text-foreground"
                                      : "bg-rose-500/10 hover:bg-rose-500/15 border-rose-500/30 text-rose-500"
                                  }`}
                                >
                                  <span className="truncate pr-2 text-left">{r.text}</span>
                                  <span
                                    className={`text-[10px] font-bold px-2 py-0.5 rounded-md shrink-0 flex items-center gap-1 ${
                                      isFollowed
                                        ? "bg-emerald-500/15 text-emerald-500"
                                        : "bg-rose-500/20 text-rose-500"
                                    }`}
                                  >
                                    {isFollowed ? "Followed" : "Breached"}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                    )}

                    {/* Right Column: Emotion & Psychology (Positive / Negative) */}
                    <div className="bg-secondary/20 border border-border/80 rounded-2xl p-4 space-y-3 flex flex-col justify-between">
                      <div className="space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div>
                            <label className="text-xs font-bold text-foreground flex items-center gap-1.5 uppercase tracking-wider">
                              <Target size={14} className="text-primary" />
                              Emotion &amp; Psychology
                            </label>
                            <p className="text-[11px] text-muted-foreground mt-0.5">
                              Choose positive or negative mindset and select matching tags.
                            </p>
                          </div>

                          {/* Dual Emotion & Psychology Switcher */}
                          <div className="flex items-center gap-1 bg-secondary/80 p-0.5 rounded-xl border border-border shrink-0 relative">
                            <button
                              type="button"
                              onClick={() => {
                                playSound("click");
                                setActiveNoteTab("POSITIVE");
                              }}
                              className={`relative flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-all duration-150 cursor-pointer border ${
                                activeNoteTab === "POSITIVE"
                                  ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-500 shadow-xs"
                                  : "border-transparent text-muted-foreground hover:text-foreground"
                              }`}
                            >
                                <span className="relative z-10 flex items-center gap-1 text-[11px]">
                                  <CheckCircle2 size={12} />
                                  Positive
                                  {selectedPositiveTags.length > 0 && (
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block ml-0.5" />
                                  )}
                                </span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                playSound("click");
                                setActiveNoteTab("NEGATIVE");
                              }}
                              className={`relative flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-all duration-150 cursor-pointer border ${
                                activeNoteTab === "NEGATIVE"
                                  ? "bg-rose-500/15 border-rose-500/30 text-rose-500 shadow-xs"
                                  : "border-transparent text-muted-foreground hover:text-foreground"
                              }`}
                            >
                                <span className="relative z-10 flex items-center gap-1 text-[11px]">
                                  <AlertTriangle size={12} />
                                  Negative
                                  {selectedNegativeTags.length > 0 && (
                                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 inline-block ml-0.5" />
                                  )}
                                </span>
                            </button>
                          </div>
                        </div>

                        {/* Positive Note Tab */}
                        {activeNoteTab === "POSITIVE" && (
                          <div className="space-y-2">
                            <div>
                              <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider block mb-1">
                                Positive Edge (What Went Well):
                              </span>
                              <div className="flex flex-wrap gap-1">
                                {positiveHabitTags.map((tag) => {
                                  const isSelected = selectedPositiveTags.includes(tag);
                                  return (
                                    <button
                                      key={tag}
                                      type="button"
                                      onClick={() => {
                                        setSelectedPositiveTags((prev) =>
                                          isSelected ? prev.filter((t) => t !== tag) : [...prev, tag]
                                        );
                                      }}
                                      className={`text-[10px] font-medium px-2 py-0.5 rounded-md border transition-all cursor-pointer ${
                                        isSelected
                                          ? "bg-emerald-500 text-white border-emerald-600 shadow-xs font-semibold"
                                          : "bg-card text-muted-foreground border-border hover:text-foreground hover:bg-secondary/60"
                                      }`}
                                    >
                                      {tag}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Negative Note Tab */}
                        {activeNoteTab === "NEGATIVE" && (
                          <div className="space-y-2">
                            <div>
                              <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider block mb-1">
                                Habit Leak / Mistake (What Went Wrong):
                              </span>
                              <div className="flex flex-wrap gap-1">
                                {negativeLeakTags.map((tag) => {
                                  const isSelected = selectedNegativeTags.includes(tag);
                                  return (
                                    <button
                                      key={tag}
                                      type="button"
                                      onClick={() => {
                                        setSelectedNegativeTags((prev) =>
                                          isSelected ? prev.filter((t) => t !== tag) : [...prev, tag]
                                        );
                                      }}
                                      className={`text-[10px] font-medium px-2 py-0.5 rounded-md border transition-all cursor-pointer ${
                                        isSelected
                                          ? "bg-rose-500 text-white border-rose-600 shadow-xs font-semibold"
                                          : "bg-card text-muted-foreground border-border hover:text-foreground hover:bg-secondary/60"
                                      }`}
                                    >
                                      {tag}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Real-time Status Indicator showing selected tags */}
                        <div className="flex items-center justify-between text-[10px] text-muted-foreground pt-1 border-t border-border/40">
                          <span className="flex items-center gap-1 font-mono">
                            {selectedPositiveTags.length > 0 ? (
                              <span className="text-emerald-500 font-semibold">
                                ✓ {selectedPositiveTags.length} Positive Tag{selectedPositiveTags.length > 1 ? "s" : ""}
                              </span>
                            ) : (
                              <span>No positive tags</span>
                            )}
                          </span>
                          <span className="flex items-center gap-1 font-mono">
                            {selectedNegativeTags.length > 0 ? (
                              <span className="text-rose-500 font-semibold">
                                ⚠ {selectedNegativeTags.length} Negative Tag{selectedNegativeTags.length > 1 ? "s" : ""}
                              </span>
                            ) : (
                              <span className="text-muted-foreground/80">No negative tags</span>
                            )}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* SEPARATE TRADE NOTES SECTION AT THE BOTTOM */}
                  <div className="bg-secondary/20 border border-border/80 rounded-2xl p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <label className="text-xs font-bold text-foreground flex items-center gap-1.5 uppercase tracking-wider">
                          <FileText size={14} className="text-muted-foreground" />
                          Trade Notes
                        </label>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          Chart context, market catalyst, or general execution notes.
                        </p>
                      </div>
                      {(() => {
                        const wc = notes.trim() ? notes.trim().split(/\s+/).filter(Boolean).length : 0;
                        return (
                          <span
                            className={`text-[10px] font-mono font-semibold ${
                              wc >= 3000
                                ? "text-rose-500"
                                : wc >= 2700
                                ? "text-amber-500"
                                : "text-primary"
                            }`}
                          >
                            {wc.toLocaleString()} / 3,000 words
                          </span>
                        );
                      })()}
                    </div>
                    <textarea
                      value={notes}
                      onChange={(e) => {
                        const next = e.target.value;
                        const words = next.trim() ? next.trim().split(/\s+/).filter(Boolean) : [];
                        if (words.length > 3000) {
                          setNotes(words.slice(0, 3000).join(" "));
                          toast.error("Trade notes are limited to 3,000 words.");
                          return;
                        }
                        setNotes(next);
                      }}
                      placeholder="Write any additional notes about this trade setup, market structure, or post-trade takeaway..."
                      rows={3}
                      className="w-full px-3.5 py-2.5 bg-card border border-border rounded-xl text-xs text-foreground placeholder:text-muted-foreground/70 outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/15 resize-y transition-all"
                    />
                  </div>

                  {/* OPTIONAL SCREENSHOT ATTACHMENT FOR CURRENT CSV TRADE */}
                  {csvTrades.length > 0 && (
                    <div className="bg-secondary/20 border border-border/80 rounded-2xl p-4 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <label className="text-xs font-bold text-foreground flex items-center gap-1.5 uppercase tracking-wider">
                            <Camera size={14} className="text-muted-foreground" />
                            Chart Screenshot (Trade #{selectedCsvIndex + 1}: {currentCsvTrade?.symbol})
                          </label>
                          <p className="text-[11px] text-muted-foreground mt-0.5">
                            Optional. Attach a chart or execution screenshot to this specific CSV trade. No AI quota is used.
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              targetCsvIndexRef.current = selectedCsvIndex;
                              attachFileInputRef.current?.click();
                            }}
                            className="px-3 py-1.5 rounded-xl bg-secondary hover:bg-secondary/80 border border-border text-xs font-semibold text-foreground flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Camera size={13} />
                            <span>{screenshotUrl ? "Replace Screenshot" : "Attach Screenshot"}</span>
                          </button>
                          {screenshotUrl && (
                            <button
                              type="button"
                              onClick={() => {
                                setScreenshotUrl("");
                                setCsvTrades((prev) =>
                                  prev.map((t, i) => (i === selectedCsvIndex ? { ...t, screenshotUrl: undefined } : t))
                                );
                              }}
                              className="p-1.5 rounded-lg hover:bg-rose-500/10 text-muted-foreground hover:text-rose-500 transition-colors cursor-pointer"
                              title="Remove screenshot"
                            >
                              <X size={14} />
                            </button>
                          )}
                        </div>
                      </div>

                      {screenshotUrl ? (
                        <div className="flex items-center gap-3 p-2.5 rounded-xl border border-border bg-card">
                          <div
                            onClick={() => setIsLightboxOpen(true)}
                            className="relative aspect-video w-28 rounded-lg overflow-hidden border border-border bg-black/60 shrink-0 cursor-pointer group shadow-2xs"
                            title="Click to enlarge"
                          >
                            <img
                              src={screenshotUrl}
                              alt="CSV Trade Screenshot Preview"
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                            />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                              <span className="text-[10px] font-bold text-white flex items-center gap-1 bg-black/60 px-1.5 py-0.5 rounded">
                                <ZoomIn size={10} /> Enlarge
                              </span>
                            </div>
                          </div>
                          <div className="min-w-0 flex-1">
                            <span className="text-xs font-bold text-foreground block truncate">
                              Screenshot attached to #{selectedCsvIndex + 1} ({currentCsvTrade?.symbol})
                            </span>
                            <span className="text-[11px] text-muted-foreground block mt-0.5">
                              Saved alongside this trade and visible in your Trade Log &amp; Screenshots gallery.
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setIsLightboxOpen(true)}
                            className="px-2.5 py-1 rounded-lg bg-secondary text-xs font-semibold text-foreground hover:bg-secondary/80 border border-border cursor-pointer shrink-0"
                          >
                            View
                          </button>
                        </div>
                      ) : (
                        <div
                          onClick={() => {
                            targetCsvIndexRef.current = selectedCsvIndex;
                            attachFileInputRef.current?.click();
                          }}
                          className="border border-dashed border-border/80 hover:border-foreground/30 rounded-xl p-3 text-center hover:bg-secondary/30 transition-all cursor-pointer flex items-center justify-center gap-2 text-xs text-muted-foreground"
                        >
                          <Camera size={14} className="text-muted-foreground" />
                          <span>Click here to select a chart image or screenshot for this trade (optional)</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="px-4 sm:px-6 py-3 sm:py-3.5 border-t border-border flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 bg-card shrink-0">
                <div className="text-xs text-muted-foreground font-mono shrink-0 truncate">
                  {csvTrades.length > 0 ? (
                    <div className="flex items-center gap-2 flex-nowrap truncate">
                      <span className="font-bold text-foreground truncate">
                        {selectedCsvTradesCount} of {csvTrades.length} Selected
                      </span>
                      <span className="text-muted-foreground/60">•</span>
                      <span className="truncate flex items-center gap-1">
                        <span>Batch Net:</span>
                        <strong className={totalSelectedCsvPnl >= 0 ? "text-emerald-500" : "text-rose-500"}>
                          {totalSelectedCsvPnl >= 0 ? "+" : ""}
                          {formatNumberSystem(totalSelectedCsvPnl, currentCsvTrade?.currency || tradeCurrency)}
                        </strong>
                      </span>
                    </div>
                  ) : tradeMode === "NORMAL" ? (
                    <span className="truncate block">
                      {size} {symbol || "asset"} @ {entryPrice || "0"} to {exitPrice || "0"} ({tradeCurrency})
                    </span>
                  ) : (
                    <span className="truncate block">
                      {stakeAmount ? `${tradeCurrency === "USD" ? "$" : "₹"}${stakeAmount}` : "0"} • {binaryResult} ({payoutPercent}%)
                    </span>
                  )}
                </div>

                <div className="w-full sm:w-auto flex items-center justify-between sm:justify-end gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleSafeClose}
                    className="px-3 sm:px-3.5 py-2.5 text-xs font-bold text-muted-foreground hover:text-foreground hover:bg-secondary/60 rounded-xl transition-all cursor-pointer whitespace-nowrap shrink-0 text-center"
                  >
                    Cancel
                  </button>

                  {csvTrades.length > 0 ? (
                    <div className="flex items-center gap-1.5 sm:gap-2 flex-1 sm:flex-initial justify-end min-w-0">
                      <button
                        type="button"
                        onClick={handleSaveTrade}
                        disabled={isSaving || isBatchSaving || Boolean(currentCsvTrade?.duplicateInfo?.isDuplicate)}
                        className={`flex-1 sm:flex-initial px-3 sm:px-3.5 py-2.5 font-bold rounded-xl text-xs transition-all border whitespace-nowrap text-center justify-center ${
                          currentCsvTrade?.duplicateInfo?.isDuplicate
                            ? "bg-secondary/40 text-muted-foreground border-border cursor-not-allowed opacity-60"
                            : "bg-secondary hover:bg-secondary/80 text-foreground border-border cursor-pointer"
                        }`}
                        title={
                          currentCsvTrade?.duplicateInfo?.isDuplicate
                            ? currentCsvTrade.duplicateInfo.message
                            : "Save current inspected trade to journal"
                        }
                      >
                        <span className="sm:hidden">{currentCsvTrade?.duplicateInfo?.isDuplicate ? "Duplicate" : "Log This"}</span>
                        <span className="hidden sm:inline">{currentCsvTrade?.duplicateInfo?.isDuplicate ? "Duplicate Excluded" : "Log This"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleBatchSaveCsvTrades}
                        disabled={isBatchSaving || selectedCsvTradesCount === 0}
                        className="flex-1 sm:flex-initial px-3.5 sm:px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs transition-all shadow-md disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        {isBatchSaving ? (
                          <>
                            <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin shrink-0" />
                            <span className="sm:hidden">Logging...</span>
                            <span className="hidden sm:inline">Logging {selectedCsvTradesCount} Unique Trades...</span>
                          </>
                        ) : (
                          <>
                            <Zap size={13} className="shrink-0" />
                            <span className="sm:hidden">Log All</span>
                            <span className="hidden sm:inline">
                              Log All {selectedCsvTradesCount > 0 ? `(${selectedCsvTradesCount})` : ""}
                            </span>
                          </>
                        )}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={handleSaveTrade}
                      disabled={isSaving}
                      className={`flex-1 sm:flex-initial px-4 sm:px-5 py-2.5 font-bold rounded-xl text-xs sm:text-sm transition-all shadow-md disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer touch-manipulation active:scale-[0.97] min-w-0 sm:min-w-[130px] ${
                        saveButtonState === "success"
                          ? "bg-emerald-600 text-white"
                          : saveButtonState === "error"
                          ? "bg-rose-600 text-white"
                          : "bg-primary text-primary-foreground hover:bg-primary/90"
                      }`}
                    >
                      {saveButtonState === "saving" ? (
                        <>
                          <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin shrink-0" />
                          <span>Saving…</span>
                        </>
                      ) : saveButtonState === "success" ? (
                        <>
                          <Check size={16} className="stroke-[3] shrink-0" />
                          <span>Saved!</span>
                        </>
                      ) : (
                        <>
                          <span className="sm:hidden">{existingTrade ? "Update Trade" : "Save Trade"}</span>
                          <span className="hidden sm:inline">{existingTrade ? "Update Trade" : "Save Trade to Journal"}</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            </motion.div>

            {/* High-Resolution Screenshot Lightbox Viewer */}
            <TradeScreenshotModal
              isOpen={Boolean(isLightboxOpen && screenshotUrl)}
              onClose={() => setIsLightboxOpen(false)}
              imageUrl={screenshotUrl}
              symbol={symbol || "Trade"}
              side={side}
              currency={tradeCurrency}
              tradeDate={entryTime}
            />
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}

    </>
  );
}
