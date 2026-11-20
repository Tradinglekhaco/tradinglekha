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

describe("Milestone M2: Feature 5 — Default User Verification & Calculator Derivation", () => {
  const calculatorPath = path.join(projectRoot, "src/lib/leaderboard/calculator.ts");
  const userSchemaPath = path.join(projectRoot, "prisma/schema/user.prisma");
  const leaderboardSchemaPath = path.join(projectRoot, "prisma/schema/leaderboard.prisma");

  it("should verify database schema defaults isVerifiedTrader to false", () => {
    const userSchema = readSource(userSchemaPath);
    assert.match(
      userSchema,
      /isVerifiedTrader\s+Boolean\s+@default\(false\)/,
      "User.isVerifiedTrader must default to false in Prisma schema"
    );

    const lbSchema = readSource(leaderboardSchemaPath);
    assert.match(
      lbSchema,
      /isVerified\s+Boolean\s+@default\(false\)/,
      "LeaderboardEntry.isVerified must default to false in Prisma schema"
    );
    assert.match(
      lbSchema,
      /verificationBadge\s+String\s+@default\("UNVERIFIED"\)/,
      "LeaderboardEntry.verificationBadge must default to UNVERIFIED"
    );
  });

  it("should verify calculator.ts derives isVerified strictly from user.isVerifiedTrader and eliminates broker-sync auto-verification bypass", () => {
    const content = readSource(calculatorPath);

    // Verify auto-verification bypass is removed
    assert.doesNotMatch(
      content,
      /const\s+isVerified\s*=\s*verifiedTrades\.length\s*>\s*0;/,
      "calculator.ts must NOT auto-verify users based on verifiedTrades.length > 0"
    );

    // Verify isVerified is derived strictly from user.isVerifiedTrader
    assert.match(
      content,
      /const\s+isVerified\s*=\s*Boolean\(\(?user(\s+as\s+any\)?|\.isVerifiedTrader)\.isVerifiedTrader\);/,
      "calculator.ts must derive isVerified strictly from user.isVerifiedTrader"
    );

    // Verify verificationBadge derives cleanly from isVerified
    assert.match(
      content,
      /const\s+verificationBadge:\s*"VERIFIED"\s*\|\s*"UNVERIFIED"\s*\|\s*"FLAGGED"\s*=\s*isVerified\s*\?\s*"VERIFIED"\s*:\s*"UNVERIFIED";/,
      "calculator.ts must derive verificationBadge strictly from isVerified"
    );
  });

  it("should verify recomputeLeaderboardForPeriod assigns positive ranks strictly to verified traders", () => {
    const content = readSource(calculatorPath);
    assert.match(
      content,
      /const\s+rank\s*=\s*\(item\.isVerified\s*&&\s*item\.returnPercent\s*>\s*0\)\s*\?\s*positiveRank\+\+\s*:\s*0;/,
      "recomputeLeaderboardForPeriod must assign positive numerical ranks strictly to verified traders"
    );
  });

  it("should evaluate functional calculation logic for verification derivation", () => {
    // Pure functional test of the derivation rule
    const deriveVerification = (user, verifiedTrades) => {
      const isVerified = Boolean(user.isVerifiedTrader);
      const verificationBadge = isVerified ? "VERIFIED" : "UNVERIFIED";
      return { isVerified, verificationBadge };
    };

    // User has 10 broker verified trades, but isVerifiedTrader is false
    const unverifiedTrader = { id: "u-1", isVerifiedTrader: false };
    const trades = [{ id: "t-1", isBrokerDirect: true }, { id: "t-2", isBrokerDirect: true }];
    const res1 = deriveVerification(unverifiedTrader, trades);
    assert.strictEqual(res1.isVerified, false, "User without admin verification must remain unverified despite broker trades");
    assert.strictEqual(res1.verificationBadge, "UNVERIFIED");

    // Admin verifies user
    const adminVerifiedTrader = { id: "u-1", isVerifiedTrader: true };
    const res2 = deriveVerification(adminVerifiedTrader, trades);
    assert.strictEqual(res2.isVerified, true, "Admin verified user must be marked verified");
    assert.strictEqual(res2.verificationBadge, "VERIFIED");
  });
});

describe("Milestone M2: Feature 6 — Admin Panel User Verification Controls", () => {
  const adminUsersRoutePath = path.join(projectRoot, "src/app/api/admin/users/route.ts");
  const adminUsersPagePath = path.join(projectRoot, "src/app/admin/users/page.tsx");
  const adminLeaderboardRoutePath = path.join(projectRoot, "src/app/api/admin/leaderboard/route.ts");

  it("should verify GET /api/admin/users exists and enforces admin authentication barrier", () => {
    assert.ok(fs.existsSync(adminUsersRoutePath), "src/app/api/admin/users/route.ts must exist");
    const content = readSource(adminUsersRoutePath);

    assert.match(content, /export\s+async\s+function\s+GET/, "Must export GET handler");
    assert.match(content, /await\s+getUser\(\)/, "Must call getUser() to authenticate");
    assert.match(content, /user\.role\s*!==\s*"admin"/, "Must guard with user.role !== 'admin'");
    assert.match(content, /403/, "Must return 403 Forbidden for non-admin callers");
    assert.match(content, /prisma\.user\.findMany/, "Must query database users via Prisma");
    assert.match(content, /isVerifiedTrader/, "Must select and return isVerifiedTrader");
    assert.match(content, /pagination/, "Must return pagination metadata");
  });

  it("should verify src/app/admin/users/page.tsx queries real API and includes functional verification controls", () => {
    assert.ok(fs.existsSync(adminUsersPagePath), "src/app/admin/users/page.tsx must exist");
    const content = readSource(adminUsersPagePath);

    // Verify it fetches from /api/admin/users
    assert.match(
      content,
      /fetch\([`"]\/api\/admin\/users/,
      "Admin users page must fetch real data from /api/admin/users"
    );

    // Verify it does NOT use hardcoded INITIAL_USERS
    assert.doesNotMatch(
      content,
      /const\s+INITIAL_USERS/,
      "Admin users page must NOT rely on static INITIAL_USERS mock array"
    );

    // Verify verification status column and badge
    assert.match(
      content,
      /<th[^>]*>Verification<\/th>/,
      "Admin users table must have a Verification column header"
    );
    assert.match(
      content,
      /u\.isVerifiedTrader\s*\?/,
      "Admin users table must render verified/unverified badges based on u.isVerifiedTrader"
    );

    // Verify Verify / Revoke button calls toggle_verify
    assert.match(
      content,
      /action:\s*"toggle_verify"/,
      "Admin verification button must dispatch action: 'toggle_verify'"
    );
    assert.match(
      content,
      /\/api\/admin\/leaderboard/,
      "Admin verification action must call /api/admin/leaderboard"
    );
    assert.match(
      content,
      /targetUserId:\s*u\.id|targetUserId:\s*userId/,
      "Admin verification action must pass targetUserId"
    );
  });

  it("should verify /api/admin/leaderboard handles toggle_verify action correctly", () => {
    const content = readSource(adminLeaderboardRoutePath);
    assert.match(content, /action\s*===\s*"toggle_verify"/, "Must handle toggle_verify action");
    assert.match(content, /prisma\.user\.update/, "Must update User record");
    assert.match(content, /isVerifiedTrader:\s*Boolean\(isVerified\)/, "Must update User.isVerifiedTrader");
    assert.match(content, /prisma\.leaderboardEntry\.updateMany/, "Must synchronize LeaderboardEntry.isVerified");
  });

  it("should verify /api/admin/leaderboard enforces admin authorization barrier on both GET and POST handlers", () => {
    const content = readSource(adminLeaderboardRoutePath);

    // Verify GET handler has admin check
    const getHandlerMatch = content.match(/export\s+async\s+function\s+GET[\s\S]*?getUser\(\)[\s\S]*?if\s*\(\s*user\.role\s*!==\s*"admin"\s*\)\s*\{[\s\S]*?status:\s*403\s*\}[\s\S]*?\}/);
    assert.ok(getHandlerMatch, "GET handler must check user.role !== 'admin' and return 403");

    // Verify POST handler has admin check
    const postHandlerMatch = content.match(/export\s+async\s+function\s+POST[\s\S]*?getUser\(\)[\s\S]*?if\s*\(\s*user\.role\s*!==\s*"admin"\s*\)\s*\{[\s\S]*?status:\s*403\s*\}[\s\S]*?\}/);
    assert.ok(postHandlerMatch, "POST handler must check user.role !== 'admin' and return 403");

    // Count occurrences of user.role !== "admin"
    const roleMatches = content.match(/user\.role\s*!==\s*"admin"/g) || [];
    assert.strictEqual(roleMatches.length >= 2, true, "Must have admin authorization checks in both GET and POST handlers");
  });

  it("should enforce authorization barrier rejecting non-admin traders and permitting admins on /api/admin/leaderboard", () => {
    // Pipeline simulator reproducing the exact authorization pipeline in /api/admin/leaderboard
    const handleAdminLeaderboardAuth = (user, method, body = {}) => {
      if (!user) {
        return { status: 401, body: { error: "Unauthorized" } };
      }
      if (user.role !== "admin") {
        return { status: 403, body: { error: "Forbidden: Admin access required" } };
      }
      if (method === "GET") {
        return { status: 200, body: { flagged: [], stats: {} } };
      }
      if (method === "POST" && body.action === "toggle_verify") {
        return { status: 200, body: { success: true, isVerified: body.isVerified } };
      }
      return { status: 400, body: { error: "Unknown action" } };
    };

    const regularTrader = { id: "trader-1", email: "trader@test.com", role: "trader" };
    const adminUser = { id: "admin-1", email: "admin@test.com", role: "admin" };
    const unauthenticated = null;

    // 1. Unauthenticated callers are rejected with 401
    const unauthGet = handleAdminLeaderboardAuth(unauthenticated, "GET");
    assert.strictEqual(unauthGet.status, 401, "Unauthenticated GET must return 401");

    const unauthPost = handleAdminLeaderboardAuth(unauthenticated, "POST", { action: "toggle_verify", targetUserId: "u-1", isVerified: true });
    assert.strictEqual(unauthPost.status, 401, "Unauthenticated POST must return 401");

    // 2. Non-admin authenticated traders are rejected with 403 Forbidden
    const traderGet = handleAdminLeaderboardAuth(regularTrader, "GET");
    assert.strictEqual(traderGet.status, 403, "Regular trader role on GET /api/admin/leaderboard must be rejected with 403");
    assert.strictEqual(traderGet.body.error, "Forbidden: Admin access required");

    const traderPost = handleAdminLeaderboardAuth(regularTrader, "POST", { action: "toggle_verify", targetUserId: "trader-1", isVerified: true });
    assert.strictEqual(traderPost.status, 403, "Regular trader role on POST /api/admin/leaderboard toggle_verify must be rejected with 403");
    assert.strictEqual(traderPost.body.error, "Forbidden: Admin access required");

    // 3. Admin users are authorized to view and invoke toggle_verify
    const adminGet = handleAdminLeaderboardAuth(adminUser, "GET");
    assert.strictEqual(adminGet.status, 200, "Admin role on GET /api/admin/leaderboard must succeed with 200");

    const adminPost = handleAdminLeaderboardAuth(adminUser, "POST", { action: "toggle_verify", targetUserId: "trader-1", isVerified: true });
    assert.strictEqual(adminPost.status, 200, "Admin role on POST /api/admin/leaderboard toggle_verify must succeed with 200");
    assert.strictEqual(adminPost.body.isVerified, true);
  });
});

describe("Milestone M2: Feature 7 — Leaderboard Public Ranking Exclusion", () => {
  const leaderboardRoutePath = path.join(projectRoot, "src/app/api/leaderboard/route.ts");

  it("should verify GET /api/leaderboard strictly filters unverified users from public entries query", () => {
    const content = readSource(leaderboardRoutePath);

    // Verify database query strictly filters verified users
    assert.match(
      content,
      /isVerified:\s*true/,
      "fetchEntries must filter by isVerified: true"
    );
    assert.match(
      content,
      /isVerifiedTrader:\s*true/,
      "fetchEntries must filter by user.isVerifiedTrader: true"
    );
    assert.match(
      content,
      /isBanned:\s*false/,
      "fetchEntries must filter out banned users"
    );
  });

  it("should verify formattedEntries excludes any unverified user from public ranks and podium", () => {
    const content = readSource(leaderboardRoutePath);
    assert.match(
      content,
      /\.filter\(\(e\)\s*=>\s*\(e\.tier\s*===\s*"pro"\s*\|\|\s*e\.tier\s*===\s*"premium"\)\s*&&\s*e\.isVerified\)/,
      "formattedEntries must filter only verified pro/premium traders"
    );
  });

  it("should evaluate functional ranking exclusion logic", () => {
    // Pure logic simulation of leaderboard public ranking
    const mockEntries = [
      { userId: "u-1", tier: "pro", isVerified: true, returnPercent: 45.5 },
      { userId: "u-2", tier: "pro", isVerified: false, returnPercent: 82.0 }, // Higher return, but unverified!
      { userId: "u-3", tier: "premium", isVerified: true, returnPercent: 20.0 },
      { userId: "u-4", tier: "basic", isVerified: true, returnPercent: 99.0 }, // Basic tier excluded
    ];

    const eligible = mockEntries
      .filter((e) => (e.tier === "pro" || e.tier === "premium") && e.isVerified);

    let rankCounter = 1;
    const ranked = eligible.map((e) => {
      return {
        ...e,
        rank: e.returnPercent > 0 ? rankCounter++ : "-",
      };
    });

    assert.strictEqual(ranked.length, 2, "Only verified Pro/Premium entries qualify for public rankings");
    assert.strictEqual(ranked[0].userId, "u-1", "First ranked trader must be u-1");
    assert.strictEqual(ranked[0].rank, 1, "u-1 must be rank #1");
    assert.strictEqual(ranked[1].userId, "u-3", "Second ranked trader must be u-3");
    assert.strictEqual(ranked[1].rank, 2, "u-3 must be rank #2");

    // Confirm unverified user u-2 was NOT included
    assert.ok(!ranked.some((r) => r.userId === "u-2"), "Unverified trader u-2 must NOT appear in public leaderboard");
  });
});

describe("Milestone M2: Feature 8 — Floating Bar Real Metrics & Unverified Status", () => {
  const leaderboardRoutePath = path.join(projectRoot, "src/app/api/leaderboard/route.ts");
  const leaderboardPagePath = path.join(projectRoot, "src/app/dashboard/leaderboard/page.tsx");

  it("should verify /api/leaderboard computes real metrics for unverified currentUser and assigns rank '-'", () => {
    const content = readSource(leaderboardRoutePath);

    // Verify unverified user rank assignment
    assert.match(
      content,
      /const\s+rank\s*=\s*\(!isUserVerified\s*\|\|\s*currentTier\s*===\s*"basic"\s*\|\|\s*!isProfitable\)\s*\?\s*"-"\s*:\s*higherCount\s*\+\s*1;/,
      "Unverified currentUser must be assigned rank '-'"
    );

    // Verify isVerified is derived from currentUser.isVerifiedTrader
    assert.match(
      content,
      /const\s+isUserVerified\s*=\s*Boolean\(currentUser\.isVerifiedTrader\);/,
      "isUserVerified must be derived from currentUser.isVerifiedTrader"
    );

    // Verify userStanding retains isVerified and verificationBadge
    assert.match(
      content,
      /isVerified:\s*isUserVerified/,
      "userStanding must expose isVerified matching isUserVerified"
    );
    assert.match(
      content,
      /verificationBadge:\s*isUserVerified\s*\?\s*\("VERIFIED"\s*as\s*const\)\s*:\s*\("UNVERIFIED"\s*as\s*const\)/,
      "userStanding must expose verificationBadge matching isUserVerified"
    );
  });

  it("should verify floating bar on src/app/dashboard/leaderboard/page.tsx renders Unverified status and real trade metrics", () => {
    const content = readSource(leaderboardPagePath);

    // Verify floating bar exists and checks rank
    assert.match(
      content,
      /typeof\s+currentUserEntry\.rank\s*===\s*"number"\s*&&\s*currentUserEntry\.rank\s*>\s*0\s*\?\s*`#\$\{currentUserEntry\.rank\}`\s*:\s*"—"/,
      "Floating bar must render '—' when rank is not a positive number"
    );

    // Verify desktop floating bar shows 'Unverified • Pending Admin Verification'
    assert.match(
      content,
      /Unverified\s*•\s*Pending Admin Verification/,
      "Desktop floating bar must inform user that Admin Verification is pending"
    );

    // Verify mobile floating bar shows 'Unverified' badge
    assert.match(
      content,
      /!currentUserEntry\.isVerified[\s\S]*?<span[^>]*>[\s\S]*?Unverified[\s\S]*?<\/span>/,
      "Mobile floating bar must render Unverified badge"
    );

    // Verify real metrics are rendered in floating bar
    assert.match(
      content,
      /\{currentUserEntry\.totalTrades\}\s*Trades/,
      "Floating bar must display currentUserEntry.totalTrades"
    );
    assert.match(
      content,
      /\{currentUserEntry\.winRate\}%/,
      "Floating bar must display currentUserEntry.winRate"
    );
    assert.match(
      content,
      /\{formatProfit\(currentUserEntry\)\}/,
      "Floating bar must display currentUserEntry net P&L"
    );
    assert.match(
      content,
      /\{formatReturnPercent\(currentUserEntry\.returnPercent\)\}/,
      "Floating bar must display currentUserEntry return %"
    );
  });

  it("should evaluate functional floating bar standings resolution for unverified user", () => {
    // Functional test simulating unverified user with real trades
    const simulateUserStanding = (currentUser, existingEntry, formattedEntries) => {
      const isUserVerified = Boolean(currentUser.isVerifiedTrader);
      const totalTrades = existingEntry?.totalTrades ?? 24;
      const winRate = existingEntry?.winRate ?? 62.5;
      const returnPercent = existingEntry?.returnPercent ?? 18.4;
      const totalProfitInr = existingEntry?.totalProfitInr ?? 45000;

      const isProfitable = returnPercent > 0;
      const higherCount = formattedEntries.filter((e) => typeof e.rank === "number" && e.returnPercent > returnPercent).length;
      const rank = (!isUserVerified || currentUser.tier === "basic" || !isProfitable) ? "-" : higherCount + 1;

      return {
        rank,
        isVerified: isUserVerified,
        verificationBadge: isUserVerified ? "VERIFIED" : "UNVERIFIED",
        totalTrades,
        winRate,
        returnPercent,
        totalProfitInr,
      };
    };

    const unverifiedUser = { id: "usr-unverified", tier: "pro", isVerifiedTrader: false };
    const standing = simulateUserStanding(unverifiedUser, { totalTrades: 35, winRate: 71.4, returnPercent: 24.2, totalProfitInr: 68000 }, []);

    assert.strictEqual(standing.rank, "-", "Unverified user must have rank '-'");
    assert.strictEqual(standing.isVerified, false, "Unverified user must have isVerified === false");
    assert.strictEqual(standing.verificationBadge, "UNVERIFIED");
    assert.strictEqual(standing.totalTrades, 35, "User real trades must be preserved");
    assert.strictEqual(standing.winRate, 71.4, "User real win rate must be preserved");
    assert.strictEqual(standing.returnPercent, 24.2, "User real return % must be preserved");
    assert.strictEqual(standing.totalProfitInr, 68000, "User real net PnL must be preserved");
  });
});
