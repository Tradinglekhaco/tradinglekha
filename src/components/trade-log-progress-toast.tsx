"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, AlertTriangle } from "lucide-react";

export type TradeLogToastStatus = "loading" | "success" | "error";

export interface TradeLogProgressToastProps {
  progress: number; // 0 to 100
  message: string;
  subtitle?: string;
  status: TradeLogToastStatus;
}

export function TradeLogProgressToast({
  progress,
  message,
  subtitle,
  status,
}: TradeLogProgressToastProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(progress)));
  const size = 40;
  const stroke = 3.2;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const isSuccess = status === "success";
  const isError = status === "error";

  const ringColor = isSuccess
    ? "stroke-emerald-500"
    : isError
    ? "stroke-rose-500"
    : "stroke-emerald-500";

  return (
    <div className="relative w-[320px] sm:w-[348px] max-w-[calc(100vw-24px)] rounded-2xl border border-border/80 bg-card/95 backdrop-blur-xl text-foreground shadow-2xl overflow-hidden">
      <div className="flex items-center gap-3.5 px-4 py-3.5">
        {/* Circular progress ring with numeric percentage */}
        <div className="relative shrink-0" style={{ width: size, height: size }}>
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            className="-rotate-90"
            aria-hidden="true"
          >
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              strokeWidth={stroke}
              className="stroke-border/70"
            />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              className={`${ringColor} transition-[stroke-dashoffset] duration-300 ease-out`}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            {isSuccess ? (
              <motion.span
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 500, damping: 24 }}
                className="text-emerald-500"
              >
                <Check size={16} strokeWidth={3} />
              </motion.span>
            ) : isError ? (
              <AlertTriangle size={15} className="text-rose-500" />
            ) : (
              <span className="text-[10px] font-mono font-bold tabular-nums text-foreground">
                {clamped}%
              </span>
            )}
          </div>
        </div>

        {/* Status text + percentage pill */}
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <div className="overflow-hidden h-5 relative flex items-center min-w-0 flex-1">
              <AnimatePresence mode="wait" initial={false}>
                <motion.p
                  key={`${status}-${message}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  className={`text-xs sm:text-[13px] font-semibold truncate ${
                    isSuccess
                      ? "text-emerald-600 dark:text-emerald-400"
                      : isError
                      ? "text-rose-600 dark:text-rose-400"
                      : "text-foreground"
                  }`}
                >
                  {message}
                </motion.p>
              </AnimatePresence>
            </div>
            <span
              className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded shrink-0 tabular-nums ${
                isSuccess
                  ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                  : isError
                  ? "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                  : "bg-secondary text-muted-foreground"
              }`}
            >
              {clamped}%
            </span>
          </div>
          {subtitle && (
            <p className="text-[11px] font-mono text-muted-foreground truncate">
              {subtitle}
            </p>
          )}
          <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden relative">
            <motion.div
              className={`h-full rounded-full transition-all duration-300 ${
                isError ? "bg-rose-500" : "bg-emerald-500"
              }`}
              style={{ width: `${clamped}%` }}
            />
            {status === "loading" && (
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/35 to-transparent animate-[lk-shimmer-bar_1.4s_ease-in-out_infinite]" />
            )}
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes lk-shimmer {
          0% {
            background-position: 100% 0;
          }
          100% {
            background-position: -100% 0;
          }
        }
        @keyframes lk-shimmer-bar {
          0% {
            transform: translateX(-100%);
          }
          100% {
            transform: translateX(100%);
          }
        }
      `}</style>
    </div>
  );
}
