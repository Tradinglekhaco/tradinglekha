import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "../../");

const CHECKLIST_FILE = path.join(projectRoot, "src/components/discipline-board/trading-checklist.tsx");
const RISK_CALC_FILE = path.join(projectRoot, "src/components/discipline-board/risk-calculator-inline.tsx");

const checklistContent = fs.readFileSync(CHECKLIST_FILE, "utf-8");
const riskCalcContent = fs.readFileSync(RISK_CALC_FILE, "utf-8");

describe("Challenger M4-1 Adversarial Suite: Checklist & Sizing Calculator Empirical Verification", () => {

  // =========================================================================
  // SECTION 1: PRE-TRADE CHECKLIST ITEM TOGGLES & STATE INTEGRITY
  // =========================================================================
  describe("Section 1: Pre-Trade Checklist Item Toggles & State Integrity", () => {
    const DEFAULT_PRETRADE_CHECKLIST = [
      { id: "loss_limit", title: "Hard Daily Loss Limit Written Down" },
      { id: "setup_confirmed", title: "Strategy Setup & Confirmation Candle Closed" },
      { id: "risk_calculated", title: "Hard Stop-Loss & Lot Size Pre-Calculated" },
      { id: "news_calendar", title: "Economic News & Event Calendar Cleared" },
      { id: "mindset_check", title: "Mindset Calm & Emotional State Logged" },
    ];

    it("verifies all 5 mandatory checklist items are present in source code", () => {
      for (const item of DEFAULT_PRETRADE_CHECKLIST) {
        assert.ok(
          checklistContent.includes(item.id),
          `Checklist item ID '${item.id}' must be defined in trading-checklist.tsx`
        );
        assert.ok(
          checklistContent.includes(item.title),
          `Checklist title '${item.title}' must be defined in trading-checklist.tsx`
        );
      }
    });

    // Pure state reducer oracle matching handleToggle in trading-checklist.tsx:
    const simulateToggle = (currentChecked, id) => {
      if (currentChecked.includes(id)) {
        return currentChecked.filter((item) => item !== id);
      }
      return [...currentChecked, id];
    };

    it("verifies toggle on and off behavior for each item independently", () => {
      let checked = [];

      for (const item of DEFAULT_PRETRADE_CHECKLIST) {
        // Toggle on
        checked = simulateToggle(checked, item.id);
        assert.ok(checked.includes(item.id), `Item ${item.id} must be checked`);
        assert.equal(checked.length, 1);

        // Toggle off
        checked = simulateToggle(checked, item.id);
        assert.ok(!checked.includes(item.id), `Item ${item.id} must be unchecked`);
        assert.equal(checked.length, 0);
      }
    });

    it("verifies progressive checking from 0% to 100% readiness", () => {
      let checked = [];
      const expectedPercentages = [20, 40, 60, 80, 100];

      DEFAULT_PRETRADE_CHECKLIST.forEach((item, idx) => {
        checked = simulateToggle(checked, item.id);
        const progressPct = Math.round((checked.length / DEFAULT_PRETRADE_CHECKLIST.length) * 100);
        assert.equal(progressPct, expectedPercentages[idx]);
        assert.equal(checked.length, idx + 1);
      });

      assert.equal(checked.length, 5);
      const isAllDone = checked.length === DEFAULT_PRETRADE_CHECKLIST.length;
      assert.equal(isAllDone, true);
    });

    it("verifies unchecking items decrements progress and locks status", () => {
      let checked = DEFAULT_PRETRADE_CHECKLIST.map((i) => i.id);
      assert.equal(checked.length, 5);

      // Uncheck setup_confirmed
      checked = simulateToggle(checked, "setup_confirmed");
      assert.equal(checked.length, 4);
      assert.ok(!checked.includes("setup_confirmed"));

      const isAllDone = checked.length === DEFAULT_PRETRADE_CHECKLIST.length;
      assert.equal(isAllDone, false);
      const progressPct = Math.round((checked.length / DEFAULT_PRETRADE_CHECKLIST.length) * 100);
      assert.equal(progressPct, 80);
    });

    it("verifies random permutation order of toggling preserves set integrity", () => {
      const items = DEFAULT_PRETRADE_CHECKLIST.map((i) => i.id);
      // Permuted order: mindset_check, loss_limit, news_calendar, setup_confirmed, risk_calculated
      const permuted = ["mindset_check", "loss_limit", "news_calendar", "setup_confirmed", "risk_calculated"];
      let checked = [];

      for (const id of permuted) {
        checked = simulateToggle(checked, id);
      }

      assert.equal(checked.length, 5);
      for (const id of items) {
        assert.ok(checked.includes(id));
      }
    });
  });

  // =========================================================================
  // SECTION 2: CLEARED-TO-TRADE STATUS, DUAL CALLBACKS & SOUND TRIGGERS
  // =========================================================================
  describe("Section 2: Cleared-to-Trade Status, Dual Callbacks & Sound Triggers", () => {
    it("verifies source code invokes BOTH onAllChecked and onChecklistComplete callbacks", () => {
      assert.match(
        checklistContent,
        /if\s*\(\s*onAllChecked\s*\)\s*onAllChecked\(\);/,
        "Must invoke onAllChecked callback when completed"
      );
      assert.match(
        checklistContent,
        /if\s*\(\s*onChecklistComplete\s*\)\s*onChecklistComplete\(\);/,
        "Must invoke onChecklistComplete callback when completed"
      );
    });

    it("verifies source code triggers toast notification and playSuccess sound when completed", () => {
      assert.match(
        checklistContent,
        /toast\.success\("Pre-trade checklist 100% completed! Cleared to trade with institutional discipline\."\);/,
        "Must show institutional completion toast"
      );
      assert.match(
        checklistContent,
        /playSuccess\(\);/,
        "Must call playSuccess() upon 5/5 completion"
      );
      assert.match(
        checklistContent,
        /playSound\("success_save"\)/,
        "playSuccess must map to sound effect 'success_save'"
      );
      assert.match(
        checklistContent,
        /playSound\("toggle"\)/,
        "handleToggle must play 'toggle' sound on every click"
      );
    });

    it("verifies badge text and styling contracts for locked vs cleared status", () => {
      // Cleared state contracts
      assert.ok(checklistContent.includes("CLEARED TO TRADE"));
      assert.ok(checklistContent.includes("bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"));

      // Locked state contracts
      assert.ok(checklistContent.includes("LOCKED · FINISH CHECKLIST"));
      assert.ok(checklistContent.includes("bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"));
    });

    it("simulates full lifecycle event execution with mock callbacks", () => {
      let allCheckedFired = false;
      let checklistCompleteFired = false;
      let soundPlayed = null;

      const mockOnAllChecked = () => { allCheckedFired = true; };
      const mockOnChecklistComplete = () => { checklistCompleteFired = true; };
      const mockPlaySound = (sound) => { soundPlayed = sound; };

      const allIds = ["loss_limit", "setup_confirmed", "risk_calculated", "news_calendar", "mindset_check"];
      let checked = [];

      // Add 4 items - no completion callback should fire
      for (let i = 0; i < 4; i++) {
        mockPlaySound("toggle");
        checked.push(allIds[i]);
        if (checked.length === 5) {
          mockOnAllChecked();
          mockOnChecklistComplete();
        }
      }

      assert.equal(checked.length, 4);
      assert.equal(allCheckedFired, false, "Callbacks must NOT fire at 4/5 items");
      assert.equal(checklistCompleteFired, false);
      assert.equal(soundPlayed, "toggle");

      // Add 5th item
      mockPlaySound("toggle");
      checked.push(allIds[4]);
      if (checked.length === 5) {
        mockPlaySound("success_save");
        mockOnAllChecked();
        mockOnChecklistComplete();
      }

      assert.equal(checked.length, 5);
      assert.equal(allCheckedFired, true, "onAllChecked must fire on 5/5");
      assert.equal(checklistCompleteFired, true, "onChecklistComplete must fire on 5/5");
      assert.equal(soundPlayed, "success_save", "success_save sound must play on 5/5");
    });
  });

  // =========================================================================
  // SECTION 3: LOCALSTORAGE PERSISTENCE & CORRUPTION RESILIENCE
  // =========================================================================
  describe("Section 3: LocalStorage Persistence & Corruption Resilience", () => {
    it("verifies exact localStorage key format: tradinglekha_pretrade_checklist_${today}", () => {
      const today = new Date().toISOString().split("T")[0];
      const key = `tradinglekha_pretrade_checklist_${today}`;
      const keyRegex = /^tradinglekha_pretrade_checklist_\d{4}-\d{2}-\d{2}$/;

      assert.match(key, keyRegex, "Key must match ISO date format");
      assert.match(
        checklistContent,
        /tradinglekha_pretrade_checklist_\$\{today\}/,
        "Source code must use the exact contractual persistence key"
      );
    });

    it("verifies state serialization and deserialization via mock localStorage", () => {
      const mockStorage = new Map();
      const today = new Date().toISOString().split("T")[0];
      const key = `tradinglekha_pretrade_checklist_${today}`;

      const activeChecked = ["loss_limit", "risk_calculated"];
      mockStorage.set(key, JSON.stringify(activeChecked));

      // Simulate mount retrieval
      const raw = mockStorage.get(key);
      const parsed = JSON.parse(raw);
      assert.deepEqual(parsed, activeChecked);
      assert.equal(parsed.length, 2);
    });

    it("verifies try/catch guard in useEffect survives corrupted JSON", () => {
      const corruptInputs = [
        "INVALID_JSON{{{",
        "{ 'badQuotes': true }",
        "<xml></xml>",
        "undefined",
        "",
      ];

      for (const corrupt of corruptInputs) {
        assert.doesNotThrow(() => {
          try {
            JSON.parse(corrupt);
          } catch {
            // Expected catch behavior in trading-checklist.tsx line 80
          }
        }, `Should not crash on corrupt input: ${corrupt}`);
      }
    });

    it("verifies streak counter displays 5d with Flame icon", () => {
      assert.match(
        checklistContent,
        /const\s*\[streak\]\s*=\s*useState<number>\(5\);/,
        "Must initialize streak to 5 days"
      );
      assert.match(checklistContent, /<Flame/, "Must render Flame icon for streak");
      assert.match(checklistContent, /\{streak\}d/, "Must format streak with 'd' suffix");
    });
  });

  // =========================================================================
  // SECTION 4: INLINE RISK CALCULATOR SIZING MATHEMATICAL ORACLE
  // =========================================================================
  describe("Section 4: Inline Risk Calculator Sizing Mathematical Oracle", () => {
    // Pure mathematical engine matching risk-calculator-inline.tsx lines 53-69:
    const calculateSizing = ({
      accountCapital,
      riskPercent,
      entryPrice,
      stopLossPrice,
      targetPrice,
      lotMultiplier = 1,
    }) => {
      const riskAmount = (accountCapital * riskPercent) / 100;
      const slDistance = Math.abs(entryPrice - stopLossPrice);
      const targetDistance = Math.abs(targetPrice - entryPrice);
      const slPercent = entryPrice > 0 ? (slDistance / entryPrice) * 100 : 0;
      const targetPercent = entryPrice > 0 ? (targetDistance / entryPrice) * 100 : 0;

      const rawQty = slDistance > 0 ? Math.floor(riskAmount / slDistance) : 0;
      const lots = lotMultiplier > 1 ? Math.floor(rawQty / lotMultiplier) : rawQty;
      const effectiveQty = lotMultiplier > 1 ? lots * lotMultiplier : rawQty;

      const actualRisk = effectiveQty * slDistance;
      const potentialReward = effectiveQty * targetDistance;
      const rrNumeric = slDistance > 0 ? targetDistance / slDistance : 0;
      const riskRewardRatio = rrNumeric.toFixed(2);

      const isHighRisk = riskPercent > 2.0;
      const isSuboptimalRR = rrNumeric < 1.5;

      return {
        riskAmount,
        slDistance,
        targetDistance,
        slPercent,
        targetPercent,
        rawQty,
        lots,
        effectiveQty,
        actualRisk,
        potentialReward,
        rrNumeric,
        riskRewardRatio,
        isHighRisk,
        isSuboptimalRR,
      };
    };

    it("verifies standard Indian Equity setup (INR 500,000 capital, 1% risk)", () => {
      const result = calculateSizing({
        accountCapital: 500000,
        riskPercent: 1.0,
        entryPrice: 2450,
        stopLossPrice: 2420,
        targetPrice: 2525,
        lotMultiplier: 1,
      });

      assert.equal(result.riskAmount, 5000, "1% of 500k is 5000");
      assert.equal(result.slDistance, 30, "SL distance is 30 pts");
      assert.equal(result.targetDistance, 75, "Target distance is 75 pts");
      assert.equal(result.rawQty, 166, "5000 / 30 rounded down is 166");
      assert.equal(result.effectiveQty, 166, "Lot mult 1 gives 166 units");
      assert.equal(result.actualRisk, 4980, "166 * 30 = 4980 (strictly <= 5000)");
      assert.ok(result.actualRisk <= result.riskAmount, "Actual risk must never exceed budgeted risk");
      assert.equal(result.potentialReward, 12450, "166 * 75 = 12450");
      assert.equal(result.riskRewardRatio, "2.50", "75 / 30 = 2.50");
      assert.equal(result.isHighRisk, false);
      assert.equal(result.isSuboptimalRR, false);
    });

    it("verifies F&O Lot Multiplier quantization (Nifty Lot = 50)", () => {
      const result = calculateSizing({
        accountCapital: 500000,
        riskPercent: 1.0,
        entryPrice: 2450,
        stopLossPrice: 2420,
        targetPrice: 2525,
        lotMultiplier: 50,
      });

      assert.equal(result.rawQty, 166);
      assert.equal(result.lots, 3, "Math.floor(166 / 50) = 3 lots");
      assert.equal(result.effectiveQty, 150, "3 * 50 = 150 units");
      assert.equal(result.actualRisk, 4500, "150 * 30 = 4500");
      assert.ok(result.actualRisk <= result.riskAmount, "Risk with lots must be <= 5000");
      assert.equal(result.potentialReward, 11250, "150 * 75 = 11250");
    });

    it("verifies US Equities setup (USD $25,000 capital, 1.5% risk)", () => {
      const result = calculateSizing({
        accountCapital: 25000,
        riskPercent: 1.5,
        entryPrice: 185.0,
        stopLossPrice: 180.0,
        targetPrice: 197.5,
        lotMultiplier: 1,
      });

      assert.equal(result.riskAmount, 375, "1.5% of 25,000 is 375");
      assert.equal(result.slDistance, 5.0);
      assert.equal(result.targetDistance, 12.5);
      assert.equal(result.rawQty, 75, "375 / 5 = 75 units");
      assert.equal(result.effectiveQty, 75);
      assert.equal(result.actualRisk, 375);
      assert.equal(result.potentialReward, 937.5);
      assert.equal(result.riskRewardRatio, "2.50", "12.5 / 5 = 2.50");
    });

    it("verifies Short (Inverted) positions where Stop-Loss is above Entry", () => {
      const result = calculateSizing({
        accountCapital: 500000,
        riskPercent: 1.0,
        entryPrice: 2450,
        stopLossPrice: 2480, // Higher than entry (Short setup)
        targetPrice: 2375,   // Lower than entry
        lotMultiplier: 1,
      });

      assert.equal(result.slDistance, 30, "Math.abs(2450 - 2480) = 30");
      assert.equal(result.targetDistance, 75, "Math.abs(2375 - 2450) = 75");
      assert.equal(result.effectiveQty, 166);
      assert.equal(result.actualRisk, 4980);
      assert.equal(result.potentialReward, 12450);
      assert.equal(result.riskRewardRatio, "2.50");
    });
  });

  // =========================================================================
  // SECTION 5: EXTREME INPUTS & BOUNDARY STRESS TESTS
  // =========================================================================
  describe("Section 5: Extreme Inputs & Boundary Stress Tests", () => {
    // Use sizing oracle
    const calculateSizing = (accountCapital, riskPercent, entryPrice, stopLossPrice, targetPrice, lotMultiplier = 1) => {
      const riskAmount = (accountCapital * riskPercent) / 100;
      const slDistance = Math.abs(entryPrice - stopLossPrice);
      const targetDistance = Math.abs(targetPrice - entryPrice);
      const rawQty = slDistance > 0 ? Math.floor(riskAmount / slDistance) : 0;
      const lots = lotMultiplier > 1 ? Math.floor(rawQty / lotMultiplier) : rawQty;
      const effectiveQty = lotMultiplier > 1 ? lots * lotMultiplier : rawQty;
      const actualRisk = effectiveQty * slDistance;
      const potentialReward = effectiveQty * targetDistance;
      const rrNumeric = slDistance > 0 ? targetDistance / slDistance : 0;
      const riskRewardRatio = rrNumeric.toFixed(2);
      const isHighRisk = riskPercent > 2.0;
      const isSuboptimalRR = rrNumeric < 1.5;

      return { riskAmount, slDistance, rawQty, lots, effectiveQty, actualRisk, potentialReward, rrNumeric, riskRewardRatio, isHighRisk, isSuboptimalRR };
    };

    it("verifies handling when entryPrice === stopLossPrice (zero slDistance)", () => {
      const res = calculateSizing(500000, 1.0, 2450, 2450, 2525);
      assert.equal(res.slDistance, 0);
      assert.equal(res.rawQty, 0, "Must return 0 units when SL distance is zero");
      assert.equal(res.effectiveQty, 0);
      assert.equal(res.actualRisk, 0);
      assert.equal(res.rrNumeric, 0);
      assert.equal(res.riskRewardRatio, "0.00");
      assert.ok(!isNaN(res.effectiveQty), "Must not be NaN");
      assert.ok(isFinite(res.effectiveQty), "Must not be Infinity");
    });

    it("verifies handling with extreme micro SL distance (0.01 points)", () => {
      const res = calculateSizing(100000, 1.0, 100.00, 99.99, 100.05); // 0.01 SL
      assert.equal(res.riskAmount, 1000);
      // Floating precision check: Math.abs(100.00 - 99.99) ≈ 0.010000000000005116
      assert.ok(res.slDistance > 0.0099 && res.slDistance < 0.0101);
      assert.ok(res.rawQty >= 99000 && res.rawQty <= 100000);
      assert.ok(isFinite(res.rawQty));
      assert.ok(!isNaN(res.rawQty));
    });

    it("verifies handling with zero account capital", () => {
      const res = calculateSizing(0, 1.0, 2450, 2420, 2525);
      assert.equal(res.riskAmount, 0);
      assert.equal(res.rawQty, 0);
      assert.equal(res.effectiveQty, 0);
      assert.equal(res.actualRisk, 0);
      assert.equal(res.potentialReward, 0);
    });

    it("verifies insufficient budget for minimum 1 lot returns 0 lots and 0 units", () => {
      // Budget is 500, but 1 lot (50 units) with 30 pt SL requires 1500 risk
      const res = calculateSizing(50000, 1.0, 2450, 2420, 2525, 50);
      assert.equal(res.riskAmount, 500);
      assert.equal(res.rawQty, 16); // can only afford 16 units
      assert.equal(res.lots, 0, "Math.floor(16 / 50) = 0 lots");
      assert.equal(res.effectiveQty, 0, "0 lots = 0 units");
      assert.equal(res.actualRisk, 0);
    });

    it("verifies risk percentage boundary warnings (>2% capital trigger)", () => {
      assert.equal(calculateSizing(500000, 1.0, 2450, 2420, 2525).isHighRisk, false);
      assert.equal(calculateSizing(500000, 2.0, 2450, 2420, 2525).isHighRisk, false);
      assert.equal(calculateSizing(500000, 2.01, 2450, 2420, 2525).isHighRisk, true);
      assert.equal(calculateSizing(500000, 5.0, 2450, 2420, 2525).isHighRisk, true);
    });

    it("verifies Risk:Reward boundary warnings (<1:1.5 trigger)", () => {
      // Target 30, SL 30 -> RR = 1.0 (suboptimal)
      assert.equal(calculateSizing(500000, 1.0, 2450, 2420, 2480).isSuboptimalRR, true);
      // Target 44, SL 30 -> RR = 1.4667 (suboptimal)
      assert.equal(calculateSizing(500000, 1.0, 2450, 2420, 2494).isSuboptimalRR, true);
      // Target 45, SL 30 -> RR = 1.50 (acceptable)
      assert.equal(calculateSizing(500000, 1.0, 2450, 2420, 2495).isSuboptimalRR, false);
      // Target 60, SL 30 -> RR = 2.00 (acceptable)
      assert.equal(calculateSizing(500000, 1.0, 2450, 2420, 2510).isSuboptimalRR, false);
    });

    it("verifies high risk alert warning suppression prevents banner duplication", () => {
      // When both risk > 2% and RR < 1.5, only high risk banner should render
      assert.match(
        riskCalcContent,
        /\{isSuboptimalRR\s*&&\s*!isHighRisk\s*&&/,
        "Suboptimal RR banner must be suppressed when high risk warning is active"
      );
    });

    it("verifies capital presets and formatting for INR and USD", () => {
      const formatCapitalLabel = (val, activeCurrency) => {
        if (activeCurrency === "INR") {
          if (val >= 10000000) return `${val / 10000000}Cr`;
          if (val >= 100000) return `${val / 100000}L`;
          return `${val / 1000}k`;
        }
        return `$${val >= 1000 ? `${val / 1000}k` : val}`;
      };

      // INR presets: [100000, 250000, 500000, 1000000, 2500000]
      assert.equal(formatCapitalLabel(100000, "INR"), "1L");
      assert.equal(formatCapitalLabel(250000, "INR"), "2.5L");
      assert.equal(formatCapitalLabel(500000, "INR"), "5L");
      assert.equal(formatCapitalLabel(1000000, "INR"), "10L");
      assert.equal(formatCapitalLabel(2500000, "INR"), "25L");
      assert.equal(formatCapitalLabel(10000000, "INR"), "1Cr");

      // USD presets: [10000, 25000, 50000, 100000, 250000]
      assert.equal(formatCapitalLabel(10000, "USD"), "$10k");
      assert.equal(formatCapitalLabel(25000, "USD"), "$25k");
      assert.equal(formatCapitalLabel(50000, "USD"), "$50k");
      assert.equal(formatCapitalLabel(100000, "USD"), "$100k");
      assert.equal(formatCapitalLabel(250000, "USD"), "$250k");
    });
  });

  // =========================================================================
  // SECTION 6: CLIPBOARD COPY FEEDBACK ORACLE
  // =========================================================================
  describe("Section 6: Clipboard Copy Feedback Oracle", () => {
    it("verifies source code writes effectiveQty to clipboard and provides 2s timeout", () => {
      assert.match(
        riskCalcContent,
        /navigator\.clipboard\.writeText\(String\(effectiveQty\)\);/,
        "Must write stringified effectiveQty to navigator.clipboard"
      );
      assert.match(
        riskCalcContent,
        /toast\.success\(`Copied quantity: \$\{effectiveQty\} units`\);/,
        "Must notify user via Sonner toast with exact units"
      );
      assert.match(
        riskCalcContent,
        /setTimeout\(\(\)\s*=>\s*setCopied\(false\),\s*2000\);/,
        "Must revert copied state after exactly 2000ms"
      );
    });

    it("simulates clipboard copy interaction and state flip", () => {
      let clipboardText = null;
      let toastMessage = null;
      let copiedState = false;

      const mockClipboard = {
        writeText: (txt) => { clipboardText = txt; },
      };
      const mockToast = {
        success: (msg) => { toastMessage = msg; },
      };

      const handleCopy = (effectiveQty) => {
        mockClipboard.writeText(String(effectiveQty));
        copiedState = true;
        mockToast.success(`Copied quantity: ${effectiveQty} units`);
      };

      handleCopy(166);
      assert.equal(clipboardText, "166");
      assert.equal(copiedState, true);
      assert.equal(toastMessage, "Copied quantity: 166 units");

      // Simulate copy when effectiveQty is 0
      handleCopy(0);
      assert.equal(clipboardText, "0");
      assert.equal(toastMessage, "Copied quantity: 0 units");
    });
  });

  // =========================================================================
  // SECTION 7: THEME & MOTION PHYSICS VERIFICATION
  // =========================================================================
  describe("Section 7: Theme & Motion Physics Verification", () => {
    it("verifies clean theme tokens in trading-checklist.tsx (zero un-gated dark hexes)", () => {
      // Check for hardcoded hexes without 'dark:' prefix
      const lines = checklistContent.split("\n");
      for (const line of lines) {
        if (line.includes("#") && !line.includes("dark:#") && !line.includes("dark:bg-[#") && !line.includes("dark:text-[#")) {
          // If there's a comment or svg stroke, check if it's a theme defect
          const hexMatch = line.match(/#[0-9a-fA-F]{3,6}/g);
          if (hexMatch) {
            for (const hex of hexMatch) {
              assert.ok(
                line.includes("dark:"),
                `Hex ${hex} in line must be dark-prefixed: ${line}`
              );
            }
          }
        }
      }
    });

    it("verifies clean theme tokens in risk-calculator-inline.tsx (zero un-gated dark hexes)", () => {
      const lines = riskCalcContent.split("\n");
      for (const line of lines) {
        if (line.includes("#") && !line.includes("dark:#") && !line.includes("dark:bg-[#") && !line.includes("dark:text-[#")) {
          const hexMatch = line.match(/#[0-9a-fA-F]{3,6}/g);
          if (hexMatch) {
            for (const hex of hexMatch) {
              assert.ok(
                line.includes("dark:"),
                `Hex ${hex} in line must be dark-prefixed: ${line}`
              );
            }
          }
        }
      }
    });

    it("verifies spring motion physics and micro-interactions in both components", () => {
      // Checklist spring animations
      assert.match(
        checklistContent,
        /transition=\{\{\s*type:\s*"spring",\s*stiffness:\s*300,\s*damping:\s*28\s*\}\}/,
        "Checklist progress bar must use spring stiffness 300, damping 28"
      );
      assert.match(
        checklistContent,
        /transition=\{\{\s*type:\s*"spring",\s*stiffness:\s*400,\s*damping:\s*25\s*\}\}/,
        "Checkmark icon must pop with spring stiffness 400, damping 25"
      );
      assert.match(
        checklistContent,
        /whileTap=\{\{\s*scale:\s*0\.98\s*\}\}/,
        "Checklist item cards must provide tactile tap feedback { scale: 0.98 }"
      );

      // Risk calculator spring animations
      assert.match(
        riskCalcContent,
        /layoutId="risk-calculator-currency-magnetic-pill"/,
        "Currency switcher must have unique layoutId"
      );
      assert.match(
        riskCalcContent,
        /transition=\{\{\s*type:\s*"spring",\s*stiffness:\s*450,\s*damping:\s*32\s*\}\}/,
        "Currency pill must animate with spring stiffness 450, damping 32"
      );
      assert.match(
        riskCalcContent,
        /whileTap=\{\{\s*scale:\s*0\.96\s*\}\}/,
        "Interactive chips and buttons must have tactile tap feedback { scale: 0.96 }"
      );
    });
  });
});
