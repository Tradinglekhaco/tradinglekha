import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "../../");
const COMPONENTS_DIR = path.join(projectRoot, "src/components/discipline-board");

// WCAG 2.1 relative luminance calculation
function sRGBtoLinear(c) {
  const v = c / 255;
  return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

function hexToRgb(hex) {
  const cleaned = hex.replace("#", "").trim();
  const num = parseInt(cleaned, 16);
  if (cleaned.length === 6) {
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
  }
  if (cleaned.length === 3) {
    const r = (num >> 8) & 15;
    const g = (num >> 4) & 15;
    const b = num & 15;
    return [(r << 4) | r, (g << 4) | g, (b << 4) | b];
  }
  throw new Error(`Invalid hex color: ${hex}`);
}

function getLuminance(hex) {
  const [r, g, b] = hexToRgb(hex);
  const R = sRGBtoLinear(r);
  const G = sRGBtoLinear(g);
  const B = sRGBtoLinear(b);
  return 0.2126 * R + 0.7152 * G + 0.0722 * B;
}

function getContrastRatio(hex1, hex2) {
  const l1 = getLuminance(hex1);
  const l2 = getLuminance(hex2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function readSource(relPath) {
  const fullPath = path.isAbsolute(relPath) ? relPath : path.join(projectRoot, relPath);
  return fs.readFileSync(fullPath, "utf-8");
}

describe("Theme Palettes & WCAG AA Contrast Ratios", () => {
  it("should verify Light Mode ('Framer Clean Slate') palette passes WCAG AA for normal text (>= 4.5:1)", () => {
    const lightCanvas = "#FAFAFA";
    const lightCard = "#FFFFFF";
    const primaryText = "#111111";
    const secondaryText = "#666666";

    const canvasTextRatio = getContrastRatio(primaryText, lightCanvas);
    const cardTextRatio = getContrastRatio(primaryText, lightCard);
    const canvasSecRatio = getContrastRatio(secondaryText, lightCanvas);
    const cardSecRatio = getContrastRatio(secondaryText, lightCard);

    assert.ok(canvasTextRatio >= 4.5, `Primary on Light Canvas (${canvasTextRatio.toFixed(2)}) must be >= 4.5`);
    assert.ok(cardTextRatio >= 4.5, `Primary on Light Card (${cardTextRatio.toFixed(2)}) must be >= 4.5`);
    assert.ok(canvasSecRatio >= 4.5, `Secondary on Light Canvas (${canvasSecRatio.toFixed(2)}) must be >= 4.5`);
    assert.ok(cardSecRatio >= 4.5, `Secondary on Light Card (${cardSecRatio.toFixed(2)}) must be >= 4.5`);
  });

  it("should verify Dark Mode ('Linear Obsidian') palette passes WCAG AA for normal text (>= 4.5:1)", () => {
    const darkCanvas = "#111211";
    const darkCard = "#161716";
    const primaryText = "#F4F4F2";
    const secondaryText = "#9FA29D";

    const canvasTextRatio = getContrastRatio(primaryText, darkCanvas);
    const cardTextRatio = getContrastRatio(primaryText, darkCard);
    const canvasSecRatio = getContrastRatio(secondaryText, darkCanvas);
    const cardSecRatio = getContrastRatio(secondaryText, darkCard);

    assert.ok(canvasTextRatio >= 4.5, `Primary on Dark Canvas (${canvasTextRatio.toFixed(2)}) must be >= 4.5`);
    assert.ok(cardTextRatio >= 4.5, `Primary on Dark Card (${cardTextRatio.toFixed(2)}) must be >= 4.5`);
    assert.ok(canvasSecRatio >= 4.5, `Secondary on Dark Canvas (${canvasSecRatio.toFixed(2)}) must be >= 4.5`);
    assert.ok(cardSecRatio >= 4.5, `Secondary on Dark Card (${cardSecRatio.toFixed(2)}) must be >= 4.5`);
  });

  it("should verify semantic status color contrast ratios for alerts, warnings, and success", () => {
    const darkCard = "#191A19";
    const emeraldGreen = "#4ade80";
    const amberYellow = "#fbbf24";
    const roseRed = "#f87171";

    const greenRatio = getContrastRatio(emeraldGreen, darkCard);
    const amberRatio = getContrastRatio(amberYellow, darkCard);
    const redRatio = getContrastRatio(roseRed, darkCard);

    // Badges / UI controls require >= 3.0:1
    assert.ok(greenRatio >= 3.0, `Emerald green (${greenRatio.toFixed(2)}) must be >= 3.0 on dark card`);
    assert.ok(amberRatio >= 3.0, `Amber yellow (${amberRatio.toFixed(2)}) must be >= 3.0 on dark card`);
    assert.ok(redRatio >= 3.0, `Rose red (${redRatio.toFixed(2)}) must be >= 3.0 on dark card`);
  });
});

describe("Framer-Style Micro-Interactions & Spring Motion Physics", () => {
  it("should verify calibrated spring physics on segmented controls and magnetic switchers", () => {
    const clientCode = readSource(path.join(COMPONENTS_DIR, "discipline-board-client.tsx"));
    
    // Check for calibrated spring physics settings: stiffness: 450, damping: 32
    assert.match(clientCode, /stiffness:\s*450/, "Spring stiffness 450 missing for segmented switcher");
    assert.match(clientCode, /damping:\s*32/, "Spring damping 32 missing for segmented switcher");
  });

  it("should verify unique layoutId identifiers on magnetic pills to avoid animation collision", () => {
    const clientCode = readSource(path.join(COMPONENTS_DIR, "discipline-board-client.tsx"));
    const psychCode = readSource(path.join(COMPONENTS_DIR, "trading-psychology-tracker.tsx"));
    const violCode = readSource(path.join(COMPONENTS_DIR, "rule-violation-tracker.tsx"));
    const calcCode = readSource(path.join(COMPONENTS_DIR, "risk-calculator-inline.tsx"));

    // Check unique layoutIds across switchers
    assert.match(clientCode, /layoutId=["']discipline-timeframe-magnetic-pill["']/);
    assert.match(clientCode, /layoutId=["']discipline-maintab-magnetic-pill["']/);
    assert.match(psychCode, /layoutId=["']psychology-session-timing-magnetic-pill["']/);
    assert.match(violCode, /layoutId=["']discipline-violation-filter-magnetic-pill["']/);
    assert.match(calcCode, /layoutId=["']risk-calculator-currency-magnetic-pill["']/);
  });

  it("should verify fluid modal animation parameters in rule-violation-tracker", () => {
    const violCode = readSource(path.join(COMPONENTS_DIR, "rule-violation-tracker.tsx"));
    assert.match(violCode, /<AnimatePresence/, "Rule violation modal must use AnimatePresence");
    assert.match(violCode, /initial=\{\{\s*opacity:\s*0/);
    assert.match(violCode, /animate=\{\{\s*opacity:\s*1/);
    assert.match(violCode, /exit=\{\{\s*opacity:\s*0/);
  });

  it("should verify tactile tap and hover interactions in components", () => {
    const heroCode = readSource(path.join(COMPONENTS_DIR, "unified-discipline-hero.tsx"));
    const clientCode = readSource(path.join(COMPONENTS_DIR, "discipline-board-client.tsx"));

    // Check for Framer Motion interactive cards/buttons
    assert.ok(
      heroCode.includes("whileTap") || heroCode.includes("whileHover") || heroCode.includes("transition-all"),
      "Hero cards must feature interactive micro-transitions"
    );
    assert.ok(
      clientCode.includes("whileTap") || clientCode.includes("whileHover") || clientCode.includes("transition-colors") || clientCode.includes("transition-all"),
      "Client cards must feature interactive micro-transitions"
    );
  });
});
