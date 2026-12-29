import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { getOpsActor } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import {
  ensureBlogTable,
  estimateReadTimeMinutes,
  listAllBlogPostsAdmin,
  slugifyBlogTitle,
} from "@/lib/blog-db";

export const dynamic = "force-dynamic";

function normalizeList(input: unknown, prefixHash = false): string[] {
  const splitPattern = prefixHash ? /[\s,\n]+/ : /[,\n]+/;
  const rawList = Array.isArray(input)
    ? input.flatMap((item) => String(item).split(splitPattern))
    : typeof input === "string"
    ? input.split(splitPattern)
    : [];

  const cleaned = rawList
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      if (prefixHash) {
        const bare = s.replace(/^#+/, "").replace(/\s+/g, "");
        return bare ? `#${bare}` : "";
      }
      return s.replace(/^#+/, "");
    })
    .filter(Boolean);

  return Array.from(new Set(cleaned));
}

export async function GET() {
  try {
    const actor = await getOpsActor();
    if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (actor.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const posts = await listAllBlogPostsAdmin();
    return NextResponse.json({ success: true, posts });
  } catch (error: any) {
    console.error("Admin Blog GET Error:", error);
    return NextResponse.json({ error: error?.message || "Failed to load blog posts" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const actor = await getOpsActor();
    if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (actor.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    await ensureBlogTable();
    const body = await req.json();

    const title = String(body.title || "").trim();
    const excerpt = String(body.excerpt || "").trim();
    const contentHtml = String(body.contentHtml || "").trim();
    if (!title || !contentHtml) {
      return NextResponse.json({ error: "Title and article content are required." }, { status: 400 });
    }

    const baseSlug = slugifyBlogTitle(String(body.slug || title));
    const existingSlug = await prisma.$queryRaw<any[]>`
      SELECT "id" FROM "blog_posts" WHERE "slug" = ${baseSlug} LIMIT 1;
    `;
    const slug = existingSlug.length > 0 ? `${baseSlug}-${crypto.randomBytes(2).toString("hex")}` : baseSlug;

    const id = `blog_${crypto.randomUUID()}`;
    const coverImage = typeof body.coverImage === "string" && body.coverImage.trim() ? body.coverImage.trim() : null;
    const category = String(body.category || "Trading Psychology").trim() || "Trading Psychology";
    const tags = normalizeList(body.tags, false);
    const hashtags = normalizeList(body.hashtags, true);
    const seoKeywords = normalizeList(body.seoKeywords, false);
    const authorName = String(body.authorName || "Vipul Pangeni").trim();
    const readTimeMinutes = estimateReadTimeMinutes(contentHtml);
    const isFeatured = Boolean(body.isFeatured);
    const isPublished = body.isPublished !== false;
    const autoExcerpt =
      excerpt ||
      contentHtml.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 180);

    if (isFeatured) {
      await prisma.$executeRaw`UPDATE "blog_posts" SET "is_featured" = false WHERE "is_featured" = true;`;
    }

    await prisma.$executeRaw`
      INSERT INTO "blog_posts" (
        "id", "slug", "title", "excerpt", "content_html", "cover_image",
        "category", "tags_json", "hashtags_json", "seo_keywords_json",
        "author_name", "read_time_minutes", "is_featured", "is_published"
      ) VALUES (
        ${id}, ${slug}, ${title}, ${autoExcerpt}, ${contentHtml}, ${coverImage},
        ${category}, ${JSON.stringify(tags)}, ${JSON.stringify(hashtags)}, ${JSON.stringify(seoKeywords)},
        ${authorName}, ${readTimeMinutes}, ${isFeatured}, ${isPublished}
      );
    `;

    if (isPublished) {
      await prisma.broadcastNotification
        .create({
          data: {
            title: `New Article: ${title}`,
            message: autoExcerpt,
            type: "announcement",
            audience: "ALL",
            link: `/blog/${slug}`,
            createdBy: actor.loginId || actor.name || "Admin",
          },
        })
        .catch((e) => console.warn("Failed to create blog notification:", e));
    }

    return NextResponse.json({ success: true, id, slug }, { status: 201 });
  } catch (error: any) {
    console.error("Admin Blog POST Error:", error);
    return NextResponse.json({ error: error?.message || "Failed to publish blog post" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const actor = await getOpsActor();
    if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (actor.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    await ensureBlogTable();
    const body = await req.json();
    const id = String(body.id || "").trim();
    if (!id) {
      return NextResponse.json({ error: "Missing post id" }, { status: 400 });
    }

    const rows = await prisma.$queryRaw<any[]>`
      SELECT * FROM "blog_posts" WHERE "id" = ${id} LIMIT 1;
    `;
    if (!rows[0]) {
      return NextResponse.json({ error: "Blog post not found" }, { status: 404 });
    }
    const existing = rows[0];

    const title = body.title !== undefined ? String(body.title).trim() : existing.title;
    const contentHtml = body.contentHtml !== undefined ? String(body.contentHtml).trim() : existing.content_html;
    const excerpt =
      body.excerpt !== undefined
        ? String(body.excerpt).trim() ||
          contentHtml.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 180)
        : existing.excerpt;
    const coverImage =
      body.coverImage !== undefined
        ? (typeof body.coverImage === "string" && body.coverImage.trim() ? body.coverImage.trim() : null)
        : existing.cover_image;
    const category = body.category !== undefined ? String(body.category).trim() : existing.category;
    const tagsJson =
      body.tags !== undefined ? JSON.stringify(normalizeList(body.tags, false)) : existing.tags_json;
    const hashtagsJson =
      body.hashtags !== undefined ? JSON.stringify(normalizeList(body.hashtags, true)) : existing.hashtags_json;
    const seoKeywordsJson =
      body.seoKeywords !== undefined
        ? JSON.stringify(normalizeList(body.seoKeywords, false))
        : existing.seo_keywords_json;
    const authorName =
      body.authorName !== undefined ? String(body.authorName).trim() : existing.author_name;
    const readTimeMinutes = estimateReadTimeMinutes(contentHtml);
    const isFeatured = body.isFeatured !== undefined ? Boolean(body.isFeatured) : existing.is_featured;
    const isPublished = body.isPublished !== undefined ? Boolean(body.isPublished) : existing.is_published;

    if (body.isFeatured === true) {
      await prisma.$executeRaw`UPDATE "blog_posts" SET "is_featured" = false WHERE "id" <> ${id} AND "is_featured" = true;`;
    }

    await prisma.$executeRaw`
      UPDATE "blog_posts"
      SET
        "title" = ${title},
        "excerpt" = ${excerpt},
        "content_html" = ${contentHtml},
        "cover_image" = ${coverImage},
        "category" = ${category},
        "tags_json" = ${tagsJson},
        "hashtags_json" = ${hashtagsJson},
        "seo_keywords_json" = ${seoKeywordsJson},
        "author_name" = ${authorName},
        "read_time_minutes" = ${readTimeMinutes},
        "is_featured" = ${isFeatured},
        "is_published" = ${isPublished},
        "updated_at" = NOW()
      WHERE "id" = ${id};
    `;

    if (!existing.is_published && isPublished) {
      await prisma.broadcastNotification
        .create({
          data: {
            title: `New Article: ${title}`,
            message: excerpt,
            type: "announcement",
            audience: "ALL",
            link: `/blog/${existing.slug}`,
            createdBy: actor.loginId || actor.name || "Admin",
          },
        })
        .catch((e) => console.warn("Failed to create blog publish notification:", e));
    } else if (existing.is_published && !isPublished && existing.slug) {
      await prisma.broadcastNotification
        .deleteMany({
          where: { link: `/blog/${existing.slug}` },
        })
        .catch((e) => console.warn("Failed to remove unpublished blog notification:", e));
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Admin Blog PATCH Error:", error);
    return NextResponse.json({ error: error?.message || "Failed to update blog post" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const actor = await getOpsActor();
    if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (actor.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    await ensureBlogTable();
    const id = req.nextUrl.searchParams.get("id")?.trim();
    if (!id) {
      return NextResponse.json({ error: "Missing post id" }, { status: 400 });
    }

    const rows = await prisma.$queryRaw<{ slug: string }[]>`
      SELECT "slug" FROM "blog_posts" WHERE "id" = ${id} LIMIT 1;
    `;
    const slug = rows[0]?.slug;

    await prisma.$executeRaw`DELETE FROM "blog_posts" WHERE "id" = ${id};`;

    if (slug) {
      await prisma.broadcastNotification
        .deleteMany({
          where: { link: `/blog/${slug}` },
        })
        .catch((e) => console.warn("Failed to delete blog notification:", e));
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Admin Blog DELETE Error:", error);
    return NextResponse.json({ error: error?.message || "Failed to delete blog post" }, { status: 500 });
  }
}
