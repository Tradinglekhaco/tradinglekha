import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { setSession } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const { email, fullName, avatarUrl, rememberMe } = await req.json();

    if (!email || !email.includes("@")) {
      return NextResponse.json({ error: "Valid email is required" }, { status: 400 });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Find existing user or create a new one
    let user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    let isNewUser = false;

    if (!user) {
      isNewUser = true;
      const seed = fullName ? fullName.replace(/\s+/g, "") : normalizedEmail.split("@")[0];
      const generatedAvatar =
        avatarUrl ||
        `https://api.dicebear.com/7.x/notionists/svg?seed=${seed}&backgroundColor=transparent`;

      user = await prisma.user.create({
        data: {
          email: normalizedEmail,
          fullName: fullName || normalizedEmail.split("@")[0],
          avatarUrl: generatedAvatar,
          isVerifiedTrader: false,
        },
      });

      // Create primary account slot for new user
      await prisma.account.create({
        data: {
          userId: user.id,
          name: "Primary Account",
          currency: "INR",
        },
      }).catch(() => {});
    } else if (avatarUrl && !user.avatarUrl) {
      await prisma.user.update({
        where: { id: user.id },
        data: { avatarUrl },
      }).catch(() => {});
    }

    // Set JWT Session Cookie (with rememberMe duration if checked)
    await setSession(user.id, !!rememberMe);

    return NextResponse.json({
      success: true,
      userId: user.id,
      isNewUser,
      redirectTo: isNewUser ? "/onboarding/congrats" : "/dashboard",
    });
  } catch (error: any) {
    console.error("Supabase Sync Error:", error);
    return NextResponse.json({ error: error.message || "Failed to synchronize session" }, { status: 500 });
  }
}
