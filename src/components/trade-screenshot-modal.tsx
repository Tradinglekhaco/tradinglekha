"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  ExternalLink,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Image as ImageIcon,
  Maximize2,
} from "lucide-react";
import { formatNumberSystem } from "@/lib/utils";

export interface TradeScreenshotModalProps {
  isOpen: boolean;
  onClose: () => void;
  imageUrl?: string | null;
  symbol?: string;
  side?: string;
  accountName?: string;
  pnl?: number | null;
  currency?: string;
  tradeDate?: string | Date | null;
}

export function TradeScreenshotModal({
  isOpen,
  onClose,
  imageUrl,
  symbol = "Trade",
  side,
  accountName,
  pnl,
  currency = "USD",
  tradeDate,
}: TradeScreenshotModalProps) {
  const [mounted, setMounted] = useState(false);
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Reset zoom whenever modal opens
  useEffect(() => {
    if (isOpen) {
      setZoom(1);
    }
  }, [isOpen]);

  // Lock body scroll while modal is active
  useEffect(() => {
    if (isOpen && typeof document !== "undefined") {
      const origOverflow = document.body.style.overflow;
      const origPaddingRight = document.body.style.paddingRight;
      const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

      document.body.style.overflow = "hidden";
      if (scrollbarWidth > 0) {
        document.body.style.paddingRight = `${scrollbarWidth}px`;
      }

      return () => {
        document.body.style.overflow = origOverflow;
        document.body.style.paddingRight = origPaddingRight;
      };
    }
  }, [isOpen]);

  // Keyboard controls: ESC to close, +/- to zoom, 0 to reset
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "+" || e.key === "=") {
        setZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))));
      } else if (e.key === "-") {
        setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))));
      } else if (e.key === "0") {
        setZoom(1);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!mounted || typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && imageUrl && (
        <div
          className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-6 bg-black/90 backdrop-blur-2xl animate-in fade-in duration-200"
          onClick={onClose}
          data-lenis-prevent="true"
        >
          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="relative w-full max-w-5xl max-h-[92vh] bg-zinc-950 border border-white/15 rounded-2xl shadow-2xl overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Sleek Dark Glassmorphic Header */}
            <div className="flex flex-wrap items-center justify-between px-5 py-3.5 bg-zinc-900/90 border-b border-white/10 gap-3 text-white backdrop-blur-md">
              {/* Left Details */}
              <div className="flex items-center gap-2.5 min-w-0 flex-wrap">
                <span className="font-mono font-bold text-sm sm:text-base text-white px-2.5 py-0.5 rounded-lg bg-white/10 border border-white/15 shadow-xs">
                  {symbol}
                </span>

                {side && (
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-md border ${
                      side.toUpperCase() === "LONG"
                        ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30"
                        : "bg-rose-500/20 text-rose-400 border-rose-500/30"
                    }`}
                  >
                    {side.toUpperCase()}
                  </span>
                )}

                {accountName && (
                  <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md bg-white/5 text-zinc-300 border border-white/10 truncate max-w-[140px]">
                    {accountName}
                  </span>
                )}

                {pnl !== null && pnl !== undefined && (
                  <span
                    className={`text-xs font-mono font-bold px-2 py-0.5 rounded-md border ${
                      pnl >= 0
                        ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/25"
                        : "bg-rose-500/15 text-rose-400 border-rose-500/25"
                    }`}
                  >
                    {pnl >= 0 ? "+" : ""}
                    {formatNumberSystem(pnl, currency)}
                  </span>
                )}

                <span className="text-xs text-zinc-400 hidden md:inline">• Terminal Screenshot</span>
              </div>

              {/* Right Interactive Controls */}
              <div className="flex items-center gap-2 shrink-0">
                {/* Zoom Controls */}
                <div className="flex items-center gap-1 bg-white/5 rounded-xl p-1 border border-white/10">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
                    className="p-1 hover:bg-white/10 rounded-lg text-zinc-400 hover:text-white transition-colors cursor-pointer"
                    title="Zoom Out (-)"
                  >
                    <ZoomOut size={15} />
                  </button>
                  <span className="text-[11px] font-mono px-1.5 font-bold text-zinc-200 min-w-[42px] text-center">
                    {Math.round(zoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))))}
                    className="p-1 hover:bg-white/10 rounded-lg text-zinc-400 hover:text-white transition-colors cursor-pointer"
                    title="Zoom In (+)"
                  >
                    <ZoomIn size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoom(1)}
                    className="p-1 hover:bg-white/10 rounded-lg text-zinc-400 hover:text-white transition-colors cursor-pointer"
                    title="Reset Zoom (0)"
                  >
                    <RotateCcw size={14} />
                  </button>
                </div>

                {/* Open Original Link (Clean glass style instead of stark orange) */}
                {imageUrl.startsWith("http") && (
                  <a
                    href={imageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs border border-white/15 transition-all shadow-xs cursor-pointer shrink-0"
                    title="Open original screenshot in new tab"
                  >
                    <span className="hidden sm:inline">Open Original</span>
                    <ExternalLink size={13} />
                  </a>
                )}

                {/* Close Button */}
                <button
                  type="button"
                  onClick={onClose}
                  className="p-1.5 rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                  title="Close viewer (ESC)"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Image Viewport Canvas */}
            <div className="flex-1 bg-zinc-950 p-4 sm:p-6 flex items-center justify-center overflow-auto max-h-[78vh] custom-scrollbar select-none">
              <div
                className="relative max-w-full max-h-full flex items-center justify-center transition-transform duration-200"
                style={{ transform: `scale(${zoom})`, transformOrigin: "center" }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imageUrl}
                  alt={`${symbol} Trade Screenshot`}
                  className="max-w-full max-h-[72vh] object-contain select-none rounded-xl shadow-2xl border border-white/10 cursor-zoom-in"
                  onClick={() => setZoom((z) => (z === 1 ? 1.75 : 1))}
                  title="Click to toggle zoom"
                />
              </div>
            </div>

            {/* Sleek Subdued Footer */}
            <div className="px-5 py-2.5 bg-zinc-900/60 border-t border-white/10 flex items-center justify-between text-[11px] text-zinc-400 font-mono">
              <div className="flex items-center gap-2">
                <ImageIcon size={13} className="text-zinc-500" />
                <span>
                  {tradeDate ? new Date(tradeDate).toLocaleString() : "High-Resolution Chart Snapshot"}
                </span>
              </div>
              <div className="hidden sm:flex items-center gap-3 text-zinc-500">
                <span>Press <kbd className="px-1.5 py-0.5 rounded bg-white/10 text-zinc-300">ESC</kbd> to close</span>
                <span>•</span>
                <span>Click image to toggle zoom</span>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
