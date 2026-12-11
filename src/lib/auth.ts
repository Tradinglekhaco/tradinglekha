import { EncryptJWT, jwtDecrypt } from "jose";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { prisma } from "@/lib/prisma";

const secretKey = process.env.JWT_SECRET_KEY || "tradle_super_secret_key_123!@#";
let cachedEncryptionKey: Uint8Array | null = null;

async function getEncryptionKey(): Promise<Uint8Array> {
  if (cachedEncryptionKey) return cachedEncryptionKey;
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secretKey));
  const key = new Uint8Array(buf);
  cachedEncryptionKey = key;
  return key;
}

async function computeUserAgentHash(userAgent: string | null | undefined): Promise<string> {
  const normalized = (userAgent || "").trim().toLowerCase();
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(normalized));
  return Array.from(new Uint8Array(digest))
    .slice(0, 16)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function getRequestUserAgentHash(): Promise<string | null> {
  try {
    const hdrs = await headers();
    return await computeUserAgentHash(hdrs.get("user-agent"));
  } catch {
    return null;
  }
}

interface CachedUserEntry {
  user: any;
  timestamp: number;
}

const userSessionCache = new Map<string, CachedUserEntry>();
const USER_CACHE_TTL_MS = 10 * 1000; // 10 seconds server RAM cache (short TTL avoids multi-isolate stale tiers)

export function invalidateUserSessionCache(userId?: string) {
  if (userId) {
    userSessionCache.delete(userId);
  } else {
    userSessionCache.clear();
  }
}

export async function signToken(payload: any, rememberMe: boolean = false) {
  const key = await getEncryptionKey();
  return await new EncryptJWT(payload)
    .setProtectedHeader({ alg: "dir", enc: "A256GCM" })
    .setIssuedAt()
    .setExpirationTime(rememberMe ? "30d" : "1d")
    .encrypt(key);
}

export async function verifyToken(input: string) {
  try {
    const key = await getEncryptionKey();
    const { payload } = await jwtDecrypt(input, key, {
      contentEncryptionAlgorithms: ["A256GCM"],
      keyManagementAlgorithms: ["dir"],
    });
    return payload;
  } catch (error) {
    return null;
  }
}

export async function createSessionCookie(
  userId: string,
  rememberMe: boolean = false,
  emailVerified: boolean = true,
  deviceId?: string
) {
  const expiresInMs = rememberMe ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000;
  const expires = new Date(Date.now() + expiresInMs);
  const uaHash = await getRequestUserAgentHash();

  const payload: Record<string, any> = {
    userId,
    expires: expires.toISOString(),
    rememberMe,
    emailVerified,
  };
  if (uaHash) payload.uaHash = uaHash;
  if (deviceId) payload.deviceId = deviceId;

  const session = await signToken(payload, rememberMe);

  invalidateUserSessionCache(userId);

  return {
    name: "tradle_session" as const,
    value: session,
    options: {
      expires: rememberMe ? expires : undefined,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax" as const,
      path: "/",
    },
  };
}

export async function setSession(
  userId: string,
  rememberMe: boolean = false,
  emailVerified: boolean = true
) {
  const cookieStore = await cookies();
  let deviceId = cookieStore.get("tradle_device")?.value;
  if (!deviceId) {
    deviceId = crypto.randomUUID();
  }

  const cookieData = await createSessionCookie(userId, rememberMe, emailVerified, deviceId);
  cookieStore.set("tradle_device", deviceId, {
    expires: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });
  cookieStore.set(cookieData.name, cookieData.value, cookieData.options);
  return cookieData;
}

export async function getSession() {
  const cookieStore = await cookies();
  const session = cookieStore.get("tradle_session")?.value;
  if (!session) return null;

  const payload = await verifyToken(session);
  if (!payload) return null;

  // Enforce device binding: httpOnly device cookie, and User-Agent hash when deviceId is absent
  const hasDeviceId = typeof payload.deviceId === "string";
  if (hasDeviceId) {
    const deviceCookie = cookieStore.get("tradle_device")?.value;
    if (!deviceCookie || deviceCookie !== payload.deviceId) {
      return null;
    }
  } else if (typeof payload.uaHash === "string") {
    const currentUaHash = await getRequestUserAgentHash();
    if (currentUaHash && payload.uaHash !== currentUaHash) {
      return null;
    }
  }

  return payload;
}

export async function refreshSessionIfNeeded(payload: any): Promise<void> {
  if (!payload || typeof payload.userId !== "string") return;
  const expSeconds = typeof payload.exp === "number" ? payload.exp : 0;
  const nowSeconds = Math.floor(Date.now() / 1000);
  const rememberMe = Boolean(payload.rememberMe);
  const thresholdSeconds = rememberMe ? 7 * 24 * 60 * 60 : 12 * 60 * 60;

  if (expSeconds > 0 && expSeconds - nowSeconds < thresholdSeconds) {
    const cookieStore = await cookies();
    const deviceId =
      typeof payload.deviceId === "string"
        ? payload.deviceId
        : cookieStore.get("tradle_device")?.value;
    const cookieData = await createSessionCookie(
      payload.userId,
      rememberMe,
      payload.emailVerified === true,
      deviceId
    );
    cookieStore.set(cookieData.name, cookieData.value, cookieData.options);
  }
}

const globalForAuth = globalThis as unknown as {
  testUser?: any;
};

export function setTestUser(user: any) {
  globalForAuth.testUser = user;
}

export function clearTestUser() {
  globalForAuth.testUser = undefined;
}

export const getUser = cache(async () => {
  if (process.env.NODE_ENV !== "production" && globalForAuth.testUser !== undefined) {
    return globalForAuth.testUser;
  }

  const session = await getSession();
  if (!session || !session.userId) return null;

  const userId = session.userId as string;
  const emailVerified = session.emailVerified === true;
  const cached = userSessionCache.get(userId);
  if (cached && Date.now() - cached.timestamp < USER_CACHE_TTL_MS) {
    return { ...cached.user, emailVerified };
  }

  try {
    const userRow = await prisma.user.findUnique({
      where: { id: session.userId as string },
      select: {
        id: true,
        email: true,
        username: true,
        fullName: true,
        publicProfileConfig: true,
        phoneNumber: true,
        bio: true,
        mailingAddress: true,
        avatarUrl: true,
        role: true,
        disciplineScore: true,
        defaultCurrency: true,
        leaderboardPrivacy: true,
        isVerifiedTrader: true,
        isBanned: true,
        referralCode: true,
        createdAt: true,
        _count: {
          select: { trades: true }
        },
        subscriptions: {
          where: { status: "active" },
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      }
    });

    if (!userRow) {
      const cookieStore = await cookies();
      cookieStore.delete("tradle_session");
      return null;
    }

    const { subscriptions, ...user } = userRow;
    const activeSubscription = subscriptions[0] ?? null;

    let tier: "basic" | "pro" | "premium" = "basic";
    let subscriptionPeriodEnd: string | null = null;
    let subscriptionPeriodStart: string | null = null;
    let isExpired = false;

    if (activeSubscription) {
      const now = new Date();
      // Check if currentPeriodEnd has expired
      if (activeSubscription.currentPeriodEnd && new Date(activeSubscription.currentPeriodEnd) < now) {
        // Renewal period expired! Automatically update database status to expired
        await prisma.userSubscription.update({
          where: { id: activeSubscription.id },
          data: { status: "expired" },
        }).catch(() => {});
        isExpired = true;
        tier = "basic"; // Return user to basic upon expiry!
      } else {
        const rawPlan = (activeSubscription.planType || "").toLowerCase().trim();
        tier = rawPlan === "premium" || rawPlan === "yearly" ? "premium" : rawPlan === "pro" || rawPlan === "monthly" ? "pro" : "basic";
        subscriptionPeriodEnd = activeSubscription.currentPeriodEnd ? activeSubscription.currentPeriodEnd.toISOString() : null;
        subscriptionPeriodStart = activeSubscription.createdAt ? activeSubscription.createdAt.toISOString() : null;
      }
    }

    // Fallback: If no DB subscription exists yet and user wasn't expired, check session cookies for dev/test
    if (tier === "basic" && !isExpired) {
      const cookieStore = await cookies();
      const mockTierCookie = cookieStore.get("mock_tier")?.value;
      const isMockPro = cookieStore.has("mock_pro");
      if (mockTierCookie === "premium") tier = "premium";
      else if (isMockPro || mockTierCookie === "pro") tier = "pro";
    }

    const isPro = tier === "pro" || tier === "premium";
    const isPremium = tier === "premium";
    const totalTrades = (user as any)._count?.trades ?? 0;
    const memberSequence = await prisma.user.count({
      where: {
        OR: [
          { createdAt: { lt: user.createdAt } },
          { createdAt: user.createdAt, id: { lte: user.id } },
        ],
      },
    });
    const memberNumber = `TL-${String(Math.max(1, memberSequence)).padStart(6, "0")}`;

    const fullUser = {
      ...user,
      isPro,
      isPremium,
      tier,
      plan: tier.toUpperCase(),
      totalTrades,
      memberSequence,
      memberNumber,
      emailVerified,
      subscriptionPeriodStart,
      subscriptionPeriodEnd,
    };

    userSessionCache.set(userId, { user: fullUser, timestamp: Date.now() });
    return fullUser;
  } catch (error) {
    return null;
  }
});

export async function clearSession() {
  const session = await getSession();
  if (session?.userId) {
    invalidateUserSessionCache(session.userId as string);
  }
  const cookieStore = await cookies();
  cookieStore.delete("tradle_session");
}
