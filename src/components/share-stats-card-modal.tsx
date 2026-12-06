'use client';

import React, { useState, useMemo, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import {
  Share2,
  Download,
  Eye,
  EyeOff,
  X,
  ShieldCheck,
  ImagePlus,
  Palette,
  GripVertical,
  Save,
  Check,
  SlidersHorizontal,
  ExternalLink,
  Copy,
  RotateCcw,
} from "lucide-react";
import { Reorder } from "framer-motion";
import { getStoredTrades } from "@/lib/client-cache";
import { formatSmartCompactPnl } from "@/lib/utils";
import { toast } from "sonner";

type BannerBlockId = "header" | "hero" | "metrics" | "footer";

interface GraphicPreset {
  id: string;
  name: string;
  bg: string;
  textColor: string;
  mutedColor: string;
  borderColor: string;
  pattern: "grid" | "dots" | "blueprint" | "diagonal" | "corners" | "none";
  isLight?: boolean;
}

const GRAPHIC_PRESETS: GraphicPreset[] = [
  {
    id: "obsidian-grid",
    name: "Obsidian Grid",
    bg: "#111113",
    textColor: "#fafafa",
    mutedColor: "#a1a1aa",
    borderColor: "rgba(255,255,255,0.10)",
    pattern: "grid",
  },
  {
    id: "swiss-paper",
    name: "Swiss Paper",
    bg: "#f8fafc",
    textColor: "#0f172a",
    mutedColor: "#64748b",
    borderColor: "rgba(15,23,42,0.12)",
    pattern: "dots",
    isLight: true,
  },
  {
    id: "terminal-blueprint",
    name: "Blueprint",
    bg: "#091322",
    textColor: "#f0f9ff",
    mutedColor: "#93c5fd",
    borderColor: "rgba(56,189,248,0.22)",
    pattern: "blueprint",
  },
  {
    id: "emerald-ledger",
    name: "Emerald Ledger",
    bg: "#081712",
    textColor: "#ecfdf5",
    mutedColor: "#6ee7b7",
    borderColor: "rgba(16,185,129,0.22)",
    pattern: "diagonal",
  },
  {
    id: "carbon-mono",
    name: "Carbon Mono",
    bg: "#18181b",
    textColor: "#ffffff",
    mutedColor: "#a1a1aa",
    borderColor: "rgba(255,255,255,0.14)",
    pattern: "corners",
  },
];

const COLOR_SWATCHES = [
  "#111113",
  "#091322",
  "#081712",
  "#1c1917",
  "#1e1b4b",
  "#f8fafc",
];

interface BannerVisibility {
  netPnl: boolean;
  winRate: boolean;
  profitFactor: boolean;
  discipline: boolean;
  tradesCount: boolean;
  traderName: boolean;
  verifiedBadge: boolean;
}

interface SavedBannerConfig {
  bgMode: "preset" | "color" | "image";
  presetId: string;
  customColor: string;
  customImage: string | null;
  imageOverlayOpacity: number;
  blockOrder: BannerBlockId[];
  visible: BannerVisibility;
}

const DEFAULT_CONFIG: SavedBannerConfig = {
  bgMode: "preset",
  presetId: "obsidian-grid",
  customColor: "#111113",
  customImage: null,
  imageOverlayOpacity: 55,
  blockOrder: ["header", "hero", "metrics", "footer"],
  visible: {
    netPnl: true,
    winRate: true,
    profitFactor: true,
    discipline: true,
    tradesCount: true,
    traderName: true,
    verifiedBadge: true,
  },
};

const STORAGE_KEY = "tradinglekha_share_banner_config_v1";

function isHexLight(hex: string): boolean {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 165;
}

export function ShareStatsCardButton({ user }: { user: any }) {
  const [isOpen, setIsOpen] = useState(false);
  const [hidePnl, setHidePnl] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [activeStudioTab, setActiveStudioTab] = useState<"design" | "content" | "share">("design");
  const [config, setConfig] = useState<SavedBannerConfig>(DEFAULT_CONFIG);
  const [savedNotice, setSavedNotice] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMounted(true);
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        setConfig((prev) => ({
          ...prev,
          ...parsed,
          visible: { ...prev.visible, ...(parsed.visible || {}) },
          blockOrder:
            Array.isArray(parsed.blockOrder) && parsed.blockOrder.length === 4
              ? parsed.blockOrder
              : prev.blockOrder,
        }));
      }
    } catch {}
  }, []);

  const stats = useMemo(() => {
    if (!isOpen || typeof window === "undefined") {
      return { totalTrades: 0, winRate: 0, netPnl: 0, profitFactor: 0, currency: "INR" as const };
    }
    const trades = getStoredTrades(user?.id) || [];
    const curr =
      (localStorage.getItem("tradinglekha_currency") || user?.defaultCurrency || "INR").toUpperCase() === "USD"
        ? "USD"
        : "INR";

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

  const activePreset = GRAPHIC_PRESETS.find((p) => p.id === config.presetId) || GRAPHIC_PRESETS[0];
  const isLightTheme =
    config.bgMode === "preset"
      ? Boolean(activePreset.isLight)
      : config.bgMode === "color"
      ? isHexLight(config.customColor)
      : false;

  const surfaceBg =
    config.bgMode === "preset"
      ? activePreset.bg
      : config.bgMode === "color"
      ? config.customColor
      : "#111113";

  const textColor = isLightTheme ? "#0f172a" : "#fafafa";
  const mutedColor = isLightTheme ? "#64748b" : "#a1a1aa";
  const borderColor = isLightTheme ? "rgba(15,23,42,0.12)" : "rgba(255,255,255,0.12)";
  const isPositive = stats.netPnl >= 0;

  const handleUploadImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      toast.error("Please select an image under 4 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setConfig((prev) => ({
          ...prev,
          bgMode: "image",
          customImage: reader.result as string,
        }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveConfig = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
      setSavedNotice(true);
      toast.success("Banner design & layout saved!");
      setTimeout(() => setSavedNotice(false), 1800);
    } catch {
      toast.error("Could not save banner (image may be too large for local storage).");
    }
  };

  const handleResetConfig = () => {
    setConfig(DEFAULT_CONFIG);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
    toast.success("Reset to default banner layout.");
  };

  const buildShareText = () => {
    const shareUrl = getProfileShareUrl();
    const parts: string[] = [];
    if (config.visible.netPnl && !hidePnl) {
      parts.push(`Net P&L: ${formatSmartCompactPnl(stats.netPnl, stats.currency, false)}`);
    }
    if (config.visible.winRate) parts.push(`Win Rate: ${stats.winRate}%`);
    if (config.visible.profitFactor) parts.push(`Profit Factor: ${stats.profitFactor}x`);
    if (config.visible.discipline) parts.push(`Discipline: ${user?.disciplineScore ?? 50}/100`);
    const summary = parts.length > 0 ? parts.join(" • ") : "Verified Trading Telemetry";
    return `${summary}\n\nTracked on TradingLekha — Institutional Trading Journal & Behavioral Analytics\n${shareUrl}\n#TradingLekha #TradingJournal #PriceAction`;
  };

  const generatePngDataUrl = async (): Promise<string | null> => {
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 675;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    // 1. Base background
    ctx.fillStyle = surfaceBg;
    ctx.fillRect(0, 0, 1200, 675);

    // 2. Custom image OR graphic preset pattern
    if (config.bgMode === "image" && config.customImage) {
      const bgImg = new Image();
      bgImg.crossOrigin = "anonymous";
      await new Promise<void>((resolve) => {
        bgImg.onload = () => resolve();
        bgImg.onerror = () => resolve();
        bgImg.src = config.customImage as string;
      });
      if (bgImg.width > 0) {
        const scale = Math.max(1200 / bgImg.width, 675 / bgImg.height);
        const dw = bgImg.width * scale;
        const dh = bgImg.height * scale;
        ctx.drawImage(bgImg, (1200 - dw) / 2, (675 - dh) / 2, dw, dh);
        ctx.fillStyle = `rgba(9, 9, 11, ${config.imageOverlayOpacity / 100})`;
        ctx.fillRect(0, 0, 1200, 675);
      }
    } else if (config.bgMode === "preset") {
      ctx.strokeStyle = isLightTheme ? "rgba(15,23,42,0.05)" : "rgba(255,255,255,0.045)";
      ctx.lineWidth = 1;
      if (activePreset.pattern === "grid" || activePreset.pattern === "blueprint") {
        for (let x = 0; x <= 1200; x += 48) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, 675);
          ctx.stroke();
        }
        for (let y = 0; y <= 675; y += 48) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(1200, y);
          ctx.stroke();
        }
      } else if (activePreset.pattern === "dots") {
        ctx.fillStyle = isLightTheme ? "rgba(15,23,42,0.12)" : "rgba(255,255,255,0.10)";
        for (let x = 24; x < 1200; x += 36) {
          for (let y = 24; y < 675; y += 36) {
            ctx.beginPath();
            ctx.arc(x, y, 1.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else if (activePreset.pattern === "diagonal") {
        for (let x = -675; x < 1200; x += 42) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x + 675, 675);
          ctx.stroke();
        }
      } else if (activePreset.pattern === "corners") {
        ctx.strokeStyle = "rgba(255,255,255,0.22)";
        ctx.lineWidth = 2;
        const m = 44;
        const len = 28;
        [
          [m, m, 1, 1],
          [1200 - m, m, -1, 1],
          [m, 675 - m, 1, -1],
          [1200 - m, 675 - m, -1, -1],
        ].forEach(([cx, cy, dx, dy]) => {
          ctx.beginPath();
          ctx.moveTo(cx, cy + dy * len);
          ctx.lineTo(cx, cy);
          ctx.lineTo(cx + dx * len, cy);
          ctx.stroke();
        });
      }
    }

    // Inner hairline frame
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(28, 28, 1144, 619, 24);
    ctx.stroke();

    // Load logo
    const logoImg = new Image();
    logoImg.crossOrigin = "anonymous";
    await new Promise<void>((resolve) => {
      logoImg.onload = () => resolve();
      logoImg.onerror = () => resolve();
      logoImg.src = isLightTheme ? "/images/logo.png?v=20261206" : "/images/logo1.png?v=20261206";
    });

    // Render blocks in user-defined drag-and-drop order
    let yCursor = 74;

    for (const blockId of config.blockOrder) {
      if (blockId === "header") {
        if (logoImg.width > 0) {
          const h = 38;
          const w = (logoImg.width / logoImg.height) * h;
          ctx.drawImage(logoImg, 72, yCursor, w, h);
        } else {
          ctx.fillStyle = textColor;
          ctx.font = "bold 28px sans-serif";
          ctx.fillText("Trading Lekha", 72, yCursor + 28);
        }
        if (config.visible.verifiedBadge) {
          ctx.fillStyle = isLightTheme ? "#059669" : "#34d399";
          ctx.font = "600 15px sans-serif";
          ctx.textAlign = "right";
          ctx.fillText("VERIFIED TELEMETRY", 1128, yCursor + 26);
          ctx.textAlign = "left";
        }
        yCursor += 86;
      } else if (blockId === "hero") {
        const subParts: string[] = [];
        if (config.visible.traderName) subParts.push(user?.fullName || "Trader");
        if (config.visible.tradesCount) subParts.push(`${stats.totalTrades} trades`);
        if (subParts.length > 0) {
          ctx.fillStyle = mutedColor;
          ctx.font = "600 20px sans-serif";
          ctx.fillText(subParts.join("  ·  "), 72, yCursor + 18);
          yCursor += 38;
        }
        if (config.visible.netPnl) {
          const pnlText = hidePnl
            ? "••••••"
            : formatSmartCompactPnl(stats.netPnl, stats.currency, false);
          ctx.fillStyle = hidePnl
            ? mutedColor
            : isPositive
            ? isLightTheme
              ? "#059669"
              : "#34d399"
            : isLightTheme
            ? "#e11d48"
            : "#fb7185";
          ctx.font = "bold 82px ui-monospace, SFMono-Regular, Menlo, monospace";
          ctx.fillText(pnlText, 72, yCursor + 72);
          yCursor += 116;
        } else {
          yCursor += 20;
        }
      } else if (blockId === "metrics") {
        const items: { label: string; value: string }[] = [];
        if (config.visible.winRate) items.push({ label: "WIN RATE", value: `${stats.winRate}%` });
        if (config.visible.profitFactor) items.push({ label: "PROFIT FACTOR", value: `${stats.profitFactor}x` });
        if (config.visible.discipline) items.push({ label: "DISCIPLINE", value: `${user?.disciplineScore ?? 50}/100` });

        if (items.length > 0) {
          ctx.strokeStyle = borderColor;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(72, yCursor);
          ctx.lineTo(1128, yCursor);
          ctx.stroke();

          const colW = 1056 / items.length;
          items.forEach((m, idx) => {
            const x = 72 + idx * colW;
            if (idx > 0) {
              ctx.strokeStyle = borderColor;
              ctx.beginPath();
              ctx.moveTo(x - 24, yCursor + 24);
              ctx.lineTo(x - 24, yCursor + 114);
              ctx.stroke();
            }
            ctx.fillStyle = mutedColor;
            ctx.font = "600 15px sans-serif";
            ctx.fillText(m.label, x, yCursor + 48);
            ctx.fillStyle = textColor;
            ctx.font = "bold 42px ui-monospace, SFMono-Regular, Menlo, monospace";
            ctx.fillText(m.value, x, yCursor + 104);
          });
          yCursor += 150;
        }
      } else if (blockId === "footer") {
        const footerY = Math.max(yCursor + 24, 608);
        ctx.strokeStyle = borderColor;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(72, footerY - 32);
        ctx.lineTo(1128, footerY - 32);
        ctx.stroke();

        ctx.fillStyle = mutedColor;
        ctx.font = "500 16px ui-monospace, SFMono-Regular, Menlo, monospace";
        const hostLabel = typeof window !== "undefined" ? window.location.host : "tradinglekha.com";
        ctx.fillText(user?.username ? `${hostLabel}/@${user.username}` : hostLabel, 72, footerY);
        ctx.textAlign = "right";
        ctx.fillText(
          new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
          1128,
          footerY
        );
        ctx.textAlign = "left";
      }
    }

    return canvas.toDataURL("image/png");
  };

  const handleDownloadPng = async () => {
    try {
      const url = await generatePngDataUrl();
      if (!url) return;
      const a = document.createElement("a");
      a.href = url;
      a.download = `tradinglekha-banner-${new Date().toISOString().slice(0, 10)}.png`;
      a.click();
      toast.success("Banner downloaded as PNG!");
    } catch {
      toast.error("Could not generate PNG image.");
    }
  };

  const getProfileShareUrl = () => {
    const origin = typeof window !== "undefined" ? window.location.origin : "https://tradinglekha.com";
    if (user?.username) {
      return `${origin}/@${user.username}`;
    }
    return origin;
  };

  const generatePngBlob = async (): Promise<Blob | null> => {
    const dataUrl = await generatePngDataUrl();
    if (!dataUrl) return null;
    const res = await fetch(dataUrl);
    return await res.blob();
  };

  const handleCopyImage = async () => {
    try {
      const blob = await generatePngBlob();
      if (!blob) return;
      if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
        toast.success("Banner PNG copied to clipboard! Paste directly into WhatsApp/X.");
      } else {
        await handleDownloadPng();
      }
    } catch {
      await handleDownloadPng();
    }
  };

  const handleNativeShareWithImage = async () => {
    try {
      const blob = await generatePngBlob();
      if (!blob) return;
      const file = new File([blob], `tradinglekha-${user?.username || "stats"}.png`, {
        type: "image/png",
      });
      const caption = buildShareText();
      const shareUrl = getProfileShareUrl();
      if (
        typeof navigator !== "undefined" &&
        navigator.share &&
        navigator.canShare &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          files: [file],
          title: `${user?.fullName || "Trader"} • TradingLekha`,
          text: caption,
          url: shareUrl,
        });
        return;
      }
      await handleCopyImage();
    } catch (err: any) {
      if (err?.name !== "AbortError") {
        await handleCopyImage();
      }
    }
  };

  const handleSharePlatform = async (platform: "x" | "linkedin" | "whatsapp" | "telegram" | "copy") => {
    const shareUrl = getProfileShareUrl();
    const caption = buildShareText().replace("https://tradinglekha.com", shareUrl);

    if (platform === "copy") {
      try {
        await navigator.clipboard?.writeText(caption);
      } catch {}
      toast.success("TradingLekha share caption & link copied!");
      return;
    }

    // Try copying the PNG image to clipboard AND downloading it so user can attach it
    try {
      const blob = await generatePngBlob();
      if (blob && typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      }
    } catch {}
    await handleDownloadPng();

    const encoded = encodeURIComponent(caption);
    const urlEncoded = encodeURIComponent(shareUrl);
    let targetUrl = "";
    if (platform === "x") {
      targetUrl = `https://twitter.com/intent/tweet?text=${encoded}`;
    } else if (platform === "linkedin") {
      targetUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${urlEncoded}`;
    } else if (platform === "whatsapp") {
      targetUrl = `https://wa.me/?text=${encoded}`;
    } else if (platform === "telegram") {
      targetUrl = `https://t.me/share/url?url=${urlEncoded}&text=${encoded}`;
    }
    if (targetUrl) {
      window.open(targetUrl, "_blank", "noopener,noreferrer");
    }
  };

  const previewPatternStyle: React.CSSProperties = useMemo(() => {
    if (config.bgMode === "image" && config.customImage) {
      return {
        backgroundImage: `url(${config.customImage})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      };
    }
    if (config.bgMode !== "preset") return {};
    const lineCol = isLightTheme ? "rgba(15,23,42,0.06)" : "rgba(255,255,255,0.05)";
    if (activePreset.pattern === "grid" || activePreset.pattern === "blueprint") {
      return {
        backgroundImage: `linear-gradient(to right, ${lineCol} 1px, transparent 1px), linear-gradient(to bottom, ${lineCol} 1px, transparent 1px)`,
        backgroundSize: "24px 24px",
      };
    }
    if (activePreset.pattern === "dots") {
      const dotCol = isLightTheme ? "rgba(15,23,42,0.14)" : "rgba(255,255,255,0.12)";
      return {
        backgroundImage: `radial-gradient(${dotCol} 1px, transparent 1px)`,
        backgroundSize: "18px 18px",
      };
    }
    if (activePreset.pattern === "diagonal") {
      return {
        backgroundImage: `repeating-linear-gradient(45deg, ${lineCol}, ${lineCol} 1px, transparent 1px, transparent 18px)`,
      };
    }
    return {};
  }, [config.bgMode, config.customImage, activePreset, isLightTheme]);

  const metricItems = [
    config.visible.winRate && { label: "Win Rate", value: `${stats.winRate}%` },
    config.visible.profitFactor && { label: "Profit Factor", value: `${stats.profitFactor}x` },
    config.visible.discipline && { label: "Discipline", value: `${user?.disciplineScore ?? 50}/100` },
  ].filter(Boolean) as { label: string; value: string }[];

  const renderPreviewBlock = (blockId: BannerBlockId) => {
    if (blockId === "header") {
      return (
        <div className="flex items-center justify-between gap-2">
          <img
            src={isLightTheme ? "/images/logo.png?v=20261206" : "/images/logo1.png?v=20261206"}
            alt="Trading Lekha"
            className="h-5 sm:h-6 w-auto object-contain"
          />
          {config.visible.verifiedBadge && (
            <span
              className="inline-flex items-center gap-1 text-[10px] font-semibold tracking-wider uppercase"
              style={{ color: isLightTheme ? "#059669" : "#34d399" }}
            >
              <ShieldCheck size={12} />
              Verified
            </span>
          )}
        </div>
      );
    }

    if (blockId === "hero") {
      if (!config.visible.traderName && !config.visible.tradesCount && !config.visible.netPnl) {
        return (
          <div className="text-[11px] italic opacity-50">Hero P&amp;L hidden (toggle in Content)</div>
        );
      }
      return (
        <div className="space-y-0.5">
          {(config.visible.traderName || config.visible.tradesCount) && (
            <div className="text-xs font-medium flex items-center gap-1.5" style={{ color: mutedColor }}>
              {config.visible.traderName && <span>{user?.fullName || "Trader"}</span>}
              {config.visible.traderName && config.visible.tradesCount && <span>·</span>}
              {config.visible.tradesCount && <span className="font-mono">{stats.totalTrades} trades</span>}
            </div>
          )}
          {config.visible.netPnl && (
            <div
              className="text-2xl sm:text-4xl font-bold font-mono tracking-tight tabular-nums"
              style={{
                color: hidePnl
                  ? mutedColor
                  : isPositive
                  ? isLightTheme
                    ? "#059669"
                    : "#34d399"
                  : isLightTheme
                  ? "#e11d48"
                  : "#fb7185",
              }}
            >
              {hidePnl ? "••••••" : formatSmartCompactPnl(stats.netPnl, stats.currency, false)}
            </div>
          )}
        </div>
      );
    }

    if (blockId === "metrics") {
      if (metricItems.length === 0) {
        return <div className="text-[11px] italic opacity-50">Metrics hidden (toggle in Content)</div>;
      }
      return (
        <div
          className="grid gap-2 border-t pt-3"
          style={{
            gridTemplateColumns: `repeat(${metricItems.length}, minmax(0, 1fr))`,
            borderColor,
          }}
        >
          {metricItems.map((m, idx) => (
            <div
              key={m.label}
              className={idx > 0 ? "pl-3 border-l" : ""}
              style={idx > 0 ? { borderColor } : undefined}
            >
              <div className="text-[9px] sm:text-[10px] tracking-wider uppercase font-semibold" style={{ color: mutedColor }}>
                {m.label}
              </div>
              <div className="text-sm sm:text-lg font-semibold font-mono tabular-nums mt-0.5" style={{ color: textColor }}>
                {m.value}
              </div>
            </div>
          ))}
        </div>
      );
    }

    return (
      <div
        className="flex items-center justify-between text-[10px] font-mono border-t pt-2.5"
        style={{ borderColor, color: mutedColor }}
      >
        <span>
          {typeof window !== "undefined" ? window.location.host : ""}
          {user?.username ? `/@${user.username}` : ""}
        </span>
        <span>{new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
      </div>
    );
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-secondary/60 hover:bg-secondary text-xs font-semibold text-foreground transition-colors cursor-pointer"
        title="Shareable Stats Card Studio"
      >
        <Share2 size={14} className="text-emerald-500" />
        <span className="hidden sm:inline">Share Stats</span>
      </button>

      {isOpen &&
        mounted &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-md p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-150"
            onClick={() => setIsOpen(false)}
          >
            <div
              className="w-full max-w-4xl rounded-3xl border border-border bg-card p-4 sm:p-6 shadow-2xl space-y-5 my-auto max-h-[92vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Top Bar */}
              <div className="flex items-center justify-between gap-3 border-b border-border/70 pb-3">
                <div className="flex items-center gap-2">
                  <Share2 size={16} className="text-emerald-500" />
                  <h3 className="text-sm sm:text-base font-bold text-foreground tracking-tight">
                    Performance Banner Studio
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleResetConfig}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border bg-secondary/70 hover:bg-secondary text-[11px] font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
                    title="Reset banner layout"
                  >
                    <RotateCcw size={12} />
                    <span className="hidden sm:inline">Reset</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveConfig}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-500 text-xs font-bold cursor-pointer"
                  >
                    {savedNotice ? <Check size={13} /> : <Save size={13} />}
                    <span>{savedNotice ? "Saved" : "Save"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-secondary rounded-lg transition-colors cursor-pointer"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* LEFT: Interactive Drag-and-Drop Banner Preview (7 cols) */}
                <div className="lg:col-span-7 space-y-3">
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <GripVertical size={12} />
                      Drag blocks to reorder banner layout
                    </span>
                    <button
                      type="button"
                      onClick={() => setHidePnl((v) => !v)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-foreground hover:underline cursor-pointer"
                    >
                      {hidePnl ? <Eye size={13} /> : <EyeOff size={13} />}
                      {hidePnl ? "Show P&L" : "Hide P&L"}
                    </button>
                  </div>

                  {/* Live Banner Canvas */}
                  <div
                    className="relative overflow-hidden rounded-2xl border p-5 sm:p-6 shadow-md transition-colors"
                    style={{
                      backgroundColor: surfaceBg,
                      borderColor,
                      color: textColor,
                      ...previewPatternStyle,
                    }}
                  >
                    {config.bgMode === "image" && config.customImage && (
                      <div
                        className="absolute inset-0 pointer-events-none"
                        style={{ backgroundColor: `rgba(9, 9, 11, ${config.imageOverlayOpacity / 100})` }}
                      />
                    )}

                    <Reorder.Group
                      axis="y"
                      values={config.blockOrder}
                      onReorder={(nextOrder) => setConfig((prev) => ({ ...prev, blockOrder: nextOrder }))}
                      className="relative z-10 space-y-4"
                    >
                      {config.blockOrder.map((blockId) => (
                        <Reorder.Item
                          key={blockId}
                          value={blockId}
                          className="group relative rounded-xl p-1.5 -m-1.5 cursor-grab active:cursor-grabbing hover:ring-1 hover:ring-emerald-500/40 transition-shadow"
                        >
                          <div className="absolute -left-1 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-70 transition-opacity pointer-events-none">
                            <GripVertical size={13} style={{ color: mutedColor }} />
                          </div>
                          {renderPreviewBlock(blockId)}
                        </Reorder.Item>
                      ))}
                    </Reorder.Group>
                  </div>
                </div>

                {/* RIGHT: Customization Studio Controls (5 cols) */}
                <div className="lg:col-span-5 space-y-4 bg-secondary/30 rounded-2xl border border-border p-4">
                  {/* Studio Tabs */}
                  <div className="grid grid-cols-3 gap-1 p-1 bg-secondary/80 rounded-xl border border-border text-xs font-semibold">
                    {[
                      { id: "design", label: "Design", icon: <Palette size={12} /> },
                      { id: "content", label: "Content", icon: <SlidersHorizontal size={12} /> },
                      { id: "share", label: "Share", icon: <Share2 size={12} /> },
                    ].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setActiveStudioTab(t.id as any)}
                        className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
                          activeStudioTab === t.id
                            ? "bg-card text-foreground font-bold shadow-xs"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {t.icon}
                        <span>{t.label}</span>
                      </button>
                    ))}
                  </div>

                  {/* TAB 1: DESIGN (Graphic Presets, Solid Color, Custom Image Upload) */}
                  {activeStudioTab === "design" && (
                    <div className="space-y-4">
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block mb-2">
                          Graphic Presets
                        </span>
                        <div className="grid grid-cols-2 gap-2">
                          {GRAPHIC_PRESETS.map((preset) => {
                            const selected = config.bgMode === "preset" && config.presetId === preset.id;
                            return (
                              <button
                                key={preset.id}
                                type="button"
                                onClick={() =>
                                  setConfig((prev) => ({ ...prev, bgMode: "preset", presetId: preset.id }))
                                }
                                className={`flex items-center gap-2 p-2 rounded-xl border text-left text-xs font-semibold transition-all cursor-pointer ${
                                  selected
                                    ? "border-emerald-500 ring-1 ring-emerald-500/40 bg-emerald-500/10 text-foreground"
                                    : "border-border bg-card hover:border-foreground/30 text-muted-foreground"
                                }`}
                              >
                                <span
                                  className="w-5 h-5 rounded-md border border-white/15 shrink-0"
                                  style={{ backgroundColor: preset.bg }}
                                />
                                <span className="truncate">{preset.name}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block mb-2">
                          Custom Background Color
                        </span>
                        <div className="flex items-center gap-2 flex-wrap">
                          {COLOR_SWATCHES.map((hex) => (
                            <button
                              key={hex}
                              type="button"
                              onClick={() =>
                                setConfig((prev) => ({ ...prev, bgMode: "color", customColor: hex }))
                              }
                              className={`w-7 h-7 rounded-lg border cursor-pointer transition-transform ${
                                config.bgMode === "color" && config.customColor === hex
                                  ? "ring-2 ring-emerald-500 scale-110 border-white"
                                  : "border-border hover:scale-105"
                              }`}
                              style={{ backgroundColor: hex }}
                              title={hex}
                            />
                          ))}
                          <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-border bg-card text-xs font-semibold cursor-pointer hover:bg-secondary">
                            <input
                              type="color"
                              value={config.customColor}
                              onChange={(e) =>
                                setConfig((prev) => ({
                                  ...prev,
                                  bgMode: "color",
                                  customColor: e.target.value,
                                }))
                              }
                              className="w-4 h-4 p-0 border-0 bg-transparent cursor-pointer"
                            />
                            <span>Pick</span>
                          </label>
                        </div>
                      </div>

                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block mb-2">
                          Custom Background Image
                        </span>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleUploadImage}
                          className="hidden"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-dashed border-border bg-card hover:bg-secondary text-xs font-semibold text-foreground cursor-pointer"
                          >
                            <ImagePlus size={14} className="text-emerald-500" />
                            <span>{config.customImage ? "Change Image" : "Upload Background Image"}</span>
                          </button>
                          {config.customImage && (
                            <button
                              type="button"
                              onClick={() =>
                                setConfig((prev) => ({ ...prev, bgMode: "preset", customImage: null }))
                              }
                              className="p-2 rounded-xl border border-border bg-card text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                              title="Remove custom image"
                            >
                              <X size={14} />
                            </button>
                          )}
                        </div>
                        {config.bgMode === "image" && config.customImage && (
                          <div className="mt-2.5 space-y-1">
                            <div className="flex justify-between text-[11px] text-muted-foreground">
                              <span>Backdrop Dimness</span>
                              <span className="font-mono">{config.imageOverlayOpacity}%</span>
                            </div>
                            <input
                              type="range"
                              min={15}
                              max={85}
                              value={config.imageOverlayOpacity}
                              onChange={(e) =>
                                setConfig((prev) => ({
                                  ...prev,
                                  imageOverlayOpacity: Number(e.target.value),
                                }))
                              }
                              className="w-full accent-emerald-500 cursor-pointer"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* TAB 2: CONTENT TOGGLES */}
                  {activeStudioTab === "content" && (
                    <div className="space-y-2.5">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">
                        Show / Hide Banner Elements
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        {(
                          [
                            { key: "netPnl", label: "Net P&L" },
                            { key: "winRate", label: "Win Rate" },
                            { key: "profitFactor", label: "Profit Factor" },
                            { key: "discipline", label: "Discipline" },
                            { key: "tradesCount", label: "Trade Count" },
                            { key: "traderName", label: "Trader Name" },
                            { key: "verifiedBadge", label: "Verified Tag" },
                          ] as { key: keyof BannerVisibility; label: string }[]
                        ).map((item) => {
                          const enabled = config.visible[item.key];
                          return (
                            <button
                              key={item.key}
                              type="button"
                              onClick={() =>
                                setConfig((prev) => ({
                                  ...prev,
                                  visible: { ...prev.visible, [item.key]: !prev.visible[item.key] },
                                }))
                              }
                              className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                                enabled
                                  ? "border-emerald-500/40 bg-emerald-500/10 text-foreground"
                                  : "border-border bg-card text-muted-foreground"
                              }`}
                            >
                              <span>{item.label}</span>
                              <span
                                className={`w-2 h-2 rounded-full ${
                                  enabled ? "bg-emerald-500" : "bg-muted-foreground/30"
                                }`}
                              />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* TAB 3: PLATFORM SHARE WITH IMAGE & METADATA */}
                  {activeStudioTab === "share" && (
                    <div className="space-y-3">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">
                        Share Banner Image &amp; TradingLekha Link
                      </span>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={handleNativeShareWithImage}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold transition-colors cursor-pointer"
                        >
                          <Share2 size={13} />
                          <span>Share Image</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleCopyImage}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-border bg-card hover:bg-secondary text-xs font-semibold text-foreground transition-colors cursor-pointer"
                        >
                          <Copy size={13} />
                          <span>Copy Image</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { id: "x" as const, label: "X / Twitter" },
                          { id: "linkedin" as const, label: "LinkedIn" },
                          { id: "whatsapp" as const, label: "WhatsApp" },
                          { id: "telegram" as const, label: "Telegram" },
                        ].map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => handleSharePlatform(p.id)}
                            className="flex items-center justify-between px-3 py-2 rounded-xl border border-border bg-card hover:bg-secondary text-xs font-semibold text-foreground transition-colors cursor-pointer"
                          >
                            <span>{p.label}</span>
                            <ExternalLink size={12} className="text-muted-foreground" />
                          </button>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleSharePlatform("copy")}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-card hover:bg-secondary text-xs font-semibold text-foreground cursor-pointer"
                      >
                        <Copy size={13} />
                        <span>Copy Caption &amp; {user?.username ? `/@${user.username}` : "Link"}</span>
                      </button>

                      <p className="text-[11px] text-muted-foreground leading-snug">
                        Use <strong>Share Image</strong> on mobile or <strong>Copy Image</strong> + Paste on desktop to send the actual PNG card directly.
                      </p>
                    </div>
                  )}

                  {/* Primary Export Action */}
                  <button
                    type="button"
                    onClick={handleDownloadPng}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-foreground text-background hover:opacity-90 text-xs font-bold shadow-sm transition-opacity cursor-pointer"
                  >
                    <Download size={14} />
                    Download Custom PNG Banner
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
