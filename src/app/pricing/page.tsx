import { PricingSection } from "@/components/pricing-section";
import { FaqSection } from "@/components/faq-section";
import { FinalCta } from "@/components/final-cta";
import { ShapeWaves } from "@/components/shape-waves";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { Logo } from "@/components/logo";
import { getUser } from "@/lib/auth";
import { PricingComparison } from "@/components/pricing-comparison";
import { PricingDemos } from "@/components/pricing-demos";

export default async function PricingPage() {
  const user = await getUser();
  const isLoggedIn = !!user;

  return (
    <div className="min-h-screen bg-[#FDFCF8] dark:bg-[#09090B] selection:bg-emerald-500/30 font-sans text-foreground overflow-x-hidden relative">
      {/* Floating Premium Navbar */}
      <header className="fixed top-6 left-1/2 -translate-x-1/2 w-[95%] max-w-[1200px] z-50 rounded-full border border-black/5 dark:border-white/10 bg-white/70 dark:bg-zinc-950/70 backdrop-blur-xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.1)] flex items-center justify-between px-5 md:px-6 py-3 md:py-4">
        <Link href="/" className="flex-shrink-0 transition-opacity hover:opacity-90 block scale-[1.35] origin-left ml-2 w-max">
          <Logo className="h-7 md:h-9 w-auto" />
        </Link>
        <nav className="hidden md:flex items-center gap-8 text-sm font-bold text-zinc-500 dark:text-zinc-400">
          <Link href="/#features" className="hover:text-foreground transition-colors">Features</Link>
          <Link href="/#wall-of-love" className="hover:text-foreground transition-colors">Wall of Love</Link>
          <Link href="/pricing" className="text-foreground transition-colors">Pricing</Link>
          <Link href="/about" className="hover:text-foreground transition-colors">About</Link>
        </nav>
        <div className="flex items-center gap-4">
          <ThemeToggle />
          {isLoggedIn ? (
            <Link
              href="/dashboard"
              className="text-sm font-bold text-white bg-emerald-500 px-5 py-2.5 rounded-full hover:bg-emerald-600 hover:scale-105 transition-all shadow-md whitespace-nowrap"
            >
              Go to Dashboard &rarr;
            </Link>
          ) : (
            <>
              <Link
                href="/auth/login"
                className="text-sm font-bold text-zinc-500 dark:text-zinc-400 hover:text-foreground transition-colors hidden sm:block whitespace-nowrap"
              >
                Log in
              </Link>
              <Link
                href="/auth/signup"
                className="text-sm font-bold text-white bg-zinc-900 dark:text-zinc-900 dark:bg-white px-5 py-2.5 rounded-full hover:scale-105 transition-transform shadow-md whitespace-nowrap"
              >
                Get Started
              </Link>
            </>
          )}
        </div>
      </header>

      <main className="pt-28 pb-20">
        <PricingSection user={user} isLoggedIn={isLoggedIn} isPro={user?.isPro || false} userTier={user?.tier} />
        <PricingDemos />
        <PricingComparison />
        <FaqSection />
        <FinalCta />
        <ShapeWaves />
      </main>
    </div>
  );
}
