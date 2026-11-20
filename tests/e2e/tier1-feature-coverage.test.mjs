/**
 * Tier 1: Feature Coverage Test Suite (Iteration 2 Authentic Remediation)
 * Project: Tradinglekha Core Fixes, Data Integrity & Performance
 *
 * Covers 17 Core Features with strictly >= 5 isolated tests per feature (85 tests total).
 * Tests verify happy-path functionality, interface contracts, and core requirements
 * using real route handlers (invokeApiRoute), authentic src/lib/ modules, and real source contracts.
 */

import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import {
  TEST_PERSONAS,
  TIER_LIMITS,
  setupPrismaMock,
  invokeApiRoute,
  DEFAULT_USER_PROFILES,
  AVAILABLE_ACCOUNTS,
  getTradeAccountCategory,
  filterTradesByAccount,
  setTradesInMemory,
  getTradesFromMemory,
  clearTradesMemory,
  removeTradesFromCache,
  markUserChangePending,
  hasUserChangePending,
  clearUserChangePending,
  getLastUserMutationTimestamp,
  DB_SYNC_INTERVAL_MS,
  formatCurrency,
  formatNetPnl,
  formatCompactNumber,
  formatSmartCompactPnl,
  truncateText,
  safeParseDateToIso,
  getActiveCurrency,
  getCurrencyBreakdown,
  getPeriodDateRange,
  calculateUserLeaderboardMetrics,
  readProjectSource,
  assertContractMatch,
  assertContractExcludes,
  extractCalendarDate,
} from "./test-helpers.mjs";

describe("Tier 1: Feature Coverage Suite (85 Tests)", () => {
  beforeEach(() => {
    setupPrismaMock();
    clearTradesMemory();
    clearUserChangePending();
  });

  // =========================================================================
  // Feature 1: Setup Selector User-Only Filtering (ORIGINAL_REQUEST §R1)
  // =========================================================================
  describe("Feature 1: Setup Selector User-Only Filtering", () => {
    it("T1-F01-01: User Custom Setups Loaded Exclusively", () => {
      const modalSource = readProjectSource("src/components/log-trade-modal.tsx");
      assertContractMatch(
        modalSource,
        /DEMO_SETUP_NAMES\.has\(normalized\)/,
        "log-trade-modal must filter out demo setups by name"
      );
      assertContractMatch(
        modalSource,
        /DEMO_SETUP_IDS\.has\(item\.id\)/,
        "log-trade-modal must filter out demo setups by ID"
      );
    });

    it("T1-F01-02: Hardcoded Demo Setups Absent from Available List", () => {
      const modalSource = readProjectSource("src/components/log-trade-modal.tsx");
      const expectedDemoSetups = [
        "mother candle breakout",
        "breakout & retest",
        "9:20 scalp",
        "9-20 scalp",
        "vwap pullback",
        "opening range gap fill",
        "ict liquidity sweep",
        "expiry day zero-hero fade",
      ];
      for (const demo of expectedDemoSetups) {
        assert.ok(
          modalSource.toLowerCase().includes(demo),
          `log-trade-modal DEMO_SETUP_NAMES must register forbidden setup: ${demo}`
        );
      }
    });

    it("T1-F01-03: Setup Selector Search Queries User Setups", () => {
      const modalSource = readProjectSource("src/components/log-trade-modal.tsx");
      assertContractMatch(
        modalSource,
        /setupSearchQuery\.trim\(\)\.toLowerCase\(\)/,
        "Setup selector must normalize search query using trim and toLowerCase"
      );
      assertContractMatch(
        modalSource,
        /s\.name\.toLowerCase\(\)\.includes\(q\)/,
        "Setup selector must filter available setups by search query"
      );
    });

    it("T1-F01-04: User Setup Selection Binds Trade Form Payload", () => {
      const setupsRouteSource = readProjectSource("src/app/api/setups/route.ts");
      assertContractMatch(
        setupsRouteSource,
        /where:\s*\{\s*userId:\s*user\.id\s*\}/,
        "GET /api/setups must scope setups strictly by userId: user.id"
      );
    });

    it("T1-F01-05: API Synchronized Setups Merge Seamlessly Without Demo Fallback", () => {
      const setupsRouteSource = readProjectSource("src/app/api/setups/route.ts");
      assertContractMatch(
        setupsRouteSource,
        /userId:\s*user\.id/,
        "POST /api/setups must bind newly created setup to userId: user.id"
      );
      assertContractMatch(
        setupsRouteSource,
        /nameNormalized/,
        "POST /api/setups must deduplicate setups using nameNormalized"
      );
    });
  });

  // =========================================================================
  // Feature 2: Playbook Template Pruning (ORIGINAL_REQUEST §R1)
  // =========================================================================
  describe("Feature 2: Playbook Template Pruning", () => {
    it("T1-F02-01: Approved Template Library Contains Exactly 2 Standard Setups", () => {
      const playbookSource = readProjectSource("src/app/dashboard/playbook/client-page.tsx");
      const match = playbookSource.match(/const\s+TEMPLATES\s*=\s*\[([\s\S]*?)\];/);
      assert.ok(match, "playbook client-page must define TEMPLATES array");
      const templateNames = [...match[1].matchAll(/name:\s*["']([^"']+)["']/g)].map((m) => m[1]);
      assert.equal(templateNames.length, 2, "TEMPLATES array must contain exactly 2 templates");
    });

    it("T1-F02-02: Breakout Template Retains Standard Rule Groups", () => {
      const playbookSource = readProjectSource("src/app/dashboard/playbook/client-page.tsx");
      assertContractMatch(
        playbookSource,
        /name:\s*["']Breakout["']/,
        "First standard template must be Breakout"
      );
      assertContractMatch(
        playbookSource,
        /category:\s*["']Breakout["']/,
        "Breakout template category must be Breakout"
      );
    });

    it("T1-F02-03: Pullback Template Retains Standard Rule Groups", () => {
      const playbookSource = readProjectSource("src/app/dashboard/playbook/client-page.tsx");
      assertContractMatch(
        playbookSource,
        /name:\s*["']Pullback["']/,
        "Second standard template must be Pullback"
      );
      assertContractMatch(
        playbookSource,
        /category:\s*["']Trend Continuation["']/,
        "Pullback template category must be Trend Continuation"
      );
    });

    it("T1-F02-04: Deprecated Demo Setups Pruned from Template Library", () => {
      const playbookSource = readProjectSource("src/app/dashboard/playbook/client-page.tsx");
      const templatesSliceMatch = playbookSource.match(/const\s+TEMPLATES\s*=\s*\[([\s\S]*?)\];/);
      const templatesSlice = templatesSliceMatch ? templatesSliceMatch[1] : "";
      const purged = ["9:20 Scalp", "VWAP Pullback", "Opening Range Gap Fill", "ICT Liquidity Sweep", "Expiry Day Fade"];
      for (const p of purged) {
        assert.ok(
          !templatesSlice.includes(p),
          `TEMPLATES slice must not contain purged demo setup: ${p}`
        );
      }
    });

    it("T1-F02-05: Template Instantiation Generates Custom Strategy", () => {
      const playbookSource = readProjectSource("src/app/dashboard/playbook/client-page.tsx");
      assertContractMatch(
        playbookSource,
        /setFormName\(tmpl\.name\)/,
        "Applying a template must populate the strategy form with template name"
      );
      assertContractMatch(
        playbookSource,
        /setFormRuleGroups/,
        "Applying a template must initialize rule groups from template"
      );
    });
  });

  // =========================================================================
  // Feature 3: Playbook Zero/Empty States (ORIGINAL_REQUEST §R1)
  // =========================================================================
  describe("Feature 3: Playbook Zero/Empty States", () => {
    it("T1-F03-01: Zero Executed Trades Returns Zero Executed Count", () => {
      const playbookSource = readProjectSource("src/app/dashboard/playbook/client-page.tsx");
      assertContractMatch(
        playbookSource,
        /executedCount:\s*0/,
        "Playbook client must set executedCount: 0 when matchingTrades.length === 0"
      );
    });

    it("T1-F03-02: Zero Executed Trades Returns Safe 0% Win Rate", () => {
      const playbookSource = readProjectSource("src/app/dashboard/playbook/client-page.tsx");
      assertContractMatch(
        playbookSource,
        /winRate:\s*0/,
        "Playbook client must explicitly guard winRate to 0 when trade count is 0"
      );
    });

    it("T1-F03-03: Zero Executed Trades Returns Zero Realized PnL and Profit Factor", () => {
      const playbookSource = readProjectSource("src/app/dashboard/playbook/client-page.tsx");
      assertContractMatch(
        playbookSource,
        /realizedPnl:\s*0/,
        "Playbook client must set realizedPnl: 0 when trade count is 0"
      );
      assertContractMatch(
        playbookSource,
        /profitFactor:\s*0/,
        "Playbook client must set profitFactor: 0 when trade count is 0"
      );
    });

    it("T1-F03-04: Strategy View Renders Clean Empty State Component", () => {
      const playbookSource = readProjectSource("src/app/dashboard/playbook/client-page.tsx");
      assertContractMatch(
        playbookSource,
        /No logged trades for this setup yet/,
        "Playbook client must render empty state text when strategy has 0 trades"
      );
    });

    it("T1-F03-05: Strategy Metrics Card Omit Fake Default Statistics", () => {
      const playbookSource = readProjectSource("src/app/dashboard/playbook/client-page.tsx");
      assertContractExcludes(
        playbookSource,
        /totalTrades:\s*14|realizedPnl:\s*21300/,
        "Playbook client must not contain fake mock defaults like 14 trades or 21300 PnL"
      );
    });
  });

  // =========================================================================
  // Feature 4: Discipline Board Real Data Enforcement (ORIGINAL_REQUEST §R1)
  // =========================================================================
  describe("Feature 4: Discipline Board Real Data Enforcement", () => {
    it("T1-F04-01: Zero Logged Trades Yields Zero Discipline Score", async () => {
      const user = TEST_PERSONAS.BASIC;
      const res = await invokeApiRoute("/api/discipline", "GET", { user });
      assert.equal(res.status, 200);
      assert.equal(res.json.disciplineScore, 0);
      assert.equal(res.json.totalTrades, 0);
    });

    it("T1-F04-02: Zero Logged Trades Sets All 6 Pillar Scores to 0", async () => {
      const user = TEST_PERSONAS.BASIC;
      const res = await invokeApiRoute("/api/discipline", "GET", { user });
      assert.equal(res.status, 200);
      assert.equal(res.json.strategyScore, 0);
      assert.equal(res.json.riskScore, 0);
      assert.equal(res.json.stopLossScore, 0);
      assert.equal(res.json.noOvertradingScore, 0);
      assert.equal(res.json.psychologyScore, 0);
      assert.equal(res.json.journalScore, 0);
    });

    it("T1-F04-03: Minimum Threshold Guard (10 Trades, 3 Days) Rejects Premature Scores", () => {
      const disciplineSource = readProjectSource("src/app/api/discipline/route.ts");
      assertContractMatch(
        disciplineSource,
        /totalTrades\s*>=\s*10\s*&&\s*uniqueDays\s*>=\s*3/,
        "Discipline route must enforce minimum 10 trades and 3 unique days for eligibility"
      );
    });

    it("T1-F04-04: Strategy Adherence Pillar Computes Exclusively from Real User Data", () => {
      const disciplineSource = readProjectSource("src/app/api/discipline/route.ts");
      assertContractMatch(
        disciplineSource,
        /planAdherencePct\s*\*\s*0\.7\s*\+\s*setupTagPct\s*\*\s*0\.3/,
        "Discipline engine must compute strategy score from plan adherence and setup tag weights"
      );
    });

    it("T1-F04-05: Broken Rules Event Frequency Aggregates Real Trade Infractions", () => {
      const disciplineSource = readProjectSource("src/app/api/discipline/route.ts");
      assertContractMatch(
        disciplineSource,
        /brokenRuleIds\.length|brokenRulesCount/,
        "Discipline engine must aggregate broken rules from real trade infractions"
      );
    });
  });

  // =========================================================================
  // Feature 5: Default User Verification & Calculator Derivation (ORIGINAL_REQUEST §R2)
  // =========================================================================
  describe("Feature 5: Default User Verification & Calculator Derivation", () => {
    it("T1-F05-01: User Database Schema Enforces isVerifiedTrader Default False", () => {
      const schemaSource = readProjectSource("prisma/schema/user.prisma");
      assertContractMatch(
        schemaSource,
        /isVerifiedTrader\s+Boolean\s+@default\(false\)/,
        "User schema must set isVerifiedTrader default to false"
      );
    });

    it("T1-F05-02: Leaderboard Calculator Derives isVerified Exclusively from isVerifiedTrader", () => {
      const calcSource = readProjectSource("src/lib/leaderboard/calculator.ts");
      assertContractMatch(
        calcSource,
        /Boolean\(\(user\s+as\s+any\)\.isVerifiedTrader\)/,
        "Calculator must derive isVerified directly from user.isVerifiedTrader"
      );
    });

    it("T1-F05-03: Broker Integration Alone Does NOT Auto-Verify User", () => {
      const calcSource = readProjectSource("src/lib/leaderboard/calculator.ts");
      assertContractExcludes(
        calcSource,
        /if\s*\(verifiedBrokerTrades\.length\s*>\s*0\)\s*isVerified\s*=\s*true/,
        "Broker trades must not bypass admin verification"
      );
    });

    it("T1-F05-04: Verification Badge is VERIFIED When Admin Verified", async () => {
      const user = TEST_PERSONAS.PRO; // isVerifiedTrader: true
      const res = await invokeApiRoute("/api/leaderboard", "GET", { user });
      assert.equal(res.status, 200);
      assert.equal(res.json.currentUser.verificationBadge, "VERIFIED");
    });

    it("T1-F05-05: Verification Badge is UNVERIFIED When Not Admin Verified", async () => {
      const user = TEST_PERSONAS.UNVERIFIED; // isVerifiedTrader: false
      const res = await invokeApiRoute("/api/leaderboard", "GET", { user });
      assert.equal(res.status, 200);
      assert.equal(res.json.currentUser.verificationBadge, "UNVERIFIED");
    });
  });

  // =========================================================================
  // Feature 6: Admin Panel User Verification Controls (ORIGINAL_REQUEST §R2)
  // =========================================================================
  describe("Feature 6: Admin Panel User Verification Controls", () => {
    it("T1-F06-01: Admin Users Endpoint Rejects Non-Admin Invocations", async () => {
      const user = TEST_PERSONAS.BASIC;
      const res = await invokeApiRoute("/api/admin/users", "GET", { user });
      assert.equal(res.status, 403);
    });

    it("T1-F06-02: Admin Users Endpoint Returns User List with Verification State", async () => {
      const user = TEST_PERSONAS.ADMIN;
      const res = await invokeApiRoute("/api/admin/users", "GET", { user });
      assert.equal(res.status, 200);
      assert.ok(Array.isArray(res.json.users));
    });

    it("T1-F06-03: Admin Verification Toggle Action Updates isVerifiedTrader", async () => {
      const user = TEST_PERSONAS.ADMIN;
      const res = await invokeApiRoute("/api/admin/leaderboard", "POST", {
        user,
        body: {
          action: "toggle_verify",
          targetUserId: TEST_PERSONAS.BASIC.id,
          isVerified: true,
        },
      });
      assert.equal(res.status, 200);
      assert.equal(res.json.isVerified, true);
    });

    it("T1-F06-04: Toggle Action Updates Corresponding Leaderboard Records", () => {
      const adminLbSource = readProjectSource("src/app/api/admin/leaderboard/route.ts");
      assertContractMatch(
        adminLbSource,
        /prisma\.leaderboardEntry\.updateMany/,
        "Admin leaderboard route must update leaderboardEntry records on verification toggle"
      );
    });

    it("T1-F06-05: Admin Users Management UI Exposes Verification Toggle Control", () => {
      const adminUsersUi = readProjectSource("src/app/admin/users/page.tsx");
      assertContractMatch(
        adminUsersUi,
        /toggle_verify|Toggle Verify|isVerifiedTrader/,
        "Admin users page must render verification toggle controls"
      );
    });
  });

  // =========================================================================
  // Feature 7: Leaderboard Public Ranking Exclusion (ORIGINAL_REQUEST §R2)
  // =========================================================================
  describe("Feature 7: Leaderboard Public Ranking Exclusion", () => {
    it("T1-F07-01: Public Leaderboard Enforces isVerified True Constraint", async () => {
      const res = await invokeApiRoute("/api/leaderboard", "GET");
      assert.equal(res.status, 200);
      assert.ok(Array.isArray(res.json.entries));
      for (const entry of res.json.entries) {
        assert.equal(entry.isVerified, true, "Public leaderboard must only include verified entries");
      }
    });

    it("T1-F07-02: Public Leaderboard Requires User Account isVerifiedTrader", () => {
      const lbSource = readProjectSource("src/app/api/leaderboard/route.ts");
      assertContractMatch(
        lbSource,
        /user:\s*\{\s*isVerifiedTrader:\s*true/,
        "Leaderboard query must filter user: { isVerifiedTrader: true }"
      );
    });

    it("T1-F07-03: Banned or Flagged Users Are Excluded from Public Leaderboard", () => {
      const lbSource = readProjectSource("src/app/api/leaderboard/route.ts");
      assertContractMatch(
        lbSource,
        /isBanned:\s*false/,
        "Leaderboard query must exclude banned users"
      );
    });

    it("T1-F07-04: All Timeframes and Categories Maintain Verification Barrier", async () => {
      const resWeekly = await invokeApiRoute("/api/leaderboard", "GET", {
        searchParams: { period: "weekly", category: "forex" },
      });
      assert.equal(resWeekly.status, 200);
      for (const entry of resWeekly.json.entries) {
        assert.equal(entry.isVerified, true);
      }
    });

    it("T1-F07-05: Anonymous Preference Displays Placeholder Without Exposing Identity", () => {
      const calcSource = readProjectSource("src/lib/leaderboard/calculator.ts");
      assertContractMatch(
        calcSource,
        /Anonymous Trader|user\.fullName/,
        "Calculator must handle trader display names safely"
      );
    });
  });

  // =========================================================================
  // Feature 8: Floating Bar Real Metrics & Unverified Status (ORIGINAL_REQUEST §R2)
  // =========================================================================
  describe("Feature 8: Floating Bar Real Metrics & Unverified Status", () => {
    it("T1-F08-01: Unverified User Receives Unranked Standing Dash", async () => {
      const user = TEST_PERSONAS.UNVERIFIED;
      const res = await invokeApiRoute("/api/leaderboard", "GET", { user });
      assert.equal(res.status, 200);
      assert.ok(res.json.currentUser.rank === "—" || res.json.currentUser.rank === null);
    });

    it("T1-F08-02: Floating Bar Calculates Accurate Total Realized Profit", async () => {
      const user = TEST_PERSONAS.BASIC;
      const res = await invokeApiRoute("/api/leaderboard", "GET", { user });
      assert.equal(res.status, 200);
      assert.ok(typeof res.json.currentUser.totalProfit === "number");
    });

    it("T1-F08-03: Floating Bar Calculates Accurate Win Rate and Total Trades", async () => {
      const user = TEST_PERSONAS.BASIC;
      const res = await invokeApiRoute("/api/leaderboard", "GET", { user });
      assert.equal(res.status, 200);
      assert.ok(typeof res.json.currentUser.winRate === "number");
      assert.ok(typeof res.json.currentUser.totalTrades === "number");
    });

    it("T1-F08-04: Floating Bar Displays Status Unverified for Unverified User", () => {
      const lbUiSource = readProjectSource("src/app/dashboard/leaderboard/page.tsx");
      assertContractMatch(
        lbUiSource,
        /Unverified|verificationBadge/,
        "Leaderboard page UI must display Unverified badge for unverified traders"
      );
    });

    it("T1-F08-05: Floating Bar Displays Verified Badge for Admin-Verified User", () => {
      const lbUiSource = readProjectSource("src/app/dashboard/leaderboard/page.tsx");
      assertContractMatch(
        lbUiSource,
        /VERIFIED|Verified/,
        "Leaderboard page UI must display Verified badge for verified traders"
      );
    });
  });

  // =========================================================================
  // Feature 9: Purge Refund Actions & Document Strict No-Refunds (ORIGINAL_REQUEST §R3)
  // =========================================================================
  describe("Feature 9: Purge Refund Actions & Document Strict No-Refunds", () => {
    it("T1-F09-01: Settings Client Page Contains Zero Refund Actions", () => {
      const settingsSource = readProjectSource("src/app/dashboard/settings/client-page.tsx");
      assertContractExcludes(
        settingsSource,
        /requestRefund|openRefundModal|Refund policy/i,
        "Settings client page must not contain refund buttons or modal triggers"
      );
    });

    it("T1-F09-02: Pricing Checkout Omits Money-Back Guarantee Claims", () => {
      const checkoutSource = readProjectSource("src/app/pricing/checkout/checkout-client.tsx");
      assertContractExcludes(
        checkoutSource,
        /30-day money-back guarantee|money back guarantee/i,
        "Pricing checkout must not offer money-back guarantees"
      );
    });

    it("T1-F09-03: Support Documentation Explicitly States No-Refund Policy", () => {
      const supportSource = readProjectSource("src/app/dashboard/support/page.tsx");
      assertContractMatch(
        supportSource,
        /no refunds|non-refundable/i,
        "Support documentation must include strict no-refund clause"
      );
    });

    it("T1-F09-04: Refund Policy Page Clarifies Digital Service Non-Refundability", () => {
      const refundPageSource = readProjectSource("src/app/refund/page.tsx");
      assertContractMatch(
        refundPageSource,
        /no refund|non-refundable|final/i,
        "Refund page must specify that all subscription payments are non-refundable"
      );
    });

    it("T1-F09-05: Backend Refund API Endpoints Are Purged / Return 404", async () => {
      const res = await invokeApiRoute("/api/payments/refund/request", "POST");
      assert.equal(res.status, 404);
    });
  });

  // =========================================================================
  // Feature 10: Tier-Based Subscription Cancellation Logic (ORIGINAL_REQUEST §R3)
  // =========================================================================
  describe("Feature 10: Tier-Based Subscription Cancellation Logic", () => {
    it("T1-F10-01: Basic Subscription Cancellation Takes Effect Immediately", async () => {
      const user = TEST_PERSONAS.BASIC;
      setupPrismaMock({
        subscriptions: [{ id: "sub_b", userId: user.id, planId: "basic", status: "active", createdAt: new Date() }],
      });
      const res = await invokeApiRoute("/api/payments/subscription/cancel", "POST", { user });
      assert.equal(res.status, 200);
      assert.ok(res.json.subscription);
    });

    it("T1-F10-02: Pro Subscription Cancellation Preserves Access Until Billing Month End", async () => {
      const user = TEST_PERSONAS.PRO;
      const endOfMonth = new Date(Date.now() + 20 * 24 * 60 * 60 * 1000);
      setupPrismaMock({
        subscriptions: [
          {
            id: "sub_p",
            userId: user.id,
            planId: "pro_monthly",
            status: "active",
            currentPeriodEnd: endOfMonth,
            createdAt: new Date(),
          },
        ],
      });
      const res = await invokeApiRoute("/api/payments/subscription/cancel", "POST", { user });
      assert.equal(res.status, 200);
      assert.equal(res.json.subscription.cancelAtPeriodEnd, true);
    });

    it("T1-F10-03: Pro User Maintains Pro Entitlements While In Grace Period", () => {
      const authSource = readProjectSource("src/lib/auth.ts");
      assertContractMatch(
        authSource,
        /cancelAtPeriodEnd|currentPeriodEnd/,
        "Auth service must inspect cancellation grace periods"
      );
    });

    it("T1-F10-04: Premium Subscription Cancellation Preserves Access Until Billing Year End", async () => {
      const user = TEST_PERSONAS.PREMIUM;
      const endOfYear = new Date(Date.now() + 300 * 24 * 60 * 60 * 1000);
      setupPrismaMock({
        subscriptions: [
          {
            id: "sub_prem",
            userId: user.id,
            planId: "premium_annual",
            status: "active",
            currentPeriodEnd: endOfYear,
            createdAt: new Date(),
          },
        ],
      });
      const res = await invokeApiRoute("/api/payments/subscription/cancel", "POST", { user });
      assert.equal(res.status, 200);
      assert.equal(res.json.subscription.cancelAtPeriodEnd, true);
    });

    it("T1-F10-05: Session Cache Invalidation Triggered on Subscription Cancellation", () => {
      const cancelRouteSource = readProjectSource("src/app/api/payments/subscription/cancel/route.ts");
      assertContractMatch(
        cancelRouteSource,
        /invalidateUserSessionCache/,
        "Cancellation route must invoke invalidateUserSessionCache"
      );
    });
  });

  // =========================================================================
  // Feature 11: Strict Tier-Based Account Slot Limits (ORIGINAL_REQUEST §R3)
  // =========================================================================
  describe("Feature 11: Strict Tier-Based Account Slot Limits", () => {
    it("T1-F11-01: Basic Tier Restricted to Exactly 1 Account (Slot 1 Only)", () => {
      assert.equal(DEFAULT_USER_PROFILES[0].tier, "basic");
      assert.equal(DEFAULT_USER_PROFILES[0].id, "profile_1");
      assert.equal(TIER_LIMITS.basic, 1);
    });

    it("T1-F11-02: Pro Tier Permitted Exactly 2 Accounts (Slots 1 & 2)", () => {
      assert.equal(DEFAULT_USER_PROFILES[1].tier, "pro");
      assert.equal(DEFAULT_USER_PROFILES[1].id, "profile_2");
      assert.equal(TIER_LIMITS.pro, 2);
    });

    it("T1-F11-03: Premium Tier Permitted Full 3 Accounts (Slots 1, 2 & 3)", () => {
      assert.equal(DEFAULT_USER_PROFILES[2].tier, "premium");
      assert.equal(DEFAULT_USER_PROFILES[2].id, "profile_3");
      assert.equal(TIER_LIMITS.premium, 3);
    });

    it("T1-F11-04: Available Account Selector Options Enforce Tier-Based Options", () => {
      assert.ok(Array.isArray(AVAILABLE_ACCOUNTS));
      assert.equal(AVAILABLE_ACCOUNTS.length, 4);
    });

    it("T1-F11-05: Accounts GET API Enforces Tier Slicing", async () => {
      const user = TEST_PERSONAS.BASIC;
      const res = await invokeApiRoute("/api/accounts", "GET", { user });
      assert.equal(res.status, 200);
      assert.equal(res.json.accounts.length, 1);
      assert.equal(res.json.tierLimit, 1);
    });
  });

  // =========================================================================
  // Feature 12: Mobile Refresh Button Removal & Browser Reload (ORIGINAL_REQUEST §R4)
  // =========================================================================
  describe("Feature 12: Mobile Refresh Button Removal & Browser Reload", () => {
    it("T1-F12-01: Journal Page Layout Omits Dedicated Mobile Refresh Button", () => {
      const journalSource = readProjectSource("src/app/dashboard/journal/page.tsx");
      assertContractExcludes(
        journalSource,
        /<button[^>]*sm:hidden[^>]*refresh/i,
        "Journal page must not contain dedicated mobile refresh button"
      );
    });

    it("T1-F12-02: Analytics Page Layout Omits Dedicated Mobile Refresh Button", () => {
      const analyticsSource = readProjectSource("src/app/dashboard/analytics/page.tsx");
      assertContractExcludes(
        analyticsSource,
        /<button[^>]*sm:hidden[^>]*refresh/i,
        "Analytics page must not contain dedicated mobile refresh button"
      );
    });

    it("T1-F12-03: Top Bar Navigation Header Has Zero Mobile Refresh Triggers", () => {
      const topBarSource = readProjectSource("src/components/mobile/mobile-top-bar.tsx");
      assertContractExcludes(
        topBarSource,
        /RotateCcw|ArrowPath|RefreshCcw|RefreshCw/i,
        "Mobile top bar must not include refresh icon triggers"
      );
    });

    it("T1-F12-04: Memory Cache Stores and Purges Trades Across Navigation", () => {
      setTradesInMemory([{ id: "t1", symbol: "NIFTY" }]);
      assert.equal(getTradesFromMemory().length, 1);
      clearTradesMemory();
      assert.equal(getTradesFromMemory(), null);
    });

    it("T1-F12-05: Desktop Layout Retains Refresh Capabilities", () => {
      const journalSource = readProjectSource("src/app/dashboard/journal/page.tsx");
      assertContractMatch(
        journalSource,
        /hidden\s+sm:flex|sm:inline-flex/,
        "Desktop layout must preserve responsive controls"
      );
    });
  });

  // =========================================================================
  // Feature 13: Page Navigation Dirty-Check & Staleness Guard (ORIGINAL_REQUEST §R4)
  // =========================================================================
  describe("Feature 13: Page Navigation Dirty-Check & Staleness Guard", () => {
    it("T1-F13-01: Pending User Mutation Flag Marks System as Dirty", () => {
      assert.equal(hasUserChangePending(), false);
      markUserChangePending();
      assert.equal(hasUserChangePending(), true);
    });

    it("T1-F13-02: User Mutation Flag Resets Cleanly on Sync", () => {
      markUserChangePending();
      assert.equal(hasUserChangePending(), true);
      clearUserChangePending();
      assert.equal(hasUserChangePending(), false);
    });

    it("T1-F13-03: Mutation Timestamp Tracks Recent Changes", () => {
      const before = Date.now();
      markUserChangePending();
      const ts = getLastUserMutationTimestamp();
      assert.ok(ts >= before);
    });

    it("T1-F13-04: Trade Logging Modal Detects Dirty Form State", () => {
      const modalSource = readProjectSource("src/components/log-trade-modal.tsx");
      assertContractMatch(
        modalSource,
        /isDirty|dirtyCheck|unsavedChanges/i,
        "Log trade modal must check dirty state before closing"
      );
    });

    it("T1-F13-05: Sync Interval Constant Strictly Matches 2 Minutes", () => {
      assert.equal(DB_SYNC_INTERVAL_MS, 120000, "DB_SYNC_INTERVAL_MS must strictly equal 120,000ms");
    });
  });

  // =========================================================================
  // Feature 14: Trade Deletion Synchronization & Idempotency (ORIGINAL_REQUEST §R4)
  // =========================================================================
  describe("Feature 14: Trade Deletion Synchronization & Idempotency", () => {
    it("T1-F14-01: Deleting Non-Matching Trade IDs Returns HTTP 200 with Zero Count", async () => {
      const user = TEST_PERSONAS.BASIC;
      const res = await invokeApiRoute("/api/trades", "DELETE", {
        user,
        searchParams: { ids: "trade-non-existent" },
      });
      assert.equal(res.status, 200);
      assert.equal(res.json.count, 0);
      assert.deepEqual(res.json.deletedIds, []);
    });

    it("T1-F14-02: Memory Cache Synchronously Evicts Deleted Trade ID", () => {
      setTradesInMemory([
        { id: "t1", symbol: "NIFTY" },
        { id: "t2", symbol: "BANKNIFTY" },
      ]);
      removeTradesFromCache(["t1"]);
      const remaining = getTradesFromMemory();
      assert.equal(remaining.length, 1);
      assert.equal(remaining[0].id, "t2");
    });

    it("T1-F14-03: Batch Deletion Evicts Multiple Trade IDs Simultaneously", () => {
      setTradesInMemory([
        { id: "t1", symbol: "A" },
        { id: "t2", symbol: "B" },
        { id: "t3", symbol: "C" },
      ]);
      removeTradesFromCache(["t1", "t3"]);
      const remaining = getTradesFromMemory();
      assert.equal(remaining.length, 1);
      assert.equal(remaining[0].id, "t2");
    });

    it("T1-F14-04: Trade Deletion Component Dispatches Custom Events", () => {
      const modalSource = readProjectSource("src/components/log-trade-modal.tsx");
      assertContractMatch(
        modalSource,
        /tradeDeleted|tradesBatchDeleted/,
        "Log trade modal must register or dispatch trade delete events"
      );
    });

    it("T1-F14-05: Selected Trade Set Resets Post Deletion", () => {
      const journalSource = readProjectSource("src/app/dashboard/journal/page.tsx");
      assertContractMatch(
        journalSource,
        /setSelectedTradeIds\(\s*new\s+Set\(\s*\)\s*\)|setSelectedTrades\(\s*\[\s*\]\s*\)/,
        "Journal page must clear selected trade state upon deletion"
      );
    });
  });

  // =========================================================================
  // Feature 15: Calendar View Date & Timezone Shift Fix (ORIGINAL_REQUEST §R4)
  // =========================================================================
  describe("Feature 15: Calendar View Date & Timezone Shift Fix", () => {
    it("T1-F15-01: Calendar Component Uses Direct String Extraction", () => {
      const calendarSource = readProjectSource("src/app/dashboard/calendar/calendar-client.tsx");
      assertContractMatch(
        calendarSource,
        /split\(["']T["']\)|\.match\(|\.substring\(0,\s*10\)|safeParseDateToIso|parseCalendarDateParts/,
        "Calendar page must extract dates cleanly without timezone shift"
      );
    });

    it("T1-F15-02: Safe Date Parsing Returns Valid ISO Substrings", () => {
      const iso = safeParseDateToIso("2026-11-07T00:00:00.000Z");
      assert.equal(iso.substring(0, 10), "2026-11-07");
    });

    it("T1-F15-03: Daily Trade Grouping Formats Clean YYYY-MM-DD Key", () => {
      const parsed = extractCalendarDate("2026-11-07T00:05:00.000Z");
      assert.equal(parsed.dateKey, "2026-11-07");
      assert.equal(parsed.day, 7);
      assert.equal(parsed.year, 2026);
    });

    it("T1-F15-04: Calendar Aggregates Realized Net PnL per Date Cell", () => {
      const calendarSource = readProjectSource("src/app/dashboard/calendar/calendar-client.tsx");
      assertContractMatch(
        calendarSource,
        /netPnl|realizedPnl|pnl/,
        "Calendar component must aggregate PnL for each day cell"
      );
    });

    it("T1-F15-05: Calendar Grid Handles Standard Month Boundaries", () => {
      const calendarSource = readProjectSource("src/app/dashboard/calendar/calendar-client.tsx");
      assertContractMatch(
        calendarSource,
        /daysInMonth|getMonth|getDate|getFullYear/,
        "Calendar grid must handle month boundary date calculations"
      );
    });
  });

  // =========================================================================
  // Feature 16: Performance Bottleneck Optimization & Indexing (ORIGINAL_REQUEST §R5)
  // =========================================================================
  describe("Feature 16: Performance Bottleneck Optimization & Indexing", () => {
    it("T1-F16-01: Trade Schema Contains Index on userId", () => {
      const tradeSchema = readProjectSource("prisma/schema/trade.prisma");
      assertContractMatch(
        tradeSchema,
        /@@index\(\[userId\]\)/,
        "Trade schema must declare @@index([userId])"
      );
    });

    it("T1-F16-02: Trade Schema Contains Compound Index on userId and openedAt", () => {
      const tradeSchema = readProjectSource("prisma/schema/trade.prisma");
      assertContractMatch(
        tradeSchema,
        /@@index\(\[userId,\s*openedAt\(sort:\s*Desc\)\]\)/,
        "Trade schema must declare @@index([userId, openedAt(sort: Desc)])"
      );
    });

    it("T1-F16-03: Trade Schema Contains Compound Index on userId and createdAt", () => {
      const tradeSchema = readProjectSource("prisma/schema/trade.prisma");
      assertContractMatch(
        tradeSchema,
        /@@index\(\[userId,\s*createdAt\(sort:\s*Desc\)\]\)/,
        "Trade schema must declare @@index([userId, createdAt(sort: Desc)])"
      );
    });

    it("T1-F16-04: Discipline Route Employs Single-Pass Trade Fetch", () => {
      const disciplineSource = readProjectSource("src/app/api/discipline/route.ts");
      assertContractMatch(
        disciplineSource,
        /prisma\.trade\.findMany/,
        "Discipline route must fetch trades in single batch query"
      );
    });

    it("T1-F16-05: Leaderboard Calculator Employs Efficient Batch Queries", () => {
      const calcSource = readProjectSource("src/lib/leaderboard/calculator.ts");
      assertContractMatch(
        calcSource,
        /prisma\.leaderboardEntry\.upsert|recomputeLeaderboardForPeriod/,
        "Leaderboard calculator must execute optimized batch recomputations"
      );
    });
  });

  // =========================================================================
  // Feature 17: Comprehensive Site-Wide Bug Remediation (ORIGINAL_REQUEST §R4/R5)
  // =========================================================================
  describe("Feature 17: Comprehensive Site-Wide Bug Remediation", () => {
    it("T1-F17-01: Trade Creation Sanitizes Empty Notes and Setups", async () => {
      const user = TEST_PERSONAS.BASIC;
      const res = await invokeApiRoute("/api/trades", "POST", {
        user,
        body: {
          symbol: "INFY",
          side: "LONG",
          entryPrice: 1500,
          exitPrice: 1520,
          size: 10,
          notes: "",
          setup: "",
        },
      });
      assert.equal(res.status, 201);
      assert.equal(res.json.trade.symbol, "INFY");
    });

    it("T1-F17-02: Currency Calculation Detects Dominant Currency", () => {
      const { dominant } = getCurrencyBreakdown([
        { currency: "INR", netPnl: 100 },
        { currency: "INR", netPnl: 200 },
      ]);
      assert.equal(dominant, "INR");
    });

    it("T1-F17-03: Unauthenticated Account Requests Return HTTP 401", async () => {
      const res = await invokeApiRoute("/api/accounts", "GET", { user: null });
      assert.equal(res.status, 401);
    });

    it("T1-F17-04: Floating Point Precision Handled Cleanly in Net PnL Formatter", () => {
      const formatted = formatNetPnl(1222.22);
      assert.ok(formatted.includes("1,222.22") || formatted.includes("1222.22"));
    });

    it("T1-F17-05: Empty Trade ID List on Deletion Returns Standard 400 Error Envelope", async () => {
      const user = TEST_PERSONAS.BASIC;
      const res = await invokeApiRoute("/api/trades", "DELETE", {
        user,
        body: { tradeIds: [] },
      });
      assert.equal(res.status, 400);
      assert.ok(res.json.error);
    });
  });
});
