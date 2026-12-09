import { NextRequest, NextResponse } from "next/server";
import { getPublishedBlogPostBySlug, listPublishedBlogPosts } from "@/lib/blog-db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const slug = req.nextUrl.searchParams.get("slug")?.trim();
    if (slug) {
      const post = await getPublishedBlogPostBySlug(slug);
      if (!post) {
        return NextResponse.json({ error: "Blog post not found" }, { status: 404 });
      }
      return NextResponse.json({ success: true, post });
    }

    const posts = await listPublishedBlogPosts();
    return NextResponse.json(
      { success: true, posts },
      { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } }
    );
  } catch (error: any) {
    console.error("Public Blog GET Error:", error);
    return NextResponse.json({ error: error?.message || "Failed to load blog posts" }, { status: 500 });
  }
}
