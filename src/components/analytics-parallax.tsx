"use client";

import { useEffect } from "react";
import { motion } from "framer-motion";
import { Check } from "lucide-react";

interface PlatformStage {
  id: string;
  label: string;
  title: string;
  accent: string;
  description: string;
  image: string;
  darkImage?: string;
  alt: string;
  highlights: string[];
}

const STAGES: PlatformStage[] = [
  {
    id: "dashboard",
    label: "Trading Routine",
    title: "Plan Your Trade.",
    accent: "Trade With Discipline.",
    description:
      "Start every trading session with a clear plan. Track your mindset, follow your rules, and reflect on your decisions to build better trading habits.",
    image: "/screenshots/carousel/dashboard-composite.jpg",
    alt: "TradingLekha Trading Routine view",
    highlights: [
      "Daily trading plan & checklist",
      "Daily mindset check-in",
      "Trading psychology & habit tracking",
      "Post-trade review & reflection",
    ],
  },
  {
    id: "analysis",
    label: "Trading Insights",
    title: "Discover Your Patterns.",
    accent: "Find Your Edge.",
    description:
      "Go beyond profits and losses. Discover your best trading hours, identify costly mistakes, understand your trading behaviour, and make better decisions with data-driven insights.",
    image: "/screenshots/carousel/analytics-composite-2.jpg",
    alt: "TradingLekha Trading Insights view",
    highlights: [
      "Identify your best trading days & hours",
      "Discover profitable setups & strategies",
      "Understand your trading mistakes & patterns",
      "Analyse risk, drawdown & trading behaviour",
    ],
  },
  {
    id: "trade-logs",
    label: "Trade Review",
    title: "Every Trade.",
    accent: "A Lesson Learned.",
    description:
      "Review your past trades, revisit your screenshots, understand your decisions, and turn your mistakes into opportunities to improve.",
    image: "/screenshots/light/Trade_Logs.png",
    darkImage: "/screenshots/dark/Trade_Logs.png",
    alt: "TradingLekha Trade Review view",
    highlights: [
      "Review trade entries & exits",
      "Revisit trade screenshots & personal notes",
      "Identify mistakes & emotional decisions",
      "Compare planned risk with actual results",
    ],
  },
  {
    id: "discipline-tracker",
    label: "Risk Management",
    title: "Manage Your Risk.",
    accent: "Protect Your Capital.",
    description:
      "Know how much you risk on every trade. Understand your losses, track your risk-to-reward ratio, and make more informed trading decisions.",
    image: "/screenshots/light/Discipline_Board.png",
    darkImage: "/screenshots/dark/Discipline_Board.png",
    alt: "TradingLekha Risk Management view",
    highlights: [
      "Risk-to-reward analysis",
      "Position size & risk calculator",
      "Daily loss limit tracking",
      "Drawdown & risk analysis",
    ],
  },
];

export function AnalyticsParallax() {
  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent("tradinglekha:parallax-active", {
        detail: { active: false },
      })
    );
  }, []);

  return (
    <section
      aria-label="TradingLekha Platform Walkthrough"
      className="relative w-full px-2 sm:px-3 md:px-5 py-6 md:py-10"
    >
      {/* Pure Frosty Glass Outer Container (lets background colors blend through) */}
      <div className="relative w-full mx-auto rounded-[2rem] border border-white/55 dark:border-white/15 bg-white/35 dark:bg-zinc-950/35 backdrop-blur-md shadow-[0_24px_80px_rgba(0,0,0,0.06)] dark:shadow-[0_24px_80px_rgba(0,0,0,0.45)] overflow-hidden">
        {/* Subtle neutral glass specular sheen only (no color tint) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/30 via-transparent to-white/10 dark:from-white/[0.06] dark:via-transparent dark:to-transparent"
        />

        <div className="relative z-10 px-4 sm:px-8 md:px-12 lg:px-14 py-10 sm:py-14 md:py-16 space-y-16 sm:space-y-24 md:space-y-28">
          {STAGES.map((stage, idx) => {
            const isImageLeft = idx % 2 === 1;
            return (
              <motion.div
                key={stage.id}
                initial={{ opacity: 0, y: 36 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center"
              >
                {/* Text column */}
                <div
                  className={`lg:col-span-5 flex flex-col justify-center space-y-5 ${
                    isImageLeft ? "lg:order-2" : "lg:order-1"
                  }`}
                >
                  <div className="inline-flex items-center gap-2 self-start rounded-full border border-black/10 dark:border-white/15 bg-white/70 dark:bg-zinc-900/70 backdrop-blur-md px-3.5 py-1 text-xs font-semibold tracking-wide text-foreground/80 shadow-xs">
                    <span className="tabular-nums opacity-75">
                      0{idx + 1}
                    </span>
                    <span className="w-1 h-1 rounded-full bg-foreground/40" />
                    <span>{stage.label}</span>
                  </div>

                  <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight leading-[1.08] text-foreground">
                    <span className="block">{stage.title}</span>
                    <span className="block text-emerald-500 mt-1">
                      {stage.accent}
                    </span>
                  </h2>

                  <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                    {stage.description}
                  </p>

                  <ul className="space-y-2.5 pt-1">
                    {stage.highlights.map((item) => (
                      <li
                        key={item}
                        className="flex items-center gap-2.5 text-sm font-medium text-foreground/90"
                      >
                        <span className="w-5 h-5 rounded-full bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
                          <Check className="w-3 h-3 stroke-[2.75]" />
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Screenshot column */}
                <div
                  className={`lg:col-span-7 relative flex items-center justify-center ${
                    isImageLeft ? "lg:order-1" : "lg:order-2"
                  }`}
                >
                  <div className="relative w-fit max-w-full rounded-2xl border border-white/75 dark:border-white/15 shadow-[0_20px_60px_rgba(15,23,42,0.10)] dark:shadow-[0_20px_60px_rgba(0,0,0,0.45)] overflow-hidden">
                    {stage.darkImage ? (
                      <>
                        <img
                          src={stage.image}
                          alt={stage.alt}
                          loading="lazy"
                          className="w-auto max-w-full h-auto max-h-[58vh] block dark:hidden select-none"
                        />
                        <img
                          src={stage.darkImage}
                          alt={stage.alt}
                          loading="lazy"
                          className="w-auto max-w-full h-auto max-h-[58vh] hidden dark:block select-none"
                        />
                      </>
                    ) : (
                      <img
                        src={stage.image}
                        alt={stage.alt}
                        loading="lazy"
                        className="w-auto max-w-full h-auto max-h-[58vh] block select-none"
                      />
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
