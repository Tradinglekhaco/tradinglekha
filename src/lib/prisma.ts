import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Client, Pool } from "pg";
import { waitUntil } from "@/lib/cloudflare";

const globalForPrisma = globalThis as unknown as {
  __tradinglekhaPrisma?: PrismaClient;
};

function createStatelessPgClient(connectionString: string): Client {
  const client = new Client({
    connectionString,
    connectionTimeoutMillis: 5000,
    query_timeout: 8000,
  });
  client.on("error", () => {});
  return client;
}

function isTransientPgError(err: any): boolean {
  const msg = String(err?.message || err || "").toLowerCase();
  return (
    msg.includes("connection terminated") ||
    msg.includes("econnreset") ||
    msg.includes("etimedout") ||
    msg.includes("socket hang up") ||
    msg.includes("connection closed")
  );
}

async function connectWithRetry(connectionString: string): Promise<Client> {
  let lastErr: any;
  for (let attempt = 0; attempt < 2; attempt++) {
    const client = createStatelessPgClient(connectionString);
    try {
      await client.connect();
      return client;
    } catch (err) {
      lastErr = err;
      waitUntil(client.end().catch(() => {}));
      if (!isTransientPgError(err) || attempt === 1) {
        throw err;
      }
    }
  }
  throw lastErr;
}

function createStatelessPgPool(connectionString: string): Pool {
  // Must be a real `Pool` instance because `@prisma/adapter-pg` enforces `pool instanceof Pool`.
  const pool = new Pool({ connectionString });
  pool.on("error", () => {});
  pool.query = (async (q: any, values?: any) => {
    const sqlText = typeof q === "string" ? q : String(q?.text || "");
    const isReadQuery = /^\s*(select|with|show)\b/i.test(sqlText);
    for (let attempt = 0; attempt < 2; attempt++) {
      const client = await connectWithRetry(connectionString);
      try {
        return values !== undefined ? await client.query(q, values) : await client.query(q);
      } catch (err) {
        if (isReadQuery && isTransientPgError(err) && attempt === 0) {
          continue;
        }
        throw err;
      } finally {
        waitUntil(client.end().catch(() => {}));
      }
    }
  }) as any;
  pool.connect = (async () => {
    const client = await connectWithRetry(connectionString);
    let released = false;
    (client as any).release = () => {
      if (released) return;
      released = true;
      waitUntil(client.end().catch(() => {}));
    };
    return client;
  }) as any;
  return pool;
}

function getRealPrisma(): PrismaClient {
  if (process.env.NODE_ENV === "development") {
    if (!globalForPrisma.__tradinglekhaPrisma) {
      globalForPrisma.__tradinglekhaPrisma = new PrismaClient({
        log: ["warn", "error"],
      });
    }
    return globalForPrisma.__tradinglekhaPrisma;
  }

  // In Cloudflare Workers / production, never cache PrismaClient or pg.Pool on globalThis
  // across requests: an aborted or stale request's internal promise/IoContext will cause
  // subsequent requests in the same isolate to hang and be canceled by workerd.
  const connectionString = process.env.DATABASE_URL ?? "";
  const statelessPool = createStatelessPgPool(connectionString);
  const adapter = new PrismaPg(statelessPool);
  return new PrismaClient({
    adapter,
    log: ["error"],
  });
}

export function resetPrismaClient(): void {
  globalForPrisma.__tradinglekhaPrisma = undefined;
}

export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    if (typeof prop === "symbol" || prop === "then" || prop === "catch") {
      return undefined;
    }
    const current: any = (globalThis as any).prisma || getRealPrisma();
    const value = current[prop];
    if (typeof value === "function") {
      return (...args: any[]) => {
        try {
          const res = value.apply(current, args);
          if (res && typeof res.catch === "function") {
            return res.catch((err: any) => {
              const msg = String(err?.message || err || "");
              if (
                msg.includes("wasm") ||
                msg.includes("Engine") ||
                msg.includes("unreachable") ||
                msg.includes("Panic")
              ) {
                resetPrismaClient();
              }
              throw err;
            });
          }
          return res;
        } catch (err: any) {
          resetPrismaClient();
          throw err;
        }
      };
    }
    return value;
  },
});
