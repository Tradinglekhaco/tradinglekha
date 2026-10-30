import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { Logo } from "@/components/logo";
import { getUser } from "@/lib/auth";
import { ShapeWaves } from "@/components/shape-waves";
import { 
  FileText, 
  AlertTriangle, 
  Scale, 
  CreditCard, 
  ShieldAlert, 
  Clock, 
  CheckCircle2, 
  Mail 
} from "lucide-react";

export default async function TermsPage() {
  const user = await getUser();
  const isLoggedIn = !!user;

  const keyDisclaimers = [
    {
      title: "Not Financial Advice",
      desc: "Tradinglekha is strictly an analytical and educational journal software. We do not provide buy/sell stock tips, algorithmic recommendations, or portfolio advisory.",
      icon: AlertTriangle,
    },
    {
      title: "Market Risk Disclosure",
      desc: "Trading financial instruments (F&O, Equities, Crypto, Commodities) carries a high risk of capital loss. You are solely responsible for all trading executions.",
      icon: ShieldAlert,
    },
    {
      title: "90-Day Account Cooldown",
      desc: "To protect the integrity of journal audits and tax reporting, custom account slot renames are limited to once every 90 days per profile slot.",
      icon: Clock,
    },
    {
      title: "Indian Regulatory Standing",
      desc: "We are an analytical software utility, not a SEBI registered broker, portfolio manager, or research analyst entity under SEBI regulations.",
      icon: Scale,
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
            <FileText className="w-3.5 h-3.5" /> Terms of Service Agreement
          </div>

          <h1 className="text-4xl md:text-5xl lg:text-6xl font-black tracking-tight text-foreground mb-4">
            Terms of Service
          </h1>

          <p className="text-muted-foreground text-sm md:text-base leading-relaxed font-medium mb-8">
            Last Updated & Effective: October 30, 2026 • Version 2.4
          </p>

          <p className="text-base md:text-lg text-foreground/90 leading-relaxed font-medium">
            Please review these Terms of Service carefully before creating an account on Tradinglekha. By accessing our platform, website, or services, you agree to be bound by these Terms and our Privacy Policy.
          </p>

          {/* Key Disclaimers Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-10">
            {keyDisclaimers.map((kd) => {
              const Icon = kd.icon;
              return (
                <div
                  key={kd.title}
                  className="p-5 rounded-2xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/5 dark:border-white/5 flex items-start gap-3.5"
                >
                  <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-foreground mb-1">{kd.title}</h3>
                    <p className="text-xs text-muted-foreground leading-relaxed font-medium">
                      {kd.desc}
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
              Educational & Analytical Nature of Service
            </h2>
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-foreground font-semibold mb-4 leading-relaxed">
              WARNING: Tradinglekha is purely an analytical software tool designed for personal trade logging, risk habit tracking, and statistical post-trade review.
            </div>
            <p className="text-muted-foreground mb-3">
              Under no circumstances does Tradinglekha or any of its team members act as a SEBI-registered Investment Advisor (IA), Research Analyst (RA), or Broker. 
              Nothing contained within the platform, community leaderboards, or AI review prompts constitutes an endorsement, recommendation, or advice to purchase or sell any security.
            </p>
            <p className="text-muted-foreground">
              You acknowledge that past statistical performance, historical win rates, and simulated R-multiples do not guarantee future profitability. You assume 100% legal and financial responsibility for every execution you conduct on your brokerage accounts.
            </p>
          </div>

          {/* Section 2 */}
          <div className="p-8 rounded-[2rem] bg-white/70 dark:bg-zinc-950/70 border border-black/5 dark:border-white/10 shadow-xs">
            <h2 className="text-xl font-bold text-foreground mb-4 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-500 text-xs font-black flex items-center justify-center">2</span>
              User Account & Profile Integrity Policies
            </h2>
            <ul className="list-disc pl-5 space-y-2 text-muted-foreground">
              <li>
                <strong className="text-foreground">Authentication Responsibility:</strong> You are responsible for safeguarding your login credentials and maintaining the confidentiality of your account.
              </li>
              <li>
                <strong className="text-foreground">90-Day Account Slot Cooldown Policy:</strong> To maintain strict audit integrity across journaled trades, tax reports, and multi-profile statistics, users are permitted to rename each account profile slot at most once every 90 days. This prevents post-hoc manipulation of trade histories.
              </li>
              <li>
                <strong className="text-foreground">Accurate Trade Entry:</strong> You represent that trades imported into public leaderboards represent genuine market executions. Fabricated or maliciously falsified trades may result in leaderboard disqualification or account suspension.
              </li>
            </ul>
          </div>

          {/* Section 3 */}
          <div className="p-8 rounded-[2rem] bg-white/70 dark:bg-zinc-950/70 border border-black/5 dark:border-white/10 shadow-xs">
            <h2 className="text-xl font-bold text-foreground mb-4 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-500 text-xs font-black flex items-center justify-center">3</span>
              Subscriptions, Billing & Fair Use
            </h2>
            <ul className="list-disc pl-5 space-y-2 text-muted-foreground">
              <li>
                <strong className="text-foreground">Plans & Pricing:</strong> Paid subscriptions (Pro Monthly at ₹199/month, Premium Yearly at ₹1,499/year) grant access to enhanced features including multi-profile isolation, expanded AI vision scan quotas, and permanent archival storage.
              </li>
              <li>
                <strong className="text-foreground">Instant Activation & Renewals:</strong> Subscriptions activate instantly upon successful payment. Subscriptions renew automatically unless cancelled prior to the end of the current billing cycle.
              </li>
              <li>
                <strong className="text-foreground">AI Quotas:</strong> Monthly AI chart vision scans are subject to fair use plan caps (Basic: 10/mo, Pro: 150/mo, Premium: 1,000/mo) and reset at the beginning of each billing cycle.
              </li>
            </ul>
          </div>

          {/* Section 4 */}
          <div className="p-8 rounded-[2rem] bg-white/70 dark:bg-zinc-950/70 border border-black/5 dark:border-white/10 shadow-xs">
            <h2 className="text-xl font-bold text-foreground mb-4 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-500 text-xs font-black flex items-center justify-center">4</span>
              Intellectual Property & Content Ownership
            </h2>
            <p className="text-muted-foreground mb-3">
              You retain all ownership rights to the trade records, uploaded screenshots, and personal notes you submit to the service. You grant Tradinglekha a worldwide, non-exclusive license solely to host, process, and display this data back to you.
            </p>
            <p className="text-muted-foreground">
              The Tradinglekha brand, logos, algorithms, user interfaces, design code, and discipline evaluation scoring models are the exclusive intellectual property of Tradinglekha.
            </p>
          </div>

          {/* Section 5 */}
          <div className="p-8 rounded-[2rem] bg-white/70 dark:bg-zinc-950/70 border border-black/5 dark:border-white/10 shadow-xs">
            <h2 className="text-xl font-bold text-foreground mb-4 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-500 text-xs font-black flex items-center justify-center">5</span>
              Limitation of Liability
            </h2>
            <p className="text-muted-foreground leading-relaxed">
              To the fullest extent permitted by applicable Indian and international law, Tradinglekha and its officers, directors, and developers shall not be liable for any indirect, incidental, punitive, or consequential trading losses, lost profits, or data discrepancies arising from system downtime, broker statement parsing inaccuracies, or market volatility.
            </p>
          </div>

          {/* Section 6 */}
          <div className="p-8 rounded-[2rem] bg-white/70 dark:bg-zinc-950/70 border border-black/5 dark:border-white/10 shadow-xs">
            <h2 className="text-xl font-bold text-foreground mb-4 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-500 text-xs font-black flex items-center justify-center">6</span>
              Governing Law & Jurisdiction
            </h2>
            <p className="text-muted-foreground leading-relaxed mb-4">
              These Terms shall be governed by and construed in accordance with the laws of the Republic of India. Any legal disputes arising in connection with these Terms shall be subject to the exclusive jurisdiction of the competent courts in India.
            </p>
            <div className="p-4 rounded-xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/5 dark:border-white/5 flex items-center gap-3">
              <Mail className="w-4 h-4 text-emerald-500" />
              <span className="text-xs text-foreground font-semibold">
                Legal & Compliance Inquiries: <Link href="mailto:support@tradinglekha.com" className="text-emerald-500 underline">support@tradinglekha.com</Link>
              </span>
            </div>
          </div>

        </section>

        <ShapeWaves />
      </main>
    </div>
  );
}
