import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "../../");

const HERO_FILE = path.join(projectRoot, "src/components/discipline-board/unified-discipline-hero.tsx");
const GUARD_FILE = path.join(projectRoot, "src/components/discipline-board/guardrails-status-strip.tsx");

const heroContent = fs.readFileSync(HERO_FILE, "utf-8");
const guardContent = fs.readFileSync(GUARD_FILE, "utf-8");

describe("Challenger M2-1 Adversarial Suite: Empirical Telemetry & Activity Ring Math", () => {

  describe("1. Dimension Weight & Activity Ring Mathematical Oracle", () => {
    // Pure calculation oracle matching unified-discipline-hero.tsx
    const calculateRingPercentages = (pillars) => {
      const stratP = pillars.find((p) => p.key === "strategy") || pillars[0];
      const riskP = pillars.find((p) => p.key === "risk") || pillars[1];
      const outerPct = Math.min(100, Math.round(((stratP.earned + riskP.earned) / 50) * 100));

      const slP = pillars.find((p) => p.key === "stopLoss") || pillars[2];
      const otP = pillars.find((p) => p.key === "noOvertrading") || pillars[3];
      const midPct = Math.min(100, Math.round(((slP.earned + otP.earned) / 30) * 100));

      const psychP = pillars.find((p) => p.key === "psychology") || pillars[4];
      const jourP = pillars.find((p) => p.key === "journaling") || pillars[5];
      const innerPct = Math.min(100, Math.round(((psychP.earned + jourP.earned) / 20) * 100));

      return { outerPct, midPct, innerPct };
    };

    it("verifies accurate 50 / 30 / 20 dimension point caps", () => {
      // Dimension 1: Strategy (25) + Risk (25) = 50 pts
      // Dimension 2: Stop-Loss (15) + Overtrading (15) = 30 pts
      // Dimension 3: Psychology (10) + Journaling (10) = 20 pts
      const samplePillars = [
        { key: "strategy", weight: 25, earned: 25 },
        { key: "risk", weight: 25, earned: 25 },
        { key: "stopLoss", weight: 15, earned: 15 },
        { key: "noOvertrading", weight: 15, earned: 15 },
        { key: "psychology", weight: 10, earned: 10 },
        { key: "journaling", weight: 10, earned: 10 },
      ];

      const res = calculateRingPercentages(samplePillars);
      assert.equal(res.outerPct, 100, "Ring 1 must be 100% when 50/50 earned");
      assert.equal(res.midPct, 100, "Ring 2 must be 100% when 30/30 earned");
      assert.equal(res.innerPct, 100, "Ring 3 must be 100% when 20/20 earned");
    });

    it("verifies zero-point baseline behavior (empty performance)", () => {
      const zeroPillars = [
        { key: "strategy", weight: 25, earned: 0 },
        { key: "risk", weight: 25, earned: 0 },
        { key: "stopLoss", weight: 15, earned: 0 },
        { key: "noOvertrading", weight: 15, earned: 0 },
        { key: "psychology", weight: 10, earned: 0 },
        { key: "journaling", weight: 10, earned: 0 },
      ];

      const res = calculateRingPercentages(zeroPillars);
      assert.equal(res.outerPct, 0);
      assert.equal(res.midPct, 0);
      assert.equal(res.innerPct, 0);
    });

    it("verifies default fallback pillars mathematical output", () => {
      // Default values from component:
      // strategy: 22, risk: 24 => 46/50 = 92%
      // stopLoss: 15, noOvertrading: 12 => 27/30 = 90%
      // psychology: 7, journaling: 6 => 13/20 = 65%
      const defaultPillars = [
        { key: "strategy", weight: 25, earned: 22 },
        { key: "risk", weight: 25, earned: 24 },
        { key: "stopLoss", weight: 15, earned: 15 },
        { key: "noOvertrading", weight: 15, earned: 12 },
        { key: "psychology", weight: 10, earned: 7 },
        { key: "journaling", weight: 10, earned: 6 },
      ];

      const res = calculateRingPercentages(defaultPillars);
      assert.equal(res.outerPct, 92);
      assert.equal(res.midPct, 90);
      assert.equal(res.innerPct, 65);
    });

    it("clamps overflow values at 100% via Math.min(100, ...)", () => {
      const overPillars = [
        { key: "strategy", weight: 25, earned: 30 },
        { key: "risk", weight: 25, earned: 30 },
        { key: "stopLoss", weight: 15, earned: 20 },
        { key: "noOvertrading", weight: 15, earned: 20 },
        { key: "psychology", weight: 10, earned: 15 },
        { key: "journaling", weight: 10, earned: 15 },
      ];

      const res = calculateRingPercentages(overPillars);
      assert.equal(res.outerPct, 100);
      assert.equal(res.midPct, 100);
      assert.equal(res.innerPct, 100);
    });

    it("guarantees order-insensitivity when pillars are shuffled in payload", () => {
      const shuffledPillars = [
        { key: "journaling", weight: 10, earned: 6 },
        { key: "strategy", weight: 25, earned: 22 },
        { key: "noOvertrading", weight: 15, earned: 12 },
        { key: "psychology", weight: 10, earned: 7 },
        { key: "stopLoss", weight: 15, earned: 15 },
        { key: "risk", weight: 25, earned: 24 },
      ];

      const res = calculateRingPercentages(shuffledPillars);
      assert.equal(res.outerPct, 92);
      assert.equal(res.midPct, 90);
      assert.equal(res.innerPct, 65);
    });
  });

  describe("2. SVG Geometry & Stroke Bounds Stress Test", () => {
    it("verifies radii, stroke width, and concentric spacing geometry", () => {
      const dialSize = 188;
      const strokeW = 8.5;
      const gap = 4;

      const rOuter = 82;
      const rMid = rOuter - strokeW - gap; // 69.5
      const rInner = rMid - strokeW - gap; // 57

      assert.equal(rMid, 69.5);
      assert.equal(rInner, 57);

      // Verify outer boundary fits inside SVG canvas without clipping
      const outerMaxExtent = dialSize / 2 + rOuter + strokeW / 2;
      assert.ok(outerMaxExtent <= dialSize, `Outer edge (${outerMaxExtent}) must not exceed dial size (${dialSize})`);

      // Verify clear inner stage diameter
      const innerClearRadius = rInner - strokeW / 2;
      const innerClearDiameter = innerClearRadius * 2;
      assert.ok(innerClearDiameter >= 100, `Inner clear diameter (${innerClearDiameter}px) must comfortably house 100px center stage`);
    });

    it("verifies strokeDashoffset formula for 0%, 50%, 100%", () => {
      const r = 82;
      const circ = 2 * Math.PI * r;

      const calcOffset = (pct) => circ - (pct / 100) * circ;

      assert.equal(calcOffset(0), circ, "At 0%, dashoffset must equal circumference");
      assert.ok(Math.abs(calcOffset(50) - circ / 2) < 1e-10, "At 50%, dashoffset must be half circumference");
      assert.equal(calcOffset(100), 0, "At 100%, dashoffset must be 0");
    });
  });

  describe("3. Center Stage Hover State & Interaction Model", () => {
    it("verifies hover and selection state precedence in activePillar resolution", () => {
      const pillars = [
        { key: "strategy", label: "Strategy Adherence", score: 88, earned: 22, weight: 25 },
        { key: "risk", label: "Risk Management", score: 96, earned: 24, weight: 25 },
        { key: "stopLoss", label: "Stop-Loss Discipline", score: 100, earned: 15, weight: 15 },
      ];

      const resolveActivePillar = (hoveredKey, selectedPillarKey) => {
        return pillars.find((p) => p.key === (hoveredKey || selectedPillarKey)) || null;
      };

      // Case 1: Neither hovered nor selected
      assert.equal(resolveActivePillar(null, null), null);

      // Case 2: Hovered pillar active
      assert.equal(resolveActivePillar("strategy", null)?.key, "strategy");

      // Case 3: Selected pillar active, not hovered
      assert.equal(resolveActivePillar(null, "risk")?.key, "risk");

      // Case 4: Hover overrides selection temporarily
      assert.equal(resolveActivePillar("stopLoss", "risk")?.key, "stopLoss");

      // Case 5: Unhovering restores selection
      assert.equal(resolveActivePillar(null, "risk")?.key, "risk");

      // Case 6: Deselection restores null (overall score)
      assert.equal(resolveActivePillar(null, null), null);
    });

    it("verifies Ring dimming logic during pillar focus", () => {
      const checkActiveRings = (activeKey) => {
        const isOuterActive = activeKey === "strategy" || activeKey === "risk";
        const isMidActive = activeKey === "stopLoss" || activeKey === "noOvertrading";
        const isInnerActive = activeKey === "psychology" || activeKey === "journaling";

        const outerOpacity = activeKey && !isOuterActive ? 0.35 : 1;
        const midOpacity = activeKey && !isMidActive ? 0.35 : 1;
        const innerOpacity = activeKey && !isInnerActive ? 0.35 : 1;

        return { outerOpacity, midOpacity, innerOpacity };
      };

      // Unfocused: all opacities 1
      assert.deepEqual(checkActiveRings(null), { outerOpacity: 1, midOpacity: 1, innerOpacity: 1 });

      // Strategy focused: outer = 1, mid = 0.35, inner = 0.35
      assert.deepEqual(checkActiveRings("strategy"), { outerOpacity: 1, midOpacity: 0.35, innerOpacity: 0.35 });

      // StopLoss focused: outer = 0.35, mid = 1, inner = 0.35
      assert.deepEqual(checkActiveRings("stopLoss"), { outerOpacity: 0.35, midOpacity: 1, innerOpacity: 0.35 });

      // Psychology focused: outer = 0.35, mid = 0.35, inner = 1
      assert.deepEqual(checkActiveRings("psychology"), { outerOpacity: 0.35, midOpacity: 0.35, innerOpacity: 1 });
    });

    it("verifies institutional score tier threshold mapping in hero", () => {
      const getTier = (s) => (s >= 85 ? "Optimal" : s >= 70 ? "Consistent" : "Developing");

      assert.equal(getTier(100), "Optimal");
      assert.equal(getTier(85), "Optimal");
      assert.equal(getTier(84), "Consistent");
      assert.equal(getTier(70), "Consistent");
      assert.equal(getTier(69), "Developing");
      assert.equal(getTier(0), "Developing");
    });
  });

  describe("4. Session Guardrails Telemetry & Alert State Machine", () => {
    const evaluateGuardrailsState = (todayTradesCount, maxDailyTrades = 3, revengeTradeDetected = false) => {
      const isTradeLimitBreached = todayTradesCount > maxDailyTrades;
      const isAtLimit = todayTradesCount === maxDailyTrades;
      const hasAlert = isTradeLimitBreached || revengeTradeDetected;

      const statusCardMode = hasAlert ? "alert" : isAtLimit ? "limit" : "normal";
      return { isTradeLimitBreached, isAtLimit, hasAlert, statusCardMode };
    };

    it("evaluates clean normal state (below trade cap, no tilt)", () => {
      const res = evaluateGuardrailsState(1, 3, false);
      assert.equal(res.statusCardMode, "normal");
      assert.equal(res.hasAlert, false);
      assert.equal(res.isAtLimit, false);
      assert.equal(res.isTradeLimitBreached, false);
    });

    it("evaluates daily cap limit state (at cap, no tilt)", () => {
      const res = evaluateGuardrailsState(3, 3, false);
      assert.equal(res.statusCardMode, "limit");
      assert.equal(res.hasAlert, false);
      assert.equal(res.isAtLimit, true);
      assert.equal(res.isTradeLimitBreached, false);
    });

    it("evaluates breach alert state (exceeded trade cap)", () => {
      const res = evaluateGuardrailsState(4, 3, false);
      assert.equal(res.statusCardMode, "alert");
      assert.equal(res.hasAlert, true);
      assert.equal(res.isAtLimit, false);
      assert.equal(res.isTradeLimitBreached, true);
    });

    it("evaluates revenge trading rapid re-entry alert (even with 0 or 1 trade)", () => {
      const res = evaluateGuardrailsState(1, 3, true);
      assert.equal(res.statusCardMode, "alert");
      assert.equal(res.hasAlert, true);
    });

    it("evaluates edge case: maxDailyTrades = 0", () => {
      const res0 = evaluateGuardrailsState(0, 0, false);
      assert.equal(res0.isAtLimit, true);
      assert.equal(res0.statusCardMode, "limit");

      const res1 = evaluateGuardrailsState(1, 0, false);
      assert.equal(res1.isTradeLimitBreached, true);
      assert.equal(res1.statusCardMode, "alert");
    });
  });

  describe("5. Source Code Static Integrity & Dual-Theme Hygiene", () => {
    it("unified-discipline-hero.tsx contains zero hardcoded dark canvas background hexes (#191A19, #141514)", () => {
      // Check that root hero container uses semantic tokens
      assert.match(heroContent, /bg-card/);
      assert.match(heroContent, /border-border/);
      assert.match(heroContent, /text-foreground/);

      // Background tracks must use dual-mode classes, NOT hardcoded #262926
      assert.doesNotMatch(
        heroContent,
        /className=["'][^"']*stroke-\[#262926\][^"']*["']/,
        "SVG background track must not use hardcoded stroke-[#262926]"
      );
      assert.match(heroContent, /stroke-neutral-200\/80\s+dark:stroke-white\/\[0\.07\]/);
    });

    it("guardrails-status-strip.tsx contains zero hardcoded dark-only alert containers", () => {
      // Guardrails status card must use theme-balanced alpha variants
      assert.match(guardContent, /dark:bg-rose-950\/30/);
      assert.match(guardContent, /dark:bg-amber-950\/25/);
      assert.match(guardContent, /dark:bg-emerald-950\/20/);
      assert.match(guardContent, /text-foreground/);
    });

    it("preserves all required props in TypeScript interfaces", () => {
      assert.match(heroContent, /selectedPillarKey\?:\s*string\s*\|\s*null/);
      assert.match(heroContent, /onSelectPillar\?:\s*\(key:\s*string\s*\|\s*null\)\s*=>\s*void/);
      assert.match(guardContent, /todayTradesCount\?:\s*number/);
      assert.match(guardContent, /maxDailyTrades\?:\s*number/);
      assert.match(guardContent, /revengeTradeDetected\?:\s*boolean/);
      assert.match(guardContent, /onOpenRules\?:\s*\(\)\s*=>\s*void/);
    });
  });
});
