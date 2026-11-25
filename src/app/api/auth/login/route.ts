import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { setSession } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const { email: rawEmail, password, rememberMe, verifyOnly, emailVerified } = await req.json();
    const identifier = typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";

    if (!identifier || !password) {
      return NextResponse.json({ error: "Email or username and password are required" }, { status: 400 });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const isEmail = emailRegex.test(identifier);
    const cleanUsername = identifier.replace(/^@+/, "");

    if (!isEmail && !/^[a-z0-9_]{3,24}$/.test(cleanUsername)) {
      return NextResponse.json({ error: "Enter a valid email address or @username." }, { status: 400 });
    }

    const user = isEmail
      ? await prisma.user.findUnique({ where: { email: identifier } })
      : await prisma.user.findUnique({ where: { username: cleanUsername } });
    
    if (!user || !user.passwordHash) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    const passwordMatch = await bcrypt.compare(password, user.passwordHash);
    
    if (!passwordMatch) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    if (verifyOnly) {
      return NextResponse.json({
        success: true,
        verifiedCredentials: true,
        userId: user.id,
        resolvedEmail: user.email,
      }, { status: 200 });
    }

    // Set JWT Session (mark emailVerified=false when OTP was skipped due to provider outage/quota)
    await setSession(user.id, !!rememberMe, emailVerified === true);
    return NextResponse.json({ success: true, message: "Logged in successfully", userId: user.id }, { status: 200 });
  } catch (error) {
    console.error("Login Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
