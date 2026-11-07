"use client";
import Image from "next/image";
import { useState, useEffect } from "react";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import dynamic from "next/dynamic";

const ComparisonSection = dynamic(() => import("@/components/comparison-section").then(mod => mod.ComparisonSection));
const BentoFeatures = dynamic(() => import("@/components/bento-features").then(mod => mod.BentoFeatures));
const UseCasesTabs = dynamic(() => import("@/components/use-cases-tabs").then(mod => mod.UseCasesTabs));
const AiAnalyzerFlow = dynamic(() => import("@/components/ai-analyzer-flow").then(mod => mod.AiAnalyzerFlow));
const WallOfLove = dynamic(() => import("@/components/wall-of-love").then(mod => mod.WallOfLove));
const PricingSection = dynamic(() => import("@/components/pricing-section").then(mod => mod.PricingSection));
const FaqSection = dynamic(() => import("@/components/faq-section").then(mod => mod.FaqSection));
const FinalCta = dynamic(() => import("@/components/final-cta").then(mod => mod.FinalCta));
const ShapeWaves = dynamic(() => import("@/components/shape-waves").then(mod => mod.ShapeWaves));
const PremiumFeatureCards = dynamic(() => import("@/components/premium-feature-cards").then(mod => mod.PremiumFeatureCards));
const StatementSection = dynamic(() => import("@/components/hero/statement-section").then(mod => mod.StatementSection));
const LiveTradeTicker = dynamic(() => import("@/components/animated-sections/live-trade-ticker").then(mod => mod.LiveTradeTicker));
const CalendarHeatmapReveal = dynamic(() => import("@/components/animated-sections/calendar-heatmap").then(mod => mod.CalendarHeatmapReveal));
const EquityCurveDraw = dynamic(() => import("@/components/animated-sections/equity-curve-draw").then(mod => mod.EquityCurveDraw));
const DisciplineScoreRing = dynamic(() => import("@/components/animated-sections/discipline-ring").then(mod => mod.DisciplineScoreRing));
const BrokerMarquee = dynamic(() => import("@/components/animated-sections/broker-marquee").then(mod => mod.BrokerMarquee));
const BeforeAfterSlider = dynamic(() => import("@/components/animated-sections/before-after-slider").then(mod => mod.BeforeAfterSlider));
const ScreenshotToTradeDemo = dynamic(() => import("@/components/animated-sections/screenshot-to-trade-demo").then(mod => mod.ScreenshotToTradeDemo));

import { BarChart3, ArrowRight, Play, LayoutDashboard, ChevronRight } from "lucide-react";
import { Logo } from "@/components/logo";
import { motion } from "framer-motion";
import { LenisProvider } from "@/components/motion/lenis-provider";
import { CustomCursor } from "@/components/ui/custom-cursor";
import { CinematicHero } from "@/components/hero/cinematic-hero";
import { StickyStackSection } from "@/components/motion/sticky-stack-section";
import { LazyViewportSection } from "@/components/ui/lazy-viewport-section";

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
    <LenisProvider>
      <CustomCursor />
      <div className="min-h-screen bg-[#FDFCF8] dark:bg-[#09090B] selection:bg-emerald-500/30 font-sans text-foreground overflow-clip relative">
        <div className="fixed inset-0 pointer-events-none z-0 bg-[url('/grid.svg')] opacity-20" />

        {/* Floating Premium Navbar */}
        <header className="fixed top-3 sm:top-4 md:top-6 left-1/2 -translate-x-1/2 w-[94%] max-w-[1200px] z-50 rounded-full border border-black/5 dark:border-white/10 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-xl shadow-[0_8px_30px_rgb(0,0,0,0.06)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)] flex items-center justify-between px-3.5 sm:px-5 md:px-6 py-2 sm:py-2.5 md:py-3.5 transition-all">
          <Link href="/" className="flex-shrink-0 transition-opacity hover:opacity-90 flex items-center" title="Tradinglekha Home">
            <Logo className="h-7 sm:h-8 md:h-9 w-auto object-contain" />
          </Link>
          <nav className="hidden md:flex items-center gap-8 text-sm font-bold text-zinc-500 dark:text-zinc-400">
            <Link href="/#features" className="hover:text-foreground transition-colors">Features</Link>
            <Link href="/#wall-of-love" className="hover:text-foreground transition-colors">Wall of Love</Link>
            <Link href="/pricing" className="hover:text-foreground transition-colors">Pricing</Link>
            <Link href="/about" className="hover:text-foreground transition-colors">About</Link>
          </nav>
          <div className="flex items-center gap-2 sm:gap-3.5">
            <ThemeToggle />
            {isLoggedIn ? (
              <Link
                href="/dashboard"
                className="text-xs sm:text-sm font-bold text-white bg-emerald-500 hover:bg-emerald-600 px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-full transition-all shadow-sm whitespace-nowrap active:scale-95"
              >
                Dashboard
              </Link>
            ) : (
              <Link
                href="/auth/signup"
                className="text-xs sm:text-sm font-bold text-white bg-zinc-900 dark:text-zinc-900 dark:bg-white hover:opacity-90 px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-full transition-all shadow-sm whitespace-nowrap active:scale-95"
              >
                Get Started
              </Link>
            )}
          </div>
        </header>

        <main className="w-full flex flex-col items-center relative z-10 overflow-x-clip">
          <CinematicHero user={user} />
          <div className="relative z-20 w-full flex flex-col items-center overflow-x-clip">
            <StatementSection />

            {/* Feature Sections */}
            <div id="features" className="mt-16 md:mt-40 w-full flex flex-col gap-16 md:gap-40 mb-16 md:mb-40 overflow-x-clip">
              <LazyViewportSection minHeight="400px">
                <ComparisonSection />
              </LazyViewportSection>

              <LazyViewportSection minHeight="600px">
                <BentoFeatures />
              </LazyViewportSection>

              <LazyViewportSection minHeight="500px">
                <PremiumFeatureCards />
              </LazyViewportSection>

              <LazyViewportSection minHeight="500px">
                <UseCasesTabs />
              </LazyViewportSection>

              <LazyViewportSection minHeight="500px">
                <AiAnalyzerFlow />
              </LazyViewportSection>

              <LazyViewportSection minHeight="200px">
                <LiveTradeTicker />
              </LazyViewportSection>

              <LazyViewportSection minHeight="400px">
                <CalendarHeatmapReveal />
              </LazyViewportSection>

              <LazyViewportSection minHeight="400px">
                <EquityCurveDraw />
              </LazyViewportSection>

              <LazyViewportSection minHeight="400px">
                <DisciplineScoreRing />
              </LazyViewportSection>

              <LazyViewportSection minHeight="180px">
                <BrokerMarquee />
              </LazyViewportSection>

              <LazyViewportSection minHeight="450px">
                <BeforeAfterSlider />
              </LazyViewportSection>

              <LazyViewportSection minHeight="500px">
                <ScreenshotToTradeDemo />
              </LazyViewportSection>
            </div>

            <LazyViewportSection minHeight="600px" className="w-full">
              <WallOfLove />
            </LazyViewportSection>

            <LazyViewportSection minHeight="600px" className="w-full">
              <PricingSection user={user} />
            </LazyViewportSection>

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
    </LenisProvider>
  );
}
