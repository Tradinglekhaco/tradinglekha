"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import type { BlogPostRecord } from "@/lib/blog-db";

function formatPublishDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function BlogIndexClient({ posts }: { posts: BlogPostRecord[] }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  const categories = useMemo(() => {
    const set = new Set<string>(["All"]);
    posts.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set);
  }, [posts]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((post) => {
      if (selectedCategory !== "All" && post.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        post.title.toLowerCase().includes(q) ||
        post.excerpt.toLowerCase().includes(q) ||
        post.category.toLowerCase().includes(q) ||
        post.authorName.toLowerCase().includes(q) ||
        post.tags.some((t) => t.toLowerCase().includes(q)) ||
        post.hashtags.some((h) => h.toLowerCase().includes(q)) ||
        post.seoKeywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [posts, searchQuery, selectedCategory]);

  // Admin-featured post goes to hero; otherwise newest post goes there automatically
  const heroPost = useMemo(() => {
    if (filteredPosts.length === 0) return null;
    if (!searchQuery.trim() && selectedCategory === "All") {
      return filteredPosts.find((p) => p.isFeatured) || filteredPosts[0];
    }
    return filteredPosts[0];
  }, [filteredPosts, searchQuery, selectedCategory]);

  const gridPosts = useMemo(() => {
    if (!heroPost) return [];
    return filteredPosts.filter((p) => p.id !== heroPost.id);
  }, [filteredPosts, heroPost]);

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 space-y-5">
      {/* Compact Header + Category Filter + Search */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
            Latest Insights
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {categories.length > 1 && (
            <div className="flex flex-wrap items-center gap-1">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer border ${
                    selectedCategory === cat
                      ? "bg-foreground text-background border-transparent"
                      : "bg-card text-muted-foreground border-border hover:text-foreground"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}

          <div className="relative w-full sm:w-56">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search articles..."
              className="w-full h-8 pl-8 pr-3 rounded-full border border-border bg-card text-xs text-foreground placeholder:text-muted-foreground outline-none focus:border-emerald-500"
            />
          </div>
        </div>
      </div>

      {!heroPost ? (
        <div className="rounded-2xl border border-border/80 bg-card p-12 text-center space-y-2 shadow-xs">
          <h2 className="text-lg font-semibold text-foreground">
            {posts.length === 0 ? "No articles published yet" : "No matching articles found"}
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto">
            {posts.length === 0
              ? "Articles published from Admin Blog Studio will appear here."
              : "Try clearing your search or selecting a different category."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Featured / Latest Bigger Hero Card */}
          <Link
            href={`/blog/${heroPost.slug}`}
            className="group grid grid-cols-1 md:grid-cols-12 rounded-2xl border border-border/80 bg-card overflow-hidden shadow-xs hover:shadow-md hover:border-foreground/25 transition-all"
          >
            <div className="md:col-span-6 relative bg-secondary/40 h-56 sm:h-72 md:h-[320px] overflow-hidden">
              {heroPost.coverImage ? (
                <img
                  src={heroPost.coverImage}
                  alt={heroPost.title}
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-zinc-100 dark:bg-zinc-900">
                  <span className="text-3xl font-black tracking-tighter text-zinc-300 dark:text-zinc-700 select-none">
                    TL
                  </span>
                </div>
              )}
            </div>

            <div className="md:col-span-6 p-6 sm:p-8 lg:p-10 flex flex-col justify-center gap-4 bg-card">
              <span className="text-[11px] font-mono font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                {heroPost.category}
              </span>

              <h2 className="text-xl sm:text-2xl lg:text-[28px] font-semibold tracking-tight text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors leading-[1.22] line-clamp-4">
                {heroPost.title}
              </h2>

              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed line-clamp-2">
                {heroPost.excerpt}
              </p>

              <div className="text-xs text-muted-foreground font-medium pt-1">
                {heroPost.authorName} &bull; {formatPublishDate(heroPost.publishedAt)}
              </div>
            </div>
          </Link>

          {/* 3-Column Horizontal Split Cards Below */}
          {gridPosts.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {gridPosts.map((post) => (
                <Link
                  key={post.id}
                  href={`/blog/${post.slug}`}
                  className="group grid grid-cols-12 rounded-xl border border-border/80 bg-card overflow-hidden shadow-xs hover:shadow-md hover:border-foreground/25 transition-all h-32 sm:h-36"
                >
                  <div className="col-span-5 relative bg-secondary/40 h-full overflow-hidden">
                    {post.coverImage ? (
                      <img
                        src={post.coverImage}
                        alt={post.title}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-zinc-100 dark:bg-zinc-900">
                        <span className="text-base font-black tracking-tighter text-zinc-400 dark:text-zinc-600 select-none">
                          TL
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="col-span-7 p-3.5 flex flex-col justify-between min-w-0 bg-card">
                    <div className="space-y-1">
                      <div className="text-[10px] font-mono font-semibold uppercase tracking-[0.1em] text-muted-foreground truncate">
                        {post.category}
                      </div>
                      <h3 className="text-xs sm:text-[13px] font-semibold text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors leading-snug line-clamp-3">
                        {post.title}
                      </h3>
                    </div>

                    <div className="text-[10px] sm:text-[11px] text-muted-foreground truncate">
                      {post.authorName} &bull; {formatPublishDate(post.publishedAt)}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
