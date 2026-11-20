import { PrismaClient } from "@prisma/client";

let realPrismaInstance: PrismaClient | null = null;
function getRealPrisma(): PrismaClient {
  if (!realPrismaInstance) {
    realPrismaInstance = new PrismaClient({
      log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
    });
  }
  return realPrismaInstance;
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
