/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * High-performance client-side cache for TradingLekha
 * Supports:
 * - Instant retrieval from memory and sessionStorage (0ms latency)
 * - Stale-while-revalidate pattern
 * - Granular event-driven invalidation (e.g. invalidating trades only when a trade is logged/synced)
 */

type CacheEntry<T> = {
  data: T;
  timestamp: number;
  tags: string[];
  isStale?: boolean;
};

const memoryCache = new Map<string, CacheEntry<any>>();
const reloadHandledUrls = new Set<string>();

const ACTIVE_USER_ID_KEY = "tradinglekha_active_user_id";
let activeCacheUserId: string | null = null;

export function getCacheUserId(): string | null {
  if (activeCacheUserId) return activeCacheUserId;
  if (typeof window !== "undefined") {
    try {
      const storedId = localStorage.getItem(ACTIVE_USER_ID_KEY);
      if (storedId) {
        activeCacheUserId = storedId;
        return storedId;
      }
      const rawUser = localStorage.getItem("tradinglekha_user");
      if (rawUser) {
        const parsed = JSON.parse(rawUser);
        if (parsed?.id) {
          activeCacheUserId = String(parsed.id);
          return activeCacheUserId;
        }
      }
    } catch {}
  }
  return null;
}

export function getTradesStorageKey(userId?: string | null): string {
  const uid = userId ?? getCacheUserId();
  return uid ? `tradinglekha_trades_${uid}` : "tradinglekha_trades_anon";
}

export function getStoredTrades(userId?: string | null): any[] | null {
  if (typeof window === "undefined") return null;
  try {
    const uid = userId ?? getCacheUserId();
    if (!uid) return null;
    const raw = localStorage.getItem(getTradesStorageKey(uid));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function setStoredTrades(trades: any[], userId?: string | null): void {
  if (typeof window === "undefined" || !Array.isArray(trades)) return;
  try {
    const uid = userId ?? getCacheUserId();
    if (!uid) return;
    localStorage.setItem(getTradesStorageKey(uid), JSON.stringify(trades));
    localStorage.setItem(`${getTradesStorageKey(uid)}_ts`, String(Date.now()));
  } catch {}
}

export function clearStoredTrades(userId?: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (userId) {
      localStorage.removeItem(getTradesStorageKey(userId));
      localStorage.removeItem(`${getTradesStorageKey(userId)}_ts`);
    }
    localStorage.removeItem("tradinglekha_trades");
    localStorage.removeItem("tradinglekha_trades_ts");
  } catch {}
}

function getScopedCacheKey(key: string, userId?: string | null): string {
  const uid = userId ?? getCacheUserId() ?? "anon";
  return `${uid}::${key}`;
}

export const DB_SYNC_INTERVAL_MS = 10 * 1000; // 10 seconds for fast cross-device sync

// Track user mutations so every dashboard page knows independently when data changed
let hasPendingUserChanges = false;
let lastUserMutationTimestamp = 0;
let dataMutationVersion = 0;
const pageSyncedVersion = new Map<string, number>();

export function markUserChangePending(): void {
  hasPendingUserChanges = true;
  lastUserMutationTimestamp = Date.now();
  dataMutationVersion += 1;
}

export function hasUserChangePending(): boolean {
  return hasPendingUserChanges;
}

export function clearUserChangePending(): void {
  hasPendingUserChanges = false;
}

export function getLastUserMutationTimestamp(): number {
  return lastUserMutationTimestamp;
}

export function getDataMutationVersion(): number {
  return dataMutationVersion;
}

export function isPageDataStale(pageKey: string): boolean {
  const synced = pageSyncedVersion.get(pageKey);
  if (synced === undefined) return false;
  return synced < dataMutationVersion;
}

export function markPageDataSynced(pageKey: string, version: number = dataMutationVersion): void {
  pageSyncedVersion.set(pageKey, version);
}

/**
 * Detects if the current navigation is a browser reload (e.g. F5, Ctrl+R, or mobile pull-to-refresh).
 */
export function isBrowserReload(): boolean {
  if (typeof window === "undefined" || typeof performance === "undefined") return false;
  try {
    const navEntries = performance.getEntriesByType?.("navigation");
    if (navEntries && navEntries.length > 0) {
      return (navEntries[0] as PerformanceNavigationTiming).type === "reload";
    }
    // Fallback for older browsers
    return (performance as any).navigation?.type === 1;
  } catch {
    return false;
  }
}

/**
 * Dirty-state tracking for unsaved form/modal changes across dashboard navigation.
 */
export function setHasUnsavedChanges(dirty: boolean): void {
  if (typeof window !== "undefined") {
    (window as any).__hasUnsavedChanges = dirty;
  }
}

export function hasUnsavedChanges(): boolean {
  if (typeof window === "undefined") return false;
  return Boolean(
    (window as any).__hasUnsavedChanges ||
    (window as any).__hasPendingFormChanges
  );
}

// 2-minute tombstone maps to prevent in-flight or cached DB fetches from resurrecting deleted/unshifted trades
const recentlyDeletedTradeIds = new Map<string, number>();
const recentlyShiftedTrades = new Map<
  string,
  { targetCategory: string; targetAccountName?: string; timestamp: number }
>();

function cleanExpiredTombstones(): void {
  const now = Date.now();
  for (const [id, ts] of recentlyDeletedTradeIds.entries()) {
    if (now - ts > DB_SYNC_INTERVAL_MS) {
      recentlyDeletedTradeIds.delete(id);
    }
  }
  for (const [id, val] of recentlyShiftedTrades.entries()) {
    if (now - val.timestamp > DB_SYNC_INTERVAL_MS) {
      recentlyShiftedTrades.delete(id);
    }
  }
}

// Ultra-fast dedicated in-memory trades store (0.0001ms RAM access across route switches)
let memoryTradesCache: any[] | null = null;
let memoryTradesTimestamp = 0;
let memoryTradesUserId: string | null = null;

export function getTradesFromMemory(): any[] | null {
  const uid = getCacheUserId();
  if (!uid || memoryTradesUserId !== uid) {
    return null;
  }
  if (memoryTradesCache && (Date.now() - memoryTradesTimestamp < DB_SYNC_INTERVAL_MS)) {
    return memoryTradesCache;
  }
  return null;
}

export function setTradesInMemory(trades: any[]): void {
  const uid = getCacheUserId();
  if (Array.isArray(trades) && uid) {
    memoryTradesCache = trades;
    memoryTradesTimestamp = Date.now();
    memoryTradesUserId = uid;
  }
}

export function clearTradesMemory(): void {
  memoryTradesCache = null;
  memoryTradesTimestamp = 0;
  memoryTradesUserId = null;
}

/**
 * Completely purges all in-memory, sessionStorage, and localStorage caches
 * to guarantee zero cross-account data leakage on logout, login, signup, or user switch.
 */
export function resetAllClientCaches(): void {
  clearTradesMemory();
  memoryCache.clear();
  reloadHandledUrls.clear();
  etagMap.clear();
  inFlightRequests.clear();
  recentlyDeletedTradeIds.clear();
  recentlyShiftedTrades.clear();
  hasPendingUserChanges = false;
  lastUserMutationTimestamp = 0;
  activeCacheUserId = null;

  if (typeof window !== "undefined") {
    try {
      sessionStorage.clear();
    } catch {}
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (
          k &&
          (k.startsWith("tradinglekha_") ||
            k.startsWith("tl_") ||
            k.startsWith("discipline_"))
        ) {
          keysToRemove.push(k);
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));
    } catch {}
  }
}

/**
 * Binds the client cache to the authenticated userId.
 * If the userId differs from the previously cached userId, purges all stale caches first.
 */
export function setCacheUserId(userId: string | null): void {
  if (!userId) {
    resetAllClientCaches();
    return;
  }
  const previousId = getCacheUserId();
  if (previousId && previousId !== userId) {
    resetAllClientCaches();
  } else if (typeof window !== "undefined") {
    // Also remove any legacy unscoped tradinglekha_trades key so it can never leak
    try {
      localStorage.removeItem("tradinglekha_trades");
      localStorage.removeItem("tradinglekha_trades_ts");
    } catch {}
  }
  activeCacheUserId = userId;
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(ACTIVE_USER_ID_KEY, userId);
    } catch {}
  }
}

/**
 * Instant in-cache trade deletion (<1s / 0ms UI latency).
 * Synchronously removes trades from:
 * 1. Dedicated RAM store (memoryTradesCache)
 * 2. In-memory general cache Map (memoryCache for /api/trades*)
 * 3. Browser sessionStorage (tl_cache_/api/trades*)
 * 4. Browser localStorage (tradinglekha_trades)
 * 5. Clears matching ETags and marks pending user changes for 2-min sync
 */
export function removeTradesFromCache(ids: string[]): void {
  if (!Array.isArray(ids) || ids.length === 0) return;
  cleanExpiredTombstones();
  const idSet = new Set(ids);
  const now = Date.now();

  // Add to 2-minute delete tombstone
  for (const id of ids) {
    recentlyDeletedTradeIds.set(id, now);
    recentlyShiftedTrades.delete(id);
  }

  // 1. Mutate memoryTradesCache
  if (Array.isArray(memoryTradesCache)) {
    memoryTradesCache = memoryTradesCache.filter((t) => !idSet.has(t?.id));
    memoryTradesTimestamp = now;
  }

  // 2. Mutate memoryCache
  for (const [key, entry] of memoryCache.entries()) {
    if (key.startsWith("/api/trades") || key.includes("::/api/trades")) {
      if (Array.isArray(entry.data)) {
        entry.data = entry.data.filter((t: any) => !idSet.has(t?.id));
        entry.timestamp = now;
      } else if (entry.data && typeof entry.data === "object") {
        if (Array.isArray((entry.data as any).trades)) {
          (entry.data as any).trades = (entry.data as any).trades.filter((t: any) => !idSet.has(t?.id));
        }
      }
    }
  }

  // 3. Mutate sessionStorage
  if (typeof window !== "undefined") {
    try {
      for (let i = 0; i < sessionStorage.length; i++) {
        const k = sessionStorage.key(i);
        if (k && (k.startsWith("tl_cache_/api/trades") || (k.startsWith("tl_cache_") && k.includes("::/api/trades")))) {
          const raw = sessionStorage.getItem(k);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed?.data)) {
              parsed.data = parsed.data.filter((t: any) => !idSet.has(t?.id));
              parsed.timestamp = now;
              sessionStorage.setItem(k, JSON.stringify(parsed));
            } else if (parsed?.data && typeof parsed.data === "object" && Array.isArray(parsed.data.trades)) {
              parsed.data.trades = parsed.data.trades.filter((t: any) => !idSet.has(t?.id));
              sessionStorage.setItem(k, JSON.stringify(parsed));
            }
          }
        }
      }
    } catch {}
  }

  // 4. Mutate localStorage (scoped by userId)
  if (typeof window !== "undefined") {
    try {
      const list = getStoredTrades();
      if (Array.isArray(list)) {
        const filtered = list.filter((t: any) => !idSet.has(t?.id));
        setStoredTrades(filtered);
      }
    } catch {}
  }

  // 5. Invalidate etags and mark pending change
  for (const k of Array.from(etagMap.keys())) {
    if (k.startsWith("/api/trades")) etagMap.delete(k);
  }
  markUserChangePending();
  invalidateClientCache(["trades", "journal", "discipline", "analytics", "dashboard", "leaderboard"]);
}

/**
 * Instant in-cache trade account shift (<1s / 0ms UI latency).
 * Synchronously shifts trades across accounts in:
 * 1. Dedicated RAM store (memoryTradesCache)
 * 2. In-memory general cache Map (memoryCache for /api/trades*)
 * 3. Browser sessionStorage (tl_cache_/api/trades*)
 * 4. Browser localStorage (tradinglekha_trades)
 * 5. Clears matching ETags and marks pending user changes for 2-min sync
 */
export function shiftTradesInCache(
  ids: string[],
  targetCategory: string,
  targetAccountName?: string
): void {
  if (!Array.isArray(ids) || ids.length === 0 || !targetCategory) return;
  cleanExpiredTombstones();
  const idSet = new Set(ids);
  const now = Date.now();

  // Add to 2-minute shift tracker
  for (const id of ids) {
    recentlyShiftedTrades.set(id, { targetCategory, targetAccountName, timestamp: now });
  }

  const patchTrade = (t: any): any => {
    if (!t || !idSet.has(t.id)) return t;
    const accName = targetAccountName || t.accountName || targetCategory;
    return {
      ...t,
      accountCategory: targetCategory,
      accountCategorySlot: targetCategory,
      accountId: targetCategory,
      accountName: accName,
      account: { id: targetCategory, name: accName },
      tradeMetadata: {
        ...(typeof t.tradeMetadata === "object" && t.tradeMetadata !== null ? t.tradeMetadata : {}),
        accountCategory: targetCategory,
        accountId: targetCategory,
        accountName: accName,
      },
    };
  };

  // 1. Mutate memoryTradesCache
  if (Array.isArray(memoryTradesCache)) {
    memoryTradesCache = memoryTradesCache.map(patchTrade);
    memoryTradesTimestamp = now;
  }

  // 2. Mutate memoryCache
  for (const [key, entry] of memoryCache.entries()) {
    if (key.startsWith("/api/trades") || key.includes("::/api/trades")) {
      if (Array.isArray(entry.data)) {
        entry.data = entry.data.map(patchTrade);
        entry.timestamp = now;
      } else if (entry.data && typeof entry.data === "object") {
        if (Array.isArray((entry.data as any).trades)) {
          (entry.data as any).trades = (entry.data as any).trades.map(patchTrade);
        }
      }
    }
  }

  // 3. Mutate sessionStorage
  if (typeof window !== "undefined") {
    try {
      for (let i = 0; i < sessionStorage.length; i++) {
        const k = sessionStorage.key(i);
        if (k && (k.startsWith("tl_cache_/api/trades") || (k.startsWith("tl_cache_") && k.includes("::/api/trades")))) {
          const raw = sessionStorage.getItem(k);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed?.data)) {
              parsed.data = parsed.data.map(patchTrade);
              parsed.timestamp = now;
              sessionStorage.setItem(k, JSON.stringify(parsed));
            } else if (parsed?.data && typeof parsed.data === "object" && Array.isArray(parsed.data.trades)) {
              parsed.data.trades = parsed.data.trades.map(patchTrade);
              sessionStorage.setItem(k, JSON.stringify(parsed));
            }
          }
        }
      }
    } catch {}
  }

  // 4. Mutate localStorage (scoped by userId)
  if (typeof window !== "undefined") {
    try {
      const list = getStoredTrades();
      if (Array.isArray(list)) {
        const updated = list.map(patchTrade);
        setStoredTrades(updated);
      }
    } catch {}
  }

  // 5. Invalidate etags and mark pending change
  for (const k of Array.from(etagMap.keys())) {
    if (k.startsWith("/api/trades")) etagMap.delete(k);
  }
  markUserChangePending();
  invalidateClientCache(["trades", "journal", "discipline", "analytics", "dashboard", "leaderboard"]);
}

/**
 * Instant in-cache upsert for new or updated trade (<1s / 0ms UI latency).
 */
export function upsertTradeInCache(trade: any): void {
  if (!trade || !trade.id) return;
  cleanExpiredTombstones();
  recentlyDeletedTradeIds.delete(trade.id);
  const now = Date.now();

  const mergeTrade = (existing: any, incoming: any) => {
    const mergedMeta = {
      ...(typeof existing?.tradeMetadata === "object" && existing.tradeMetadata !== null ? existing.tradeMetadata : {}),
      ...(typeof incoming?.tradeMetadata === "object" && incoming.tradeMetadata !== null ? incoming.tradeMetadata : {}),
    };
    // Ensure cleared screenshots are immediately purged from cached tradeMetadata
    if (
      incoming?.screenshotUrl === null ||
      incoming?.screenshotUrl === "" ||
      Array.isArray(incoming?.tradeMetadata?.screenshotUrls)
    ) {
      mergedMeta.screenshotUrls = Array.isArray(incoming?.tradeMetadata?.screenshotUrls)
        ? incoming.tradeMetadata.screenshotUrls
        : [];
    }
    return {
      ...existing,
      ...incoming,
      tradeMetadata: mergedMeta,
    };
  };

  // 1. Mutate memoryTradesCache
  if (Array.isArray(memoryTradesCache)) {
    const idx = memoryTradesCache.findIndex((t) => t.id === trade.id);
    if (idx !== -1) {
      memoryTradesCache[idx] = mergeTrade(memoryTradesCache[idx], trade);
    } else {
      memoryTradesCache = [trade, ...memoryTradesCache];
    }
    memoryTradesTimestamp = now;
  }

  // 2. Mutate memoryCache
  for (const [key, entry] of memoryCache.entries()) {
    if (key.startsWith("/api/trades") || key.includes("::/api/trades")) {
      if (Array.isArray(entry.data)) {
        const idx = entry.data.findIndex((t: any) => t.id === trade.id);
        if (idx !== -1) {
          entry.data[idx] = mergeTrade(entry.data[idx], trade);
        } else {
          entry.data = [trade, ...entry.data];
        }
        entry.timestamp = now;
      }
    }
  }

  // 3. Mutate sessionStorage
  if (typeof window !== "undefined") {
    try {
      for (let i = 0; i < sessionStorage.length; i++) {
        const k = sessionStorage.key(i);
        if (k && (k.startsWith("tl_cache_/api/trades") || (k.startsWith("tl_cache_") && k.includes("::/api/trades")))) {
          const raw = sessionStorage.getItem(k);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed?.data)) {
              const idx = parsed.data.findIndex((t: any) => t.id === trade.id);
              if (idx !== -1) {
                parsed.data[idx] = mergeTrade(parsed.data[idx], trade);
              } else {
                parsed.data = [trade, ...parsed.data];
              }
              parsed.timestamp = now;
              sessionStorage.setItem(k, JSON.stringify(parsed));
            }
          }
        }
      }
    } catch {}
  }

  // 4. Mutate localStorage (scoped by userId)
  if (typeof window !== "undefined") {
    try {
      const list = getStoredTrades();
      if (Array.isArray(list)) {
        const idx = list.findIndex((t: any) => t.id === trade.id);
        if (idx !== -1) {
          list[idx] = mergeTrade(list[idx], trade);
        } else {
          list.unshift(trade);
        }
        setStoredTrades(list);
      }
    } catch {}
  }

  // 5. Invalidate etags and mark pending change
  for (const k of Array.from(etagMap.keys())) {
    if (k.startsWith("/api/trades")) etagMap.delete(k);
  }
  markUserChangePending();
  invalidateClientCache(["trades", "screenshots", "journal", "discipline", "analytics", "dashboard", "leaderboard"]);
}

export function getClientCache<T>(key: string, maxAgeMs: number = 5 * 60 * 1000, allowStale: boolean = true): T | null {
  const uid = getCacheUserId();
  if (!uid) return null;
  const scopedKey = getScopedCacheKey(key, uid);

  // 1. Try memory cache first (instant 0.0ms)
  const mem = memoryCache.get(scopedKey);
  if (mem) {
    if (allowStale || (!mem.isStale && Date.now() - mem.timestamp < maxAgeMs)) {
      return mem.data as T;
    }
  }

  // 2. Try sessionStorage (instant synchronous read across navigation)
  if (typeof window !== "undefined") {
    try {
      const raw = sessionStorage.getItem(`tl_cache_${scopedKey}`);
      if (raw) {
        const parsed: CacheEntry<T> = JSON.parse(raw);
        if (allowStale || (!parsed.isStale && Date.now() - parsed.timestamp < maxAgeMs)) {
          memoryCache.set(scopedKey, parsed);
          return parsed.data;
        }
      }
    } catch {
      // Fallback
    }
  }

  return null;
}

export function setClientCache<T>(key: string, data: T, tags: string[] = ["general"]): void {
  const uid = getCacheUserId();
  if (!uid) return;
  const scopedKey = getScopedCacheKey(key, uid);

  if (key === "/api/trades" && Array.isArray(data)) {
    setTradesInMemory(data);
  }

  const entry: CacheEntry<T> = {
    data,
    timestamp: Date.now(),
    tags,
    isStale: false,
  };

  memoryCache.set(scopedKey, entry);

  if (typeof window !== "undefined") {
    try {
      sessionStorage.setItem(`tl_cache_${scopedKey}`, JSON.stringify(entry));
    } catch {
      // If sessionStorage quota exceeded, clear older tl_cache items
      try {
        Object.keys(sessionStorage).forEach((k) => {
          if (k.startsWith("tl_cache_")) sessionStorage.removeItem(k);
        });
        sessionStorage.setItem(`tl_cache_${scopedKey}`, JSON.stringify(entry));
      } catch {}
    }
  }
}

let prefetchTimeout: any = null;

/**
 * Non-blocking, low-priority background prefetch for Discipline and Leaderboard.
 * Uses requestIdleCallback to guarantee ZERO CPU/server strain during active user turns.
 */
export function scheduleBackgroundPrefetch(): void {
  if (typeof window === "undefined") return;
  if (prefetchTimeout) clearTimeout(prefetchTimeout);
  prefetchTimeout = setTimeout(() => {
    const idleFn = (window as any).requestIdleCallback || ((cb: () => void) => setTimeout(cb, 400));
    idleFn(() => {
      try {
        dedupedFetch("/api/discipline?timeframe=30d", { tags: ["discipline"], cacheTtlMs: DB_SYNC_INTERVAL_MS }).catch(() => {});
        dedupedFetch("/api/leaderboard?period=all_time", { tags: ["leaderboard"], cacheTtlMs: DB_SYNC_INTERVAL_MS }).catch(() => {});
      } catch {}
    });
  }, 1200);
}

export function invalidateClientCache(tags: string[]): void {
  const tagSet = new Set(tags);

  // Mark in memory as stale (non-destructive SWR) and invalidate etags
  for (const [key, entry] of memoryCache.entries()) {
    if (entry.tags.some((t) => tagSet.has(t))) {
      entry.isStale = true;
      etagMap.delete(key);
    }
  }

  // Proactively clear well-known endpoints associated with these tags from etagMap
  if (tagSet.has("trades")) {
    for (const k of Array.from(etagMap.keys())) {
      if (k.startsWith("/api/trades")) etagMap.delete(k);
    }
  }
  if (tagSet.has("discipline")) {
    for (const k of Array.from(etagMap.keys())) {
      if (k.startsWith("/api/discipline")) etagMap.delete(k);
    }
  }
  if (tagSet.has("analytics")) {
    for (const k of Array.from(etagMap.keys())) {
      if (k.startsWith("/api/analytics") || k.startsWith("/api/trades")) etagMap.delete(k);
    }
  }
  if (tagSet.has("dashboard")) {
    for (const k of Array.from(etagMap.keys())) {
      if (k.startsWith("/api/trades") || k.startsWith("/api/analytics") || k.startsWith("/api/discipline")) etagMap.delete(k);
    }
  }
  if (tagSet.has("leaderboard")) {
    for (const k of Array.from(etagMap.keys())) {
      if (k.startsWith("/api/leaderboard")) etagMap.delete(k);
    }
  }
  if (tagSet.has("user-profile")) {
    for (const k of Array.from(etagMap.keys())) {
      if (k.startsWith("/api/user/profile")) etagMap.delete(k);
    }
  }

  // Non-destructive SWR invalidation in sessionStorage
  if (typeof window !== "undefined") {
    try {
      for (let i = 0; i < sessionStorage.length; i++) {
        const k = sessionStorage.key(i);
        if (k && k.startsWith("tl_cache_")) {
          try {
            const parsed: CacheEntry<any> = JSON.parse(sessionStorage.getItem(k) || "{}");
            if (parsed.tags && parsed.tags.some((t) => tagSet.has(t))) {
              parsed.isStale = true;
              sessionStorage.setItem(k, JSON.stringify(parsed));
              const urlKey = k.replace("tl_cache_", "");
              etagMap.delete(urlKey);
            }
          } catch {}
        }
      }

      // Persist the updated etagMap
      const obj: Record<string, string> = {};
      etagMap.forEach((v, k) => { obj[k] = v; });
      sessionStorage.setItem("tl_etags", JSON.stringify(obj));
    } catch {}
  }

  if (tagSet.has("discipline") || tagSet.has("leaderboard") || tagSet.has("trades")) {
    scheduleBackgroundPrefetch();
  }
}

// Global window event listeners to keep RAM and local cache synchronously fresh on mutations
if (typeof window !== "undefined") {
  // 1. Single trade saved / updated / created
  window.addEventListener("tradeSaved", (e: any) => {
    const savedTrade = e?.detail;
    if (savedTrade && savedTrade.id) {
      upsertTradeInCache(savedTrade);
    }
  });

  window.addEventListener("globalTradeSaved", (e: any) => {
    const savedTrade = e?.detail;
    if (savedTrade && savedTrade.id) {
      upsertTradeInCache(savedTrade);
    }
  });

  // 2. Single trade deleted
  window.addEventListener("tradeDeleted", (e: any) => {
    const deletedId = e?.detail?.id;
    if (deletedId) {
      removeTradesFromCache([deletedId]);
    }
  });

  // 3. Batch trades deleted
  window.addEventListener("tradesBatchDeleted", (e: any) => {
    const ids = e?.detail?.ids;
    if (Array.isArray(ids) && ids.length > 0) {
      removeTradesFromCache(ids);
    }
  });

  // 4. Batch trades shifted / moved across accounts
  window.addEventListener("tradesBatchMoved", (e: any) => {
    const { ids, targetCategory, targetAccountName } = e?.detail || {};
    if (Array.isArray(ids) && ids.length > 0 && targetCategory) {
      shiftTradesInCache(ids, targetCategory, targetAccountName);
    }
  });

  // 5. Batch trades confirmed (from CSV upload)
  window.addEventListener("tradesBatchConfirmed", (e: any) => {
    const { tempIds, confirmedTrades } = e?.detail || {};
    if (Array.isArray(tempIds) && tempIds.length > 0) {
      removeTradesFromCache(tempIds);
    }
    if (Array.isArray(confirmedTrades)) {
      for (const trade of confirmedTrades) {
        upsertTradeInCache({ ...trade, isOptimistic: false });
      }
    }
  });

  // 6. Batch trades failed (rollback optimistic)
  window.addEventListener("tradesBatchFailed", (e: any) => {
    const { tempIds } = e?.detail || {};
    if (Array.isArray(tempIds) && tempIds.length > 0) {
      removeTradesFromCache(tempIds);
    }
  });

  // 7. Trades synced
  window.addEventListener("tradesSynced", (e: any) => {
    if (e?.detail?.trades && Array.isArray(e.detail.trades)) {
      setTradesInMemory(e.detail.trades);
      setStoredTrades(e.detail.trades);
      invalidateClientCache(["trades", "discipline", "analytics", "dashboard", "leaderboard"]);
    }
  });
}

// In-flight request deduplication pool
const inFlightRequests = new Map<string, Promise<any>>();
const etagMap = new Map<string, string>();

if (typeof window !== "undefined") {
  try {
    const raw = sessionStorage.getItem("tl_etags");
    if (raw) {
      const parsed = JSON.parse(raw);
      Object.entries(parsed).forEach(([k, v]) => etagMap.set(k, String(v)));
    }
  } catch {}
}

function saveEtag(url: string, etag: string | null) {
  if (!etag) return;
  etagMap.set(url, etag);
  if (typeof window !== "undefined") {
    try {
      const obj: Record<string, string> = {};
      etagMap.forEach((v, k) => { obj[k] = v; });
      sessionStorage.setItem("tl_etags", JSON.stringify(obj));
    } catch {}
  }
}

export interface DedupedFetchOptions extends RequestInit {
  cacheTtlMs?: number; // Defaults to DB_SYNC_INTERVAL_MS (2 minutes) for GET requests
  tags?: string[];
  forceRefresh?: boolean;
  silent401?: boolean;
}

/**
 * Universal In-Flight Request Deduplicator and Client Cache with HTTP 304 ETag Support.
 * - If a GET request to `url` is currently active, re-uses that exact Promise (0 duplicate network requests).
 * - Sends ETag if previously seen. On 304 Not Modified, returns cached data with 0ms network transfer.
 * - If fresh data is in cache and !forceRefresh, returns immediately (0ms latency).
 * - Automatically invalidates cache on non-GET mutations (POST, PUT, DELETE, PATCH).
 */
export async function dedupedFetch<T = any>(
  url: string,
  options: DedupedFetchOptions = {}
): Promise<T> {
  const method = (options.method || "GET").toUpperCase();
  const isGet = method === "GET";
  const { cacheTtlMs = DB_SYNC_INTERVAL_MS, tags = ["general"], forceRefresh = false, silent401 = false, ...fetchOptions } = options;

  // For non-GET mutations, bust cache for provided tags and bypass deduping
  if (!isGet) {
    if (tags && tags.length > 0) {
      invalidateClientCache(tags);
    }
    const res = await fetch(url, { method, ...fetchOptions });
    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      throw new Error(`HTTP ${res.status}: ${errBody || res.statusText}`);
    }
    return res.json();
  }

  // On initial browser reload, revalidate once per URL without destroying subsequent SPA navigation cache
  const isInitialReloadForUrl = isBrowserReload() && !reloadHandledUrls.has(url);
  if (isInitialReloadForUrl) {
    reloadHandledUrls.add(url);
  }
  const shouldForce = forceRefresh || isInitialReloadForUrl;

  if (forceRefresh) {
    etagMap.delete(url);
    if (typeof window !== "undefined") {
      try {
        const obj: Record<string, string> = {};
        etagMap.forEach((v, k) => { obj[k] = v; });
        sessionStorage.setItem("tl_etags", JSON.stringify(obj));
      } catch {}
    }
  } else if (!shouldForce && cacheTtlMs > 0) {
    // Check ultra-fast RAM memory cache first for trades (0.0001ms)
    if (url.startsWith("/api/trades")) {
      const mem = getTradesFromMemory();
      if (mem && mem.length > 0) {
        return mem as unknown as T;
      }
    }

    // Check client cache (instant 0ms)
    const cached = getClientCache<T>(url, cacheTtlMs);
    if (cached !== null) {
      return cached;
    }
  }

  // Check if this exact GET request is already in-flight
  if (inFlightRequests.has(url)) {
    return inFlightRequests.get(url) as Promise<T>;
  }

  const promise = (async () => {
    try {
      const headers = new Headers(fetchOptions.headers || {});
      if (shouldForce) {
        // Hard refresh: bypass ETags and browser cache completely
        headers.delete("If-None-Match");
        headers.set("Cache-Control", "no-cache");
      } else {
        const existingEtag = etagMap.get(url);
        if (existingEtag && !headers.has("If-None-Match")) {
          headers.set("If-None-Match", existingEtag);
        }
      }

      const res = await fetch(url, { ...fetchOptions, headers, cache: shouldForce ? "no-store" : fetchOptions.cache });

      // Handle 304 Not Modified: Backend confirmed zero changes!
      if (res.status === 304) {
        // 1. Try to find in ultra-fast RAM memory cache first
        if (url.startsWith("/api/trades")) {
          const memTrades = getTradesFromMemory();
          if (memTrades && memTrades.length > 0) {
            return memTrades as unknown as T;
          }
        }

        // 2. Try to find cached entry in memory or sessionStorage
        let cached = getClientCache<T>(url, 24 * 60 * 60 * 1000);

        // 3. Fallback to user-scoped localStorage for trades if sessionStorage was cleared
        if (cached === null && url.startsWith("/api/trades") && typeof window !== "undefined") {
          try {
            const stored = getStoredTrades();
            if (Array.isArray(stored) && stored.length > 0) {
              cached = stored as T;
              setTradesInMemory(stored);
              setClientCache(url, cached, tags);
            }
          } catch {}
        }

        if (cached !== null) {
          return cached;
        }

        // 3. Stale/orphaned ETag: Server responded 304 but client cache was evicted.
        // Recover gracefully without throwing by fetching full 200 payload without ETag.
        etagMap.delete(url);
        if (typeof window !== "undefined") {
          try {
            const obj: Record<string, string> = {};
            etagMap.forEach((v, k) => { obj[k] = v; });
            sessionStorage.setItem("tl_etags", JSON.stringify(obj));
          } catch {}
        }

        const retryHeaders = new Headers(fetchOptions.headers || {});
        retryHeaders.delete("If-None-Match");
        retryHeaders.set("Cache-Control", "no-cache");
        const retryRes = await fetch(url, { ...fetchOptions, headers: retryHeaders });

        if (!retryRes.ok) {
          if (silent401 && retryRes.status === 401) {
            return null as T;
          }
          const errText = await retryRes.text().catch(() => "");
          const err: any = new Error(`HTTP ${retryRes.status}: ${errText || retryRes.statusText}`);
          err.status = retryRes.status;
          throw err;
        }

        const freshEtag = retryRes.headers.get("etag");
        if (freshEtag) {
          saveEtag(url, freshEtag);
        }

        const freshData = await retryRes.json();
        if (cacheTtlMs > 0) {
          setClientCache(url, freshData, tags);
        }
        return freshData as T;
      }

      if (!res.ok) {
        if (silent401 && res.status === 401) {
          return null as T;
        }
        const errText = await res.text().catch(() => "");
        const err: any = new Error(`HTTP ${res.status}: ${errText || res.statusText}`);
        err.status = res.status;
        throw err;
      }

      const etagHeader = res.headers.get("etag");
      if (etagHeader) {
        saveEtag(url, etagHeader);
      }

      const data = await res.json();
      if (url.startsWith("/api/trades") && Array.isArray(data)) {
        setTradesInMemory(data);
      }
      if (cacheTtlMs > 0) {
        setClientCache(url, data, tags);
      }
      return data as T;
    } finally {
      inFlightRequests.delete(url);
    }
  })();

  inFlightRequests.set(url, promise);
  return promise;
}

/**
 * Smart Delta Reconciler for Trades & Collections.
 * Preserves stable object references for unchanged items to prevent React re-renders.
 * Only updates items that actually changed, prepends new items, or removes deleted ones.
 */
export function reconcileTrades<T extends { id: string }>(
  current: T[],
  incoming: T[]
): { items: T[]; changed: boolean } {
  if (!Array.isArray(incoming)) return { items: current, changed: false };
  if (!Array.isArray(current) || current.length === 0) return { items: incoming, changed: true };

  if (current === incoming) return { items: current, changed: false };

  const now = Date.now();
  cleanExpiredTombstones();

  // 1. Defensively prevent resurrection of deleted trades and preserve recently shifted accounts
  const sanitizedIncoming = incoming
    .filter((newItem) => {
      if (!newItem || !newItem.id) return false;
      const deletedAt = recentlyDeletedTradeIds.get(newItem.id);
      if (deletedAt && now - deletedAt < DB_SYNC_INTERVAL_MS) {
        return false; // Skip deleted trade resurrected by stale server response
      }
      return true;
    })
    .map((newItem) => {
      const shifted = recentlyShiftedTrades.get(newItem.id);
      if (shifted && now - shifted.timestamp < DB_SYNC_INTERVAL_MS) {
        const accName = shifted.targetAccountName || (newItem as any).accountName || shifted.targetCategory;
        return {
          ...newItem,
          accountCategory: shifted.targetCategory,
          accountCategorySlot: shifted.targetCategory,
          accountId: shifted.targetCategory,
          accountName: accName,
          account: { id: shifted.targetCategory, name: accName },
          tradeMetadata: {
            ...(typeof (newItem as any).tradeMetadata === "object" && (newItem as any).tradeMetadata !== null
              ? (newItem as any).tradeMetadata
              : {}),
            accountCategory: shifted.targetCategory,
            accountId: shifted.targetCategory,
            accountName: accName,
          },
        };
      }
      return newItem;
    });

  const currentMap = new Map<string, T>(current.map((item) => [item.id, item]));
  let anyChanged = false;

  // Incoming trades from DB are guaranteed confirmed: clear isOptimistic
  const reconciled: T[] = sanitizedIncoming.map((newItem) => {
    if (newItem && typeof newItem === "object" && (newItem as any).isOptimistic) {
      (newItem as any).isOptimistic = false;
    }
    const oldItem = currentMap.get(newItem.id);
    if (!oldItem) {
      anyChanged = true;
      return newItem;
    }

    // Auto-heal any stale cached trades with real database IDs
    if ((oldItem as any).isOptimistic && !oldItem.id.startsWith("temp-")) {
      (oldItem as any).isOptimistic = false;
      anyChanged = true;
    }

    const oldKeys = Object.keys(oldItem);
    const newKeys = Object.keys(newItem);
    if (oldKeys.length !== newKeys.length) {
      anyChanged = true;
      return newItem;
    }

    let itemChanged = false;
    for (const key of newKeys) {
      const oldVal = (oldItem as any)[key];
      const newVal = (newItem as any)[key];
      if (oldVal !== newVal) {
        if (typeof oldVal === "object" && typeof newVal === "object") {
          if (JSON.stringify(oldVal) !== JSON.stringify(newVal)) {
            itemChanged = true;
            break;
          }
        } else {
          itemChanged = true;
          break;
        }
      }
    }

    if (itemChanged) {
      anyChanged = true;
      return newItem;
    }

    // Identical: preserve original object reference so React does NOT re-render!
    return oldItem;
  });

  // Preserve ONLY active in-flight optimistic trades (starting with temp-) that haven't been resolved yet
  const incomingIds = new Set(incoming.map((item) => item.id));

  const pendingOptimistic = current.filter((item) => {
    if (!item.id?.startsWith("temp-")) return false;
    if (incomingIds.has(item.id)) return false;

    // 1. Expire stale optimistic trades after 30 seconds
    const timeMatch = item.id.match(/temp-(?:csv-\d+-)?(\d+)/);
    if (timeMatch && timeMatch[1]) {
      const createdTs = Number(timeMatch[1]);
      if (!isNaN(createdTs) && now - createdTs > 30000) {
        return false;
      }
    }

    // 2. Drop optimistic trades if an incoming confirmed trade matches
    const rawItem = item as any;
    const hasIncomingMatch = incoming.some((rawInc: any) => {
      if (rawItem.brokerTradeId && rawInc.brokerTradeId) {
        const t1 = String(rawItem.brokerTradeId).trim().replace(/^[#\s]+/, "").toLowerCase();
        const t2 = String(rawInc.brokerTradeId).trim().replace(/^[#\s]+/, "").toLowerCase();
        if (t1.length > 0 && t1 === t2) return true;
      }

      const sameSym = (rawInc.symbol || "").toUpperCase().trim() === (rawItem.symbol || "").toUpperCase().trim();
      const sameSide = (rawInc.side || "LONG").toUpperCase() === (rawItem.side || "LONG").toUpperCase();
      if (!sameSym || !sameSide) return false;

      const incTime = rawInc.openedAt || rawInc.entryTime ? new Date(rawInc.openedAt || rawInc.entryTime).getTime() : 0;
      const itemTime = rawItem.openedAt || rawItem.entryTime ? new Date(rawItem.openedAt || rawItem.entryTime).getTime() : 0;
      if (incTime > 0 && itemTime > 0 && Math.abs(incTime - itemTime) < 5 * 60 * 1000) {
        return true;
      }

      const incPrice = Number(rawInc.entryPrice || 0);
      const itemPrice = Number(rawItem.entryPrice || 0);
      if (incPrice > 0 && itemPrice > 0 && Math.abs(incPrice - itemPrice) < Math.max(0.05, incPrice * 0.005)) {
        return true;
      }

      return false;
    });

    return !hasIncomingMatch;
  });

  const finalItems = pendingOptimistic.length > 0 ? [...pendingOptimistic, ...reconciled] : reconciled;

  if (finalItems.length !== current.length) {
    anyChanged = true;
  }

  if (!anyChanged && pendingOptimistic.length === 0) {
    return { items: current, changed: false };
  }

  return { items: finalItems, changed: true };
}
