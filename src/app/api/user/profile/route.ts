import { NextResponse } from "next/server";
import { getSession, getUser, invalidateUserSessionCache, refreshSessionIfNeeded } from "@/lib/auth";
import { clearLeaderboardApiCache } from "@/app/api/leaderboard/route";
import { prisma } from "@/lib/prisma";
import { findCountryByCode } from "@/lib/countries";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [session, user] = await Promise.all([getSession(), getUser()]);
    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        {
          status: 401,
          headers: {
            "Cache-Control": "private, no-store, no-cache, must-revalidate",
            Pragma: "no-cache",
            Vary: "Cookie",
          },
        }
      );
    }

    if (session) {
      await refreshSessionIfNeeded(session).catch(() => {});
    }

    // Always read fresh publicProfileConfig from DB so cross-browser sessions see saved country/preferences immediately
    const freshPrefs = await prisma.user
      .findUnique({
        where: { id: user.id },
        select: { publicProfileConfig: true },
      })
      .catch(() => null);

    const mergedUser =
      freshPrefs !== null
        ? { ...user, publicProfileConfig: freshPrefs.publicProfileConfig }
        : user;

    return NextResponse.json(
      { success: true, user: mergedUser },
      {
        headers: {
          "Cache-Control": "private, no-store, no-cache, must-revalidate",
          Pragma: "no-cache",
          Vary: "Cookie",
        },
      }
    );
  } catch (error: any) {
    console.error("Profile GET Error:", error);
    return NextResponse.json({ error: error?.message || "Internal Server Error" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await getSession();
    if (!session || !session.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const {
      fullName,
      username: rawUsername,
      publicProfileConfig,
      phoneNumber,
      bio,
      mailingAddress,
      avatarUrl,
      leaderboardPrivacy,
      uiTheme,
      moodCheckinDate,
      moodCheckinLabel,
      countryCode,
      countryName,
      renewalBannerDismissed,
    } = body;

    let cleanUsername: string | null | undefined = undefined;
    if (rawUsername !== undefined) {
      const normalized = typeof rawUsername === "string" ? rawUsername.trim().toLowerCase().replace(/^@+/, "") : "";
      if (!normalized) {
        cleanUsername = null;
      } else {
        if (!/^[a-z0-9_]{3,24}$/.test(normalized)) {
          return NextResponse.json({ error: "Username must be 3–24 characters (lowercase letters, numbers, underscores)." }, { status: 400 });
        }
        const reserved = new Set(["admin", "dashboard", "api", "auth", "login", "signup", "settings", "support", "pricing", "privacy", "terms", "leaderboard", "analytics"]);
        if (reserved.has(normalized)) {
          return NextResponse.json({ error: "That username is reserved." }, { status: 409 });
        }
        const conflict = await prisma.user.findFirst({
          where: { username: normalized, NOT: { id: session.userId as string } },
          select: { id: true },
        });
        if (conflict) {
          return NextResponse.json({ error: "Username is already taken by another trader." }, { status: 409 });
        }
        cleanUsername = normalized;
      }
    }

    // Safely normalize leaderboardPrivacy to max 20 chars (VARCHAR(20) in Postgres DB)
    let safeLeaderboardPrivacy: string | undefined = undefined;
    if (leaderboardPrivacy !== undefined) {
      if (typeof leaderboardPrivacy === "string") {
        if (leaderboardPrivacy === "PUBLIC" || leaderboardPrivacy === "ANONYMOUS" || leaderboardPrivacy === "PRIVATE") {
          safeLeaderboardPrivacy = leaderboardPrivacy;
        } else {
          try {
            const parsed = JSON.parse(leaderboardPrivacy);
            safeLeaderboardPrivacy = parsed.isPublic === false ? "PRIVATE" : "PUBLIC";
          } catch {
            safeLeaderboardPrivacy = leaderboardPrivacy.substring(0, 20);
          }
        }
      } else if (typeof leaderboardPrivacy === "object" && leaderboardPrivacy !== null) {
        safeLeaderboardPrivacy = (leaderboardPrivacy as any).isPublic === false ? "PRIVATE" : "PUBLIC";
      }
    }

    // Safely merge internal preferences (uiTheme, moodCheckinDate, moodCheckinLabel, customAvatarSelected, countryCode, countryName, renewalBannerDismissed) into publicProfileConfig
    let mergedPublicProfileConfig: Record<string, any> | undefined = undefined;
    const hasPreferenceUpdates =
      uiTheme !== undefined ||
      moodCheckinDate !== undefined ||
      moodCheckinLabel !== undefined ||
      avatarUrl !== undefined ||
      countryCode !== undefined ||
      renewalBannerDismissed !== undefined;

    if (publicProfileConfig !== undefined || hasPreferenceUpdates) {
      const existingUser = await prisma.user.findUnique({
        where: { id: session.userId as string },
        select: { publicProfileConfig: true },
      });
      const existingCfg =
        existingUser?.publicProfileConfig && typeof existingUser.publicProfileConfig === "object"
          ? (existingUser.publicProfileConfig as Record<string, any>)
          : {};

      const baseCfg =
        publicProfileConfig !== undefined && typeof publicProfileConfig === "object" && publicProfileConfig !== null
          ? {
              ...(existingCfg.uiTheme !== undefined ? { uiTheme: existingCfg.uiTheme } : {}),
              ...(existingCfg.moodCheckinDate !== undefined ? { moodCheckinDate: existingCfg.moodCheckinDate } : {}),
              ...(existingCfg.moodCheckinLabel !== undefined ? { moodCheckinLabel: existingCfg.moodCheckinLabel } : {}),
              ...(existingCfg.countryCode !== undefined ? { countryCode: existingCfg.countryCode } : {}),
              ...(existingCfg.countryName !== undefined ? { countryName: existingCfg.countryName } : {}),
              ...(existingCfg.renewalBannerDismissedDate !== undefined ? { renewalBannerDismissedDate: existingCfg.renewalBannerDismissedDate } : {}),
              ...publicProfileConfig,
            }
          : { ...existingCfg };

      if (uiTheme === "light" || uiTheme === "dark" || uiTheme === "system") {
        baseCfg.uiTheme = uiTheme;
      }
      if (typeof moodCheckinDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(moodCheckinDate)) {
        baseCfg.moodCheckinDate = moodCheckinDate;
      }
      if (typeof moodCheckinLabel === "string") {
        baseCfg.moodCheckinLabel = moodCheckinLabel.slice(0, 40);
      }
      if (avatarUrl !== undefined) {
        baseCfg.customAvatarSelected = Boolean(avatarUrl);
      }
      if (typeof renewalBannerDismissed === "boolean") {
        if (renewalBannerDismissed) {
          const todayIstKey = new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
          baseCfg.renewalBannerDismissedDate = todayIstKey;
        } else {
          delete baseCfg.renewalBannerDismissedDate;
        }
      }
      if (typeof countryCode === "string" && /^[A-Za-z]{2}$/.test(countryCode.trim())) {
        const cleanCode = countryCode.trim().toUpperCase();
        const matched = findCountryByCode(cleanCode);
        baseCfg.countryCode = cleanCode;
        baseCfg.countryName =
          typeof countryName === "string" && countryName.trim()
            ? countryName.trim().slice(0, 80)
            : matched?.name || cleanCode;
      }

      mergedPublicProfileConfig = baseCfg;
    }

    const user = await prisma.user.update({
      where: { id: session.userId as string },
      data: {
        ...(fullName !== undefined ? { fullName: fullName ? String(fullName).trim().slice(0, 60) : null } : {}),
        ...(cleanUsername !== undefined ? { username: cleanUsername } : {}),
        ...(mergedPublicProfileConfig !== undefined ? { publicProfileConfig: mergedPublicProfileConfig } : {}),
        ...(phoneNumber !== undefined ? { phoneNumber: phoneNumber ? String(phoneNumber).slice(0, 20) : null } : {}),
        ...(bio !== undefined ? { bio: bio ? String(bio) : null } : {}),
        ...(mailingAddress !== undefined ? { mailingAddress: mailingAddress ? String(mailingAddress) : null } : {}),
        ...(avatarUrl !== undefined ? { avatarUrl: avatarUrl ? String(avatarUrl) : null } : {}),
        ...(safeLeaderboardPrivacy !== undefined ? { leaderboardPrivacy: safeLeaderboardPrivacy } : {}),
      },
    });

    invalidateUserSessionCache(session.userId as string);
    if (safeLeaderboardPrivacy === "PRIVATE") {
      await prisma.disciplineLeaderboardSnapshot.updateMany({
        where: { userId: session.userId as string },
        data: { visibility: "PRIVATE", rank: null },
      });
    }
    if (
      safeLeaderboardPrivacy !== undefined ||
      fullName !== undefined ||
      cleanUsername !== undefined ||
      avatarUrl !== undefined ||
      countryCode !== undefined ||
      bio !== undefined
    ) {
      clearLeaderboardApiCache();
    }
    return NextResponse.json({ success: true, user });
  } catch (error: any) {
    console.error("Profile Update Error:", error);
    return NextResponse.json({ 
      error: error?.message || "Internal Server Error",
      details: error?.code || undefined 
    }, { status: 500 });
  }
}
