"use client";
import Image from "next/image";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { ThemeToggle } from "@/components/theme-toggle";
import Aurora from "@/components/Aurora";
import dynamic from "next/dynamic";

import { ComparisonSection } from "@/components/comparison-section";
import { StatementSection } from "@/components/hero/statement-section";
const CollageShowcase = dynamic(() => import("@/components/collage-showcase").then(mod => mod.CollageShowcase));
const RealFeatureShowcase = dynamic(() => import("@/components/real-feature-showcase").then(mod => mod.RealFeatureShowcase));
const InteractiveSessionShowcase = dynamic(() => import("@/components/interactive-session-showcase").then(mod => mod.InteractiveSessionShowcase));
const AnalyticsParallax = dynamic(() => import("@/components/analytics-parallax").then(mod => mod.AnalyticsParallax));
const UspSection = dynamic(() => import("@/components/usp-section").then(mod => mod.UspSection));
const CalendarHeatmapReveal = dynamic(() => import("@/components/animated-sections/calendar-heatmap").then(mod => mod.CalendarHeatmapReveal));
const PricingSection = dynamic(() => import("@/components/pricing-section").then(mod => mod.PricingSection));
const PersonaShowcaseSection = dynamic(() => import("@/components/persona-showcase-section").then(mod => mod.PersonaShowcaseSection));
const FaqSection = dynamic(() => import("@/components/faq-section").then(mod => mod.FaqSection));
const FinalCta = dynamic(() => import("@/components/final-cta").then(mod => mod.FinalCta));
const DeviceShowcaseCta = dynamic(() => import("@/components/device-showcase-cta").then(mod => mod.DeviceShowcaseCta));
const ShapeWaves = dynamic(() => import("@/components/shape-waves").then(mod => mod.ShapeWaves));
const WallOfLove = dynamic(() => import("@/components/wall-of-love").then(mod => mod.WallOfLove));

import { BarChart3, ArrowRight, Play, LayoutDashboard, ChevronRight } from "lucide-react";
import { Logo } from "@/components/logo";
import { motion } from "framer-motion";
import { CinematicHero } from "@/components/hero/cinematic-hero";
import { StickyStackSection } from "@/components/motion/sticky-stack-section";
import { LazyViewportSection } from "@/components/ui/lazy-viewport-section";
import { PublicNavbar } from "@/components/public-navbar";
import { markLandingDashboardEntry } from "@/components/welcome-splash";

export function LandingClient({ user }: { user: any }) {
  const [isLoggedIn, setIsLoggedIn] = useState(!!user);
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isLightMode = mounted && resolvedTheme !== "dark";

  useEffect(() => {
    if (user) {
      setIsLoggedIn(true);
    } else {
      const cachedUser =
        typeof window !== "undefined" &&
        (localStorage.getItem("tradinglekha_user") ||
          localStorage.getItem("tradinglekha_tier") ||
          localStorage.getItem("tradinglekha_user_profiles"));
      if (cachedUser) {
        setIsLoggedIn(true);
      }
    }

    if (typeof window !== "undefined") {
      try {
        const targetId = sessionStorage.getItem("tradinglekha_scroll_target");
        if (targetId) {
          sessionStorage.removeItem("tradinglekha_scroll_target");
          setTimeout(() => {
            const el = document.getElementById(targetId);
            if (el) {
              el.scrollIntoView({ behavior: "smooth", block: "start" });
              window.history.replaceState(null, "", `/#${targetId}`);
            }
          }, 160);
        }
      } catch {}
    }
  }, [user]);

  return (
    <>
      <div className="min-h-screen bg-[#FDFCF8] dark:bg-[#09090B] selection:bg-emerald-500/30 font-sans text-foreground overflow-clip relative">
        <div className="fixed inset-0 pointer-events-none z-0">
          <Aurora
            colorStops={isLightMode ? ["#059669", "#0d9488", "#2563eb"] : ["#1effa0", "#14c8b4", "#3a7bff"]}
            amplitude={1.1}
            blend={0.85}
            height={0.26}
            speed={1}
            glow={0.4}
            scale={1}
            brightness={1}
            layers={1}
            direction="top"
            opacity={0.78}
            mouseInteraction
            intro
            lightMode={isLightMode}
            time={undefined}
            dpr={undefined}
            style={{ width: "100%", height: "100%" }}
          />
        </div>

        <PublicNavbar isLoggedIn={isLoggedIn} />

        <main className="w-full flex flex-col items-center relative z-10 overflow-x-clip">
          <CinematicHero user={user} />

          <CollageShowcase isLoggedIn={isLoggedIn} />
          <div className="relative z-20 w-full flex flex-col items-center overflow-x-clip">
            <StatementSection />

            {/* Feature Sections: Real Authentic Screenshots + Consistency Heatmap */}
            <div id="features" className="mt-16 md:mt-32 w-full flex flex-col gap-16 md:gap-32 mb-16 md:mb-28 overflow-x-clip">
              {/* Interactive Session Showcase: High-Density Real Data, Dynamic Graphs, and macOS Window */}
              <LazyViewportSection minHeight="850px">
                <InteractiveSessionShowcase />
              </LazyViewportSection>

              {/* Analytics Deep-Dive Parallax Showcase */}
              <LazyViewportSection minHeight="650px">
                <AnalyticsParallax />
              </LazyViewportSection>

              {/* Signature USPs: Discipline Dial, Lekha Alert & Broker Sync */}
              <LazyViewportSection minHeight="480px">
                <UspSection />
              </LazyViewportSection>

              {/* Consistency Visualized - Heatmap spelling TRADINGLEKHA */}
              <LazyViewportSection minHeight="400px">
                <CalendarHeatmapReveal />
              </LazyViewportSection>
            </div>

            {/* Real Trader Testimonials / Wall of Love */}
            <div id="reviews" className="w-full scroll-mt-28">
              <LazyViewportSection minHeight="500px" className="w-full">
                <WallOfLove />
              </LazyViewportSection>
            </div>

            <LazyViewportSection minHeight="600px" className="w-full my-8 md:my-16">
              <ComparisonSection />
            </LazyViewportSection>

            <LazyViewportSection minHeight="600px" className="w-full">
              <PricingSection user={user} />
            </LazyViewportSection>

            <LazyViewportSection minHeight="540px" className="w-full">
              <PersonaShowcaseSection />
            </LazyViewportSection>

            <LazyViewportSection minHeight="400px" className="w-full">
              <FaqSection />
            </LazyViewportSection>

            <LazyViewportSection minHeight="400px" className="w-full">
              <FinalCta />
            </LazyViewportSection>

            <LazyViewportSection minHeight="480px" className="w-full">
              <DeviceShowcaseCta isLoggedIn={isLoggedIn} />
            </LazyViewportSection>

            <LazyViewportSection minHeight="300px" className="w-full">
              <ShapeWaves logoClassName="h-16 sm:h-20 md:h-24 w-auto object-left object-contain" />
            </LazyViewportSection>
          </div>
        </main>
      </div>
    </>
  );
}
