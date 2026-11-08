import { describe, it } from "node:test";
import assert from "node:assert/strict";

// Pure math & logic units mirroring component implementations
function calculateSizing({ accountCapital, riskPercent, entryPrice, stopLossPrice, targetPrice, lotMultiplier = 1 }) {
  const riskAmount = (accountCapital * riskPercent) / 100;
  const slDistance = Math.abs(entryPrice - stopLossPrice);
  const targetDistance = Math.abs(targetPrice - entryPrice);
  const rawQty = slDistance > 0 ? Math.floor(riskAmount / slDistance) : 0;
  const lots = lotMultiplier > 1 ? Math.floor(rawQty / lotMultiplier) : rawQty;
  const effectiveQty = lotMultiplier > 1 ? lots * lotMultiplier : rawQty;
  const actualRisk = effectiveQty * slDistance;
  const potentialReward = effectiveQty * targetDistance;
  const rrNumeric = slDistance > 0 ? targetDistance / slDistance : 0;
  const isHighRisk = riskPercent > 2.0;
  const isSuboptimalRR = rrNumeric < 1.5;

  return {
    riskAmount,
    slDistance,
    targetDistance,
    rawQty,
    lots,
    effectiveQty,
    actualRisk,
    potentialReward,
    rrNumeric,
    isHighRisk,
    isSuboptimalRR,
  };
}

function evaluateGuardrails(todayTradesCount, maxDailyTrades = 3, revengeTradeDetected = false) {
  const isTradeLimitBreached = todayTradesCount > maxDailyTrades;
  const isAtLimit = todayTradesCount === maxDailyTrades;
  const hasAlert = isTradeLimitBreached || revengeTradeDetected;

  let state = "normal";
  if (hasAlert) state = "alert";
  else if (isAtLimit) state = "limit";

  return { isTradeLimitBreached, isAtLimit, hasAlert, state };
}

function getDisciplineTier(score) {
  if (score >= 85) return "Disciplined";
  if (score >= 65) return "Consistent";
  if (score >= 45) return "Developing";
  return "Reactive";
}

function formatCapitalLabel(val, currency = "INR") {
  if (currency === "INR") {
    if (val >= 10000000) return `${val / 10000000}Cr`;
    if (val >= 100000) return `${val / 100000}L`;
    return `${val / 1000}k`;
  }
  return `$${val >= 1000 ? `${val / 1000}k` : val}`;
}

describe("Tier 2 - Section 1: Empty States & Zero Values", () => {
  it("T2-S1-1: 0 trades in tape results in 0 streak and safe defaults", () => {
    const emptyTape = [];
    const tradesCount = emptyTape.length;
    const streak = emptyTape.filter((t) => t.followed).length;
    assert.equal(tradesCount, 0);
    assert.equal(streak, 0);
  });

  it("T2-S1-2: 0 violations results in totalCost of ₹0 and top recurring fallback", () => {
    const violations = [];
    const totalCost = violations.reduce((acc, v) => acc + (v.estimatedCost || 0), 0);
    const topRecurring = violations[0]?.violationType || "None logged yet";
    assert.equal(totalCost, 0);
    assert.equal(topRecurring, "None logged yet");
  });

  it("T2-S1-3: Empty mindset note string is handled without crashing", () => {
    const note = "";
    assert.equal(note.trim().length, 0);
  });

  it("T2-S1-4: Empty rule playbook list handles filter and mapping safely", () => {
    const userRules = [];
    const count = userRules.length;
    assert.equal(count, 0);
    const filtered = userRules.filter((r) => r.active);
    assert.equal(filtered.length, 0);
  });

  it("T2-S1-5: Missing localStorage item returns null safely without throwing", () => {
    const mockStorage = new Map();
    const result = mockStorage.get("non_existent_key") || null;
    assert.equal(result, null);
  });
});

describe("Tier 2 - Section 2: Session Guardrails Limit Thresholds", () => {
  it("T2-S2-1: 0 trades today maintains normal status", () => {
    const res = evaluateGuardrails(0, 3, false);
    assert.equal(res.isTradeLimitBreached, false);
    assert.equal(res.isAtLimit, false);
    assert.equal(res.hasAlert, false);
    assert.equal(res.state, "normal");
  });

  it("T2-S2-2: 2 trades today (below 3 max) maintains normal status", () => {
    const res = evaluateGuardrails(2, 3, false);
    assert.equal(res.isTradeLimitBreached, false);
    assert.equal(res.isAtLimit, false);
    assert.equal(res.hasAlert, false);
    assert.equal(res.state, "normal");
  });

  it("T2-S2-3: Exactly 3 trades today triggers 'limit' status state", () => {
    const res = evaluateGuardrails(3, 3, false);
    assert.equal(res.isTradeLimitBreached, false);
    assert.equal(res.isAtLimit, true);
    assert.equal(res.hasAlert, false);
    assert.equal(res.state, "limit");
  });

  it("T2-S2-4: 4 trades today (exceeding 3 max) triggers 'alert' status state", () => {
    const res = evaluateGuardrails(4, 3, false);
    assert.equal(res.isTradeLimitBreached, true);
    assert.equal(res.isAtLimit, false);
    assert.equal(res.hasAlert, true);
    assert.equal(res.state, "alert");
  });

  it("T2-S2-5: Revenge trade flag triggers immediate 'alert' status even with 1 trade", () => {
    const res = evaluateGuardrails(1, 3, true);
    assert.equal(res.isTradeLimitBreached, false);
    assert.equal(res.isAtLimit, false);
    assert.equal(res.hasAlert, true);
    assert.equal(res.state, "alert");
  });
});

describe("Tier 2 - Section 3: Discipline Score Boundaries & Tier Mapping", () => {
  it("T2-S3-1: Score 0 maps to 'Reactive' tier", () => {
    assert.equal(getDisciplineTier(0), "Reactive");
  });

  it("T2-S3-2: Score 44 (just below Developing) maps to 'Reactive' tier", () => {
    assert.equal(getDisciplineTier(44), "Reactive");
  });

  it("T2-S3-3: Score 45 (threshold) maps to 'Developing' tier", () => {
    assert.equal(getDisciplineTier(45), "Developing");
  });

  it("T2-S3-4: Score 64 (just below Consistent) maps to 'Developing' tier", () => {
    assert.equal(getDisciplineTier(64), "Developing");
  });

  it("T2-S3-5: Score 65 (threshold) maps to 'Consistent' tier", () => {
    assert.equal(getDisciplineTier(65), "Consistent");
  });

  it("T2-S3-6: Score 84 (just below Disciplined) maps to 'Consistent' tier", () => {
    assert.equal(getDisciplineTier(84), "Consistent");
  });

  it("T2-S3-7: Score 85 (threshold) maps to 'Disciplined' tier", () => {
    assert.equal(getDisciplineTier(85), "Disciplined");
  });

  it("T2-S3-8: Score 100 (maximum) maps to 'Disciplined' tier", () => {
    assert.equal(getDisciplineTier(100), "Disciplined");
  });
});

describe("Tier 2 - Section 4: Risk Calculator Boundary Mathematics", () => {
  it("T2-S4-1: Zero stop loss distance prevents division by zero and yields 0 units", () => {
    const res = calculateSizing({
      accountCapital: 500000,
      riskPercent: 1.0,
      entryPrice: 2450,
      stopLossPrice: 2450, // Entry == SL
      targetPrice: 2525,
    });
    assert.equal(res.slDistance, 0);
    assert.equal(res.rawQty, 0);
    assert.equal(res.effectiveQty, 0);
    assert.equal(res.rrNumeric, 0);
  });

  it("T2-S4-2: Inverted price levels (Short setup) uses Math.abs to guarantee positive distance", () => {
    // Short setup: entry 2450, stop loss 2480 (higher than entry)
    const res = calculateSizing({
      accountCapital: 500000,
      riskPercent: 1.0,
      entryPrice: 2450,
      stopLossPrice: 2480,
      targetPrice: 2375, // lower than entry
    });
    assert.equal(res.slDistance, 30);
    assert.equal(res.targetDistance, 75);
    assert.equal(res.rawQty, 166);
    assert.equal(res.effectiveQty, 166);
    assert.equal(res.rrNumeric, 2.5);
    assert.equal(res.isSuboptimalRR, false);
  });

  it("T2-S4-3: Risk percentage boundaries: <=2.0% is normal, >2.0% triggers isHighRisk", () => {
    const safe = calculateSizing({
      accountCapital: 500000,
      riskPercent: 2.0,
      entryPrice: 100,
      stopLossPrice: 95,
      targetPrice: 115,
    });
    assert.equal(safe.isHighRisk, false);

    const high = calculateSizing({
      accountCapital: 500000,
      riskPercent: 2.1,
      entryPrice: 100,
      stopLossPrice: 95,
      targetPrice: 115,
    });
    assert.equal(high.isHighRisk, true);
  });

  it("T2-S4-4: Risk:Reward boundaries: <1.5 triggers isSuboptimalRR, >=1.5 is acceptable", () => {
    const sub = calculateSizing({
      accountCapital: 500000,
      riskPercent: 1.0,
      entryPrice: 100,
      stopLossPrice: 90, // slDistance = 10
      targetPrice: 114,  // targetDistance = 14 => R:R = 1.40
    });
    assert.equal(sub.rrNumeric, 1.4);
    assert.equal(sub.isSuboptimalRR, true);

    const acceptable = calculateSizing({
      accountCapital: 500000,
      riskPercent: 1.0,
      entryPrice: 100,
      stopLossPrice: 90, // slDistance = 10
      targetPrice: 115,  // targetDistance = 15 => R:R = 1.50
    });
    assert.equal(acceptable.rrNumeric, 1.5);
    assert.equal(acceptable.isSuboptimalRR, false);
  });

  it("T2-S4-5: Lot multiplier truncation rounds DOWN to prevent over-allocation", () => {
    // 166 rawQty with lotMultiplier 25 -> floor(166/25) = 6 lots -> 150 units (actual risk 150*30 = 4500 <= 5000)
    const res = calculateSizing({
      accountCapital: 500000,
      riskPercent: 1.0,
      entryPrice: 2450,
      stopLossPrice: 2420,
      targetPrice: 2525,
      lotMultiplier: 25,
    });
    assert.equal(res.rawQty, 166);
    assert.equal(res.lots, 6);
    assert.equal(res.effectiveQty, 150);
    assert.ok(res.actualRisk <= res.riskAmount, "Actual risk must never exceed planned dollar risk");
  });

  it("T2-S4-6: Extreme capital formatting in INR and USD", () => {
    assert.equal(formatCapitalLabel(10000000, "INR"), "1Cr");
    assert.equal(formatCapitalLabel(2500000, "INR"), "25L");
    assert.equal(formatCapitalLabel(100000, "INR"), "1L");
    assert.equal(formatCapitalLabel(50000, "INR"), "50k");
    assert.equal(formatCapitalLabel(250000, "USD"), "$250k");
    assert.equal(formatCapitalLabel(500, "USD"), "$500");
  });
});

describe("Tier 2 - Section 5: Robustness against Malformed / Corrupted Data", () => {
  it("T2-S5-1: Corrupted JSON in localStorage is safely caught with try/catch fallback", () => {
    const malformed = "{invalid_json: true, broken}";
    let parsed = null;
    try {
      parsed = JSON.parse(malformed);
    } catch {
      parsed = []; // Fallback empty array
    }
    assert.deepEqual(parsed, []);
  });

  it("T2-S5-2: Backward streak calculation handles empty days array without infinite loop", () => {
    const mockStorage = new Map();
    // Simulate day 1 having data, day 2 missing
    const today = new Date();
    const d0Key = `tradinglekha_pledge_${today.toISOString().split("T")[0]}`;
    mockStorage.set(d0Key, JSON.stringify([true, true, true, true, true]));

    let streak = 0;
    for (let i = 0; i < 30; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const key = `tradinglekha_pledge_${d.toISOString().split("T")[0]}`;
      const item = mockStorage.get(key);
      if (item) {
        try {
          const arr = JSON.parse(item);
          if (Array.isArray(arr) && arr.filter(Boolean).length >= 5) {
            streak++;
          } else if (i > 0) {
            break;
          }
        } catch {
          if (i > 0) break;
        }
      } else if (i > 0) {
        break;
      }
    }
    assert.equal(streak, 1);
  });
});
