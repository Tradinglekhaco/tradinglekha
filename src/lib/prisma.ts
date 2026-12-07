import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Client, Pool } from "pg";

const globalForPrisma = globalThis as unknown as {
  __tradinglekhaPrisma?: PrismaClient;
};

function createStatelessPgPool(connectionString: string): Pool {
  const pool = new Pool({ connectionString });
  pool.on("error", () => {});
  pool.query = (async (q: any) => {
    const client = new Client({
      connectionString,
      connectionTimeoutMillis: 5000,
    });
    client.on("error", () => {});
    await client.connect();
    try {
      return await client.query(q);
    } finally {
      await client.end().catch(() => {});
    }
  }) as any;
  pool.connect = (async () => {
    const client = new Client({
      connectionString,
      connectionTimeoutMillis: 5000,
    });
    client.on("error", () => {});
    await client.connect();
    (client as any).release = () => {
      client.end().catch(() => {});
    };
    return client;
  }) as any;
  return pool;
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

export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    if (typeof prop === "symbol" || prop === "then" || prop === "catch") {
      return undefined;
    }
    const current: any = (globalThis as any).prisma || getRealPrisma();
    const value = current[prop];
    if (typeof value === "function") {
      return value.bind(current);
    }
    return value;
  },
});
