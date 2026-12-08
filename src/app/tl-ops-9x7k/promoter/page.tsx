"use client";

import React, { useState, useEffect } from "react";
import QRCode from "qrcode";
import {
  IdCard,
  QrCode,
  Sparkles,
  Copy,
  Check,
  Printer,
  Download,
  RefreshCw,
  Eye,
  EyeOff,
  UserPlus,
  ShieldCheck,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/logo";
import { PlanBadge, PlanAvatarRing, formatMemberNumber } from "@/components/plan-identifier";

interface GeneratedCard {
  id: string;
  fullName: string;
  email: string;
  password: string;
  tier: "basic" | "pro" | "premium";
  roleLabel: string;
  avatarUrl?: string | null;
  memberNumber: string;
  qrLoginPath: string;
  qrLoginUrl: string;
  qrDataUrl: string;
  createdAt: string;
}

function generateStrongPassword(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$";
  let out = "TL";
  for (let i = 0; i < 10; i++) {
    out += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return out;
}

export default function AdminPromoterPage() {
  const [accountMode, setAccountMode] = useState<"create" | "existing">("create");
  const [fullName, setFullName] = useState("");
  const [roleLabel, setRoleLabel] = useState("Promoter");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState(() => generateStrongPassword());
  const [showPassword, setShowPassword] = useState(true);
  const [tier, setTier] = useState<"basic" | "pro" | "premium">("pro");
  const [targetOrigin, setTargetOrigin] = useState("https://tradinglekha.vercel.app");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [activeCard, setActiveCard] = useState<GeneratedCard | null>(null);
  const [history, setHistory] = useState<GeneratedCard[]>([]);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("tradinglekha_admin_promoter_cards");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setHistory(parsed);
          setActiveCard(parsed[0]);
        }
      }
    } catch {}
  }, []);

  // Live preview QR for placeholder before creation
  const [previewQr, setPreviewQr] = useState<string>("");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const isLocal =
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1";
    const initialOrigin = isLocal
      ? "https://tradinglekha.vercel.app"
      : window.location.origin;
    setTargetOrigin(initialOrigin);
    QRCode.toDataURL(`${initialOrigin}/dashboard`, {
      width: 240,
      margin: 1,
      color: { dark: "#09090b", light: "#ffffff" },
    })
      .then(setPreviewQr)
      .catch(() => {});
  }, []);

  const handleCopy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(label);
      toast.success(`${label} copied`);
      setTimeout(() => setCopiedField(null), 1800);
    } catch {
      toast.error("Failed to copy");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      toast.error("Email and password are required.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/admin/promoter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: accountMode,
          fullName: fullName.trim() || email.split("@")[0],
          email: email.trim(),
          password,
          tier,
          roleLabel: roleLabel.trim() || "Promoter",
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error || "Failed to create account.");
        return;
      }

      const baseOrigin = (targetOrigin || "https://tradinglekha.vercel.app").trim().replace(/\/+$/, "");
      const qrLoginUrl = `${baseOrigin}${data.qrLoginPath}`;
      const qrDataUrl = await QRCode.toDataURL(qrLoginUrl, {
        width: 320,
        margin: 1,
        color: { dark: "#09090b", light: "#ffffff" },
      });

      const card: GeneratedCard = {
        id: data.user.id,
        fullName: data.user.fullName || fullName.trim() || email.split("@")[0],
        email: data.user.email,
        password,
        tier: data.user.tier || tier,
        roleLabel: data.user.roleLabel || roleLabel.trim() || "Promoter",
        avatarUrl: data.user.avatarUrl,
        memberNumber: formatMemberNumber(data.user.id),
        qrLoginPath: data.qrLoginPath,
        qrLoginUrl,
        qrDataUrl,
        createdAt: new Date().toLocaleDateString("en-US", { month: "short", year: "numeric" }),
      };

      setActiveCard(card);
      setHistory((prev) => {
        const next = [card, ...prev.filter((c) => c.id !== card.id)].slice(0, 50);
        try {
          localStorage.setItem("tradinglekha_admin_promoter_cards", JSON.stringify(next));
        } catch {}
        return next;
      });
      toast.success(
        data.existed
          ? "Credentials verified & ID Card generated!"
          : "Account created & Promoter ID Card generated!"
      );
    } catch (err) {
      console.error(err);
      toast.error("Something went wrong.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDownloadQr = () => {
    if (!activeCard?.qrDataUrl) return;
    const a = document.createElement("a");
    a.href = activeCard.qrDataUrl;
    a.download = `tradinglekha-${activeCard.memberNumber.toLowerCase()}-qr.png`;
    a.click();
  };

  const handleDownloadCardPng = async () => {
    if (!activeCard) return;
    try {
      const W = 1120;
      const H = 640;
      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const isDark = document.documentElement.classList.contains("dark");
      const bg = isDark ? "#0B0B0E" : "#FFFFFF";
      const fg = isDark ? "#F4F4F5" : "#09090B";
      const muted = isDark ? "#A1A1AA" : "#71717A";
      const border = isDark ? "rgba(255,255,255,0.12)" : "#E4E4E7";

      // Rounded card background
      const r = 32;
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.roundRect(0, 0, W, H, r);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = border;
      ctx.stroke();

      const loadImg = (src: string) =>
        new Promise<HTMLImageElement>((resolve, reject) => {
          const img = new Image();
          img.crossOrigin = "anonymous";
          img.onload = () => resolve(img);
          img.onerror = reject;
          img.src = src;
        });

      const pad = 56;

      // Top bar: Logo
      try {
        const logoSrc = isDark ? "/images/logo1.png?v=20261206" : "/images/logo.png?v=20261206";
        const logoImg = await loadImg(logoSrc);
        const targetH = 116;
        const targetW = (logoImg.width / logoImg.height) * targetH;
        ctx.drawImage(logoImg, pad - 36, 16, targetW, targetH);
      } catch {
        ctx.fillStyle = fg;
        ctx.font = "bold 28px system-ui, -apple-system, sans-serif";
        ctx.fillText("TradingLekha", pad, 82);
      }

      // Top right: Role • Tier
      ctx.fillStyle = muted;
      ctx.font = "600 18px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.textAlign = "right";
      ctx.fillText(
        `${activeCard.roleLabel.toUpperCase()}  •  ${activeCard.tier.toUpperCase()}`,
        W - pad,
        80
      );
      ctx.textAlign = "left";

      // Top divider
      ctx.strokeStyle = border;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(pad, 132);
      ctx.lineTo(W - pad, 132);
      ctx.stroke();

      // Left column: Name & Member ID
      ctx.fillStyle = fg;
      ctx.font = "600 38px system-ui, -apple-system, sans-serif";
      ctx.fillText(activeCard.fullName, pad, 224);

      ctx.fillStyle = muted;
      ctx.font = "500 20px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillText(activeCard.memberNumber, pad, 260);

      // Credentials hairline rows
      const credW = 540;
      const drawRow = (label: string, val: string, y: number) => {
        ctx.fillStyle = muted;
        ctx.font = "500 18px system-ui, -apple-system, sans-serif";
        ctx.textAlign = "left";
        ctx.fillText(label, pad, y);

        ctx.fillStyle = fg;
        ctx.font = "500 20px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.textAlign = "right";
        ctx.fillText(val, pad + credW, y);
        ctx.textAlign = "left";

        ctx.strokeStyle = border;
        ctx.beginPath();
        ctx.moveTo(pad, y + 18);
        ctx.lineTo(pad + credW, y + 18);
        ctx.stroke();
      };

      drawRow("Email", activeCard.email, 344);
      drawRow("Password", activeCard.password, 412);

      // Right column: QR code
      if (activeCard.qrDataUrl) {
        const qrImg = await loadImg(activeCard.qrDataUrl);
        const qrSize = 240;
        const qrX = W - pad - qrSize - 24;
        const qrY = 186;
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.roundRect(qrX - 16, qrY - 16, qrSize + 32, qrSize + 32, 20);
        ctx.fill();
        ctx.strokeStyle = "#E4E4E7";
        ctx.stroke();
        ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);

        ctx.fillStyle = muted;
        ctx.font = "600 15px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.textAlign = "center";
        ctx.fillText("SCAN TO SIGN IN", qrX + qrSize / 2, qrY + qrSize + 44);
        ctx.textAlign = "left";
      }

      // Bottom divider & footer
      ctx.strokeStyle = border;
      ctx.beginPath();
      ctx.moveTo(pad, H - 84);
      ctx.lineTo(W - pad, H - 84);
      ctx.stroke();

      ctx.fillStyle = muted;
      ctx.font = "500 18px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillText(`Issued ${activeCard.createdAt}`, pad, H - 40);
      ctx.textAlign = "right";
      ctx.fillText("tradinglekha.vercel.app", W - pad, H - 40);
      ctx.textAlign = "left";

      const url = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = url;
      a.download = `tradinglekha-${activeCard.memberNumber.toLowerCase()}-card.png`;
      a.click();
      toast.success("ID Card image downloaded!");
    } catch (err) {
      console.error(err);
      toast.error("Could not export card image.");
    }
  };

  const handlePrintCard = () => {
    window.print();
  };

  const displayCard = activeCard || {
    id: "preview",
    fullName: fullName.trim() || "Promoter Name",
    email: email.trim() || "promoter@tradinglekha.com",
    password: password || "••••••••••",
    tier,
    roleLabel: roleLabel.trim() || "Promoter",
    avatarUrl: null,
    memberNumber: "TL-000142",
    qrLoginUrl: "",
    qrDataUrl: previewQr,
    createdAt: "Nov 2026",
  };

  const cardSurfaceClass =
    displayCard.tier === "premium"
      ? "bg-gradient-to-br from-amber-500/15 via-card to-amber-900/15 border-amber-500/40"
      : displayCard.tier === "pro"
      ? "bg-gradient-to-br from-blue-500/15 via-card to-indigo-900/15 border-blue-500/40"
      : "bg-gradient-to-br from-secondary/90 via-card to-secondary/50 border-border";

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 print:hidden">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Promoter &amp; VIP ID Card Studio
            </h1>
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/25 uppercase">
              Direct QR Login
            </span>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Create an account, embed credentials on a premium ID card, and generate a scannable QR code that logs directly into its dashboard.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Account & Card Creator Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 rounded-2xl border border-border/80 bg-card/85 backdrop-blur-md p-5 sm:p-6 shadow-sm space-y-4 print:hidden"
        >
          <div className="flex items-center gap-2 pb-3 border-b border-border/60">
            <UserPlus size={16} className="text-primary" />
            <h2 className="text-sm font-bold text-foreground">Account &amp; Card Details</h2>
          </div>

          {/* Mode Toggle: Create New Account vs Existing Account */}
          <div className="grid grid-cols-2 p-1 rounded-xl bg-secondary/70 border border-border/60 gap-1">
            <button
              type="button"
              onClick={() => setAccountMode("create")}
              className={`py-1.5 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                accountMode === "create"
                  ? "bg-card text-foreground shadow-xs border border-border/70"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Create New Account
            </button>
            <button
              type="button"
              onClick={() => {
                setAccountMode("existing");
                setPassword("");
              }}
              className={`py-1.5 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                accountMode === "existing"
                  ? "bg-card text-foreground shadow-xs border border-border/70"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Existing Account
            </button>
          </div>

          <div className="space-y-3">
            {accountMode === "create" && (
              <div>
                <label className="text-xs font-semibold text-foreground block mb-1">Full Name</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Aarav Mehta"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-secondary/40 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-foreground block mb-1">Card Title / Role</label>
                <input
                  type="text"
                  value={roleLabel}
                  onChange={(e) => setRoleLabel(e.target.value)}
                  placeholder="Promoter / Partner"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-secondary/40 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              {accountMode === "create" && (
                <div>
                  <label className="text-xs font-semibold text-foreground block mb-1">Plan Tier</label>
                  <select
                    value={tier}
                    onChange={(e) => setTier(e.target.value as "basic" | "pro" | "premium")}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-secondary/40 text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    <option value="basic">Basic</option>
                    <option value="pro">Pro</option>
                    <option value="premium">Premium</option>
                  </select>
                </div>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-foreground block mb-1">Account Email *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="promoter@tradinglekha.com"
                className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-secondary/40 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-foreground">Account Password *</label>
                <button
                  type="button"
                  onClick={() => setPassword(generateStrongPassword())}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline cursor-pointer"
                >
                  <RefreshCw size={11} />
                  Generate
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 pr-9 text-xs font-mono rounded-xl border border-border bg-secondary/40 text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-foreground">QR Login Domain</label>
                <button
                  type="button"
                  onClick={() => setTargetOrigin("https://tradinglekha.vercel.app")}
                  className="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
                >
                  Use tradinglekha.vercel.app
                </button>
              </div>
              <input
                type="url"
                value={targetOrigin}
                onChange={(e) => setTargetOrigin(e.target.value)}
                placeholder="https://tradinglekha.vercel.app"
                className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-border bg-secondary/40 text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 px-4 rounded-xl bg-foreground text-background text-xs font-bold hover:opacity-90 active:scale-[0.99] transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Sparkles size={14} />
            <span>
              {isSubmitting
                ? accountMode === "existing"
                  ? "Verifying & Generating Card..."
                  : "Creating Account & QR..."
                : accountMode === "existing"
                ? "Verify & Generate ID Card"
                : "Create Account & Generate ID Card"}
            </span>
          </button>

          <p className="text-[11px] text-muted-foreground leading-relaxed">
            {accountMode === "existing"
              ? "Enter the existing account's email and password. An ID card is only generated if both match."
              : "Creates a new user account with the specified credentials and issues a 30-day direct QR login card."}
          </p>
        </form>

        {/* Right: Live Premium Promoter ID Card + Actions */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between print:hidden">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <IdCard size={14} />
              <span>{activeCard ? "Issued Promoter ID Card" : "Live Card Preview"}</span>
            </span>
            {activeCard && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadCardPng}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-card hover:bg-secondary text-xs font-semibold text-foreground transition-colors cursor-pointer"
                >
                  <Download size={13} />
                  <span>Card PNG</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadQr}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-card hover:bg-secondary text-xs font-semibold text-foreground transition-colors cursor-pointer"
                >
                  <QrCode size={13} />
                  <span>QR PNG</span>
                </button>
                <button
                  type="button"
                  onClick={handlePrintCard}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-foreground text-background text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
                >
                  <Printer size={13} />
                  <span>Print / PDF</span>
                </button>
              </div>
            )}
          </div>

          {/* THE PREMIUM ID CARD (Minimalist Matte Monochrome) */}
          <div className="rounded-2xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#0B0B0E] p-6 sm:p-8 shadow-sm">
            {/* Top Bar: Logo + Role / Tier */}
            <div className="flex items-center justify-between gap-4 pb-3 border-b border-zinc-200/70 dark:border-white/10 overflow-hidden">
              <Logo className="h-12 sm:h-14 w-auto -my-3 -ml-6 object-left" />
              <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.18em] text-muted-foreground shrink-0">
                <span>{displayCard.roleLabel}</span>
                <span className="text-border">•</span>
                <PlanBadge plan={displayCard.tier} size="xs" />
              </div>
            </div>

            {/* Middle Section: Identity & Credentials on Left, Crisp QR on Right */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 py-7 items-center">
              <div className="sm:col-span-7 space-y-5">
                <div>
                  <h3 className="text-xl font-semibold tracking-tight text-foreground truncate">
                    {displayCard.fullName}
                  </h3>
                  <p className="text-xs font-mono text-muted-foreground mt-0.5">
                    {displayCard.memberNumber}
                  </p>
                </div>

                {/* Clean Hairline Credentials */}
                <div className="space-y-2.5 pt-1 text-xs">
                  <div className="flex items-center justify-between gap-3 py-1.5 border-b border-zinc-200/60 dark:border-white/10">
                    <span className="text-[11px] text-muted-foreground">Email</span>
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-mono font-medium text-foreground truncate">
                        {displayCard.email}
                      </span>
                      {activeCard && (
                        <button
                          type="button"
                          onClick={() => handleCopy(displayCard.email, "Email")}
                          className="text-muted-foreground hover:text-foreground cursor-pointer print:hidden"
                          aria-label="Copy email"
                        >
                          {copiedField === "Email" ? <Check size={12} /> : <Copy size={12} />}
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3 py-1.5 border-b border-zinc-200/60 dark:border-white/10">
                    <span className="text-[11px] text-muted-foreground">Password</span>
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-mono font-medium text-foreground truncate">
                        {displayCard.password}
                      </span>
                      {activeCard && (
                        <button
                          type="button"
                          onClick={() => handleCopy(displayCard.password, "Password")}
                          className="text-muted-foreground hover:text-foreground cursor-pointer print:hidden"
                          aria-label="Copy password"
                        >
                          {copiedField === "Password" ? <Check size={12} /> : <Copy size={12} />}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Scannable QR Code */}
              <div className="sm:col-span-5 flex flex-col items-center sm:items-end justify-center">
                <div className="p-2.5 rounded-xl bg-white border border-zinc-200/80">
                  {displayCard.qrDataUrl ? (
                    <img
                      src={displayCard.qrDataUrl}
                      alt="Direct Dashboard Login QR Code"
                      className="w-32 h-32 sm:w-36 sm:h-36 object-contain"
                    />
                  ) : (
                    <div className="w-32 h-32 flex items-center justify-center text-zinc-400">
                      <QrCode size={40} />
                    </div>
                  )}
                </div>
                <span className="mt-2 text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground">
                  Scan to sign in
                </span>
              </div>
            </div>

            {/* Minimal Footer */}
            <div className="flex items-center justify-between gap-2 pt-4 border-t border-zinc-200/70 dark:border-white/10 text-[11px] font-mono text-muted-foreground">
              <span>Issued {displayCard.createdAt}</span>
              <span>tradinglekha.vercel.app</span>
            </div>
          </div>

          {/* Direct Login URL quick copy */}
          {activeCard && (
            <div className="rounded-2xl border border-border/70 bg-card/80 p-3.5 flex flex-wrap items-center justify-between gap-3 print:hidden">
              <div className="min-w-0 flex-1">
                <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground block">
                  Direct QR Login URL
                </span>
                <p className="text-xs font-mono text-foreground truncate">
                  {activeCard.qrLoginUrl}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleCopy(activeCard.qrLoginUrl, "Login URL")}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-border bg-secondary/60 hover:bg-secondary text-xs font-semibold text-foreground cursor-pointer"
                >
                  {copiedField === "Login URL" ? <Check size={12} /> : <Copy size={12} />}
                  <span>Copy Link</span>
                </button>
                <a
                  href={activeCard.qrLoginPath}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90"
                >
                  <ExternalLink size={12} />
                  <span>Test Login</span>
                </a>
              </div>
            </div>
          )}

          {/* Created Promoter & VIP Accounts List */}
          <div className="rounded-2xl border border-border/70 bg-card/80 p-4 space-y-2.5 print:hidden">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-foreground">
                Created Promoter &amp; VIP Accounts ({history.length})
              </span>
              {history.length > 0 && (
                <span className="text-[10px] font-mono text-muted-foreground">
                  Click any card to preview
                </span>
              )}
            </div>
            {history.length === 0 ? (
              <p className="text-xs text-muted-foreground py-2">
                No Promoter or VIP ID cards generated yet. Create one using the form on the left to see it listed here.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
                {history.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveCard(item)}
                    className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                      activeCard?.id === item.id
                        ? "border-primary bg-primary/5"
                        : "border-border/60 bg-secondary/30 hover:bg-secondary/60"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-foreground truncate">{item.fullName}</p>
                      <p className="text-[11px] font-mono text-muted-foreground truncate">{item.email}</p>
                      <p className="text-[10px] font-mono text-muted-foreground/80 truncate">
                        {item.roleLabel} · {item.memberNumber}
                      </p>
                    </div>
                    <PlanBadge plan={item.tier} size="xs" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
