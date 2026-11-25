import { ImageResponse } from "next/og";
import { prisma } from "@/lib/prisma";
import { formatSmartCompactPnl } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const usernameParam = searchParams.get("u")?.trim().toLowerCase().replace(/^@+/, "");

    let name = searchParams.get("name") || "Verified Trader";
    let handle = usernameParam ? `@${usernameParam}` : "@tradinglekha";
    let pnlStr = searchParams.get("pnl") || "+$0";
    let isPositive = !pnlStr.startsWith("-");
    let winRate = searchParams.get("wr") || "0%";
    let profitFactor = searchParams.get("pf") || "0.00x";
    let discipline = searchParams.get("disc") || "50/100";
    let tradesCount = searchParams.get("trades") || "0";
    let bg = searchParams.get("bg") || "#111113";
    let isLight = searchParams.get("light") === "1";

    if (usernameParam) {
      const user = await prisma.user.findUnique({
        where: { username: usernameParam },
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
        if (cfg?.theme === "swiss-paper") {
          bg = "#f8fafc";
          isLight = true;
        } else if (cfg?.theme === "terminal-blueprint") {
          bg = "#091322";
        } else if (cfg?.theme === "emerald-ledger") {
          bg = "#081712";
        }
      }
    }

    const fg = isLight ? "#0f172a" : "#fafafa";
    const muted = isLight ? "#64748b" : "#a1a1aa";
    const border = isLight ? "rgba(15,23,42,0.12)" : "rgba(255,255,255,0.12)";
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
            backgroundColor: bg,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "54px 64px",
            color: fg,
            fontFamily: "sans-serif",
            border: `2px solid ${border}`,
          }}
        >
          {/* Top Bar */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <div
                style={{
                  width: "36px",
                  height: "36px",
                  borderRadius: "10px",
                  backgroundColor: "#10b981",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#ffffff",
                  fontWeight: 800,
                  fontSize: "20px",
                }}
              >
                T
              </div>
              <span style={{ fontSize: "26px", fontWeight: 800, letterSpacing: "-0.02em" }}>
                TradingLekha
              </span>
            </div>
            <span
              style={{
                fontSize: "15px",
                fontWeight: 700,
                letterSpacing: "0.08em",
                color: "#10b981",
                textTransform: "uppercase",
              }}
            >
              VERIFIED TELEMETRY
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
                fontSize: "88px",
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
              borderTop: `1.5px solid ${border}`,
              paddingTop: "28px",
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: "6px", width: "33%" }}>
              <span style={{ fontSize: "14px", color: muted, fontWeight: 700, letterSpacing: "0.08em" }}>
                WIN RATE
              </span>
              <span style={{ fontSize: "40px", fontWeight: 800 }}>{winRate}</span>
            </div>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "6px",
                width: "33%",
                borderLeft: `1.5px solid ${border}`,
                paddingLeft: "32px",
              }}
            >
              <span style={{ fontSize: "14px", color: muted, fontWeight: 700, letterSpacing: "0.08em" }}>
                PROFIT FACTOR
              </span>
              <span style={{ fontSize: "40px", fontWeight: 800 }}>{profitFactor}</span>
            </div>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "6px",
                width: "33%",
                borderLeft: `1.5px solid ${border}`,
                paddingLeft: "32px",
              }}
            >
              <span style={{ fontSize: "14px", color: muted, fontWeight: 700, letterSpacing: "0.08em" }}>
                DISCIPLINE
              </span>
              <span style={{ fontSize: "40px", fontWeight: 800 }}>{discipline}</span>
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
