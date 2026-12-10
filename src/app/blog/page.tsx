import type { Metadata } from "next";
import { PublicNavbar } from "@/components/public-navbar";
import { ShapeWaves } from "@/components/shape-waves";
import { listPublishedBlogPosts } from "@/lib/blog-db";
import { BlogIndexClient } from "./blog-client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Blog | Tradinglekha — Free Trading Journal for Traders",
  description:
    "Actionable playbooks on trading discipline, risk management, broker CSV analytics, and eliminating emotional leaks.",
  keywords: [
    "trading journal",
    "free trading journal",
    "trading psychology",
    "risk management",
    "profit factor",
    "revenge trading",
    "Indian stock market journal",
    "options trading journal",
    "Tradinglekha",
  ],
  alternates: {
    canonical: "https://tradinglekha.com/blog",
  },
  openGraph: {
    title: "Tradinglekha Blog | Insights & Trading Discipline Playbooks",
    description:
      "Actionable playbooks on trading discipline, risk management, and eliminating emotional leaks.",
    url: "https://tradinglekha.com/blog",
    type: "website",
  },
};

export default async function BlogPage() {
  const posts = await listPublishedBlogPosts().catch(() => []);
  const blogJsonLd = {
    "@context": "https://schema.org",
    "@type": "Blog",
    name: "Tradinglekha Blog",
    url: "https://tradinglekha.com/blog",
    description: "Deep-dive research on trading discipline, risk management, and trade journaling.",
    blogPost: posts.slice(0, 20).map((p) => ({
      "@type": "BlogPosting",
      headline: p.title,
      url: `https://tradinglekha.com/blog/${p.slug}`,
      datePublished: p.publishedAt,
      dateModified: p.updatedAt,
      description: p.excerpt,
    })),
  };

  return (
    <div className="min-h-screen bg-[#FDFCF8] dark:bg-[#09090B] selection:bg-emerald-500/30 font-sans text-foreground overflow-x-clip relative flex flex-col justify-between">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(blogJsonLd) }}
      />
      <PublicNavbar />

      <main className="pt-24 sm:pt-28 pb-16 flex-1">
        <BlogIndexClient posts={posts} />
      </main>

      <ShapeWaves />
    </div>
  );
}
