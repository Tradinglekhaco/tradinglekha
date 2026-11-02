'use client';

import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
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
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Badge } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { MobileArrowStepper, MobileDropdown } from "@/components/mobile/mobile-selectors";
import { Input } from "@/components/base/input/input";
import { toast } from "sonner";
import { LogTradeModal } from "@/components/log-trade-modal";

export interface PlaybookStrategy {
  id: string;
  name: string;
  category: string;
  tags: string[];
  netPnl: number;
  winRate: number;
  profitFactor: number;
  avgWin: number;
  avgLoss: number;
  tradeCount: number;
  context: string;
  entryTrigger: string;
  invalidation: string;
  targetRule: string;
  checklist: string[];
  // Personalized Strategy Document / Recipe fields
  screenshotUrl?: string;
  entryPriceMark?: string;
  stopLossMark?: string;
  targetMark?: string;
  riskRewardRatio?: string;
  timeframe?: string;
  recentTrades: {
    symbol: string;
    side: "Buy" | "Sell";
    pnl: number;
    date: string;
    loss?: boolean;
    rr?: number;
  }[];
}

const DEFAULT_STRATEGIES: PlaybookStrategy[] = [
  {
    id: "london-breakout",
    name: "London Breakout",
    category: "Breakout • London Session",
    tags: ["Forex", "High Volatility", "Opening Range"],
    netPnl: 4545.23,
    winRate: 57.8,
    profitFactor: 1.74,
    avgWin: 288.54,
    avgLoss: 227.06,
    tradeCount: 64,
    timeframe: "15m",
    entryPriceMark: "1.0850",
    stopLossMark: "1.0820 (-30 pips)",
    targetMark: "1.0925 (+75 pips)",
    riskRewardRatio: "1 : 2.5",
    context: "Wait for the first 1 hour of the London session (07:00-08:00 UTC) to establish an initial range between high and low. Look for liquidity absorption at Asian session extremes.",
    entryTrigger: "15m candle close cleanly outside the established 1h session range with volume confirmation and RSI above/below 50.",
    invalidation: "Stop loss placed 2 pips beyond the opposite side of the 15m breakout candle or the midpoint of the established 1h range.",
    targetRule: "Target 2.0x to 3.0x risk-to-reward ratio, or prior day high/low level. Scale out 50% at 1:1.5 R:R and move stop to breakeven.",
    checklist: [
      "Asian session range was less than 40 pips (coiling)",
      "London open established clear 1-hour boundaries",
      "Breakout candle closed outside range body",
      "No high-impact CPI or Central Bank news within 30 mins",
      "Risk strictly clamped to 1.0% of account equity",
    ],
    recentTrades: [
      { symbol: "EURUSD", side: "Buy", pnl: 462.38, date: "Yesterday", rr: 2.1 },
      { symbol: "GBPUSD", side: "Buy", pnl: 384.12, date: "3 days ago", rr: 1.8 },
      { symbol: "EURUSD", side: "Sell", pnl: -220.0, date: "5 days ago", loss: true, rr: -1.0 },
      { symbol: "XAUUSD", side: "Buy", pnl: 580.4, date: "1 week ago", rr: 2.6 },
    ],
  },
  {
    id: "liquidity-sweep",
    name: "Liquidity Sweep Reversal",
    category: "Reversal • ICT / Smart Money",
    tags: ["Reversal", "Futures & Crypto", "Sweep"],
    netPnl: 5852.91,
    winRate: 68.2,
    profitFactor: 2.45,
    avgWin: 412.3,
    avgLoss: 180.5,
    tradeCount: 24,
    timeframe: "5m",
    entryPriceMark: "67,450.00",
    stopLossMark: "68,120.00 (-670 pts)",
    targetMark: "65,300.00 (+2,150 pts)",
    riskRewardRatio: "1 : 3.2",
    context: "Identify key swing highs or lows from the previous day. Price must aggressively probe beyond the level to trigger retail stop orders.",
    entryTrigger: "Rapid rejection wick leaving liquidity tapped, followed by a 5m displacement candle back inside the range and Market Structure Shift (MSS).",
    invalidation: "Stop loss placed strictly 1 pip beyond the extreme sweep wick tip. If broken, setup is invalidated immediately.",
    targetRule: "Target opposing internal liquidity pool (fair value gap or opposing swing low/high). Minimum acceptable R:R is 1:3.",
    checklist: [
      "Key higher timeframe (1H/4H) liquidity level identified",
      "Wick-only violation beyond the level (no body close)",
      "Strong displacement candle showing institutional footprint",
      "Fair Value Gap (FVG) formed on lower timeframe entry",
      "Max slippage tolerance verified before execution",
    ],
    recentTrades: [
      { symbol: "NAS100", side: "Sell", pnl: 740.0, date: "2 days ago", rr: 3.2 },
      { symbol: "BTCUSDT", side: "Buy", pnl: 620.5, date: "4 days ago", rr: 2.8 },
      { symbol: "XAUUSD", side: "Sell", pnl: 485.9, date: "6 days ago", rr: 2.5 },
    ],
  },
  {
    id: "trend-continuation",
    name: "Opening Range Trend Pullback",
    category: "Trend • Indices & Equities",
    tags: ["Trend Following", "Pullback", "Equities"],
    netPnl: 2243.94,
    winRate: 53.1,
    profitFactor: 1.62,
    avgWin: 210.8,
    avgLoss: 145.2,
    tradeCount: 32,
    timeframe: "5m",
    entryPriceMark: "₹2,950.00",
    stopLossMark: "₹2,920.00 (-₹30.00)",
    targetMark: "₹3,050.00 (+₹100.00)",
    riskRewardRatio: "1 : 3.3",
    context: "Market exhibits strong directional momentum from the opening bell. 20 EMA and 50 EMA stacked cleanly on 5m and 15m timeframes.",
    entryTrigger: "First pullback to the 20 EMA with bullish/bearish engulfing confirmation candle and lower wick rejection.",
    invalidation: "Two consecutive 5m candle closes below the 50 EMA, or violation of previous swing low.",
    targetRule: "Trailing stop along the 20 EMA until first swing failure, or fixed 1:2 R:R.",
    checklist: [
      "Overall daily market bias aligns with intraday direction",
      "Volume decreasing during the pullback phase",
      "20 EMA holding dynamic support/resistance",
      "No imminent economic data releases scheduled",
    ],
    recentTrades: [
      { symbol: "RELIANCE", side: "Buy", pnl: 240.5, date: "3 days ago", rr: 2.0 },
      { symbol: "NIFTY", side: "Buy", pnl: 310.0, date: "1 week ago", rr: 2.4 },
      { symbol: "BANKNIFTY", side: "Sell", pnl: -145.0, date: "1 week ago", loss: true, rr: -1.0 },
    ],
  },
];

export function PlaybookClientPage() {
  const [strategies, setStrategies] = useState<PlaybookStrategy[]>(DEFAULT_STRATEGIES);
  const [activeStrategyId, setActiveStrategyId] = useState<string>("london-breakout");
  const [activeTab, setActiveTab] = useState<"recipe" | "describe" | "define" | "checklist" | "review">("recipe");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);

  // Checked state for live pre-flight checklist execution
  const [checkedRules, setCheckedRules] = useState<Record<string, boolean>>({});

  // Edit Marks / Screenshot Modal State
  const [isEditMarksModalOpen, setIsEditMarksModalOpen] = useState(false);
  const [editEntry, setEditEntry] = useState("");
  const [editStopLoss, setEditStopLoss] = useState("");
  const [editTarget, setEditTarget] = useState("");
  const [editRr, setEditRr] = useState("");
  const [editTimeframe, setEditTimeframe] = useState("");
  const [editScreenshotUrl, setEditScreenshotUrl] = useState("");

  // New Strategy Modal State
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [newStratName, setNewStratName] = useState("");
  const [newStratCategory, setNewStratCategory] = useState("Breakout • Session");
  const [newStratContext, setNewStratContext] = useState("");
  const [newStratTrigger, setNewStratTrigger] = useState("");
  const [newStratInvalidation, setNewStratInvalidation] = useState("");
  const [newStratTarget, setNewStratTarget] = useState("");
  const [newStratEntryMark, setNewStratEntryMark] = useState("");
  const [newStratSlMark, setNewStratSlMark] = useState("");
  const [newStratTargetMark, setNewStratTargetMark] = useState("");
  const [newStratRr, setNewStratRr] = useState("1 : 2.5");
  const [newStratTimeframe, setNewStratTimeframe] = useState("15m");
  const [newStratScreenshotUrl, setNewStratScreenshotUrl] = useState("");

  // New Rule input for active checklist
  const [newRuleInput, setNewRuleInput] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load persisted strategies from localStorage or sync from API
  useEffect(() => {
    const cached = localStorage.getItem("tradinglekha_playbook_strategies");
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setStrategies(parsed);
          setActiveStrategyId(parsed[0].id);
        }
      } catch (e) {
        console.error("Failed to parse cached strategies", e);
      }
    }
  }, []);

  const saveStrategies = (updated: PlaybookStrategy[]) => {
    setStrategies(updated);
    localStorage.setItem("tradinglekha_playbook_strategies", JSON.stringify(updated));
  };

  const currentStrategy = useMemo(() => {
    return strategies.find((s) => s.id === activeStrategyId) || strategies[0];
  }, [strategies, activeStrategyId]);

  // Open Edit Marks modal with active strategy's values
  const handleOpenEditMarks = () => {
    if (!currentStrategy) return;
    setEditEntry(currentStrategy.entryPriceMark || "");
    setEditStopLoss(currentStrategy.stopLossMark || "");
    setEditTarget(currentStrategy.targetMark || "");
    setEditRr(currentStrategy.riskRewardRatio || "1 : 2.5");
    setEditTimeframe(currentStrategy.timeframe || "15m");
    setEditScreenshotUrl(currentStrategy.screenshotUrl || "");
    setIsEditMarksModalOpen(true);
  };

  const handleSaveMarks = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = strategies.map((s) => {
      if (s.id === currentStrategy.id) {
        return {
          ...s,
          entryPriceMark: editEntry,
          stopLossMark: editStopLoss,
          targetMark: editTarget,
          riskRewardRatio: editRr,
          timeframe: editTimeframe,
          screenshotUrl: editScreenshotUrl,
        };
      }
      return s;
    });
    saveStrategies(updated);
    setIsEditMarksModalOpen(false);
    toast.success("Strategy Recipe updated!");
  };

  // Image Upload Handler (converts to Data URL for instant local storage persistence)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, isNewModal = false) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please upload an image file (PNG, JPG, WebP)");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      if (isNewModal) {
        setNewStratScreenshotUrl(dataUrl);
      } else {
        setEditScreenshotUrl(dataUrl);
        const updated = strategies.map((s) => {
          if (s.id === currentStrategy.id) {
            return { ...s, screenshotUrl: dataUrl };
          }
          return s;
        });
        saveStrategies(updated);
        toast.success("Setup chart screenshot uploaded!");
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRuleInput.trim()) return;

    const updated = strategies.map((s) => {
      if (s.id === currentStrategy.id) {
        return {
          ...s,
          checklist: [...s.checklist, newRuleInput.trim()],
        };
      }
      return s;
    });

    saveStrategies(updated);
    setNewRuleInput("");
    toast.success("Rule added to checklist");
  };

  const handleDeleteRule = (ruleIndex: number) => {
    const updated = strategies.map((s) => {
      if (s.id === currentStrategy.id) {
        return {
          ...s,
          checklist: s.checklist.filter((_, idx) => idx !== ruleIndex),
        };
      }
      return s;
    });

    saveStrategies(updated);
    toast.info("Rule removed");
  };

  const handleCreateNewStrategy = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStratName.trim()) return;

    const newStrat: PlaybookStrategy = {
      id: `strat-${Date.now()}`,
      name: newStratName.trim(),
      category: newStratCategory.trim() || "General Strategy",
      tags: ["Custom Edge"],
      netPnl: 0,
      winRate: 0,
      profitFactor: 0,
      avgWin: 0,
      avgLoss: 0,
      tradeCount: 0,
      context: newStratContext.trim() || "Define the environmental conditions and market session where this setup thrives.",
      entryTrigger: newStratTrigger.trim() || "Wait for the specific candlestick or trigger pattern before executing.",
      invalidation: newStratInvalidation.trim() || "Stop loss strictly placed beyond the setup invalidation boundary.",
      targetRule: newStratTarget.trim() || "Take profit at next major support/resistance or 1:2.0 R:R.",
      entryPriceMark: newStratEntryMark || "Trigger Zone",
      stopLossMark: newStratSlMark || "Invalidation Wick",
      targetMark: newStratTargetMark || "Opposing Liquidity",
      riskRewardRatio: newStratRr || "1 : 2.5",
      timeframe: newStratTimeframe || "15m",
      screenshotUrl: newStratScreenshotUrl || undefined,
      checklist: [
        "Higher timeframe bias confirmed",
        "Volume expansion on breakout candle",
        "Risk strictly sized to 1% of equity",
        "Stop loss in place immediately",
      ],
      recentTrades: [],
    };

    const updated = [newStrat, ...strategies];
    saveStrategies(updated);
    setActiveStrategyId(newStrat.id);
    setIsNewModalOpen(false);

    // Reset inputs
    setNewStratName("");
    setNewStratCategory("Breakout • Session");
    setNewStratContext("");
    setNewStratTrigger("");
    setNewStratInvalidation("");
    setNewStratTarget("");
    setNewStratEntryMark("");
    setNewStratSlMark("");
    setNewStratTargetMark("");
    setNewStratScreenshotUrl("");

    toast.success("New Strategy Recipe created in Playbook!");
  };

  const toggleCheckRule = (idx: number) => {
    setCheckedRules((prev) => ({
      ...prev,
      [`${currentStrategy.id}-${idx}`]: !prev[`${currentStrategy.id}-${idx}`],
    }));
  };

  const checkedCount = useMemo(() => {
    return (currentStrategy?.checklist || []).filter(
      (_, idx) => checkedRules[`${currentStrategy?.id}-${idx}`]
    ).length;
  }, [currentStrategy?.checklist, currentStrategy?.id, checkedRules]);

  const totalCount = currentStrategy?.checklist?.length || 0;
  const isClearedForExecution = totalCount > 0 && checkedCount === totalCount;

  const filteredStrategies = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return strategies;
    return strategies.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.tags.some((t) => t.toLowerCase().includes(q))
    );
  }, [strategies, searchQuery]);

  return (
    <div className="flex h-[calc(100vh-80px)] w-full overflow-hidden bg-background border border-border rounded-xl">
      {/* Hidden file input for screenshot upload */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={(e) => handleFileUpload(e, false)}
        accept="image/*"
        className="hidden"
      />

      {/* LEFT SIDEBAR: STRATEGIES LIST (Desktop preserved, hidden on mobile) */}
      <div className="hidden md:flex w-[330px] border-r border-border bg-card flex-col shrink-0">
        <div className="p-5 pb-4 border-b border-border">
          <div className="flex justify-between items-start mb-2">
            <div>
              <div className="flex items-center gap-2">
                <span className="bg-foreground text-background font-mono font-bold text-[9px] uppercase tracking-widest px-2 py-0.5 rounded">
                  RECIPES
                </span>
                <span className="text-xs text-muted-foreground font-mono">
                  {filteredStrategies.length} Setups
                </span>
              </div>
              <h2 className="text-xl font-bold text-foreground tracking-tight mt-1">Playbook</h2>
              <p className="text-xs text-muted-foreground">Standardized Strategy Documents</p>
            </div>

            <button
              onClick={() => setIsNewModalOpen(true)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-foreground text-background hover:opacity-90 font-semibold text-xs transition-all shadow-xs cursor-pointer"
            >
              <Plus size={13} />
              <span>New Setup</span>
            </button>
          </div>

          <div className="mt-3">
            <Input
              placeholder="Search playbook recipes..."
              icon={Search}
              value={searchQuery}
              onChange={(e: any) => setSearchQuery(typeof e === "string" ? e : e?.target?.value || "")}
            />
          </div>
        </div>

        {/* Strategies Scroll List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
          {filteredStrategies.map((strat, idx) => {
            const isActive = strat.id === currentStrategy.id;
            return (
              <div
                key={strat.id}
                onClick={() => setActiveStrategyId(strat.id)}
                className={`p-3 rounded-lg cursor-pointer transition-all border ${
                  isActive
                    ? "border-foreground/40 bg-secondary shadow-xs"
                    : "border-border/60 bg-card hover:bg-secondary/50 hover:border-border"
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <div
                    className={`text-[11px] font-mono font-bold mt-0.5 ${
                      isActive ? "text-foreground" : "text-muted-foreground"
                    }`}
                  >
                    #{String(idx + 1).padStart(2, "0")}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-center mb-0.5 gap-2">
                      <h4 className="font-bold text-foreground text-xs truncate">{strat.name}</h4>
                      <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-secondary text-muted-foreground border border-border">
                        {strat.timeframe || "15m"}
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground truncate mb-1.5">{strat.category}</p>

                    <div className="flex items-center justify-between text-xs">
                      <span
                        className={`font-mono font-semibold ${
                          strat.netPnl >= 0 ? "text-emerald-500" : "text-rose-500"
                        }`}
                      >
                        {strat.netPnl >= 0 ? "+" : ""}${strat.netPnl.toLocaleString()}
                      </span>
                      <span className="text-muted-foreground font-medium text-[11px]">
                        {strat.winRate}% Win • {strat.tradeCount} Trades
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* MAIN STRATEGY DOCUMENT WORKSPACE */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 custom-scrollbar">
        <div className="max-w-4xl mx-auto space-y-5 animate-in fade-in duration-200">
          
          {/* Mobile Strategy Switcher (Arrow Stepper & Dropdown) */}
          <div className="flex md:hidden items-center justify-between gap-2 border-b border-border pb-3">
            <MobileArrowStepper
              label="Setup"
              items={strategies.map((s) => ({
                id: s.id,
                label: s.name,
                badge: s.timeframe || "15m",
              }))}
              currentId={activeStrategyId}
              onChange={(newId) => setActiveStrategyId(newId)}
              dropdownHeader="Select Playbook Setup"
              className="w-full justify-between"
            />
          </div>

          {/* Strategy Title & Quick Actions */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-border">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2 py-0.5 rounded bg-secondary border border-border text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                  {currentStrategy.category}
                </span>
                <span className="text-xs text-muted-foreground font-mono">
                  Target R:R: {currentStrategy.riskRewardRatio || "1 : 2.5"}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight">
                {currentStrategy.name}
              </h1>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleOpenEditMarks}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary hover:bg-secondary/80 text-foreground text-xs font-semibold border border-border transition-all cursor-pointer"
              >
                <Edit3 size={13} />
                <span>Edit Recipe & Marks</span>
              </button>

              <LogTradeModal
                customTrigger={
                  <Button size="sm" className="font-bold flex items-center gap-1.5 shadow-xs">
                    <Plus size={14} /> Log Trade With Setup
                  </Button>
                }
              />
            </div>
          </div>

          {/* Mobile Document Tabs Stepper (<sm) */}
          <div className="flex sm:hidden items-center justify-between gap-2 border-b border-border pb-3">
            <MobileArrowStepper
              label="Section"
              items={[
                { id: "recipe", label: "Strategy Recipe" },
                { id: "define", label: "Execution Rules" },
                { id: "checklist", label: "Pre-Flight Checklist" },
                { id: "review", label: "Trade History" },
              ]}
              currentId={activeTab}
              onChange={(tabId) => setActiveTab(tabId as any)}
              dropdownHeader="Document Section"
              className="w-full justify-between"
            />
          </div>

          {/* Desktop Document Navigation Tabs (Preserved for sm+) */}
          <div className="hidden sm:flex items-center gap-2 border-b border-border pb-2 overflow-x-auto">
            {[
              { id: "recipe", title: "Strategy Recipe", subtitle: "Visual setup & blueprint" },
              { id: "define", title: "Execution Rules", subtitle: "Entry, SL, and TP criteria" },
              { id: "checklist", title: "Pre-Flight Checklist", subtitle: "Rules verification" },
              { id: "review", title: "Trade History", subtitle: "Linked journal executions" },
            ].map((tab) => {
              const isTabActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    isTabActive
                      ? "bg-foreground text-background shadow-xs"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                  }`}
                >
                  {tab.title}
                </button>
              );
            })}
          </div>

          {/* TAB 1: THE STRATEGY RECIPE (VISUAL DOCUMENT WITH MARKED CHART) */}
          {activeTab === "recipe" && (
            <div className="space-y-6 animate-in fade-in duration-200">
              
              {/* VISUAL SETUP SHOWCASE CARD (SCREENSHOT WITH ANNOTATED MARKS) */}
              <div className="rounded-xl border border-border bg-card overflow-hidden shadow-xs">
                {/* Visual Header Toolbar */}
                <div className="px-4 py-3 border-b border-border bg-secondary/40 flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-xs font-bold text-foreground uppercase tracking-wide">
                      Exemplary Setup Chart Blueprint
                    </span>
                    <span className="text-[11px] font-mono text-muted-foreground">
                      Timeframe: {currentStrategy.timeframe || "15m"}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground hover:text-foreground bg-secondary px-2.5 py-1 rounded border border-border transition-colors cursor-pointer"
                    >
                      <Camera size={12} />
                      <span>{currentStrategy.screenshotUrl ? "Replace Screenshot" : "Upload Screenshot"}</span>
                    </button>
                  </div>
                </div>

                {/* Screenshot Frame / Interactive Chart Canvas */}
                <div className="relative w-full min-h-[300px] bg-secondary/20 flex flex-col items-center justify-center p-4 overflow-hidden">
                  {currentStrategy.screenshotUrl ? (
                    <div className="relative w-full max-h-[460px] flex items-center justify-center rounded-lg overflow-hidden border border-border">
                      <img
                        src={currentStrategy.screenshotUrl}
                        alt={`${currentStrategy.name} setup`}
                        className="w-full h-full object-contain max-h-[460px]"
                      />
                    </div>
                  ) : (
                    /* Default Blueprint SVG Illustration */
                    <div className="w-full max-w-2xl py-6 flex flex-col items-center justify-center text-center">
                      <div className="w-full h-48 bg-secondary/40 border border-dashed border-border rounded-lg flex flex-col items-center justify-center p-6 mb-4">
                        <ImageIcon size={32} className="text-muted-foreground mb-2" />
                        <span className="text-xs font-semibold text-foreground">
                          No setup chart screenshot uploaded yet
                        </span>
                        <p className="text-[11px] text-muted-foreground max-w-sm mt-1">
                          Take a screenshot of your ideal chart setup, upload it here, and mark your entry, stop loss, and target levels.
                        </p>
                        <button
                          onClick={() => fileInputRef.current?.click()}
                          className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-foreground text-background text-xs font-semibold hover:opacity-90 transition-all cursor-pointer"
                        >
                          <UploadCloud size={13} />
                          <span>Upload Chart Screenshot</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Execution Marks HUD (Heads-Up Display) */}
                  <div className="w-full mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 border-t border-border">
                    <div className="p-2.5 rounded-lg bg-secondary/80 border border-border">
                      <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                        Entry Trigger Zone
                      </div>
                      <span className="text-xs font-mono font-bold text-foreground mt-0.5 block">
                        {currentStrategy.entryPriceMark || "Breakout Confirmation"}
                      </span>
                    </div>

                    <div className="p-2.5 rounded-lg bg-secondary/80 border border-border">
                      <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                        <span className="w-2 h-2 rounded-full bg-rose-500" />
                        Invalidation / Stop
                      </div>
                      <span className="text-xs font-mono font-bold text-foreground mt-0.5 block">
                        {currentStrategy.stopLossMark || "Beyond Invalidation Wick"}
                      </span>
                    </div>

                    <div className="p-2.5 rounded-lg bg-secondary/80 border border-border">
                      <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                        Profit Target
                      </div>
                      <span className="text-xs font-mono font-bold text-foreground mt-0.5 block">
                        {currentStrategy.targetMark || "1:2.5 Asymmetry / Pool"}
                      </span>
                    </div>

                    <div className="p-2.5 rounded-lg bg-secondary/80 border border-border">
                      <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                        <span className="w-2 h-2 rounded-full bg-foreground" />
                        Planned R:R Asymmetry
                      </div>
                      <span className="text-xs font-mono font-bold text-foreground mt-0.5 block">
                        {currentStrategy.riskRewardRatio || "1 : 2.5"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* 4-STEP RECIPE FORMULA */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-1.5">
                    <FileText size={13} className="text-foreground" />
                    The Strategy Recipe (Step-by-Step Instructions)
                  </h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {/* Step 1: Context */}
                  <div className="p-4 rounded-xl bg-card border border-border flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <span className="w-5 h-5 rounded-md bg-secondary text-foreground text-[11px] font-mono font-bold flex items-center justify-center border border-border">
                          1
                        </span>
                        <span className="text-xs font-bold text-foreground">Market Ingredients (Context)</span>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {currentStrategy.context}
                      </p>
                    </div>
                  </div>

                  {/* Step 2: Trigger */}
                  <div className="p-4 rounded-xl bg-card border border-border flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <span className="w-5 h-5 rounded-md bg-emerald-600 text-white text-[11px] font-mono font-bold flex items-center justify-center">
                          2
                        </span>
                        <span className="text-xs font-bold text-foreground">The Trigger Signal</span>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {currentStrategy.entryTrigger}
                      </p>
                    </div>
                  </div>

                  {/* Step 3: Stop Loss */}
                  <div className="p-4 rounded-xl bg-card border border-border flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <span className="w-5 h-5 rounded-md bg-rose-600 text-white text-[11px] font-mono font-bold flex items-center justify-center">
                          3
                        </span>
                        <span className="text-xs font-bold text-foreground">Invalidation & Stop Loss</span>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {currentStrategy.invalidation}
                      </p>
                    </div>
                  </div>

                  {/* Step 4: Take Profit */}
                  <div className="p-4 rounded-xl bg-card border border-border flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <span className="w-5 h-5 rounded-md bg-emerald-600 text-white text-[11px] font-mono font-bold flex items-center justify-center">
                          4
                        </span>
                        <span className="text-xs font-bold text-foreground">Take Profit & Scale Out</span>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {currentStrategy.targetRule}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* INTERACTIVE PRE-FLIGHT CHECKLIST (EXECUTION VERIFICATION) */}
              <div className="p-5 rounded-xl bg-card border border-border space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2 pb-2 border-b border-border">
                  <div className="flex items-center gap-2">
                    <CheckSquare size={16} className="text-foreground" />
                    <div>
                      <h4 className="text-xs font-bold text-foreground">Pre-Flight Execution Checklist</h4>
                      <p className="text-[11px] text-muted-foreground">Tick off each rule before pressing Buy or Sell</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[11px] font-mono font-bold px-2.5 py-1 rounded ${
                        isClearedForExecution
                          ? "bg-emerald-600 text-white"
                          : "bg-secondary text-foreground border border-border"
                      }`}
                    >
                      {checkedCount} / {totalCount} Rules Verified
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5 pt-1">
                  {currentStrategy.checklist.map((rule, idx) => {
                    const isChecked = !!checkedRules[`${currentStrategy.id}-${idx}`];
                    return (
                      <div
                        key={idx}
                        onClick={() => toggleCheckRule(idx)}
                        className={`p-2.5 rounded-lg border cursor-pointer transition-all flex items-center justify-between ${
                          isChecked
                            ? "bg-emerald-500/10 border-emerald-500/30 text-foreground"
                            : "bg-secondary/40 border-border/70 hover:bg-secondary text-muted-foreground"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`w-4 h-4 rounded flex items-center justify-center text-[10px] font-bold transition-all ${
                              isChecked
                                ? "bg-emerald-600 text-white"
                                : "border border-border bg-card"
                            }`}
                          >
                            {isChecked && <Check size={11} />}
                          </div>
                          <span className={`text-xs font-medium ${isChecked ? "text-foreground font-semibold" : ""}`}>
                            {rule}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

            </div>
          )}

          {/* TAB 2: DEFINE (DETAILED RULES BREAKDOWN) */}
          {activeTab === "define" && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-in fade-in duration-200">
              <div className="p-5 rounded-xl bg-card border border-border space-y-3 flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-bold text-white uppercase tracking-widest bg-emerald-600 px-2 py-0.5 rounded">
                    Entry Rule
                  </span>
                  <h3 className="text-sm font-bold text-foreground mt-2 mb-1">Entry Trigger</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed bg-secondary/50 p-3 rounded-lg border border-border mt-2">
                    {currentStrategy.entryTrigger}
                  </p>
                </div>
              </div>

              <div className="p-5 rounded-xl bg-card border border-border space-y-3 flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-bold text-white uppercase tracking-widest bg-rose-600 px-2 py-0.5 rounded">
                    Stop Loss Rule
                  </span>
                  <h3 className="text-sm font-bold text-foreground mt-2 mb-1">Invalidation</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed bg-secondary/50 p-3 rounded-lg border border-border mt-2">
                    {currentStrategy.invalidation}
                  </p>
                </div>
              </div>

              <div className="p-5 rounded-xl bg-card border border-border space-y-3 flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-bold text-white uppercase tracking-widest bg-emerald-600 px-2 py-0.5 rounded">
                    Take Profit Rule
                  </span>
                  <h3 className="text-sm font-bold text-foreground mt-2 mb-1">Target Strategy</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed bg-secondary/50 p-3 rounded-lg border border-border mt-2">
                    {currentStrategy.targetRule}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: CHECKLIST BUILDER */}
          {activeTab === "checklist" && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="p-5 rounded-xl bg-card border border-border space-y-4">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="text-sm font-bold text-foreground">
                      Checklist Management ({currentStrategy.checklist.length} Rules)
                    </h3>
                    <p className="text-xs text-muted-foreground">Add or remove non-negotiable execution criteria.</p>
                  </div>
                </div>

                <div className="space-y-2">
                  {currentStrategy.checklist.map((rule, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-3 rounded-lg bg-secondary/50 border border-border"
                    >
                      <div className="flex items-center gap-2.5">
                        <CheckCircle2 size={15} className="text-foreground shrink-0" />
                        <span className="text-xs font-medium text-foreground">{rule}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteRule(idx)}
                        className="text-muted-foreground hover:text-rose-500 p-1 transition-colors cursor-pointer"
                        title="Remove Rule"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleAddRule} className="flex gap-2 pt-2 border-t border-border">
                  <input
                    type="text"
                    required
                    placeholder="Type a new rule (e.g. Higher timeframe 1H trend is aligned)..."
                    value={newRuleInput}
                    onChange={(e) => setNewRuleInput(e.target.value)}
                    className="flex-1 px-3.5 py-2 bg-secondary border border-border rounded-lg text-xs outline-none focus:border-foreground/40 text-foreground"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-foreground text-background text-xs font-semibold hover:opacity-90 transition-all cursor-pointer"
                  >
                    Add Rule
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* TAB 4: REVIEW (TAGGED TRADES) */}
          {activeTab === "review" && (
            <div className="p-5 rounded-xl bg-card border border-border space-y-4 animate-in fade-in duration-200">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Recorded Journal Executions
              </h3>

              <div className="space-y-2">
                {currentStrategy.recentTrades.length === 0 ? (
                  <div className="p-8 text-center text-xs text-muted-foreground bg-secondary/30 rounded-lg">
                    No trades tagged with {currentStrategy.name} yet.
                  </div>
                ) : (
                  currentStrategy.recentTrades.map((trade, i) => (
                    <div
                      key={i}
                      className="flex justify-between items-center p-3 rounded-lg bg-secondary/40 border border-border"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-1.5 h-6 rounded-full ${
                            trade.loss ? "bg-rose-500" : "bg-emerald-500"
                          }`}
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-foreground text-xs">{trade.symbol}</span>
                            <span
                              className={`text-[10px] font-bold px-1.5 py-0.2 rounded text-white ${
                                trade.side === "Buy" ? "bg-emerald-600" : "bg-rose-600"
                              }`}
                            >
                              {trade.side.toUpperCase()}
                            </span>
                          </div>
                          <span className="text-[11px] text-muted-foreground">
                            {trade.date} {trade.rr ? `• ${trade.rr}R` : ""}
                          </span>
                        </div>
                      </div>

                      <div className="text-right font-mono text-xs font-bold">
                        <span className={trade.loss ? "text-rose-500" : "text-emerald-500"}>
                          {trade.loss ? "" : "+"}${trade.pnl.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

        </div>
      </div>

      {/* EDIT MARKS & SCREENSHOT MODAL */}
      {isEditMarksModalOpen && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-black/60 dark:bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-card border border-border rounded-xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200"
          >
            <div className="px-5 py-3.5 border-b border-border flex justify-between items-center bg-card">
              <div>
                <h3 className="text-sm font-bold text-foreground">Edit Recipe Execution Marks</h3>
                <p className="text-[11px] text-muted-foreground">Annotate Entry, Stop Loss & Target parameters</p>
              </div>
              <button
                onClick={() => setIsEditMarksModalOpen(false)}
                className="p-1 rounded-lg hover:bg-secondary text-muted-foreground transition-colors cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>

            <form onSubmit={handleSaveMarks} className="p-5 overflow-y-auto space-y-3.5 custom-scrollbar">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                    Entry Level / Trigger *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. ₹2,950.00 or 1.0850"
                    value={editEntry}
                    onChange={(e) => setEditEntry(e.target.value)}
                    className="w-full px-3 py-2 bg-secondary border border-border rounded-lg text-xs outline-none focus:border-foreground/50 text-foreground font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                    Stop Loss / Invalidation *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. ₹2,920.00 (-30 pts)"
                    value={editStopLoss}
                    onChange={(e) => setEditStopLoss(e.target.value)}
                    className="w-full px-3 py-2 bg-secondary border border-border rounded-lg text-xs outline-none focus:border-foreground/50 text-foreground font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                    Profit Target *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. ₹3,050.00 (+100 pts)"
                    value={editTarget}
                    onChange={(e) => setEditTarget(e.target.value)}
                    className="w-full px-3 py-2 bg-secondary border border-border rounded-lg text-xs outline-none focus:border-foreground/50 text-foreground font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                    Risk : Reward Ratio
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 1 : 2.5"
                    value={editRr}
                    onChange={(e) => setEditRr(e.target.value)}
                    className="w-full px-3 py-2 bg-secondary border border-border rounded-lg text-xs outline-none focus:border-foreground/50 text-foreground font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                  Timeframe
                </label>
                <input
                  type="text"
                  placeholder="e.g. 5m, 15m, 1H"
                  value={editTimeframe}
                  onChange={(e) => setEditTimeframe(e.target.value)}
                  className="w-full px-3 py-2 bg-secondary border border-border rounded-lg text-xs outline-none focus:border-foreground/50 text-foreground font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                  Screenshot Image URL or Upload File
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Paste image link or upload below..."
                    value={editScreenshotUrl}
                    onChange={(e) => setEditScreenshotUrl(e.target.value)}
                    className="flex-1 px-3 py-2 bg-secondary border border-border rounded-lg text-xs outline-none focus:border-foreground/50 text-foreground font-mono truncate"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3 py-2 rounded-lg bg-secondary border border-border hover:bg-secondary/80 text-foreground text-xs font-semibold cursor-pointer shrink-0"
                  >
                    Browse
                  </button>
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setIsEditMarksModalOpen(false)}
                  className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-border bg-secondary hover:bg-secondary/80 text-foreground transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-foreground text-background text-xs font-semibold hover:opacity-90 transition-all cursor-pointer"
                >
                  Save Marks
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* NEW STRATEGY RECIPE MODAL */}
      {isNewModalOpen && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-black/60 dark:bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-card border border-border rounded-xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200"
          >
            <div className="px-5 py-3.5 border-b border-border flex justify-between items-center bg-card">
              <div>
                <h3 className="text-sm font-bold text-foreground">Create Strategy Recipe</h3>
                <p className="text-[11px] text-muted-foreground">Define your repeatable execution recipe</p>
              </div>
              <button
                onClick={() => setIsNewModalOpen(false)}
                className="p-1 rounded-lg hover:bg-secondary text-muted-foreground transition-colors cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>

            <form onSubmit={handleCreateNewStrategy} className="p-5 overflow-y-auto space-y-3.5 custom-scrollbar">
              <div>
                <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                  Recipe Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Bull Flag Breakout, Asian Range Sweep"
                  value={newStratName}
                  onChange={(e) => setNewStratName(e.target.value)}
                  className="w-full px-3 py-2 bg-secondary border border-border rounded-lg text-xs outline-none focus:border-foreground/50 text-foreground font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                    Category / Market
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Breakout • London, Trend • Equities"
                    value={newStratCategory}
                    onChange={(e) => setNewStratCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-secondary border border-border rounded-lg text-xs outline-none focus:border-foreground/50 text-foreground"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                    Timeframe
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 5m, 15m, 1H"
                    value={newStratTimeframe}
                    onChange={(e) => setNewStratTimeframe(e.target.value)}
                    className="w-full px-3 py-2 bg-secondary border border-border rounded-lg text-xs outline-none focus:border-foreground/50 text-foreground font-mono"
                  />
                </div>
              </div>

              {/* Execution Marks */}
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                    Entry Level
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. ₹2,950"
                    value={newStratEntryMark}
                    onChange={(e) => setNewStratEntryMark(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-secondary border border-border rounded text-xs outline-none focus:border-foreground/50 text-foreground font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                    Stop Loss
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. ₹2,920"
                    value={newStratSlMark}
                    onChange={(e) => setNewStratSlMark(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-secondary border border-border rounded text-xs outline-none focus:border-foreground/50 text-foreground font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                    Target
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. ₹3,050"
                    value={newStratTargetMark}
                    onChange={(e) => setNewStratTargetMark(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-secondary border border-border rounded text-xs outline-none focus:border-foreground/50 text-foreground font-mono"
                  />
                </div>
              </div>

              {/* Rules Recipe */}
              <div>
                <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                  Market Context (When to look for it)
                </label>
                <textarea
                  rows={2}
                  placeholder="What market structure or session conditions must be present?"
                  value={newStratContext}
                  onChange={(e) => setNewStratContext(e.target.value)}
                  className="w-full px-3 py-2 bg-secondary border border-border rounded-lg text-xs outline-none focus:border-foreground/50 text-foreground resize-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
                  The Exact Entry Trigger
                </label>
                <textarea
                  rows={2}
                  placeholder="What candle close, pattern or volume expansion pulls the trigger?"
                  value={newStratTrigger}
                  onChange={(e) => setNewStratTrigger(e.target.value)}
                  className="w-full px-3 py-2 bg-secondary border border-border rounded-lg text-xs outline-none focus:border-foreground/50 text-foreground resize-none"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setIsNewModalOpen(false)}
                  className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-border bg-secondary hover:bg-secondary/80 text-foreground transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-foreground text-background text-xs font-semibold hover:opacity-90 transition-all cursor-pointer"
                >
                  Save Strategy Recipe
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
