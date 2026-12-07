import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const globalForPrisma = globalThis as unknown as {
  __tradinglekhaPrisma?: PrismaClient;
};

function createPrismaClient(): PrismaClient {
  if (process.env.NODE_ENV === "development") {
    return new PrismaClient({
      log: ["warn", "error"],
    });
  }

  const connectionString = process.env.DATABASE_URL ?? "";
  const pool = new Pool({
    connectionString,
    max: 3,
    maxUses: 1,
    idleTimeoutMillis: 100,
  });
  const adapter = new PrismaPg(pool);
  return new PrismaClient({
    adapter,
    log: ["error"],
  });
}

function getRealPrisma(): PrismaClient {
  if (!globalForPrisma.__tradinglekhaPrisma) {
    globalForPrisma.__tradinglekhaPrisma = createPrismaClient();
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
