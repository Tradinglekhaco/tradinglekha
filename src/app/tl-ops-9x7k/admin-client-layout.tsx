'use client';

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  History,
  Users,
  Flag,
  ArrowLeft,
  Receipt,
  Trophy,
  Menu,
  X,
  ShieldCheck,
  MessageSquareQuote,
  LogOut,
  ChevronRight,
  Bell,
  Inbox,
  IdCard,
  Tag,
  Sparkles,
  Globe,
  DollarSign,
  FileText,
} from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { LogoLink } from "@/components/logo";
import { performLogout } from "@/lib/auth-client";

export function AdminClientLayout({
  children,
  user,
}: Readonly<{
  children: React.ReactNode;
  user: any;
}>) {
  const pathname = usePathname();
  const router = useRouter();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const isModerator = String(user?.role || "").toLowerCase() === "moderator";
  const moderatorAllowedPaths: string[] =
    Array.isArray(user?.allowedPages) && user.allowedPages.length > 0
      ? user.allowedPages
      : ["/tl-ops-9x7k/collage", "/tl-ops-9x7k/promo-codes"];

  const isPathAllowedForModerator = (targetPath: string) =>
    moderatorAllowedPaths.some((allowed) =>
      allowed === "/tl-ops-9x7k"
        ? targetPath === "/tl-ops-9x7k"
        : targetPath === allowed || targetPath.startsWith(`${allowed}/`)
    );

  useEffect(() => {
    if (isModerator && pathname && !isPathAllowedForModerator(pathname)) {
      router.replace(moderatorAllowedPaths[0] || "/tl-ops-9x7k/collage");
    }
  }, [isModerator, pathname, router, moderatorAllowedPaths]);

  const allNavSections = [
    {
      title: "Command Center",
      items: [
        { href: "/tl-ops-9x7k", icon: <LayoutDashboard size={16} />, label: "Overview" },
        { href: "/tl-ops-9x7k/activity", icon: <History size={16} />, label: "History & Activity" },
      ],
    },
    {
      title: "Operations",
      items: [
        { href: "/tl-ops-9x7k/access", icon: <ShieldCheck size={16} />, label: "Access & Moderators" },
        { href: "/tl-ops-9x7k/users", icon: <Users size={16} />, label: "Users & Access" },
        { href: "/tl-ops-9x7k/promoter", icon: <IdCard size={16} />, label: "Promoter ID Cards" },
        { href: "/tl-ops-9x7k/promo-codes", icon: <Tag size={16} />, label: "Promo Codes" },
        { href: "/tl-ops-9x7k/pricing", icon: <DollarSign size={16} />, label: "Pricing & Plans" },
        { href: "/tl-ops-9x7k/subscriptions", icon: <Receipt size={16} />, label: "Subscriptions & Billing" },
      ],
    },
    {
      title: "Moderation & Content",
      items: [
        { href: "/tl-ops-9x7k/feedback", icon: <Inbox size={16} />, label: "Suggestions & Reports" },
        { href: "/tl-ops-9x7k/leaderboard", icon: <Trophy size={16} />, label: "Leaderboard & Scoring" },
        { href: "/tl-ops-9x7k/blog", icon: <FileText size={16} />, label: "Blog Studio" },
        { href: "/tl-ops-9x7k/testimonials", icon: <MessageSquareQuote size={16} />, label: "Testimonials" },
        { href: "/tl-ops-9x7k/collage", icon: <Sparkles size={16} />, label: "Landing Collage" },
        { href: "/tl-ops-9x7k/socials", icon: <Globe size={16} />, label: "Footer Socials" },
        { href: "/tl-ops-9x7k/notifications", icon: <Bell size={16} />, label: "Push Notifications" },
      ],
    },
  ];

  const navSections = isModerator
    ? allNavSections
        .map((section) => ({
          ...section,
          items: section.items.filter(
            (item) =>
              item.href !== "/tl-ops-9x7k/access" &&
              isPathAllowedForModerator(item.href)
          ),
        }))
        .filter((section) => section.items.length > 0)
    : allNavSections;

  const currentTitle =
    pathname === "/tl-ops-9x7k"
      ? "Overview"
      : pathname
          .replace("/tl-ops-9x7k/", "")
          .split("/")
          .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
          .join(" / ");

  return (
    <div className="bg-background text-foreground min-h-screen md:h-[100dvh] w-full font-sans transition-colors duration-200 flex flex-col md:flex-row md:overflow-hidden">
      {/* Mobile Header Bar */}
      <div className="md:hidden flex items-center justify-between px-4 h-16 border-b border-border bg-card/90 backdrop-blur-xl sticky top-0 z-30">
        <div className="flex items-center gap-2">
          <div className="w-36">
            <LogoLink />
          </div>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 uppercase tracking-wider">
            {isModerator ? "Moderator" : "Admin"}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="p-2 text-muted-foreground hover:text-foreground rounded-xl hover:bg-secondary transition-colors"
            aria-label="Toggle admin menu"
          >
            {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Sidebar */}
      <aside
        className={`fixed md:sticky top-0 left-0 bottom-0 z-40 w-64 h-[100dvh] flex-col border-r border-border/70 bg-card/80 backdrop-blur-xl transition-transform duration-300 overflow-hidden ${
          isMobileMenuOpen ? "flex translate-x-0" : "hidden md:flex"
        }`}
      >
        {/* Brand & Badge */}
        <div className="h-16 px-5 border-b border-border/60 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <div className="w-36 shrink-0">
              <LogoLink />
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/25 tracking-wider uppercase shrink-0">
              Admin
            </span>
          </div>
          <button
            onClick={() => setIsMobileMenuOpen(false)}
            className="md:hidden text-muted-foreground p-1"
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation Sections */}
        <nav
          data-lenis-prevent
          className="flex-1 min-h-0 px-3 py-4 space-y-5 overflow-y-auto overscroll-contain custom-scrollbar"
        >
          {navSections.map((section) => (
            <div key={section.title} className="space-y-1">
              <div className="px-3 text-[10px] font-bold uppercase tracking-wider text-muted-foreground/70 mb-1.5">
                {section.title}
              </div>
              {section.items.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                      active
                        ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 border border-transparent"
                        : "text-muted-foreground hover:text-foreground hover:bg-secondary/80 border border-transparent"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <span>{item.icon}</span>
                      <span>{item.label}</span>
                    </span>
                    {active && <ChevronRight size={13} className="opacity-75" />}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Footer Actions */}
        <div className="p-3 border-t border-border/60 space-y-1.5 shrink-0">
          <Link
            href="/dashboard"
            className="flex items-center justify-between px-3 py-2.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-secondary/80 rounded-xl transition-colors"
          >
            <span className="flex items-center gap-2">
              <ArrowLeft size={14} />
              Back to Trader App
            </span>
          </Link>
          <button
            type="button"
            onClick={async () => {
              await fetch("/api/ops-auth/logout", { method: "POST" }).catch(() => {});
              await performLogout("/tl-ops-9x7k");
            }}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-muted-foreground hover:text-red-500 hover:bg-red-500/10 rounded-xl transition-colors cursor-pointer"
          >
            <LogOut size={14} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0 md:h-[100dvh]">
        <header className="hidden md:flex h-16 shrink-0 items-center justify-between px-8 border-b border-border/60 bg-card/60 backdrop-blur-xl sticky top-0 z-20">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="font-semibold text-foreground">
              {isModerator ? "Trading Lekha Moderator" : "Trading Lekha Admin"}
            </span>
            <span>/</span>
            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">{currentTitle}</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-secondary/70 border border-border/60 text-xs">
              <ShieldCheck size={14} className="text-emerald-500" />
              <span className="font-semibold text-foreground">{user?.name || user?.fullName || user?.loginId || user?.email || "Admin"}</span>
            </div>
            <ThemeToggle />
          </div>
        </header>

        <main
          data-lenis-prevent
          className="flex-1 min-h-0 md:overflow-y-auto p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
