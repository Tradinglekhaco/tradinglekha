"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Logo } from "@/components/logo";
import { ShieldCheck, Mail, ArrowUpRight } from "lucide-react";

const footerLinks = {
  Product: [
    { label: "Dashboard Overview", href: "/dashboard" },
    { label: "Trade Journal", href: "/dashboard/journal" },
    { label: "Performance Analytics", href: "/dashboard/analytics" },
    { label: "Discipline Board", href: "/dashboard/discipline-board" },
    { label: "Playbook Engine", href: "/dashboard/playbook" },
    { label: "Calendar Heatmap", href: "/dashboard/calendar" },
    { label: "Screenshot Gallery", href: "/dashboard/screenshots" },
  ],
  Company: [
    { label: "About Us", href: "/about" },
    { label: "Pricing & Plans", href: "/pricing" },
    { label: "Wall of Love (Reviews)", href: "/#wall-of-love" },
    { label: "Features Breakdown", href: "/#features" },
  ],
  Legal: [
    { label: "Privacy Policy", href: "/privacy" },
    { label: "Terms of Service", href: "/terms" },
  ],
};

export function ShapeWaves() {
  return (
    <footer className="relative w-full overflow-hidden bg-white dark:bg-[#09090B] py-20 border-t border-black/5 dark:border-white/10 text-foreground transition-colors">
      {/* Background Animated Waves */}
      <div className="absolute inset-0 z-0 opacity-30 dark:opacity-20 pointer-events-none">
        <svg
          className="absolute w-full h-[200%] top-[-50%] left-0"
          viewBox="0 0 1440 800"
          preserveAspectRatio="none"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <motion.path
            d="M0,400 C320,200 420,600 720,400 C1020,200 1120,600 1440,400 L1440,800 L0,800 Z"
            fill="currentColor"
            className="text-emerald-500/10"
            animate={{
              d: [
                "M0,400 C320,200 420,600 720,400 C1020,200 1120,600 1440,400 L1440,800 L0,800 Z",
                "M0,400 C320,500 420,200 720,400 C1020,600 1120,200 1440,400 L1440,800 L0,800 Z",
                "M0,400 C320,200 420,600 720,400 C1020,200 1120,600 1440,400 L1440,800 L0,800 Z",
              ],
            }}
            transition={{
              duration: 12,
              repeat: Infinity,
              ease: "linear",
            }}
          />
          <motion.path
            d="M0,500 C280,700 480,300 720,500 C960,700 1160,300 1440,500 L1440,800 L0,800 Z"
            fill="currentColor"
            className="text-emerald-500/15"
            animate={{
              d: [
                "M0,500 C280,700 480,300 720,500 C960,700 1160,300 1440,500 L1440,800 L0,800 Z",
                "M0,500 C280,300 480,700 720,500 C960,300 1160,700 1440,500 L1440,800 L0,800 Z",
                "M0,500 C280,700 480,300 720,500 C960,700 1160,300 1440,500 L1440,800 L0,800 Z",
              ],
            }}
            transition={{
              duration: 16,
              repeat: Infinity,
              ease: "linear",
            }}
          />
        </svg>
      </div>

      {/* Footer Main Content */}
      <div className="relative z-10 max-w-[1200px] mx-auto px-6">
        
        {/* Top grid */}
        <div className="grid grid-cols-1 md:grid-cols-6 gap-10 mb-16">
          
          {/* Brand & Mission Statement (col-span-2) */}
          <div className="md:col-span-2 flex flex-col items-start">
            <Link href="/" className="flex items-center mb-5 -ml-2">
              <Logo className="h-10 md:h-12 w-auto" />
            </Link>
            <p className="text-xs md:text-sm text-muted-foreground max-w-sm leading-relaxed mb-6 font-medium">
              The disciplined trade journal engineered for active Indian & global traders. Measure process, stop revenge trading, and protect your capital.
            </p>

            <div className="flex items-center gap-2 text-xs text-muted-foreground font-semibold bg-black/[0.03] dark:bg-white/[0.03] px-3 py-1.5 rounded-full border border-black/5 dark:border-white/5">
              <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>Zero-broker credential storage guarantee</span>
            </div>
          </div>

          {/* Navigation Links Columns (col-span-4) */}
          <div className="md:col-span-4 grid grid-cols-2 sm:grid-cols-3 gap-8">
            {Object.entries(footerLinks).map(([category, links]) => (
              <div key={category}>
                <h4 className="text-xs font-bold text-foreground mb-4 uppercase tracking-wider">
                  {category}
                </h4>
                <ul className="space-y-2.5">
                  {links.map((link) => (
                    <li key={link.label}>
                      <Link
                        href={link.href}
                        className="text-xs text-muted-foreground hover:text-foreground transition-colors font-medium flex items-center gap-1 group"
                      >
                        <span className="group-hover:translate-x-0.5 transition-transform">
                          {link.label}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

        </div>

        {/* Regulatory & Risk Disclaimer Box */}
        <div className="p-4 rounded-2xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/5 dark:border-white/5 mb-10 text-[11px] text-muted-foreground leading-relaxed">
          <strong className="text-foreground font-semibold block mb-1">
            Important Disclaimer & Regulatory Disclosure:
          </strong>
          Tradinglekha is strictly an analytical trade journal, performance tracking platform, and educational utility. 
          We are not a SEBI-registered Research Analyst, Investment Advisor, or Broker. No information on this website constitutes financial, trading, or investment advice. 
          Trading financial markets—including Equities, Futures & Options (F&O), Commodities, Forex, and Crypto—involves substantial risk of capital loss.
        </div>

        {/* Bottom Bar: Copyright & Social Links */}
        <div className="border-t border-black/5 dark:border-white/10 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-muted-foreground">
            &copy; {new Date().getFullYear()} Tradinglekha. All rights reserved.
          </p>

          <div className="flex items-center gap-6">
            <Link
              href="mailto:support@tradinglekha.com"
              className="text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1.5"
            >
              <Mail className="w-3.5 h-3.5" /> support@tradinglekha.com
            </Link>

            <div className="flex items-center gap-4">
              <a
                href="https://x.com/tradinglekha"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="X (Twitter)"
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
              <a
                href="https://www.instagram.com/tradinglekha"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                  <path
                    fillRule="evenodd"
                    d="M12.315 2c2.43 0 2.784.013 3.808.06 1.064.049 1.791.218 2.427.465a4.902 4.902 0 011.772 1.153 4.902 4.902 0 011.153 1.772c.247.636.416 1.363.465 2.427.048 1.067.06 1.407.06 4.123v.08c0 2.643-.012 2.987-.06 4.043-.049 1.064-.218 1.791-.465 2.427a4.902 4.902 0 01-1.153 1.772 4.902 4.902 0 01-1.772 1.153c-.636.247-1.363.416-2.427.465-1.067.048-1.407.06-4.123.06h-.08c-2.643 0-2.987-.012-4.043-.06-1.064-.049-1.791-.218-2.427-.465a4.902 4.902 0 01-1.772-1.153 4.902 4.902 0 01-1.153-1.772c-.247-.636-.416-1.363-.465-2.427-.047-1.024-.06-1.379-.06-3.808v-.63c0-2.43.013-2.784.06-3.808.049-1.064.218-1.791.465-2.427a4.902 4.902 0 011.153-1.772A4.902 4.902 0 015.45 2.525c.636-.247 1.363-.416 2.427-.465C8.901 2.013 9.256 2 11.685 2h.63zm-.081 1.802h-.468c-2.456 0-2.784.011-3.807.058-.975.045-1.504.207-1.857.344-.467.182-.8.398-1.15.748-.35.35-.566.683-.748 1.15-.137.353-.3.882-.344 1.857-.047 1.023-.058 1.351-.058 3.807v.468c0 2.456.011 2.784.058 3.807.045.975.207 1.504.344 1.857.182.466.399.8.748 1.15.35.35.683.566 1.15.748.353.137.882.3 1.857.344 1.054.048 1.37.058 4.041.058h.08c2.597 0 2.917-.01 3.96-.058.976-.045 1.505-.207 1.858-.344.466-.182.8-.398 1.15-.748.35-.35.566-.683.748-1.15.137-.353.3-.882.344-1.857.048-1.055.058-1.37.058-4.041v-.08c0-2.597-.01-2.917-.058-3.96-.045-.976-.207-1.505-.344-1.858a3.097 3.097 0 00-.748-1.15 3.098 3.098 0 00-1.15-.748c-.353-.137-.882-.3-1.857-.344-1.023-.047-1.351-.058-3.807-.058zM12 6.865a5.135 5.135 0 110 10.27 5.135 5.135 0 010-10.27zm0 1.802a3.333 3.333 0 100 6.666 3.333 3.333 0 000-6.666zm5.338-3.205a1.2 1.2 0 110 2.4 1.2 1.2 0 010-2.4z"
                    clipRule="evenodd"
                  />
                </svg>
              </a>
            </div>
          </div>
        </div>

      </div>
    </footer>
  );
}
