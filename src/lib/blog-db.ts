import { prisma } from "@/lib/prisma";

export interface BlogPostRecord {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  contentHtml: string;
  coverImage: string | null;
  category: string;
  tags: string[];
  hashtags: string[];
  seoKeywords: string[];
  authorName: string;
  readTimeMinutes: number;
  isFeatured: boolean;
  isPublished: boolean;
  publishedAt: string;
  createdAt: string;
  updatedAt: string;
}

let blogTableEnsured = false;

export async function ensureBlogTable() {
  if (blogTableEnsured) return;
  await prisma.$executeRaw`
    CREATE TABLE IF NOT EXISTS "blog_posts" (
      "id" TEXT PRIMARY KEY,
      "slug" TEXT UNIQUE NOT NULL,
      "title" TEXT NOT NULL,
      "excerpt" TEXT NOT NULL,
      "content_html" TEXT NOT NULL,
      "cover_image" TEXT,
      "category" TEXT NOT NULL DEFAULT 'Trading Psychology',
      "tags_json" TEXT NOT NULL DEFAULT '[]',
      "hashtags_json" TEXT NOT NULL DEFAULT '[]',
      "seo_keywords_json" TEXT NOT NULL DEFAULT '[]',
      "author_name" TEXT NOT NULL DEFAULT 'Vipul Pangeni',
      "read_time_minutes" INTEGER NOT NULL DEFAULT 4,
      "is_featured" BOOLEAN NOT NULL DEFAULT false,
      "is_published" BOOLEAN NOT NULL DEFAULT true,
      "published_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;
  blogTableEnsured = true;
}

function parseJsonArray(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw.map((v) => String(v).trim()).filter(Boolean);
  if (typeof raw !== "string" || !raw.trim()) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map((v) => String(v).trim()).filter(Boolean) : [];
  } catch {
    return [];
  }
}

export function slugifyBlogTitle(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 90) || `post-${Date.now()}`;
}

export function estimateReadTimeMinutes(html: string): number {
  const plain = html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  const words = plain ? plain.split(" ").length : 0;
  return Math.max(1, Math.ceil(words / 200));
}

function mapBlogRow(row: any): BlogPostRecord {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    contentHtml: row.content_html,
    coverImage: row.cover_image || null,
    category: row.category || "Trading Psychology",
    tags: parseJsonArray(row.tags_json),
    hashtags: parseJsonArray(row.hashtags_json),
    seoKeywords: parseJsonArray(row.seo_keywords_json),
    authorName:
      !row.author_name || row.author_name === "Tradinglekha Editorial"
        ? "Vipul Pangeni"
        : row.author_name,
    readTimeMinutes: Number(row.read_time_minutes) || 4,
    isFeatured: Boolean(row.is_featured),
    isPublished: Boolean(row.is_published),
    publishedAt: row.published_at ? new Date(row.published_at).toISOString() : new Date().toISOString(),
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString(),
  };
}

export async function listPublishedBlogPosts(): Promise<BlogPostRecord[]> {
  await ensureBlogTable();
  const rows = await prisma.$queryRaw<any[]>`
    SELECT * FROM "blog_posts"
    WHERE "is_published" = true
    ORDER BY "is_featured" DESC, "published_at" DESC, "created_at" DESC;
  `;
  return rows.map(mapBlogRow);
}

export async function listAllBlogPostsAdmin(): Promise<BlogPostRecord[]> {
  await ensureBlogTable();
  const rows = await prisma.$queryRaw<any[]>`
    SELECT * FROM "blog_posts"
    ORDER BY "created_at" DESC;
  `;
  return rows.map(mapBlogRow);
}

export async function getPublishedBlogPostBySlug(slug: string): Promise<BlogPostRecord | null> {
  await ensureBlogTable();
  const rows = await prisma.$queryRaw<any[]>`
    SELECT * FROM "blog_posts"
    WHERE "slug" = ${slug} AND "is_published" = true
    LIMIT 1;
  `;
  return rows[0] ? mapBlogRow(rows[0]) : null;
}
