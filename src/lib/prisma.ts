import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Client, type Pool } from "pg";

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

function createStatelessPgPool(connectionString: string): Pool {
  // Lightweight Pool-compatible shim for Cloudflare Workers:
  // avoids pg-pool background timers/idle sockets that leak across request contexts.
  const poolLike = {
    options: { connectionString },
    on: () => poolLike,
    end: async () => {},
    query: async (q: any, values?: any) => {
      const client = createStatelessPgClient(connectionString);
      await client.connect();
      try {
        return values !== undefined ? await client.query(q, values) : await client.query(q);
      } finally {
        await client.end().catch(() => {});
      }
    },
    connect: async () => {
      const client = createStatelessPgClient(connectionString);
      await client.connect();
      let released = false;
      (client as any).release = () => {
        if (released) return;
        released = true;
        client.end().catch(() => {});
      };
      return client;
    },
  };
  return poolLike as unknown as Pool;
}

function getRealPrisma(): PrismaClient {
  if (!globalForPrisma.__tradinglekhaPrisma) {
    if (process.env.NODE_ENV === "development") {
      globalForPrisma.__tradinglekhaPrisma = new PrismaClient({
        log: ["warn", "error"],
      });
    } else {
      const connectionString = process.env.DATABASE_URL ?? "";
      const statelessPool = createStatelessPgPool(connectionString);
      const adapter = new PrismaPg(statelessPool);
      globalForPrisma.__tradinglekhaPrisma = new PrismaClient({
        adapter,
        log: ["error"],
      });
    }
  }
  return globalForPrisma.__tradinglekhaPrisma;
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
