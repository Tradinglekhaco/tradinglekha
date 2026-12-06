import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { emailOtpRateLimit } from "@/lib/rate-limit";
import { EmailOtpCooldownError, sendEmailOtp, type EmailOtpPurpose } from "@/lib/email-otp";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OTP_PURPOSES: EmailOtpPurpose[] = ["login", "signup", "reset_password", "verify_email"];

export async function POST(request: Request) {
  try {
    const payload: unknown = await request.json().catch(() => null);
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
    }

    const body = payload as Record<string, unknown>;
    const purpose = body.purpose;
    if (typeof purpose !== "string" || !OTP_PURPOSES.includes(purpose as EmailOtpPurpose)) {
      return NextResponse.json({ error: "Invalid OTP purpose." }, { status: 400 });
    }

    let user: { id: string; email: string; fullName: string | null; isBanned: boolean } | null = null;
    let email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    let fullName = typeof body.fullName === "string" ? body.fullName.trim() : null;

    if (purpose === "verify_email") {
      const session = await getSession();
      if (typeof session?.userId !== "string") {
        return NextResponse.json({ error: "Sign in to verify your email." }, { status: 401 });
      }
      user = await prisma.user.findUnique({
        where: { id: session.userId },
        select: { id: true, email: true, fullName: true, isBanned: true },
      });
      if (!user || user.isBanned) {
        return NextResponse.json({ error: "Account not found." }, { status: 404 });
      }
      email = user.email;
      fullName = user.fullName;
    } else {
      if (!EMAIL_REGEX.test(email)) {
        return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
      }

      user = await prisma.user.findUnique({
        where: { email },
        select: { id: true, email: true, fullName: true, isBanned: true },
      });

      if (purpose === "signup") {
        if (user) {
          return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
        }
        const username = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
        if (!/^[a-z0-9_]{3,24}$/.test(username)) {
          return NextResponse.json({ error: "Enter a valid username." }, { status: 400 });
        }
        const existingUsername = await prisma.user.findUnique({ where: { username }, select: { id: true } });
        if (existingUsername) {
          return NextResponse.json({ error: "Username is already taken." }, { status: 409 });
        }
      } else if (!user || user.isBanned) {
        return NextResponse.json({ error: "No account found with this email." }, { status: 404 });
      } else {
        fullName = user.fullName;
      }
    }

    const rateLimitKey = createHash("sha256")
      .update(`${purpose}:${email}`)
      .digest("hex");
    const rateLimit = await emailOtpRateLimit.limit(rateLimitKey);
    if (!rateLimit.success) {
      const retryAfter = Math.max(1, Math.ceil((rateLimit.reset - Date.now()) / 1000));
      return NextResponse.json(
        { error: "Too many OTP requests. Please try again later." },
        { status: 429, headers: { "Retry-After": String(retryAfter) } }
      );
    }

    await sendEmailOtp({ email, purpose: purpose as EmailOtpPurpose, fullName });
    return NextResponse.json({ success: true, expiresInSeconds: 600, resendAfterSeconds: 30 });
  } catch (error) {
    if (error instanceof EmailOtpCooldownError) {
      return NextResponse.json(
        { error: error.message, retryAfterSeconds: error.retryAfterSeconds },
        { status: 429, headers: { "Retry-After": String(error.retryAfterSeconds) } }
      );
    }
    console.error("Brevo OTP delivery failed:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to send the verification code." },
      { status: 502 }
    );
  }
}
