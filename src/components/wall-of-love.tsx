"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { motion } from "framer-motion";
import { ScrollTextMorph } from "@/components/forgeui/text-morph";
import { Star, CheckCircle2 } from "lucide-react";
import { initialTestimonials } from "@/lib/testimonials-seed";

export type Review = {
  id?: string;
  name: string;
  role: string;
  desk: string;
  quote: string;
  rating: number;
  category: "fo" | "equity" | "prop" | "crypto" | string;
  metric?: string | null;
  avatarSeed?: string | null;
  isActive?: boolean;
};

function StarRating({ rating = 5 }: { rating?: number }) {
  return (
    <div className="flex gap-1 text-amber-400 mb-2.5" aria-label={`${rating} out of 5 stars`}>
      {[...Array(rating || 5)].map((_, i) => (
        <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
      ))}
    </div>
  );
}

export function WallOfLove() {
  const [reviews, setReviews] = useState<Review[]>(initialTestimonials);
  const [expanded, setExpanded] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const [fullHeight, setFullHeight] = useState<number>(1200);

  useEffect(() => {
    let isMounted = true;
    fetch("/api/testimonials")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load");
        return res.json();
      })
      .then((data) => {
        if (isMounted && Array.isArray(data) && data.length > 0) {
          setReviews(data);
        }
      })
      .catch((err) => {
        console.warn("Using cached/seed testimonials fallback:", err?.message);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Split all reviews into 3 static columns
  const col1 = useMemo(() => reviews.filter((_, i) => i % 3 === 0), [reviews]);
  const col2 = useMemo(() => reviews.filter((_, i) => i % 3 === 1), [reviews]);
  const col3 = useMemo(() => reviews.filter((_, i) => i % 3 === 2), [reviews]);

  useEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    const updateHeight = () => setFullHeight(el.scrollHeight);
    updateHeight();
    const ro = new ResizeObserver(updateHeight);
    ro.observe(el);
    return () => ro.disconnect();
  }, [reviews]);

  const collapsedHeight = 520;
  const canExpand = reviews.length > 6;

  const handleToggle = () => {
    if (expanded) {
      setExpanded(false);
      if (sectionRef.current) {
        const targetTop =
          sectionRef.current.getBoundingClientRect().top + window.scrollY - 96;
        window.scrollTo({ top: Math.max(0, targetTop), behavior: "smooth" });
      }
    } else {
      setExpanded(true);
    }
  };

  return (
    <section
      ref={sectionRef}
      id="wall-of-love"
      className="w-full max-w-[1520px] mx-auto px-3 sm:px-6 py-16 md:py-24 flex flex-col items-center relative z-20 scroll-mt-24"
    >
      <div className="mb-8 md:mb-12 max-w-2xl text-center flex flex-col items-center px-2">
        <h2 className="text-3xl sm:text-5xl md:text-[56px] lg:text-[64px] font-bold tracking-tighter text-foreground leading-[1.1] mb-3 sm:mb-4">
          <ScrollTextMorph text="Less guessing, more" />{" "}
          <span className="text-emerald-500">
            <ScrollTextMorph text="consistent discipline." delay={0.16} />
          </span>
        </h2>
        <p className="text-muted-foreground text-sm sm:text-base md:text-lg leading-relaxed">
          Read verified feedback from active F&O scalpers, equity swing traders, and prop desk professionals who rely on Tradinglekha every market session.
        </p>
      </div>

      {/* Full-width Spacious 3-Column Static Testimonials Container */}
      <div className="w-full rounded-3xl bg-zinc-100/70 dark:bg-zinc-900/40 border border-black/5 dark:border-white/10 p-4 sm:p-6 md:p-8 relative">
        <motion.div
          initial={false}
          animate={{
            height: !canExpand || expanded ? fullHeight : Math.min(collapsedHeight, fullHeight),
          }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="overflow-hidden w-full"
          style={
            !expanded && canExpand
              ? {
                  maskImage: "linear-gradient(to bottom, black 62%, transparent 100%)",
                  WebkitMaskImage: "linear-gradient(to bottom, black 62%, transparent 100%)",
                }
              : undefined
          }
        >
          <div
            ref={gridRef}
            className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 items-start w-full"
          >
            {/* Column 1 */}
            <div className="flex flex-col gap-4 sm:gap-5">
              {col1.map((review, i) => (
                <ReviewCard key={`col1-${i}-${review.id || review.name}`} review={review} />
              ))}
            </div>

            {/* Column 2 */}
            <div className="flex flex-col gap-4 sm:gap-5">
              {col2.map((review, i) => (
                <ReviewCard key={`col2-${i}-${review.id || review.name}`} review={review} />
              ))}
            </div>

            {/* Column 3 */}
            <div className="flex flex-col gap-4 sm:gap-5">
              {col3.map((review, i) => (
                <ReviewCard key={`col3-${i}-${review.id || review.name}`} review={review} />
              ))}
            </div>
          </div>
        </motion.div>

        {/* Centered Show More / Show Less Pill Button */}
        {canExpand && (
          <div className="mt-4 flex justify-center relative z-20">
            <button
              type="button"
              onClick={handleToggle}
              className="rounded-full bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white border border-black/10 dark:border-white/15 px-6 py-2.5 text-xs sm:text-sm font-bold shadow-[0_6px_20px_rgba(0,0,0,0.08)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.12)] hover:scale-[1.02] transition-all cursor-pointer"
            >
              {expanded ? "Show less" : "Show more"}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

function getTierBadgeClasses(label?: string | null) {
  const lower = (label || "").toLowerCase();
  if (lower.includes("pro")) {
    return "bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/25";
  }
  if (lower.includes("essential") || lower.includes("free")) {
    return "bg-zinc-200/80 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-300/60 dark:border-zinc-700";
  }
  if (lower.includes("premium") || lower.includes("prestige")) {
    return "bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 border border-zinc-800 dark:border-zinc-200";
  }
  return "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25";
}

function ReviewCard({ review }: { review: Review }) {
  const badgeText = review.metric || "Journal";
  const badgeClasses = getTierBadgeClasses(badgeText);

  return (
    <div className="bg-white dark:bg-zinc-950/90 border border-black/5 dark:border-white/10 rounded-2xl p-5 sm:p-6 shadow-xs hover:border-emerald-500/30 transition-all flex flex-col gap-4">
      {/* Top Row: Avatar + Name/Badge/Stars on left, Source/Platform on right */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full bg-emerald-500/10 border border-emerald-500/20 overflow-hidden flex items-center justify-center shrink-0">
            <img
              src={`https://api.dicebear.com/7.x/notionists/svg?seed=${encodeURIComponent(review.avatarSeed || review.name)}&backgroundColor=transparent`}
              alt={review.name}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-sm text-foreground truncate">{review.name}</span>
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            </div>

            <div className="flex flex-wrap items-center gap-2 mt-1">
              {badgeText && (
                <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${badgeClasses}`}>
                  {badgeText}
                </span>
              )}
              <div className="flex gap-0.5 text-amber-400" aria-label={`${review.rating || 5} out of 5 stars`}>
                {[...Array(review.rating || 5)].map((_, i) => (
                  <Star key={i} className="w-3 h-3 fill-amber-400" />
                ))}
              </div>
            </div>
          </div>
        </div>

        <span className="text-[11px] font-medium text-muted-foreground shrink-0">
          {review.desk || review.role}
        </span>
      </div>

      {/* Quote Body (card naturally sizes to content) */}
      <p className="text-zinc-700 dark:text-zinc-300 text-xs sm:text-[13.5px] leading-relaxed font-normal">
        {review.quote}
      </p>
    </div>
  );
}
