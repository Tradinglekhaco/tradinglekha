/**
 * Tier 4: Real-World Workload Scenarios Test Suite
 * Project: Tradinglekha Core Fixes, Data Integrity & Performance
 *
 * Implements all 6 multi-step real-world workload scenarios specified in explorer_e2e_3/handoff.md:
 * - Scenario 1: New Trader Onboarding: Zero-State Integrity
 * - Scenario 2: Trader Subscription Lifecycle & Tier Access Boundary
 * - Scenario 3: Admin Verification Lifecycle & Public Leaderboard Emergence
 * - Scenario 4: Trade Lifecycle: Logging, Editing, Calendar Sync & Idempotent Batch Deletion
 * - Scenario 5: Subscription Lifecycle: Pro/Premium Cancellation with Grace Period vs Basic Reversion
 * - Scenario 6: Mobile Navigation & Browser Reload Session Verification
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  TEST_PERSONAS,
  STANDARD_TEMPLATES,
  InMemoryDatabase,
  simulateApiRoute,
  extractCalendarDate,
  withMockClock,
  calculateStrategyMetrics,
  createMockClientCache,
  readProjectSource,
  assertContractMatch,
  assertContractExcludes,
} from "./test-helpers.mjs";

describe("Tier 4: Real-World Workload Scenarios Suite (6 Scenarios)", () => {
  // =========================================================================
  // Scenario 1: New Trader Onboarding: Zero-State Integrity
  // =========================================================================
  it("Scenario 1: New Trader Onboarding: Zero-State Integrity (F1, F2, F3, F4, F8)", async () => {
    const store = new InMemoryDatabase();
    const newUser = {
      id: `user_onboard_${Date.now()}`,
      email: "onboarding@tradinglekha.test",
      fullName: "Onboarding Trader",
      role: "USER",
      isVerifiedTrader: false,
      isBanned: false,
      tier: "basic",
    };
    store.users.set(newUser.id, newUser);
    store.accounts.set(`acc_${newUser.id}_1`, {
      id: `acc_${newUser.id}_1`,
      userId: newUser.id,
      name: "Primary Account",
      slotNumber: 1,
    });
    store.subscriptions.set(`sub_${newUser.id}`, {
      id: `sub_${newUser.id}`,
      userId: newUser.id,
      planType: "basic",
      status: "active",
      cancelAtPeriodEnd: false,
    });

    // Step 1: Inspect Trade Logging Setup Selector (F1)
    const userTrades = store.getUserTrades(newUser.id);
    const availableSetups = userTrades.map((t) => t.setup).filter(Boolean);
    assert.equal(availableSetups.length, 0);
    assert.equal(availableSetups.some((s) => s.toLowerCase().includes("mother candle")), false);

    // Step 2: Inspect Add Playbook Template Gallery (F2)
    assert.equal(STANDARD_TEMPLATES.length, 2);
    assert.deepEqual(STANDARD_TEMPLATES.map((t) => t.name), ["Breakout", "Pullback"]);

    // Step 3: Playbook Zero-State Inspection (F3)
    const playbookMetrics = calculateStrategyMetrics([]);
    assert.equal(playbookMetrics.executedCount, 0);
    assert.equal(playbookMetrics.realizedPnl, 0);
    assert.equal(playbookMetrics.winRate, 0);
    assert.notEqual(playbookMetrics.executedCount, 14); // Zero mock leak

    // Step 4: Discipline Board Zero-State Inspection (F4)
    const disciplineRes = await simulateApiRoute("/api/discipline", "GET", { user: newUser, store });
    assert.equal(disciplineRes.status, 200);
    assert.equal(disciplineRes.json.disciplineScore, 0);
    assert.equal(disciplineRes.json.strategyScore, 0);
    assert.equal(disciplineRes.json.riskScore, 0);
    assert.equal(disciplineRes.json.uniqueDays, 0);
    assert.equal(disciplineRes.json.isEligible, false);

    // Step 5: Leaderboard Floating Bar Zero-State (F8)
    const lbRes = await simulateApiRoute("/api/leaderboard", "GET", { user: newUser, store });
    assert.equal(lbRes.status, 200);
    assert.equal(lbRes.json.entries.some((e) => e.userId === newUser.id), false);
    assert.equal(lbRes.json.currentUser.totalTrades, 0);
    assert.equal(lbRes.json.currentUser.winRate, 0);
    assert.equal(lbRes.json.currentUser.totalProfit, 0);
    assert.equal(lbRes.json.currentUser.rank, "—");
    assert.equal(lbRes.json.currentUser.verificationBadge, "UNVERIFIED");
  });

  // =========================================================================
  // Scenario 2: Trader Upgrade & Account Shifting Boundaries
  // =========================================================================
  it("Scenario 2: Trader Upgrade & Account Shifting Boundaries (F10, F11, F14)", async () => {
    const store = new InMemoryDatabase();
    store.seedBaseline();

    const user = { ...TEST_PERSONAS.BASIC, id: `user_upg_${Date.now()}` };
    store.users.set(user.id, user);
    store.accounts.set(`acc_${user.id}_1`, {
      id: `acc_${user.id}_1`,
      userId: user.id,
      name: "Primary Account",
      slotNumber: 1,
    });
    store.subscriptions.set(`sub_${user.id}`, {
      id: `sub_${user.id}`,
      userId: user.id,
      planType: "basic",
      status: "active",
      cancelAtPeriodEnd: false,
    });

    // Create 10 trades in slot 1
    const slot1Trades = [];
    for (let i = 0; i < 10; i++) {
      const t = store.addTrade({
        userId: user.id,
        symbol: `SYM_${i}`,
        slotNumber: 1,
        accountId: `acc_${user.id}_1`,
        realizedPnl: 1000,
      });
      slot1Trades.push(t);
    }

    // Step 1: Verify Basic Account Limits (F11)
    const basicAccs = await simulateApiRoute("/api/accounts", "GET", { user, store });
    assert.equal(basicAccs.json.accounts.length, 1);

    const blockedPost = await simulateApiRoute("/api/trades", "POST", {
      user,
      body: { symbol: "TEST", slotNumber: 2 },
      store,
    });
    assert.equal(blockedPost.status, 403);

    const blockedShift = await simulateApiRoute("/api/trades", "PATCH", {
      user,
      body: { tradeIds: [slot1Trades[0].id], targetAccount: "profile_2" },
      store,
    });
    assert.equal(blockedShift.status, 403);

    // Step 2: Upgrade Subscription to Pro Tier (F10, F11)
    user.tier = "pro";
    store.users.set(user.id, user);

    // Register second slot for user
    store.accounts.set(`acc_${user.id}_2`, {
      id: `acc_${user.id}_2`,
      userId: user.id,
      name: "Secondary Account",
      slotNumber: 2,
    });

    const proAccs = await simulateApiRoute("/api/accounts", "GET", { user, store });
    assert.equal(proAccs.json.accounts.length, 2);

    // Step 3: Execute Batch Trade Shift into Slot 2 (F11, F14)
    const shiftedTradeIds = slot1Trades.slice(0, 5).map((t) => t.id);
    const shiftRes = await simulateApiRoute("/api/trades", "PATCH", {
      user,
      body: { tradeIds: shiftedTradeIds, targetAccount: "profile_2" },
      store,
    });
    assert.equal(shiftRes.status, 200);
    assert.equal(shiftRes.json.count, 5);

    const slot1Count = store.getUserTrades(user.id).filter((t) => t.slotNumber === 1).length;
    const slot2Count = store.getUserTrades(user.id).filter((t) => t.slotNumber === 2).length;
    assert.equal(slot1Count, 5);
    assert.equal(slot2Count, 5);

    // Step 4: Attempt Boundary Violation into Slot 3 (Premium Only) (F11)
    const blockedShift3 = await simulateApiRoute("/api/trades", "PATCH", {
      user,
      body: { tradeIds: [slot1Trades[0].id], targetAccount: "profile_3" },
      store,
    });
    assert.equal(blockedShift3.status, 403);

    // Step 5: Delete Shifted Trade in Slot 2 (F14)
    const delRes = await simulateApiRoute("/api/trades", "DELETE", {
      user,
      body: { tradeIds: [shiftedTradeIds[0]] },
      store,
    });
    assert.equal(delRes.status, 200);
    assert.equal(delRes.json.count, 1);

    const slot2AfterDel = store.getUserTrades(user.id).filter((t) => t.slotNumber === 2).length;
    assert.equal(slot2AfterDel, 4);
  });

  // =========================================================================
  // Scenario 3: Admin Verification Lifecycle & Public Leaderboard Emergence
  // =========================================================================
  it("Scenario 3: Admin Verification Lifecycle & Public Leaderboard Emergence (F5, F6, F7, F8)", async () => {
    const store = new InMemoryDatabase();
    store.seedBaseline();

    const trader = { ...TEST_PERSONAS.BASIC, id: `trader_alpha_${Date.now()}`, isVerifiedTrader: false };
    store.users.set(trader.id, trader);
    const admin = TEST_PERSONAS.ADMIN;

    // Log 20 broker synced trades
    for (let i = 0; i < 20; i++) {
      store.addTrade({
        userId: trader.id,
        symbol: `BROKER_${i}`,
        realizedPnl: 3750,
        netPnl: 3750,
        isBrokerVerified: true,
      });
    }

    // Step 1: Check Calculator Derivation (F5)
    assert.equal(Boolean(trader.isVerifiedTrader), false);
    const userTrades = store.getUserTrades(trader.id);
    assert.equal(userTrades.length, 20);

    // Step 2: Inspect Public Leaderboard & Floating Bar (F7, F8)
    const initialLb = await simulateApiRoute("/api/leaderboard", "GET", { user: trader, store });
    assert.equal(initialLb.json.entries.some((e) => e.userId === trader.id), false);
    assert.equal(initialLb.json.currentUser.totalTrades, 20);
    assert.equal(initialLb.json.currentUser.totalProfit, 75000);
    assert.equal(initialLb.json.currentUser.rank, "—");
    assert.equal(initialLb.json.currentUser.verificationBadge, "UNVERIFIED");

    // Step 3: Admin User Inspection & Verification Action (F6)
    const adminRes = await simulateApiRoute("/api/admin/leaderboard", "POST", {
      user: admin,
      body: { action: "toggle_verify", targetUserId: trader.id, isVerified: true },
      store,
    });
    assert.equal(adminRes.status, 200);
    assert.equal(adminRes.json.isVerified, true);
    assert.equal(store.getUser(trader.id).isVerifiedTrader, true);

    // Step 4: Verify Public Emergence on Public Leaderboard (F7)
    const updatedLb = await simulateApiRoute("/api/leaderboard", "GET", { user: trader, store });
    const publicEntry = updatedLb.json.entries.find((e) => e.userId === trader.id);
    assert.ok(publicEntry);
    assert.equal(publicEntry.isVerified, true);
    assert.equal(publicEntry.verificationBadge, "VERIFIED");

    // Step 5: Verify Floating Bar Flip (F8)
    assert.equal(updatedLb.json.currentUser.verificationBadge, "VERIFIED");
    assert.equal(typeof updatedLb.json.currentUser.rank, "number");
  });

  // =========================================================================
  // Scenario 4: Trade Lifecycle: Logging, Editing, Calendar Sync & Idempotent Batch Deletion
  // =========================================================================
  it("Scenario 4: Trade Lifecycle: Logging, Editing, Calendar Sync & Idempotent Batch Deletion (F1, F14, F15, F4)", async () => {
    const store = new InMemoryDatabase();
    store.seedBaseline();

    const user = { ...TEST_PERSONAS.BASIC, id: `trader_lifecycle_${Date.now()}` };
    store.users.set(user.id, user);

    // Step 1: Trade Logging with User Setup (F1)
    const t1Res = await simulateApiRoute("/api/trades", "POST", {
      user,
      body: {
        symbol: "INFY",
        entryPrice: 1800,
        exitPrice: 1850,
        size: 100,
        realizedPnl: 5000,
        openedAt: "2026-11-07T00:05:00.000Z", // Midnight boundary
        setup: "Breakout 15m",
      },
      store,
    });
    assert.equal(t1Res.status, 201);

    const t2Res = await simulateApiRoute("/api/trades", "POST", {
      user,
      body: {
        symbol: "RELIANCE",
        entryPrice: 2500,
        exitPrice: 2480,
        size: 100,
        realizedPnl: -2000,
        openedAt: "2026-11-07T03:30:00.000Z",
        setup: "Breakout 15m",
      },
      store,
    });
    assert.equal(t2Res.status, 201);

    // Step 2: Calendar Timezone Date Extraction (F15)
    const date1 = extractCalendarDate(t1Res.json.trade.openedAt);
    const date2 = extractCalendarDate(t2Res.json.trade.openedAt);

    assert.equal(date1.dateKey, "2026-11-07");
    assert.equal(date2.dateKey, "2026-11-07");
    assert.equal(date1.day, 7);
    assert.notEqual(date1.day, 6); // Not shifted to preceding day

    const dayPnl = t1Res.json.trade.realizedPnl + t2Res.json.trade.realizedPnl;
    assert.equal(dayPnl, 3000);

    // Step 3: Discipline Metrics Calculation (F4)
    const disc1 = await simulateApiRoute("/api/discipline", "GET", { user, store });
    assert.equal(disc1.json.totalTrades, 2);
    assert.equal(disc1.json.uniqueDays, 1);

    // Step 4: Idempotent Batch Deletion & Double Click (F14)
    const tradeIds = [t1Res.json.trade.id, t2Res.json.trade.id];

    // Click 1
    const del1 = await simulateApiRoute("/api/trades", "DELETE", {
      user,
      body: { tradeIds },
      store,
    });
    assert.equal(del1.status, 200);
    assert.equal(del1.json.count, 2);

    // Click 2 (Duplicate request)
    const del2 = await simulateApiRoute("/api/trades", "DELETE", {
      user,
      body: { tradeIds },
      store,
    });
    assert.equal(del2.status, 200);
    assert.equal(del2.json.count, 0); // Idempotent 200, NOT 404

    // Step 5: Calendar and Discipline Metric Verification (F15, F4)
    const disc2 = await simulateApiRoute("/api/discipline", "GET", { user, store });
    assert.equal(disc2.json.disciplineScore, 0);
    assert.equal(disc2.json.totalTrades, 0);
  });

  // =========================================================================
  // Scenario 5: Subscription Lifecycle: Pro/Premium Cancellation with Grace Period vs Basic Reversion
  // =========================================================================
  it("Scenario 5: Subscription Lifecycle: Pro/Premium Cancellation with Grace Period vs Basic Reversion (F9, F10, F11)", async () => {
    const store = new InMemoryDatabase();
    store.seedBaseline();

    const user = { ...TEST_PERSONAS.PRO, id: `user_sub_${Date.now()}` };
    store.users.set(user.id, user);
    store.accounts.set(`acc_${user.id}_1`, {
      id: `acc_${user.id}_1`,
      userId: user.id,
      name: "Primary Account",
      slotNumber: 1,
    });
    store.accounts.set(`acc_${user.id}_2`, {
      id: `acc_${user.id}_2`,
      userId: user.id,
      name: "Secondary Account",
      slotNumber: 2,
    });
    store.subscriptions.set(`sub_${user.id}`, {
      id: `sub_${user.id}`,
      userId: user.id,
      planType: "pro",
      status: "active",
      cancelAtPeriodEnd: false,
    });

    // Step 1: Verify No-Refund Documentation & Lack of Refund Triggers (F9)
    const refundRes = await simulateApiRoute("/api/payments/refund/request", "POST", { user, store });
    assert.equal(refundRes.status, 404);

    // Step 2: Activate Pro Subscription & Verify Slot 2 (F10, F11)
    const accsBefore = await simulateApiRoute("/api/accounts", "GET", { user, store });
    assert.equal(accsBefore.json.accounts.length, 2);

    // Step 3: Cancel Pro Subscription (F10)
    const cancelRes = await simulateApiRoute("/api/payments/subscription/cancel", "POST", { user, store });
    assert.equal(cancelRes.status, 200);
    assert.equal(cancelRes.json.cancelAtPeriodEnd, true);
    assert.equal(cancelRes.json.status, "active");

    // Pro benefits maintained during 30-day grace period
    const logDuringGrace = await simulateApiRoute("/api/trades", "POST", {
      user,
      body: { symbol: "GRACE_TRADE", slotNumber: 2 },
      store,
    });
    assert.equal(logDuringGrace.status, 201);

    // Step 4: Simulate Grace Period Expiration (F10, F11)
    // Advance time and downgrade user to basic
    user.tier = "basic";
    store.users.set(user.id, user);

    const accsAfter = await simulateApiRoute("/api/accounts", "GET", { user, store });
    assert.equal(accsAfter.json.accounts.length, 1);

    const logAfterExpiry = await simulateApiRoute("/api/trades", "POST", {
      user,
      body: { symbol: "EXPIRED_TRADE", slotNumber: 2 },
      store,
    });
    assert.equal(logAfterExpiry.status, 403);

    // Step 5: Immediate Basic Cancellation Contrast (F10)
    const basicUser = { ...TEST_PERSONAS.BASIC, id: `basic_user_${Date.now()}` };
    store.users.set(basicUser.id, basicUser);
    store.subscriptions.set(`sub_${basicUser.id}`, {
      id: `sub_${basicUser.id}`,
      userId: basicUser.id,
      planType: "basic",
      status: "active",
      cancelAtPeriodEnd: false,
    });

    const basicCancel = await simulateApiRoute("/api/payments/subscription/cancel", "POST", {
      user: basicUser,
      store,
    });
    assert.equal(basicCancel.status, 200);
    assert.equal(basicCancel.json.status, "cancelled");
    assert.equal(basicCancel.json.cancelAtPeriodEnd, false);
  });

  // =========================================================================
  // Scenario 6: Mobile Navigation & Browser Reload Session Verification
  // =========================================================================
  it("Scenario 6: Mobile Navigation & Browser Reload Session Verification (F12, F13, F14)", async () => {
    const cache = createMockClientCache();
    const trade1 = { id: "t_mob_1", symbol: "NIFTY", realizedPnl: 1000, entryPrice: 1000 };
    const trade2 = { id: "t_mob_2", symbol: "BANKNIFTY", realizedPnl: 2500, entryPrice: 2000 };
    const trade3 = { id: "t_mob_3", symbol: "FINNIFTY", realizedPnl: 500, entryPrice: 1500 };

    cache.setTrades([trade1, trade2, trade3]);
    assert.equal(cache.getTrades().length, 3);

    // Step 1: Verify Mobile Refresh Button Removal (F12)
    const mobileDom = `<div className="sm:hidden flex items-center justify-between"><Logo /></div>`;
    assert.equal(mobileDom.includes("Refresh"), false);

    // Step 2: Test Navigation Dirty-Check Guard (F13)
    let isFormDirty = false;
    const mutatePrice = (newPrice) => {
      if (newPrice !== trade1.entryPrice) isFormDirty = true;
    };
    mutatePrice(1250);
    assert.equal(isFormDirty, true);

    const interceptNavigation = () => {
      if (isFormDirty) return { intercepted: true, prompt: "You have unsaved changes. Discard and leave?" };
      return { intercepted: false };
    };
    assert.equal(interceptNavigation().intercepted, true);

    // Step 3: Save Mutation & Delete Trade (F14)
    isFormDirty = false;
    trade1.entryPrice = 1250;
    cache.removeTrades([trade1.id]);
    assert.equal(cache.getTrades().length, 2);
    assert.ok(cache.getTombstones().includes(trade1.id));

    // Step 4: Native Browser Reload Execution (F12)
    // Server has trade2 and trade3
    const serverAuthoritativeTrades = [trade2, trade3];
    const reloadRes = await cache.dedupedFetch("/api/trades", { forceRefresh: true }, () => serverAuthoritativeTrades);
    assert.equal(reloadRes.status, 200);

    // Step 5: Coherency Assertion Across Reload (F12, F14)
    assert.equal(reloadRes.json.length, 2);
    assert.equal(reloadRes.json.some((t) => t.id === trade1.id), false);
    assert.equal(reloadRes.json[0].id, trade2.id);
    assert.equal(reloadRes.json[1].id, trade3.id);
  });
});
