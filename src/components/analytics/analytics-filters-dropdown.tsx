"use client";

import React, { useRef, useEffect } from "react";
import { ChevronDown, RotateCcw, Check, X, Filter } from "lucide-react";
import { AnalyticsFilterState, DEFAULT_FILTERS } from "./analytics-filters-modal";

interface AnalyticsFiltersDropdownProps {
  isOpen: boolean;
  onClose: () => void;
  filters: AnalyticsFilterState;
  onApplyFilters: (filters: AnalyticsFilterState) => void;
  availableAccounts?: { id: string; name: string }[];
}

export function AnalyticsFiltersDropdown({
  isOpen,
  onClose,
  filters: currentFilters,
  onApplyFilters,
  availableAccounts = [],
}: AnalyticsFiltersDropdownProps) {
  const [draft, setDraft] = React.useState<AnalyticsFilterState>(currentFilters);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Sync draft when opened
  useEffect(() => {
    if (isOpen) {
      setDraft(currentFilters);
    }
  }, [isOpen, currentFilters]);

  // Close on outside click
  useEffect(() => {
    if (!isOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleApply = () => {
    onApplyFilters(draft);
    onClose();
  };

  const handleReset = () => {
    setDraft(DEFAULT_FILTERS);
    onApplyFilters(DEFAULT_FILTERS);
    onClose();
  };

  return (
    <>
      {/* Mobile Backdrop */}
      <div className="fixed inset-0 z-40 sm:hidden bg-black/40 backdrop-blur-2xs" onClick={onClose} />

      <div
        ref={dropdownRef}
        className="absolute left-0 top-full mt-2 w-[calc(100vw-2rem)] sm:w-80 max-w-sm bg-card border border-border rounded-2xl shadow-xl z-50 p-4 space-y-3.5 text-xs animate-in fade-in zoom-in-95 duration-150"
      >
        <div className="flex items-center justify-between pb-2 border-b border-border/70">
          <div className="flex items-center gap-1.5 font-bold text-foreground">
            <Filter size={13} className="text-primary" />
            <span>Filter Analytics</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>

        {/* 1. Date Range Dropdown */}
        <div>
          <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
            Date Range
          </label>
          <div className="relative">
            <select
              value={draft.datePreset}
              onChange={(e) => setDraft((prev) => ({ ...prev, datePreset: e.target.value as any }))}
              className="w-full px-3 py-2 bg-secondary/40 border border-border rounded-xl text-xs font-semibold text-foreground outline-none focus:border-foreground/30 appearance-none cursor-pointer pr-8 hover:border-foreground/20 transition-colors"
            >
              <option value="all">All Time</option>
              <option value="today">Today Only</option>
              <option value="week">This Week</option>
              <option value="month">This Month</option>
              <option value="last30">Past 30 Days</option>
              <option value="ytd">Year to Date (YTD)</option>
              <option value="custom">Custom Date Range</option>
            </select>
            <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          </div>

          {draft.datePreset === "custom" && (
            <div className="mt-2 grid grid-cols-2 gap-2 pt-1">
              <div>
                <span className="text-[10px] text-muted-foreground block mb-0.5">From</span>
                <input
                  type="date"
                  value={draft.customStartDate}
                  onChange={(e) => setDraft((prev) => ({ ...prev, customStartDate: e.target.value }))}
                  className="w-full px-2.5 py-1.5 bg-secondary/40 border border-border rounded-lg text-xs font-mono text-foreground outline-none cursor-pointer"
                />
              </div>
              <div>
                <span className="text-[10px] text-muted-foreground block mb-0.5">To</span>
                <input
                  type="date"
                  value={draft.customEndDate}
                  onChange={(e) => setDraft((prev) => ({ ...prev, customEndDate: e.target.value }))}
                  className="w-full px-2.5 py-1.5 bg-secondary/40 border border-border rounded-lg text-xs font-mono text-foreground outline-none cursor-pointer"
                />
              </div>
            </div>
          )}
        </div>

        {/* 2. Direction Dropdown */}
        <div>
          <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
            Direction
          </label>
          <div className="relative">
            <select
              value={draft.direction}
              onChange={(e) => setDraft((prev) => ({ ...prev, direction: e.target.value as any }))}
              className="w-full px-3 py-2 bg-secondary/40 border border-border rounded-xl text-xs font-semibold text-foreground outline-none focus:border-foreground/30 appearance-none cursor-pointer pr-8 hover:border-foreground/20 transition-colors"
            >
              <option value="all">All Directions (Long &amp; Short)</option>
              <option value="long">Long Only</option>
              <option value="short">Short Only</option>
            </select>
            <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          </div>
        </div>

        {/* 3. Trade Type Dropdown */}
        <div>
          <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
            Trade Type
          </label>
          <div className="relative">
            <select
              value={draft.tradeType}
              onChange={(e) => setDraft((prev) => ({ ...prev, tradeType: e.target.value as any }))}
              className="w-full px-3 py-2 bg-secondary/40 border border-border rounded-xl text-xs font-semibold text-foreground outline-none focus:border-foreground/30 appearance-none cursor-pointer pr-8 hover:border-foreground/20 transition-colors"
            >
              <option value="all">All Trade Types</option>
              <option value="scalp">Scalp (≤ 5 min hold)</option>
              <option value="day">Day Trade (5m - 4h hold)</option>
              <option value="swing">Swing (&gt; 4h hold)</option>
            </select>
            <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          </div>
        </div>

        {/* 4. Market / Asset Class Dropdown */}
        <div>
          <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
            Market / Asset Class
          </label>
          <div className="relative">
            <select
              value={draft.assetClass}
              onChange={(e) => setDraft((prev) => ({ ...prev, assetClass: e.target.value as any }))}
              className="w-full px-3 py-2 bg-secondary/40 border border-border rounded-xl text-xs font-semibold text-foreground outline-none focus:border-foreground/30 appearance-none cursor-pointer pr-8 hover:border-foreground/20 transition-colors"
            >
              <option value="all">All Markets</option>
              <option value="equity">Equity / Stocks</option>
              <option value="futures">Futures</option>
              <option value="options">Options</option>
              <option value="crypto">Crypto</option>
              <option value="forex">Forex</option>
            </select>
            <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          </div>
        </div>

        {/* 5. Outcome Dropdown */}
        <div>
          <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
            Outcome
          </label>
          <div className="relative">
            <select
              value={draft.outcome}
              onChange={(e) => setDraft((prev) => ({ ...prev, outcome: e.target.value as any }))}
              className="w-full px-3 py-2 bg-secondary/40 border border-border rounded-xl text-xs font-semibold text-foreground outline-none focus:border-foreground/30 appearance-none cursor-pointer pr-8 hover:border-foreground/20 transition-colors"
            >
              <option value="all">All Outcomes</option>
              <option value="win">Winning Trades Only</option>
              <option value="loss">Losing Trades Only</option>
              <option value="breakeven">Breakeven Only</option>
            </select>
            <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          </div>
        </div>

        {/* 6. Account Dropdown */}
        {availableAccounts.length > 0 && (
          <div>
            <label className="block text-[11px] font-bold text-muted-foreground mb-1 uppercase tracking-wider">
              Trading Account
            </label>
            <div className="relative">
              <select
                value={draft.accountId}
                onChange={(e) => setDraft((prev) => ({ ...prev, accountId: e.target.value }))}
                className="w-full px-3 py-2 bg-secondary/40 border border-border rounded-xl text-xs font-semibold text-foreground outline-none focus:border-foreground/30 appearance-none cursor-pointer pr-8 hover:border-foreground/20 transition-colors"
              >
                <option value="all">All Accounts</option>
                {availableAccounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name}
                  </option>
                ))}
              </select>
              <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="pt-2 border-t border-border/70 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
          >
            <RotateCcw size={12} />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={handleApply}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold bg-foreground text-background hover:opacity-90 transition-all cursor-pointer shadow-xs"
          >
            <Check size={13} />
            <span>Apply</span>
          </button>
        </div>
      </div>
    </>
  );
}
