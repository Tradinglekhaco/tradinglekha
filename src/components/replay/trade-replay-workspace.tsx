"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  ChevronDown,
  TrendingUp,
  TrendingDown,
  Clock,
  ShieldAlert,
  CheckCircle2,
  XCircle,
  Maximize2,
  SidebarClose,
  SidebarOpen,
  HelpCircle,
  FileText,
  AlertCircle,
} from "lucide-react";
import { TradingViewChart } from "./tradingview-chart";
import { ReplayControls } from "./replay-controls";
import { ReplayDataResponse } from "@/lib/replay/candle-provider";

interface TradeSummaryItem {
  id: string;
  symbol: string;
  side: string;
  openedAt: string;
  realizedPnl: number | null;
  assetClass: string;
  timeframe?: string | null;
}

interface TradeReplayWorkspaceProps {
  initialTrades: TradeSummaryItem[];
  defaultTradeId?: string;
}

export function TradeReplayWorkspace({
  initialTrades,
  defaultTradeId,
}: TradeReplayWorkspaceProps) {
  const [selectedTradeId, setSelectedTradeId] = useState<string>(
    defaultTradeId || initialTrades[0]?.id || ""
  );
  const [replayData, setReplayData] = useState<ReplayDataResponse | null>(null);
  const [tradeDetails, setTradeDetails] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Playback state
  const [currentStep, setCurrentStep] = useState<number>(20);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [showDetailsPanel, setShowDetailsPanel] = useState<boolean>(true);

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Fetch replay candles whenever selectedTradeId changes
  useEffect(() => {
    if (!selectedTradeId) return;

    let isMounted = true;
    setLoading(true);
    setError(null);
    setIsPlaying(false);

    fetch(`/api/trades/${selectedTradeId}/replay?candlesBefore=20&candlesAfter=20`)
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load replay data");
        return res.json();
      })
      .then((json) => {
        if (!isMounted) return;
        if (json.success && json.data) {
          setReplayData(json.data);
          setTradeDetails(json.data.tradeDetails);
          // Start replay right before the entry candle for context
          const startStep = Math.max(1, json.data.entryCandleIndex);
          setCurrentStep(startStep);
        } else {
          setError(json.error || "Unable to load trade replay");
        }
      })
      .catch((err) => {
        if (!isMounted) return;
        setError(err.message || "Failed to load replay data");
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [selectedTradeId]);

  // Handle Playback Interval
  useEffect(() => {
    if (isPlaying) {
      const intervalMs = Math.max(150, Math.round(900 / playbackSpeed));
      timerRef.current = setInterval(() => {
        setCurrentStep((prev) => {
          if (!replayData) return prev;
          if (prev >= replayData.candles.length) {
            setIsPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }, intervalMs);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, playbackSpeed, replayData]);

  // Stepping Handlers
  const handleTogglePlay = () => {
    if (!replayData) return;
    if (currentStep >= replayData.candles.length) {
      setCurrentStep(Math.max(1, replayData.entryCandleIndex));
    }
    setIsPlaying((prev) => !prev);
  };

  const handleStepForward = () => {
    setIsPlaying(false);
    if (!replayData) return;
    setCurrentStep((prev) => Math.min(replayData.candles.length, prev + 1));
  };

  const handleStepBackward = () => {
    setIsPlaying(false);
    setCurrentStep((prev) => Math.max(1, prev - 1));
  };

  const handleReset = () => {
    setIsPlaying(false);
    setCurrentStep(1);
  };

  const handleJumpToEntry = () => {
    setIsPlaying(false);
    if (replayData) {
      setCurrentStep(replayData.entryCandleIndex + 1);
    }
  };

  const handleJumpToExit = () => {
    setIsPlaying(false);
    if (replayData) {
      setCurrentStep(replayData.exitCandleIndex + 1);
    }
  };

  const handleSeek = (step: number) => {
    setIsPlaying(false);
    setCurrentStep(step);
  };

  // Active Trade Summary Info
  const currentTrade = initialTrades.find((t) => t.id === selectedTradeId);
  const isLong = (currentTrade?.side || replayData?.tradeSummary?.side || "LONG").toUpperCase() === "LONG";
  const pnl = Number(currentTrade?.realizedPnl ?? replayData?.tradeSummary?.realizedPnl ?? 0);
  const isProfitable = pnl >= 0;

  const isINR =
    replayData?.currency === "INR" ||
    (currentTrade?.symbol &&
      (currentTrade.symbol.endsWith(".NS") ||
        currentTrade.symbol.endsWith(".BO") ||
        ["RELIANCE", "TCS", "INFY", "NIFTY", "BANKNIFTY"].includes(currentTrade.symbol.toUpperCase())));
  const currSym = isINR ? "₹" : "$";

  const formatPrice = (val: any) => {
    if (val === null || val === undefined || isNaN(Number(val))) return "-";
    const locale = isINR ? "en-IN" : "en-US";
    return `${currSym}${Number(val).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`;
  };

  return (
    <div className="flex flex-col h-[calc(100vh-80px)] w-full bg-background overflow-hidden border border-border rounded-xl">
      {/* Top Header & Trade Selection Bar */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-border bg-card/60 backdrop-blur-xs flex-wrap gap-3">
        {/* Left: Trade Dropdown & Basic Metrics */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative">
            <select
              value={selectedTradeId}
              onChange={(e) => setSelectedTradeId(e.target.value)}
              className="appearance-none bg-secondary text-foreground text-xs font-semibold pl-3 pr-8 py-1.5 rounded-lg border border-border cursor-pointer hover:border-foreground/30 transition-all focus:outline-hidden"
            >
              {initialTrades.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.symbol} • {t.side} ({Number(t.realizedPnl || 0) >= 0 ? "+" : ""}{currSym}{Number(t.realizedPnl || 0).toFixed(2)}) — {new Date(t.openedAt).toLocaleDateString()}
                </option>
              ))}
              {initialTrades.length === 0 && (
                <option value="">No trades recorded yet</option>
              )}
            </select>
            <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          </div>

          {/* Trade Direction Badge - Solid & Crisp */}
          <span
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-bold tracking-wider uppercase text-white shadow-xs ${
              isLong ? "bg-emerald-600" : "bg-rose-600"
            }`}
          >
            {isLong ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
            {isLong ? "LONG" : "SHORT"}
          </span>

          {/* P&L Badge - Solid & Refined */}
          <span
            className={`px-2.5 py-1 rounded text-xs font-mono font-semibold border ${
              isProfitable
                ? "bg-secondary text-emerald-600 dark:text-emerald-400 border-border"
                : "bg-secondary text-rose-600 dark:text-rose-400 border-border"
            }`}
          >
            {isProfitable ? "+" : ""}{currSym}{pnl.toFixed(2)}
          </span>

          {/* Asset Class & Timeframe */}
          <span className="text-xs text-muted-foreground bg-secondary/80 px-2 py-0.5 rounded border border-border/40">
            {replayData?.tradeSummary?.assetClass || currentTrade?.assetClass || "Equity"}
          </span>

          <span className="text-xs font-mono text-muted-foreground bg-secondary/80 px-2 py-0.5 rounded border border-border/40">
            {replayData?.timeframe || "5m"}
          </span>
        </div>

        {/* Right: Toggle Inspector Panel Button */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowDetailsPanel(!showDetailsPanel)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary hover:bg-secondary/80 text-muted-foreground hover:text-foreground text-xs font-medium border border-border transition-all cursor-pointer"
            title="Toggle Trade Details"
          >
            {showDetailsPanel ? <SidebarClose size={14} /> : <SidebarOpen size={14} />}
            <span>{showDetailsPanel ? "Hide Details" : "Trade Details"}</span>
          </button>
        </div>
      </div>

      {/* Workspace Body: Chart Center + Collapsible Right Inspector */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Center: Chart & Controls */}
        <div className="flex-1 flex flex-col h-full bg-background overflow-hidden relative">
          {loading ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="flex flex-col items-center gap-3 text-muted-foreground">
                <div className="w-8 h-8 rounded-full border-2 border-orange-500 border-t-transparent animate-spin" />
                <span className="text-xs font-medium">Reconstructing trade replay...</span>
              </div>
            </div>
          ) : error ? (
            <div className="flex-1 flex items-center justify-center p-6">
              <div className="max-w-md bg-rose-500/10 border border-rose-500/20 rounded-xl p-5 text-center flex flex-col items-center gap-2">
                <AlertCircle className="text-rose-500" size={24} />
                <span className="text-sm font-semibold text-rose-500">Error Loading Replay</span>
                <p className="text-xs text-muted-foreground">{error}</p>
              </div>
            </div>
          ) : replayData ? (
            <>
              {/* TradingView Chart Container */}
              <div className="flex-1 w-full h-full relative">
                <TradingViewChart
                  candles={replayData.candles}
                  visibleCount={currentStep}
                  markers={replayData.markers}
                  levels={replayData.levels}
                  symbol={replayData.symbol}
                  timeframe={replayData.timeframe}
                />
              </div>

              {/* Replay Controls Footer */}
              <ReplayControls
                isPlaying={isPlaying}
                onTogglePlay={handleTogglePlay}
                onStepForward={handleStepForward}
                onStepBackward={handleStepBackward}
                onReset={handleReset}
                onJumpToEntry={handleJumpToEntry}
                onJumpToExit={handleJumpToExit}
                currentStep={currentStep}
                totalSteps={replayData.candles.length}
                entryIndex={replayData.entryCandleIndex}
                exitIndex={replayData.exitCandleIndex}
                onSeek={handleSeek}
                playbackSpeed={playbackSpeed}
                onChangeSpeed={setPlaybackSpeed}
              />
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-muted-foreground text-xs">
              Select a trade to start the replay
            </div>
          )}
        </div>

        {/* Right: Trade Details & Context Inspector */}
        {showDetailsPanel && (
          <aside className="w-80 border-l border-border bg-card/40 backdrop-blur-xs flex flex-col overflow-y-auto custom-scrollbar p-4 gap-4 shrink-0 transition-all">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                Execution Parameters
              </h3>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-lg bg-secondary/50 border border-border/50">
                  <span className="text-[11px] text-muted-foreground block">Entry Price</span>
                  <span className="font-mono font-medium text-foreground">
                    {formatPrice(replayData?.levels?.entryPrice)}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-secondary/50 border border-border/50">
                  <span className="text-[11px] text-muted-foreground block">Exit Price</span>
                  <span className="font-mono font-medium text-foreground">
                    {formatPrice(replayData?.levels?.exitPrice)}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-secondary/50 border border-border/50">
                  <span className="text-[11px] text-muted-foreground block">Stop Loss</span>
                  <span className="font-mono font-medium text-rose-500">
                    {replayData?.levels?.stopLoss ? formatPrice(replayData.levels.stopLoss) : "None"}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-secondary/50 border border-border/50">
                  <span className="text-[11px] text-muted-foreground block">Target</span>
                  <span className="font-mono font-medium text-emerald-500">
                    {replayData?.levels?.target ? formatPrice(replayData.levels.target) : "None"}
                  </span>
                </div>
              </div>
            </div>

            {/* Discipline & Plan Alignment */}
            <div className="p-3 rounded-lg border border-border/60 bg-secondary/30 flex flex-col gap-2">
              <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                Plan Adherence
              </span>
              <div className="flex items-center gap-2">
                {tradeDetails?.followedPlan !== false ? (
                  <>
                    <CheckCircle2 size={16} className="text-emerald-500" />
                    <span className="text-xs font-medium text-foreground">Followed Trading Plan</span>
                  </>
                ) : (
                  <>
                    <XCircle size={16} className="text-rose-500" />
                    <span className="text-xs font-medium text-rose-500">Deviated from Plan</span>
                  </>
                )}
              </div>
              {tradeDetails?.emotion && (
                <div className="text-xs text-muted-foreground mt-1">
                  Emotional State: <span className="font-medium text-foreground">{tradeDetails.emotion}</span>
                </div>
              )}
            </div>

            {/* Strategy & Setup */}
            {(tradeDetails?.strategyName || tradeDetails?.setupName) && (
              <div>
                <h4 className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                  Playbook Strategy
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {tradeDetails.strategyName && (
                    <span className="px-2 py-0.5 rounded text-xs bg-foreground text-background font-semibold">
                      {tradeDetails.strategyName}
                    </span>
                  )}
                  {tradeDetails.setupName && (
                    <span className="px-2 py-0.5 rounded text-xs bg-secondary text-foreground border border-border font-medium">
                      {tradeDetails.setupName}
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Journal Context Notes */}
            {(tradeDetails?.entryReason || tradeDetails?.exitReason || tradeDetails?.lessonLearned) && (
              <div className="flex flex-col gap-3">
                <h4 className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                  Journal Reflections
                </h4>

                {tradeDetails?.entryReason && (
                  <div className="text-xs bg-secondary/30 p-2.5 rounded-lg border border-border/40">
                    <span className="font-semibold text-[11px] text-muted-foreground block mb-0.5">Entry Catalyst:</span>
                    <p className="text-foreground leading-relaxed">{tradeDetails.entryReason}</p>
                  </div>
                )}

                {tradeDetails?.exitReason && (
                  <div className="text-xs bg-secondary/30 p-2.5 rounded-lg border border-border/40">
                    <span className="font-semibold text-[11px] text-muted-foreground block mb-0.5">Exit Reason:</span>
                    <p className="text-foreground leading-relaxed">{tradeDetails.exitReason}</p>
                  </div>
                )}

                {tradeDetails?.lessonLearned && (
                  <div className="text-xs bg-emerald-500/5 p-2.5 rounded-lg border border-emerald-500/10">
                    <span className="font-semibold text-[11px] text-emerald-600 dark:text-emerald-400 block mb-0.5">Takeaway / Lesson:</span>
                    <p className="text-foreground leading-relaxed">{tradeDetails.lessonLearned}</p>
                  </div>
                )}
              </div>
            )}

            {/* Data Source Notice */}
            <div className="mt-auto pt-4 border-t border-border text-[11px] text-muted-foreground flex items-center justify-between">
              <span>Feed: {replayData?.dataSource === "calibrated_engine" ? "Calibrated Engine" : replayData?.dataSource}</span>
              <span className="font-mono">v1.0</span>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
