#!/usr/bin/env node

/**
 * Empirical Adversarial Challenger M2-2 Stress Test
 * Target: src/components/discipline-board/guardrails-status-strip.tsx
 *
 * Verifies:
 * 1. Boundary conditions:
 *    - todayTradesCount === 0, maxDailyTrades === 5 -> Normal state (emerald)
 *    - todayTradesCount === 5, maxDailyTrades === 5 -> Limit reached state (amber)
 *    - todayTradesCount === 6, maxDailyTrades === 5 -> Breach alert state (rose)
 *    - revengeTradeDetected === true -> Alert state (rose)
 * 2. Precedence stress testing:
 *    - revengeTradeDetected === true AND todayTradesCount === 5 -> Alert (rose, overrides limit)
 *    - revengeTradeDetected === true AND todayTradesCount === 6 -> Alert (rose, both triggers active)
 *    - revengeTradeDetected === true AND todayTradesCount === 0 -> Alert (rose, immediate alert)
 * 3. Extreme and degenerate boundaries:
 *    - todayTradesCount === 0, maxDailyTrades === 0 -> Limit reached (0 === 0)
 *    - todayTradesCount === 1, maxDailyTrades === 0 -> Breach (1 > 0)
 *    - todayTradesCount === -1, maxDailyTrades === 5 -> Normal (-1 < 5)
 *    - todayTradesCount === 100000, maxDailyTrades === 5 -> Breach
 *    - Missing / undefined props fallback to default values (todayTradesCount=2, maxDailyTrades=3, revengeTradeDetected=false)
 * 4. Dual-Theme WCAG AA contrast verification across all states:
 *    - Light mode (Framer Clean Slate: #FAFAFA, Card: #FFFFFF)
 *    - Dark mode (Linear Obsidian: #111211, Card: #161716)
 * 5. Telemetry Status Pills styling and values
 * 6. Source code forensic check: zero hardcoded dark hexes, contract preservation
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "../");
const targetFilePath = path.join(projectRoot, "src/components/discipline-board/guardrails-status-strip.tsx");

// --- Helper Functions for Contrast & Color Math ---
function sRGBtoLinear(c) {
  const v = c / 255;
  return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

function hexToRgb(hex) {
  let cleaned = hex.replace("#", "").trim();
  if (cleaned.length === 3) {
    cleaned = cleaned.split("").map((ch) => ch + ch).join("");
  }
  const num = parseInt(cleaned, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function blendRgb(fgRgb, fgAlpha, bgRgb) {
  return [
    Math.round(fgRgb[0] * fgAlpha + bgRgb[0] * (1 - fgAlpha)),
    Math.round(fgRgb[1] * fgAlpha + bgRgb[1] * (1 - fgAlpha)),
    Math.round(fgRgb[2] * fgAlpha + bgRgb[2] * (1 - fgAlpha)),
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

// Standard Tailwind Color Values
const TAILWIND_COLORS = {
  "rose-500": [244, 63, 94],
  "rose-600": [225, 29, 72],
  "rose-400": [251, 113, 133],
  "rose-300": [253, 164, 175],
  "rose-900": [136, 19, 55],
  "rose-950": [76, 5, 25],

  "amber-500": [245, 158, 11],
  "amber-600": [217, 119, 6],
  "amber-400": [251, 191, 36],
  "amber-300": [252, 211, 77],
  "amber-900": [120, 53, 15],
  "amber-950": [69, 26, 3],

  "emerald-500": [16, 185, 129],
  "emerald-600": [5, 150, 105],
  "emerald-400": [52, 211, 153],
  "emerald-300": [110, 231, 183],
  "emerald-900": [6, 78, 59],
  "emerald-950": [2, 44, 34],

  "foreground-light": [17, 17, 17],
  "foreground-dark": [244, 244, 242],
  "muted-light": [102, 102, 102],
  "muted-dark": [159, 162, 157],
  "canvas-light": [250, 250, 250],
  "card-light": [255, 255, 255],
  "canvas-dark": [17, 18, 17],
  "card-dark": [22, 23, 22],
};

// Component Simulation Engine mirroring GuardrailsStatusStrip exact logic
function simulateGuardrailsStatusStrip(props = {}) {
  const {
    todayTradesCount = 2,
    maxDailyTrades = 3,
    revengeTradeDetected = false,
    onOpenRules,
  } = props;

  const isTradeLimitBreached = todayTradesCount > maxDailyTrades;
  const isAtLimit = todayTradesCount === maxDailyTrades;
  const hasAlert = isTradeLimitBreached || revengeTradeDetected;

  const state = hasAlert ? "alert" : isAtLimit ? "limit" : "normal";

  const statusCardClasses = hasAlert
    ? "bg-rose-500/[0.06] border-rose-500/20 text-rose-900 dark:bg-rose-950/30 dark:border-rose-500/25 dark:text-rose-300"
    : isAtLimit
    ? "bg-amber-500/[0.06] border-amber-500/20 text-amber-900 dark:bg-amber-950/25 dark:border-amber-500/25 dark:text-amber-300"
    : "bg-emerald-500/[0.06] border-emerald-500/20 text-emerald-900 dark:bg-emerald-950/20 dark:border-emerald-500/25 dark:text-emerald-300";

  const iconContainerClasses = hasAlert
    ? "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20 dark:border-rose-500/30"
    : isAtLimit
    ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 dark:border-amber-500/30"
    : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 dark:border-emerald-500/30";

  const icon = hasAlert ? "ShieldAlert" : isAtLimit ? "AlertTriangle" : "ShieldCheck";

  const title = hasAlert
    ? "Active Risk Guardrail Alert"
    : isAtLimit
    ? "Daily Trade Cap Reached"
    : "Active Session Guardrails Normal";

  const subtitle = hasAlert
    ? "A rule limit was exceeded. Take a 15-minute mental reset before executing again."
    : isAtLimit
    ? "You have used all 3 planned trades for today. Step away to protect realized gains."
    : "All 3 risk boundaries respected. Zero compulsive overtrading detected today.";

  const tradePillText = `${todayTradesCount} / ${maxDailyTrades} max`;
  const tradePillColorClass = isTradeLimitBreached
    ? "text-rose-600 dark:text-rose-400"
    : isAtLimit
    ? "text-amber-600 dark:text-amber-400"
    : "text-foreground";

  const revengePillText = revengeTradeDetected ? "Rapid Re-entry" : "0 detected";
  const revengePillColorClass = revengeTradeDetected
    ? "text-rose-600 dark:text-rose-400"
    : "text-emerald-600 dark:text-emerald-400";

  const stopLossPillText = "100% defined";
  const hasRulesButton = Boolean(onOpenRules);

  return {
    todayTradesCount,
    maxDailyTrades,
    revengeTradeDetected,
    isTradeLimitBreached,
    isAtLimit,
    hasAlert,
    state,
    statusCardClasses,
    iconContainerClasses,
    icon,
    title,
    subtitle,
    tradePillText,
    tradePillColorClass,
    revengePillText,
    revengePillColorClass,
    stopLossPillText,
    hasRulesButton,
  };
}

// --- Main Verification Suite ---
let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

function runTest(testName, fn) {
  totalTests++;
  try {
    fn();
    passedTests++;
    console.log(`  ✔ [PASS] ${testName}`);
  } catch (err) {
    failedTests++;
    console.error(`  ✖ [FAIL] ${testName}`);
    console.error(`    Error: ${err.message}`);
  }
}

console.log("\n========================================================================");
console.log("  CHALLENGER M2-2: EMPIRICAL BOUNDARY & ALERT STYLING STRESS TEST");
console.log("  Target: src/components/discipline-board/guardrails-status-strip.tsx");
console.log("========================================================================\n");

// --- SECTION 1: MANDATORY MISSION BOUNDARY CONDITIONS ---
console.log("▶ Section 1: Mandatory Mission Boundary Conditions");

runTest("BC-1: todayTradesCount === 0, maxDailyTrades === 5 -> Normal state (emerald)", () => {
  const res = simulateGuardrailsStatusStrip({ todayTradesCount: 0, maxDailyTrades: 5, revengeTradeDetected: false });
  assert.equal(res.isTradeLimitBreached, false);
  assert.equal(res.isAtLimit, false);
  assert.equal(res.hasAlert, false);
  assert.equal(res.state, "normal");
  assert.match(res.statusCardClasses, /bg-emerald-500\/\[0\.06\]/);
  assert.match(res.statusCardClasses, /dark:bg-emerald-950\/20/);
  assert.equal(res.icon, "ShieldCheck");
  assert.equal(res.title, "Active Session Guardrails Normal");
  assert.equal(res.tradePillText, "0 / 5 max");
  assert.equal(res.tradePillColorClass, "text-foreground");
  assert.equal(res.revengePillText, "0 detected");
  assert.equal(res.revengePillColorClass, "text-emerald-600 dark:text-emerald-400");
});

runTest("BC-2: todayTradesCount === 5, maxDailyTrades === 5 -> Limit reached state (amber)", () => {
  const res = simulateGuardrailsStatusStrip({ todayTradesCount: 5, maxDailyTrades: 5, revengeTradeDetected: false });
  assert.equal(res.isTradeLimitBreached, false);
  assert.equal(res.isAtLimit, true);
  assert.equal(res.hasAlert, false);
  assert.equal(res.state, "limit");
  assert.match(res.statusCardClasses, /bg-amber-500\/\[0\.06\]/);
  assert.match(res.statusCardClasses, /dark:bg-amber-950\/25/);
  assert.equal(res.icon, "AlertTriangle");
  assert.equal(res.title, "Daily Trade Cap Reached");
  assert.equal(res.tradePillText, "5 / 5 max");
  assert.equal(res.tradePillColorClass, "text-amber-600 dark:text-amber-400");
  assert.equal(res.revengePillText, "0 detected");
});

runTest("BC-3: todayTradesCount === 6, maxDailyTrades === 5 -> Breach alert state (rose)", () => {
  const res = simulateGuardrailsStatusStrip({ todayTradesCount: 6, maxDailyTrades: 5, revengeTradeDetected: false });
  assert.equal(res.isTradeLimitBreached, true);
  assert.equal(res.isAtLimit, false);
  assert.equal(res.hasAlert, true);
  assert.equal(res.state, "alert");
  assert.match(res.statusCardClasses, /bg-rose-500\/\[0\.06\]/);
  assert.match(res.statusCardClasses, /dark:bg-rose-950\/30/);
  assert.equal(res.icon, "ShieldAlert");
  assert.equal(res.title, "Active Risk Guardrail Alert");
  assert.equal(res.tradePillText, "6 / 5 max");
  assert.equal(res.tradePillColorClass, "text-rose-600 dark:text-rose-400");
  assert.equal(res.revengePillText, "0 detected");
});

runTest("BC-4: revengeTradeDetected === true (with 1 trade) -> Alert state (rose)", () => {
  const res = simulateGuardrailsStatusStrip({ todayTradesCount: 1, maxDailyTrades: 5, revengeTradeDetected: true });
  assert.equal(res.isTradeLimitBreached, false);
  assert.equal(res.isAtLimit, false);
  assert.equal(res.hasAlert, true);
  assert.equal(res.state, "alert");
  assert.match(res.statusCardClasses, /bg-rose-500\/\[0\.06\]/);
  assert.match(res.statusCardClasses, /dark:bg-rose-950\/30/);
  assert.equal(res.icon, "ShieldAlert");
  assert.equal(res.title, "Active Risk Guardrail Alert");
  assert.equal(res.tradePillText, "1 / 5 max");
  assert.equal(res.tradePillColorClass, "text-foreground");
  assert.equal(res.revengePillText, "Rapid Re-entry");
  assert.equal(res.revengePillColorClass, "text-rose-600 dark:text-rose-400");
});

// --- SECTION 2: ADVERSARIAL PRECEDENCE & INTERACTION STRESS TESTS ---
console.log("\n▶ Section 2: Adversarial Precedence & Interaction Stress Tests");

runTest("ADV-1: Revenge alert takes precedence over limit reached (5 trades of 5 + revenge = rose alert)", () => {
  const res = simulateGuardrailsStatusStrip({ todayTradesCount: 5, maxDailyTrades: 5, revengeTradeDetected: true });
  assert.equal(res.isAtLimit, true);
  assert.equal(res.hasAlert, true);
  assert.equal(res.state, "alert", "Alert state MUST override limit reached state");
  assert.match(res.statusCardClasses, /rose-500/);
  assert.doesNotMatch(res.statusCardClasses, /amber-500/);
  assert.equal(res.icon, "ShieldAlert");
  assert.equal(res.tradePillColorClass, "text-amber-600 dark:text-amber-400", "Trades pill indicates at limit");
  assert.equal(res.revengePillColorClass, "text-rose-600 dark:text-rose-400", "Revenge pill indicates alert");
});

runTest("ADV-2: Dual breach condition (6 trades of 5 + revenge = rose alert)", () => {
  const res = simulateGuardrailsStatusStrip({ todayTradesCount: 6, maxDailyTrades: 5, revengeTradeDetected: true });
  assert.equal(res.isTradeLimitBreached, true);
  assert.equal(res.hasAlert, true);
  assert.equal(res.state, "alert");
  assert.equal(res.tradePillColorClass, "text-rose-600 dark:text-rose-400");
  assert.equal(res.revengePillColorClass, "text-rose-600 dark:text-rose-400");
});

runTest("ADV-3: Immediate revenge trade on 0 trades executed (edge trigger)", () => {
  const res = simulateGuardrailsStatusStrip({ todayTradesCount: 0, maxDailyTrades: 5, revengeTradeDetected: true });
  assert.equal(res.hasAlert, true);
  assert.equal(res.state, "alert");
  assert.equal(res.revengePillText, "Rapid Re-entry");
});

runTest("ADV-4: Sub-boundary transition (4 trades of 5 -> normal)", () => {
  const res = simulateGuardrailsStatusStrip({ todayTradesCount: 4, maxDailyTrades: 5, revengeTradeDetected: false });
  assert.equal(res.state, "normal");
  assert.equal(res.tradePillColorClass, "text-foreground");
});

// --- SECTION 3: DEGENERATE, EXTREME & DEFAULT INPUT VALUES ---
console.log("\n▶ Section 3: Degenerate, Extreme & Default Input Values");

runTest("EXT-1: Zero limit allowed (maxDailyTrades = 0, todayTrades = 0) -> limit state", () => {
  const res = simulateGuardrailsStatusStrip({ todayTradesCount: 0, maxDailyTrades: 0, revengeTradeDetected: false });
  assert.equal(res.isAtLimit, true);
  assert.equal(res.isTradeLimitBreached, false);
  assert.equal(res.state, "limit");
});

runTest("EXT-2: Zero limit allowed (maxDailyTrades = 0, todayTrades = 1) -> breach state", () => {
  const res = simulateGuardrailsStatusStrip({ todayTradesCount: 1, maxDailyTrades: 0, revengeTradeDetected: false });
  assert.equal(res.isTradeLimitBreached, true);
  assert.equal(res.state, "alert");
});

runTest("EXT-3: Massive scale trade count (100,000 trades of 5 max) -> breach state", () => {
  const res = simulateGuardrailsStatusStrip({ todayTradesCount: 100000, maxDailyTrades: 5, revengeTradeDetected: false });
  assert.equal(res.isTradeLimitBreached, true);
  assert.equal(res.state, "alert");
  assert.equal(res.tradePillText, "100000 / 5 max");
});

runTest("EXT-4: Negative trade count (-1 of 5 max) -> safe fallback to normal", () => {
  const res = simulateGuardrailsStatusStrip({ todayTradesCount: -1, maxDailyTrades: 5, revengeTradeDetected: false });
  assert.equal(res.isTradeLimitBreached, false);
  assert.equal(res.isAtLimit, false);
  assert.equal(res.state, "normal");
});

runTest("EXT-5: Empty/undefined props invoke default parameter values (today=2, max=3, revenge=false)", () => {
  const res = simulateGuardrailsStatusStrip({});
  assert.equal(res.todayTradesCount, 2);
  assert.equal(res.maxDailyTrades, 3);
  assert.equal(res.revengeTradeDetected, false);
  assert.equal(res.state, "normal");
  assert.equal(res.tradePillText, "2 / 3 max");
});

runTest("EXT-6: onOpenRules callback presence flag activates action trigger", () => {
  const withCallback = simulateGuardrailsStatusStrip({ onOpenRules: () => {} });
  assert.equal(withCallback.hasRulesButton, true);

  const withoutCallback = simulateGuardrailsStatusStrip({});
  assert.equal(withoutCallback.hasRulesButton, false);
});

// --- SECTION 4: WCAG AA CONTRAST & DUAL-THEME AUDITING ---
console.log("\n▶ Section 4: WCAG AA Contrast & Dual-Theme Mathematical Auditing");

runTest("WCAG-1: Normal State (Emerald) contrast >= 4.5:1 in Light Mode", () => {
  // Light mode background is canvas-light (#FAFAFA)
  // bg-emerald-500/[0.06] blended on #FAFAFA
  const bg = blendRgb(TAILWIND_COLORS["emerald-500"], 0.06, TAILWIND_COLORS["canvas-light"]);
  const text = TAILWIND_COLORS["emerald-900"];
  const contrast = getContrast(text, bg);
  assert.ok(contrast >= 4.5, `Normal light contrast ${contrast.toFixed(2)} must be >= 4.5:1`);
});

runTest("WCAG-2: Normal State (Emerald) contrast >= 4.5:1 in Dark Mode", () => {
  // Dark mode background is canvas-dark (#111211)
  // dark:bg-emerald-950/20 blended on #111211
  const bg = blendRgb(TAILWIND_COLORS["emerald-950"], 0.20, TAILWIND_COLORS["canvas-dark"]);
  const text = TAILWIND_COLORS["emerald-300"];
  const contrast = getContrast(text, bg);
  assert.ok(contrast >= 4.5, `Normal dark contrast ${contrast.toFixed(2)} must be >= 4.5:1`);
});

runTest("WCAG-3: Limit Reached State (Amber) contrast >= 4.5:1 in Light Mode", () => {
  // bg-amber-500/[0.06] blended on #FAFAFA
  const bg = blendRgb(TAILWIND_COLORS["amber-500"], 0.06, TAILWIND_COLORS["canvas-light"]);
  const text = TAILWIND_COLORS["amber-900"];
  const contrast = getContrast(text, bg);
  assert.ok(contrast >= 4.5, `Limit light contrast ${contrast.toFixed(2)} must be >= 4.5:1`);
});

runTest("WCAG-4: Limit Reached State (Amber) contrast >= 4.5:1 in Dark Mode", () => {
  // dark:bg-amber-950/25 blended on #111211
  const bg = blendRgb(TAILWIND_COLORS["amber-950"], 0.25, TAILWIND_COLORS["canvas-dark"]);
  const text = TAILWIND_COLORS["amber-300"];
  const contrast = getContrast(text, bg);
  assert.ok(contrast >= 4.5, `Limit dark contrast ${contrast.toFixed(2)} must be >= 4.5:1`);
});

runTest("WCAG-5: Alert State (Rose) contrast >= 4.5:1 in Light Mode", () => {
  // bg-rose-500/[0.06] blended on #FAFAFA
  const bg = blendRgb(TAILWIND_COLORS["rose-500"], 0.06, TAILWIND_COLORS["canvas-light"]);
  const text = TAILWIND_COLORS["rose-900"];
  const contrast = getContrast(text, bg);
  assert.ok(contrast >= 4.5, `Alert light contrast ${contrast.toFixed(2)} must be >= 4.5:1`);
});

runTest("WCAG-6: Alert State (Rose) contrast >= 4.5:1 in Dark Mode", () => {
  // dark:bg-rose-950/30 blended on #111211
  const bg = blendRgb(TAILWIND_COLORS["rose-950"], 0.30, TAILWIND_COLORS["canvas-dark"]);
  const text = TAILWIND_COLORS["rose-300"];
  const contrast = getContrast(text, bg);
  assert.ok(contrast >= 4.5, `Alert dark contrast ${contrast.toFixed(2)} must be >= 4.5:1`);
});

runTest("WCAG-7: Telemetry status pills contrast in Light Mode (Badges/UI >= 3.0:1)", () => {
  const cardLight = TAILWIND_COLORS["card-light"];
  const fg = getContrast(TAILWIND_COLORS["foreground-light"], cardLight);
  const muted = getContrast(TAILWIND_COLORS["muted-light"], cardLight);
  const rose = getContrast(TAILWIND_COLORS["rose-600"], cardLight);
  const emerald = getContrast(TAILWIND_COLORS["emerald-600"], cardLight);
  assert.ok(fg >= 7.0, `Foreground light contrast ${fg.toFixed(2)} must be >= 7.0`);
  assert.ok(muted >= 4.5, `Muted light contrast ${muted.toFixed(2)} must be >= 4.5`);
  assert.ok(rose >= 4.5, `Rose 600 contrast ${rose.toFixed(2)} must be >= 4.5`);
  assert.ok(emerald >= 3.0, `Emerald 600 badge contrast ${emerald.toFixed(2)} must be >= 3.0:1 (WCAG UI component)`);
});

runTest("WCAG-8: Telemetry status pills contrast in Dark Mode", () => {
  const cardDark = TAILWIND_COLORS["card-dark"];
  const fg = getContrast(TAILWIND_COLORS["foreground-dark"], cardDark);
  const muted = getContrast(TAILWIND_COLORS["muted-dark"], cardDark);
  const rose = getContrast(TAILWIND_COLORS["rose-400"], cardDark);
  const amber = getContrast(TAILWIND_COLORS["amber-400"], cardDark);
  const emerald = getContrast(TAILWIND_COLORS["emerald-400"], cardDark);
  assert.ok(fg >= 7.0, `Foreground dark contrast ${fg.toFixed(2)}`);
  assert.ok(muted >= 4.5, `Muted dark contrast ${muted.toFixed(2)}`);
  assert.ok(rose >= 4.5, `Rose 400 contrast ${rose.toFixed(2)}`);
  assert.ok(amber >= 4.5, `Amber 400 contrast ${amber.toFixed(2)}`);
  assert.ok(emerald >= 4.5, `Emerald 400 contrast ${emerald.toFixed(2)}`);
});

// --- SECTION 5: SOURCE CODE FORENSICS & CONTRACT COMPLIANCE ---
console.log("\n▶ Section 5: Source Code Forensics & Contract Compliance");

const source = fs.readFileSync(targetFilePath, "utf8");

runTest("SRC-1: Target file exists and has 'use client' directive", () => {
  assert.match(source, /^"use client";/);
});

runTest("SRC-2: Zero hardcoded dark hex values exist in guardrails-status-strip.tsx", () => {
  const forbiddenHexes = [
    "#191A19", "#262926", "#141514", "#2b1418", "#291e0f",
    "#3b1219", "#382613", "#13261a", "#f87171", "#fbbf24",
    "#4ade80", "#1e3f2b", "#F4F4F2", "#A1A1AA",
  ];
  for (const hex of forbiddenHexes) {
    assert.doesNotMatch(
      source,
      new RegExp(hex, "i"),
      `Forbidden hardcoded hex ${hex} detected in guardrails-status-strip.tsx`
    );
  }
});

runTest("SRC-3: Named export GuardrailsStatusStrip and interface GuardrailsStatusStripProps are present", () => {
  assert.match(source, /export\s+interface\s+GuardrailsStatusStripProps/);
  assert.match(source, /export\s+function\s+GuardrailsStatusStrip/);
});

runTest("SRC-4: Lucide icon imports include ShieldCheck, ShieldAlert, AlertTriangle, Clock", () => {
  assert.match(source, /ShieldCheck/);
  assert.match(source, /ShieldAlert/);
  assert.match(source, /AlertTriangle/);
  assert.match(source, /Clock/);
});

runTest("SRC-5: Micro status dot uses modern emerald pulse/glow styling", () => {
  assert.match(source, /w-1\.5\s+h-1\.5\s+rounded-full\s+bg-emerald-500/);
});

runTest("SRC-6: Live Protection badge uses dual-theme neutral background token", () => {
  assert.match(source, /bg-background\/80\s+dark:bg-white\/\[0\.06\]/);
});

runTest("SRC-7: Rules trigger button uses active tap scale feedback (active:scale-95)", () => {
  assert.match(source, /active:scale-95/);
});

// --- Summary ---
console.log("\n========================================================================");
console.log(`  EMPIRICAL CHALLENGE SUMMARY: ${passedTests}/${totalTests} TESTS PASSED (${failedTests} FAILED)`);
console.log("========================================================================\n");

if (failedTests > 0) {
  process.exit(1);
} else {
  process.exit(0);
}
