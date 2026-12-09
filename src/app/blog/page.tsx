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

      <main className="pt-28 sm:pt-32 pb-20 flex-1">
        <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 mb-10 text-center space-y-4">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-[11px] font-mono font-bold uppercase tracking-widest">
            Tradinglekha Editorial
          </span>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-foreground">
            Trading Discipline &amp;{" "}
            <span className="text-emerald-600 dark:text-emerald-400">Edge Insights</span>
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Deep dives into behavioral psychology, F&amp;O and forex risk sizing, playbook building, and
            turning raw trade logs into consistent execution.
          </p>
        </div>

        <BlogIndexClient posts={posts} />
      </main>

      <ShapeWaves />
    </div>
  );
}
