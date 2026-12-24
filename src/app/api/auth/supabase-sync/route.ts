import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@supabase/supabase-js";
import { prisma } from "@/lib/prisma";
import { setSession } from "@/lib/auth";
import { recordPartnerLoginAttribution } from "@/lib/promo-codes";
import { addNewUserToBrevoWelcomeList } from "@/lib/brevo-contacts";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const authHeader = req.headers.get("authorization");
    const bearerToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;
    const accessToken = bearerToken || (typeof body.accessToken === "string" ? body.accessToken.trim() : null);

    if (!accessToken) {
      return NextResponse.json({ error: "Missing Supabase access token" }, { status: 401 });
    }

    const supabaseUrl =
      process.env.NEXT_PUBLIC_SUPABASE_URL || "https://hvbpgwmzbxnykiammevf.supabase.co";
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

    if (!supabaseAnonKey) {
      return NextResponse.json(
        { error: "Supabase is not configured on the server (NEXT_PUBLIC_SUPABASE_ANON_KEY missing)" },
        { status: 500 }
      );
    }

    const supabaseServer = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: { user: sbUser }, error: sbError } = await supabaseServer.auth.getUser(accessToken);
    if (sbError || !sbUser || !sbUser.email) {
      return NextResponse.json({ error: "Invalid or expired Supabase session" }, { status: 401 });
    }

    const normalizedEmail = sbUser.email.trim().toLowerCase();
    const fullName =
      (typeof body.fullName === "string" && body.fullName.trim()) ||
      sbUser.user_metadata?.full_name ||
      sbUser.user_metadata?.name ||
      undefined;
    const avatarUrl =
      sbUser.user_metadata?.avatar_url ||
      sbUser.user_metadata?.picture ||
      (typeof body.avatarUrl === "string" ? body.avatarUrl : undefined);
    const rememberMe = Boolean(body.rememberMe);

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
    } else if (avatarUrl) {
      const cfg =
        user.publicProfileConfig && typeof user.publicProfileConfig === "object"
          ? (user.publicProfileConfig as Record<string, any>)
          : {};
      const hasCustomAvatar = Boolean(cfg.customAvatarSelected);
      const isAutoOrGoogleAvatar =
        !user.avatarUrl ||
        user.avatarUrl.includes("api.dicebear.com") ||
        user.avatarUrl.includes("googleusercontent.com");
      if (!hasCustomAvatar && isAutoOrGoogleAvatar && user.avatarUrl !== avatarUrl) {
        await prisma.user.update({
          where: { id: user.id },
          data: { avatarUrl },
        }).catch(() => {});
      }
    }

    if (isNewUser) {
      await addNewUserToBrevoWelcomeList(user).catch((error: unknown) => {
        console.error("Could not add newly registered user to Brevo:", user.id, error);
      });
    }

    // Set JWT Session Cookie (with rememberMe duration if checked)
    await setSession(user.id, rememberMe);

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
