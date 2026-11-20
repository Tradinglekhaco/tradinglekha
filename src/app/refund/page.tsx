import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { Logo } from "@/components/logo";
import { PublicNavAuth } from "@/components/public-nav-auth";
import { ShapeWaves } from "@/components/shape-waves";
import { 
  RotateCcw, 
  ShieldCheck, 
  Clock, 
  CreditCard, 
  Mail,
  CheckCircle2,
} from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cancellation & No-Refund Policy | Tradinglekha",
  description: "Read Tradinglekha's transparent cancellation, subscription terms, and strict no-refund policy.",
};

export default function RefundPage() {
  const highlights = [
    {
      title: "1-Click Cancellation",
      desc: "Cancel your subscription anytime directly from your dashboard settings. No dark patterns, surveys, or customer service obstacles.",
      icon: RotateCcw,
    },
    {
      title: "Access Until Period End",
      desc: "When you cancel, your paid benefits remain fully active until the end of your current billing period (month-end for Pro, year-end for Premium).",
      icon: Clock,
    },
    {
      title: "Strict No-Refund Policy",
      desc: "All purchases and subscription renewals are final and strictly non-refundable upon payment. No partial refunds or credits are issued.",
      icon: CreditCard,
    },
    {
      title: "Data Preservation",
      desc: "Even after cancellation or downgrade to Free, your logged trades remain safely preserved with our 14-day grace period.",
      icon: ShieldCheck,
    },
  ];

  return (
    <div className="min-h-screen bg-[#FDFCF8] dark:bg-[#09090B] selection:bg-emerald-500/30 font-sans text-foreground overflow-x-hidden relative flex flex-col justify-between">
      {/* Floating Premium Navbar */}
      <header className="fixed top-6 left-1/2 -translate-x-1/2 w-[95%] max-w-[1200px] z-50 rounded-full border border-black/5 dark:border-white/10 bg-white/70 dark:bg-zinc-950/70 backdrop-blur-xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.1)] flex items-center justify-between px-5 md:px-6 py-3 md:py-4 transition-all">
        <Link href="/" className="flex-shrink-0 transition-opacity hover:opacity-90 block scale-[1.35] origin-left ml-2 w-max">
          <Logo className="h-7 md:h-9 w-auto" />
        </Link>
        <nav className="hidden md:flex items-center gap-8 text-sm font-bold text-zinc-500 dark:text-zinc-400">
          <Link href="/#features" className="hover:text-foreground transition-colors">Features</Link>
          <Link href="/pricing" className="hover:text-foreground transition-colors">Pricing</Link>
          <Link href="/about" className="hover:text-foreground transition-colors">About</Link>
          <Link href="/contact" className="hover:text-foreground transition-colors">Contact</Link>
        </nav>
        <div className="flex items-center gap-4 shrink-0">
          <ThemeToggle />
          <PublicNavAuth />
        </div>
      </header>

      <main className="pt-32 pb-16 flex flex-col items-center flex-1">
        <section className="w-full max-w-[1000px] mx-auto px-6 py-12 md:py-16">
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-black tracking-tight text-foreground mb-4">
            Cancellation &amp; No-Refund Policy
          </h1>

          <p className="text-muted-foreground text-sm leading-relaxed font-medium mb-8">
            Last Updated: November 2026 • Effective Date: November 1, 2026
          </p>

          <p className="text-base md:text-lg text-foreground/90 leading-relaxed font-medium mb-10">
            At Tradinglekha, we are committed to complete transparency in our billing. This policy outlines how subscription renewals, plan cancellations, and our strict no-refund policy are handled.
          </p>

          {/* Highlights Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-14">
            {highlights.map((h) => {
              const Icon = h.icon;
              return (
                <div key={h.title} className="p-6 rounded-2xl border border-black/5 dark:border-white/5 bg-black/[0.02] dark:bg-white/[0.02] space-y-2">
                  <div className="flex items-center gap-2.5 font-bold text-foreground text-sm">
                    <span className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                      <Icon size={16} />
                    </span>
                    <span>{h.title}</span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {h.desc}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Legal Clauses */}
          <div className="space-y-10 text-foreground/90 leading-relaxed text-sm md:text-base border-t border-border pt-10">
            <section className="space-y-3">
              <h2 className="text-xl md:text-2xl font-bold tracking-tight text-foreground">
                1. Subscription Cancellation
              </h2>
              <p className="text-muted-foreground leading-relaxed">
                You may cancel your Tradinglekha subscription (Pro or Premium) at any time. To cancel:
              </p>
              <ul className="list-disc pl-6 space-y-2 text-muted-foreground text-sm">
                <li>Log in to your account and navigate to <strong>Settings → Subscription &amp; Billing</strong>.</li>
                <li>Click <strong>Cancel Subscription</strong> with 1-click confirmation.</li>
                <li><strong>Pro Subscriptions:</strong> Maintained and active until the end of your paid billing month.</li>
                <li><strong>Premium Subscriptions:</strong> Maintained and active until the end of your paid billing year.</li>
                <li><strong>Basic Accounts:</strong> Revert immediately upon cancellation.</li>
              </ul>
            </section>

            <section className="space-y-3">
              <h2 className="text-xl md:text-2xl font-bold tracking-tight text-foreground">
                2. Strict No-Refund Policy
              </h2>
              <p className="text-muted-foreground leading-relaxed">
                All purchases, upgrades, and subscription renewals on Tradinglekha (including Pro Monthly at ₹199 and Premium Annual at ₹1,499) are <strong>strictly non-refundable</strong> once payment is completed.
              </p>
              <ul className="list-disc pl-6 space-y-2 text-muted-foreground text-sm">
                <li>Because Tradinglekha provides a perpetual <strong>Free Tier</strong> and extensive feature previews, no refunds, partial credits, or payment reversals are issued for any reason after payment.</li>
                <li>You may cancel auto-renewal at any time to prevent subsequent billing periods from being charged.</li>
                <li>Duplicate or erroneous gateway charges will be rectified in coordination with our payment gateway partner upon verification.</li>
              </ul>
            </section>

            <section className="space-y-3">
              <h2 className="text-xl md:text-2xl font-bold tracking-tight text-foreground">
                3. Immediate Digital Service Consumption
              </h2>
              <p className="text-muted-foreground leading-relaxed">
                Tradinglekha delivers digital software utilities, AI journal scans, automated discipline metrics, and real-time cloud data indexing. Because access to these digital software resources is provisioned immediately upon transaction confirmation, digital consumption occurs instantaneously, rendering all fees fully non-refundable.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-xl md:text-2xl font-bold tracking-tight text-foreground">
                4. Account Data &amp; Downgrades
              </h2>
              <p className="text-muted-foreground leading-relaxed">
                Canceling a paid subscription does not erase your historical trading logs. When your subscription period concludes:
              </p>
              <ul className="list-disc pl-6 space-y-2 text-muted-foreground text-sm">
                <li>Your primary trading profile retains full functionality for manual journaling and core discipline tracking.</li>
                <li>Secondary and additional profile slots enter a read-only state, protected by our 14-day grace period.</li>
                <li>You can export all your trade logs to CSV at any time before or after cancellation.</li>
              </ul>
            </section>

            <section className="space-y-3">
              <h2 className="text-xl md:text-2xl font-bold tracking-tight text-foreground">
                5. Billing Questions &amp; Inquiries
              </h2>
              <p className="text-muted-foreground leading-relaxed">
                If you have questions regarding your invoices or cancellation status, please contact our support desk:
              </p>
              <div className="p-4 rounded-xl border border-border bg-card flex items-center gap-3 w-fit text-sm font-semibold">
                <Mail className="w-5 h-5 text-emerald-500" />
                <a href="mailto:support@tradinglekha.com" className="text-foreground hover:underline">
                  support@tradinglekha.com
                </a>
              </div>
              <p className="text-xs text-muted-foreground">
                Our support team reviews billing tickets within 24 business hours.
              </p>
            </section>
          </div>
        </section>
      </main>

      <ShapeWaves />
    </div>
  );
}
