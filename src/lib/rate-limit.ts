import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

export interface RateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  reset: number;
}

export interface RateLimiterInterface {
  limit: (identifier: string) => Promise<RateLimitResult>;
}

/**
 * High-performance in-memory sliding window rate limiter fallback.
 * Used when Upstash Redis environment variables are not configured.
 * Operates in 0.0ms without network latency or console warnings.
 */
class InMemoryRateLimiter implements RateLimiterInterface {
  private requests: Map<string, number[]> = new Map();
  private maxRequests: number;
  private windowMs: number;

  constructor(maxRequests: number, windowMs: number) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
  }

  async limit(identifier: string): Promise<RateLimitResult> {
    const now = Date.now();
    const timestamps = (this.requests.get(identifier) || []).filter(
      (ts) => now - ts < this.windowMs
    );

    if (timestamps.length >= this.maxRequests) {
      return {
        success: false,
        limit: this.maxRequests,
        remaining: 0,
        reset: (timestamps[0] || now) + this.windowMs,
      };
    }

    timestamps.push(now);
    this.requests.set(identifier, timestamps);

    // Garbage-collect stale identifiers periodically
    if (this.requests.size > 1000) {
      for (const [key, tsList] of this.requests.entries()) {
        const valid = tsList.filter((ts) => now - ts < this.windowMs);
        if (valid.length === 0) {
          this.requests.delete(key);
        } else {
          this.requests.set(key, valid);
        }
      }
    }

    return {
      success: true,
      limit: this.maxRequests,
      remaining: this.maxRequests - timestamps.length,
      reset: now + this.windowMs,
    };
  }
}

const hasRedisConfig = Boolean(
  process.env.UPSTASH_REDIS_REST_URL &&
    process.env.UPSTASH_REDIS_REST_TOKEN &&
    String(process.env.UPSTASH_REDIS_REST_URL).startsWith("http")
);

function createLimiter(
  maxRequests: number,
  windowDuration: "1 m" | "1 h",
  windowMs: number
): RateLimiterInterface {
  if (hasRedisConfig) {
    try {
      const redis = new Redis({
        url: process.env.UPSTASH_REDIS_REST_URL!,
        token: process.env.UPSTASH_REDIS_REST_TOKEN!,
      });
      return new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(maxRequests, windowDuration),
        analytics: true,
      });
    } catch {
      // Fallback to in-memory if Redis initialization throws
    }
  }

  return new InMemoryRateLimiter(maxRequests, windowMs);
}

// AI routes: 15 requests per minute per user/IP (generous for rapid multi-screenshot testing, prevents bot loops)
export const aiRateLimit = createLimiter(15, "1 m", 60 * 1000);

// Permissive rate limit for standard API routes: 500 requests per minute
export const apiRateLimit = createLimiter(500, "1 m", 60 * 1000);

// Auth rate limit for Login/Signup routes: 15 requests per minute
export const authRateLimit = createLimiter(15, "1 m", 60 * 1000);

export const emailOtpRateLimit = createLimiter(5, "1 h", 60 * 60 * 1000);
