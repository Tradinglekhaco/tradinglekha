import { ShapeWaves } from "@/components/shape-waves";
import { CheckCircle2 } from "lucide-react";
import { PublicNavbar } from "@/components/public-navbar";
import type { Metadata } from "next";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "About Tradinglekha & Founder Vipul Pangeni | Trading Lekha",
  description:
    "Trading Lekha (Tradinglekha) was founded by Vipul Pangeni to help traders break emotional cycles and build trading discipline with a free trading journal.",
  keywords: [
    "Vipul Pangeni",
    "Founder of Trading Lekha",
    "Founder of Tradinglekha",
    "Trading Lekha",
    "Tradinglekha",
    "free trading journal",
  ],
  alternates: {
    canonical: "https://tradinglekha.com/about",
  },
  openGraph: {
    title: "About Tradinglekha & Founder Vipul Pangeni | Trading Lekha",
    description:
      "Vipul Pangeni is the founder of Trading Lekha (Tradinglekha), a free trading journal built to help traders eliminate emotional leaks and build discipline.",
    url: "https://tradinglekha.com/about",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "About Tradinglekha & Founder Vipul Pangeni | Trading Lekha",
    description:
      "Vipul Pangeni is the founder of Trading Lekha (Tradinglekha), a free trading journal built to help traders eliminate emotional leaks and build discipline.",
  },
};

export default function AboutPage() {
  const missionPoints = [
    "Track every trade.",
    "Understand your trading behaviour.",
    "Identify recurring mistakes.",
    "Monitor your habits and emotions.",
    "Build and follow your trading discipline.",
    "Measure your progress over time.",
  ];

  return (
    <div className="min-h-screen bg-[#FDFCF8] dark:bg-[#09090B] selection:bg-emerald-500/30 font-sans text-foreground overflow-x-clip relative flex flex-col justify-between">
      <PublicNavbar />

      <main className="pt-28 sm:pt-32 pb-16 flex flex-col items-center flex-1">
        {/* Simple Editorial Story Layout */}
        <article className="w-full max-w-3xl mx-auto px-6 py-8 md:py-14 space-y-10">
          {/* Title & Opening */}
          <header className="space-y-5">
            <h1 className="text-3xl sm:text-4xl md:text-5xl leading-[1.12] font-semibold tracking-tight text-foreground">
              Why TradingLekha{" "}
              <span className="text-emerald-600 dark:text-emerald-400">started?</span>
            </h1>

            <div className="space-y-4 text-base sm:text-lg text-muted-foreground leading-relaxed font-normal">
              <p>
                Every trader knows the cycle. You take a trade. You lose. You try to recover that loss.
                You take another trade, risk a little more, and end up losing even more. And the cycle continues.
              </p>
              <p>
                After five years of trading,{" "}
                <strong className="font-semibold text-foreground">Vipul Pangeni</strong>, the founder of
                Trading Lekha (Tradinglekha), realized something that changed his perspective forever. Trading is a
                never-ending game, but the cycle of undisciplined trading doesn&rsquo;t have to be.
              </p>
              <p className="text-foreground/90">
                The real challenge isn&rsquo;t always the market, the strategy, or the indicators. Sometimes,
                it&rsquo;s our own habits, emotions, and decisions. And breaking that cycle begins with{" "}
                <span className="text-emerald-600 dark:text-emerald-400">discipline</span>.
              </p>
            </div>
          </header>

          {/* Why Trading Lekha Was Born */}
          <section className="rounded-2xl border border-border/70 bg-card/70 p-6 sm:p-8 space-y-4">
            <h2 className="text-xl sm:text-2xl font-medium tracking-tight text-foreground">
              Why Trading Lekha Was Born
            </h2>
            <div className="space-y-4 text-sm sm:text-base text-muted-foreground leading-relaxed font-normal">
              <p>
                The founder realized that one of the most powerful tools for building trading discipline is a
                trading journal. A journal helps you understand your behaviour, identify your mistakes, track
                your habits, recognize patterns, and learn from every trade you take.
              </p>
              <p>
                But there was another problem. Many existing trading journals were expensive, complicated, and
                difficult to use. Something that should be accessible to every trader had become a premium expense.
              </p>
              <p className="text-foreground/90">
                So, instead of searching for the perfect trading journal,{" "}
                <strong className="font-semibold text-foreground">Vipul Pangeni</strong> decided to build one.
                And that&rsquo;s how Trading Lekha was born. Not just to solve his own problem, but to solve a
                problem faced by traders around the world.
              </p>
            </div>
          </section>

          {/* Our Mission */}
          <section className="rounded-2xl border border-border/70 bg-card/70 p-6 sm:p-8 space-y-5">
            <h2 className="text-xl sm:text-2xl font-medium tracking-tight text-foreground">
              Our Mission
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed font-normal">
              We believe every trader deserves access to the tools they need to improve, regardless of their
              experience, account size, or financial situation. That&rsquo;s why Trading Lekha offers a free-to-use
              trading journal designed to make journaling simple, accessible, and meaningful.
            </p>

            <div className="space-y-2.5">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                A place where you can:
              </p>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {missionPoints.map((point) => (
                  <li key={point} className="flex items-center gap-2.5 text-sm font-normal text-foreground/90">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed pt-2 border-t border-border/60 font-normal">
              We don&rsquo;t promise overnight profitability. We give you the tools to understand yourself,
              improve your decisions, and work towards becoming a more consistent trader.
            </p>
          </section>

          {/* Our Philosophy */}
          <section className="rounded-2xl border border-border/70 bg-card/70 p-6 sm:p-8 space-y-4">
            <h2 className="text-xl sm:text-2xl font-medium tracking-tight text-foreground">
              Our Philosophy
            </h2>
            <div className="space-y-4 text-sm sm:text-base text-muted-foreground leading-relaxed font-normal">
              <p>
                Trading is not just about making money. It&rsquo;s about becoming someone who can manage risk,
                control emotions, and make disciplined decisions consistently.
              </p>
              <p>
                You cannot control the market, but you can control how you respond to it. Trading Lekha exists
                to help you do exactly that.
              </p>
              <p className="text-base sm:text-lg font-medium text-emerald-600 dark:text-emerald-400 pt-2">
                Break the cycle. Build discipline. Become a better trader. This is Trading Lekha.
              </p>
            </div>
          </section>

          {/* Frequently Asked Questions */}
          <section className="rounded-2xl border border-border/70 bg-card/70 p-6 sm:p-8 space-y-4">
            <h2 className="text-xl sm:text-2xl font-medium tracking-tight text-foreground">
              Frequently Asked Questions
            </h2>
            <div className="space-y-3">
              <div className="rounded-xl border border-border/60 bg-background/60 p-4 sm:p-5 space-y-2">
                <h3 className="text-sm sm:text-base font-semibold text-foreground">
                  Who is the founder of Trading Lekha?
                </h3>
                <p className="text-sm sm:text-base text-muted-foreground leading-relaxed font-normal">
                  Trading Lekha (Tradinglekha) was founded by Vipul Pangeni with the vision of making trading
                  journaling accessible, simple, and discipline-focused for traders worldwide.
                </p>
              </div>
              <div className="rounded-xl border border-border/60 bg-background/60 p-4 sm:p-5 space-y-2">
                <h3 className="text-sm sm:text-base font-semibold text-foreground">
                  Who is Vipul Pangeni?
                </h3>
                <p className="text-sm sm:text-base text-muted-foreground leading-relaxed font-normal">
                  Vipul Pangeni is the founder of Trading Lekha (Tradinglekha), a free trading journal and
                  execution discipline platform built for traders across Indian and global markets.
                </p>
              </div>
            </div>
            <script
              type="application/ld+json"
              dangerouslySetInnerHTML={{
                __html: JSON.stringify({
                  "@context": "https://schema.org",
                  "@graph": [
                    {
                      "@type": "AboutPage",
                      url: "https://tradinglekha.com/about",
                      name: "About Tradinglekha & Founder Vipul Pangeni",
                      mainEntity: { "@id": "https://tradinglekha.com/#founder" },
                    },
                    {
                      "@type": "Person",
                      "@id": "https://tradinglekha.com/#founder",
                      name: "Vipul Pangeni",
                      jobTitle: "Founder",
                      url: "https://tradinglekha.com/about",
                      description:
                        "Vipul Pangeni is the founder of Trading Lekha (Tradinglekha), a free trading journal and execution discipline platform for traders.",
                      worksFor: { "@id": "https://tradinglekha.com/#organization" },
                      affiliation: { "@id": "https://tradinglekha.com/#organization" },
                    },
                    {
                      "@type": "Organization",
                      "@id": "https://tradinglekha.com/#organization",
                      name: "Tradinglekha",
                      alternateName: ["Trading Lekha", "TradingLekha"],
                      url: "https://tradinglekha.com",
                      logo: "https://tradinglekha.com/icon.png",
                      founder: { "@id": "https://tradinglekha.com/#founder" },
                    },
                    {
                      "@type": "FAQPage",
                      mainEntity: [
                        {
                          "@type": "Question",
                          name: "Who is the founder of Trading Lekha?",
                          acceptedAnswer: {
                            "@type": "Answer",
                            text: "Trading Lekha (Tradinglekha) was founded by Vipul Pangeni with the vision of making trading journaling accessible, simple, and discipline-focused for traders worldwide.",
                          },
                        },
                        {
                          "@type": "Question",
                          name: "Who is Vipul Pangeni?",
                          acceptedAnswer: {
                            "@type": "Answer",
                            text: "Vipul Pangeni is the founder of Trading Lekha (Tradinglekha), a free trading journal and execution discipline platform built for traders across Indian and global markets.",
                          },
                        },
                      ],
                    },
                  ],
                }),
              }}
            />
          </section>
        </article>
      </main>

      <ShapeWaves />
    </div>
  );
}
