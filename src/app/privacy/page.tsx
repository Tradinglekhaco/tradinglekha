import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { Logo } from "@/components/logo";
import { getUser } from "@/lib/auth";
import { ShapeWaves } from "@/components/shape-waves";
import { ShieldCheck, Lock, EyeOff, FileText, Database, UserCheck, Mail } from "lucide-react";

export default async function PrivacyPage() {
  const user = await getUser();
  const isLoggedIn = !!user;

  const keyPrinciples = [
    {
      title: "Zero Broker Passwords",
      desc: "We never ask for, access, or store your broker login credentials, PINs, or TOTP authentication keys.",
      icon: EyeOff,
    },
    {
      title: "Encrypted at Rest & in Transit",
      desc: "All trade records, journal notes, and screenshots are encrypted with AES-256 at rest and TLS 1.3 in transit.",
      icon: Lock,
    },
    {
      title: "We Never Sell Your Trades",
      desc: "Your trading data is 100% private. We never sell, monetize, or share your order flow or alpha with any broker or prop desk.",
      icon: ShieldCheck,
    },
    {
      title: "Total Data Ownership",
      desc: "Export your full trade history anytime via CSV, or permanently delete your account and all records in one click.",
      icon: UserCheck,
    },
  ];

  return (
    <div className="min-h-screen bg-[#FDFCF8] dark:bg-[#09090B] selection:bg-emerald-500/30 font-sans text-foreground overflow-x-hidden relative">
      
      {/* Floating Premium Navbar */}
      <header className="fixed top-6 left-1/2 -translate-x-1/2 w-[95%] max-w-[1200px] z-50 rounded-full border border-black/5 dark:border-white/10 bg-white/70 dark:bg-zinc-950/70 backdrop-blur-xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.1)] flex items-center justify-between px-5 md:px-6 py-3 md:py-4 transition-all">
        <Link href="/" className="flex-shrink-0 transition-opacity hover:opacity-90 block scale-[1.35] origin-left ml-2 w-max">
          <Logo className="h-7 md:h-9 w-auto" />
        </Link>
        <nav className="hidden md:flex items-center gap-8 text-sm font-bold text-zinc-500 dark:text-zinc-400">
          <Link href="/#features" className="hover:text-foreground transition-colors">Features</Link>
          <Link href="/#wall-of-love" className="hover:text-foreground transition-colors">Wall of Love</Link>
          <Link href="/pricing" className="hover:text-foreground transition-colors">Pricing</Link>
          <Link href="/about" className="hover:text-foreground transition-colors">About</Link>
        </nav>
        <div className="flex items-center gap-4 shrink-0">
          <ThemeToggle />
          {isLoggedIn ? (
            <Link
              href="/dashboard"
              className="text-sm font-bold text-white bg-emerald-500 px-5 py-2.5 rounded-full hover:bg-emerald-600 hover:scale-105 transition-all shadow-md whitespace-nowrap shrink-0"
            >
              Go to Dashboard &rarr;
            </Link>
          ) : (
            <div className="flex items-center gap-3 shrink-0">
              <Link
                href="/auth/login"
                className="text-sm font-bold text-zinc-500 dark:text-zinc-400 hover:text-foreground transition-colors hidden sm:inline-block whitespace-nowrap shrink-0"
              >
                Log in
              </Link>
              <Link
                href="/auth/signup"
                className="text-sm font-bold text-white bg-zinc-900 dark:text-zinc-900 dark:bg-white px-5 py-2.5 rounded-full hover:scale-105 transition-transform shadow-md whitespace-nowrap shrink-0"
              >
                Get Started
              </Link>
            </div>
          )}
        </div>
      </header>

      <main className="pt-32 pb-20 flex flex-col items-center">
        
        {/* Hero Header */}
        <section className="w-full max-w-[1000px] mx-auto px-6 py-12 md:py-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-bold uppercase tracking-wider mb-6 border border-emerald-500/20">
            <ShieldCheck className="w-3.5 h-3.5" /> Privacy & Data Protection Policy
          </div>

          <h1 className="text-4xl md:text-5xl lg:text-6xl font-black tracking-tight text-foreground mb-4">
            Privacy Policy
          </h1>

          <p className="text-muted-foreground text-sm md:text-base leading-relaxed font-medium mb-8">
            Last Updated & Effective: October 30, 2026 • Version 2.4
          </p>

          <p className="text-base md:text-lg text-foreground/90 leading-relaxed font-medium">
            At Tradinglekha, we believe your trading performance, journal notes, order entries, and screenshots are your exclusive intellectual property and private financial records. This Privacy Policy details the exact data we collect, why we process it, and how we protect your confidentiality.
          </p>

          {/* Key Principles Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-10">
            {keyPrinciples.map((kp) => {
              const Icon = kp.icon;
              return (
                <div
                  key={kp.title}
                  className="p-5 rounded-2xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/5 dark:border-white/5 flex items-start gap-3.5"
                >
                  <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-foreground mb-1">{kp.title}</h3>
                    <p className="text-xs text-muted-foreground leading-relaxed font-medium">
                      {kp.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Detailed Sections */}
        <section className="w-full max-w-[1000px] mx-auto px-6 py-8 space-y-12 text-sm leading-relaxed text-foreground/80 font-normal">
          
          {/* Section 1 */}
          <div className="p-8 rounded-[2rem] bg-white/70 dark:bg-zinc-950/70 border border-black/5 dark:border-white/10 shadow-xs">
            <h2 className="text-xl font-bold text-foreground mb-4 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-500 text-xs font-black flex items-center justify-center">1</span>
              Information We Collect
            </h2>
            <p className="mb-4 text-muted-foreground">
              We collect only the minimum information necessary to provide our trading journal, analytics engine, and behavioral scoring services:
            </p>
            <ul className="list-disc pl-5 space-y-2 text-muted-foreground">
              <li>
                <strong className="text-foreground">Account Information:</strong> Your name, email address, hashed authentication credentials, and chosen avatar.
              </li>
              <li>
                <strong className="text-foreground">Trade Data & Journal Entries:</strong> Symbols, entry/exit prices, timestamps, position sizes, side (Buy/Sell), realized PnL, brokerage charges, setup tags, and optional emotional review notes that you input or import.
              </li>
              <li>
                <strong className="text-foreground">Chart Screenshots:</strong> Images or chart snapshots you voluntarily upload to document trade context.
              </li>
              <li>
                <strong className="text-foreground">Device & Usage Diagnostics:</strong> Anonymized telemetry such as browser type, time zone, and error diagnostics to maintain system uptime.
              </li>
            </ul>
          </div>

          {/* Section 2 */}
          <div className="p-8 rounded-[2rem] bg-white/70 dark:bg-zinc-950/70 border border-black/5 dark:border-white/10 shadow-xs">
            <h2 className="text-xl font-bold text-foreground mb-4 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-500 text-xs font-black flex items-center justify-center">2</span>
              Strict Zero Broker Credential Policy
            </h2>
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-foreground font-semibold mb-4">
              Tradinglekha will NEVER request, collect, store, or transmit your broker login passwords, two-factor authentication (2FA) PINs, or TOTP security tokens.
            </div>
            <p className="text-muted-foreground">
              All trade logging occurs either via manual trade entry, verified CSV statement parsing, or read-only trade reports. We never have transactional access or withdrawal authority over any of your trading or bank accounts.
            </p>
          </div>

          {/* Section 3 */}
          <div className="p-8 rounded-[2rem] bg-white/70 dark:bg-zinc-950/70 border border-black/5 dark:border-white/10 shadow-xs">
            <h2 className="text-xl font-bold text-foreground mb-4 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-500 text-xs font-black flex items-center justify-center">3</span>
              How We Use Your Data
            </h2>
            <p className="mb-4 text-muted-foreground">
              Your trade and behavior data is used strictly for your personal performance analytics:
            </p>
            <ul className="list-disc pl-5 space-y-2 text-muted-foreground">
              <li>Computing net realized PnL after Indian STT, exchange turnover fees, and brokerages.</li>
              <li>Calculating your daily Plan Adherence Discipline Score and detecting behavioral tilt patterns.</li>
              <li>Organizing your playbooks, win rates by setup, and R-multiple distributions.</li>
              <li>Generating CA-ready tax reports and calendar consistency heatmaps.</li>
              <li>
                <strong className="text-foreground">Never Sold or Shared:</strong> We do not sell your trade data, order patterns, or behavioral metrics to hedge funds, prop desks, market makers, or brokers.
              </li>
            </ul>
          </div>

          {/* Section 4 */}
          <div className="p-8 rounded-[2rem] bg-white/70 dark:bg-zinc-950/70 border border-black/5 dark:border-white/10 shadow-xs">
            <h2 className="text-xl font-bold text-foreground mb-4 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-500 text-xs font-black flex items-center justify-center">4</span>
              Data Storage & Security Infrastructure
            </h2>
            <p className="text-muted-foreground leading-relaxed mb-4">
              We employ enterprise-grade security standards across our entire stack:
            </p>
            <ul className="list-disc pl-5 space-y-2 text-muted-foreground">
              <li>
                <strong className="text-foreground">Encrypted Storage:</strong> Databases are hosted in secure ISO 27001 and SOC 2 Type II certified cloud data centers with full AES-256 disk encryption.
              </li>
              <li>
                <strong className="text-foreground">In-Transit Security:</strong> All API communication is strictly enforced via TLS 1.3 with HSTS (HTTP Strict Transport Security).
              </li>
              <li>
                <strong className="text-foreground">Payment Processing:</strong> Payment card details and UPI billing are processed directly through certified PCI-DSS Level 1 compliant payment gateways (Razorpay and Stripe). Tradinglekha never sees or stores full payment card numbers.
              </li>
            </ul>
          </div>

          {/* Section 5 */}
          <div className="p-8 rounded-[2rem] bg-white/70 dark:bg-zinc-950/70 border border-black/5 dark:border-white/10 shadow-xs">
            <h2 className="text-xl font-bold text-foreground mb-4 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-500 text-xs font-black flex items-center justify-center">5</span>
              Your Rights & Data Portability
            </h2>
            <p className="text-muted-foreground leading-relaxed mb-4">
              You maintain full legal ownership over your trading journal:
            </p>
            <ul className="list-disc pl-5 space-y-2 text-muted-foreground">
              <li>
                <strong className="text-foreground">1-Click CSV Export:</strong> You can download all your verified trade logs at any time in standardized CSV format.
              </li>
              <li>
                <strong className="text-foreground">Account Deletion:</strong> You have the right to request permanent deletion of your profile and all associated trade logs, notes, and screenshots at any time via Settings or by contacting our team.
              </li>
            </ul>
          </div>

          {/* Section 6 */}
          <div className="p-8 rounded-[2rem] bg-white/70 dark:bg-zinc-950/70 border border-black/5 dark:border-white/10 shadow-xs">
            <h2 className="text-xl font-bold text-foreground mb-4 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-500 text-xs font-black flex items-center justify-center">6</span>
              Contact & Privacy Officer
            </h2>
            <p className="text-muted-foreground leading-relaxed mb-4">
              If you have any questions or privacy concerns regarding this policy, please reach out to our dedicated compliance team:
            </p>
            <div className="p-4 rounded-xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/5 dark:border-white/5 flex items-center gap-3">
              <Mail className="w-4 h-4 text-emerald-500" />
              <span className="text-xs text-foreground font-semibold">
                Email: <Link href="mailto:privacy@tradinglekha.com" className="text-emerald-500 underline">privacy@tradinglekha.com</Link>
              </span>
            </div>
          </div>

        </section>

        <ShapeWaves />
      </main>
    </div>
  );
}
