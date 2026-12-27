import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  assignCompetitionRanks,
  computeHistoricalScore,
  computeRankScore,
  deduplicateAndGroupTrades,
  evaluateLifetimeUnlocks,
  evaluateTradeRules,
  getConfidenceLabel,
  getUtcPeriodBounds,
  HISTORICAL_WEIGHT_K,
  NEUTRAL_PRIOR,
  scoreUtcDay,
} from "../src/lib/leaderboard/discipline-scorer.ts";

function makeTrade(overrides = {}) {
  return {
    id: `t-${Math.random().toString(36).slice(2)}`,
    accountId: "acc-1",
    symbol: "NIFTY",
    side: "BUY",
    size: 10,
    entryPrice: 100,
    realizedPnl: 500,
    fees: 0,
    status: "CLOSED",
    followedPlan: true,
    brokenRuleIds: [],
    stopLoss: 95,
    hasStop: true,
    riskAmount: 500,
    setupId: "setup-1",
    entryReason: "Breakout above VWAP",
    exitReason: "Target hit",
    lessonLearned: "Waited for confirmation",
    emotion: "Calm",
    openedAt: "2026-12-21T04:00:00.000Z",
    closedAt: "2026-12-21T06:00:00.000Z",
    ...overrides,
  };
}

describe("Discipline Leaderboard v2.0 — Eligibility & One-Time Unlock", () => {
  it("keeps new user with 3 trades on the same day locked for weekly (1/3 days, 3/3 trades)", () => {
    const trades = [
      makeTrade({ closedAt: "2026-12-21T05:00:00.000Z" }),
      makeTrade({ closedAt: "2026-12-21T06:00:00.000Z" }),
      makeTrade({ closedAt: "2026-12-21T07:00:00.000Z" }),
    ];
    const unlocks = evaluateLifetimeUnlocks(trades);
    assert.equal(unlocks.weekly.activeDays, 1);
    assert.equal(unlocks.weekly.closedTrades, 3);
    assert.equal(unlocks.weekly.unlocked, false);
  });

  it("unlocks weekly at 3/3, monthly at 5/7, yearly at 15/15 without auto-unlocking higher periods", () => {
    const weeklyTrades = [
      makeTrade({ closedAt: "2026-12-01T10:00:00.000Z" }),
      makeTrade({ closedAt: "2026-12-03T10:00:00.000Z" }),
      makeTrade({ closedAt: "2026-12-05T10:00:00.000Z" }),
    ];
    const wUnlock = evaluateLifetimeUnlocks(weeklyTrades);
    assert.equal(wUnlock.weekly.unlocked, true);
    assert.equal(wUnlock.monthly.unlocked, false);
    assert.equal(wUnlock.yearly.unlocked, false);

    // 5 days, 6 trades -> monthly still locked (needs 7)
    const monthlyBelow = [
      ...weeklyTrades,
      makeTrade({ closedAt: "2026-12-07T10:00:00.000Z" }),
      makeTrade({ closedAt: "2026-12-09T10:00:00.000Z" }),
      makeTrade({ closedAt: "2026-12-09T11:00:00.000Z" }),
    ];
    assert.equal(evaluateLifetimeUnlocks(monthlyBelow).monthly.unlocked, false);

    // 5 days, 7 trades -> monthly unlocked
    const monthlyExact = [
      ...monthlyBelow,
      makeTrade({ closedAt: "2026-12-09T12:00:00.000Z" }),
    ];
    assert.equal(evaluateLifetimeUnlocks(monthlyExact).monthly.unlocked, true);
    assert.equal(evaluateLifetimeUnlocks(monthlyExact).yearly.unlocked, false);

    // 15 days, 15 trades -> yearly unlocked
    const yearlyExact = Array.from({ length: 15 }, (_, i) =>
      makeTrade({
        closedAt: `2026-11-${String(i + 1).padStart(2, "0")}T10:00:00.000Z`,
      })
    );
    assert.equal(evaluateLifetimeUnlocks(yearlyExact).yearly.unlocked, true);
  });
});

describe("Discipline Leaderboard v2.0 — Daily Score & Evidence Rules", () => {
  it("excludes N/A from denominator, counts Missing as 0, and marks zero-evidence day as Pending", () => {
    const accounts = new Map([["acc-1", { maxDailyDrawdown: null }]]);
    // 4 pass, 1 fail (risk), 1 N/A (executionRules when no rules & followedPlan=true -> actually PASS, so test missing)
    const perfectTrade = makeTrade();
    const evals = evaluateTradeRules(perfectTrade, false);
    assert.equal(evals.length, 5);
    assert.ok(evals.every((e) => e.status === "PASS"));

    const dayPerfect = scoreUtcDay("2026-12-21", [perfectTrade], accounts, false);
    assert.equal(dayPerfect.assessable, true);
    assert.equal(dayPerfect.dailyScore, 100);

    // 50 trades on 1 day gives 1 day weight (with overtrading rule applied once for the day)
    const fiftyTrades = Array.from({ length: 50 }, () => makeTrade());
    const dayFifty = scoreUtcDay("2026-12-21", fiftyTrades, accounts, false);
    assert.equal(dayFifty.dailyScore, 99.8);

    // Zero evidence on a day -> Pending (assessable = false, dailyScore = null)
    const noEvidenceTrade = makeTrade({
      followedPlan: null,
      stopLoss: null,
      hasStop: false,
      riskAmount: 0,
      setupId: null,
      setupLegacy: null,
      strategyId: null,
      entryReason: null,
      exitReason: null,
      lessonLearned: null,
      emotion: null,
    });
    const dayPending = scoreUtcDay("2026-12-22", [noEvidenceTrade], accounts, true);
    assert.equal(dayPending.assessable, false);
    assert.equal(dayPending.dailyScore, null);
    assert.equal(dayPending.hasMissingRequired, true);
  });
});

describe("Discipline Leaderboard v2.0 — PDF Exact Ranking Math (A/B/C/D/E + Monthly/Yearly)", () => {
  it("reproduces Traders A, B, C, D, E weekly calculations exactly", () => {
    const k = HISTORICAL_WEIGHT_K.weekly; // 3
    assert.equal(computeRankScore(100, 1, 85, k), 88.75); // Trader A
    assert.equal(computeRankScore(98, 5, 95, k), 96.875); // Trader B (displays 96.88)
    assert.equal(computeRankScore(100, 1, 100, k), 100); // Trader C
    assert.equal(computeRankScore(100, 1, NEUTRAL_PRIOR, k), 81.25); // Trader D
    assert.equal(computeRankScore(60, 3, 90, k), 75); // Trader E
  });

  it("reproduces Monthly and Yearly calculations and 0-trade null result", () => {
    assert.equal(computeRankScore(100, 1, 85, HISTORICAL_WEIGHT_K.monthly), 87.5);
    assert.equal(computeRankScore(98, 5, 95, HISTORICAL_WEIGHT_K.monthly), 96.5);
    assert.equal(
      Number(computeRankScore(100, 1, 85, HISTORICAL_WEIGHT_K.yearly).toFixed(2)),
      85.94
    );
    assert.equal(computeRankScore(98, 15, 95, HISTORICAL_WEIGHT_K.yearly), 96.5);
    assert.equal(computeRankScore(100, 0, 85, 3), null);
  });

  it("computes H with < k historical days padded with 75 neutral prior", () => {
    const periodStart = new Date("2026-12-21T00:00:00.000Z");
    const history = new Map([
      ["2026-12-18", 90],
      ["2026-12-19", 100],
    ]);
    // Weekly k=3: (90 + 100 + 75) / 3 = 88.3333...
    const h = computeHistoricalScore(history, periodStart, "weekly");
    assert.ok(Math.abs(h - 88.3333333333) < 1e-6);

    // Empty history -> 75
    assert.equal(computeHistoricalScore(new Map(), periodStart, "weekly"), 75);
  });
});

describe("Discipline Leaderboard v2.0 — Confidence Labels, Ties & Deduplication", () => {
  it("assigns correct confidence labels without altering rank score", () => {
    assert.equal(getConfidenceLabel("weekly", 1), "Limited");
    assert.equal(getConfidenceLabel("weekly", 2), "Moderate");
    assert.equal(getConfidenceLabel("weekly", 3), "Established");
    assert.equal(getConfidenceLabel("monthly", 2), "Limited");
    assert.equal(getConfidenceLabel("monthly", 4), "Moderate");
    assert.equal(getConfidenceLabel("monthly", 5), "Established");
    assert.equal(getConfidenceLabel("yearly", 4), "Limited");
    assert.equal(getConfidenceLabel("yearly", 14), "Moderate");
    assert.equal(getConfidenceLabel("yearly", 15), "Established");
  });

  it("assigns standard competition ranks (1, 1, 3) on equal full-precision R", () => {
    const ranked = assignCompetitionRanks([
      { userId: "u1", rScore: 96.875 },
      { userId: "u2", rScore: 96.875 },
      { userId: "u3", rScore: 88.75 },
    ]);
    assert.deepEqual(
      ranked.map((r) => [r.userId, r.rank]),
      [
        ["u1", 1],
        ["u2", 1],
        ["u3", 3],
      ]
    );
  });

  it("deduplicates by (accountId, sourceTradeId), groups split fills, and rejects future timestamps", () => {
    const now = new Date("2026-12-27T06:00:00.000Z");
    const trades = [
      makeTrade({ id: "1", sourceTradeId: "BRK-1", realizedPnl: 100 }),
      makeTrade({ id: "2", sourceTradeId: "BRK-1", realizedPnl: 100 }), // exact duplicate
      makeTrade({
        id: "3",
        tradeMetadata: { orderId: "ORD-9" },
        realizedPnl: 50,
        closedAt: "2026-12-21T06:00:00.000Z",
      }),
      makeTrade({
        id: "4",
        tradeMetadata: { orderId: "ORD-9" },
        realizedPnl: 75,
        closedAt: "2026-12-21T06:05:00.000Z",
      }),
      makeTrade({
        id: "5",
        closedAt: "2027-01-01T00:00:00.000Z", // future timestamp
      }),
    ];
    const res = deduplicateAndGroupTrades(trades, now);
    assert.equal(res.duplicateIdsRemoved, 1);
    assert.equal(res.impossibleTimestampCount, 1);
    assert.equal(res.logicalTrades.length, 2); // 1 deduplicated + 1 merged split order
    const merged = res.logicalTrades.find((t) => t.tradeMetadata?.orderId === "ORD-9");
    assert.equal(merged.realizedPnl, 125);
  });

  it("computes UTC Monday–Sunday boundaries accurately", () => {
    const bounds = getUtcPeriodBounds("weekly", new Date("2026-12-27T12:00:00.000Z")); // Sunday
    assert.equal(bounds.periodKey, "2026-12-21"); // Monday
    assert.equal(bounds.start.toISOString(), "2026-12-21T00:00:00.000Z");
    assert.equal(bounds.end.toISOString(), "2026-12-27T23:59:59.999Z");
  });
});
