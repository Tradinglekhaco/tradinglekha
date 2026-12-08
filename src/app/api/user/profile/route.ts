import { NextResponse } from "next/server";
import { getSession, getUser, invalidateUserSessionCache } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getUser();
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

    return NextResponse.json(
      { success: true, user },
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
    const { fullName, username: rawUsername, publicProfileConfig, phoneNumber, bio, mailingAddress, avatarUrl, leaderboardPrivacy } = body;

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

    const user = await prisma.user.update({
      where: { id: session.userId as string },
      data: {
        ...(fullName !== undefined ? { fullName: fullName ? String(fullName).slice(0, 255) : null } : {}),
        ...(cleanUsername !== undefined ? { username: cleanUsername } : {}),
        ...(publicProfileConfig !== undefined ? { publicProfileConfig } : {}),
        ...(phoneNumber !== undefined ? { phoneNumber: phoneNumber ? String(phoneNumber).slice(0, 20) : null } : {}),
        ...(bio !== undefined ? { bio: bio ? String(bio) : null } : {}),
        ...(mailingAddress !== undefined ? { mailingAddress: mailingAddress ? String(mailingAddress) : null } : {}),
        ...(avatarUrl !== undefined ? { avatarUrl: avatarUrl ? String(avatarUrl) : null } : {}),
        ...(safeLeaderboardPrivacy !== undefined ? { leaderboardPrivacy: safeLeaderboardPrivacy } : {}),
      },
    });

    invalidateUserSessionCache(session.userId as string);
    return NextResponse.json({ success: true, user });
  } catch (error: any) {
    console.error("Profile Update Error:", error);
    return NextResponse.json({ 
      error: error?.message || "Internal Server Error",
      details: error?.code || undefined 
    }, { status: 500 });
  }
}
