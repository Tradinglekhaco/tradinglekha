import assert from "node:assert/strict";
import { createRequire } from "node:module";

// Minimal browser storage polyfill for Node.js test execution
function createStorageMock() {
  const store = new Map();
  return {
    get length() {
      return store.size;
    },
    key(index) {
      return Array.from(store.keys())[index] ?? null;
    },
    getItem(k) {
      return store.has(k) ? store.get(k) : null;
    },
    setItem(k, v) {
      store.set(String(k), String(v));
    },
    removeItem(k) {
      store.delete(k);
    },
    clear() {
      store.clear();
    },
  };
}

globalThis.window = {
  addEventListener: () => {},
  dispatchEvent: () => true,
};
globalThis.localStorage = createStorageMock();
globalThis.sessionStorage = createStorageMock();
globalThis.performance = { getEntriesByType: () => [] };

const cacheModule = await import("../src/lib/client-cache.ts");
const {
  setCacheUserId,
  getCacheUserId,
  setTradesInMemory,
  getTradesFromMemory,
  setStoredTrades,
  getStoredTrades,
  setClientCache,
  getClientCache,
  resetAllClientCaches,
} = cacheModule;

// 1. User A logs in and stores trades
setCacheUserId("user_a");
assert.equal(getCacheUserId(), "user_a");

const userATrades = [{ id: "trade_a1", symbol: "RELIANCE", realizedPnl: 1200 }];
setTradesInMemory(userATrades);
setStoredTrades(userATrades);
setClientCache("/api/trades", userATrades, ["trades"]);

assert.equal(getTradesFromMemory()?.length, 1);
assert.equal(getStoredTrades()?.length, 1);
assert.equal(getClientCache("/api/trades")?.length, 1);

// Legacy unscoped key present from older build should be wiped on user switch
localStorage.setItem("tradinglekha_trades", JSON.stringify(userATrades));

// 2. Switch to User B (e.g. new signup/login in same browser)
setCacheUserId("user_b");
assert.equal(getCacheUserId(), "user_b");

// User B MUST see zero trades from User A in memory, sessionStorage, or localStorage
assert.equal(getTradesFromMemory(), null, "User B must not see User A memory trades");
assert.equal(getStoredTrades(), null, "User B must not see User A localStorage trades");
assert.equal(getClientCache("/api/trades"), null, "User B must not see User A sessionStorage cache");
assert.equal(localStorage.getItem("tradinglekha_trades"), null, "Legacy unscoped key must be purged");

// 3. User B logs their own trade
const userBTrades = [{ id: "trade_b1", symbol: "NIFTY", realizedPnl: 500 }];
setTradesInMemory(userBTrades);
setStoredTrades(userBTrades);
assert.equal(getStoredTrades()?.[0]?.id, "trade_b1");

// 4. Logout clears everything
resetAllClientCaches();
assert.equal(getCacheUserId(), null);
assert.equal(getTradesFromMemory(), null);
assert.equal(localStorage.length, 0);
assert.equal(sessionStorage.length, 0);

console.log("PASS: Multi-tenant client cache isolation verified.");
