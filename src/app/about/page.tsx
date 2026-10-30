import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { Logo } from "@/components/logo";
import { getUser } from "@/lib/auth";
import { FinalCta } from "@/components/final-cta";
import { ShapeWaves } from "@/components/shape-waves";
import { 
  ArrowRight, 
  ShieldCheck, 
  BrainCircuit, 
  Target, 
  Flame, 
  CheckCircle2, 
  Lock, 
  TrendingUp, 
  Users 
} from "lucide-react";

export default async function AboutPage() {
  const user = await getUser();
  const isLoggedIn = !!user;

  const team = [
    {
      name: "Vipul",
      role: "Founder & Lead Trader",
      bio: "F&O trader with 6+ years in Indian index derivatives. Designed Tradinglekha's discipline scoring to conquer the psychological pain of revenge trading.",
      seed: "Felix",
      badge: "F&O Specialist",
    },
    {
      name: "Vivek",
      role: "Lead Architect & Developer",
      bio: "Full-stack engineer obsessed with sub-millisecond execution, local-first SWR caching, and beautiful, high-precision financial interfaces.",
      seed: "Aneka",
      badge: "Core Systems",
    },
    {
      name: "Aditya",
      role: "Finance & Risk Modeling",
      bio: "Quantitative finance researcher focused on R-multiple distributions, Indian STT tax compliance, and drawdown mitigation models.",
      seed: "Leo",
      badge: "Quant & Risk",
    },
    {
      name: "Ritik",
      role: "Data Analytics & Verification",
      bio: "Data scientist analyzing order fills, slippage footprints, and behavioral bias markers across multi-broker trade datasets.",
      seed: "Oliver",
      badge: "Data Systems",
    },
  ];

  const values = [
    {
      title: "Process Over Outcome",
      desc: "A winning trade that broke your rules was a mistake. A losing trade that followed your plan was a victory. We measure execution, not random variance.",
      icon: Target,
    },
    {
      title: "Zero Broker Credential Storage",
      desc: "We never ask for, hold, or route your broker passwords or TOTP keys. Your funds and broker access remain strictly isolated on your device.",
      icon: Lock,
    },
    {
      title: "Psychology Meets Hard Data",
      desc: "Spreadsheets show your P&L, but they never tell you why you tilted. We connect emotional state, time-of-day biases, and rule adherence in one view.",
      icon: BrainCircuit,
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
          <Link href="/about" className="text-foreground transition-colors">About</Link>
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
        
        {/* Hero Section */}
        <section className="w-full max-w-[1200px] mx-auto px-6 py-16 md:py-24">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-bold uppercase tracking-wider mb-6 border border-emerald-500/20">
            <Users className="w-3.5 h-3.5" /> About Tradinglekha
          </div>

          <h1 className="text-5xl md:text-[76px] lg:text-[88px] leading-[1.05] font-black tracking-tighter text-foreground mb-6">
            Trading is psychology. <br />
            <span className="text-emerald-500">The rest is data.</span>
          </h1>

          <p className="max-w-3xl text-lg md:text-xl text-muted-foreground leading-relaxed font-medium mb-12">
            Tradinglekha is an AI-powered trade journal built by active Indian & global traders. 
            We replace scattered spreadsheets, broken macros, and unstructured notes with a singular, 
            disciplined operating system designed to protect your edge.
          </p>

          {/* Quick Metrics Banner */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-6 rounded-[2rem] bg-black/[0.02] dark:bg-white/[0.03] border border-black/5 dark:border-white/5">
            <div>
              <span className="text-3xl md:text-4xl font-black text-foreground block">50,000+</span>
              <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Trades Logged</span>
            </div>
            <div>
              <span className="text-3xl md:text-4xl font-black text-emerald-500 block">94.8%</span>
              <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Discipline Honor Rate</span>
            </div>
            <div>
              <span className="text-3xl md:text-4xl font-black text-foreground block">15+</span>
              <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Brokers Supported</span>
            </div>
            <div>
              <span className="text-3xl md:text-4xl font-black text-emerald-500 block">100%</span>
              <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Private & Isolated</span>
            </div>
          </div>
        </section>

        {/* The Problem vs Solution Card Grid */}
        <section className="w-full max-w-[1200px] mx-auto px-6 py-12">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            
            {/* The Old Way */}
            <div className="bg-[#0f0f11] text-white p-8 md:p-12 rounded-[2.5rem] flex flex-col justify-between shadow-xl">
              <div>
                <span className="text-xs font-bold text-rose-400 uppercase tracking-widest block mb-4">
                  The Fragmented Reality
                </span>
                <h3 className="text-2xl md:text-3xl font-black mb-4 tracking-tight">
                  One journal, not six disconnected tools.
                </h3>
                <p className="text-zinc-400 leading-relaxed text-sm md:text-base font-medium">
                  A clunky Excel sheet, a notebook by your mouse, an analytics calculator, a snipping tool, and a habit tracker. 
                  Five separate apps and not one of them connecting your emotional state to your actual P&L. 
                  Tradinglekha brings that entire chain into one unified, sub-second workspace.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 mt-10 pt-4 border-t border-white/10">
                {['Excel Sheets', 'Notion Notes', 'Snipping Tool', 'Habit Apps', 'Manual Math'].map((tag) => (
                  <span key={tag} className="px-3 py-1.5 rounded-full border border-white/10 text-white/40 text-[11px] font-medium line-through">
                    {tag}
                  </span>
                ))}
                <ArrowRight size={14} className="text-emerald-400 mx-2" />
                <span className="px-4 py-1.5 rounded-full bg-emerald-500 text-white text-[12px] font-bold shadow-[0_0_15px_rgba(16,185,129,0.4)]">
                  Tradinglekha
                </span>
              </div>
            </div>

            {/* Our Mission */}
            <div className="bg-white dark:bg-zinc-900 border border-black/5 dark:border-white/10 p-8 md:p-12 rounded-[2.5rem] shadow-sm flex flex-col justify-between">
              <div>
                <span className="text-xs font-bold text-emerald-500 uppercase tracking-widest block mb-4">
                  Our Mission
                </span>
                <h3 className="text-2xl md:text-3xl font-black text-foreground mb-4 tracking-tight">
                  Built to prevent the next blowup.
                </h3>
                <p className="text-muted-foreground leading-relaxed text-sm md:text-base font-medium">
                  Every trader knows that hollow feeling after a revenge-trading spiral. We built Tradinglekha because we needed a platform that would hold us accountable to our hard stops, calculate accurate Indian charges and taxes, and reflect our true statistical edge without sugarcoating.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 mt-10 pt-4 border-t border-black/5 dark:border-white/5">
                <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Process Over Outcome
                </div>
                <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Multi-Account Isolation
                </div>
                <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" /> 1-Click CA Tax PnL
                </div>
                <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Real Mistake Tracking
                </div>
              </div>
            </div>

          </div>
        </section>

        {/* Built by Traders Team Section */}
        <section className="w-full max-w-[1200px] mx-auto px-6 py-20">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-500 block mb-2">
              The Creators
            </span>
            <h2 className="text-3xl md:text-4xl font-black tracking-tight text-foreground mb-4">
              Built by active traders.
            </h2>
            <p className="text-muted-foreground text-sm md:text-base leading-relaxed">
              We trade the markets every day, build the features we personally depend on, and support every trader who joins our platform.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {team.map((member, i) => (
              <div
                key={member.name}
                className="rounded-[2rem] bg-white/70 dark:bg-zinc-950/70 border border-black/5 dark:border-white/10 p-6 flex flex-col justify-between shadow-xs hover:border-emerald-500/30 transition-all backdrop-blur-md"
              >
                <div>
                  <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 mb-4 overflow-hidden flex items-center justify-center shadow-inner">
                    <img
                      src={`https://api.dicebear.com/7.x/notionists/svg?seed=${member.seed}&backgroundColor=transparent`}
                      alt={member.name}
                      className="w-14 h-14 object-cover mt-2 scale-110"
                    />
                  </div>
                  <div className="flex items-center justify-between mb-1">
                    <h4 className="text-lg font-black text-foreground">{member.name}</h4>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/5 text-muted-foreground">
                      {member.badge}
                    </span>
                  </div>
                  <span className="text-xs font-bold text-emerald-500 block mb-3">{member.role}</span>
                  <p className="text-xs text-muted-foreground leading-relaxed font-medium">
                    {member.bio}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Core Values */}
        <section className="w-full max-w-[1200px] mx-auto px-6 py-16">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-500 block mb-2">
              Our Principles
            </span>
            <h2 className="text-3xl md:text-4xl font-black tracking-tight text-foreground mb-4">
              What we stand for.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {values.map((v) => {
              const Icon = v.icon;
              return (
                <div
                  key={v.title}
                  className="p-8 rounded-[2rem] bg-black/[0.02] dark:bg-white/[0.03] border border-black/5 dark:border-white/5 flex flex-col gap-4"
                >
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-bold text-foreground">{v.title}</h3>
                  <p className="text-xs md:text-sm text-muted-foreground leading-relaxed font-medium">
                    {v.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        <FinalCta />
        <ShapeWaves />
      </main>
    </div>
  );
}
