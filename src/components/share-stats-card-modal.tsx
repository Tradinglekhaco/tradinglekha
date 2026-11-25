'use client';

import React, { useState, useMemo } from "react";
import { Share2, Download, Eye, EyeOff, X, CheckCircle2 } from "lucide-react";
import { getStoredTrades } from "@/lib/client-cache";
import { formatSmartCompactPnl } from "@/lib/utils";
import { toast } from "sonner";

export function ShareStatsCardButton({ user }: { user: any }) {
  const [isOpen, setIsOpen] = useState(false);
  const [hidePnl, setHidePnl] = useState(false);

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

      // Background gradient
      const grad = ctx.createLinearGradient(0, 0, 1200, 675);
      grad.addColorStop(0, "#09090b");
      grad.addColorStop(1, "#064e3b");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1200, 675);

      // Border frame
      ctx.strokeStyle = "rgba(16, 185, 129, 0.35)";
      ctx.lineWidth = 3;
      ctx.strokeRect(24, 24, 1152, 627);

      // Load logo1.png
      const logoImg = new Image();
      logoImg.crossOrigin = "anonymous";
      await new Promise<void>((resolve) => {
        logoImg.onload = () => resolve();
        logoImg.onerror = () => resolve();
        logoImg.src = "/images/logo1.png";
      });
      if (logoImg.width > 0) {
        const h = 46;
        const w = (logoImg.width / logoImg.height) * h;
        ctx.drawImage(logoImg, 64, 60, w, h);
      } else {
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 34px sans-serif";
        ctx.fillText("Trading Lekha", 64, 96);
      }

      // Trader info
      ctx.fillStyle = "#a1a1aa";
      ctx.font = "600 22px sans-serif";
      ctx.fillText(user?.fullName || "Verified Trader", 64, 155);

      // Net P&L Hero
      ctx.fillStyle = "#a1a1aa";
      ctx.font = "600 20px sans-serif";
      ctx.fillText("NET P&L", 64, 245);

      const pnlText = hidePnl
        ? "••••••••"
        : formatSmartCompactPnl(stats.netPnl, stats.currency, false);
      ctx.fillStyle = hidePnl ? "#e4e4e7" : stats.netPnl >= 0 ? "#10b981" : "#f43f5e";
      ctx.font = "bold 76px monospace";
      ctx.fillText(pnlText, 64, 330);

      // Metrics row
      const metrics = [
        { label: "WIN RATE", value: `${stats.winRate}%` },
        { label: "PROFIT FACTOR", value: `${stats.profitFactor}x` },
        { label: "TRADES LOGGED", value: `${stats.totalTrades}` },
        { label: "DISCIPLINE", value: `${user?.disciplineScore ?? 50}/100` },
      ];

      metrics.forEach((m, idx) => {
        const x = 64 + idx * 275;
        ctx.fillStyle = "rgba(255,255,255,0.06)";
        ctx.fillRect(x, 420, 250, 140);
        ctx.fillStyle = "#a1a1aa";
        ctx.font = "600 16px sans-serif";
        ctx.fillText(m.label, x + 22, 462);
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 36px monospace";
        ctx.fillText(m.value, x + 22, 520);
      });

      ctx.fillStyle = "#71717a";
      ctx.font = "500 18px sans-serif";
      ctx.fillText("tradinglekha.com • Verified Execution Telemetry", 64, 616);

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

      {isOpen && (
        <div
          className="fixed inset-0 z-[130] flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
          onClick={() => setIsOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-3xl border border-border bg-card p-6 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-foreground">Shareable Performance Card</h3>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1 text-muted-foreground hover:text-foreground rounded-lg cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Live Card Preview */}
            <div className="rounded-2xl bg-gradient-to-br from-zinc-950 via-zinc-900 to-emerald-950 border border-emerald-500/30 p-6 text-white space-y-5 shadow-xl">
              <div className="flex items-center justify-between">
                <img src="/images/logo1.png" alt="Trading Lekha" className="h-7 w-auto object-contain" />
                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  <CheckCircle2 size={11} />
                  Verified Log
                </span>
              </div>

              <div>
                <div className="text-[11px] uppercase tracking-wider text-zinc-400 font-semibold">
                  {user?.fullName || "Trader"} • Net P&amp;L
                </div>
                <div
                  className={`text-3xl sm:text-4xl font-extrabold font-mono mt-1 ${
                    hidePnl ? "text-zinc-300" : stats.netPnl >= 0 ? "text-emerald-400" : "text-rose-400"
                  }`}
                >
                  {hidePnl ? "••••••" : formatSmartCompactPnl(stats.netPnl, stats.currency, false)}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                  <div className="text-[10px] text-zinc-400 uppercase">Win Rate</div>
                  <div className="text-lg font-bold font-mono">{stats.winRate}%</div>
                </div>
                <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                  <div className="text-[10px] text-zinc-400 uppercase">Profit Factor</div>
                  <div className="text-lg font-bold font-mono">{stats.profitFactor}x</div>
                </div>
                <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                  <div className="text-[10px] text-zinc-400 uppercase">Discipline</div>
                  <div className="text-lg font-bold font-mono">{user?.disciplineScore ?? 50}/100</div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setHidePnl((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-secondary text-xs font-semibold text-foreground cursor-pointer"
              >
                {hidePnl ? <Eye size={14} /> : <EyeOff size={14} />}
                {hidePnl ? "Show P&L" : "Hide P&L"}
              </button>

              <button
                type="button"
                onClick={handleDownloadPng}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold shadow-md cursor-pointer"
              >
                <Download size={14} />
                Download PNG Card
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
