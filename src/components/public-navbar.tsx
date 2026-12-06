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
        className={`fixed top-3 sm:top-4 md:top-6 left-1/2 -translate-x-1/2 w-[94%] max-w-[1200px] z-50 rounded-full border border-black/5 dark:border-white/10 bg-white/85 dark:bg-zinc-950/85 backdrop-blur-xl shadow-[0_8px_30px_rgb(0,0,0,0.06)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)] flex items-center justify-between px-4 sm:px-5 md:px-6 py-2 sm:py-2.5 md:py-3 transition-all duration-300 ${
          parallaxHidden
            ? "opacity-0 -translate-y-6 pointer-events-none"
            : "opacity-100 translate-y-0"
        }`}
      >
        {/* Left: Brand Logo */}
        <Link
          href="/"
          className="flex-shrink-0 transition-opacity hover:opacity-90 flex items-center overflow-hidden"
          title="Tradinglekha Home"
        >
          <Logo className="h-11 sm:h-12 md:h-14 w-auto -my-3.5 -ml-3 object-left object-contain" />
        </Link>

        <AnimatedNavLinks links={PUBLIC_NAV_LINKS} />

        {/* Right: Theme (non-landing) + Account Pill (V v) + Mobile Hamburger / Close (≡ / X) */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {pathname !== "/" && <ThemeToggle />}
          <PublicNavAuth onMenuOpen={() => setMobileOpen(false)} />
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
            className="md:hidden w-9 h-9 rounded-full flex items-center justify-center text-foreground hover:bg-secondary/80 transition-colors cursor-pointer shrink-0"
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </header>

      {/* Mobile Top-Down Dropdown Navigation Menu */}
      {mounted &&
        typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {mobileOpen && (
              <div
                role="dialog"
                aria-modal="true"
                aria-label="Site navigation"
                className="fixed inset-0 z-40 md:hidden"
              >
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.16 }}
                  onClick={() => setMobileOpen(false)}
                  className="fixed inset-0 bg-black/25 backdrop-blur-[1px]"
                />

                <motion.div
                  initial={{ opacity: 0, y: -12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="fixed top-[4.5rem] left-3 right-3 z-50 rounded-2xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#0B0B0D] shadow-xl p-4"
                >
                  <nav className="space-y-1">
                    {PUBLIC_NAV_LINKS.map((link) => {
                      const isActive = pathname === link.href;
                      return (
                        <Link
                          key={link.href}
                          href={link.href}
                          onClick={(e) => handleMobileNavClick(e, link.href)}
                          className={`block px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                            isActive
                              ? "bg-zinc-100 dark:bg-white/10 text-foreground font-semibold"
                              : "text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-white/5"
                          }`}
                        >
                          {link.label}
                        </Link>
                      );
                    })}
                  </nav>

                  <div className="mt-3 pt-3 border-t border-zinc-100 dark:border-white/10 flex items-center gap-2">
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
                          href="/auth/login"
                          onClick={() => setMobileOpen(false)}
                          className="flex-1 py-2.5 text-center rounded-xl border border-zinc-200 dark:border-white/15 text-xs font-semibold text-foreground hover:bg-zinc-50 transition-colors"
                        >
                          Log in
                        </Link>
                        <Link
                          href="/auth/signup"
                          onClick={() => setMobileOpen(false)}
                          className="flex-1 py-2.5 text-center rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-bold transition-colors"
                        >
                          Get Started
                        </Link>
                      </>
                    )}
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}
