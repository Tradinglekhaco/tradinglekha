/**
 * Schedules background work with Cloudflare Workers `ctx.waitUntil` when running
 * on OpenNext/Workers, preventing "promise resolved from a different request context"
 * warnings and premature isolate cancellation.
 */
export function waitUntil(promise: Promise<unknown>): void {
  try {
    const cfCtx = (globalThis as any)[Symbol.for("__cloudflare-context__")];
    if (cfCtx?.ctx && typeof cfCtx.ctx.waitUntil === "function") {
      cfCtx.ctx.waitUntil(promise.catch(() => {}));
      return;
    }
  } catch {
    // Fallback outside Cloudflare Workers
  }
  promise.catch(() => {});
}
