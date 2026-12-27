export const ASSIGNABLE_OPS_PAGES = [
  { path: "/tl-ops-9x7k", label: "Overview" },
  { path: "/tl-ops-9x7k/activity", label: "History & Activity" },
  { path: "/tl-ops-9x7k/users", label: "Users & Access" },
  { path: "/tl-ops-9x7k/promoter", label: "Promoter ID Cards" },
  { path: "/tl-ops-9x7k/promo-codes", label: "Promo Codes" },
  { path: "/tl-ops-9x7k/pricing", label: "Pricing & Plans" },
  { path: "/tl-ops-9x7k/subscriptions", label: "Subscriptions & Billing" },
  { path: "/tl-ops-9x7k/feedback", label: "Suggestions & Reports" },
  { path: "/tl-ops-9x7k/leaderboard", label: "Leaderboard & Scoring" },
  { path: "/tl-ops-9x7k/flagged", label: "Flagged Reviews" },
  { path: "/tl-ops-9x7k/blog", label: "Blog Studio" },
  { path: "/tl-ops-9x7k/testimonials", label: "Testimonials" },
  { path: "/tl-ops-9x7k/collage", label: "Landing Collage" },
  { path: "/tl-ops-9x7k/socials", label: "Footer Socials" },
  { path: "/tl-ops-9x7k/notifications", label: "Push Notifications" },
] as const;

export const DEFAULT_MODERATOR_PAGES = [
  "/tl-ops-9x7k/collage",
  "/tl-ops-9x7k/promo-codes",
];

const VALID_ASSIGNABLE_PATHS = new Set<string>(ASSIGNABLE_OPS_PAGES.map((p) => p.path));

export function sanitizeAllowedPages(pages: unknown): string[] {
  if (!Array.isArray(pages)) return [];
  const unique = new Set<string>();
  for (const item of pages) {
    const p = String(item || "").trim();
    if (p !== "/tl-ops-9x7k/access" && VALID_ASSIGNABLE_PATHS.has(p)) {
      unique.add(p);
    }
  }
  return Array.from(unique);
}
