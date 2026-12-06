import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { consumeEmailOtp, InvalidEmailOtpError } from "@/lib/email-otp";

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const otpCode = typeof body.otpCode === "string" ? body.otpCode.trim() : "";
    const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";

    if (!email || !otpCode) {
      return NextResponse.json({ error: "Email and verification code are required." }, { status: 400 });
    }

    if (!PASSWORD_REGEX.test(newPassword)) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters with 1 uppercase, 1 lowercase, 1 number, and 1 special character." },
        { status: 400 }
      );
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (!existingUser) {
      return NextResponse.json({ error: "Account not found." }, { status: 404 });
    }

    try {
      await consumeEmailOtp(email, "reset_password", otpCode);
    } catch (error) {
      if (error instanceof InvalidEmailOtpError) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      throw error;
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: existingUser.id },
      data: { passwordHash },
    });

    return NextResponse.json({ success: true, message: "Password updated successfully." }, { status: 200 });
  } catch (error) {
    console.error("Reset Password Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
