"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, ChevronRight, ArrowRight } from "lucide-react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { AnimatedNavLinks } from "@/components/animated-nav";
import { PublicNavAuth } from "@/components/public-nav-auth";

const PUBLIC_NAV_LINKS = [
  { label: "Features", href: "/#features" },
  { label: "Community", href: "/#community" },
  { label: "Reviews", href: "/#reviews" },
  { label: "Pricing", href: "/pricing" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export function PublicNavbar({
  isLoggedIn,
}: {
  isLoggedIn?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [parallaxHidden, setParallaxHidden] = useState(false);

  useEffect(() => {
    setMounted(true);
    const onParallax = (e: Event) => {
      const detail = (e as CustomEvent<{ active?: boolean }>).detail;
      setParallaxHidden(Boolean(detail?.active));
    };
    window.addEventListener("tradinglekha:parallax-active", onParallax);
    return () => window.removeEventListener("tradinglekha:parallax-active", onParallax);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const handleMobileNavClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string
  ) => {
    const isHash = href.startsWith("/#") || href.startsWith("#");
    setMobileOpen(false);
    if (isHash) {
      const id = href.replace(/^\/?#/, "");
      if (pathname === "/") {
        const el = document.getElementById(id);
        if (el) {
          e.preventDefault();
          setTimeout(() => {
            el.scrollIntoView({ behavior: "smooth", block: "start" });
            window.history.replaceState(null, "", `/#${id}`);
          }, 120);
        }
      } else {
        e.preventDefault();
        try {
          sessionStorage.setItem("tradinglekha_scroll_target", id);
        } catch {}
        router.push("/");
      }
    }
  };

  return (
    <>
      <header
        className={`fixed top-3 sm:top-4 md:top-6 left-1/2 -translate-x-1/2 w-[94%] max-w-[1200px] z-50 rounded-full border border-black/5 dark:border-white/10 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-xl shadow-[0_8px_30px_rgb(0,0,0,0.06)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)] flex items-center justify-between px-4 sm:px-5 md:px-6 py-2 sm:py-2.5 md:py-3 transition-all duration-300 ${
          parallaxHidden
            ? "opacity-0 -translate-y-6 pointer-events-none"
            : "opacity-100 translate-y-0"
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            className="md:hidden w-9 h-9 -ml-1 rounded-full flex items-center justify-center text-foreground hover:bg-secondary/80 transition-colors cursor-pointer shrink-0"
          >
            <Menu size={18} />
          </button>

          <Link
            href="/"
            className="flex-shrink-0 transition-opacity hover:opacity-90 flex items-center overflow-hidden"
            title="Tradinglekha Home"
          >
            <Logo className="h-11 sm:h-12 md:h-14 w-auto -my-3.5 -ml-3 object-left object-contain" />
          </Link>
        </div>

        <AnimatedNavLinks links={PUBLIC_NAV_LINKS} />

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {pathname !== "/" && <ThemeToggle />}
          <PublicNavAuth />
        </div>
      </header>

      {/* Mobile Slide-Out Side Nav Drawer */}
      {mounted &&
        typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {mobileOpen && (
              <div
                role="dialog"
                aria-modal="true"
                aria-label="Site navigation"
                className="fixed inset-0 z-[9999] flex md:hidden"
              >
                {/* Light backdrop */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  onClick={() => setMobileOpen(false)}
                  className="fixed inset-0 bg-black/40 backdrop-blur-[2px]"
                />

                {/* Drawer Panel (Swipe left to close) */}
                <motion.aside
                  initial={{ x: "-100%" }}
                  animate={{ x: 0 }}
                  exit={{ x: "-100%" }}
                  transition={{ type: "spring", stiffness: 380, damping: 36 }}
                  drag="x"
                  dragConstraints={{ left: -280, right: 0 }}
                  dragElastic={{ left: 0.1, right: 0 }}
                  onDragEnd={(_, info) => {
                    if (info.offset.x < -70 || info.velocity.x < -300) {
                      setMobileOpen(false);
                    }
                  }}
                  className="relative z-10 w-[280px] max-w-[82vw] h-full bg-white dark:bg-[#0B0B0D] border-r border-zinc-200 dark:border-white/10 flex flex-col justify-between p-5 shadow-xl touch-pan-y"
                >
                  <div>
                    <div className="flex items-center justify-between pb-4 border-b border-zinc-200/80 dark:border-white/10">
                      <Link
                        href="/"
                        onClick={() => setMobileOpen(false)}
                        className="flex items-center overflow-hidden"
                      >
                        <Logo className="h-11 w-auto -my-3 -ml-3 object-left object-contain" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => setMobileOpen(false)}
                        aria-label="Close navigation menu"
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-colors cursor-pointer"
                      >
                        <X size={18} />
                      </button>
                    </div>

                    <nav className="mt-5 space-y-1">
                      {PUBLIC_NAV_LINKS.map((link) => {
                        const isActive = pathname === link.href;
                        return (
                          <Link
                            key={link.href}
                            href={link.href}
                            onClick={(e) => handleMobileNavClick(e, link.href)}
                            className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                              isActive
                                ? "bg-secondary text-foreground font-semibold"
                                : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
                            }`}
                          >
                            <span>{link.label}</span>
                            <ChevronRight size={14} className="opacity-50" />
                          </Link>
                        );
                      })}
                    </nav>
                  </div>

                  <div className="pt-4 border-t border-zinc-200/80 dark:border-white/10 space-y-2.5">
                    {isLoggedIn ? (
                      <Link
                        href="/dashboard"
                        onClick={() => setMobileOpen(false)}
                        className="w-full py-2.5 px-4 rounded-xl bg-foreground text-background text-xs font-semibold flex items-center justify-center gap-1.5"
                      >
                        <span>Open Dashboard</span>
                        <ArrowRight size={14} />
                      </Link>
                    ) : (
                      <>
                        <Link
                          href="/auth/signup"
                          onClick={() => setMobileOpen(false)}
                          className="w-full py-2.5 px-4 rounded-xl bg-foreground text-background text-xs font-semibold flex items-center justify-center gap-1.5"
                        >
                          <span>Start Free</span>
                          <ArrowRight size={14} />
                        </Link>
                        <Link
                          href="/auth/login"
                          onClick={() => setMobileOpen(false)}
                          className="w-full py-2.5 px-4 rounded-xl border border-border text-foreground text-xs font-semibold flex items-center justify-center"
                        >
                          Sign In
                        </Link>
                      </>
                    )}
                  </div>
                </motion.aside>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}
