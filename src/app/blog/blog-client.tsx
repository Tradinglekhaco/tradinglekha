"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Clock, Search, Sparkles, Tag, Hash, BookOpen } from "lucide-react";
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
      .slice(0, 10)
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

  const featuredPost = useMemo(() => {
    if (searchQuery.trim() || selectedCategory !== "All" || selectedTag) return null;
    return filteredPosts.find((p) => p.isFeatured) || filteredPosts[0] || null;
  }, [filteredPosts, searchQuery, selectedCategory, selectedTag]);

  const gridPosts = useMemo(() => {
    if (!featuredPost) return filteredPosts;
    return filteredPosts.filter((p) => p.id !== featuredPost.id);
  }, [filteredPosts, featuredPost]);

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
      {/* Search + Category + Tag Filter Controls */}
      <div className="rounded-2xl border border-border/70 bg-card/70 backdrop-blur-sm p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer border ${
                  selectedCategory === cat
                    ? "bg-emerald-500 text-white border-emerald-500 shadow-xs"
                    : "bg-secondary/50 text-muted-foreground border-border/80 hover:text-foreground"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search articles, tags, #hashtags..."
              className="w-full h-9 pl-9 pr-3 rounded-full border border-border bg-background text-xs text-foreground placeholder:text-muted-foreground outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        {popularTags.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-border/50">
            <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground flex items-center gap-1 mr-1">
              <Tag size={11} className="text-emerald-500" />
              Popular Topics:
            </span>
            {popularTags.map((tag) => {
              const active = selectedTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedTag(active ? null : tag)}
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border transition-colors cursor-pointer ${
                    active
                      ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/40"
                      : "bg-background text-muted-foreground border-border/80 hover:text-foreground"
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Empty State */}
      {filteredPosts.length === 0 ? (
        <div className="rounded-3xl border border-border/70 bg-card/70 p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto">
            <BookOpen size={22} />
          </div>
          <h2 className="text-xl font-bold text-foreground">
            {posts.length === 0 ? "Insights & Playbooks Coming Soon" : "No matching articles found"}
          </h2>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            {posts.length === 0
              ? "We are preparing deep-dive guides on trading psychology, execution discipline, and risk management."
              : "Try clearing your search or selecting a different category."}
          </p>
        </div>
      ) : (
        <>
          {/* Featured Spotlight Card */}
          {featuredPost && (
            <Link
              href={`/blog/${featuredPost.slug}`}
              className="group grid grid-cols-1 lg:grid-cols-12 rounded-3xl border border-border/80 bg-card/80 overflow-hidden shadow-sm hover:border-emerald-500/40 transition-all"
            >
              <div className="lg:col-span-6 relative bg-secondary/40 min-h-[240px] sm:min-h-[300px] overflow-hidden">
                {featuredPost.coverImage ? (
                  <img
                    src={featuredPost.coverImage}
                    alt={featuredPost.title}
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-emerald-500/10 via-card to-secondary">
                    <Sparkles size={36} className="text-emerald-500/60" />
                  </div>
                )}
                <span className="absolute top-4 left-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-zinc-950/80 text-white text-[10px] font-mono font-bold uppercase tracking-wider backdrop-blur-md">
                  <Sparkles size={11} className="text-emerald-400" />
                  Featured
                </span>
              </div>

              <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-5">
                <div className="space-y-3.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-semibold">
                      {featuredPost.category}
                    </span>
                    <span className="text-muted-foreground flex items-center gap-1 font-mono text-[11px]">
                      <Clock size={12} />
                      {featuredPost.readTimeMinutes} min read
                    </span>
                    <span className="text-muted-foreground text-[11px]">
                      {new Date(featuredPost.publishedAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </span>
                  </div>

                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors leading-snug">
                    {featuredPost.title}
                  </h2>

                  <p className="text-sm sm:text-base text-muted-foreground leading-relaxed line-clamp-3">
                    {featuredPost.excerpt}
                  </p>

                  {(featuredPost.tags.length > 0 || featuredPost.hashtags.length > 0) && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {featuredPost.tags.slice(0, 4).map((t) => (
                        <span
                          key={t}
                          className="px-2 py-0.5 rounded-md bg-secondary text-[11px] font-medium text-foreground/90 border border-border/60"
                        >
                          {t}
                        </span>
                      ))}
                      {featuredPost.hashtags.slice(0, 3).map((h) => (
                        <span
                          key={h}
                          className="px-2 py-0.5 rounded-md text-[11px] font-mono text-emerald-600 dark:text-emerald-400"
                        >
                          {h}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-border/60 text-xs">
                  <span className="font-semibold text-foreground">{featuredPost.authorName}</span>
                  <span className="inline-flex items-center gap-1.5 font-bold text-emerald-600 dark:text-emerald-400 group-hover:gap-2.5 transition-all">
                    Read Article <ArrowRight size={14} />
                  </span>
                </div>
              </div>
            </Link>
          )}

          {/* Article Grid */}
          {gridPosts.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {gridPosts.map((post) => (
                <Link
                  key={post.id}
                  href={`/blog/${post.slug}`}
                  className="group rounded-2xl border border-border/80 bg-card/80 overflow-hidden flex flex-col justify-between hover:border-emerald-500/40 hover:-translate-y-0.5 transition-all shadow-xs"
                >
                  <div>
                    <div className="relative aspect-[16/9] bg-secondary/40 overflow-hidden border-b border-border/50">
                      {post.coverImage ? (
                        <img
                          src={post.coverImage}
                          alt={post.title}
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-emerald-500/10 via-card to-secondary">
                          <BookOpen size={28} className="text-emerald-500/50" />
                        </div>
                      )}
                    </div>

                    <div className="p-5 space-y-3">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-semibold truncate">
                          {post.category}
                        </span>
                        <span className="text-muted-foreground font-mono shrink-0 flex items-center gap-1">
                          <Clock size={11} />
                          {post.readTimeMinutes}m
                        </span>
                      </div>

                      <h3 className="text-lg font-bold tracking-tight text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors leading-snug line-clamp-2">
                        {post.title}
                      </h3>

                      <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed line-clamp-3">
                        {post.excerpt}
                      </p>

                      {(post.tags.length > 0 || post.hashtags.length > 0) && (
                        <div className="flex flex-wrap gap-1 pt-1">
                          {post.tags.slice(0, 3).map((t) => (
                            <span
                              key={t}
                              className="px-2 py-0.5 rounded-md bg-secondary text-[10px] font-medium text-foreground/80 border border-border/60"
                            >
                              {t}
                            </span>
                          ))}
                          {post.hashtags.slice(0, 2).map((h) => (
                            <span
                              key={h}
                              className="px-1.5 py-0.5 text-[10px] font-mono text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5"
                            >
                              <Hash size={9} />
                              {h.replace(/^#/, "")}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="px-5 py-3.5 border-t border-border/50 flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">
                      {new Date(post.publishedAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </span>
                    <span className="inline-flex items-center gap-1 font-bold text-emerald-600 dark:text-emerald-400 group-hover:gap-2 transition-all">
                      Read <ArrowRight size={13} />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
