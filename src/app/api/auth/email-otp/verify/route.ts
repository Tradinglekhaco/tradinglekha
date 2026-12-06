import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getSession, setSession } from "@/lib/auth";
import { consumeEmailOtp, InvalidEmailOtpError } from "@/lib/email-otp";
import { recordPartnerLoginAttribution } from "@/lib/promo-codes";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const payload: unknown = await request.json().catch(() => null);
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
    }

    const body = payload as Record<string, unknown>;
    const purpose = body.purpose;
    const code = typeof body.code === "string" ? body.code.trim() : "";
    const rememberMe = body.rememberMe === true;

    if (purpose === "login") {
      const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
      if (!email || !code) {
        return NextResponse.json({ error: "Email and verification code are required." }, { status: 400 });
      }

      const user = await prisma.user.findUnique({ where: { email } });
      if (!user || user.isBanned) {
        return NextResponse.json({ error: "Invalid or expired verification code." }, { status: 401 });
      }

      await consumeEmailOtp(email, "login", code);
      await setSession(user.id, rememberMe, true);

      const cookieStore = await cookies();
      const refId = cookieStore.get("tl_partner_ref")?.value;
      if (refId) {
        await recordPartnerLoginAttribution({
          refId,
          userId: user.id,
          email: user.email,
          fullName: user.fullName,
        });
      }

      return NextResponse.json({ success: true, userId: user.id, redirectTo: "/dashboard" });
    }

    if (purpose === "verify_email") {
      const session = await getSession();
      if (typeof session?.userId !== "string") {
        return NextResponse.json({ error: "Sign in to verify your email." }, { status: 401 });
      }

      const user = await prisma.user.findUnique({ where: { id: session.userId } });
      if (!user || user.isBanned) {
        return NextResponse.json({ error: "Account not found." }, { status: 404 });
      }

      await consumeEmailOtp(user.email, "verify_email", code);
      await setSession(user.id, session.rememberMe === true, true);
      return NextResponse.json({ success: true, emailVerified: true });
    }

    return NextResponse.json({ error: "Invalid OTP purpose." }, { status: 400 });
  } catch (error) {
    if (error instanceof InvalidEmailOtpError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("OTP verification failed:", error);
    return NextResponse.json({ error: "Unable to verify the code." }, { status: 500 });
  }
}
