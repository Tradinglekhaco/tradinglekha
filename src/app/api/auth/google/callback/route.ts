import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { createSessionCookie } from "@/lib/auth";
import { recordPartnerLoginAttribution } from "@/lib/promo-codes";
import { addNewUserToBrevoWelcomeList } from "@/lib/brevo-contacts";

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const errParam = req.nextUrl.searchParams.get("error");

  if (errParam || !code) {
    return NextResponse.redirect(
      new URL(`/auth/login?error=${encodeURIComponent(errParam || "google_cancelled")}`, origin)
    );
  }

  const cookieStore = await cookies();
  const savedState = cookieStore.get("tl_google_oauth_state")?.value;
  if (!savedState || !state || savedState !== state) {
    return NextResponse.redirect(
      new URL("/auth/login?error=invalid_oauth_state", origin)
    );
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return NextResponse.redirect(
      new URL("/auth/login?error=google_not_configured", origin)
    );
  }

  try {
    const redirectUri = `${origin}/api/auth/google/callback`;
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.access_token) {
      throw new Error(tokenData.error_description || "Token exchange failed");
    }

    const userRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const googleUser = await userRes.json();

    if (!userRes.ok || !googleUser?.email) {
      throw new Error("Could not fetch Google account email");
    }

    const normalizedEmail = String(googleUser.email).toLowerCase().trim();
    const fullName =
      typeof googleUser.name === "string" && googleUser.name.trim()
        ? googleUser.name.trim()
        : normalizedEmail.split("@")[0];
    const googleAvatar =
      typeof googleUser.picture === "string" ? googleUser.picture : undefined;

    let user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });
    let isNewUser = false;

    if (!user) {
      const seed = fullName.replace(/\s+/g, "") || normalizedEmail.split("@")[0];
      const fallbackAvatar =
        googleAvatar ||
        `https://api.dicebear.com/7.x/notionists/svg?seed=${encodeURIComponent(seed)}&backgroundColor=transparent`;

      user = await prisma.user.create({
        data: {
          email: normalizedEmail,
          fullName,
          avatarUrl: fallbackAvatar,
          isVerifiedTrader: false,
        },
      });
      isNewUser = true;

      await prisma.account
        .create({
          data: {
            userId: user.id,
            name: "Primary Account",
            currency: "INR",
          },
        })
        .catch(() => {});
    } else if (googleAvatar) {
      const cfg =
        user.publicProfileConfig && typeof user.publicProfileConfig === "object"
          ? (user.publicProfileConfig as Record<string, any>)
          : {};
      const hasCustomAvatar = Boolean(cfg.customAvatarSelected);
      const isAutoOrGoogleAvatar =
        !user.avatarUrl ||
        user.avatarUrl.includes("api.dicebear.com") ||
        user.avatarUrl.includes("googleusercontent.com");
      if (!hasCustomAvatar && isAutoOrGoogleAvatar && user.avatarUrl !== googleAvatar) {
        // Sync Google PFP unless the user explicitly chose a custom avatar
        await prisma.user
          .update({
            where: { id: user.id },
            data: { avatarUrl: googleAvatar },
          })
          .catch(() => {});
      }
    }

    if (isNewUser) {
      await addNewUserToBrevoWelcomeList(user).catch((error: unknown) => {
        console.error("Could not add newly registered user to Brevo:", user.id, error);
      });
    }

    let deviceId = cookieStore.get("tradle_device")?.value;
    if (!deviceId) {
      deviceId = crypto.randomUUID();
    }

    const sessionCookie = await createSessionCookie(user.id, true, true, deviceId);

    const refId = cookieStore.get("tl_partner_ref")?.value;
    if (refId) {
      await recordPartnerLoginAttribution({
        refId,
        userId: user.id,
        email: user.email,
        fullName: user.fullName,
      });
    }

    const res = NextResponse.redirect(new URL("/dashboard", origin));
    res.headers.set("Cache-Control", "private, no-store, no-cache, must-revalidate");
    res.headers.set("Pragma", "no-cache");
    res.headers.set("Vary", "Cookie");
    res.cookies.set("tradle_device", deviceId, {
      expires: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });
    res.cookies.set(sessionCookie.name, sessionCookie.value, sessionCookie.options);
    res.cookies.delete("tl_google_oauth_state");
    return res;
  } catch (err: any) {
    console.error("Direct Google OAuth callback error:", err);
    return NextResponse.redirect(
      new URL(`/auth/login?error=${encodeURIComponent(err?.message || "google_auth_failed")}`, origin)
    );
  }
}
