"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";
import type { BlogPostRecord } from "@/lib/blog-db";

export function BlogIndexClient({ posts }: { posts: BlogPostRecord[] }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  const categories = useMemo(() => {
    const set = new Set<string>(["All"]);
    posts.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set);
  }, [posts]);

  const popularTags = useMemo(() => {
    const counts = new Map<string, number>();
    posts.forEach((p) => {
      p.tags.forEach((t) => counts.set(t, (counts.get(t) || 0) + 1));
    });
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([tag]) => tag);
  }, [posts]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((post) => {
      if (selectedCategory !== "All" && post.category !== selectedCategory) return false;
      if (selectedTag && !post.tags.includes(selectedTag)) return false;
      if (!q) return true;
      return (
        post.title.toLowerCase().includes(q) ||
        post.excerpt.toLowerCase().includes(q) ||
        post.category.toLowerCase().includes(q) ||
        post.tags.some((t) => t.toLowerCase().includes(q)) ||
        post.hashtags.some((h) => h.toLowerCase().includes(q)) ||
        post.seoKeywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [posts, searchQuery, selectedCategory, selectedTag]);

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 space-y-5">
      {/* Compact Single-Row Filter & Search Bar */}
      <div className="rounded-2xl border border-border/80 bg-card/80 px-3.5 py-2.5 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer border ${
                selectedCategory === cat
                  ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 border-transparent"
                  : "bg-transparent text-muted-foreground border-border/70 hover:text-foreground hover:bg-secondary/60"
              }`}
            >
              {cat}
            </button>
          ))}
          {popularTags.slice(0, 5).map((tag) => {
            const active = selectedTag === tag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedTag(active ? null : tag)}
                className={`hidden xl:inline-flex px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                  active
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/40"
                    : "bg-secondary/40 text-muted-foreground border-border/60 hover:text-foreground"
                }`}
              >
                {tag}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-64 shrink-0">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search articles, tags..."
            className="w-full h-8 pl-8 pr-3 rounded-lg border border-border bg-background text-xs text-foreground placeholder:text-muted-foreground outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Empty State or 3-Column Editorial Grid */}
      {filteredPosts.length === 0 ? (
        <div className="rounded-2xl border border-border/80 bg-card/70 p-10 text-center space-y-2">
          <h2 className="text-lg font-bold text-foreground">
            {posts.length === 0 ? "No articles published yet" : "No matching articles found"}
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto">
            {posts.length === 0
              ? "Articles published from Admin Blog Studio will appear here in a 3-column grid."
              : "Try clearing your search or selecting a different category."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredPosts.map((post) => (
            <Link
              key={post.id}
              href={`/blog/${post.slug}`}
              className="group rounded-2xl border border-border/80 bg-card overflow-hidden flex flex-col justify-between hover:border-foreground/30 hover:shadow-md transition-all"
            >
              <div>
                {/* Front Card Image */}
                <div className="relative aspect-[16/9] bg-secondary/40 overflow-hidden border-b border-border/60">
                  {post.coverImage ? (
                    <img
                      src={post.coverImage}
                      alt={post.title}
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-zinc-100 dark:bg-zinc-900">
                      <span className="text-xl font-black tracking-tighter text-zinc-400 dark:text-zinc-600 select-none">
                        TL
                      </span>
                    </div>
                  )}
                  {post.isFeatured && (
                    <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-zinc-950/85 text-white text-[10px] font-mono font-semibold uppercase tracking-wider">
                      Featured
                    </span>
                  )}
                </div>

                {/* Card Body */}
                <div className="p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400 truncate">
                      {post.category}
                    </span>
                    <span className="text-muted-foreground font-mono shrink-0">
                      {post.readTimeMinutes} min read
                    </span>
                  </div>

                  <h2 className="text-base font-bold tracking-tight text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors leading-snug line-clamp-2">
                    {post.title}
                  </h2>

                  <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
                    {post.excerpt}
                  </p>

                  {post.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {post.tags.slice(0, 3).map((t) => (
                        <span
                          key={t}
                          className="px-2 py-0.5 rounded-md bg-secondary/70 text-[10px] font-medium text-foreground/80 border border-border/60"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="px-4 py-2.5 border-t border-border/50 flex items-center justify-between text-[11px]">
                <span className="text-muted-foreground">
                  {new Date(post.publishedAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                  Read <ArrowRight size={12} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
