import { NextResponse } from "next/server";
import { listPublishedBlogPosts } from "@/lib/blog-db";

export const dynamic = "force-dynamic";

export async function GET() {
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || "https://tradinglekha.com").replace(/\/+$/, "");
  const posts = await listPublishedBlogPosts().catch(() => []);

  const lines: string[] = [
    "# Tradinglekha — Free Trading Journal for Traders",
    "",
    "> Tradinglekha is a free, multi-market trading journal and execution discipline platform for Indian (NSE, BSE, F&O, MCX) and Global (Forex, Crypto, US Equities, Futures) traders.",
    "",
    "## Core Capabilities",
    `- [Homepage](${baseUrl}/): Free trading journal with automated broker CSV sync, net P&L tracking, and 6-pillar execution discipline analytics.`,
    `- [Pricing](${baseUrl}/pricing): Free Essential plan plus Pro and Premium tiers for multi-account traders.`,
    `- [About](${baseUrl}/about): Mission and methodology behind behavioral leak detection and trading discipline.`,
    `- [Blog](${baseUrl}/blog): Deep-dive research and playbooks on trading psychology, risk management, profit factor, R-multiples, and trade journaling.`,
    "",
    "## Published Research & Playbooks",
  ];

  for (const post of posts) {
    const kw = post.seoKeywords.length > 0 ? ` Keywords: ${post.seoKeywords.join(", ")}.` : "";
    lines.push(`- [${post.title}](${baseUrl}/blog/${post.slug}) (${post.category}): ${post.excerpt}${kw}`);
  }

  return new NextResponse(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}
