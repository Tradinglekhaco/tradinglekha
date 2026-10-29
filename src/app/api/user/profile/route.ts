import { NextResponse } from "next/server";
import { getSession, getUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    return NextResponse.json({ success: true, user });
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
    const { fullName, phoneNumber, bio, mailingAddress, avatarUrl, leaderboardPrivacy } = body;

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
        ...(phoneNumber !== undefined ? { phoneNumber: phoneNumber ? String(phoneNumber).slice(0, 20) : null } : {}),
        ...(bio !== undefined ? { bio: bio ? String(bio) : null } : {}),
        ...(mailingAddress !== undefined ? { mailingAddress: mailingAddress ? String(mailingAddress) : null } : {}),
        ...(avatarUrl !== undefined ? { avatarUrl: avatarUrl ? String(avatarUrl) : null } : {}),
        ...(safeLeaderboardPrivacy !== undefined ? { leaderboardPrivacy: safeLeaderboardPrivacy } : {}),
      },
    });

    return NextResponse.json({ success: true, user });
  } catch (error: any) {
    console.error("Profile Update Error:", error);
    return NextResponse.json({ 
      error: error?.message || "Internal Server Error",
      details: error?.code || undefined 
    }, { status: 500 });
  }
}
