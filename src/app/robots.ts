import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || "https://tradinglekha.com").replace(/\/+$/, "");

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/blog", "/blog/*", "/pricing", "/about", "/contact", "/privacy", "/terms", "/auth/login", "/auth/signup"],
        disallow: ["/api/", "/dashboard/", "/tl-ops-9x7k/", "/onboarding/", "/checkout/"],
      },
      {
        userAgent: "Googlebot",
        allow: ["/", "/blog", "/blog/*", "/pricing", "/about", "/contact", "/privacy", "/terms", "/auth/login", "/auth/signup"],
        disallow: ["/api/", "/dashboard/", "/tl-ops-9x7k/", "/onboarding/", "/checkout/"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
