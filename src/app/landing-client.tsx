"use client";
import Image from "next/image";
import { useState, useEffect } from "react";
import Link from "next/link";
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
  const isLightMode = true;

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
      const scrollToTarget = (targetId: string) => {
        if (!targetId) return;
        let attempts = 0;
        const tryScroll = () => {
          const el = document.getElementById(targetId);
          if (el) {
            el.scrollIntoView({ behavior: "smooth", block: "start" });
            return;
          }
          if (attempts < 8) {
            attempts += 1;
            setTimeout(tryScroll, 120);
          }
        };
        setTimeout(tryScroll, 140);
      };

      try {
        const storedTarget = sessionStorage.getItem("tradinglekha_scroll_target");
        const hashTarget = window.location.hash.replace(/^#/, "");
        const targetId = storedTarget || hashTarget;
        if (storedTarget) {
          sessionStorage.removeItem("tradinglekha_scroll_target");
        }
        if (targetId) {
          scrollToTarget(targetId);
        }
      } catch {}

      const onHashChange = () => {
        const nextId = window.location.hash.replace(/^#/, "");
        if (nextId) scrollToTarget(nextId);
      };
      window.addEventListener("hashchange", onHashChange);
      return () => window.removeEventListener("hashchange", onHashChange);
    }
  }, [user]);

  return (
    <>
      <div className="min-h-screen bg-[#FDFCF8] selection:bg-emerald-500/30 font-sans text-foreground overflow-clip relative">
        <div className="fixed inset-0 pointer-events-none z-0">
          <Aurora
            colorStops={["#1d4ed8", "#06b6d4", "#e0f2fe"]}
            amplitude={1.35}
            blend={0.72}
            height={0.34}
            speed={1.05}
            glow={0.65}
            scale={1.05}
            brightness={1.18}
            layers={2}
            direction="top"
            opacity={0.92}
            mouseInteraction
            intro
            lightMode={isLightMode}
            time={undefined}
            dpr={undefined}
            style={{ width: "100%", height: "100%" }}
          />
          <div className="absolute inset-0 bg-white/15 backdrop-blur-[2px]" />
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

            <div id="persona" className="w-full scroll-mt-28">
              <LazyViewportSection minHeight="540px" className="w-full">
                <PersonaShowcaseSection />
              </LazyViewportSection>
            </div>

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
