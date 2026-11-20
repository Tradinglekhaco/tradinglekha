import { PricingSection } from "@/components/pricing-section";
import { FaqSection } from "@/components/faq-section";
import { FinalCta } from "@/components/final-cta";
import { ShapeWaves } from "@/components/shape-waves";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { Logo } from "@/components/logo";
import { PublicNavAuth } from "@/components/public-nav-auth";
import { PricingComparison } from "@/components/pricing-comparison";
import { PricingDemos } from "@/components/pricing-demos";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Pricing & Plans | Tradinglekha",
  description: "Transparent, trader-friendly plans. Start free forever or upgrade to Pro and Premium with multi-profile isolation, AI Vision scans, and CA tax reports.",
};

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-[#FDFCF8] dark:bg-[#09090B] selection:bg-emerald-500/30 font-sans text-foreground overflow-x-hidden relative flex flex-col justify-between">
      {/* Floating Premium Navbar */}
      <header className="fixed top-6 left-1/2 -translate-x-1/2 w-[95%] max-w-[1200px] z-50 rounded-full border border-black/5 dark:border-white/10 bg-white/70 dark:bg-zinc-950/70 backdrop-blur-xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.1)] flex items-center justify-between px-5 md:px-6 py-3 md:py-4">
        <Link href="/" className="flex-shrink-0 transition-opacity hover:opacity-90 block scale-[1.35] origin-left ml-2 w-max">
          <Logo className="h-7 md:h-9 w-auto" />
        </Link>
        <nav className="hidden md:flex items-center gap-8 text-sm font-bold text-zinc-500 dark:text-zinc-400">
          <Link href="/#features" className="hover:text-foreground transition-colors">Features</Link>
          <Link href="/pricing" className="text-foreground transition-colors">Pricing</Link>
          <Link href="/about" className="hover:text-foreground transition-colors">About</Link>
          <Link href="/contact" className="hover:text-foreground transition-colors">Contact</Link>
        </nav>
        <div className="flex items-center gap-4 shrink-0">
          <ThemeToggle />
          <PublicNavAuth />
        </div>
      </header>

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
