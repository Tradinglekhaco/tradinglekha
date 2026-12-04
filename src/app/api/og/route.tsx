import { ImageResponse } from "next/og";
import { prisma } from "@/lib/prisma";
import { formatSmartCompactPnl } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const OG_GRAINIENT_PRESETS: Record<
  string,
  { dark: [string, string, string]; light: [string, string, string]; accent: string }
> = {
  orange: {
    dark: ["#120f17", "#9a3412", "#f97316"],
    light: ["#fed7aa", "#fb923c", "#ea580c"],
    accent: "#f97316",
  },
  emerald: {
    dark: ["#071310", "#047857", "#10b981"],
    light: ["#a7f3d0", "#34d399", "#059669"],
    accent: "#10b981",
  },
  blue: {
    dark: ["#090d16", "#1d4ed8", "#3b82f6"],
    light: ["#bfdbfe", "#60a5fa", "#2563eb"],
    accent: "#3b82f6",
  },
  violet: {
    dark: ["#0f0a1a", "#6d28d9", "#8b5cf6"],
    light: ["#ddd6fe", "#a78bfa", "#7c3aed"],
    accent: "#8b5cf6",
  },
  rose: {
    dark: ["#17090e", "#be123c", "#f43f5e"],
    light: ["#fecdd3", "#fb7185", "#e11d48"],
    accent: "#f43f5e",
  },
};

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const usernameParam = searchParams.get("u")?.trim().toLowerCase().replace(/^@+/, "");
    const presetParam = searchParams.get("preset")?.trim().toLowerCase();
    const modeParam = searchParams.get("mode")?.trim().toLowerCase();

    let name = searchParams.get("name") || "Verified Trader";
    let handle = usernameParam ? `@${usernameParam}` : "@tradinglekha";
    let pnlStr = searchParams.get("pnl") || "+$0";
    let isPositive = !pnlStr.startsWith("-");
    let winRate = searchParams.get("wr") || "0%";
    let profitFactor = searchParams.get("pf") || "0.00x";
    let discipline = searchParams.get("disc") || "50/100";
    let tradesCount = searchParams.get("trades") || "0";
    let presetId = presetParam && OG_GRAINIENT_PRESETS[presetParam] ? presetParam : "orange";
    let isLight = modeParam === "light" || searchParams.get("light") === "1";

    if (usernameParam) {
      const user = await prisma.user.findFirst({
        where: { username: { equals: usernameParam, mode: "insensitive" } },
        select: {
          fullName: true,
          username: true,
          disciplineScore: true,
          defaultCurrency: true,
          publicProfileConfig: true,
          trades: {
            select: { realizedPnl: true },
          },
        },
      });

      if (user) {
        name = user.fullName || `@${user.username}`;
        handle = `@${user.username}`;
        const cfg = (user.publicProfileConfig as any) || {};
        const curr = (user.defaultCurrency || "USD").toUpperCase() === "INR" ? "INR" : "USD";

        let netPnl = 0;
        let wins = 0;
        let grossWin = 0;
        let grossLoss = 0;

        user.trades.forEach((t) => {
          const p = Number(t.realizedPnl ?? 0);
          netPnl += p;
          if (p > 0) {
            wins++;
            grossWin += p;
          } else if (p < 0) {
            grossLoss += Math.abs(p);
          }
        });

        const wr = user.trades.length > 0 ? Math.round((wins / user.trades.length) * 100) : 0;
        const pf = grossLoss > 0 ? (grossWin / grossLoss).toFixed(2) : grossWin > 0 ? "9.99" : "0.00";

        const hidePnl = cfg?.showPnl === false;
        pnlStr = hidePnl ? "••••••" : formatSmartCompactPnl(netPnl, curr, false);
        isPositive = netPnl >= 0;
        winRate = `${wr}%`;
        profitFactor = `${pf}x`;
        discipline = `${user.disciplineScore ?? 50}/100`;
        tradesCount = `${user.trades.length}`;

        if (!presetParam && cfg?.cardColor && OG_GRAINIENT_PRESETS[cfg.cardColor]) {
          presetId = cfg.cardColor;
        }
        if (!modeParam) {
          if (cfg?.colorMode === "light" || cfg?.theme === "swiss-paper") {
            isLight = true;
          } else if (cfg?.colorMode === "dark") {
            isLight = false;
          }
        }
      }
    }

    const activePreset = OG_GRAINIENT_PRESETS[presetId] || OG_GRAINIENT_PRESETS.orange;
    const stops = isLight ? activePreset.light : activePreset.dark;
    const bgGradient = `linear-gradient(135deg, ${stops[0]} 0%, ${stops[1]} 52%, ${stops[2]} 100%)`;
    const cardBg = isLight ? "rgba(255, 255, 255, 0.86)" : "rgba(15, 17, 23, 0.84)";
    const tileBg = isLight ? "#ffffff" : "#141824";
    const fg = isLight ? "#0f172a" : "#fafafa";
    const muted = isLight ? "#475569" : "#a1a1aa";
    const border = isLight ? "rgba(15,23,42,0.10)" : "rgba(255,255,255,0.14)";
    const pnlColor = pnlStr.includes("•")
      ? muted
      : isPositive
      ? isLight
        ? "#059669"
        : "#34d399"
      : isLight
      ? "#e11d48"
      : "#fb7185";

    return new ImageResponse(
      (
        <div
          style={{
            width: "1200px",
            height: "630px",
            backgroundImage: bgGradient,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "44px",
            fontFamily: "sans-serif",
          }}
        >
          <div
            style={{
              width: "100%",
              height: "100%",
              backgroundColor: cardBg,
              borderRadius: "28px",
              border: `2px solid ${border}`,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              padding: "40px 48px",
              color: fg,
            }}
          >
            {/* Top Bar */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                <div
                  style={{
                    width: "42px",
                    height: "42px",
                    borderRadius: "12px",
                    backgroundColor: activePreset.accent,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#ffffff",
                    fontWeight: 800,
                    fontSize: "22px",
                  }}
                >
                  TL
                </div>
                <span style={{ fontSize: "30px", fontWeight: 800, letterSpacing: "-0.02em" }}>
                  TradingLekha
                </span>
              </div>
              <span
                style={{
                  fontSize: "14px",
                  fontWeight: 700,
                  letterSpacing: "0.08em",
                  color: activePreset.accent,
                  textTransform: "uppercase",
                }}
              >
                VERIFIED PERSONA
              </span>
            </div>

            {/* Center Hero */}
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "12px", fontSize: "22px", color: muted }}>
                <span style={{ fontWeight: 700, color: fg }}>{name}</span>
                <span>·</span>
                <span>{handle}</span>
                <span>·</span>
                <span>{tradesCount} trades</span>
              </div>
              <div
                style={{
                  fontSize: "82px",
                  fontWeight: 800,
                  letterSpacing: "-0.03em",
                  color: pnlColor,
                  lineHeight: 1.05,
                }}
              >
                {pnlStr}
              </div>
            </div>

            {/* Metrics Row */}
            <div
              style={{
                display: "flex",
                gap: "18px",
                justifyContent: "space-between",
              }}
            >
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "6px",
                  width: "32%",
                  backgroundColor: tileBg,
                  border: `1.5px solid ${border}`,
                  borderRadius: "18px",
                  padding: "18px 22px",
                }}
              >
                <span style={{ fontSize: "13px", color: muted, fontWeight: 700, letterSpacing: "0.08em" }}>
                  WIN RATE
                </span>
                <span style={{ fontSize: "36px", fontWeight: 800 }}>{winRate}</span>
              </div>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "6px",
                  width: "32%",
                  backgroundColor: tileBg,
                  border: `1.5px solid ${border}`,
                  borderRadius: "18px",
                  padding: "18px 22px",
                }}
              >
                <span style={{ fontSize: "13px", color: muted, fontWeight: 700, letterSpacing: "0.08em" }}>
                  PROFIT FACTOR
                </span>
                <span style={{ fontSize: "36px", fontWeight: 800 }}>{profitFactor}</span>
              </div>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "6px",
                  width: "32%",
                  backgroundColor: tileBg,
                  border: `1.5px solid ${border}`,
                  borderRadius: "18px",
                  padding: "18px 22px",
                }}
              >
                <span style={{ fontSize: "13px", color: muted, fontWeight: 700, letterSpacing: "0.08em" }}>
                  DISCIPLINE
                </span>
                <span style={{ fontSize: "36px", fontWeight: 800, color: activePreset.accent }}>{discipline}</span>
              </div>
            </div>
          </div>
        </div>
      ),
      {
        width: 1200,
        height: 630,
      }
    );
  } catch (err) {
    console.error("OG image error:", err);
    return new Response("Failed to generate image", { status: 500 });
  }
}
