"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { MagneticButton } from "@/components/motion/magnetic-button";
import { markLandingDashboardEntry } from "@/components/welcome-splash";

interface CollageCardItem {
  id?: string;
  imageUrl: string;
  darkImageUrl?: string | null;
  alt: string;
  note?: string | null;
  rotate: number;
}

const DEFAULT_CARDS: CollageCardItem[] = [
  {
    imageUrl: "/screenshots/collage/card-1.jpg",
    alt: "Execution Radar",
    rotate: -5,
    note: "87/100 elite execution",
  },
  {
    imageUrl: "/screenshots/collage/card-2.png",
    alt: "Total P&L & Win Rate",
    rotate: 4,
    note: "72 trades audited",
  },
  {
    imageUrl: "/screenshots/collage/card-3.jpg",
    alt: "Cumulative P&L",
    rotate: -3,
    note: "Live equity curve",
  },
  {
    imageUrl: "/screenshots/collage/card-4.png",
    alt: "Best & Worst Trade",
    rotate: 5,
  },
  {
    imageUrl: "/screenshots/collage/card-5.jpg",
    alt: "Weekday x Hour Heatmap",
    rotate: -4,
    note: "Best session hours",
  },
  {
    imageUrl: "/screenshots/collage/card-6.jpg",
    alt: "Day Shape Analysis",
    rotate: 3,
  },
  {
    imageUrl: "/screenshots/collage/card-7.png",
    alt: "Sizing Ladder",
    rotate: -4,
    note: "Position sizing audit",
  },
  {
    imageUrl: "/screenshots/collage/card-8.jpg",
    alt: "What If You Had Rules",
    rotate: 4,
    note: "Rule replay edge",
  },
];

function normalizeCollageUrl(url: unknown): string {
  if (typeof url !== "string") return "";
  const trimmed = url.trim();
  if (!trimmed) return "";
  return trimmed.replace(
    /\/screenshots\/collage\/card-(1|3|5|6|8)\.png(\?.*)?$/i,
    "/screenshots/collage/card-$1.jpg$2"
  );
}

function AdaptiveCollageCard({
  card,
  batchKey,
  delay,
  notePosition = "bottom",
  onImageError,
}: {
  card: CollageCardItem;
  batchKey: string;
  delay: number;
  notePosition?: "top" | "bottom";
  onImageError?: (url: string) => void;
}) {
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const springConfig = { stiffness: 320, damping: 22 };
  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [10, -10]), springConfig);
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-10, 10]), springConfig);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5;
    mouseX.set(nx);
    mouseY.set(ny);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  return (
    <div
      className="relative h-[210px] sm:h-[235px] w-full flex justify-center items-center"
      style={{ perspective: 900 }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={`${batchKey}-${card.imageUrl}`}
          initial={{ opacity: 0, scale: 0.88, y: 20, rotateZ: card.rotate * 1.4 }}
          animate={{ opacity: 1, scale: 1, y: 0, rotateZ: card.rotate }}
          exit={{ opacity: 0, scale: 0.88, y: -20, rotateZ: -card.rotate }}
          transition={{ type: "spring", stiffness: 260, damping: 22, delay }}
          style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
          whileHover={{
            scale: 1.09,
            rotateZ: 0,
            y: -10,
            zIndex: 40,
            transition: { type: "spring", stiffness: 380, damping: 18 },
          }}
          whileTap={{ scale: 0.97 }}
          className="relative w-fit max-w-[360px] sm:max-w-[400px] max-h-full rounded-2xl border border-black/10 bg-white shadow-[0_22px_55px_rgba(0,0,0,0.12)] overflow-hidden cursor-pointer will-change-transform"
        >
          <img
            src={card.imageUrl}
            alt={card.alt}
            loading="lazy"
            onError={() => onImageError?.(card.imageUrl)}
            className="max-h-[210px] sm:max-h-[235px] w-auto max-w-full object-contain block select-none"
          />

          {/* Contained Note Tag (moves in lockstep with card on hover) */}
          {card.note && (
            <span
              className={`hidden md:inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold shadow-md border pointer-events-none absolute z-20 ${
                notePosition === "top"
                  ? "top-2.5 left-2.5 bg-zinc-950/90 text-white dark:bg-white/95 dark:text-zinc-950 border-white/15"
                  : "bottom-2.5 right-2.5 bg-emerald-500/95 text-white border-emerald-400/40"
              }`}
            >
              {card.note}
            </span>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

export function CollageShowcase({ isLoggedIn = false }: { isLoggedIn?: boolean }) {
  const [cards, setCards] = useState<CollageCardItem[]>(DEFAULT_CARDS);
  const [batchIndex, setBatchIndex] = useState(0);

  useEffect(() => {
    let active = true;
    fetch("/api/collage-showcase")
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (active && Array.isArray(data) && data.length > 0) {
          const validCards = data
            .map((item: any, idx: number) => ({
              id: item.id,
              imageUrl: normalizeCollageUrl(item.imageUrl),
              darkImageUrl: normalizeCollageUrl(item.darkImageUrl) || null,
              alt: item.alt || "Tradinglekha Preview",
              note: item.note,
              rotate: Number.isFinite(Number(item.rotate))
                ? Number(item.rotate)
                : idx % 2 === 0
                  ? -4
                  : 4,
            }))
            .filter((item) => Boolean(item.imageUrl));
          if (validCards.length > 0) {
            setCards(validCards);
          }
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleImageError = (brokenUrl: string) => {
    setCards((prev) => {
      const remaining = prev.filter((c) => c.imageUrl !== brokenUrl);
      return remaining.length > 0 ? remaining : DEFAULT_CARDS;
    });
  };

  // Rotate visible 6-card set smoothly in real time
  useEffect(() => {
    if (cards.length <= 1) return;
    const timer = setInterval(() => {
      setBatchIndex((prev) => (prev + 1) % cards.length);
    }, 3400);
    return () => clearInterval(timer);
  }, [cards.length]);

  const visibleCards = Array.from({ length: 6 }, (_, offset) => {
    const idx = (batchIndex + offset) % cards.length;
    return cards[idx];
  });

  return (
    <section className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 pt-10 pb-12 md:pt-14 md:pb-20 relative z-20 overflow-hidden bg-transparent">
      <div className="relative flex flex-col items-center justify-center pt-2 pb-6 sm:pt-4 sm:pb-10">
        {/* Top Row: 3 Large Adaptive Tilted Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8 w-full max-w-[1280px] items-center">
          {visibleCards.slice(0, 3).map((card, i) => (
            <AdaptiveCollageCard
              key={`slot-top-${i}`}
              card={card}
              batchKey={`b-${batchIndex}-top-${i}`}
              delay={i * 0.05}
              notePosition="bottom"
              onImageError={handleImageError}
            />
          ))}
        </div>

        {/* Center Pulsing / Animated Striped-Border CTA Button */}
        <div className="relative z-40 my-8 sm:my-10 flex items-center justify-center">
          {/* Decorative Curved Arrows pointing toward the center button */}
          <svg
            aria-hidden="true"
            className="hidden md:block pointer-events-none absolute -left-24 -top-10 w-20 h-14 text-zinc-400/70 dark:text-zinc-500/70"
            viewBox="0 0 80 56"
            fill="none"
          >
            <path
              d="M6 8 C 28 10, 44 26, 68 42"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeDasharray="4 4"
            />
            <path d="M62 43 L70 43 L67 35" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
          </svg>

          <svg
            aria-hidden="true"
            className="hidden md:block pointer-events-none absolute -right-24 -bottom-10 w-20 h-14 text-zinc-400/70 dark:text-zinc-500/70"
            viewBox="0 0 80 56"
            fill="none"
          >
            <path
              d="M74 48 C 52 46, 36 30, 12 14"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeDasharray="4 4"
            />
            <path d="M18 13 L10 13 L13 21" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
          </svg>

          {/* Desktop Center CTA Button */}
          <div className="hidden sm:block">
            <MagneticButton>
              <Link
                href={isLoggedIn ? "/dashboard" : "/auth/signup"}
                onClick={() => {
                  if (isLoggedIn) markLandingDashboardEntry();
                }}
                className="group relative inline-flex items-center gap-2.5 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white px-8 py-3.5 sm:py-4 text-[15px] font-bold tracking-tight shadow-[0_8px_30px_rgb(16,185,129,0.3)] transition-all"
              >
                <span>Open Dashboard</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            </MagneticButton>
          </div>

          {/* Mobile Center Editorial Badge (replaces Open Dashboard button on mobile) */}
          <div className="sm:hidden flex flex-col items-center gap-2 text-center px-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-[11px] font-mono font-bold uppercase tracking-wider">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>All-in-One Trading Workspace</span>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-[260px] leading-relaxed">
              Analytics, Playbook, Discipline &amp; Trade Logs — unified in one clean journal.
            </p>
          </div>
        </div>

        {/* Bottom Row: 3 Large Adaptive Tilted Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8 w-full max-w-[1280px] items-center">
          {visibleCards.slice(3, 6).map((card, i) => (
            <AdaptiveCollageCard
              key={`slot-bot-${i}`}
              card={card}
              batchKey={`b-${batchIndex}-bot-${i}`}
              delay={i * 0.05}
              notePosition="top"
              onImageError={handleImageError}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
