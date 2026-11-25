'use client';

import React, { useState, useMemo, useEffect } from "react";
import { createPortal } from "react-dom";
import { Share2, Download, Eye, EyeOff, X, ShieldCheck } from "lucide-react";
import { getStoredTrades } from "@/lib/client-cache";
import { formatSmartCompactPnl } from "@/lib/utils";
import { toast } from "sonner";

export function ShareStatsCardButton({ user }: { user: any }) {
  const [isOpen, setIsOpen] = useState(false);
  const [hidePnl, setHidePnl] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const stats = useMemo(() => {
    if (!isOpen || typeof window === "undefined") {
      return { totalTrades: 0, winRate: 0, netPnl: 0, profitFactor: 0, currency: "INR" as const };
    }
    const trades = getStoredTrades(user?.id) || [];
    const curr = (localStorage.getItem("tradinglekha_currency") || user?.defaultCurrency || "INR").toUpperCase() === "USD" ? "USD" : "INR";

    let wins = 0;
    let grossWin = 0;
    let grossLoss = 0;
    let netPnl = 0;

    trades.forEach((t: any) => {
      const p = Number(t.realizedPnl ?? t.netPnl ?? t.pnl ?? 0);
      netPnl += p;
      if (p > 0) {
        wins++;
        grossWin += p;
      } else if (p < 0) {
        grossLoss += Math.abs(p);
      }
    });

    const winRate = trades.length > 0 ? Math.round((wins / trades.length) * 100) : 0;
    const profitFactor = grossLoss > 0 ? Number((grossWin / grossLoss).toFixed(2)) : grossWin > 0 ? 9.99 : 0;

    return { totalTrades: trades.length, winRate, netPnl, profitFactor, currency: curr as "INR" | "USD" };
  }, [isOpen, user?.id, user?.defaultCurrency]);

  const handleDownloadPng = async () => {
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 1200;
      canvas.height = 675;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const isPositive = stats.netPnl >= 0;

      // Obsidian base background
      ctx.fillStyle = "#09090b";
      ctx.fillRect(0, 0, 1200, 675);

      // Subtle ambient radial glow (top-right)
      const glow = ctx.createRadialGradient(980, 120, 20, 980, 120, 560);
      glow.addColorStop(
        0,
        hidePnl
          ? "rgba(161, 161, 170, 0.14)"
          : isPositive
          ? "rgba(16, 185, 129, 0.22)"
          : "rgba(244, 63, 94, 0.22)"
      );
      glow.addColorStop(1, "rgba(9, 9, 11, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, 1200, 675);

      // Subtle inner hairline frame
      ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(28, 28, 1144, 619, 28);
      ctx.stroke();

      // Load logo1.png
      const logoImg = new Image();
      logoImg.crossOrigin = "anonymous";
      await new Promise<void>((resolve) => {
        logoImg.onload = () => resolve();
        logoImg.onerror = () => resolve();
        logoImg.src = "/images/logo1.png";
      });
      if (logoImg.width > 0) {
        const h = 40;
        const w = (logoImg.width / logoImg.height) * h;
        ctx.drawImage(logoImg, 72, 68, w, h);
      } else {
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 30px sans-serif";
        ctx.fillText("Trading Lekha", 72, 98);
      }

      // Top-right verified badge
      ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
      ctx.beginPath();
      ctx.roundRect(920, 68, 208, 38, 19);
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = "#d4d4d8";
      ctx.font = "600 15px sans-serif";
      ctx.fillText("VERIFIED TELEMETRY", 944, 92);

      // Trader label
      ctx.fillStyle = "#a1a1aa";
      ctx.font = "600 20px sans-serif";
      ctx.fillText(`${user?.fullName || "Trader"}  •  ${stats.totalTrades} Trades`, 72, 185);

      // Net P&L Hero
      const pnlText = hidePnl
        ? "••••••••"
        : formatSmartCompactPnl(stats.netPnl, stats.currency, false);
      ctx.fillStyle = hidePnl ? "#e4e4e7" : isPositive ? "#34d399" : "#fb7185";
      ctx.font = "bold 88px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillText(pnlText, 72, 286);

      // Horizontal hairline divider
      ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(72, 368);
      ctx.lineTo(1128, 368);
      ctx.stroke();

      // Clean 3-column metrics strip with vertical dividers
      const metrics = [
        { label: "WIN RATE", value: `${stats.winRate}%` },
        { label: "PROFIT FACTOR", value: `${stats.profitFactor}x` },
        { label: "DISCIPLINE SCORE", value: `${user?.disciplineScore ?? 50}/100` },
      ];

      metrics.forEach((m, idx) => {
        const x = 72 + idx * 352;
        if (idx > 0) {
          ctx.strokeStyle = "rgba(255, 255, 255, 0.09)";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(x - 32, 405);
          ctx.lineTo(x - 32, 515);
          ctx.stroke();
        }
        ctx.fillStyle = "#71717a";
        ctx.font = "600 15px sans-serif";
        ctx.fillText(m.label, x, 434);
        ctx.fillStyle = "#fafafa";
        ctx.font = "bold 46px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.fillText(m.value, x, 498);
      });

      // Editorial Footer
      ctx.fillStyle = "#52525b";
      ctx.font = "500 16px sans-serif";
      ctx.fillText("tradinglekha.com", 72, 600);
      ctx.textAlign = "right";
      ctx.fillText(new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }), 1128, 600);
      ctx.textAlign = "left";

      const url = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = url;
      a.download = `tradinglekha-stats-${new Date().toISOString().slice(0, 10)}.png`;
      a.click();
      toast.success("Stats card downloaded as PNG!");
    } catch {
      toast.error("Could not generate PNG image.");
    }
  };

  const isPositive = stats.netPnl >= 0;

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-secondary/60 hover:bg-secondary text-xs font-semibold text-foreground transition-colors cursor-pointer"
        title="Shareable Stats Card"
      >
        <Share2 size={14} className="text-emerald-500" />
        <span className="hidden sm:inline">Share Stats</span>
      </button>

      {isOpen && mounted && createPortal(
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-md p-4 animate-in fade-in duration-150"
          onClick={() => setIsOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-foreground tracking-tight">Performance Card</h3>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-secondary rounded-lg transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Editorial Obsidian Live Card Preview */}
            <div className="relative overflow-hidden rounded-2xl bg-[#09090b] border border-white/10 p-6 text-white shadow-2xl">
              {/* Subtle ambient radial glow */}
              <div
                className={`pointer-events-none absolute -top-20 -right-20 h-56 w-56 rounded-full blur-3xl opacity-25 ${
                  hidePnl ? "bg-zinc-400" : isPositive ? "bg-emerald-500" : "bg-rose-500"
                }`}
              />

              <div className="relative z-10 space-y-6">
                {/* Top bar */}
                <div className="flex items-center justify-between gap-2">
                  <img src="/images/logo1.png" alt="Trading Lekha" className="h-6 w-auto object-contain" />
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold tracking-wider uppercase px-2.5 py-1 rounded-full bg-white/[0.06] text-zinc-300 border border-white/10">
                    <ShieldCheck size={11} className="text-emerald-400" />
                    Verified
                  </span>
                </div>

                {/* Hero Net P&L */}
                <div className="space-y-1">
                  <div className="text-xs text-zinc-400 font-medium flex items-center gap-2">
                    <span>{user?.fullName || "Trader"}</span>
                    <span className="text-zinc-600">•</span>
                    <span className="font-mono text-zinc-400">{stats.totalTrades} trades</span>
                  </div>
                  <div
                    className={`text-3xl sm:text-4xl font-extrabold font-mono tracking-tight tabular-nums ${
                      hidePnl ? "text-zinc-300" : isPositive ? "text-emerald-400" : "text-rose-400"
                    }`}
                  >
                    {hidePnl ? "••••••" : formatSmartCompactPnl(stats.netPnl, stats.currency, false)}
                  </div>
                </div>

                {/* Hairline Metrics Strip */}
                <div className="grid grid-cols-3 divide-x divide-white/10 border-t border-white/10 pt-4">
                  <div className="pr-3">
                    <div className="text-[10px] tracking-wider text-zinc-500 uppercase font-semibold">Win Rate</div>
                    <div className="text-lg font-bold font-mono tabular-nums text-zinc-100 mt-0.5">{stats.winRate}%</div>
                  </div>
                  <div className="px-3">
                    <div className="text-[10px] tracking-wider text-zinc-500 uppercase font-semibold">Profit Factor</div>
                    <div className="text-lg font-bold font-mono tabular-nums text-zinc-100 mt-0.5">{stats.profitFactor}x</div>
                  </div>
                  <div className="pl-3">
                    <div className="text-[10px] tracking-wider text-zinc-500 uppercase font-semibold">Discipline</div>
                    <div className="text-lg font-bold font-mono tabular-nums text-zinc-100 mt-0.5">{user?.disciplineScore ?? 50}/100</div>
                  </div>
                </div>

                {/* Subtle Footer */}
                <div className="flex items-center justify-between text-[10px] text-zinc-500 font-mono pt-1">
                  <span>tradinglekha.com</span>
                  <span>{new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setHidePnl((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-secondary hover:bg-secondary/80 text-xs font-semibold text-foreground transition-colors cursor-pointer"
              >
                {hidePnl ? <Eye size={14} /> : <EyeOff size={14} />}
                {hidePnl ? "Show P&L" : "Hide P&L"}
              </button>

              <button
                type="button"
                onClick={handleDownloadPng}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-foreground text-background hover:opacity-90 text-xs font-bold shadow-sm transition-opacity cursor-pointer"
              >
                <Download size={14} />
                Download PNG
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
