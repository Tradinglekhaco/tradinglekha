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
};

const memoryCache = new Map<string, CacheEntry<any>>();

export function getClientCache<T>(key: string, maxAgeMs: number = 5 * 60 * 1000): T | null {
  // 1. Try memory cache first (instant 0.0ms)
  const mem = memoryCache.get(key);
  if (mem) {
    if (Date.now() - mem.timestamp < maxAgeMs) {
      return mem.data as T;
    }
  }

  // 2. Try sessionStorage (instant synchronous read across navigation)
  if (typeof window !== "undefined") {
    try {
      const raw = sessionStorage.getItem(`tl_cache_${key}`);
      if (raw) {
        const parsed: CacheEntry<T> = JSON.parse(raw);
        if (Date.now() - parsed.timestamp < maxAgeMs) {
          memoryCache.set(key, parsed);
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
  const entry: CacheEntry<T> = {
    data,
    timestamp: Date.now(),
    tags,
  };

  memoryCache.set(key, entry);

  if (typeof window !== "undefined") {
    try {
      sessionStorage.setItem(`tl_cache_${key}`, JSON.stringify(entry));
    } catch {
      // If sessionStorage quota exceeded, clear older tl_cache items
      try {
        Object.keys(sessionStorage).forEach((k) => {
          if (k.startsWith("tl_cache_")) sessionStorage.removeItem(k);
        });
        sessionStorage.setItem(`tl_cache_${key}`, JSON.stringify(entry));
      } catch {}
    }
  }
}

export function invalidateClientCache(tags: string[]): void {
  const tagSet = new Set(tags);

  // Invalidate in memory
  for (const [key, entry] of memoryCache.entries()) {
    if (entry.tags.some((t) => tagSet.has(t))) {
      memoryCache.delete(key);
    }
  }

  // Invalidate in sessionStorage
  if (typeof window !== "undefined") {
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < sessionStorage.length; i++) {
        const k = sessionStorage.key(i);
        if (k && k.startsWith("tl_cache_")) {
          try {
            const parsed: CacheEntry<any> = JSON.parse(sessionStorage.getItem(k) || "{}");
            if (parsed.tags && parsed.tags.some((t) => tagSet.has(t))) {
              keysToRemove.push(k);
            }
          } catch {
            keysToRemove.push(k);
          }
        }
      }
      keysToRemove.forEach((k) => sessionStorage.removeItem(k));
    } catch {}
  }
}

// Global window event listener to automatically invalidate related caches when trade events occur
if (typeof window !== "undefined") {
  const handleTradeInvalidation = () => {
    invalidateClientCache(["trades", "discipline", "analytics", "dashboard", "leaderboard"]);
  };

  window.addEventListener("tradeSaved", handleTradeInvalidation);
  window.addEventListener("globalTradeSaved", handleTradeInvalidation);
  window.addEventListener("tradeDeleted", handleTradeInvalidation);
  window.addEventListener("tradesSynced", handleTradeInvalidation);
}
