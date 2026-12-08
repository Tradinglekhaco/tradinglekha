import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSession, invalidateUserSessionCache } from "@/lib/auth";

const AUTH_COOKIES_TO_CLEAR = [
  "tradle_session",
  "tradle_device",
  "auth-token",
  "mock_tier",
  "mock_pro",
  "tradle_user",
  "next-auth.session-token",
  "next-auth.csrf-token",
];

export async function POST(req: NextRequest) {
  const session = await getSession().catch(() => null);
  if (session?.userId) {
    invalidateUserSessionCache(session.userId as string);
  }

  const cookieStore = await cookies();

  // Clear all session and authentication cookies
  AUTH_COOKIES_TO_CLEAR.forEach((cookieName) => {
    cookieStore.delete(cookieName);
  });

  const response = NextResponse.json({
    success: true,
    message: "Logged out successfully",
    redirectUrl: "/",
  });

  // Explicitly set expired cookies in response headers for cross-browser safety
  AUTH_COOKIES_TO_CLEAR.forEach((cookieName) => {
    response.cookies.set({
      name: cookieName,
      value: "",
      expires: new Date(0),
      path: "/",
      httpOnly: cookieName.includes("session") || cookieName === "tradle_device",
      sameSite: "lax",
    });
  });

  return response;
}

export async function GET(req: NextRequest) {
  const session = await getSession().catch(() => null);
  if (session?.userId) {
    invalidateUserSessionCache(session.userId as string);
  }

  const cookieStore = await cookies();

  AUTH_COOKIES_TO_CLEAR.forEach((cookieName) => {
    cookieStore.delete(cookieName);
  });

  const response = NextResponse.redirect(new URL("/", req.url));

  AUTH_COOKIES_TO_CLEAR.forEach((cookieName) => {
    response.cookies.set({
      name: cookieName,
      value: "",
      expires: new Date(0),
      path: "/",
      httpOnly: cookieName.includes("session") || cookieName === "tradle_device",
      sameSite: "lax",
    });
  });

  return response;
}
