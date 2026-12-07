"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Gauge, ShieldAlert, Radar, RefreshCw } from "lucide-react";
import { BrokerComingSoonMarquee } from "@/components/broker-coming-soon-marquee";
import { ScrollTextMorph } from "@/components/forgeui/text-morph";

interface UspCardItem {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  footerLeft: string;
  image: string;
  imageAlt: string;
  icon: typeof Radar;
  isBrokerSync?: boolean;
}

const USP_CARDS: UspCardItem[] = [
  {
    id: "execution-radar",
    eyebrow: "Edge Telemetry",
    title: "6-Axis Execution Radar",
    description:
      "Maps Win Rate, Profit Factor, Consistency, Risk Control, Discipline, and Payoff Ratio into one shape so weak pillars stand out fast.",
    footerLeft: "Your edge, quantified",
    image: "/images/usp/execution-radar.png",
    imageAlt: "TradingLekha 6-Axis Execution Radar",
    icon: Radar,
  },
  {
    id: "broker-sync",
    eyebrow: "Coming Soon",
    title: "Direct Broker Sync",
    description:
      "Zero-touch trade imports straight from your terminal—automatically syncing fills, stops, and timestamps across MT4, MT5, XM, and Zerodha.",
    footerLeft: "Automated ingestion",
    image: "/images/usp/broker-sync.jpg",
    imageAlt: "TradingLekha Direct Broker Sync Integrations",
    icon: RefreshCw,
    isBrokerSync: true,
  },
];

export function UspSection() {
  return (
    <section
      id="usps"
      aria-label="The Lekha Edge"
      className="relative w-full max-w-6xl mx-auto px-3 sm:px-8 md:px-14 py-8 md:py-16"
    >
      {/* Pure Frosty Glass Outer Container (lets background colors blend through) */}
      <div className="relative w-full mx-auto rounded-xl border border-white/55 dark:border-white/15 bg-white/35 dark:bg-zinc-950/35 backdrop-blur-md shadow-[0_24px_80px_rgba(0,0,0,0.06)] dark:shadow-[0_24px_80px_rgba(0,0,0,0.45)] overflow-hidden">
        {/* Subtle neutral glass specular sheen only (no color tint) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/30 via-transparent to-white/10 dark:from-white/[0.06] dark:via-transparent dark:to-transparent"
        />

        <div className="relative z-10 px-4 sm:px-8 md:px-10 py-8 sm:py-12 space-y-6 sm:space-y-8">
          {/* Heading matching other landing page sections */}
          <div className="text-center max-w-3xl mx-auto flex flex-col items-center">
            <h2 className="text-3xl sm:text-5xl md:text-[56px] lg:text-[64px] font-bold tracking-tighter text-foreground leading-[1.1] mb-3 sm:mb-4">
              <ScrollTextMorph text="Built for discipline," />{" "}
              <span className="text-emerald-500">
                <ScrollTextMorph text="inside your journal." delay={0.14} />
              </span>
            </h2>
            <p className="text-sm sm:text-base md:text-lg text-muted-foreground max-w-xl leading-relaxed mb-5">
              Real-time behavioral guardrails and telemetry that catch tilt before it costs you.
            </p>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-lg bg-foreground text-background px-5 py-2.5 text-xs sm:text-sm font-semibold shadow-sm hover:opacity-90 transition-opacity"
            >
              <span>Try it for yourself</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Top Visual + Text Cards: Discipline Dial & Lekha Alert */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5"
          >
            {/* Card 1: Discipline Dial */}
            <article className="relative rounded-lg border border-black/[0.08] dark:border-white/10 bg-white dark:bg-zinc-900 overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between">
              {/* Top image with foggy bottom fade into white/dark card */}
              <div className="relative w-full h-52 sm:h-64 overflow-hidden">
                <img
                  src="/images/usp/discipline-dial.jpg"
                  alt="TradingLekha 6-Pillar Discipline Dial"
                  loading="lazy"
                  style={{
                    maskImage:
                      "linear-gradient(to bottom, black 50%, transparent 100%)",
                    WebkitMaskImage:
                      "linear-gradient(to bottom, black 50%, transparent 100%)",
                  }}
                  className="w-full h-full object-cover object-center select-none"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-white via-white/75 to-transparent dark:from-zinc-900 dark:via-zinc-900/75 dark:to-transparent"
                />
              </div>

              {/* Floating dark icon badge overlapping bottom-left of image */}
              <div className="relative z-20 px-6 pb-6 flex-1 flex flex-col justify-between">
                <div>
                  <div className="-mt-7 mb-4 w-12 h-12 rounded-xl bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 border border-white/15 dark:border-black/10 shadow-[0_8px_24px_rgba(0,0,0,0.18)] flex items-center justify-center">
                    <Gauge className="w-5 h-5" />
                  </div>

                  <div className="space-y-1.5">
                    <span className="block text-xs font-medium text-muted-foreground">
                      Execution Quality
                    </span>
                    <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                      Discipline Dial
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed pt-0.5">
                      A live weighted dial that scores your rule adherence, stop-loss respect, and sizing consistency in real time—before tilt compounds.
                    </p>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-black/[0.06] dark:border-white/[0.08] flex items-center text-xs font-medium text-foreground/75">
                  <span>6 weighted execution pillars</span>
                </div>
              </div>
            </article>

            {/* Card 2: Lekha Alert */}
            <article className="relative rounded-lg border border-black/[0.08] dark:border-white/10 bg-white dark:bg-zinc-900 overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between">
              {/* Top image showing ~65% of the frame, centered on the phone */}
              <div className="relative w-full h-52 sm:h-64 overflow-hidden bg-[#08080a] flex items-center justify-center">
                <img
                  src="/images/usp/lekha-alert.jpg"
                  alt="TradingLekha Mobile Lekha Alert Preview"
                  loading="lazy"
                  style={{
                    maskImage:
                      "linear-gradient(to bottom, black 52%, transparent 100%)",
                    WebkitMaskImage:
                      "linear-gradient(to bottom, black 52%, transparent 100%)",
                  }}
                  className="w-full h-full object-contain scale-[1.45] sm:scale-[1.55] translate-y-2 select-none"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-white via-white/75 to-transparent dark:from-zinc-900 dark:via-zinc-900/75 dark:to-transparent"
                />
              </div>

              {/* Floating dark icon badge overlapping bottom-left of image */}
              <div className="relative z-20 px-6 pb-6 flex-1 flex flex-col justify-between">
                <div>
                  <div className="-mt-7 mb-4 w-12 h-12 rounded-xl bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 border border-white/15 dark:border-black/10 shadow-[0_8px_24px_rgba(0,0,0,0.18)] flex items-center justify-center">
                    <ShieldAlert className="w-5 h-5" />
                  </div>

                  <div className="space-y-1.5">
                    <span className="block text-xs font-medium text-muted-foreground">
                      Behavioral Audit
                    </span>
                    <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                      Lekha Alert
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed pt-0.5">
                      Audits your 5 most recent trades right at the top of your dashboard to surface revenge entries, missing stops, or sizing spikes immediately.
                    </p>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-black/[0.06] dark:border-white/[0.08] flex items-center text-xs font-medium text-foreground/75">
                  <span>Last 5 trades · Live scan</span>
                </div>
              </div>
            </article>
          </motion.div>

          {/* Bottom 2-Column Bento USP Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            {USP_CARDS.map((card, idx) => {
              if (card.isBrokerSync) {
                return (
                  <motion.div
                    key={card.id}
                    initial={{ opacity: 0, y: 22 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{
                      duration: 0.5,
                      delay: idx * 0.06,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="flex"
                  >
                    <div className="w-full flex [&>div]:w-full [&>div]:flex [&>div]:flex-col [&>div]:justify-center [&>div]:rounded-lg">
                      <BrokerComingSoonMarquee />
                    </div>
                  </motion.div>
                );
              }
              const Icon = card.icon;
              return (
                <motion.article
                  key={card.id}
                  initial={{ opacity: 0, y: 22 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{
                    duration: 0.5,
                    delay: idx * 0.06,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="rounded-lg border border-black/[0.08] dark:border-white/10 bg-white dark:bg-zinc-900 overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between"
                >
                  {/* Top image with bottom fade into card */}
                  <div className="relative w-full h-52 sm:h-64 overflow-hidden bg-white">
                    <img
                      src={card.image}
                      alt={card.imageAlt}
                      loading="lazy"
                      style={{
                        maskImage:
                          "linear-gradient(to bottom, black 55%, transparent 100%)",
                        WebkitMaskImage:
                          "linear-gradient(to bottom, black 55%, transparent 100%)",
                      }}
                      className="w-full h-full object-cover object-top select-none"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-white via-white/75 to-transparent dark:from-zinc-900 dark:via-zinc-900/75 dark:to-transparent"
                    />
                  </div>

                  <div className="relative z-20 px-6 pb-6 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="-mt-7 mb-4 w-12 h-12 rounded-xl bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 border border-white/15 dark:border-black/10 shadow-[0_8px_24px_rgba(0,0,0,0.18)] flex items-center justify-center">
                        <Icon className="w-5 h-5" />
                      </div>

                      <div className="space-y-1.5">
                        <span className="block text-xs font-medium text-muted-foreground">
                          {card.eyebrow}
                        </span>
                        <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                          {card.title}
                        </h3>
                        <p className="text-sm text-muted-foreground leading-relaxed pt-0.5">
                          {card.description}
                        </p>
                      </div>
                    </div>

                    <div className="mt-6 pt-4 border-t border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-3">
                      <span className="text-xs font-medium text-foreground/75">
                        {card.footerLeft}
                      </span>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
