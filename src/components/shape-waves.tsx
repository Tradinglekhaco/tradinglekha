"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Logo } from "@/components/logo";

const footerLinks = {
  Product: [
    { label: "Trade Journal", href: "/dashboard/journal" },
    { label: "Discipline Board", href: "/dashboard/discipline-board" },
    { label: "Analytics & Edge", href: "/dashboard/analytics" },
    { label: "Compare Plans", href: "/pricing#matrix" },
  ],
  Company: [
    { label: "About", href: "/about" },
    { label: "Pricing", href: "/pricing" },
    { label: "Community", href: "/#community" },
    { label: "Reviews", href: "/#reviews" },
    { label: "Contact Us", href: "/contact" },
  ],
  Legal: [
    { label: "Privacy Policy", href: "/privacy" },
    { label: "Terms of Service", href: "/terms" },
    { label: "Cancellation & Refund", href: "/refund" },
  ],
};

export function ShapeWaves() {
  return (
    <footer className="relative w-full overflow-hidden bg-white dark:bg-[#09090B] py-12 md:py-20 border-t border-zinc-200 dark:border-white/10 transition-colors">
      {/* Background Animated Waves: Light wave + Dark wave overlay */}
      <div className="absolute inset-0 z-0 opacity-40 pointer-events-none">
        <svg
          className="absolute w-full h-[200%] top-[-50%] left-0"
          viewBox="0 0 1440 800"
          preserveAspectRatio="none"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Light wave layer */}
          <motion.path
            d="M0,400 C320,200 420,600 720,400 C1020,200 1120,600 1440,400 L1440,800 L0,800 Z"
            fill="currentColor"
            className="text-emerald-500/10 dark:text-emerald-400/10"
            animate={{
              d: [
                "M0,400 C320,200 420,600 720,400 C1020,200 1120,600 1440,400 L1440,800 L0,800 Z",
                "M0,400 C320,500 420,200 720,400 C1020,600 1120,200 1440,400 L1440,800 L0,800 Z",
                "M0,400 C320,200 420,600 720,400 C1020,200 1120,600 1440,400 L1440,800 L0,800 Z",
              ],
            }}
            transition={{
              duration: 10,
              repeat: Infinity,
              ease: "linear",
            }}
          />
          {/* Darker/deeper wave layer */}
          <motion.path
            d="M0,500 C280,700 480,300 720,500 C960,700 1160,300 1440,500 L1440,800 L0,800 Z"
            fill="currentColor"
            className="text-emerald-500/20 dark:text-emerald-500/25"
            animate={{
              d: [
                "M0,500 C280,700 480,300 720,500 C960,700 1160,300 1440,500 L1440,800 L0,800 Z",
                "M0,500 C280,300 480,700 720,500 C960,300 1160,700 1440,500 L1440,800 L0,800 Z",
                "M0,500 C280,700 480,300 720,500 C960,700 1160,300 1440,500 L1440,800 L0,800 Z",
              ],
            }}
            transition={{
              duration: 15,
              repeat: Infinity,
              ease: "linear",
            }}
          />
        </svg>
      </div>

      {/* Footer Content */}
      <div className="relative z-10 max-w-[1200px] mx-auto px-4 sm:px-6">
        {/* Top row: brand + link columns */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8 md:gap-10 mb-10 md:mb-16">
          {/* Brand */}
          <div className="col-span-2">
            <Link href="/" className="flex items-center mb-4 sm:mb-6 -ml-2" title="Tradinglekha">
              <Logo className="h-8 sm:h-10 md:h-14 w-auto object-contain" />
            </Link>
            <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 max-w-sm leading-relaxed font-medium">
              The AI-powered trading journal that helps you find your edge, eliminate tilt, and grow your portfolio.
            </p>
          </div>

          {/* Link Columns */}
          {Object.entries(footerLinks).map(([category, links]) => (
            <div key={category} className="col-span-1">
              <h4 className="text-xs sm:text-sm font-bold text-zinc-900 dark:text-zinc-100 mb-3 sm:mb-4 uppercase tracking-wider">
                {category}
              </h4>
              <ul className="space-y-2.5 sm:space-y-3">
                {links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="group inline-flex items-center text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors py-0.5"
                    >
                      {/* Desktop animated directional arrow */}
                      <span className="hidden md:inline-block w-0 opacity-0 -translate-x-2 group-hover:w-3.5 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 ease-out text-emerald-500 font-bold text-xs select-none">
                        →
                      </span>

                      {/* Text with animated underline & slight right shift on desktop */}
                      <span className="relative transition-transform duration-200 ease-out md:group-hover:translate-x-1">
                        {link.label}
                        <span className="hidden md:block absolute bottom-0 left-0 w-0 h-[1.5px] bg-emerald-500 dark:bg-emerald-400 transition-all duration-300 ease-out group-hover:w-full" />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Divider */}
        <div className="border-t border-zinc-200 dark:border-white/10 pt-6 sm:pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          {/* Copyright */}
          <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 font-medium">
            &copy; {new Date().getFullYear()} Tradinglekha. All rights reserved.
          </p>

          {/* Social Links */}
          <div className="flex items-center gap-5">
            <a
              href="https://x.com/tradinglekha"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="X (Twitter)"
              className="text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
            </a>
            <a
              href="https://www.instagram.com/tradinglekha"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path fillRule="evenodd" d="M12.315 2c2.43 0 2.784.013 3.808.06 1.064.049 1.791.218 2.427.465a4.902 4.902 0 011.772 1.153 4.902 4.902 0 011.153 1.772c.247.636.416 1.363.465 2.427.048 1.067.06 1.407.06 4.123v.08c0 2.643-.012 2.987-.06 4.043-.049 1.064-.218 1.791-.465 2.427a4.902 4.902 0 01-1.153 1.772 4.902 4.902 0 01-1.772 1.153c-.636.247-1.363.416-2.427.465-1.067.048-1.407.06-4.123.06h-.08c-2.643 0-2.987-.012-4.043-.06-1.064-.049-1.791-.218-2.427-.465a4.902 4.902 0 01-1.772-1.153 4.902 4.902 0 01-1.153-1.772c-.247-.636-.416-1.363-.465-2.427-.047-1.024-.06-1.379-.06-3.808v-.63c0-2.43.013-2.784.06-3.808.049-1.064.218-1.791.465-2.427a4.902 4.902 0 011.153-1.772A4.902 4.902 0 015.45 2.525c.636-.247 1.363-.416 2.427-.465C8.901 2.013 9.256 2 11.685 2h.63zm-.081 1.802h-.468c-2.456 0-2.784.011-3.807.058-.975.045-1.504.207-1.857.344-.467.182-.8.398-1.15.748-.35.35-.566.683-.748 1.15-.137.353-.3.882-.344 1.857-.047 1.023-.058 1.351-.058 3.807v.468c0 2.456.011 2.784.058 3.807.045.975.207 1.504.344 1.857.182.466.399.8.748 1.15.35.35.683.566 1.15.748.353.137.882.3 1.857.344 1.054.048 1.37.058 4.041.058h.08c2.597 0 2.917-.01 3.96-.058.976-.045 1.505-.207 1.858-.344.466-.182.8-.398 1.15-.748.35-.35.566-.683.748-1.15.137-.353.3-.882.344-1.857.048-1.055.058-1.37.058-4.041v-.08c0-2.597-.01-2.917-.058-3.96-.045-.976-.207-1.505-.344-1.858a3.097 3.097 0 00-.748-1.15 3.098 3.098 0 00-1.15-.748c-.353-.137-.882-.3-1.857-.344-1.023-.047-1.351-.058-3.807-.058zM12 6.865a5.135 5.135 0 110 10.27 5.135 5.135 0 010-10.27zm0 1.802a3.333 3.333 0 100 6.666 3.333 3.333 0 000-6.666zm5.338-3.205a1.2 1.2 0 110 2.4 1.2 1.2 0 010-2.4z" clipRule="evenodd" />
              </svg>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
