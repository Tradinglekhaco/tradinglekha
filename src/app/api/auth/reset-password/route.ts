import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const authHeader = req.headers.get("authorization");
    const bearerToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;
    const accessToken = bearerToken || (typeof body.accessToken === "string" ? body.accessToken.trim() : null);
    const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";

    if (!accessToken) {
      return NextResponse.json({ error: "Missing Supabase verification token" }, { status: 401 });
    }

    if (!PASSWORD_REGEX.test(newPassword)) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters with 1 uppercase, 1 lowercase, 1 number, and 1 special character." },
        { status: 400 }
      );
    }

    const supabaseUrl =
      process.env.NEXT_PUBLIC_SUPABASE_URL || "https://hvbpgwmzbxnykiammevf.supabase.co";
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

    if (!supabaseAnonKey) {
      return NextResponse.json(
        { error: "Supabase is not configured on the server." },
        { status: 500 }
      );
    }

    const supabaseServer = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: { user: sbUser }, error: sbError } = await supabaseServer.auth.getUser(accessToken);
    if (sbError || !sbUser || !sbUser.email) {
      return NextResponse.json({ error: "Invalid or expired OTP session" }, { status: 401 });
    }

    const normalizedEmail = sbUser.email.trim().toLowerCase();
    const existingUser = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (!existingUser) {
      return NextResponse.json({ error: "Account not found." }, { status: 404 });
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
