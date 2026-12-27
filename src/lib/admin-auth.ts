import crypto from "crypto";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { prisma } from "@/lib/prisma";
import { getUser } from "@/lib/auth";
import {
  ASSIGNABLE_OPS_PAGES,
  DEFAULT_MODERATOR_PAGES,
  sanitizeAllowedPages,
} from "@/lib/admin-pages";

export {
  ASSIGNABLE_OPS_PAGES,
  DEFAULT_MODERATOR_PAGES,
  sanitizeAllowedPages,
};

export type OpsRole = "admin" | "moderator";

export interface OpsSessionActor {
  id: string;
  loginId: string;
  name: string;
  role: OpsRole;
  allowedPages?: string[];
}

export interface ModeratorRecord {
  id: string;
  loginId: string;
  name: string;
  passwordHash: string;
  isActive: boolean;
  allowedPages?: string[];
  createdAt: string;
  createdBy: string;
}

export const OPS_COOKIE_NAME = "tl_ops_session";
const MODERATORS_STORE_TYPE = "__OPS_MODERATORS_STORE__";

const secretKey =
  process.env.OPS_JWT_SECRET_KEY ||
  process.env.JWT_SECRET_KEY ||
  "tradle_ops_secret_key_9x7k!@#";
const key = new TextEncoder().encode(secretKey);

export function getMasterAdminCredentials() {
  return {
    loginId: (process.env.ADMIN_PORTAL_ID || "tl-admin-ops").trim().toLowerCase(),
    password: (process.env.ADMIN_PORTAL_PASSWORD || "TL@Ops9x!Admin26").trim(),
  };
}

export function hashOpsPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyOpsPassword(password: string, storedHash: string): boolean {
  const [salt, original] = String(storedHash || "").split(":");
  if (!salt || !original) return false;
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  try {
    return crypto.timingSafeEqual(
      Buffer.from(derived, "hex"),
      Buffer.from(original, "hex")
    );
  } catch {
    return false;
  }
}

export async function getModerators(): Promise<ModeratorRecord[]> {
  try {
    const row = await prisma.broadcastNotification.findFirst({
      where: { type: MODERATORS_STORE_TYPE },
      orderBy: { createdAt: "desc" },
    });
    if (!row?.message) return [];
    const parsed = JSON.parse(row.message);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveModerators(list: ModeratorRecord[]): Promise<void> {
  const serialized = JSON.stringify(list);
  const existing = await prisma.broadcastNotification.findFirst({
    where: { type: MODERATORS_STORE_TYPE },
    orderBy: { createdAt: "desc" },
  });

  if (existing) {
    await prisma.broadcastNotification.update({
      where: { id: existing.id },
      data: { message: serialized },
    });
  } else {
    await prisma.broadcastNotification.create({
      data: {
        title: "Ops Moderators Store",
        message: serialized,
        type: MODERATORS_STORE_TYPE,
        audience: "ADMIN_INTERNAL",
      },
    });
  }
}

export async function setOpsSessionCookie(actor: OpsSessionActor): Promise<void> {
  const token = await new SignJWT({
    id: actor.id,
    loginId: actor.loginId,
    name: actor.name,
    role: actor.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(key);

  const cookieStore = await cookies();
  cookieStore.set(OPS_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60,
    path: "/",
  });
}

export async function clearOpsSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(OPS_COOKIE_NAME);
}

export async function getOpsActor(): Promise<OpsSessionActor | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(OPS_COOKIE_NAME)?.value;
    if (token) {
      const { payload } = await jwtVerify(token, key, { algorithms: ["HS256"] });
      const role = payload.role === "admin" ? "admin" : payload.role === "moderator" ? "moderator" : null;
      if (role && payload.id && payload.loginId) {
        let allowedPages: string[] | undefined = undefined;
        if (role === "moderator") {
          const mods = await getModerators();
          const activeMod = mods.find((m) => m.id === payload.id && m.isActive);
          if (!activeMod) return null;
          allowedPages =
            Array.isArray(activeMod.allowedPages) && activeMod.allowedPages.length > 0
              ? sanitizeAllowedPages(activeMod.allowedPages)
              : DEFAULT_MODERATOR_PAGES;
        }
        return {
          id: String(payload.id),
          loginId: String(payload.loginId),
          name: String(payload.name || payload.loginId),
          role,
          ...(allowedPages ? { allowedPages } : {}),
        };
      }
    }
  } catch {
    // Fall through to app user check
  }

  // Also allow logged-in Prisma superadmin/admin users if they have role === "admin"
  const appUser = await getUser().catch(() => null);
  if (appUser && String(appUser.role || "").toLowerCase() === "admin") {
    return {
      id: appUser.id,
      loginId: appUser.email,
      name: appUser.fullName || appUser.email,
      role: "admin",
    };
  }

  return null;
}
