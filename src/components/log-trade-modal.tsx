"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { createPortal } from "react-dom";
import {
  Plus,
  ChevronDown,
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
} from "lucide-react";
import { toast } from "sonner";
import { getTradeAccountCategory, getUserProfiles, UserProfileAccount } from "@/lib/trade-accounts";

export function LogTradeModal({
  customTrigger,
  existingTrade,
  onTradeSaved,
  isOpen: externalIsOpen,
  onClose: externalOnClose,
  onTradeLogged,
}: {
  customTrigger?: React.ReactNode;
  existingTrade?: any;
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
  const [mounted, setMounted] = useState(false);
  const [availableSetups, setAvailableSetups] = useState<any[]>([]);
  const [availableRules, setAvailableRules] = useState<any[]>([]);
  const [brokenRuleIds, setBrokenRuleIds] = useState<string[]>([]);

  useEffect(() => {
    setMounted(true);
  }, []);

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
      fetch("/api/setups")
        .then((res) => res.json())
        .then((data) => {
          if (Array.isArray(data)) setAvailableSetups(data);
        })
        .catch(console.error);
      fetch("/api/user/rules")
        .then((res) => res.json())
        .then((data) => {
          if (Array.isArray(data)) setAvailableRules(data);
        })
        .catch(console.error);
    }
  }, [isOpen]);

  const [isProcessing, setIsProcessing] = useState(false);
  const [processStep, setProcessStep] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [ingestionTab, setIngestionTab] = useState<"OCR" | "CSV">("OCR");

  // Helper to normalize dates for datetime-local input (YYYY-MM-DDTHH:mm) in user's local timezone
  const formatForDateTimeInput = (dateInput?: string | Date | null): string => {
    if (!dateInput) return "";
    try {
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

  // Target Portfolio Account & Profiles
  const [targetAccount, setTargetAccount] = useState<string>("profile_1");
  const [availableProfiles, setAvailableProfiles] = useState<UserProfileAccount[]>([]);

  // Trade Mode & Currency
  const [tradeMode, setTradeMode] = useState<"NORMAL" | "BINARY">(
    existingTrade?.assetClass === "Binary" ? "BINARY" : "NORMAL"
  );
  const [tradeCurrency, setTradeCurrency] = useState<"USD" | "INR">(
    existingTrade?.currency === "INR" ? "INR" : "USD"
  );

  const handleAccountChange = (accId: string) => {
    setTargetAccount(accId);
    const profs = availableProfiles.length > 0 ? availableProfiles : getUserProfiles();
    const selected = profs.find((p) => p.id === accId);
    if (selected) {
      if (selected.name.toLowerCase().includes("binary")) {
        setTradeMode("BINARY");
      }
    }
  };

  const handleCurrencyToggle = (newCurr: "USD" | "INR") => {
    if (newCurr === tradeCurrency) return;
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

    if (entryPrice) setEntryPrice(convertValue(entryPrice, newCurr));
    if (exitPrice) setExitPrice(convertValue(exitPrice, newCurr));
    if (stopLoss) setStopLoss(convertValue(stopLoss, newCurr));
    if (target) setTarget(convertValue(target, newCurr));
    if (fees && fees !== "0") setFees(convertValue(fees, newCurr));
    if (stakeAmount) setStakeAmount(convertValue(stakeAmount, newCurr));

    setTradeCurrency(newCurr);
  };

  // Shared Fields
  const [symbol, setSymbol] = useState(existingTrade?.symbol || "");
  const [timeframe, setTimeframe] = useState(existingTrade?.timeframe || "");
  const [setup, setSetup] = useState(existingTrade?.setup || existingTrade?.setupLegacy || "");
  const [notes, setNotes] = useState(existingTrade?.entryReason || "");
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
  const [riskReward, setRiskReward] = useState(
    existingTrade?.riskReward !== undefined && existingTrade?.riskReward !== null ? String(existingTrade.riskReward) : ""
  );

  // Binary Options Fields
  const [optionType, setOptionType] = useState(
    existingTrade?.tradeMetadata?.optionType || (existingTrade?.side === "SHORT" ? "Put" : "Call")
  );
  const [stakeAmount, setStakeAmount] = useState(
    existingTrade?.size !== undefined && existingTrade?.size !== null ? String(existingTrade.size) : ""
  );
  const [payoutPercent, setPayoutPercent] = useState(
    existingTrade?.tradeMetadata?.payoutPercent
      ? String(existingTrade.tradeMetadata.payoutPercent)
      : "85"
  );
  const [binaryResult, setBinaryResult] = useState(
    existingTrade?.tradeMetadata?.result || "Win"
  );

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const csvInputRef = useRef<HTMLInputElement | null>(null);

  // Re-synchronize full form state whenever modal is opened or existingTrade updates
  useEffect(() => {
    if (isOpen) {
      if (existingTrade) {
        const cat = getTradeAccountCategory(existingTrade);
        setTargetAccount(cat);
        const mode = existingTrade.assetClass === "Binary" || cat === "binary" ? "BINARY" : "NORMAL";
        setTradeMode(mode);
        setTradeCurrency(existingTrade.currency === "INR" ? "INR" : "USD");

        setSymbol(existingTrade.symbol || "");
        setTimeframe(existingTrade.timeframe || "");
        setSetup(existingTrade.setup || existingTrade.setupLegacy || "");
        setNotes(existingTrade.entryReason || "");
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
        setRiskReward(existingTrade.riskReward !== undefined && existingTrade.riskReward !== null ? String(existingTrade.riskReward) : "");

        // Binary fields
        setOptionType(existingTrade.tradeMetadata?.optionType || (existingTrade.side === "SHORT" ? "Put" : "Call"));
        setStakeAmount(existingTrade.size !== undefined && existingTrade.size !== null ? String(existingTrade.size) : "");
        setPayoutPercent(
          existingTrade.tradeMetadata?.payoutPercent
            ? String(existingTrade.tradeMetadata.payoutPercent)
            : "85"
        );
        setBinaryResult(existingTrade.tradeMetadata?.result || "Win");
      } else {
        const userProfs = getUserProfiles();
        setAvailableProfiles(userProfs);
        const active = typeof window !== 'undefined' ? localStorage.getItem("tradinglekha_active_account") : null;
        const defaultId = (active && active !== 'all' && active !== 'consolidated') ? active : (userProfs[0]?.id || "profile_1");
        setTargetAccount(defaultId);
        
        const matched = userProfs.find((p) => p.id === defaultId) || userProfs[0];
        if (matched) {
          if (matched.name.toLowerCase().includes("binary")) setTradeMode("BINARY");
          else setTradeMode("NORMAL");
        }
      }
    }
  }, [isOpen, existingTrade]);

  // Monthly quota check: Basic: 10/mo, Pro: 150/mo, Premium: 1000/mo
  const checkMonthlyScanQuota = (): { allowed: boolean; limit: number; used: number } => {
    let tier = "basic";
    if (typeof window !== "undefined") {
      const cookieTier = document.cookie.includes("mock_tier=premium") ? "premium" : document.cookie.includes("mock_tier=pro") ? "pro" : null;
      const localTier = localStorage.getItem("tradinglekha_tier");
      tier = (localTier || cookieTier || "basic").toLowerCase();
    }
    const limit = tier === "premium" ? 1000 : tier === "pro" ? 150 : 10;
    const currentMonth = new Date().toISOString().substring(0, 7);
    const storageKey = `tradinglekha_scans_${currentMonth}`;
    const used = typeof window !== "undefined" ? Number(localStorage.getItem(storageKey) || "0") : 0;

    return { allowed: used < limit, limit, used };
  };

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

    if (quotaInfo.remaining !== undefined) {
      toast.info("AI Scan Registered", {
        description: `${quotaInfo.used}/${quotaInfo.totalLimit} monthly scans registered (${quotaInfo.remaining} left).`,
      });
    }
  };

  // 1. Handle Screenshot OCR
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const quota = checkMonthlyScanQuota();
    if (!quota.allowed) {
      toast.error("Monthly AI Vision Limit Reached", {
        description: `Your plan allows ${quota.limit} AI scans & CSV imports per month (${quota.used}/${quota.limit} used). Upgrade to Pro (150/mo) or Premium (1000/mo).`,
      });
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setIsProcessing(true);
    setProcessStep("Compressing image...");

    try {
      const { compressImageForVision } = await import("@/lib/ai-extraction-engine");
      const compressedBase64 = await compressImageForVision(file, 1200, 0.78);

      setProcessStep("Analyzing with AI Vision...");
      const res = await fetch("/api/ai/ocr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64: compressedBase64, fileName: file.name }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to extract trade details");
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
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  // 2. Intelligent CSV Parser
  const parseCSVText = (text: string) => {
    const lines = text
      .split(/\r\n|\n|\r/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) throw new Error("CSV file must contain a header and at least one data row.");

    // Detect delimiter: comma, semicolon, or tab
    const firstLine = lines[0];
    const delimiter = firstLine.includes(";") ? ";" : firstLine.includes("\t") ? "\t" : ",";

    const parseLine = (line: string): string[] => {
      const result: string[] = [];
      let cur = "";
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"' || char === "'") {
          inQuotes = !inQuotes;
        } else if (char === delimiter && !inQuotes) {
          result.push(cur.trim().replace(/^["']|["']$/g, ""));
          cur = "";
        } else {
          cur += char;
        }
      }
      result.push(cur.trim().replace(/^["']|["']$/g, ""));
      return result;
    };

    const headers = parseLine(lines[0]).map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ""));
    const firstData = parseLine(lines[1]);

    // Dictionary of column aliases
    const aliases: Record<string, string[]> = {
      symbol: ["symbol", "ticker", "tradingsymbol", "instrument", "asset", "scrip", "contract", "security", "pair", "item", "description", "name"],
      side: ["side", "type", "direction", "action", "buysell", "transaction", "order", "tradetype", "transactiontype", "orderside"],
      entryPrice: ["entryprice", "entry", "avgprice", "averageprice", "buyprice", "openprice", "price", "executionprice", "rate", "execprice", "strikeprice", "tradeprice"],
      exitPrice: ["exitprice", "exit", "sellprice", "closeprice", "closingprice", "closedprice", "squareoffprice", "settleprice", "finalprice"],
      size: ["qty", "quantity", "size", "lots", "shares", "contracts", "volume", "units", "executedqty", "filledqty", "tradedqty"],
      entryTime: ["entrytime", "opentime", "openedat", "tradedate", "orderdate", "timestamp", "date", "entrydate", "filltime", "time", "orderexecutiontime"],
      exitTime: ["exittime", "closetime", "closedat", "exitdate", "squareofftime", "settlementdate", "endtime", "closedtime"],
      fees: ["fees", "commission", "brokerage", "charges", "taxes", "stt", "totalcharges", "exchangecharges", "seifees"],
      stopLoss: ["stoploss", "sl", "stopprice", "triggerprice", "stop", "stoplossprice"],
      target: ["target", "tp", "takeprofit", "limitprice", "targetprice"],
      realizedPnl: ["realizedpnl", "pnl", "netpnl", "profit", "loss", "grosspnl", "realizedprofit", "netprofit"],
      riskAmount: ["riskamount", "risk", "initialrisk", "maxloss"],
      riskReward: ["riskreward", "rr", "plannedrr", "rewardrisk"],
      timeframe: ["timeframe", "duration", "interval", "period"],
      assetClass: ["assetclass", "segment", "market", "series", "instrumenttype"],
      currency: ["currency", "curr", "denomination", "curncy"],
    };

    const getVal = (fieldKey: string): string => {
      const candidates = aliases[fieldKey] || [fieldKey];
      for (const cand of candidates) {
        const idx = headers.findIndex((h) => h.includes(cand) || cand.includes(h));
        if (idx !== -1 && firstData[idx] !== undefined && firstData[idx] !== "") {
          return firstData[idx];
        }
      }
      return "";
    };

    const cleanNum = (val: string): number | null => {
      if (!val) return null;
      const cleaned = val.replace(/[^0-9.-]/g, "");
      const n = parseFloat(cleaned);
      return isNaN(n) ? null : n;
    };

    const rawSide = getVal("side").toUpperCase();
    let detectedSide: "LONG" | "SHORT" = "LONG";
    if (rawSide.includes("SELL") || rawSide.includes("SHORT") || rawSide === "S" || rawSide.includes("PUT") || rawSide.includes("PE")) {
      detectedSide = "SHORT";
    }

    const rawCurr = getVal("currency").toUpperCase();
    let detectedCurrency: "USD" | "INR" = "USD";
    if (rawCurr.includes("INR") || rawCurr.includes("RS") || rawCurr.includes("₹")) {
      detectedCurrency = "INR";
    }

    const extractedEntryPrice = cleanNum(getVal("entryPrice"));
    const extractedExitPrice = cleanNum(getVal("exitPrice"));
    const extractedSize = cleanNum(getVal("size")) ?? 1;
    const extractedFees = cleanNum(getVal("fees")) ?? 0;
    const extractedStopLoss = cleanNum(getVal("stopLoss"));
    const extractedTarget = cleanNum(getVal("target"));
    let extractedPnl = cleanNum(getVal("realizedPnl"));

    // Auto-calculate Realized PnL if not explicitly in CSV
    if (extractedPnl === null && extractedEntryPrice !== null && extractedExitPrice !== null) {
      if (detectedSide === "LONG") {
        extractedPnl = Number(((extractedExitPrice - extractedEntryPrice) * extractedSize - extractedFees).toFixed(2));
      } else {
        extractedPnl = Number(((extractedEntryPrice - extractedExitPrice) * extractedSize - extractedFees).toFixed(2));
      }
    }

    // Auto-calculate Risk Amount
    let extractedRisk = cleanNum(getVal("riskAmount"));
    if (extractedRisk === null && extractedEntryPrice !== null && extractedStopLoss !== null) {
      extractedRisk = Number((Math.abs(extractedEntryPrice - extractedStopLoss) * extractedSize).toFixed(2));
    }

    // Auto-calculate Risk/Reward
    let extractedRr = cleanNum(getVal("riskReward"));
    if (extractedRr === null && extractedEntryPrice !== null && extractedStopLoss !== null && extractedTarget !== null) {
      const r = Math.abs(extractedEntryPrice - extractedStopLoss);
      const rew = Math.abs(extractedTarget - extractedEntryPrice);
      if (r > 0) extractedRr = Number((rew / r).toFixed(2));
    }

    return {
      symbol: getVal("symbol").toUpperCase(),
      side: detectedSide,
      size: extractedSize,
      entryPrice: extractedEntryPrice,
      exitPrice: extractedExitPrice,
      entryTime: getVal("entryTime"),
      exitTime: getVal("exitTime"),
      fees: extractedFees,
      stopLoss: extractedStopLoss,
      target: extractedTarget,
      realizedPnl: extractedPnl,
      riskAmount: extractedRisk,
      riskReward: extractedRr,
      timeframe: getVal("timeframe"),
      assetClass: getVal("assetClass"),
      currency: detectedCurrency,
      totalRows: lines.length - 1,
    };
  };

  const handleCSVChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Quota check
    const quota = checkMonthlyScanQuota();
    if (!quota.allowed) {
      toast.error("Monthly Scan & Import Limit Reached", {
        description: `Your plan allows ${quota.limit} CSV imports & AI scans per month (${quota.used}/${quota.limit} used). Upgrade to Pro (150/mo) or Premium (1000/mo) to continue.`,
      });
      if (csvInputRef.current) csvInputRef.current.value = "";
      return;
    }

    setIsProcessing(true);
    setProcessStep("Parsing CSV columns...");

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const text = evt.target?.result as string;

        // Security & Anti-Cheat Validation for Leaderboard Integrity
        setProcessStep("Validating broker statement security...");
        try {
          const valRes = await fetch("/api/trades/csv-validate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ fileContent: text, fileName: file.name }),
          });
          const valData = await valRes.json();
          if (!valRes.ok || valData.rejected) {
            toast.error("CSV Rejected", {
              description: valData.error || "File rejected due to simulation / demo account indicators.",
            });
            setIsProcessing(false);
            setProcessStep("");
            if (csvInputRef.current) csvInputRef.current.value = "";
            return;
          }
          if (valData.flagged) {
            toast.info("Flagged for Fair Review", {
              description: "File imported as Unverified. Anomalies flagged for leaderboard admin audit.",
            });
          }
        } catch (valErr) {
          console.warn("CSV validation offline check:", valErr);
        }

        setProcessStep("Parsing CSV columns...");
        const parsed = parseCSVText(text);

        applyExtractedData(parsed, `CSV File (${file.name})`);
        recordScanUsage();

        if (parsed.totalRows > 1) {
          toast.info(`Imported Trade 1 of ${parsed.totalRows}`, {
            description: "First trade loaded from your CSV. Review and adjust any fields before saving.",
          });
        }
      } catch (err: any) {
        toast.error("CSV Parse Error", { description: err.message || "Failed to parse CSV columns." });
      } finally {
        setIsProcessing(false);
        setProcessStep("");
        if (csvInputRef.current) csvInputRef.current.value = "";
      }
    };
    reader.readAsText(file);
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
      if (data.optionType) setOptionType(data.optionType);
      if (data.binaryResult) setBinaryResult(data.binaryResult);
      if (data.size) setStakeAmount(String(data.size));
    } else {
      setTradeMode("NORMAL");
    }

    toast.success(`Trade auto-filled from ${sourceName}!`, {
      description: `${data.symbol || "Asset"} ${data.side || "Trade"} • Entry: ${data.entryPrice || "--"} | Exit: ${data.exitPrice || "--"} • Timestamps extracted.`,
    });
  };

  const handleQuickPreset = async (presetKey: string) => {
    setIsProcessing(true);
    setProcessStep(`Loading sample ${presetKey} slip...`);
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
        toast.error("Required fields missing", { description: "Please provide Symbol, Entry Price, and Exit Price." });
        return;
      }
    } else {
      if (!symbol || !stakeAmount || !payoutPercent) {
        toast.error("Required fields missing", { description: "Please provide Asset, Stake Amount, and Payout %." });
        return;
      }
    }

    setIsSaving(true);

    const parsedOpenedAt = entryTime 
      ? new Date(entryTime).toISOString() 
      : (existingTrade?.openedAt || existingTrade?.entryTime || new Date().toISOString());

    const parsedClosedAt = exitTime 
      ? new Date(exitTime).toISOString() 
      : (existingTrade?.closedAt || existingTrade?.exitTime || parsedOpenedAt);

    const parsedEntryTime = entryTime 
      ? new Date(entryTime).toISOString() 
      : (existingTrade?.entryTime || parsedOpenedAt);

    const parsedExitTime = exitTime 
      ? new Date(exitTime).toISOString() 
      : (existingTrade?.exitTime || null);

    const tradePayload: any = {
      ...(existingTrade?.tradeMetadata || {}),
      symbol: symbol.toUpperCase(),
      openedAt: parsedOpenedAt,
      closedAt: parsedClosedAt,
      entryTime: parsedEntryTime,
      exitTime: parsedExitTime,
      currency: tradeCurrency,
      status: "CLOSED",
      timeframe,
      setup: setup.trim() || null,
      entryReason: notes.trim() || selectedBehavioralTag || null,
      psychology: {
        ...(typeof existingTrade?.psychology === "object" ? existingTrade.psychology : {}),
        noteSentiment,
        behavioralTag: selectedBehavioralTag || null,
      },
      mistakes:
        noteSentiment === "NEGATIVE" && selectedBehavioralTag
          ? [selectedBehavioralTag]
          : (existingTrade?.mistakes || []),
      fees: parseFloat(fees) || 0,
      emotion,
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
      tradePayload.riskAmount = riskAmount ? parseFloat(riskAmount) : null;
      tradePayload.riskReward = riskReward ? parseFloat(riskReward) : null;
      tradePayload.realizedPnl = side === "LONG" ? (ex - e) * s * m - f : (e - ex) * s * m - f;
      const profs = availableProfiles.length > 0 ? availableProfiles : getUserProfiles();
      const matchedProf = profs.find((p) => p.id === targetAccount);
      tradePayload.assetClass = matchedProf?.marketType || "Equity";
      tradePayload.accountCategory = targetAccount;
      tradePayload.accountId = targetAccount;
      tradePayload.tradeMetadata = {
        ...(tradePayload.tradeMetadata || {}),
        accountCategory: targetAccount,
        accountId: targetAccount,
        accountName: matchedProf?.name || "Primary Profile",
      };
    } else {
      const stake = parseFloat(stakeAmount) || 0;
      const payout = parseFloat(payoutPercent) || 0;
      const profs = availableProfiles.length > 0 ? availableProfiles : getUserProfiles();
      const matchedProf = profs.find((p) => p.id === targetAccount);

      tradePayload.side = optionType === "Call" || optionType === "High" ? "LONG" : "SHORT";
      tradePayload.assetClass = "Binary";
      tradePayload.size = stake;
      tradePayload.entryPrice = stake;
      tradePayload.realizedPnl = binaryResult === "Win" || binaryResult === "ITM" ? stake * (payout / 100) : -stake;
      tradePayload.accountCategory = targetAccount;
      tradePayload.accountId = targetAccount;
      tradePayload.tradeMetadata = {
        expiryDuration,
        optionType,
        payoutPercent: payout,
        result: binaryResult,
        accountCategory: targetAccount,
        accountId: targetAccount,
        accountName: matchedProf?.name || "Binary Profile",
      };
    }

    // Optimistic Update
    const optimisticTrade = {
      ...(existingTrade || {}),
      ...tradePayload,
      accountCategory: targetAccount,
      id: existingTrade ? existingTrade.id : `temp-${Date.now()}`,
      isOptimistic: true,
    };

    if (onTradeSaved) onTradeSaved(optimisticTrade);
    if (onTradeLogged) onTradeLogged();
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("tradeSaved", { detail: optimisticTrade }));
    }

    setIsOpen(false);
    setIsSaving(false);

    toast.success(existingTrade ? "Trade updated!" : "Trade logged successfully!", {
      description: `${symbol} • ${tradeCurrency === "USD" ? "$" : "₹"}${Math.abs(tradePayload.realizedPnl).toFixed(2)} (${tradeMode === "NORMAL" ? side : optionType})`,
      position: "bottom-right",
    });

    // Background Database Sync
    try {
      const isExisting = !!(existingTrade && existingTrade.id && !existingTrade.id.startsWith("temp-"));
      fetch(
        isExisting ? `/api/trades/${existingTrade.id}` : "/api/trades",
        {
          method: isExisting ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(tradePayload),
        }
      ).then(async (res) => {
        if (res.ok) {
          const dbTrade = await res.json();
          if (typeof window !== "undefined") {
            window.dispatchEvent(
              new CustomEvent("tradeConfirmed", {
                detail: { tempId: optimisticTrade.id, dbTrade },
              })
            );
          }
        } else if (res.status === 409) {
          const errData = await res.json().catch(() => ({}));
          toast.error(errData.error || "Duplicate Trade: This trade has already been logged.");
          if (typeof window !== "undefined") {
            window.dispatchEvent(
              new CustomEvent("tradeFailed", {
                detail: { tempId: optimisticTrade.id },
              })
            );
          }
        } else {
          console.error("Failed to save to DB", await res.text().catch(() => ""));
          toast.error("Failed to save trade. Please check trade fields.");
        }
      });
    } catch (error) {
      console.error("Background sync error:", error);
    }
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) setIsOpen(false);
  };

  const triggerElement = customTrigger ? (
    React.isValidElement(customTrigger) ? (
      React.cloneElement(customTrigger as React.ReactElement<any>, {
        onClick: (e: React.MouseEvent) => {
          const existingOnClick = (customTrigger.props as any)?.onClick;
          existingOnClick?.(e);
          setIsOpen(true);
        },
      })
    ) : (
      <div onClick={() => setIsOpen(true)} className="cursor-pointer">
        {customTrigger}
      </div>
    )
  ) : (
    <button
      onClick={() => setIsOpen(true)}
      className="w-full flex items-center justify-center gap-2 py-2.5 bg-zinc-900 hover:bg-zinc-800 dark:bg-[#2E5D9F] dark:hover:bg-[#5B8DEF] text-white rounded-lg text-sm font-semibold transition-all shadow-sm"
    >
      <Plus size={16} />
      <span>Log Trade</span>
    </button>
  );

  return (
    <>
      {triggerElement}
      {isOpen &&
        mounted &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            onClick={handleBackdropClick}
            className="fixed inset-0 z-[999] flex items-center justify-center p-3 sm:p-6 bg-black/60 dark:bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
            data-lenis-prevent="true"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-card border border-border rounded-2xl w-full max-w-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-200"
            >
              {/* Header */}
              <div className="px-6 py-4 border-b border-border flex justify-between items-center bg-card">
                <div>
                  <h2 className="text-lg font-bold text-foreground">
                    {existingTrade ? `Edit Trade — ${symbol || existingTrade.symbol}` : "Log Execution"}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {existingTrade ? `Modifying existing trade record (${existingTrade.symbol || 'Trade'}). Changes update this trade directly in your journal.` : "Enter trade metrics, import from broker CSV, or extract from screenshot."}
                  </p>
                </div>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Account & Currency Switcher Bar */}
              <div className="flex flex-wrap items-center justify-between border-b border-border bg-secondary/30 px-6 py-2 gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold text-muted-foreground uppercase">
                    Account:
                  </span>
                  <div className="flex bg-secondary p-1 rounded-lg border border-border relative overflow-x-auto max-w-[420px]">
                    {(availableProfiles.length > 0 ? availableProfiles : getUserProfiles()).map((acc) => (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => handleAccountChange(acc.id)}
                        className={`relative px-2.5 py-1 text-xs font-bold rounded-md transition-colors cursor-pointer shrink-0 ${
                          targetAccount === acc.id
                            ? "text-foreground"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                        title={`${acc.name} (${acc.marketType} • ${acc.currency})`}
                      >
                        {targetAccount === acc.id && (
                          <motion.div
                            layoutId="trade-modal-account-pill"
                            className="absolute inset-0 bg-card rounded-md shadow-xs border border-border/70"
                            transition={{ type: "spring", bounce: 0.15, duration: 0.45 }}
                          />
                        )}
                        <span className="relative z-10 flex items-center gap-1">
                          {acc.shortName || acc.name}
                          <span className="text-[10px] opacity-60">({acc.currency})</span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Denomination Currency */}
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold text-muted-foreground uppercase">
                    Currency:
                  </span>
                  <div className="flex bg-secondary/80 p-0.5 rounded-lg border border-border relative">
                    {(["USD", "INR"] as const).map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => handleCurrencyToggle(c)}
                        className={`relative px-2.5 py-1 text-xs font-bold rounded-md transition-colors ${
                          tradeCurrency === c ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {tradeCurrency === c && (
                          <motion.div
                            layoutId="trade-modal-currency-pill"
                            className="absolute inset-0 bg-card rounded-md shadow-xs border border-border/70"
                            transition={{ type: "spring", bounce: 0.15, duration: 0.45 }}
                          />
                        )}
                        <span className="relative z-10">
                          {c === "USD" ? "USD ($)" : "INR (₹)"}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              {/* Scrollable Form Body */}
              <div
                className="p-6 overflow-y-auto custom-scrollbar flex-1 min-h-0 space-y-6"
                data-lenis-prevent="true"
                style={{ overscrollBehavior: "contain", WebkitOverflowScrolling: "touch" }}
              >
                {/* DUAL INGESTION ZONE: SCREENSHOT OCR & CSV UPLOAD */}
                <div className="bg-secondary/40 border border-border/80 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between border-b border-border/60 pb-2">
                    <div className="flex items-center gap-2">
                      <UploadCloud size={14} className="text-foreground" />
                      <span className="text-xs font-bold text-foreground uppercase tracking-wide">
                        Auto-Fill Trade Slip
                      </span>
                    </div>

                    <div className="flex gap-1 bg-secondary/80 p-0.5 rounded-lg border border-border/60 relative">
                      {(["OCR", "CSV"] as const).map((tab) => (
                        <button
                          key={tab}
                          type="button"
                          onClick={() => setIngestionTab(tab)}
                          className={`relative px-2.5 py-1 text-[11px] font-bold rounded-md transition-all flex items-center gap-1.5 ${
                            ingestionTab === tab ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          {ingestionTab === tab && (
                            <motion.div
                              layoutId="trade-modal-ingestion-pill"
                              className="absolute inset-0 bg-card rounded-md shadow-xs border border-border/70"
                              transition={{ type: "spring", bounce: 0.15, duration: 0.4 }}
                            />
                          )}
                          <span className="relative z-10 flex items-center gap-1.5">
                            {tab === "OCR" ? <UploadCloud size={13} /> : <FileSpreadsheet size={13} />}
                            {tab === "OCR" ? "Screenshot OCR" : "CSV File Import"}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* OCR Tab */}
                  {ingestionTab === "OCR" && (
                    <div>
                      <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileChange}
                        accept="image/png,image/jpeg,image/webp,image/jpg"
                        className="hidden"
                      />
                      <div
                        onClick={!isProcessing ? () => fileInputRef.current?.click() : undefined}
                        className="border-2 border-dashed border-border hover:border-foreground/30 rounded-xl p-5 flex flex-col items-center justify-center text-center hover:bg-primary/5 hover:border-primary/50 transition-all cursor-pointer group"
                      >
                        {isProcessing ? (
                          <div className="flex flex-col items-center py-2">
                            <div className="w-8 h-8 border-3 border-primary/30 border-t-primary rounded-full animate-spin mb-2" />
                            <p className="text-xs text-primary font-bold">{processStep || "Extracting..."}</p>
                            <p className="text-[11px] text-muted-foreground mt-0.5">Capturing prices and timestamps</p>
                          </div>
                        ) : (
                          <>
                            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-2 group-hover:scale-110 transition-transform">
                              <UploadCloud size={20} />
                            </div>
                            <h3 className="text-sm font-bold text-foreground">
                              Drop Execution Terminal Screenshot
                            </h3>
                            <p className="text-xs text-muted-foreground mt-0.5 max-w-md">
                              Supports Zerodha Kite, Groww, AngelOne, MetaTrader MT4/MT5, TradingView, or Quotex slips.
                            </p>
                          </>
                        )}
                      </div>

                      {/* Quick Presets */}
                      <div className="mt-3 pt-2.5 border-t border-border/40 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-medium text-muted-foreground">Sample slips:</span>
                        <div className="flex flex-wrap gap-1.5">
                          {[
                            { key: "zerodha", label: "Zerodha Kite", color: "bg-orange-500" },
                            { key: "groww", label: "Groww", color: "bg-emerald-500" },
                            { key: "mt5", label: "MetaTrader 5", color: "bg-sky-500" },
                            { key: "quotex", label: "Quotex Binary", color: "bg-pink-500" },
                          ].map((p) => (
                            <button
                              key={p.key}
                              type="button"
                              disabled={isProcessing}
                              onClick={(e) => {
                                e.preventDefault();
                                handleQuickPreset(p.key);
                              }}
                              className="px-2.5 py-1 text-[11px] font-semibold rounded-md bg-secondary hover:bg-primary/20 text-foreground border border-border/80 transition-all flex items-center gap-1.5"
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${p.color}`} /> {p.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* CSV Tab */}
                  {ingestionTab === "CSV" && (
                    <div>
                      <input
                        type="file"
                        ref={csvInputRef}
                        onChange={handleCSVChange}
                        accept=".csv,text/csv"
                        className="hidden"
                      />
                      <div
                        onClick={!isProcessing ? () => csvInputRef.current?.click() : undefined}
                        className="border-2 border-dashed border-emerald-500/30 rounded-xl p-5 flex flex-col items-center justify-center text-center hover:bg-emerald-500/5 hover:border-emerald-500/50 transition-all cursor-pointer group"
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
                              Upload Broker Trade Book CSV
                            </h3>
                            <p className="text-xs text-muted-foreground mt-0.5 max-w-md">
                              Auto-detects symbol, direction, quantity, entry/exit prices, fees, and timestamps from any broker CSV format.
                            </p>
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* CONDITIONAL TRADING FIELDS WITH MAGNETIC TRANSITION */}
                <AnimatePresence mode="wait">
                  {tradeMode === "NORMAL" ? (
                    <motion.div key="normal-fields" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }} className="space-y-4">
                    <div className="border-b border-border/60 pb-1 flex justify-between items-center">
                      <h4 className="text-xs font-bold text-foreground uppercase tracking-widest flex items-center gap-1.5">
                        <Activity size={13} className="text-primary" /> Execution Details
                      </h4>
                      <span className="text-[11px] text-muted-foreground font-mono">
                        {symbol || "UNTITLED"} • {side}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                          Asset / Symbol *
                        </label>
                        <div className="relative">
                          <Activity className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} />
                          <input
                            value={symbol}
                            onChange={(e) => setSymbol(e.target.value.toUpperCase())}
                            type="text"
                            placeholder="e.g. XAUUSD, RELIANCE, NIFTY, BTC"
                            className="w-full pl-9 pr-3 py-2 bg-secondary/30 border border-border rounded-xl text-sm outline-none focus:border-primary text-foreground font-semibold"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider flex items-center justify-between">
                          <span>Timeframe *</span>
                          <span className="text-[10px] text-emerald-500 font-semibold lowercase">Auto-filled</span>
                        </label>
                        <div className="flex gap-1.5 items-center">
                          <input
                            value={timeframe}
                            onChange={(e) => setTimeframe(e.target.value)}
                            type="text"
                            placeholder="5m"
                            className="w-24 px-3 py-2 bg-secondary/30 border border-border rounded-xl text-sm outline-none focus:border-foreground/30 text-foreground font-mono font-semibold"
                          />
                          <div className="flex gap-1 flex-wrap">
                            {["1m", "5m", "15m", "1h", "1D"].map((tf) => (
                              <button
                                key={tf}
                                type="button"
                                onClick={() => setTimeframe(tf)}
                                className={`px-2 py-1 text-[10px] font-bold rounded-lg border transition-all ${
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

                      <div>
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                          Direction / Side *
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setSide("LONG")}
                            className={`py-2 rounded-xl text-xs font-bold transition-all border ${
                              side === "LONG"
                                ? "bg-emerald-500/15 text-emerald-500 border-emerald-500/40 shadow-xs"
                                : "bg-secondary text-muted-foreground border-border hover:bg-secondary/80"
                            }`}
                          >
                            Buy / Long
                          </button>
                          <button
                            type="button"
                            onClick={() => setSide("SHORT")}
                            className={`py-2 rounded-xl text-xs font-bold transition-all border ${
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
                          Quantity / Lots *
                        </label>
                        <div className="relative">
                          <Hash className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} />
                          <input
                            value={size}
                            onChange={(e) => setSize(e.target.value)}
                            type="number"
                            step="any"
                            placeholder="1"
                            className="w-full pl-9 pr-3 py-2 bg-secondary/30 border border-border rounded-xl text-sm outline-none focus:border-primary text-foreground font-mono"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                          Entry Price ({tradeCurrency === "USD" ? "$" : "₹"}) *
                        </label>
                        <div className="relative">
                          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground font-mono select-none">{tradeCurrency === "USD" ? "$" : "₹"}</span>
                          <input
                            value={entryPrice}
                            onChange={(e) => setEntryPrice(e.target.value)}
                            type="number"
                            step="any"
                            placeholder="0.00"
                            className="w-full pl-9 pr-3 py-2 bg-secondary/30 border border-border rounded-xl text-sm outline-none focus:border-primary text-foreground font-mono font-semibold"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                          Exit Price ({tradeCurrency === "USD" ? "$" : "₹"}) *
                        </label>
                        <div className="relative">
                          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground font-mono select-none">{tradeCurrency === "USD" ? "$" : "₹"}</span>
                          <input
                            value={exitPrice}
                            onChange={(e) => setExitPrice(e.target.value)}
                            type="number"
                            step="any"
                            placeholder="0.00"
                            className="w-full pl-9 pr-3 py-2 bg-secondary/30 border border-border rounded-xl text-sm outline-none focus:border-primary text-foreground font-mono font-semibold"
                          />
                        </div>
                      </div>

                      {/* TIMESTAMPS: ENTRY & EXIT TIME */}
                      <div>
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider flex items-center gap-1">
                          <Clock size={12} className="text-primary" /> Entry Timestamp
                        </label>
                        <input
                          value={entryTime}
                          onChange={(e) => setEntryTime(e.target.value)}
                          type="datetime-local"
                          className="w-full px-3 py-2 bg-secondary/30 border border-border rounded-xl text-xs outline-none focus:border-primary text-foreground font-mono"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider flex items-center gap-1">
                          <Clock size={12} className="text-primary" /> Exit Timestamp
                        </label>
                        <input
                          value={exitTime}
                          onChange={(e) => setExitTime(e.target.value)}
                          type="datetime-local"
                          className="w-full px-3 py-2 bg-secondary/30 border border-border rounded-xl text-xs outline-none focus:border-primary text-foreground font-mono"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                          Stop Loss (SL)
                        </label>
                        <div className="relative">
                          <Target className="absolute left-3 top-1/2 -translate-y-1/2 text-rose-500/70" size={14} />
                          <input
                            value={stopLoss}
                            onChange={(e) => setStopLoss(e.target.value)}
                            type="number"
                            step="any"
                            placeholder="e.g. 210.50"
                            className="w-full pl-9 pr-3 py-2 bg-secondary/30 border border-border rounded-xl text-sm outline-none focus:border-foreground/30 text-foreground font-mono font-semibold"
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
                            onChange={(e) => setTarget(e.target.value)}
                            type="number"
                            step="any"
                            placeholder="Optional"
                            className="w-full pl-9 pr-3 py-2 bg-secondary/30 border border-border rounded-xl text-sm outline-none focus:border-primary text-foreground font-mono"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                          Brokerage & Fees ({tradeCurrency === "USD" ? "$" : "₹"})
                        </label>
                        <input
                          value={fees}
                          onChange={(e) => setFees(e.target.value)}
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          className="w-full px-3 py-2 bg-secondary/30 border border-border rounded-xl text-sm outline-none focus:border-primary text-foreground font-mono"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                          Multiplier (Points / Lot)
                        </label>
                        <input
                          value={multiplier}
                          onChange={(e) => setMultiplier(e.target.value)}
                          type="number"
                          step="any"
                          placeholder="1"
                          className="w-full px-3 py-2 bg-secondary/30 border border-border rounded-xl text-sm outline-none focus:border-primary text-foreground font-mono"
                        />
                      </div>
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

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                          Asset / Pair *
                        </label>
                        <input
                          value={symbol}
                          onChange={(e) => setSymbol(e.target.value.toUpperCase())}
                          type="text"
                          placeholder="e.g. EURUSD_OTC, BTCUSD"
                          className="w-full px-3 py-2 bg-secondary/30 border border-border rounded-xl text-sm outline-none focus:border-primary text-foreground font-semibold"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                          Expiry Duration
                        </label>
                        <input
                          value={expiryDuration}
                          onChange={(e) => setExpiryDuration(e.target.value)}
                          type="text"
                          placeholder="e.g. 60s, 5m, 1h"
                          className="w-full px-3 py-2 bg-secondary/30 border border-border rounded-xl text-sm outline-none focus:border-primary text-foreground"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                          Option Type *
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setOptionType("Call")}
                            className={`py-2 rounded-xl text-xs font-bold transition-all border ${
                              optionType === "Call" || optionType === "High"
                                ? "bg-emerald-500/15 text-emerald-500 border-emerald-500/40 shadow-xs"
                                : "bg-secondary text-muted-foreground border-border hover:bg-secondary/80"
                            }`}
                          >
                            Call (Higher)
                          </button>
                          <button
                            type="button"
                            onClick={() => setOptionType("Put")}
                            className={`py-2 rounded-xl text-xs font-bold transition-all border ${
                              optionType === "Put" || optionType === "Low"
                                ? "bg-rose-500/15 text-rose-500 border-rose-500/40 shadow-xs"
                                : "bg-secondary text-muted-foreground border-border hover:bg-secondary/80"
                            }`}
                          >
                            Put (Lower)
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                          Result *
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setBinaryResult("Win")}
                            className={`py-2 rounded-xl text-xs font-bold transition-all border ${
                              binaryResult === "Win" || binaryResult === "ITM"
                                ? "bg-emerald-500 text-white border-emerald-600 shadow-xs"
                                : "bg-secondary text-muted-foreground border-border hover:bg-secondary/80"
                            }`}
                          >
                            Win (ITM)
                          </button>
                          <button
                            type="button"
                            onClick={() => setBinaryResult("Loss")}
                            className={`py-2 rounded-xl text-xs font-bold transition-all border ${
                              binaryResult === "Loss" || binaryResult === "OTM"
                                ? "bg-rose-500 text-white border-rose-600 shadow-xs"
                                : "bg-secondary text-muted-foreground border-border hover:bg-secondary/80"
                            }`}
                          >
                            Loss (OTM)
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                          Stake Amount ({tradeCurrency === "USD" ? "$" : "₹"}) *
                        </label>
                        <input
                          value={stakeAmount}
                          onChange={(e) => setStakeAmount(e.target.value)}
                          type="number"
                          step="any"
                          placeholder="100.00"
                          className="w-full px-3 py-2 bg-secondary/30 border border-border rounded-xl text-sm outline-none focus:border-primary text-foreground font-mono"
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
                          className="w-full px-3 py-2 bg-secondary/30 border border-border rounded-xl text-sm outline-none focus:border-primary text-foreground font-mono"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                          Entry Timestamp
                        </label>
                        <input
                          value={entryTime}
                          onChange={(e) => setEntryTime(e.target.value)}
                          type="datetime-local"
                          className="w-full px-3 py-2 bg-secondary/30 border border-border rounded-xl text-xs outline-none focus:border-primary text-foreground font-mono"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                          Exit Timestamp
                        </label>
                        <input
                          value={exitTime}
                          onChange={(e) => setExitTime(e.target.value)}
                          type="datetime-local"
                          className="w-full px-3 py-2 bg-secondary/30 border border-border rounded-xl text-xs outline-none focus:border-primary text-foreground font-mono"
                        />
                      </div>
                    </div>
                  </motion.div>
                  )}
                </AnimatePresence>

                {/* JOURNALING, REASONING & DISCIPLINE CHECKLIST (KEPT MANUAL AS REQUESTED) */}
                <div className="space-y-4 pt-2">
                  <div className="border-b border-border/60 pb-1 flex justify-between items-center">
                    <h4 className="text-xs font-bold text-foreground uppercase tracking-widest flex items-center gap-1.5">
                      <FileText size={13} className="text-primary" /> Psychology & Rule Adherence
                    </h4>
                    <span className="text-[11px] text-muted-foreground">Self-Reflection</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                        Trading Emotion
                      </label>
                      <div className="relative">
                        <select
                          value={emotion}
                          onChange={(e) => setEmotion(e.target.value)}
                          className="w-full px-3.5 py-2.5 bg-secondary/30 border border-border rounded-xl text-xs outline-none focus:border-foreground/30 text-foreground font-semibold appearance-none cursor-pointer pr-8"
                        >
                          <option value="Calm">Disciplined & Calm — Strategy followed with composure</option>
                          <option value="Confident">High Confidence — A+ setup criteria met</option>
                          <option value="Anxious">Hesitant / Anxious — Delayed entry or overthinking</option>
                          <option value="FOMO">FOMO / Chased — Chased extended price</option>
                          <option value="Angry/Revenge">Revenge / Impulsive — Emotional retaliation</option>
                          <option value="Bored">Boredom / Off-Session — Discretionary impatience</option>
                          <option value="Other">Neutral / Other</option>
                        </select>
                        <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                        Playbook Setup / Strategy
                      </label>
                      <input
                        list="setups-list"
                        value={setup}
                        onChange={(e) => setSetup(e.target.value)}
                        placeholder="e.g. London Breakout, Liquidity Sweep"
                        className="w-full px-3 py-2.5 bg-secondary/30 border border-border rounded-xl text-sm outline-none focus:border-primary text-foreground font-medium"
                      />
                      <datalist id="setups-list">
                        {availableSetups.map((s) => (
                          <option key={s.id} value={s.name} />
                        ))}
                      </datalist>
                    </div>
                  </div>

                  {/* REDESIGNED RULE CHECKLIST */}
                  <div className="bg-secondary/30 border border-border/80 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                          <CheckCircle2 size={14} className={followedPlan ? "text-emerald-500" : "text-amber-500"} />
                          Pre-Trade Discipline Checklist
                        </label>
                        <p className="text-[11px] text-muted-foreground">
                          {availableRules.length === 0
                            ? "Confirm whether you adhered strictly to your trading rules."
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

                    {availableRules.length === 0 ? (
                      <div className="flex gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setFollowedPlan(true)}
                          className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all border ${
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
                          className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all border ${
                            !followedPlan
                              ? "bg-rose-500/15 text-rose-500 border-rose-500/40 shadow-xs"
                              : "bg-card text-muted-foreground border-border hover:bg-secondary"
                          }`}
                        >
                          Broke Plan / Mistake
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1 custom-scrollbar">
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
                              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-all border ${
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

                  <div className="bg-secondary/20 border border-border/80 rounded-2xl p-4 space-y-3.5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <label className="text-xs font-bold text-foreground flex items-center gap-1.5 uppercase tracking-wider">
                          <FileText size={14} className="text-muted-foreground" />
                          Trade Notes &amp; Behavioral Reflection
                        </label>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          Categorize as a Positive Edge or a Negative Leak for habit analytics.
                        </p>
                      </div>

                      {/* Note Sentiment Toggle */}
                      <div className="flex items-center gap-1 bg-secondary/80 p-1 rounded-xl border border-border shrink-0 relative">
                        <button
                          type="button"
                          onClick={() => {
                            setNoteSentiment("POSITIVE");
                            if (negativeLeakTags.includes(selectedBehavioralTag)) setSelectedBehavioralTag("");
                          }}
                          className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                            noteSentiment === "POSITIVE"
                              ? "text-emerald-500 font-bold"
                              : "text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          {noteSentiment === "POSITIVE" && (
                            <motion.div
                              layoutId="trade-note-sentiment-pill"
                              className="absolute inset-0 bg-emerald-500/15 border border-emerald-500/30 rounded-lg shadow-xs"
                              transition={{ type: "spring", stiffness: 450, damping: 32 }}
                            />
                          )}
                          <span className="relative z-10 flex items-center gap-1.5">
                            <CheckCircle2 size={13} />
                            Positive Note
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setNoteSentiment("NEGATIVE");
                            if (positiveHabitTags.includes(selectedBehavioralTag)) setSelectedBehavioralTag("");
                          }}
                          className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                            noteSentiment === "NEGATIVE"
                              ? "text-rose-500 font-bold"
                              : "text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          {noteSentiment === "NEGATIVE" && (
                            <motion.div
                              layoutId="trade-note-sentiment-pill"
                              className="absolute inset-0 bg-rose-500/15 border border-rose-500/30 rounded-lg shadow-xs"
                              transition={{ type: "spring", stiffness: 450, damping: 32 }}
                            />
                          )}
                          <span className="relative z-10 flex items-center gap-1.5">
                            <AlertTriangle size={13} />
                            Negative Note
                          </span>
                        </button>
                      </div>
                    </div>

                    {/* Quick Behavioral Tags */}
                    <div>
                      <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block mb-1.5">
                        {noteSentiment === "POSITIVE" ? "Strengths & What Went Well:" : "Mistakes & Habit Leaks:"}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {(noteSentiment === "POSITIVE" ? positiveHabitTags : negativeLeakTags).map((tag) => {
                          const isSelected = selectedBehavioralTag === tag;
                          return (
                            <button
                              key={tag}
                              type="button"
                              onClick={() => {
                                if (isSelected) {
                                  setSelectedBehavioralTag("");
                                } else {
                                  setSelectedBehavioralTag(tag);
                                  if (!notes.trim()) {
                                    setNotes(tag);
                                  } else if (!notes.toLowerCase().includes(tag.toLowerCase())) {
                                    setNotes(`${notes.trim()} • ${tag}`);
                                  }
                                }
                              }}
                              className={`text-[11px] font-medium px-2.5 py-1 rounded-lg border transition-all ${
                                isSelected
                                  ? noteSentiment === "POSITIVE"
                                    ? "bg-emerald-500 text-white border-emerald-600 shadow-xs font-semibold"
                                    : "bg-rose-500 text-white border-rose-600 shadow-xs font-semibold"
                                  : "bg-card text-muted-foreground border-border hover:text-foreground hover:bg-secondary/60"
                              }`}
                            >
                              {tag}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Custom Note Textarea */}
                    <div className="relative">
                      <textarea
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder={
                          noteSentiment === "POSITIVE"
                            ? "Describe what worked: e.g. Waited patiently for key level retest, honored stop loss, respected sizing..."
                            : "Describe the issue: e.g. Revenge trade after morning loss, chased market due to FOMO, moved stop loss..."
                        }
                        className="w-full px-3.5 py-2.5 h-20 min-h-[64px] bg-card border border-border rounded-xl text-sm outline-none focus:border-primary text-foreground resize-y font-normal"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="px-6 py-4 border-t border-border flex justify-between items-center bg-card">
                <div className="text-xs text-muted-foreground font-mono">
                  {tradeMode === "NORMAL" ? (
                    <span>
                      {size} {symbol || "asset"} @ {entryPrice || "0"} to {exitPrice || "0"} ({tradeCurrency})
                    </span>
                  ) : (
                    <span>
                      {stakeAmount ? `${tradeCurrency === "USD" ? "$" : "₹"}${stakeAmount}` : "0"} • {binaryResult} ({payoutPercent}%)
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="px-4 py-2 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveTrade}
                    disabled={isSaving}
                    className="px-5 py-2.5 bg-primary text-primary-foreground hover:bg-primary/90 font-bold rounded-xl text-xs transition-all shadow-md disabled:opacity-50 flex items-center gap-1.5"
                  >
                    {isSaving ? "Saving..." : (existingTrade ? "Update Trade" : "Save Trade to Journal")}
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
