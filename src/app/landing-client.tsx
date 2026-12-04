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
            amplitude={1.65}
            blend={0.85}
            height={0.45}
            speed={1}
            glow={0.6}
            scale={1}
            brightness={1}
            layers={1}
            direction="top"
            opacity={1}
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
