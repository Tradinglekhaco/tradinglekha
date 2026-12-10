import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || "https://tradinglekha.com").replace(/\/+$/, "");

  const publicAllow = [
    "/",
    "/blog",
    "/blog/*",
    "/llms.txt",
    "/pricing",
    "/about",
    "/contact",
    "/privacy",
    "/terms",
    "/auth/login",
    "/auth/signup",
  ];
  const privateDisallow = ["/api/", "/dashboard/", "/tl-ops-9x7k/", "/onboarding/", "/checkout/"];

  return {
    rules: [
      {
        userAgent: "*",
        allow: publicAllow,
        disallow: privateDisallow,
      },
      {
        userAgent: ["Googlebot", "GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "PerplexityBot", "Google-Extended"],
        allow: publicAllow,
        disallow: privateDisallow,
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
