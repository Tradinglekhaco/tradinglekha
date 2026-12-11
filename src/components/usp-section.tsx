"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Flame, ShieldAlert, Radar, RefreshCw } from "lucide-react";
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
    image: "/images/usp/execution-radar.png?v=20261210",
    imageAlt: "TradingLekha 6-Axis Execution Radar",
    icon: Radar,
  },
  {
    id: "broker-sync",
    eyebrow: "Coming Soon",
    title: "Direct Broker Sync",
    description:
      "Zero-touch trade imports straight from your terminal, automatically syncing fills, stops, and timestamps across MT4, MT5, XM, and Zerodha.",
    footerLeft: "Automated ingestion",
    image: "/images/usp/broker-sync.jpg?v=20261210",
    imageAlt: "TradingLekha Direct Broker Sync Integrations",
    icon: RefreshCw,
    isBrokerSync: true,
  },
];

function DisciplineBoardUspCard() {
  const [activeKey, setActiveKey] = useState<string | null>(null);

  const pillars = [
    { key: "strategy", label: "Strategy Adherence", weight: 25, earned: 25, score: 100, color: "#1F9D6B" },
    { key: "risk", label: "Risk Management", weight: 25, earned: 23, score: 92, color: "#1C93BE" },
    { key: "stopLoss", label: "Stop-Loss Discipline", weight: 15, earned: 15, score: 100, color: "#D98200" },
    { key: "noOvertrading", label: "No Overtrading", weight: 15, earned: 15, score: 100, color: "#7B5CE0" },
    { key: "psychology", label: "Psychology Management", weight: 10, earned: 10, score: 100, color: "#E0415B" },
    { key: "journaling", label: "Trade Journaling", weight: 10, earned: 3, score: 30, color: "#6C9F0E" },
  ];

  const totalWeight = pillars.reduce((sum, p) => sum + p.weight, 0);
  let cursor = 0;
  const segments = pillars.map((pillar) => {
    const weightShare = (pillar.weight / totalWeight) * 100;
    const trackLen = Math.max(1.2, weightShare - 3.98);
    const fillLen = Math.max(0.11, (trackLen * pillar.score) / 100);
    const offset = -(cursor + 1.99);
    cursor += weightShare;
    return {
      pillar,
      trackLen: Number(trackLen.toFixed(2)),
      fillLen: Number(fillLen.toFixed(2)),
      offset: Number(offset.toFixed(2)),
    };
  });

  const activePillar = pillars.find((p) => p.key === activeKey) || null;

  return (
    <div className="relative w-full min-w-0 overflow-hidden rounded-lg border border-border/80 bg-gradient-to-b from-secondary/50 via-card to-secondary/40 dark:from-zinc-900/70 dark:via-[#0c0c0f] dark:to-zinc-900/60 px-4 sm:px-6 py-6 sm:py-7 text-center shadow-xs flex flex-col justify-center h-full">
      {/* Subtle ambient top glow */}
      <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-48 w-96 rounded-full bg-emerald-500/8 dark:bg-emerald-400/10 blur-3xl" />

      <div className="relative z-10 w-full min-w-0 mx-auto space-y-4">
        {/* Eyebrow + Bold Centered Heading */}
        <div className="space-y-1.5">
          <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-600 dark:text-emerald-400">
            Execution Quality · 6 Weighted Pillars
          </p>
          <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight leading-[1.15] text-foreground">
            Discipline Board
          </h3>
        </div>

        {/* Real Weighted Execution Score Ring */}
        <div
          className="relative w-[220px] h-[220px] sm:w-[244px] sm:h-[244px] mx-auto cursor-pointer select-none"
          onClick={() => setActiveKey(null)}
          title="Hover or tap an arc to inspect a pillar"
        >
          <svg
            viewBox="0 0 240 240"
            className="w-full h-full block"
            role="img"
            aria-label="Execution quality 91 out of 100, shown as six weighted arcs"
          >
            {/* Outer dotted perimeter */}
            <circle
              cx="120"
              cy="120"
              r="116"
              pathLength={100}
              transform="rotate(-90 120 120)"
              className="fill-none stroke-[#D3D0C7] dark:stroke-[#363B44]"
              strokeWidth={2.4}
              strokeLinecap="round"
              strokeDasharray="0.01 0.99"
            />
            {/* 6 Weighted Arcs */}
            <g
              transform="rotate(-90 120 120)"
              fill="none"
              strokeWidth={18}
              strokeLinecap="round"
            >
              {segments.map((seg) => {
                const isFocused = activePillar?.key === seg.pillar.key;
                const dimmed = Boolean(activePillar) && !isFocused;
                return (
                  <g
                    key={seg.pillar.key}
                    className="cursor-pointer transition-opacity duration-200"
                    style={{ opacity: dimmed ? 0.2 : 1 }}
                    onMouseEnter={() => setActiveKey(seg.pillar.key)}
                    onMouseLeave={() => setActiveKey(null)}
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveKey((prev) =>
                        prev === seg.pillar.key ? null : seg.pillar.key
                      );
                    }}
                  >
                    <circle
                      cx="120"
                      cy="120"
                      r="96"
                      pathLength={100}
                      className="stroke-[#E4E2DA] dark:stroke-[#2A2E36]"
                      strokeDasharray={`${seg.trackLen} 200`}
                      strokeDashoffset={seg.offset}
                    />
                    <circle
                      cx="120"
                      cy="120"
                      r="96"
                      pathLength={100}
                      stroke={seg.pillar.color}
                      strokeDasharray={`${seg.fillLen} 200`}
                      strokeDashoffset={seg.offset}
                      className="transition-all duration-500 ease-out"
                    />
                  </g>
                );
              })}
            </g>
          </svg>

          {/* Center Score / Active Pillar Readout */}
          {!activePillar ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-6">
              <span className="text-[11px] sm:text-xs font-semibold text-muted-foreground">
                Execution score
              </span>
              <span className="my-0.5 text-[56px] sm:text-[64px] font-bold leading-none tracking-[-0.05em] tabular-nums text-foreground">
                91
              </span>
              <span className="text-xs sm:text-[13px] text-muted-foreground">
                out of 100
              </span>
            </div>
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-9">
              <span className="text-[11px] font-semibold text-muted-foreground leading-tight max-w-[124px]">
                {activePillar.label}
              </span>
              <span className="my-0.5 text-[38px] sm:text-[42px] font-bold leading-none tracking-[-0.04em] tabular-nums text-foreground">
                {activePillar.score}
                <span className="ml-0.5 text-base tracking-normal text-muted-foreground">
                  %
                </span>
              </span>
              <span className="text-xs font-semibold tabular-nums text-foreground">
                {activePillar.earned}{" "}
                <span className="font-medium text-muted-foreground">
                  / {activePillar.weight} pts
                </span>
              </span>
            </div>
          )}
        </div>

        {/* Tier & Streak Pills */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#DCF3E7] text-[#116B46] dark:bg-[#143527] dark:text-[#6EE7B7]">
            <span className="w-[7px] h-[7px] rounded-full bg-[#1F9D6B] dark:bg-[#34D399]" />
            <span>Disciplined</span>
          </span>
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-background/95 dark:bg-zinc-900/90 border border-border/80 text-xs font-semibold tabular-nums text-foreground shadow-2xs">
            <Flame className="w-3.5 h-3.5 text-[#D98200] dark:text-[#FFB547]" />
            <span>3d streak</span>
          </span>
        </div>

        <p className="max-w-[260px] mx-auto text-[11px] sm:text-xs text-muted-foreground font-medium leading-relaxed">
          Each arc is sized by its pillar&apos;s weight. The fill shows the points earned.
        </p>
      </div>
    </div>
  );
}

function ExecutionRadarUspCard() {
  const axes = [
    { label: "Win %", angle: -90, value: 0.72 },
    { label: "Profit Factor", angle: -30, value: 0.94 },
    { label: "Avg Win/Loss", angle: 30, value: 0.68 },
    { label: "Recovery", angle: 90, value: 0.92 },
    { label: "DD Control", angle: 150, value: 0.88 },
    { label: "Consistency", angle: 210, value: 0.91 },
  ];

  const cx = 130;
  const cy = 96;
  const maxR = 62;

  const pt = (angleDeg: number, r: number) => {
    const rad = (angleDeg * Math.PI) / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  };

  const ringPath = (scale: number) =>
    axes
      .map((a, i) => {
        const { x, y } = pt(a.angle, maxR * scale);
        return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ") + " Z";

  const dataPath =
    axes
      .map((a, i) => {
        const { x, y } = pt(a.angle, maxR * a.value);
        return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ") + " Z";

  return (
    <div className="relative w-full min-w-0 overflow-hidden rounded-lg border border-border/80 bg-gradient-to-b from-secondary/50 via-card to-secondary/40 dark:from-zinc-900/70 dark:via-[#0c0c0f] dark:to-zinc-900/60 px-4 sm:px-6 py-6 sm:py-7 text-center shadow-xs flex flex-col justify-center h-full">
      {/* Subtle ambient top glow */}
      <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-48 w-96 rounded-full bg-emerald-500/8 dark:bg-emerald-400/10 blur-3xl" />

      <div className="relative z-10 w-full min-w-0 mx-auto space-y-3.5">
        {/* Eyebrow + Bold Centered Heading */}
        <div className="space-y-1.5">
          <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-600 dark:text-emerald-400">
            Edge Telemetry · 6-Axis Score
          </p>
          <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight leading-[1.15] text-foreground">
            6-Axis Execution Radar
          </h3>
        </div>

        {/* Composite Score Pill */}
        <div className="inline-flex items-center gap-2 rounded-full bg-background/95 dark:bg-zinc-900/90 border border-border/80 px-3.5 py-1 shadow-2xs">
          <span className="text-xs sm:text-sm font-extrabold font-mono text-foreground">
            87/100
          </span>
          <span className="h-3 w-px bg-border" />
          <span className="text-[10px] sm:text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
            Elite Execution
          </span>
        </div>

        {/* Crisp Animated SVG Hexagonal Radar */}
        <div className="w-full max-w-[290px] mx-auto">
          <svg viewBox="0 0 260 192" className="w-full h-auto overflow-visible select-none">
            {[0.33, 0.66, 1].map((scale) => (
              <path
                key={scale}
                d={ringPath(scale)}
                fill="none"
                stroke="currentColor"
                strokeOpacity={0.12}
                strokeWidth="1"
              />
            ))}
            {axes.map((a) => {
              const outer = pt(a.angle, maxR);
              return (
                <line
                  key={`spoke-${a.label}`}
                  x1={cx}
                  y1={cy}
                  x2={outer.x}
                  y2={outer.y}
                  stroke="currentColor"
                  strokeOpacity={0.1}
                  strokeWidth="1"
                />
              );
            })}

            <motion.path
              d={dataPath}
              fill="rgba(16, 185, 129, 0.16)"
              stroke="#10b981"
              strokeWidth="2.2"
              strokeLinejoin="round"
              initial={{ scale: 0.92, opacity: 0.85 }}
              animate={{ scale: [0.97, 1.01, 0.97], opacity: [0.92, 1, 0.92] }}
              transition={{ duration: 4.2, repeat: Infinity, ease: "easeInOut" }}
              style={{ transformOrigin: `${cx}px ${cy}px` }}
            />

            {axes.map((a) => {
              const node = pt(a.angle, maxR * a.value);
              const lbl = pt(a.angle, maxR + 18);
              return (
                <g key={`node-${a.label}`}>
                  <circle cx={node.x} cy={node.y} r="3.2" fill="#10b981" />
                  <text
                    x={lbl.x}
                    y={lbl.y}
                    textAnchor={lbl.x < cx - 10 ? "end" : lbl.x > cx + 10 ? "start" : "middle"}
                    dominantBaseline="middle"
                    className="fill-muted-foreground text-[9px] font-semibold"
                  >
                    {a.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* 4-Stat Micro Telemetry Row */}
        <div className="grid grid-cols-4 gap-1.5 max-w-md mx-auto">
          {[
            { k: "MAX DD", v: "-$51.14", c: "text-rose-500" },
            { k: "AVG WIN", v: "+$13.60", c: "text-emerald-500" },
            { k: "AVG LOSS", v: "-$8.24", c: "text-rose-500" },
            { k: "WIN/LOSS", v: "1.65x", c: "text-foreground" },
          ].map((stat) => (
            <div
              key={stat.k}
              className="rounded-xl bg-background/95 dark:bg-zinc-900/90 border border-border/80 px-1.5 py-1.5 shadow-2xs"
            >
              <span className="block text-[8px] font-mono uppercase text-muted-foreground tracking-wider">
                {stat.k}
              </span>
              <span className={`block text-[10px] sm:text-[11px] font-mono font-bold mt-0.5 ${stat.c}`}>
                {stat.v}
              </span>
            </div>
          ))}
        </div>

        <p className="text-[11px] sm:text-xs text-muted-foreground font-medium">
          Your edge, quantified in real time
        </p>
      </div>
    </div>
  );
}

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
            {/* Card 1: Discipline Board (Real Discipline Ring UI) */}
            <DisciplineBoardUspCard />

            {/* Card 2: Lekha Alert */}
            <article className="relative rounded-lg border border-black/[0.08] dark:border-white/10 bg-white dark:bg-zinc-900 overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between">
              {/* Top image showing the mobile frame with its top edge cleanly inside the container */}
              <div className="relative w-full h-56 sm:h-68 overflow-hidden bg-[#f3f4f6] dark:bg-zinc-900 flex items-start justify-center pt-3 px-4">
                <img
                  src="/images/usp/lekha-alert.jpg?v=20261210c"
                  alt="TradingLekha Mobile Lekha Alert Preview"
                  loading="lazy"
                  style={{
                    maskImage:
                      "linear-gradient(to bottom, black 82%, transparent 100%)",
                    WebkitMaskImage:
                      "linear-gradient(to bottom, black 82%, transparent 100%)",
                  }}
                  className="w-full h-full object-contain object-top select-none"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-white/80 via-white/25 to-transparent dark:from-zinc-900/80 dark:via-zinc-900/25 dark:to-transparent"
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
              if (card.id === "execution-radar") {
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
                    className="flex min-w-0 w-full overflow-hidden scroll-mt-28"
                  >
                    <ExecutionRadarUspCard />
                  </motion.div>
                );
              }
              if (card.isBrokerSync) {
                return (
                  <motion.div
                    id="brokers"
                    key={card.id}
                    initial={{ opacity: 0, y: 22 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{
                      duration: 0.5,
                      delay: idx * 0.06,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="flex min-w-0 w-full overflow-hidden scroll-mt-28"
                  >
                    <BrokerComingSoonMarquee compact />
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
