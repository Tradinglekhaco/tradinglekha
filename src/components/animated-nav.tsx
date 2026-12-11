"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useLenis } from "lenis/react";

export interface NavLinkItem {
  label: string;
  href: string;
  external?: boolean;
}

const DEFAULT_LINKS: NavLinkItem[] = [
  { label: "Features", href: "/#features" },
  { label: "Brokers", href: "/#brokers" },
  { label: "Persona", href: "/#persona" },
  { label: "Reviews", href: "/#reviews" },
  { label: "Pricing", href: "/pricing" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export function AnimatedNavLinks({
  links = DEFAULT_LINKS,
  className = "",
}: {
  links?: NavLinkItem[];
  className?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const lenis = useLenis();
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  return (
    <nav
      className={`hidden xl:flex items-center gap-1 relative ${className}`}
      onMouseLeave={() => setHoveredIndex(null)}
      aria-label="Desktop Primary Navigation"
    >
      {links.map((link, idx) => {
        const isHovered = hoveredIndex === idx;
        const isExactPage = pathname === link.href;
        const isHash = link.href.startsWith("/#") || link.href.startsWith("#");

        return (
          <Link
            key={link.href + link.label}
            href={link.href}
            onClick={(e) => {
              if (isHash) {
                const id = link.href.replace(/^\/?#/, "");
                if (pathname === "/") {
                  const el = document.getElementById(id);
                  if (el) {
                    e.preventDefault();
                    if (lenis) {
                      lenis.scrollTo(el, { offset: -96, duration: 0.7 });
                    } else {
                      const top = el.getBoundingClientRect().top + window.scrollY - 96;
                      window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
                    }
                    window.history.replaceState(null, "", `/#${id}`);
                  }
                } else {
                  e.preventDefault();
                  try {
                    sessionStorage.setItem("tradinglekha_scroll_target", id);
                  } catch {}
                  router.push("/");
                }
              }
            }}
            onMouseEnter={() => setHoveredIndex(idx)}
            className="relative px-3.5 py-1.5 text-xs lg:text-sm font-semibold rounded-full select-none group transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            {/* Sliding Framer Motion Hover Pill */}
            {isHovered && (
              <motion.span
                layoutId="nav-hover-pill"
                className="absolute inset-0 rounded-full bg-zinc-200/80 dark:bg-zinc-800/90 border border-black/5 dark:border-white/10 shadow-xs z-0 pointer-events-none"
                transition={{
                  type: "spring",
                  stiffness: 420,
                  damping: 30,
                }}
              />
            )}

            {/* Kinetic Dual-Layer Rolling Text */}
            <span className="relative z-10 block overflow-hidden h-[20px] leading-[20px]">
              {/* Primary Layer */}
              <span
                className={`block transition-transform duration-200 ease-out group-hover:-translate-y-[20px] ${
                  isExactPage
                    ? "text-foreground font-bold"
                    : "text-zinc-600 dark:text-zinc-400 group-hover:text-foreground"
                }`}
              >
                {link.label}
              </span>

              {/* Secondary Layer (rolls in from bottom on hover) */}
              <span className="block absolute top-full left-0 transition-transform duration-200 ease-out group-hover:-translate-y-[20px] text-emerald-600 dark:text-emerald-400 font-bold whitespace-nowrap">
                {link.label}
              </span>
            </span>

            {/* Active Page Indicator Underline/Dot */}
            {isExactPage && !isHovered && (
              <motion.span
                layoutId="nav-active-dot"
                className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-emerald-500"
                transition={{ type: "spring", stiffness: 350, damping: 25 }}
              />
            )}
          </Link>
        );
      })}
    </nav>
  );
}
