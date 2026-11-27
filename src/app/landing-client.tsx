"use client";
import Image from "next/image";
import { useState, useEffect } from "react";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import dynamic from "next/dynamic";

import { ComparisonSection } from "@/components/comparison-section";
import { StatementSection } from "@/components/hero/statement-section";
const RealFeatureShowcase = dynamic(() => import("@/components/real-feature-showcase").then(mod => mod.RealFeatureShowcase));
const InteractiveSessionShowcase = dynamic(() => import("@/components/interactive-session-showcase").then(mod => mod.InteractiveSessionShowcase));
const CsvUploadFeature = dynamic(() => import("@/components/csv-upload-feature").then(mod => mod.CsvUploadFeature));
const CalendarHeatmapReveal = dynamic(() => import("@/components/animated-sections/calendar-heatmap").then(mod => mod.CalendarHeatmapReveal));
const PricingSection = dynamic(() => import("@/components/pricing-section").then(mod => mod.PricingSection));
const FaqSection = dynamic(() => import("@/components/faq-section").then(mod => mod.FaqSection));
const FinalCta = dynamic(() => import("@/components/final-cta").then(mod => mod.FinalCta));
const ShapeWaves = dynamic(() => import("@/components/shape-waves").then(mod => mod.ShapeWaves));
const LiveTradeTicker = dynamic(() => import("@/components/animated-sections/live-trade-ticker").then(mod => mod.LiveTradeTicker));
const BrokerMarquee = dynamic(() => import("@/components/animated-sections/broker-marquee").then(mod => mod.BrokerMarquee));
const WallOfLove = dynamic(() => import("@/components/wall-of-love").then(mod => mod.WallOfLove));

import { BarChart3, ArrowRight, Play, LayoutDashboard, ChevronRight } from "lucide-react";
import { Logo } from "@/components/logo";
import { motion } from "framer-motion";
import { CinematicHero } from "@/components/hero/cinematic-hero";
import { StickyStackSection } from "@/components/motion/sticky-stack-section";
import { LazyViewportSection } from "@/components/ui/lazy-viewport-section";
import { AnimatedNavLinks } from "@/components/animated-nav";
import { markLandingDashboardEntry } from "@/components/welcome-splash";

export function LandingClient({ user }: { user: any }) {
  const [isLoggedIn, setIsLoggedIn] = useState(!!user);

  useEffect(() => {
    if (user) {
      setIsLoggedIn(true);
      return;
    }
    const cachedUser =
      typeof window !== "undefined" &&
      (localStorage.getItem("tradinglekha_user") ||
        localStorage.getItem("tradinglekha_tier") ||
        localStorage.getItem("tradinglekha_user_profiles"));
    if (cachedUser) {
      setIsLoggedIn(true);
    }
  }, [user]);

  return (
    <>
      <div className="min-h-screen bg-[#FDFCF8] dark:bg-[#09090B] selection:bg-emerald-500/30 font-sans text-foreground overflow-clip relative">
        <div className="fixed inset-0 pointer-events-none z-0 bg-[url('/grid.svg')] opacity-20" />

        {/* Floating Premium Navbar */}
        <header className="fixed top-3 sm:top-4 md:top-6 left-1/2 -translate-x-1/2 w-[94%] max-w-[1200px] z-50 rounded-full border border-black/5 dark:border-white/10 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-xl shadow-[0_8px_30px_rgb(0,0,0,0.06)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)] flex items-center justify-between px-3.5 sm:px-5 md:px-6 py-2 sm:py-2.5 md:py-3.5 transition-all">
          <Link href="/" className="flex-shrink-0 transition-opacity hover:opacity-90 flex items-center" title="Tradinglekha Home">
            <Logo className="h-7 sm:h-8 md:h-9 w-auto object-contain" />
          </Link>
          <AnimatedNavLinks
            links={[
              { label: "Features", href: "/#features" },
              { label: "Community", href: "/#community" },
              { label: "Reviews", href: "/#reviews" },
              { label: "Pricing", href: "/pricing" },
              { label: "About", href: "/about" },
              { label: "Contact", href: "/contact" },
            ]}
          />
          <div className="flex items-center gap-2 sm:gap-3.5">
            <ThemeToggle />
            {isLoggedIn ? (
              <Link
                href="/dashboard"
                onClick={() => markLandingDashboardEntry()}
                className="text-xs sm:text-sm font-bold text-white bg-emerald-500 hover:bg-emerald-600 px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-full transition-all shadow-sm whitespace-nowrap active:scale-95"
              >
                Dashboard
              </Link>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/auth/login"
                  className="hidden sm:inline-flex text-xs sm:text-sm font-bold text-zinc-600 dark:text-zinc-300 hover:text-foreground px-3 py-2 transition-colors whitespace-nowrap"
                >
                  Log in
                </Link>
                <Link
                  href="/auth/signup"
                  className="text-xs sm:text-sm font-bold text-white bg-zinc-900 dark:text-zinc-900 dark:bg-white hover:opacity-90 px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-full transition-all shadow-sm whitespace-nowrap active:scale-95"
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>
        </header>

        <main className="w-full flex flex-col items-center relative z-10 overflow-x-clip">
          <CinematicHero user={user} />
          <div className="relative z-20 w-full flex flex-col items-center overflow-x-clip">
            <StatementSection />

            {/* Feature Sections: Real Authentic Screenshots + Consistency Heatmap */}
            <div id="features" className="mt-16 md:mt-40 w-full flex flex-col gap-16 md:gap-36 mb-16 md:mb-36 overflow-x-clip">
              <ComparisonSection />

              {/* Interactive Session Showcase: High-Density Real Data, Dynamic Graphs, and macOS Window */}
              <LazyViewportSection minHeight="850px">
                <InteractiveSessionShowcase />
              </LazyViewportSection>

              {/* Automated Broker CSV Ingestion Engine */}
              <LazyViewportSection minHeight="600px">
                <CsvUploadFeature />
              </LazyViewportSection>

              {/* Consistency Visualized - Heatmap spelling TRADINGLEKHA */}
              <LazyViewportSection minHeight="400px">
                <CalendarHeatmapReveal />
              </LazyViewportSection>

              <LazyViewportSection minHeight="180px">
                <BrokerMarquee />
              </LazyViewportSection>

              <div id="community" className="w-full scroll-mt-28">
                <LazyViewportSection minHeight="200px">
                  <LiveTradeTicker />
                </LazyViewportSection>
              </div>
            </div>

            <LazyViewportSection minHeight="600px" className="w-full">
              <PricingSection user={user} />
            </LazyViewportSection>

            {/* Real Trader Testimonials / Wall of Love */}
            <div id="reviews" className="w-full scroll-mt-28">
              <LazyViewportSection minHeight="500px" className="w-full">
                <WallOfLove />
              </LazyViewportSection>
            </div>

            <LazyViewportSection minHeight="400px" className="w-full">
              <FaqSection />
            </LazyViewportSection>

            <LazyViewportSection minHeight="400px" className="w-full">
              <FinalCta />
            </LazyViewportSection>

            <LazyViewportSection minHeight="300px" className="w-full">
              <ShapeWaves />
            </LazyViewportSection>
          </div>
        </main>
      </div>
    </>
  );
}
