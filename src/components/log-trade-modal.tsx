"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { Plus, X, UploadCloud, Activity, DollarSign, Target, FileText, Hash } from "lucide-react";

export function LogTradeModal({ customTrigger, existingTrade, onTradeSaved }: { customTrigger?: React.ReactNode, existingTrade?: any, onTradeSaved?: (trade: any) => void }) {
  const [isOpen, setIsOpen] = useState(false);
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
  React.useEffect(() => {
    if(isOpen) {
      fetch('/api/setups').then(res => res.json()).then(data => {
        if(Array.isArray(data)) setAvailableSetups(data);
      }).catch(console.error);
      fetch('/api/user/rules').then(res => res.json()).then(data => {
        if(Array.isArray(data)) setAvailableRules(data);
      }).catch(console.error);
    }
  }, [isOpen]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processStep, setProcessStep] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  // Trade Mode
  const [tradeMode, setTradeMode] = useState<"NORMAL" | "BINARY">(existingTrade?.assetClass === "Binary" ? "BINARY" : "NORMAL");

  // Shared Fields
  const [symbol, setSymbol] = useState(existingTrade?.symbol || "");
  const [timeframe, setTimeframe] = useState(existingTrade?.timeframe || "");
  const [setup, setSetup] = useState(existingTrade?.setup || "");
  const [notes, setNotes] = useState(existingTrade?.entryReason || "");
  const [entryTime, setEntryTime] = useState(existingTrade?.entryTime ? new Date(existingTrade.entryTime).toISOString().slice(0, 16) : new Date().toISOString().slice(0, 16));
  const [exitTime, setExitTime] = useState(existingTrade?.exitTime ? new Date(existingTrade.exitTime).toISOString().slice(0, 16) : "");
  const [fees, setFees] = useState(existingTrade?.fees ? String(existingTrade.fees) : "0");
  const [emotion, setEmotion] = useState(existingTrade?.emotion || "Calm");
  const [followedPlan, setFollowedPlan] = useState(existingTrade?.followedPlan ?? true);
  const [multiplier, setMultiplier] = useState(existingTrade?.multiplier ? String(existingTrade.multiplier) : "1");
  const [expiryDuration, setExpiryDuration] = useState(existingTrade?.tradeMetadata?.expiryDuration || "");


  // Normal Trade Fields
  const [side, setSide] = useState(existingTrade?.side || "LONG");
  const [entryPrice, setEntryPrice] = useState(existingTrade?.entryPrice ? String(existingTrade.entryPrice) : "");
  const [exitPrice, setExitPrice] = useState(existingTrade?.exitPrice ? String(existingTrade.exitPrice) : "");
  const [size, setSize] = useState(existingTrade?.size ? String(existingTrade.size) : "1");
  const [stopLoss, setStopLoss] = useState(existingTrade?.stopLoss ? String(existingTrade.stopLoss) : "");
  const [target, setTarget] = useState(existingTrade?.target ? String(existingTrade.target) : "");
  const [riskAmount, setRiskAmount] = useState(existingTrade?.riskAmount ? String(existingTrade.riskAmount) : "");
  const [riskReward, setRiskReward] = useState(existingTrade?.riskReward ? String(existingTrade.riskReward) : "");

  // Binary Options Fields
  const [optionType, setOptionType] = useState(existingTrade?.tradeMetadata?.optionType || "Call");
  const [stakeAmount, setStakeAmount] = useState(existingTrade?.size ? String(existingTrade.size) : "");
  const [payoutPercent, setPayoutPercent] = useState(existingTrade?.tradeMetadata?.payoutPercent ? String(existingTrade.tradeMetadata.payoutPercent) : "85");
  const [binaryResult, setBinaryResult] = useState(existingTrade?.tradeMetadata?.result || "Win");

  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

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

      applyExtractedData(json.data);
    } catch (err: any) {
      console.error("AI Extraction failed:", err);
      const { toast } = await import("sonner");
      toast.error("AI Extraction Notice", {
        description: err.message || "Could not parse image. Please enter fields manually.",
      });
    } finally {
      setIsProcessing(false);
      setProcessStep("");
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const applyExtractedData = async (data: any) => {
    if (!data) return;
    if (data.symbol) setSymbol(data.symbol.toUpperCase());
    if (data.entryPrice) setEntryPrice(String(data.entryPrice));
    if (data.exitPrice) setExitPrice(String(data.exitPrice));
    if (data.size) setSize(String(data.size));
    if (data.side) setSide(data.side);
    if (data.stopLoss) setStopLoss(String(data.stopLoss));
    if (data.target) setTarget(String(data.target));
    if (data.fees) setFees(String(data.fees));
    if (data.timeframe) setTimeframe(data.timeframe);

    if (data.tradeMode === "BINARY" || data.assetClass === "Binary") {
      setTradeMode("BINARY");
      if (data.optionType) setOptionType(data.optionType);
      if (data.binaryResult) setBinaryResult(data.binaryResult);
      if (data.size) setStakeAmount(String(data.size));
    } else {
      setTradeMode("NORMAL");
    }

    const { toast } = await import("sonner");
    toast.success(`Trade auto-filled from ${data.brokerDetected || "screenshot"}!`, {
      description: `${data.symbol} ${data.side} @ ${data.entryPrice} • Confidence: ${data.confidenceScore || 98}% (Setup & Notes ready for manual entry)`,
    });
  };

  const handleQuickPreset = async (presetKey: string) => {
    setIsProcessing(true);
    setProcessStep(`Loading sample ${presetKey} terminal slip...`);
    try {
      const res = await fetch("/api/ai/ocr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ preset: presetKey }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load sample slip");
      applyExtractedData(json.data);
    } catch (err: any) {
      const { toast } = await import("sonner");
      toast.error("Preset notice", { description: err.message });
    } finally {
      setIsProcessing(false);
      setProcessStep("");
    }
  };

  const handleAIUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleSaveTrade = async () => {
    if (tradeMode === "NORMAL") {
      if (!symbol || !entryPrice || !exitPrice) return alert("Please fill required fields (Symbol, Entry, Exit)");
    } else {
      if (!symbol || !stakeAmount || !payoutPercent) return alert("Please fill required fields (Asset, Stake, Payout)");
    }
    
    setIsSaving(true);
    
    const tradePayload: any = { 
      symbol, 
      openedAt: existingTrade?.openedAt || new Date().toISOString(),
      status: 'CLOSED',
      timeframe,
      setup,
      entryReason: notes,
        entryTime: entryTime || null,
        exitTime: exitTime || null,
        fees: parseFloat(fees) || 0,
        emotion,
        followedPlan,
        multiplier: parseFloat(multiplier) || 1
      };

    if (tradeMode === "NORMAL") {
      const e = parseFloat(entryPrice);
      const ex = parseFloat(exitPrice);
      const s = parseFloat(size) || 1;
      tradePayload.side = side;
      tradePayload.entryPrice = e;
      tradePayload.exitPrice = ex;
      tradePayload.size = s;
      tradePayload.stopLoss = stopLoss ? parseFloat(stopLoss) : null;
      tradePayload.target = target ? parseFloat(target) : null;
        tradePayload.riskAmount = riskAmount ? parseFloat(riskAmount) : null;
        tradePayload.riskReward = riskReward ? parseFloat(riskReward) : null;
      tradePayload.realizedPnl = side === 'LONG' ? (ex - e) * s : (e - ex) * s;
      tradePayload.assetClass = 'Equity'; 
    } else {
      const stake = parseFloat(stakeAmount) || 0;
      const payout = parseFloat(payoutPercent) || 0;
      tradePayload.side = (optionType === "Call" || optionType === "High") ? "LONG" : "SHORT";
      tradePayload.assetClass = 'Binary';
      tradePayload.size = stake;
      tradePayload.entryPrice = stake; 
      tradePayload.realizedPnl = (binaryResult === 'Win' || binaryResult === 'ITM') ? stake * (payout / 100) : -stake;
      tradePayload.tradeMetadata = {
          expiryDuration,
        optionType,
        payoutPercent: payout,
        result: binaryResult
      };
    }

    // Optimistic update
    const optimisticTrade = {
      ...tradePayload,
      id: existingTrade ? existingTrade.id : `temp-${Date.now()}`,
      isOptimistic: true
    };

    if (onTradeSaved) onTradeSaved(optimisticTrade);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('tradeSaved', { detail: optimisticTrade }));
    }

    setIsOpen(false);
    setIsSaving(false);
    
    import('sonner').then(({ toast }) => {
      toast.success(existingTrade ? "Trade updated!" : "Trade logged successfully!", {
        description: `${symbol} - ${tradeMode === 'NORMAL' ? side : optionType}`,
        position: 'bottom-right'
      });
    });

    // Push to database in background
    try {
      fetch(existingTrade && !existingTrade.id.startsWith('temp-') ? `/api/trades/${existingTrade.id}` : "/api/trades", {
        method: existingTrade && !existingTrade.id.startsWith('temp-') ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(tradePayload),
      }).then(async res => {
        if (res.ok) {
          const dbTrade = await res.json();
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('tradeConfirmed', { 
              detail: { tempId: optimisticTrade.id, dbTrade } 
            }));
          }
        } else {
          console.error("Failed to save to DB", await res.text());
        }
      });
    } catch (error) {
      console.error("Background sync error:", error);
    }
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      setIsOpen(false);
    }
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
      <div onClick={() => setIsOpen(true)} className="cursor-pointer">{customTrigger}</div>
    )
  ) : (
    <button onClick={() => setIsOpen(true)} className="w-full flex items-center justify-center gap-2 py-2.5 bg-zinc-900 hover:bg-zinc-800 dark:bg-[#2E5D9F] dark:hover:bg-[#5B8DEF] text-white rounded-lg text-sm font-semibold transition-all shadow-sm">
      <Plus size={16} /><span>Log Trade</span>
    </button>
  );

  return (
    <>
      {triggerElement}
      {isOpen && mounted && typeof document !== "undefined" && createPortal(
        <div 
          onClick={handleBackdropClick}
          className="fixed inset-0 z-[999] flex items-center justify-center p-4 sm:p-6 bg-black/60 dark:bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
          data-lenis-prevent="true"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-card border border-border rounded-2xl w-full max-w-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200"
          >
            <div className="px-6 py-4 border-b border-border flex justify-between items-center bg-card">
              <h2 className="text-lg font-semibold text-foreground">Log a Trade</h2>
              <button onClick={() => setIsOpen(false)} className="p-1 rounded-md hover:bg-muted text-muted-foreground transition-colors"><X size={18} /></button>
            </div>

            <div className="flex border-b border-border bg-card">
              <button onClick={() => setTradeMode("NORMAL")} className={`flex-1 py-3 text-sm font-bold tracking-wide transition-colors ${tradeMode === "NORMAL" ? "border-b-2 border-primary text-primary" : "text-muted-foreground hover:text-foreground"}`}>Normal Trading</button>
              <button onClick={() => setTradeMode("BINARY")} className={`flex-1 py-3 text-sm font-bold tracking-wide transition-colors ${tradeMode === "BINARY" ? "border-b-2 border-primary text-primary" : "text-muted-foreground hover:text-foreground"}`}>Binary Options</button>
            </div>

            <div 
              className="p-6 overflow-y-auto custom-scrollbar flex-1 min-h-0"
              data-lenis-prevent="true"
              style={{ overscrollBehavior: "contain", WebkitOverflowScrolling: "touch" }}
            >
            <div className="grid grid-cols-2 gap-6">
              
              {/* TOP: AI SCREENSHOT INGESTION & AUTO-FILL */}
              <div className="col-span-2 bg-primary/5 border border-primary/20 rounded-xl p-4">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept="image/png,image/jpeg,image/webp,image/jpg"
                  className="hidden"
                />
                <div 
                  onClick={!isProcessing ? handleAIUploadClick : undefined}
                  className="border-2 border-dashed border-primary/30 rounded-lg p-5 flex flex-col items-center justify-center text-center hover:bg-primary/10 hover:border-primary/50 transition-all cursor-pointer group"
                >
                  {isProcessing ? (
                    <div className="flex flex-col items-center py-2">
                      <div className="w-8 h-8 border-3 border-primary/30 border-t-primary rounded-full animate-spin mb-2"></div>
                      <p className="text-xs text-primary font-semibold">{processStep || "Extracting Financial Parameters..."}</p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">Compressing image client-side to save 75% tokens</p>
                    </div>
                  ) : (
                    <>
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-2 group-hover:scale-110 transition-transform">
                        <UploadCloud size={20} />
                      </div>
                      <h3 className="text-sm font-bold text-foreground flex items-center gap-1.5">
                        Upload Screenshot to Auto-Fill Trade
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 font-semibold uppercase">AI Vision OCR</span>
                      </h3>
                      <p className="text-xs text-muted-foreground mt-1 max-w-md">
                        Drop your execution slip from Zerodha Kite, Groww, MT4/MT5, TradingView, or Quotex. Auto-fills prices, quantity, and P&L.
                      </p>
                    </>
                  )}
                </div>

                {/* Quick Presets for Instant Demo Testing */}
                <div className="mt-3 pt-3 border-t border-primary/10 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-muted-foreground">Or test sample terminal slips:</span>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      disabled={isProcessing}
                      onClick={(e) => { e.preventDefault(); handleQuickPreset("zerodha"); }}
                      className="px-2.5 py-1 text-[11px] font-semibold rounded-md bg-secondary hover:bg-primary/20 text-foreground border border-border/80 transition-all flex items-center gap-1"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-orange-500"></span> Zerodha Kite
                    </button>
                    <button
                      type="button"
                      disabled={isProcessing}
                      onClick={(e) => { e.preventDefault(); handleQuickPreset("groww"); }}
                      className="px-2.5 py-1 text-[11px] font-semibold rounded-md bg-secondary hover:bg-primary/20 text-foreground border border-border/80 transition-all flex items-center gap-1"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Groww Slip
                    </button>
                    <button
                      type="button"
                      disabled={isProcessing}
                      onClick={(e) => { e.preventDefault(); handleQuickPreset("mt5"); }}
                      className="px-2.5 py-1 text-[11px] font-semibold rounded-md bg-secondary hover:bg-primary/20 text-foreground border border-border/80 transition-all flex items-center gap-1"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-sky-500"></span> MetaTrader 5
                    </button>
                    <button
                      type="button"
                      disabled={isProcessing}
                      onClick={(e) => { e.preventDefault(); handleQuickPreset("quotex"); }}
                      className="px-2.5 py-1 text-[11px] font-semibold rounded-md bg-secondary hover:bg-primary/20 text-foreground border border-border/80 transition-all flex items-center gap-1"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-pink-500"></span> Quotex Binary
                    </button>
                  </div>
                </div>
              </div>

              {/* NORMAL TRADING FIELDS */}
              {tradeMode === "NORMAL" && (
                  <>
                    <div className="col-span-2 pt-1 pb-2 mb-1 border-b border-border/50">
                      <h4 className="text-xs font-bold text-foreground uppercase tracking-widest">Trade Details</h4>
                    </div>
                    
                    <div className="col-span-2 sm:col-span-1">
                      <label className="block text-[11px] font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Asset / Symbol</label>
                      <div className="relative"><Activity className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} /><input value={symbol} onChange={(e) => setSymbol(e.target.value)} type="text" placeholder="e.g. EURUSD, BTC" className="w-full pl-9 pr-3 py-2 bg-card border border-border rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary text-foreground" /></div>
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <label className="block text-[11px] font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Timeframe</label>
                      <input value={timeframe} onChange={(e) => setTimeframe(e.target.value)} type="text" placeholder="e.g. 5m, 1H, Daily" className="w-full px-3 py-2 bg-card border border-border rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary text-foreground" />
                    </div>

                    <div className="col-span-2 sm:col-span-1">
                      <label className="block text-[11px] font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Entry Time</label>
                      <input value={entryTime} onChange={(e) => setEntryTime(e.target.value)} type="datetime-local" className="w-full px-3 py-2 bg-card border border-border rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary text-foreground" />
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <label className="block text-[11px] font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Exit Time</label>
                      <input value={exitTime} onChange={(e) => setExitTime(e.target.value)} type="datetime-local" className="w-full px-3 py-2 bg-card border border-border rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary text-foreground" />
                    </div>

                    <div className="col-span-2 sm:col-span-1">
                      <label className="block text-[11px] font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Fees / Commission</label>
                      <div className="relative"><DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} /><input value={fees} onChange={(e) => setFees(e.target.value)} type="number" step="0.01" placeholder="0" className="w-full pl-9 pr-3 py-2 bg-card border border-border rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary text-foreground" /></div>
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <label className="block text-[11px] font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Multiplier (Lot/Contract)</label>
                      <div className="relative"><Hash className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} /><input value={multiplier} onChange={(e) => setMultiplier(e.target.value)} type="number" step="0.01" className="w-full pl-9 pr-3 py-2 bg-card border border-border rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary text-foreground" /></div>
                    </div>
                    
                    <div className="col-span-2 mt-4 pt-1 pb-2 mb-1 border-b border-border/50">
                      <h4 className="text-xs font-bold text-foreground uppercase tracking-widest">Execution</h4>
                    </div>

                    <div className="col-span-2 sm:col-span-1">
                      <label className="block text-[11px] font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Direction</label>
                      <div className="flex gap-2">
                        <button onClick={() => setSide('LONG')} className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-colors border ${side === 'LONG' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20 shadow-sm' : 'bg-muted text-muted-foreground border-border hover:bg-muted/80'}`}>Long</button>
                        <button onClick={() => setSide('SHORT')} className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-colors border ${side === 'SHORT' ? 'bg-rose-500/10 text-rose-500 border-rose-500/20 shadow-sm' : 'bg-muted text-muted-foreground border-border hover:bg-muted/80'}`}>Short</button>
                      </div>
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <label className="block text-[11px] font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Quantity / Lots</label>
                      <div className="relative"><Hash className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} /><input value={size} onChange={(e) => setSize(e.target.value)} type="number" step="0.01" className="w-full pl-9 pr-3 py-2 bg-card border border-border rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary text-foreground" /></div>
                    </div>

                    <div className="col-span-2 sm:col-span-1">
                      <label className="block text-[11px] font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Entry Price</label>
                      <div className="relative"><DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} /><input value={entryPrice} onChange={(e) => setEntryPrice(e.target.value)} type="number" placeholder="0.00" className="w-full pl-9 pr-3 py-2 bg-card border border-border rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary text-foreground" /></div>
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <label className="block text-[11px] font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Exit Price</label>
                      <div className="relative"><DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} /><input value={exitPrice} onChange={(e) => setExitPrice(e.target.value)} type="number" placeholder="0.00" className="w-full pl-9 pr-3 py-2 bg-card border border-border rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary text-foreground" /></div>
                    </div>

                    <div className="col-span-2 mt-4 pt-1 pb-2 mb-1 border-b border-border/50">
                      <h4 className="text-xs font-bold text-foreground uppercase tracking-widest">Risk Management</h4>
                    </div>

                    <div className="col-span-2 sm:col-span-1">
                      <label className="block text-[11px] font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Stop Loss</label>
                      <div className="relative"><Target className="absolute left-3 top-1/2 -translate-y-1/2 text-rose-500/70" size={14} /><input value={stopLoss} onChange={(e) => setStopLoss(e.target.value)} type="number" placeholder="Optional" className="w-full pl-9 pr-3 py-2 bg-card border border-border rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary text-foreground" /></div>
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <label className="block text-[11px] font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Take Profit</label>
                      <div className="relative"><Target className="absolute left-3 top-1/2 -translate-y-1/2 text-emerald-500/70" size={14} /><input value={target} onChange={(e) => setTarget(e.target.value)} type="number" placeholder="Optional" className="w-full pl-9 pr-3 py-2 bg-card border border-border rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary text-foreground" /></div>
                    </div>

                    <div className="col-span-2 sm:col-span-1">
                      <label className="block text-[11px] font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Risk Amount ($)</label>
                      <div className="relative"><DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} /><input value={riskAmount} onChange={(e) => setRiskAmount(e.target.value)} type="number" placeholder="Optional" className="w-full pl-9 pr-3 py-2 bg-card border border-border rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary text-foreground" /></div>
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <label className="block text-[11px] font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">R:R Ratio</label>
                      <div className="relative"><Activity className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} /><input value={riskReward} onChange={(e) => setRiskReward(e.target.value)} type="number" step="0.01" placeholder="e.g. 2.5" className="w-full pl-9 pr-3 py-2 bg-card border border-border rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary text-foreground" /></div>
                    </div>
                  </>
                )}
                {tradeMode === "BINARY" && (
                  <>
                    <div className="col-span-2 pt-1 pb-2 mb-1 border-b border-border/50">
                      <h4 className="text-xs font-bold text-foreground uppercase tracking-widest">Trade Details</h4>
                    </div>

                    <div className="col-span-2 sm:col-span-1">
                      <label className="block text-[11px] font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Asset / Symbol</label>
                      <div className="relative"><Activity className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} /><input value={symbol} onChange={(e) => setSymbol(e.target.value)} type="text" placeholder="e.g. EURUSD, BTC" className="w-full pl-9 pr-3 py-2 bg-card border border-border rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary text-foreground" /></div>
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <label className="block text-[11px] font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Timeframe</label>
                      <input value={timeframe} onChange={(e) => setTimeframe(e.target.value)} type="text" placeholder="e.g. 1m, 5m" className="w-full px-3 py-2 bg-card border border-border rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary text-foreground" />
                    </div>

                    <div className="col-span-2 sm:col-span-1">
                      <label className="block text-[11px] font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Entry Time</label>
                      <input value={entryTime} onChange={(e) => setEntryTime(e.target.value)} type="datetime-local" className="w-full px-3 py-2 bg-card border border-border rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary text-foreground" />
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <label className="block text-[11px] font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Expiry Duration</label>
                      <input value={expiryDuration} onChange={(e) => setExpiryDuration(e.target.value)} type="text" placeholder="e.g. 5m, 1h" className="w-full px-3 py-2 bg-card border border-border rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary text-foreground" />
                    </div>

                    <div className="col-span-2 mt-4 pt-1 pb-2 mb-1 border-b border-border/50">
                      <h4 className="text-xs font-bold text-foreground uppercase tracking-widest">Execution & Results</h4>
                    </div>

                    <div className="col-span-2 sm:col-span-1">
                      <label className="block text-[11px] font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Option Type</label>
                      <div className="flex gap-2">
                        <button onClick={() => setOptionType('Call')} className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-colors border ${optionType === 'Call' || optionType === 'High' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20 shadow-sm' : 'bg-muted text-muted-foreground border-border hover:bg-muted/80'}`}>Call (High)</button>
                        <button onClick={() => setOptionType('Put')} className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-colors border ${optionType === 'Put' || optionType === 'Low' ? 'bg-rose-500/10 text-rose-500 border-rose-500/20 shadow-sm' : 'bg-muted text-muted-foreground border-border hover:bg-muted/80'}`}>Put (Low)</button>
                      </div>
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <label className="block text-[11px] font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Result</label>
                      <div className="flex gap-2">
                        <button onClick={() => setBinaryResult('Win')} className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-colors border ${binaryResult === 'Win' || binaryResult === 'ITM' ? 'bg-emerald-500 text-white border-emerald-600 shadow-sm' : 'bg-muted text-muted-foreground border-border hover:bg-muted/80'}`}>Win (ITM)</button>
                        <button onClick={() => setBinaryResult('Loss')} className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-colors border ${binaryResult === 'Loss' || binaryResult === 'OTM' ? 'bg-rose-500 text-white border-rose-600 shadow-sm' : 'bg-muted text-muted-foreground border-border hover:bg-muted/80'}`}>Loss (OTM)</button>
                      </div>
                    </div>

                    <div className="col-span-2 sm:col-span-1">
                      <label className="block text-[11px] font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Stake Amount</label>
                      <div className="relative"><DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} /><input value={stakeAmount} onChange={(e) => setStakeAmount(e.target.value)} type="number" placeholder="10.00" className="w-full pl-9 pr-3 py-2 bg-card border border-border rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary text-foreground" /></div>
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <label className="block text-[11px] font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Payout %</label>
                      <div className="relative"><span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground text-[11px] font-bold">%</span><input value={payoutPercent} onChange={(e) => setPayoutPercent(e.target.value)} type="number" placeholder="85" className="w-full pl-9 pr-3 py-2 bg-card border border-border rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary text-foreground" /></div>
                    </div>
                  </>
                )}

              {/* SHARED EXTRA FIELDS */}
              <div className="col-span-2 mt-4 pt-1 pb-2 mb-1 border-b border-border/50">
                <h4 className="text-xs font-bold text-foreground uppercase tracking-widest">Journal & Analysis</h4>
              </div>
              <div className="col-span-2 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2 md:col-span-1">
                    <label className="block text-[11px] font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Emotion</label>
                    <select value={emotion} onChange={(e) => setEmotion(e.target.value)} className="w-full px-3 py-2 bg-card border border-border rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary text-foreground">
                      <option value="Calm">Calm</option>
                      <option value="Confident">Confident</option>
                      <option value="Anxious">Anxious</option>
                      <option value="FOMO">FOMO</option>
                      <option value="Angry/Revenge">Angry/Revenge</option>
                      <option value="Bored">Bored</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div className="col-span-2 md:col-span-1">
                    {availableRules.length === 0 ? (
                      <>
                        <label className="block text-[11px] font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Followed My Plan?</label>
                        <div className="flex gap-2">
                            <button onClick={(e) => { e.preventDefault(); setFollowedPlan(true); }} className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-colors border ${followedPlan ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20 shadow-sm' : 'bg-muted text-muted-foreground border-border hover:bg-muted/80'}`}>Yes</button>
                            <button onClick={(e) => { e.preventDefault(); setFollowedPlan(false); }} className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-colors border ${!followedPlan ? 'bg-rose-500/10 text-rose-500 border-rose-500/20 shadow-sm' : 'bg-muted text-muted-foreground border-border hover:bg-muted/80'}`}>No</button>
                        </div>
                      </>
                    ) : (
                      <>
                        <label className="block text-[11px] font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Rule Checklist</label>
                        <div className="space-y-2 max-h-32 overflow-y-auto pr-2">
                          {availableRules.map(r => {
                            const isFollowed = !brokenRuleIds.includes(r.id);
                            return (
                              <button
                                key={r.id}
                                onClick={(e) => {
                                  e.preventDefault();
                                  if (isFollowed) setBrokenRuleIds([...brokenRuleIds, r.id]);
                                  else setBrokenRuleIds(brokenRuleIds.filter(id => id !== r.id));
                                  // Update general followed plan state based on any broken rules
                                  setFollowedPlan(brokenRuleIds.length <= 1 && !isFollowed);
                                }}
                                className={`w-full flex items-center justify-between px-3 py-2 border rounded-lg text-sm transition-all ${isFollowed ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600' : 'bg-rose-500/10 border-rose-500/20 text-rose-600'}`}
                              >
                                <span className="truncate pr-2">{r.text}</span>
                                {isFollowed ? <span className="shrink-0 text-emerald-500">✓</span> : <span className="shrink-0 text-rose-500">✗</span>}
                              </button>
                            );
                          })}
                        </div>
                      </>
                    )}
                  </div>
                </div>
                
                <div className="col-span-2">
                  <label className="block text-[11px] font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Setup / Strategy</label>
                  <input list="setups-list" value={setup} onChange={(e) => setSetup(e.target.value)} placeholder="e.g. Breakout, Reversal" className="w-full px-3 py-2 bg-card border border-border rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary text-foreground" />
                  <datalist id="setups-list">
                     {availableSetups.map(s => <option key={s.id} value={s.name} />)}
                  </datalist>
                </div>
                <div className="col-span-2">
                  <label className="block text-[11px] font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Notes & Reasoning</label>
                  <div className="relative">
                    <FileText className="absolute left-3 top-2.5 text-muted-foreground" size={16} />
                    <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Why did you take this trade? Any specific observations?" className="w-full pl-9 pr-3 py-2 h-20 min-h-[60px] resize-y bg-card border border-border rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary text-foreground" />
                  </div>
                </div>
              </div>

            </div>
          </div>

          <div className="px-6 py-4 border-t border-border flex justify-end gap-3 bg-card">
            <button onClick={() => setIsOpen(false)} className="px-4 py-2 text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors">Cancel</button>
            <button onClick={handleSaveTrade} disabled={isSaving} className="px-5 py-2 bg-[#2E5D9F] dark:bg-[#5B8DEF] text-white rounded-lg text-sm font-semibold hover:bg-[#1F2A44] dark:hover:bg-[#5B8DEF]/80 transition-colors shadow-sm disabled:opacity-50">
              {isSaving ? "Saving..." : "Save Trade"}
            </button>
          </div>
          
        </div>
      </div>,
      document.body
    )}
  </>
);
}
