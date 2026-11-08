import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "../");

// WCAG relative luminance calculation
function sRGBtoLinear(c) {
  const v = c / 255;
  return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

function hexToRgb(hex) {
  let cleaned = hex.replace("#", "").trim();
  if (cleaned.length === 3) {
    cleaned = cleaned.split("").map(ch => ch + ch).join("");
  }
  const num = parseInt(cleaned, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function parseRgba(str) {
  const m = str.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
  if (m) {
    return [parseInt(m[1], 10), parseInt(m[2], 10), parseInt(m[3], 10), m[4] !== undefined ? parseFloat(m[4]) : 1.0];
  }
  return null;
}

// Alpha blend on top of background: result = fg * alpha + bg * (1 - alpha)
function blendRgb(fgRgb, fgAlpha, bgRgb) {
  return [
    Math.round(fgRgb[0] * fgAlpha + bgRgb[0] * (1 - fgAlpha)),
    Math.round(fgRgb[1] * fgAlpha + bgRgb[1] * (1 - fgAlpha)),
    Math.round(fgRgb[2] * fgAlpha + bgRgb[2] * (1 - fgAlpha))
  ];
}

function getLuminance(rgb) {
  const R = sRGBtoLinear(rgb[0]);
  const G = sRGBtoLinear(rgb[1]);
  const B = sRGBtoLinear(rgb[2]);
  return 0.2126 * R + 0.7152 * G + 0.0722 * B;
}

function getContrast(rgb1, rgb2) {
  const l1 = getLuminance(rgb1);
  const l2 = getLuminance(rgb2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

// Known color palette values
const PALETTE = {
  light: {
    background: [250, 250, 250],      // #FAFAFA
    card: [255, 255, 255],            // #FFFFFF
    secondary: [245, 245, 245],       // #F5F5F5
    secondaryInset: [243, 243, 245],  // #F3F3F5
    foreground: [17, 17, 17],         // #111111
    mutedForeground: [102, 102, 102], // #666666
    border: [0, 0, 0, 0.08],
  },
  dark: {
    background: [17, 18, 17],         // #111211
    card: [25, 26, 25],               // #191A19
    secondary: [33, 35, 33],          // #212321
    secondaryInset: [20, 21, 20],     // #141514
    foreground: [244, 244, 242],      // #F4F4F2
    mutedForeground: [159, 162, 157], // #9FA29D
    border: [38, 41, 38],             // #262926
  }
};

const clientFile = path.join(projectRoot, "src/components/discipline-board/discipline-board-client.tsx");
const pageFile = path.join(projectRoot, "src/app/dashboard/discipline-board/page.tsx");
const clientSrc = fs.readFileSync(clientFile, "utf-8");
const pageSrc = fs.readFileSync(pageFile, "utf-8");

console.log("================================================================================");
console.log("  CHALLENGER M1-2: EMPIRICAL ADVERSARIAL STRESS HARNESS");
console.log("================================================================================\n");

let failureCount = 0;
function test(desc, fn) {
  try {
    fn();
    console.log(`  [PASS] ${desc}`);
  } catch (err) {
    failureCount++;
    console.error(`  [FAIL] ${desc}\n         Error: ${err.message}`);
  }
}

// -----------------------------------------------------------------------------
// 1. WCAG AA Contrast Stress Tests
// -----------------------------------------------------------------------------
console.log("→ Section 1: Contrast Matrix & Typography Legibility");

test("Light Mode: text-foreground (#111111) on card (#FFFFFF) >= 7.0:1 (AAA)", () => {
  const cr = getContrast(PALETTE.light.foreground, PALETTE.light.card);
  if (cr < 7.0) throw new Error(`Expected >= 7.0, got ${cr.toFixed(2)}`);
});

test("Light Mode: text-foreground (#111111) on canvas (#FAFAFA) >= 7.0:1 (AAA)", () => {
  const cr = getContrast(PALETTE.light.foreground, PALETTE.light.background);
  if (cr < 7.0) throw new Error(`Expected >= 7.0, got ${cr.toFixed(2)}`);
});

test("Light Mode: text-muted-foreground (#666666) on card (#FFFFFF) >= 4.5:1 (AA)", () => {
  const cr = getContrast(PALETTE.light.mutedForeground, PALETTE.light.card);
  if (cr < 4.5) throw new Error(`Expected >= 4.5, got ${cr.toFixed(2)}`);
});

test("Light Mode: text-muted-foreground (#666666) on canvas (#FAFAFA) >= 4.5:1 (AA)", () => {
  const cr = getContrast(PALETTE.light.mutedForeground, PALETTE.light.background);
  if (cr < 4.5) throw new Error(`Expected >= 4.5, got ${cr.toFixed(2)}`);
});

test("Dark Mode: text-foreground (#F4F4F2) on card (#191A19) >= 7.0:1 (AAA)", () => {
  const cr = getContrast(PALETTE.dark.foreground, PALETTE.dark.card);
  if (cr < 7.0) throw new Error(`Expected >= 7.0, got ${cr.toFixed(2)}`);
});

test("Dark Mode: text-foreground (#F4F4F2) on canvas (#111211) >= 7.0:1 (AAA)", () => {
  const cr = getContrast(PALETTE.dark.foreground, PALETTE.dark.background);
  if (cr < 7.0) throw new Error(`Expected >= 7.0, got ${cr.toFixed(2)}`);
});

test("Dark Mode: text-muted-foreground (#9FA29D) on card (#191A19) >= 4.5:1 (AA)", () => {
  const cr = getContrast(PALETTE.dark.mutedForeground, PALETTE.dark.card);
  if (cr < 4.5) throw new Error(`Expected >= 4.5, got ${cr.toFixed(2)}`);
});

test("Dark Mode: text-muted-foreground (#9FA29D) on canvas (#111211) >= 4.5:1 (AA)", () => {
  const cr = getContrast(PALETTE.dark.mutedForeground, PALETTE.dark.background);
  if (cr < 4.5) throw new Error(`Expected >= 4.5, got ${cr.toFixed(2)}`);
});

test("Action buttons: text-background on bg-foreground inverts cleanly in both modes", () => {
  // In light: text #FAFAFA on bg #111111 => ratio ~ 16.5:1
  const lightBtnRatio = getContrast(PALETTE.light.background, PALETTE.light.foreground);
  if (lightBtnRatio < 7.0) throw new Error(`Light button contrast too low: ${lightBtnRatio.toFixed(2)}`);
  
  // In dark: text #111211 on bg #F4F4F2 => ratio ~ 16.5:1
  const darkBtnRatio = getContrast(PALETTE.dark.background, PALETTE.dark.foreground);
  if (darkBtnRatio < 7.0) throw new Error(`Dark button contrast too low: ${darkBtnRatio.toFixed(2)}`);
});

// -----------------------------------------------------------------------------
// 2. Heatmap Cells Luminance Balance in Light and Dark Modes
// -----------------------------------------------------------------------------
console.log("\n→ Section 2: Heatmap 5-Threshold Luminance Balance");

const HEATMAP_THRESHOLDS = [
  { label: "<50 (Rose)", lightText: [159, 18, 57], lightBg: [255, 228, 230], darkText: [253, 164, 175], darkBg: [76, 5, 25] },
  { label: "50-59 (Orange)", lightText: [154, 52, 18], lightBg: [255, 237, 213], darkText: [253, 186, 116], darkBg: [67, 20, 7] },
  { label: "60-69 (Amber)", lightText: [146, 64, 14], lightBg: [254, 243, 199], darkText: [252, 211, 77], darkBg: [69, 26, 3] },
  { label: "70-84 (Emerald)", lightText: [6, 95, 70], lightBg: [209, 250, 229], darkText: [110, 231, 183], darkBg: [2, 44, 34] },
  { label: ">=85 (Emerald Hero)", lightText: [6, 78, 59], lightBg: [167, 243, 208], darkText: [167, 243, 208], darkBg: [6, 78, 59] },
];

HEATMAP_THRESHOLDS.forEach((t) => {
  test(`Heatmap ${t.label} text passes WCAG AA (>= 4.5:1) in Light Mode`, () => {
    const cr = getContrast(t.lightText, t.lightBg);
    if (cr < 4.5) throw new Error(`Light ratio ${cr.toFixed(2)} is below 4.5`);
  });
  test(`Heatmap ${t.label} text passes WCAG AA (>= 4.5:1) in Dark Mode`, () => {
    const cr = getContrast(t.darkText, t.darkBg);
    if (cr < 4.5) throw new Error(`Dark ratio ${cr.toFixed(2)} is below 4.5`);
  });
});

// -----------------------------------------------------------------------------
// 3. Border Visibility & Visual Boundary Audit
// -----------------------------------------------------------------------------
console.log("\n→ Section 3: Border Visibility & Visual Boundary Hierarchy");

test("Page container does NOT have hardcoded dark canvas (#0c0d0c or #111211)", () => {
  const rootDivMatch = clientSrc.match(/<div className="min-h-screen ([^"]+)"/);
  if (!rootDivMatch) throw new Error("Root div not found in discipline-board-client");
  const cls = rootDivMatch[1];
  if (cls.includes("#0c0d0c") || cls.includes("bg-[#111211]")) {
    throw new Error(`Root div contains hardcoded dark background: ${cls}`);
  }
  if (!cls.includes("bg-background") || !cls.includes("text-foreground")) {
    throw new Error(`Root div missing semantic tokens: ${cls}`);
  }
});

test("Page.tsx route wrapper enforces semantic theme canvas", () => {
  if (!pageSrc.includes("bg-background text-foreground")) {
    throw new Error("Page wrapper missing bg-background text-foreground");
  }
});

test("Every card container has explicit border-border or border definition", () => {
  const lines = clientSrc.split("\n");
  const cardLines = lines.filter(l => l.includes("rounded-2xl") && l.includes("<div"));
  if (cardLines.length === 0) throw new Error("No rounded-2xl card divs found");
  cardLines.forEach((l, idx) => {
    // Exclude inner avatar containers (e.g. w-12 h-12)
    if (l.includes("w-12 h-12")) return;
    if (!l.includes("border") && !l.includes("border-border")) {
      throw new Error(`Card missing border definition on line: ${l.trim()}`);
    }
  });
  console.log(`         (Verified ${cardLines.length} card container definitions)`);
});

// -----------------------------------------------------------------------------
// 4. Motion Mechanics & Framer Motion Calibrations
// -----------------------------------------------------------------------------
console.log("\n→ Section 4: Motion Mechanics & Spring Physics Stress Test");

test("Magnetic switchers use canonical Framer Motion spring physics { type: 'spring', stiffness: 450, damping: 32 }", () => {
  const springMatches = clientSrc.match(/stiffness:\s*450,\s*damping:\s*32/g) || [];
  if (springMatches.length < 3) {
    throw new Error(`Expected at least 3 spring physics declarations with 450/32, found ${springMatches.length}`);
  }
});

test("Magnetic switchers have distinct layoutId values to prevent animation collisions", () => {
  const layoutIdMatches = clientSrc.match(/layoutId=["']([^"']+)["']/g) || [];
  const ids = layoutIdMatches.map(m => m.replace(/layoutId=["']|["']/g, ""));
  const uniqueIds = new Set(ids);
  if (ids.length !== uniqueIds.size) {
    throw new Error(`Duplicate layoutIds detected: ${ids.join(", ")}`);
  }
  if (!uniqueIds.has("discipline-timeframe-magnetic-pill")) throw new Error("Missing timeframe layoutId");
  if (!uniqueIds.has("discipline-maintab-magnetic-pill")) throw new Error("Missing maintab layoutId");
});

test("Interactive elements use subtle active tap feedback (active:scale-95 or whileTap)", () => {
  const hasActiveScale = clientSrc.includes("active:scale-95") || clientSrc.includes("whileTap");
  if (!hasActiveScale) {
    throw new Error("Missing active:scale-95 or whileTap tap feedback on interactive controls");
  }
});

test("Micro-interaction hover transitions use bounded durations (<= 300ms) to avoid sluggishness", () => {
  const longDurations = clientSrc.match(/duration-(500|700|1000)/g) || [];
  // Allow entrance animations (duration-700), but card hovers should be duration-150 / duration-200 / duration-300
  const hoverDurationRegex = /hover:[^\s"'>]*duration-(500|700|1000)/g;
  const sluggishHover = clientSrc.match(hoverDurationRegex);
  if (sluggishHover) {
    throw new Error(`Sluggish hover duration detected: ${sluggishHover.join(", ")}`);
  }
});

// -----------------------------------------------------------------------------
// 5. Visual Clipping & Responsive Overflow Stress
// -----------------------------------------------------------------------------
console.log("\n→ Section 5: Layout Overflow & Visual Clipping Auditing");

test("Audit all overflow-hidden usages for risk of clipping dynamic user text", () => {
  const lines = clientSrc.split("\n");
  lines.forEach((line, idx) => {
    if (line.includes("overflow-hidden")) {
      // Allowed for progress bars, dials, magnetic pill bounds, badges, avatar containers, expanding drawers
      const isAcceptable = 
        line.includes("rounded-full") || // progress bar or pill
        line.includes("group") ||        // card ambient hover bounds
        line.includes("h-1.5") ||        // bar
        line.includes("h-2") ||          // bar
        line.includes("relative") ||     // bounded container
        line.includes("table") ||        // table container
        line.includes("rounded-2xl") ||  // card
        line.includes("rounded-xl") ||   // button or subcontainer
        line.includes("rounded-lg") ||   // avatar / thumbnail
        line.includes("motion.div") ||   // expanding accordion drawer
        line.includes("overflow-hidden pt-3"); // trade inspector drawer
      if (!isAcceptable) {
        throw new Error(`Suspicious overflow-hidden on line ${idx + 1}: ${line.trim()}`);
      }
    }
  });
});

test("Master tabs provide mobile horizontal carousel / dropdown to avoid clipping on narrow screens (< 640px)", () => {
  if (!clientSrc.includes("MobileCarousel") && !clientSrc.includes("overflow-x-auto")) {
    throw new Error("Mobile tabs missing horizontal scrolling or carousel adaptation");
  }
});

test("Timeframe selector provides MobileDropdown (< sm) to prevent header wrapping collision", () => {
  if (!clientSrc.includes("MobileDropdown")) {
    throw new Error("Timeframe selector missing MobileDropdown on narrow screens");
  }
});

test("Tape trade items provide scrollable horizontal rail with touch support", () => {
  if (!clientSrc.includes("overflow-x-auto")) {
    throw new Error("Discipline tape container missing overflow-x-auto for 40-trade bars");
  }
});

// -----------------------------------------------------------------------------
// 6. Feature Integrity & State Contracts
// -----------------------------------------------------------------------------
console.log("\n→ Section 6: State Preservation & Interface Contracts");

const REQUIRED_STATE_HOOKS = [
  "activeTab",
  "timeframe",
  "activeAccountId",
  "currency",
  "selectedWeek",
  "leaderboardMode",
  "verdictFilter",
  "activePatternId",
  "selectedTapeTrade",
  "pledgeChecked",
  "pledgeStreak"
];

REQUIRED_STATE_HOOKS.forEach(hook => {
  test(`State hook '${hook}' is preserved in discipline-board-client`, () => {
    const regex = new RegExp(`const\\s*\\[\\s*${hook}\\s*,\\s*set[a-zA-Z0-9_]+\\s*\\]\\s*=\\s*useState`);
    if (!regex.test(clientSrc)) {
      throw new Error(`useState hook for '${hook}' not found or renamed`);
    }
  });
});

const REQUIRED_WINDOW_EVENTS = ["accountChanged", "currencyChanged"];
REQUIRED_WINDOW_EVENTS.forEach(ev => {
  test(`Window event '${ev}' listener is preserved`, () => {
    if (!clientSrc.includes(`addEventListener("${ev}"`) && !clientSrc.includes(`addEventListener('${ev}'`)) {
      throw new Error(`Missing addEventListener for ${ev}`);
    }
  });
});

const REQUIRED_SUBCOMPONENTS = [
  "UnifiedDisciplineHero",
  "GuardrailsStatusStrip",
  "TradingPsychologyTracker",
  "RuleViolationTracker",
  "TradingChecklist",
  "RiskCalculatorInline",
  "DisciplineReportsExport"
];

REQUIRED_SUBCOMPONENTS.forEach(comp => {
  test(`Sub-component '${comp}' is imported and instantiated`, () => {
    if (!clientSrc.includes(`import { ${comp} }`) && !clientSrc.includes(`import {${comp}}`)) {
      throw new Error(`Component ${comp} import missing`);
    }
    if (!clientSrc.includes(`<${comp}`)) {
      throw new Error(`Component <${comp} JSX instantiation missing`);
    }
  });
});

console.log("\n================================================================================");
if (failureCount === 0) {
  console.log("  ALL ADVERSARIAL STRESS TESTS PASSED EMPIRICALLY (Zero Defects Found)");
} else {
  console.log(`  ADVERSARIAL STRESS TESTS FAILED: ${failureCount} Defect(s) Identified`);
}
console.log("================================================================================\n");

process.exit(failureCount === 0 ? 0 : 1);
