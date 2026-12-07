import { cache } from "react";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const getRequestScopedPrisma = cache(() => {
  const connectionString = process.env.DATABASE_URL ?? "";
  const pool = new Pool({
    connectionString,
    max: 3,
    maxUses: 1,
    idleTimeoutMillis: 100,
    connectionTimeoutMillis: 5000,
  });
  pool.on("error", () => {
    // Prevent unhandled pool/socket errors when Cloudflare tears down request-scoped sockets
  });
  const adapter = new PrismaPg(pool);
  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });
});

let devPrismaInstance: PrismaClient | null = null;
function getRealPrisma(): PrismaClient {
  if (process.env.NODE_ENV === "development") {
    if (!devPrismaInstance) {
      devPrismaInstance = new PrismaClient({
        log: ["warn", "error"],
      });
    }
    return devPrismaInstance;
  }
  return getRequestScopedPrisma();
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
