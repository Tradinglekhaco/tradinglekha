"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { ArrowRight } from "lucide-react";
import {
  PersonaCardClient,
  type SerializedPersonaTrade,
} from "@/components/persona-card-client";
import type { PublicProfileConfigState } from "@/lib/persona-palettes";
import { ScrollTextMorph } from "@/components/forgeui/text-morph";

function buildAppealingTrades(): SerializedPersonaTrade[] {
  const pnls = [
    1850, 2400, -720, 3100, 1450, -850, 2900, 1950, -640, 3400,
    2100, -910, 2750, 1600, -580, 3800, 2250, -790, 2600, 1900,
    3200, -680, 2450, 1750, -820, 3550, 2150, -600, 2850, 2150,
  ];
  const baseTime = new Date("2026-11-01T09:30:00Z").getTime();
  return pnls.map((realizedPnl, idx) => ({
    accountId: "demo-prop-1",
    realizedPnl,
    date: new Date(baseTime + idx * 86400000).toISOString(),
    followedPlan: realizedPnl > 0 || idx % 3 !== 0,
  }));
}

const DEFAULT_BLUE_CONFIG: PublicProfileConfigState = {
  enabled: true,
  headline: "Systematic Index & Gold Breakout Trader",
  theme: "blue",
  cardColor: "blue",
  colorMode: "light",
  showPnl: true,
  showWinRate: true,
  showProfitFactor: true,
  showDiscipline: true,
  showTrades: true,
  focusPoints: [
    "Max 3 trades per session",
    "Hard stop-loss on every entry",
    "Zero post-loss re-entries",
  ],
  riskRules: [
    "1% max risk per trade",
    "2R daily loss circuit breaker",
  ],
  socials: {
    x: "tradinglekha",
    youtube: "tradinglekha",
    instagram: "tradinglekha",
  },
};

export function PersonaShowcaseSection() {
  const containerRef = useRef<HTMLDivElement>(null);
  const spotRef = useRef<HTMLDivElement>(null);
  const [isDesktop, setIsDesktop] = useState(false);

  const trades = useMemo(() => buildAppealingTrades(), []);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    setIsDesktop(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const smoothX = useSpring(mouseX, { stiffness: 160, damping: 24 });
  const smoothY = useSpring(mouseY, { stiffness: 160, damping: 24 });

  const rotateX = useTransform(smoothY, [-0.5, 0.5], [2.5, -2.5]);
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-3.5, 3.5]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(nx);
    mouseY.set(ny);
    if (spotRef.current) {
      const px = ((e.clientX - rect.left) / rect.width) * 100;
      const py = ((e.clientY - rect.top) / rect.height) * 100;
      spotRef.current.style.opacity = "1";
      spotRef.current.style.background = `radial-gradient(560px circle at ${px}% ${py}%, rgba(255,255,255,0.16), transparent 45%)`;
    }
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
    if (spotRef.current) {
      spotRef.current.style.opacity = "0";
    }
  };

  return (
    <section
      id="persona"
      aria-label="Verified Trader Persona"
      className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-14 md:py-24 overflow-x-clip font-sans"
    >
      {/* Centered Heading */}
      <div className="text-center max-w-3xl mx-auto flex flex-col items-center mb-10 sm:mb-12">
        <h2 className="text-[28px] sm:text-5xl md:text-[56px] lg:text-[64px] font-bold tracking-tighter text-foreground leading-[1.15] mb-3 sm:mb-4 break-words">
          <ScrollTextMorph text="Your verified edge," />{" "}
          <span className="text-emerald-500">
            <ScrollTextMorph text="shareable in one link." delay={0.14} />
          </span>
        </h2>
        <p className="text-sm sm:text-base md:text-lg text-muted-foreground max-w-xl leading-relaxed mb-6">
          Turn your real TradingLekha stats into an interactive public Persona page, complete with your discipline score, risk rules, and live equity telemetry.
        </p>
        <Link
          href="/auth/signup"
          className="bg-emerald-500 hover:bg-emerald-600 text-white rounded-full px-7 py-3.5 font-bold tracking-tight text-sm hover:scale-[1.03] transition-all shadow-[0_8px_30px_rgba(16,185,129,0.25)] inline-flex items-center justify-center gap-2"
        >
          <span>Create Your Persona</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Full-Width Real Desktop Persona + Non-Obscuring Mobile Persona */}
      <div
        className="relative max-w-[1220px] mx-auto md:pb-10"
        style={{ perspective: 1400 }}
      >
        {/* Real Desktop PersonaCardClient (full size on md+, native mobile on <md) */}
        <motion.div
          ref={containerRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          style={{ rotateX, rotateY }}
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="relative w-full md:ml-auto md:w-[calc(100%-13.5rem)] lg:w-[calc(100%-14.5rem)] rounded-3xl overflow-hidden will-change-transform"
        >
          <PersonaCardClient
            isDemo={true}
            isOwner={false}
            embedded={true}
            currentHost="tradinglekha.com"
            username="traders"
            initialFullName="Traders"
            initialBio="Systematic Index & Gold Breakout Trader. Zero revenge entries, strict 1R risk cap, and full execution transparency."
            initialAvatarUrl=""
            isVerifiedTrader={true}
            subPlan="pro"
            disciplineScore={94}
            currency="USD"
            accounts={[
              {
                id: "demo-prop-1",
                name: "50K Funded Prop",
                currency: "USD",
                tradeCount: trades.length,
              },
            ]}
            defaultAccountId="demo-prop-1"
            trades={trades}
            initialConfig={DEFAULT_BLUE_CONFIG}
          />

          {/* Interactive cursor-tracking glare overlay (zero React re-renders) */}
          <div
            ref={spotRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-30 transition-opacity duration-300 opacity-0"
          />
        </motion.div>

        {/* Overlapping Real Mobile Persona Phone Frame (mounted only on md+ to save mobile WebGL cost) */}
        {isDesktop && (
          <motion.div
          initial={{ opacity: 0, y: 32 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
          className="hidden md:block absolute left-0 bottom-0 z-30 w-[245px] lg:w-[265px] aspect-[9/19] rounded-[36px] border-[6px] border-zinc-900 dark:border-zinc-800 bg-[#2563eb] shadow-xl overflow-hidden"
        >
          {/* Real Mobile PersonaCardClient (full-bleed edge-to-edge inside phone frame) */}
          <div className="w-full h-full overflow-y-auto overflow-x-hidden no-scrollbar rounded-[28px]">
            <div className="w-[375px] [zoom:0.62] lg:[zoom:0.67]">
              <PersonaCardClient
                isDemo={true}
                isOwner={false}
                embedded={true}
                forceMobile={true}
                currentHost="tradinglekha.com"
                username="traders"
                initialFullName="Traders"
                initialBio="Systematic Index & Gold Breakout Trader. Zero revenge entries, strict 1R risk cap, and full execution transparency."
                initialAvatarUrl=""
                isVerifiedTrader={true}
                subPlan="pro"
                disciplineScore={94}
                currency="USD"
                accounts={[
                  {
                    id: "demo-prop-1",
                    name: "50K Funded Prop",
                    currency: "USD",
                    tradeCount: trades.length,
                  },
                ]}
                defaultAccountId="demo-prop-1"
                trades={trades}
                initialConfig={DEFAULT_BLUE_CONFIG}
              />
            </div>
          </div>

          {/* Home Indicator */}
          <div className="pointer-events-none absolute bottom-1.5 left-1/2 -translate-x-1/2 z-40 h-1 w-14 rounded-full bg-white/70" />
          </motion.div>
        )}
      </div>
    </section>
  );
}
