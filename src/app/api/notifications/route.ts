import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ notifications: [] }, { status: 200 });
    }

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const rows = await prisma.broadcastNotification.findMany({
      where: {
        createdAt: { gte: thirtyDaysAgo },
        type: { notIn: ["__PROMO_CODES_STORE__", "__OPS_MODERATORS_STORE__"] },
      },
      orderBy: { createdAt: "desc" },
      take: 25,
    });

    const isVerifiedUser = Boolean(user.emailVerified || user.isVerifiedTrader);
    const dismissedMarker = `dismissed:${user.id}`;
    let filtered = rows.filter(
      (r) =>
        (isVerifiedUser || r.audience === "ALL") &&
        !r.readByUserIds.includes(dismissedMarker)
    );

    const blogLinks = filtered
      .map((r) => r.link)
      .filter((link): link is string => typeof link === "string" && link.startsWith("/blog/"));

    if (blogLinks.length > 0) {
      try {
        const publishedRows = await prisma.$queryRaw<{ slug: string }[]>`
          SELECT "slug" FROM "blog_posts" WHERE "is_published" = true;
        `;
        const publishedSlugs = new Set(publishedRows.map((p) => p.slug));
        filtered = filtered.filter((r) => {
          if (!r.link || !r.link.startsWith("/blog/")) return true;
          const slug = r.link.slice("/blog/".length).split(/[?#]/)[0];
          return publishedSlugs.has(slug);
        });
      } catch (blogErr) {
        console.warn("GET /api/notifications blog check failed:", blogErr);
      }
    }

    const notifications = filtered.map((r) => ({
      id: r.id,
      type: r.type,
      title: r.title,
      message: r.message,
      audience: r.audience,
      link: r.link || undefined,
      timestamp: new Date(r.createdAt).getTime(),
      read: r.readByUserIds.includes(user.id),
    }));

    return NextResponse.json(
      { notifications },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("GET /api/notifications error:", err);
    return NextResponse.json({ notifications: [] }, { status: 200 });
  }
}
