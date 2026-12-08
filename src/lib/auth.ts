import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import { cache } from "react";
import { prisma } from "@/lib/prisma";

const secretKey = process.env.JWT_SECRET_KEY || "tradle_super_secret_key_123!@#";
const key = new TextEncoder().encode(secretKey);

interface CachedUserEntry {
  user: any;
  timestamp: number;
}

const userSessionCache = new Map<string, CachedUserEntry>();
const USER_CACHE_TTL_MS = 60 * 1000; // 60 seconds high-speed server RAM cache

export function invalidateUserSessionCache(userId?: string) {
  if (userId) {
    userSessionCache.delete(userId);
  } else {
    userSessionCache.clear();
  }
}

export async function signToken(payload: any, rememberMe: boolean = false) {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(rememberMe ? "30d" : "1d")
    .sign(key);
}

export async function verifyToken(input: string) {
  try {
    const { payload } = await jwtVerify(input, key, {
      algorithms: ["HS256"],
    });
    return payload;
  } catch (error) {
    return null;
  }
}

export async function createSessionCookie(
  userId: string,
  rememberMe: boolean = false,
  emailVerified: boolean = true
) {
  const expiresInMs = rememberMe ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000;
  const expires = new Date(Date.now() + expiresInMs);

  const payload = { userId, expires: expires.toISOString(), rememberMe, emailVerified };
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
  const cookieData = await createSessionCookie(userId, rememberMe, emailVerified);
  const cookieStore = await cookies();
  cookieStore.set(cookieData.name, cookieData.value, cookieData.options);
  return cookieData;
}

export async function getSession() {
  const cookieStore = await cookies();
  const session = cookieStore.get("tradle_session")?.value;
  if (!session) return null;
  return await verifyToken(session);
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

    const fullUser = {
      ...user,
      isPro,
      isPremium,
      tier,
      plan: tier.toUpperCase(),
      totalTrades,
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
