/**
 * Milestone M3 Comprehensive Test Suite
 * Requirements:
 * - Feature 9: Purge Refund Actions, Modals & Document Strict No-Refunds
 * - Feature 10: Tier-Based Subscription Cancellation Logic
 * - Feature 11: Strict Tier-Based Account Slot Limit Enforcement
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "../");

function readSource(relPath) {
  const fullPath = path.isAbsolute(relPath) ? relPath : path.join(projectRoot, relPath);
  return fs.readFileSync(fullPath, "utf-8");
}

describe("Milestone M3: Feature 9 — Purge Refund Actions & Document Strict No-Refunds", () => {
  it("M3-F09-01: Settings client page contains zero refund state, buttons, or modal", () => {
    const settingsSource = readSource("src/app/dashboard/settings/client-page.tsx");
    assert.doesNotMatch(
      settingsSource,
      /const\s+\[refundInfo,\s*setRefundInfo\]/,
      "Settings must not retain refundInfo state"
    );
    assert.doesNotMatch(
      settingsSource,
      /isRefundModalOpen/,
      "Settings must not retain isRefundModalOpen state"
    );
    assert.doesNotMatch(
      settingsSource,
      /handleConfirmRefund/,
      "Settings must not retain handleConfirmRefund function"
    );
    assert.doesNotMatch(
      settingsSource,
      /<button[^>]*>Request Refund/i,
      "Settings must not render Request Refund buttons"
    );
    assert.doesNotMatch(
      settingsSource,
      /7-Day Refund Request Modal/i,
      "Settings must not render 7-Day Refund Request Modal"
    );
    assert.match(
      settingsSource,
      /isCancelModalOpen/,
      "Settings must retain 1-click subscription cancellation modal"
    );
  });

  it("M3-F09-02: Public refund policy page declares strict No-Refund Policy", () => {
    const refundSource = readSource("src/app/refund/page.tsx");
    assert.match(refundSource, /non-refundable/i, "Refund page must declare non-refundable policy");
    assert.match(refundSource, /Cancellation &amp; No-Refund Policy|Cancellation & No-Refund Policy/i);
    assert.match(refundSource, /software|subscription/i);
    assert.doesNotMatch(refundSource, /7-Day Post-Purchase Satisfaction Window/);
  });

  it("M3-F09-03: Legal drawer declares strict No-Refund Policy", () => {
    const legalSource = readSource("src/components/legal-drawer.tsx");
    assert.match(legalSource, /Cancellation &amp; No-Refund Policy/);
    assert.match(legalSource, /strictly non-refundable/i);
    assert.doesNotMatch(legalSource, /7-Day Satisfaction Refund Policy/);
  });

  it("M3-F09-04: Auth page links to Cancellation & No-Refund Policy", () => {
    const authSource = readSource("src/components/auth-page.tsx");
    assert.match(authSource, /Cancellation &amp; No-Refund Policy/);
    assert.match(authSource, /Cancellation &amp; No-Refunds/);
    assert.doesNotMatch(authSource, /7-Day Refund Policy/);
  });

  it("M3-F09-05: Checkout client declares strict No-Refund Policy without money-back guarantee", () => {
    const checkoutSource = readSource("src/app/pricing/checkout/checkout-client.tsx");
    assert.match(checkoutSource, /Cancellation &amp; No-Refund Policy/);
    assert.match(checkoutSource, /Strict No-Refund &amp; 1-Click Cancellation Policy/);
    assert.doesNotMatch(checkoutSource, /100%\s+Money-back guarantee/i);
    assert.doesNotMatch(checkoutSource, /7-Day Satisfaction Guarantee/);
  });

  it("M3-F09-06: Help Documentation (support/page.tsx) features explicit Billing FAQ clause", () => {
    const supportSource = readSource("src/app/dashboard/support/page.tsx");
    assert.match(supportSource, /id:\s*["']billing-no-refund-policy["']/);
    assert.match(supportSource, /category:\s*["']billing["']/);
    assert.match(supportSource, /non-refundable/i);
    assert.match(supportSource, /paid benefits continue until period end|paid benefits remain fully active/i);
  });

  it("M3-F09-07: Deprecated refund request API route responds with HTTP 404", async () => {
    const routeSource = readSource("src/app/api/payments/refund/request/route.ts");
    assert.match(routeSource, /status:\s*404/);
    assert.match(routeSource, /No refunds after payment/);
  });
});

describe("Milestone M3: Feature 10 — Tier-Based Subscription Cancellation Logic", () => {
  const cancelRouteSource = readSource("src/app/api/payments/subscription/cancel/route.ts");

  it("M3-F10-01: Cancel route validates active subscription and rejects already cancelled", () => {
    assert.match(cancelRouteSource, /activeSubscription\.cancelAtPeriodEnd/);
    assert.match(cancelRouteSource, /No active subscription found to cancel\./);
  });

  it("M3-F10-02: Basic users revert immediately upon cancellation", () => {
    assert.match(cancelRouteSource, /isBasic/);
    assert.match(cancelRouteSource, /status:\s*["']cancelled["']/);
    assert.match(cancelRouteSource, /cancelAtPeriodEnd:\s*false/);
  });

  it("M3-F10-03: Pro subscriptions maintain month-end grace access", () => {
    assert.match(cancelRouteSource, /30/);
    assert.match(cancelRouteSource, /24\s*\*\s*60\s*\*\s*60\s*\*\s*1000/);
    assert.match(cancelRouteSource, /cancelAtPeriodEnd:\s*true/);
  });

  it("M3-F10-04: Premium subscriptions maintain year-end grace access", () => {
    assert.match(cancelRouteSource, /365/);
    assert.match(cancelRouteSource, /24\s*\*\s*60\s*\*\s*60\s*\*\s*1000/);
    assert.match(cancelRouteSource, /cancelAtPeriodEnd:\s*true/);
  });

  it("M3-F10-05: User session cache is invalidated on cancellation", () => {
    assert.match(cancelRouteSource, /invalidateUserSessionCache\(user\.id\)/);
  });
});

describe("Milestone M3: Feature 11 — Strict Tier-Based Account Slot Limits", () => {
  it("M3-F11-01: GET /api/accounts creates accounts only up to user tier limit and slices response", () => {
    const accountsRouteSource = readSource("src/app/api/accounts/route.ts");
    assert.match(accountsRouteSource, /accounts\.length\s*<\s*accountLimit/);
    assert.match(accountsRouteSource, /accounts\.slice\(0,\s*accountLimit\)/);
    assert.match(accountsRouteSource, /tierLimit:\s*accountLimit/);
  });

  it("M3-F11-02: POST /api/trades enforces target slot against tier limit with HTTP 403", () => {
    const tradesRouteSource = readSource("src/app/api/trades/route.ts");
    assert.match(tradesRouteSource, /targetSlot\s*>\s*accountLimit/);
    assert.match(tradesRouteSource, /Account slot not permitted for current subscription tier/);
    assert.match(tradesRouteSource, /status:\s*403/);
  });

  it("M3-F11-03: PATCH /api/trades enforces batch shift target slot against tier limit with HTTP 403", () => {
    const tradesRouteSource = readSource("src/app/api/trades/route.ts");
    assert.match(tradesRouteSource, /targetSlot\s*>\s*accountLimit/);
    assert.match(tradesRouteSource, /Target account not permitted for current subscription tier/);
  });

  it("M3-F11-04: getUserProfiles in trade-accounts.ts restricts profiles to user tier limit", () => {
    const tradeAccountsSource = readSource("src/lib/trade-accounts.ts");
    assert.match(tradeAccountsSource, /tierLimit/);
    assert.match(tradeAccountsSource, /DEFAULT_USER_PROFILES\.slice\(0,\s*(allowedCount|tierLimit)\)/);
  });

  it("M3-F11-05: LogTradeModal restricts target account selection to permitted tier limit", () => {
    const modalSource = readSource("src/components/log-trade-modal.tsx");
    assert.match(modalSource, /permittedProfiles/);
    assert.match(modalSource, /permittedProfiles\.map/);
  });

  it("M3-F11-06: Journal batch shift modal restricts target account options to permitted tier limit", () => {
    const journalSource = readSource("src/app/dashboard/journal/page.tsx");
    assert.match(journalSource, /getUserProfiles\(\)\.slice\(0,\s*maxAllowed\)/);
  });
});
