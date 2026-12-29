import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Clock, Hash, Tag, Calendar } from "lucide-react";
import { PublicNavbar } from "@/components/public-navbar";
import { ShapeWaves } from "@/components/shape-waves";
import { getPublishedBlogPostBySlug } from "@/lib/blog-db";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublishedBlogPostBySlug(slug).catch(() => null);
  if (!post) {
    return {
      title: "Article Not Found | Tradinglekha Blog",
    };
  }

  return {
    title: `${post.title} | Tradinglekha Blog`,
    description: post.excerpt,
    authors: [{ name: post.authorName }],
    category: post.category,
    keywords: [
      ...post.seoKeywords,
      ...post.tags,
      post.authorName,
      "Tradinglekha",
      "Free Trading Journal for Traders",
      "trading journal",
      "trade tracker",
      "trading discipline",
    ],
    alternates: {
      canonical: `https://tradinglekha.com/blog/${post.slug}`,
    },
    openGraph: {
      title: post.title,
      description: post.excerpt,
      type: "article",
      url: `https://tradinglekha.com/blog/${post.slug}`,
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      authors: [post.authorName],
      tags: [...post.tags, ...post.seoKeywords],
      images: post.coverImage
        ? [{ url: post.coverImage, alt: post.title }]
        : [{ url: "/images/og-image.png", width: 1024, height: 577, alt: post.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.excerpt,
      images: [post.coverImage || "/images/og-image.png"],
    },
  };
}

export default async function BlogArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getPublishedBlogPostBySlug(slug).catch(() => null);
  if (!post) {
    notFound();
  }

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.excerpt,
    image: post.coverImage || "https://tradinglekha.com/images/og-image.png",
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    author: {
      "@type": "Person",
      name: post.authorName,
    },
    publisher: {
      "@type": "Organization",
      name: "Tradinglekha",
      url: "https://tradinglekha.com",
      logo: {
        "@type": "ImageObject",
        url: "https://tradinglekha.com/icon.png",
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `https://tradinglekha.com/blog/${post.slug}`,
    },
    articleSection: post.category,
    keywords: [...post.seoKeywords, ...post.tags, post.authorName].join(", "),
  };

  return (
    <div className="min-h-screen bg-[#FDFCF8] dark:bg-[#09090B] selection:bg-emerald-500/30 font-sans text-foreground overflow-x-clip relative flex flex-col justify-between">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />
      <PublicNavbar />

      <main className="pt-28 sm:pt-32 pb-20 flex-1">
        <article className="w-full max-w-3xl mx-auto px-4 sm:px-6 space-y-8">
          <Link
            href="/blog"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft size={14} />
            Back to all articles
          </Link>

          <header className="space-y-4">
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <span className="px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-semibold">
                {post.category}
              </span>
              <span className="text-muted-foreground flex items-center gap-1 font-mono text-[11px]">
                <Clock size={12} />
                {post.readTimeMinutes} min read
              </span>
              <span className="text-muted-foreground flex items-center gap-1 text-[11px]">
                <Calendar size={12} />
                {new Date(post.publishedAt).toLocaleDateString("en-US", {
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })}
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-foreground leading-[1.12]">
              {post.title}
            </h1>

            <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
              {post.excerpt}
            </p>

            <div className="text-xs font-semibold text-foreground/80 pt-1">
              By {post.authorName}
            </div>
          </header>

          {post.coverImage && (
            <div className="rounded-2xl sm:rounded-3xl overflow-hidden border border-border/80 bg-card shadow-md">
              <img
                src={post.coverImage}
                alt={post.title}
                className="w-full h-auto object-cover"
              />
            </div>
          )}

          {/* Rich HTML Body */}
          <div
            className="prose prose-zinc dark:prose-invert max-w-none prose-headings:font-bold prose-headings:tracking-tight prose-a:text-emerald-600 dark:prose-a:text-emerald-400 prose-img:rounded-2xl prose-blockquote:border-emerald-500 leading-relaxed"
            dangerouslySetInnerHTML={{ __html: post.contentHtml }}
          />

          {/* Tags, Hashtags & Highlighted Keywords */}
          {(post.tags.length > 0 || post.hashtags.length > 0 || post.seoKeywords.length > 0) && (
            <div className="rounded-2xl border border-border/70 bg-card/70 p-4 sm:p-6 space-y-4 min-w-0 overflow-hidden">
              {post.tags.length > 0 && (
                <div className="space-y-1.5 min-w-0">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                    <Tag size={11} className="text-emerald-500 shrink-0" />
                    Topics &amp; Attributes
                  </span>
                  <div className="flex flex-wrap gap-1.5 max-w-full">
                    {post.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2.5 py-1 rounded-lg bg-secondary border border-border text-xs font-medium text-foreground max-w-full break-words [overflow-wrap:anywhere]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {post.hashtags.length > 0 && (
                <div className="space-y-1.5 min-w-0">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                    <Hash size={11} className="text-emerald-500 shrink-0" />
                    Hashtags
                  </span>
                  <div className="flex flex-wrap gap-x-2.5 gap-y-1.5 max-w-full">
                    {post.hashtags.map((tag) => (
                      <span
                        key={tag}
                        className="text-xs font-mono font-semibold text-emerald-600 dark:text-emerald-400 max-w-full break-all [overflow-wrap:anywhere]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Editorial CTA */}
          <div className="rounded-3xl border border-emerald-500/30 bg-emerald-500/5 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="space-y-1.5">
              <h2 className="text-lg sm:text-xl font-bold text-foreground">
                Ready to audit your own trading discipline?
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Start your Free Trading Journal for Traders to import broker CSVs and track your 6-pillar execution score.
              </p>
            </div>
            <Link
              href="/auth/signup"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shrink-0 transition-colors"
            >
              Get Started Free <ArrowRight size={14} />
            </Link>
          </div>
        </article>
      </main>

      <ShapeWaves />
    </div>
  );
}
