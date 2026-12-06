import { PricingSection } from "@/components/pricing-section";
import { FaqSection } from "@/components/faq-section";
import { FinalCta } from "@/components/final-cta";
import { ShapeWaves } from "@/components/shape-waves";
import Link from "next/link";
import { PublicNavbar } from "@/components/public-navbar";
import { PricingComparison } from "@/components/pricing-comparison";
import { PricingDemos } from "@/components/pricing-demos";
import { AnimatedNavLinks } from "@/components/animated-nav";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Pricing & Plans | Tradinglekha",
  description: "Transparent, trader-friendly plans. Start free forever or upgrade to Pro and Premium with multi-profile isolation, Discipline Tracker, and Trade Replay.",
};

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-[#FDFCF8] dark:bg-[#09090B] selection:bg-emerald-500/30 font-sans text-foreground overflow-x-clip relative flex flex-col justify-between">
      <PublicNavbar />

      <main className="pt-28 pb-16 flex-1">
        <PricingSection />
        <PricingDemos />
        <PricingComparison />
        <FaqSection />
        <FinalCta />
      </main>

      <ShapeWaves />
    </div>
  );
}
