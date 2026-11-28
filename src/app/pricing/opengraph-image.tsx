import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const runtime = "nodejs";
export const alt = "TradingLekha Pricing & Plans";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function PricingOpenGraphImage() {
  let logoSrc: string | null = null;
  try {
    const logoBuffer = await readFile(
      join(process.cwd(), "public", "images", "logo1.png")
    );
    logoSrc = `data:image/png;base64,${logoBuffer.toString("base64")}`;
  } catch {
    logoSrc = null;
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: "linear-gradient(145deg, #09090B 0%, #0F172A 55%, #061814 100%)",
          color: "#FAFAFA",
          fontFamily: "sans-serif",
        }}
      >
        {/* Minimal Top Row: Prominent Bigger Logo */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          {logoSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoSrc}
              alt="TradingLekha"
              width={360}
              height={90}
              style={{ objectFit: "contain" }}
            />
          ) : (
            <div style={{ fontSize: 40, fontWeight: 900, letterSpacing: "-0.03em" }}>
              TradingLekha
            </div>
          )}

          <div
            style={{
              fontSize: 18,
              fontWeight: 700,
              color: "#10B981",
              letterSpacing: "0.12em",
              textTransform: "uppercase",
            }}
          >
            Pricing &amp; Plans
          </div>
        </div>

        {/* Minimal Center Headline */}
        <div style={{ display: "flex", flexDirection: "column", gap: "18px", maxWidth: "880px" }}>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              columnGap: "18px",
              fontSize: 64,
              fontWeight: 900,
              lineHeight: 1.08,
              letterSpacing: "-0.03em",
            }}
          >
            <span>Invest in your</span>
            <span style={{ color: "#10B981" }}>trading edge.</span>
          </div>
          <div style={{ fontSize: 24, color: "#A1A1AA", lineHeight: 1.4 }}>
            Transparent plans for disciplined traders — Essential Free, Pro, and Premium.
          </div>
        </div>

        {/* Minimal Bottom Tier Strip */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "40px",
            borderTop: "1px solid rgba(255,255,255,0.12)",
            paddingTop: "28px",
            fontSize: 22,
            fontWeight: 700,
          }}
        >
          <div style={{ display: "flex", gap: "10px", alignItems: "baseline" }}>
            <span style={{ color: "#A1A1AA", fontSize: 18 }}>Essential</span>
            <span>₹0</span>
          </div>
          <div style={{ display: "flex", gap: "10px", alignItems: "baseline" }}>
            <span style={{ color: "#60A5FA", fontSize: 18 }}>Pro</span>
            <span>₹299/mo</span>
          </div>
          <div style={{ display: "flex", gap: "10px", alignItems: "baseline" }}>
            <span style={{ color: "#D4AF57", fontSize: 18 }}>Premium</span>
            <span>₹2,799/yr</span>
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
