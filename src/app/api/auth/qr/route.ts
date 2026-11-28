import { NextRequest, NextResponse } from "next/server";
import { verifyToken, signToken, invalidateUserSessionCache } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const token = req.nextUrl.searchParams.get("token");
    if (!token) {
      return NextResponse.redirect(new URL("/auth/login?error=missing_qr_token", req.url));
    }

    const payload = await verifyToken(token);
    if (!payload || payload.type !== "qr_login" || typeof payload.userId !== "string") {
      return NextResponse.redirect(new URL("/auth/login?error=invalid_qr_token", req.url));
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { id: true, isBanned: true },
    });

    if (!user || user.isBanned) {
      return NextResponse.redirect(new URL("/auth/login?error=account_unavailable", req.url));
    }

    const expiresInMs = 30 * 24 * 60 * 60 * 1000;
    const expires = new Date(Date.now() + expiresInMs);
    const sessionToken = await signToken(
      { userId: user.id, expires: expires.toISOString(), rememberMe: true, emailVerified: true },
      true
    );

    invalidateUserSessionCache(user.id);

    const response = NextResponse.redirect(new URL("/dashboard", req.url));
    response.cookies.set("tradle_session", sessionToken, {
      expires,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });

    return response;
  } catch (error) {
    console.error("QR Login Error:", error);
    return NextResponse.redirect(new URL("/auth/login?error=qr_login_failed", req.url));
  }
}
