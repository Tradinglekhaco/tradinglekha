import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { setSession } from "@/lib/auth";
import { recordPartnerLoginAttribution } from "@/lib/promo-codes";

export async function POST(req: Request) {
  try {
    const { email: rawEmail, username: rawUsername, password, fullName, verifyOnly, emailVerified } = await req.json();
    const email = typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
    const username = typeof rawUsername === "string" ? rawUsername.trim().toLowerCase().replace(/^@+/, "") : "";

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
      return NextResponse.json({ error: "Please provide a valid email address." }, { status: 400 });
    }

    const reservedUsernames = new Set(["admin", "dashboard", "api", "auth", "login", "signup", "settings", "support", "pricing", "privacy", "terms", "leaderboard", "analytics"]);
    if (username) {
      if (!/^[a-z0-9_]{3,24}$/.test(username)) {
        return NextResponse.json({ error: "Username must be 3–24 characters (lowercase letters, numbers, underscores)." }, { status: 400 });
      }
      if (reservedUsernames.has(username)) {
        return NextResponse.json({ error: "That username is reserved. Please choose another." }, { status: 409 });
      }
      const existingUsername = await prisma.user.findUnique({ where: { username } });
      if (existingUsername) {
        return NextResponse.json({ error: "Username is already taken." }, { status: 409 });
      }
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return NextResponse.json({ error: "User already exists" }, { status: 409 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        email,
        username: username || null,
        passwordHash: hashedPassword,
        fullName: fullName || null,
      },
    });

    // Generate Avatar from Dicebear if not provided
    const seed = fullName ? fullName.replace(/\s+/g, '') : user.id.substring(0, 8);
    const avatarUrl = `https://api.dicebear.com/7.x/notionists/svg?seed=${seed}&backgroundColor=transparent`;
    
    await prisma.user.update({ where: { id: user.id }, data: { avatarUrl } });

    if (verifyOnly) {
      return NextResponse.json({ success: true, message: "Account created, OTP required", userId: user.id, avatarUrl }, { status: 201 });
    }

    // Set JWT Session (mark emailVerified=false if OTP was skipped due to quota/SMTP limit)
    await setSession(user.id, false, emailVerified === true);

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

    return NextResponse.json({ success: true, message: "User created successfully", userId: user.id, avatarUrl }, { status: 201 });
  } catch (error) {
    console.error("Signup Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
