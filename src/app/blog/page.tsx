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

  return (
    <div className="min-h-screen bg-[#FDFCF8] dark:bg-[#09090B] selection:bg-emerald-500/30 font-sans text-foreground overflow-x-clip relative flex flex-col justify-between">
      <PublicNavbar />

      <main className="pt-20 sm:pt-24 pb-16 flex-1">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 mb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Trading Discipline &amp;{" "}
              <span className="text-emerald-600 dark:text-emerald-400">Edge Insights</span>
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              Playbooks on execution psychology, risk sizing, and turning trade logs into consistent performance.
            </p>
          </div>
        </div>

        <BlogIndexClient posts={posts} />
      </main>

      <ShapeWaves />
    </div>
  );
}
