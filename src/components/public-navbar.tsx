"use client";

import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useLenis } from "lenis/react";
import { ChevronRight, ArrowRight } from "lucide-react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { AnimatedNavLinks } from "@/components/animated-nav";
import { PublicNavAuth } from "@/components/public-nav-auth";

const PUBLIC_NAV_LINKS = [
  { label: "Features", href: "/#features" },
  { label: "Brokers", href: "/#brokers" },
  { label: "Persona", href: "/#persona" },
  { label: "Reviews", href: "/#reviews" },
  { label: "Pricing", href: "/pricing" },
  { label: "Blog", href: "/blog" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

const MOBILE_NAV_LINKS = [
  { label: "Features", href: "/#features" },
  { label: "Persona", href: "/#persona" },
  { label: "Brokers", href: "/#brokers" },
  { label: "Reviews", href: "/#reviews" },
  { label: "Pricing", href: "/pricing" },
  { label: "Blog", href: "/blog" },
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
  const lenis = useLenis();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [parallaxHidden, setParallaxHidden] = useState(false);
  const [scrollHidden, setScrollHidden] = useState(false);
  const lastScrollYRef = useRef(0);

  useEffect(() => {
    setMounted(true);
    const onParallax = (e: Event) => {
      const detail = (e as CustomEvent<{ active?: boolean }>).detail;
      setParallaxHidden(Boolean(detail?.active));
    };
    window.addEventListener("tradinglekha:parallax-active", onParallax);

    lastScrollYRef.current = window.scrollY || 0;
    const onScroll = () => {
      const currentY = window.scrollY || 0;
      const prevY = lastScrollYRef.current;
      if (window.innerWidth >= 768) {
        setScrollHidden(false);
      } else if (currentY < 24 || currentY < prevY - 6) {
        setScrollHidden(false);
      } else if (currentY > 56 && currentY > prevY + 8) {
        setScrollHidden(true);
      }
      lastScrollYRef.current = currentY;
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      window.removeEventListener("tradinglekha:parallax-active", onParallax);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileOpen]);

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
            if (lenis) {
              lenis.scrollTo(el, { offset: -88, duration: 0.7 });
            } else {
              const top = el.getBoundingClientRect().top + window.scrollY - 88;
              window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
            }
            window.history.replaceState(null, "", `/#${id}`);
          }, 80);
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
        className={`fixed top-2 sm:top-3 md:top-6 left-0 right-0 md:left-1/2 md:right-auto md:-translate-x-1/2 w-full md:w-[94%] md:max-w-[1200px] z-50 md:rounded-full md:border md:border-black/5 md:dark:border-white/10 bg-transparent md:bg-white/85 md:dark:bg-zinc-950/85 md:backdrop-blur-xl shadow-none md:shadow-[0_8px_30px_rgb(0,0,0,0.06)] md:dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)] flex items-center justify-between px-4 sm:px-5 md:px-6 py-2.5 md:py-3 transition-all duration-300 ${
          parallaxHidden
            ? "opacity-0 -translate-y-6 pointer-events-none"
            : scrollHidden && !mobileOpen
            ? "opacity-0 -translate-y-full pointer-events-none md:opacity-100 md:translate-y-0 md:pointer-events-auto"
            : "opacity-100 translate-y-0"
        }`}
      >
        {/* Left: Brand Logo */}
        <Link
          href="/"
          className="flex-shrink-0 transition-opacity hover:opacity-90 flex items-center overflow-hidden"
          title="Tradinglekha Home"
        >
          <Logo className="h-14 sm:h-14 md:h-14 w-auto -my-3.5 -ml-3 object-left object-contain" />
        </Link>

        <AnimatedNavLinks links={PUBLIC_NAV_LINKS} />

        {/* Right: Theme (non-landing) + Account Pill (V v) + Mobile Hamburger / Close (≡ / X) */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {!(
            pathname === "/" ||
            pathname?.startsWith("/about") ||
            pathname?.startsWith("/contact") ||
            pathname?.startsWith("/pricing") ||
            pathname?.startsWith("/privacy") ||
            pathname?.startsWith("/terms")
          ) && <ThemeToggle />}
          <PublicNavAuth onMenuOpen={() => setMobileOpen(false)} />
          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
            className="md:hidden w-10 h-10 rounded-full flex items-center justify-center text-foreground bg-transparent hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <span className="relative w-5 h-3.5 flex flex-col justify-between items-center" aria-hidden="true">
              <motion.span
                animate={mobileOpen ? { rotate: 45, y: 6 } : { rotate: 0, y: 0 }}
                transition={{ type: "spring", stiffness: 320, damping: 26, mass: 0.7 }}
                className="block w-5 h-[1.75px] rounded-full bg-current origin-center"
              />
              <motion.span
                animate={mobileOpen ? { opacity: 0, scaleX: 0 } : { opacity: 1, scaleX: 1 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                className="block w-5 h-[1.75px] rounded-full bg-current origin-center"
              />
              <motion.span
                animate={mobileOpen ? { rotate: -45, y: -6 } : { rotate: 0, y: 0 }}
                transition={{ type: "spring", stiffness: 320, damping: 26, mass: 0.7 }}
                className="block w-5 h-[1.75px] rounded-full bg-current origin-center"
              />
            </span>
          </motion.button>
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
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  onClick={() => setMobileOpen(false)}
                  className="fixed inset-0 bg-black/35 dark:bg-black/55 backdrop-blur-md"
                />

                <motion.div
                  initial={{ opacity: 0, y: -16, scale: 0.96, filter: "blur(6px)" }}
                  animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -12, scale: 0.97, filter: "blur(4px)" }}
                  transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                  className="fixed top-[4.25rem] left-3 right-3 z-50 rounded-2xl border border-zinc-200/80 dark:border-white/10 bg-white/95 dark:bg-[#0B0B0D]/95 backdrop-blur-2xl shadow-2xl p-4"
                >
                  <nav className="space-y-1">
                    {MOBILE_NAV_LINKS.map((link, idx) => {
                      const isActive = pathname === link.href;
                      return (
                        <motion.div
                          key={link.href}
                          initial={{ opacity: 0, x: -8 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{
                            delay: 0.04 + idx * 0.035,
                            duration: 0.26,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                        >
                          <Link
                            href={link.href}
                            onClick={(e) => handleMobileNavClick(e, link.href)}
                            className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                              isActive
                                ? "bg-zinc-100 dark:bg-white/10 text-foreground font-semibold"
                                : "text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-white/5"
                            }`}
                          >
                            <span>{link.label}</span>
                            <ChevronRight size={14} className="opacity-40" />
                          </Link>
                        </motion.div>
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
