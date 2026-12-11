import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { EncryptJWT, jwtDecrypt } from "jose";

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

export async function middleware(req: NextRequest) {
  const sessionToken = req.cookies.get("tradle_session")?.value;
  const deviceCookie = req.cookies.get("tradle_device")?.value;
  let response = NextResponse.next();
  let isAuthenticated = false;
  let payload: any = null;

  if (sessionToken) {
    try {
      const key = await getEncryptionKey();
      const decrypted = await jwtDecrypt(sessionToken, key, {
        contentEncryptionAlgorithms: ["A256GCM"],
        keyManagementAlgorithms: ["dir"],
      });
      payload = decrypted.payload;

      const hasDeviceId = typeof payload.deviceId === "string";
      const deviceMatches =
        !hasDeviceId || (Boolean(deviceCookie) && deviceCookie === payload.deviceId);
      const currentUaHash = await computeUserAgentHash(req.headers.get("user-agent"));
      const uaMatches = hasDeviceId || typeof payload.uaHash !== "string" || payload.uaHash === currentUaHash;

      if (uaMatches && deviceMatches) {
        isAuthenticated = true;

        // Sliding session logic:
        // - rememberMe (30d): refresh when < 7 days remaining
        // - standard (1d): refresh when < 12 hours remaining so active users stay signed in
        const expSeconds = payload.exp || 0;
        const nowSeconds = Math.floor(Date.now() / 1000);
        const rememberMe = Boolean(payload.rememberMe);
        const refreshThresholdSeconds = rememberMe ? 7 * 24 * 60 * 60 : 12 * 60 * 60;

        if (expSeconds > 0 && expSeconds - nowSeconds < refreshThresholdSeconds) {
          const expiresInMs = rememberMe ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000;
          const expires = new Date(Date.now() + expiresInMs);
          payload.expires = expires.toISOString();

          const refreshedToken = await new EncryptJWT(payload)
            .setProtectedHeader({ alg: "dir", enc: "A256GCM" })
            .setIssuedAt()
            .setExpirationTime(rememberMe ? "30d" : "1d")
            .encrypt(key);

          response.cookies.set({
            name: "tradle_session",
            value: refreshedToken,
            expires: rememberMe ? expires : undefined,
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
          });
        }
      } else {
        isAuthenticated = false;
      }
    } catch (error) {
      isAuthenticated = false;
    }
  }

  // Block legacy /admin discovery path
  if (req.nextUrl.pathname === "/admin" || req.nextUrl.pathname.startsWith("/admin/")) {
    return NextResponse.rewrite(new URL("/not-found", req.url));
  }

  // Protect /dashboard routes
  if (req.nextUrl.pathname.startsWith("/dashboard")) {
    if (!isAuthenticated) {
      return NextResponse.redirect(new URL("/auth/login", req.url));
    }
    return response;
  }

  // Redirect from auth pages if already logged in (exempting OAuth callback)
  if (req.nextUrl.pathname.startsWith("/auth/") && req.nextUrl.pathname !== "/auth/callback") {
    if (isAuthenticated) {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }
  }

  return response;
}

export const config = {
  matcher: ["/admin", "/admin/:path*", "/dashboard", "/dashboard/:path*", "/auth/:path*"],
};
