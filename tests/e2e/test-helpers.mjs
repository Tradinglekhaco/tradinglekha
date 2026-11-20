/**
 * Reusable E2E Test Helpers & Infrastructure Harness (Iteration 2 Authentic Remediation)
 * Project: Tradinglekha Core Fixes, Data Integrity & Performance
 *
 * Provides:
 * 1. Auth & Session Generation (JWT Signing, Test Personas)
 * 2. In-Memory Prisma Mock Delegate bound to globalThis.prisma
 * 3. Authentic Route Invocation (invokeApiRoute) invoking actual Next.js App Router handlers
 * 4. Direct Re-Exports of Authentic Application Business Logic Modules (src/lib/*)
 * 5. Static Source & AST Contract Helpers (readProjectSource, assertContractMatch, assertContractExcludes)
 * 6. Date & Timezone Extraction (extractCalendarDate)
 * 7. Mock Clock Time-Travel Wrapper (withMockClock)
 */

import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { SignJWT } from "jose";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const projectRoot = path.resolve(__dirname, "../../");

export const TEST_JWT_SECRET = process.env.JWT_SECRET_KEY || "tradle_super_secret_key_123!@#";
const secretKeyBytes = new TextEncoder().encode(TEST_JWT_SECRET);

export const TIER_LIMITS = Object.freeze({
  basic: 1,
  pro: 2,
  premium: 3,
});

export const TEST_PERSONAS = Object.freeze({
  ADMIN: {
    id: "00000000-0000-4000-a000-000000000001",
    email: "admin@tradinglekha.test",
    fullName: "Admin Tester",
    role: "admin",
    isVerifiedTrader: true,
    isBanned: false,
    tier: "premium",
    isPro: true,
    isPremium: true,
  },
  BASIC: {
    id: "00000000-0000-4000-a000-000000000002",
    email: "basic@tradinglekha.test",
    fullName: "Basic Trader",
    role: "USER",
    isVerifiedTrader: false,
    isBanned: false,
    tier: "basic",
    isPro: false,
    isPremium: false,
  },
  PRO: {
    id: "00000000-0000-4000-a000-000000000003",
    email: "pro@tradinglekha.test",
    fullName: "Pro Trader",
    role: "USER",
    isVerifiedTrader: true,
    isBanned: false,
    tier: "pro",
    isPro: true,
    isPremium: false,
  },
  PREMIUM: {
    id: "00000000-0000-4000-a000-000000000004",
    email: "premium@tradinglekha.test",
    fullName: "Premium Trader",
    role: "USER",
    isVerifiedTrader: true,
    isBanned: false,
    tier: "premium",
    isPro: true,
    isPremium: true,
  },
  UNVERIFIED: {
    id: "00000000-0000-4000-a000-000000000005",
    email: "unverified@tradinglekha.test",
    fullName: "Unverified Trader",
    role: "USER",
    isVerifiedTrader: false,
    isBanned: false,
    tier: "basic",
    isPro: false,
    isPremium: false,
  },
  BANNED: {
    id: "00000000-0000-4000-a000-000000000006",
    email: "banned@tradinglekha.test",
    fullName: "Banned Trader",
    role: "USER",
    isVerifiedTrader: false,
    isBanned: true,
    tier: "basic",
    isPro: false,
    isPremium: false,
  },
});

// ---------------------------------------------------------------------------
// In-Memory Prisma Mock Delegate Store
// ---------------------------------------------------------------------------
let activePrismaStore = null;

function matchesWhere(item, where, store) {
  if (!where || Object.keys(where).length === 0) return true;
  for (const [key, val] of Object.entries(where)) {
    if (val === undefined) continue;

    if (key === "AND") {
      const arr = Array.isArray(val) ? val : [val];
      if (!arr.every((cond) => matchesWhere(item, cond, store))) return false;
      continue;
    }
    if (key === "OR") {
      const arr = Array.isArray(val) ? val : [val];
      if (!arr.some((cond) => matchesWhere(item, cond, store))) return false;
      continue;
    }

    if (key === "user" && typeof val === "object" && val !== null) {
      let u = item.user;
      if (!u && store && store.users && item.userId) {
        u = store.users.get(item.userId);
      }
      if (!u || !matchesWhere(u, val, store)) return false;
      continue;
    }

    const itemVal = item[key];
    if (val !== null && typeof val === "object" && !(val instanceof Date)) {
      if ("in" in val) {
        if (!Array.isArray(val.in) || !val.in.includes(itemVal)) return false;
      }
      if ("notIn" in val) {
        if (Array.isArray(val.notIn) && val.notIn.includes(itemVal)) return false;
      }
      if ("gte" in val) {
        const itemD = new Date(itemVal).getTime();
        const condD = new Date(val.gte).getTime();
        if (isNaN(itemD) || isNaN(condD) || itemD < condD) return false;
      }
      if ("lte" in val) {
        const itemD = new Date(itemVal).getTime();
        const condD = new Date(val.lte).getTime();
        if (isNaN(itemD) || isNaN(condD) || itemD > condD) return false;
      }
      if ("gt" in val) {
        const itemD = new Date(itemVal).getTime();
        const condD = new Date(val.gt).getTime();
        if (isNaN(itemD) || isNaN(condD) || itemD <= condD) return false;
      }
      if ("lt" in val) {
        const itemD = new Date(itemVal).getTime();
        const condD = new Date(val.lt).getTime();
        if (isNaN(itemD) || isNaN(condD) || itemD >= condD) return false;
      }
      if ("not" in val) {
        if (itemVal === val.not) return false;
      }
    } else {
      if (itemVal !== val) return false;
    }
  }
  return true;
}

function sortItems(items, orderBy) {
  if (!orderBy) return items;
  const orderEntries = Array.isArray(orderBy)
    ? orderBy.flatMap((o) => Object.entries(o))
    : Object.entries(orderBy);

  return items.slice().sort((a, b) => {
    for (const [field, dir] of orderEntries) {
      const aVal = a[field];
      const bVal = b[field];
      if (aVal === bVal) continue;
      if (aVal == null) return 1;
      if (bVal == null) return -1;
      const isAsc = String(dir).toLowerCase() === "asc";
      if (aVal instanceof Date || bVal instanceof Date) {
        const diff = new Date(aVal).getTime() - new Date(bVal).getTime();
        return isAsc ? diff : -diff;
      }
      if (typeof aVal === "number" && typeof bVal === "number") {
        return isAsc ? aVal - bVal : bVal - aVal;
      }
      const strDiff = String(aVal).localeCompare(String(bVal));
      return isAsc ? strDiff : -strDiff;
    }
    return 0;
  });
}

function projectSelect(item, select) {
  if (!select) return { ...item };
  const res = {};
  for (const [key, val] of Object.entries(select)) {
    if (val) {
      res[key] = item[key];
    }
  }
  return res;
}

export function createDefaultPrismaStore(seedData = {}) {
  const store = {
    users: new Map(),
    accounts: new Map(),
    trades: new Map(),
    subscriptions: new Map(),
    leaderboardEntries: new Map(),
    playbookSetups: new Map(),
    disciplineScores: new Map(),
    disciplineRules: new Map(),
  };

  // Seed default personas
  for (const persona of Object.values(TEST_PERSONAS)) {
    store.users.set(persona.id, { ...persona, createdAt: new Date() });
  }

  // Populate custom seeds
  if (seedData.users) {
    for (const u of seedData.users) store.users.set(u.id, { ...u });
  }
  if (seedData.accounts) {
    for (const a of seedData.accounts) store.accounts.set(a.id, { ...a });
  }
  if (seedData.trades) {
    for (const t of seedData.trades) store.trades.set(t.id, { ...t });
  }
  if (seedData.subscriptions) {
    for (const s of seedData.subscriptions) store.subscriptions.set(s.id, { ...s });
  }
  if (seedData.leaderboardEntries) {
    for (const l of seedData.leaderboardEntries) store.leaderboardEntries.set(l.id, { ...l });
  }
  if (seedData.playbookSetups) {
    for (const p of seedData.playbookSetups) store.playbookSetups.set(p.id, { ...p });
  }

  const modelImpls = {
    user: {
      findUnique: async ({ where, select }) => {
        let u = null;
        if (where.id) u = store.users.get(where.id);
        else if (where.email) {
          u = Array.from(store.users.values()).find((x) => x.email === where.email);
        }
        if (!u) return null;
        return select ? projectSelect(u, select) : { ...u };
      },
      findMany: async ({ where, select, orderBy, skip = 0, take } = {}) => {
        let items = Array.from(store.users.values()).filter((u) => matchesWhere(u, where, store));
        items = sortItems(items, orderBy);
        if (skip) items = items.slice(skip);
        if (take != null) items = items.slice(0, take);
        return items.map((u) => (select ? projectSelect(u, select) : { ...u }));
      },
      count: async ({ where } = {}) => {
        return Array.from(store.users.values()).filter((u) => matchesWhere(u, where, store)).length;
      },
      create: async ({ data }) => {
        const id = data.id || `user_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        const record = { ...data, id, createdAt: new Date() };
        store.users.set(id, record);
        return { ...record };
      },
      update: async ({ where, data }) => {
        const u = store.users.get(where.id);
        if (!u) throw new Error(`User not found: ${where.id}`);
        Object.assign(u, data);
        return { ...u };
      },
    },

    account: {
      findMany: async ({ where, orderBy, include } = {}) => {
        let items = Array.from(store.accounts.values()).filter((a) => matchesWhere(a, where, store));
        items = sortItems(items, orderBy);
        return items.map((a) => {
          const res = { ...a };
          if (include?.brokerConnections) {
            res.brokerConnections = a.brokerConnections || [];
          }
          return res;
        });
      },
      findFirst: async ({ where, orderBy } = {}) => {
        let items = Array.from(store.accounts.values()).filter((a) => matchesWhere(a, where, store));
        items = sortItems(items, orderBy);
        return items[0] ? { ...items[0] } : null;
      },
      findUnique: async ({ where }) => {
        const a = store.accounts.get(where.id);
        return a ? { ...a } : null;
      },
      count: async ({ where } = {}) => {
        return Array.from(store.accounts.values()).filter((a) => matchesWhere(a, where, store)).length;
      },
      create: async ({ data, include }) => {
        const id = data.id || `acc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        const record = { ...data, id, createdAt: new Date() };
        store.accounts.set(id, record);
        const res = { ...record };
        if (include?.brokerConnections) res.brokerConnections = [];
        return res;
      },
      update: async ({ where, data }) => {
        const a = store.accounts.get(where.id);
        if (!a) throw new Error(`Account not found: ${where.id}`);
        Object.assign(a, data);
        return { ...a };
      },
      deleteMany: async ({ where } = {}) => {
        let count = 0;
        for (const [id, a] of store.accounts.entries()) {
          if (matchesWhere(a, where, store)) {
            store.accounts.delete(id);
            count++;
          }
        }
        return { count };
      },
    },

    trade: {
      findMany: async ({ where, select, orderBy, skip = 0, take, include } = {}) => {
        let items = Array.from(store.trades.values()).filter((t) => matchesWhere(t, where, store));
        items = sortItems(items, orderBy);
        if (skip) items = items.slice(skip);
        if (take != null) items = items.slice(0, take);
        return items.map((t) => {
          if (select) return projectSelect(t, select);
          const res = { ...t };
          if (include?.account) {
            res.account = store.accounts.get(t.accountId) || { name: "Primary Account" };
          }
          if (include?.tags) res.tags = [];
          if (include?.mistakes) res.mistakes = [];
          if (include?.executions) res.executions = [];
          return res;
        });
      },
      findFirst: async ({ where, orderBy } = {}) => {
        let items = Array.from(store.trades.values()).filter((t) => matchesWhere(t, where, store));
        items = sortItems(items, orderBy);
        return items[0] ? { ...items[0] } : null;
      },
      count: async ({ where } = {}) => {
        return Array.from(store.trades.values()).filter((t) => matchesWhere(t, where, store)).length;
      },
      create: async ({ data, include }) => {
        const id = data.id || `trade_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        const record = { ...data, id, createdAt: new Date() };
        store.trades.set(id, record);
        const res = { ...record };
        if (include?.account) {
          res.account = store.accounts.get(record.accountId) || { name: "Primary Account" };
        }
        if (include?.tags) res.tags = [];
        if (include?.mistakes) res.mistakes = [];
        if (include?.executions) res.executions = [];
        return res;
      },
      update: async ({ where, data }) => {
        const t = store.trades.get(where.id);
        if (!t) throw new Error(`Trade not found: ${where.id}`);
        Object.assign(t, data);
        return { ...t };
      },
      updateMany: async ({ where, data } = {}) => {
        let count = 0;
        for (const t of store.trades.values()) {
          if (matchesWhere(t, where, store)) {
            Object.assign(t, data);
            count++;
          }
        }
        return { count };
      },
      deleteMany: async ({ where } = {}) => {
        let count = 0;
        for (const [id, t] of store.trades.entries()) {
          if (matchesWhere(t, where, store)) {
            store.trades.delete(id);
            count++;
          }
        }
        return { count };
      },
    },

    setup: {
      findMany: async ({ where, orderBy } = {}) => {
        let items = Array.from(store.playbookSetups.values()).filter((s) => matchesWhere(s, where, store));
        items = sortItems(items, orderBy);
        return items.map((s) => ({ ...s }));
      },
      findFirst: async ({ where } = {}) => {
        const items = Array.from(store.playbookSetups.values()).filter((s) => matchesWhere(s, where, store));
        return items[0] ? { ...items[0] } : null;
      },
      create: async ({ data }) => {
        const id = data.id || `setup_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        const record = { ...data, id, createdAt: new Date() };
        store.playbookSetups.set(id, record);
        return { ...record };
      },
    },

    disciplineRule: {
      findMany: async ({ where } = {}) => {
        return Array.from(store.disciplineRules.values()).filter((r) => matchesWhere(r, where, store));
      },
      create: async ({ data }) => {
        const id = data.id || `rule_${Date.now()}`;
        const record = { ...data, id, createdAt: new Date() };
        store.disciplineRules.set(id, record);
        return { ...record };
      },
    },

    execution: {
      deleteMany: async () => ({ count: 0 }),
    },
    tradeTag: {
      deleteMany: async () => ({ count: 0 }),
    },
    tradeMistake: {
      deleteMany: async () => ({ count: 0 }),
    },

    userSubscription: {
      findFirst: async ({ where, orderBy } = {}) => {
        let items = Array.from(store.subscriptions.values()).filter((s) => matchesWhere(s, where, store));
        items = sortItems(items, orderBy);
        return items[0] ? { ...items[0] } : null;
      },
      findUnique: async ({ where }) => {
        const s = store.subscriptions.get(where.id);
        return s ? { ...s } : null;
      },
      update: async ({ where, data }) => {
        const s = store.subscriptions.get(where.id);
        if (!s) throw new Error(`Subscription not found: ${where.id}`);
        Object.assign(s, data);
        return { ...s };
      },
      create: async ({ data }) => {
        const id = data.id || `sub_${Date.now()}`;
        const record = { ...data, id, createdAt: new Date() };
        store.subscriptions.set(id, record);
        return { ...record };
      },
    },

    leaderboardEntry: {
      findMany: async ({ where, orderBy, take, skip = 0, include } = {}) => {
        let items = Array.from(store.leaderboardEntries.values()).filter((e) => matchesWhere(e, where, store));
        items = sortItems(items, orderBy);
        if (skip) items = items.slice(skip);
        if (take != null) items = items.slice(0, take);
        return items.map((e) => {
          const res = { ...e };
          if (include?.user) {
            const u = store.users.get(e.userId);
            res.user = u
              ? { fullName: u.fullName, email: u.email, isVerifiedTrader: u.isVerifiedTrader, isBanned: u.isBanned }
              : null;
          }
          return res;
        });
      },
      findFirst: async ({ where, orderBy } = {}) => {
        let items = Array.from(store.leaderboardEntries.values()).filter((e) => matchesWhere(e, where, store));
        items = sortItems(items, orderBy);
        return items[0] ? { ...items[0] } : null;
      },
      findUnique: async ({ where }) => {
        const e = store.leaderboardEntries.get(where.id);
        return e ? { ...e } : null;
      },
      upsert: async ({ where, update, create }) => {
        let e = null;
        if (where.userId_period_category) {
          const key = `${where.userId_period_category.userId}_${where.userId_period_category.period}_${where.userId_period_category.category}`;
          e = Array.from(store.leaderboardEntries.values()).find(
            (x) => `${x.userId}_${x.period}_${x.category}` === key
          );
        } else if (where.id) {
          e = store.leaderboardEntries.get(where.id);
        }
        if (e) {
          Object.assign(e, update);
          return { ...e };
        } else {
          const id = create.id || `lb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
          const record = { ...create, id, createdAt: new Date() };
          store.leaderboardEntries.set(id, record);
          return { ...record };
        }
      },
      update: async ({ where, data }) => {
        const e = store.leaderboardEntries.get(where.id);
        if (!e) throw new Error(`LeaderboardEntry not found: ${where.id}`);
        Object.assign(e, data);
        return { ...e };
      },
      updateMany: async ({ where, data } = {}) => {
        let count = 0;
        for (const e of store.leaderboardEntries.values()) {
          if (matchesWhere(e, where, store)) {
            Object.assign(e, data);
            count++;
          }
        }
        return { count };
      },
      create: async ({ data }) => {
        const id = data.id || `lb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        const record = { ...data, id, createdAt: new Date() };
        store.leaderboardEntries.set(id, record);
        return { ...record };
      },
    },

    disciplineScore: {
      findFirst: async ({ where, orderBy } = {}) => {
        let items = Array.from(store.disciplineScores.values()).filter((s) => matchesWhere(s, where, store));
        items = sortItems(items, orderBy);
        return items[0] ? { ...items[0] } : null;
      },
      create: async ({ data }) => {
        const id = data.id || `disc_${Date.now()}`;
        const record = { ...data, id, createdAt: new Date() };
        store.disciplineScores.set(id, record);
        return { ...record };
      },
    },
  };

  return { store, modelImpls };
}

// Attach proxy delegate to globalThis.prisma before any routes load
const createDelegate = (modelName) => {
  return new Proxy(
    {},
    {
      get(target, prop) {
        if (typeof prop === "symbol" || prop === "then" || prop === "catch") {
          return undefined;
        }
        if (!activePrismaStore) {
          activePrismaStore = createDefaultPrismaStore();
        }
        const model = activePrismaStore.modelImpls[modelName];
        if (!model || typeof model[prop] !== "function") {
          return async () => ({ count: 0 });
        }
        return model[prop];
      },
      set(target, prop, value) {
        if (!activePrismaStore) {
          activePrismaStore = createDefaultPrismaStore();
        }
        if (!activePrismaStore.modelImpls[modelName]) {
          activePrismaStore.modelImpls[modelName] = {};
        }
        activePrismaStore.modelImpls[modelName][prop] = value;
        return true;
      },
    }
  );
};

const proxyPrisma = new Proxy(
  {},
  {
    get(target, prop) {
      if (typeof prop === "symbol" || prop === "then" || prop === "catch") {
        return undefined;
      }
      if (prop === "$transaction") {
        return async (arg) => {
          if (typeof arg === "function") return arg(proxyPrisma);
          if (Array.isArray(arg)) return Promise.all(arg);
          return arg;
        };
      }
      return createDelegate(prop);
    },
    set(target, prop, value) {
      if (prop === "trade" || prop === "user" || prop === "account") {
        if (!activePrismaStore) {
          activePrismaStore = createDefaultPrismaStore();
        }
        activePrismaStore.modelImpls[prop] = value;
        return true;
      }
      target[prop] = value;
      return true;
    },
  }
);

globalThis.prisma = proxyPrisma;

export function setupPrismaMock(seedData = {}) {
  activePrismaStore = createDefaultPrismaStore(seedData);
  return { store: activePrismaStore.store, prismaMock: proxyPrisma };
}

export function resetPrismaMock() {
  activePrismaStore = createDefaultPrismaStore();
  return activePrismaStore;
}

// Initialize default store immediately
activePrismaStore = createDefaultPrismaStore();

// ---------------------------------------------------------------------------
// Route Handlers & Authentic Route Invoker (invokeApiRoute)
// ---------------------------------------------------------------------------
import { NextRequest } from "next/server.js";
import { setTestUser, clearTestUser } from "@/lib/auth";
import * as TradesRoute from "@/app/api/trades/route";
import * as AccountsRoute from "@/app/api/accounts/route";
import * as CancelSubRoute from "@/app/api/payments/subscription/cancel/route";
import * as AdminUsersRoute from "@/app/api/admin/users/route";
import * as AdminLbRoute from "@/app/api/admin/leaderboard/route";
import * as LbRoute from "@/app/api/leaderboard/route";
import * as DisciplineRoute from "@/app/api/discipline/route";
import * as SetupsRoute from "@/app/api/setups/route";
import * as RefundRoute from "@/app/api/payments/refund/request/route";

const ROUTE_MODULES = {
  "/api/trades": TradesRoute,
  "/api/accounts": AccountsRoute,
  "/api/payments/subscription/cancel": CancelSubRoute,
  "/api/admin/users": AdminUsersRoute,
  "/api/admin/leaderboard": AdminLbRoute,
  "/api/leaderboard": LbRoute,
  "/api/discipline": DisciplineRoute,
  "/api/setups": SetupsRoute,
  "/api/payments/refund/request": RefundRoute,
};

async function getRouteModule(endpoint) {
  return ROUTE_MODULES[endpoint];
}

export async function invokeApiRoute(
  endpoint,
  method,
  { user = null, body = null, searchParams = {}, headers = {} } = {}
) {
  const routeModule = await getRouteModule(endpoint);
  if (!routeModule) {
    throw new Error(`Route handler not registered for endpoint: ${endpoint}`);
  }

  const handler = routeModule[method];
  if (typeof handler !== "function") {
    throw new Error(`Method ${method} not exported by route module for ${endpoint}`);
  }

  setTestUser(user);

  try {
    const url = new URL(`http://localhost:3000${endpoint}`);
    if (searchParams) {
      for (const [k, v] of Object.entries(searchParams)) {
        if (v !== undefined && v !== null) {
          url.searchParams.set(k, String(v));
        }
      }
    }

    const hasBody = method !== "GET" && method !== "HEAD" && body !== null;
    const reqHeaders = new Headers(headers);
    if (hasBody) {
      reqHeaders.set("content-type", "application/json");
    }
    reqHeaders.set("host", "localhost:3000");

    const req = new NextRequest(url.toString(), {
      method,
      headers: reqHeaders,
      body: hasBody ? JSON.stringify(body) : undefined,
    });

    const response = await handler(req);
    const status = response.status;
    let json = null;
    try {
      json = await response.json();
    } catch {
      // Body not JSON
    }

    return { status, json, headers: response.headers, rawResponse: response };
  } finally {
    clearTestUser();
  }
}

// ---------------------------------------------------------------------------
// Direct Re-Exports of Authentic Application Business Logic Modules
// ---------------------------------------------------------------------------
export {
  DEFAULT_USER_PROFILES,
  AVAILABLE_ACCOUNTS,
  getTradeAccountCategory,
  filterTradesByAccount,
  getAccountName,
  getUserProfiles,
} from "@/lib/trade-accounts";

export {
  setTradesInMemory,
  getTradesFromMemory,
  clearTradesMemory,
  removeTradesFromCache,
  shiftTradesInCache,
  reconcileTrades,
  markUserChangePending,
  hasUserChangePending,
  clearUserChangePending,
  getLastUserMutationTimestamp,
  DB_SYNC_INTERVAL_MS,
  getClientCache,
  setClientCache,
  invalidateClientCache,
} from "@/lib/client-cache";

export function isTradeDeleted(id) {
  const trades = getTradesFromMemory();
  return trades ? !trades.some((t) => t.id === id) : true;
}

export {
  formatCurrency,
  formatNetPnl,
  formatCompactNumber,
  formatSmartCompactPnl,
  truncateText,
  formatDate,
  debounce,
  throttle,
  safeParseDateToIso,
  cn,
} from "@/lib/utils";

export {
  getActiveCurrency,
  setActiveCurrency,
  syncDominantCurrency,
  getCurrencyBreakdown,
} from "@/lib/currency";

export async function getPeriodDateRange(period) {
  const mod = await import("@/lib/leaderboard/calculator");
  return mod.getPeriodDateRange(period);
}

export async function calculateUserLeaderboardMetrics(userId, period, category) {
  const mod = await import("@/lib/leaderboard/calculator");
  return mod.calculateUserLeaderboardMetrics(userId, period, category);
}

export async function recomputeLeaderboardForPeriod(period, category) {
  const mod = await import("@/lib/leaderboard/calculator");
  return mod.recomputeLeaderboardForPeriod(period, category);
}

export async function recomputeUserLeaderboard(userId) {
  const mod = await import("@/lib/leaderboard/calculator");
  return mod.recomputeUserLeaderboard(userId);
}

export async function clearLeaderboardApiCache() {
  const mod = await import("@/app/api/leaderboard/route");
  return mod.clearLeaderboardApiCache();
}

// ---------------------------------------------------------------------------
// Helpers & Utilities
// ---------------------------------------------------------------------------

/**
 * Generate a signed JWT session cookie matching src/lib/auth.ts
 */
export async function createTestSessionToken(userId, options = {}) {
  const expiresIn = options.expiresIn || "1d";
  return await new SignJWT({ userId, ...options.payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(secretKeyBytes);
}

/**
 * Direct string component extraction preventing UTC midnight timezone shift bugs
 */
export function extractCalendarDate(dateInput) {
  if (!dateInput) return null;
  const str =
    typeof dateInput === "string"
      ? dateInput
      : dateInput instanceof Date
      ? dateInput.toISOString()
      : String(dateInput);
  const match = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return null;
  return {
    year: parseInt(match[1], 10),
    month: parseInt(match[2], 10) - 1, // 0-indexed month (0 = January)
    day: parseInt(match[3], 10),
    dateKey: `${match[1]}-${match[2]}-${match[3]}`,
  };
}

/**
 * Mock Clock wrapper for time-travel testing
 */
export async function withMockClock(mockEpochMs, fn) {
  const originalNow = Date.now;
  const originalDate = globalThis.Date;

  try {
    Date.now = () => mockEpochMs;
    class MockDate extends originalDate {
      constructor(...args) {
        if (args.length === 0) {
          super(mockEpochMs);
        } else {
          super(...args);
        }
      }
      static now() {
        return mockEpochMs;
      }
    }
    globalThis.Date = MockDate;

    return await fn();
  } finally {
    Date.now = originalNow;
    globalThis.Date = originalDate;
  }
}

/**
 * Read source file from project repository
 */
export function readProjectSource(relPath) {
  const fullPath = path.isAbsolute(relPath) ? relPath : path.join(projectRoot, relPath);
  return fs.readFileSync(fullPath, "utf-8");
}

/**
 * Source code contract regex assertion
 */
export function assertContractMatch(source, regex, message) {
  assert.match(source, regex, message || `Source code failed expected contract pattern: ${regex}`);
}

/**
 * Source code contract regex exclusion assertion
 */
export function assertContractExcludes(source, regex, message) {
  assert.doesNotMatch(source, regex, message || `Source code contains forbidden pattern: ${regex}`);
}
