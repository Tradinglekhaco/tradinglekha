"use client";
import { useState, useEffect } from "react";
import { FrostyDarkRibbon } from "@/components/frosty-dark-ribbon";
import dynamic from "next/dynamic";
import { LazySection } from "@/components/lazy-section";

const CollageShowcase = dynamic(() => import("@/components/collage-showcase").then(mod => mod.CollageShowcase), { ssr: false });
const StatementSection = dynamic(() => import("@/components/hero/statement-section").then(mod => mod.StatementSection), { ssr: false });
const InteractiveSessionShowcase = dynamic(() => import("@/components/interactive-session-showcase").then(mod => mod.InteractiveSessionShowcase), { ssr: false });
const AnalyticsParallax = dynamic(() => import("@/components/analytics-parallax").then(mod => mod.AnalyticsParallax), { ssr: false });
const UspSection = dynamic(() => import("@/components/usp-section").then(mod => mod.UspSection), { ssr: false });
const CalendarHeatmapReveal = dynamic(() => import("@/components/animated-sections/calendar-heatmap").then(mod => mod.CalendarHeatmapReveal), { ssr: false });
const ComparisonSection = dynamic(() => import("@/components/comparison-section").then(mod => mod.ComparisonSection), { ssr: false });
const PricingSection = dynamic(() => import("@/components/pricing-section").then(mod => mod.PricingSection), { ssr: false });
const PersonaShowcaseSection = dynamic(() => import("@/components/persona-showcase-section").then(mod => mod.PersonaShowcaseSection), { ssr: false });
const FaqSection = dynamic(() => import("@/components/faq-section").then(mod => mod.FaqSection), { ssr: false });
const FinalCta = dynamic(() => import("@/components/final-cta").then(mod => mod.FinalCta), { ssr: false });
const DeviceShowcaseCta = dynamic(() => import("@/components/device-showcase-cta").then(mod => mod.DeviceShowcaseCta), { ssr: false });
const ShapeWaves = dynamic(() => import("@/components/shape-waves").then(mod => mod.ShapeWaves), { ssr: false });
const WallOfLove = dynamic(() => import("@/components/wall-of-love").then(mod => mod.WallOfLove), { ssr: false });

import { useLenis } from "lenis/react";
import { CinematicHero } from "@/components/hero/cinematic-hero";
import { PublicNavbar } from "@/components/public-navbar";

export function LandingClient({ user }: { user: any }) {
  const [isLoggedIn, setIsLoggedIn] = useState(!!user);
  const [hasHashTarget, setHasHashTarget] = useState(false);
  const lenis = useLenis();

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
            if (lenis) {
              lenis.scrollTo(el, { offset: -96, duration: 0.7 });
            } else {
              const top = el.getBoundingClientRect().top + window.scrollY - 96;
              window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
            }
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
          setHasHashTarget(true);
          scrollToTarget(targetId);
        }
      } catch {}

      const onHashChange = () => {
        const nextId = window.location.hash.replace(/^#/, "");
        if (nextId) {
          setHasHashTarget(true);
          scrollToTarget(nextId);
        }
      };
      window.addEventListener("hashchange", onHashChange);
      return () => window.removeEventListener("hashchange", onHashChange);
    }
  }, [user, lenis]);

  return (
    <>
      <div className="min-h-screen bg-[#FDFCF8] selection:bg-emerald-500/30 font-sans text-foreground overflow-x-clip relative">
        <FrostyDarkRibbon />

        <PublicNavbar isLoggedIn={isLoggedIn} />

        <main className="w-full max-w-full flex flex-col items-center relative z-10 overflow-x-clip">
          <CinematicHero user={user} />

          <LazySection minHeight={480} rootMargin="600px 0px" forceMount={hasHashTarget}>
            <CollageShowcase isLoggedIn={isLoggedIn} />
          </LazySection>

          <div className="relative z-20 w-full flex flex-col items-center overflow-x-clip">
            <LazySection minHeight={360} forceMount={hasHashTarget}>
              <StatementSection />
            </LazySection>

            {/* Feature Sections: Real Authentic Screenshots + Consistency Heatmap */}
            <div id="features" className="mt-16 md:mt-32 w-full flex flex-col gap-16 md:gap-32 mb-16 md:mb-28 overflow-x-clip scroll-mt-28">
              {/* Interactive Session Showcase: High-Density Real Data, Dynamic Graphs, and macOS Window */}
              <LazySection minHeight={520} forceMount={hasHashTarget}>
                <InteractiveSessionShowcase />
              </LazySection>

              {/* Analytics Deep-Dive Parallax Showcase */}
              <LazySection minHeight={520} forceMount={hasHashTarget}>
                <AnalyticsParallax />
              </LazySection>

              {/* Signature USPs: Discipline Dial, Lekha Alert & Broker Sync */}
              <LazySection minHeight={520} forceMount={hasHashTarget}>
                <UspSection />
              </LazySection>

              {/* Consistency Visualized - Heatmap spelling TRADINGLEKHA */}
              <LazySection minHeight={420} forceMount={hasHashTarget}>
                <CalendarHeatmapReveal />
              </LazySection>
            </div>

            {/* Real Trader Testimonials / Wall of Love */}
            <LazySection id="reviews" className="w-full scroll-mt-28" minHeight={480} forceMount={hasHashTarget}>
              <WallOfLove />
            </LazySection>

            <LazySection className="w-full my-8 md:my-16" minHeight={520} forceMount={hasHashTarget}>
              <ComparisonSection />
            </LazySection>

            <LazySection className="w-full" minHeight={560} forceMount={hasHashTarget}>
              <PricingSection user={user} />
            </LazySection>

            <LazySection id="persona" className="w-full scroll-mt-28" minHeight={480} forceMount={hasHashTarget}>
              <PersonaShowcaseSection />
            </LazySection>

            <LazySection className="w-full" minHeight={420} forceMount={hasHashTarget}>
              <FaqSection />
            </LazySection>

            <LazySection className="w-full" minHeight={320} forceMount={hasHashTarget}>
              <FinalCta />
            </LazySection>

            <LazySection className="w-full" minHeight={400} forceMount={hasHashTarget}>
              <DeviceShowcaseCta isLoggedIn={isLoggedIn} />
            </LazySection>

            <LazySection className="w-full" minHeight={320} forceMount={hasHashTarget}>
              <ShapeWaves logoClassName="h-16 sm:h-20 md:h-24 w-auto object-left object-contain" />
            </LazySection>
          </div>
        </main>
      </div>
    </>
  );
}
