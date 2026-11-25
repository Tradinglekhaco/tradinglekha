"use client";

import { useState, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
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

  // Split all reviews into 3 columns for balanced distribution
  const col1 = useMemo(() => reviews.filter((_, i) => i % 3 === 0), [reviews]);
  const col2 = useMemo(() => reviews.filter((_, i) => i % 3 === 1), [reviews]);
  const col3 = useMemo(() => reviews.filter((_, i) => i % 3 === 2), [reviews]);

  return (
    <section
      id="wall-of-love"
      className="w-full max-w-[1240px] mx-auto px-4 sm:px-6 py-16 md:py-28 flex flex-col items-center border-t border-black/5 dark:border-white/10 relative z-20"
    >
      <div className="mb-8 md:mb-12 max-w-2xl text-center flex flex-col items-center">
        <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-foreground mb-3 sm:mb-4">
          Less guessing, more{" "}
          <span className="text-emerald-500">consistent discipline.</span>
        </h2>
        <p className="text-muted-foreground text-sm sm:text-base md:text-lg leading-relaxed">
          Read verified feedback from active F&O scalpers, equity swing traders, and prop desk professionals who rely on Tradinglekha every market session.
        </p>
      </div>

      {/* 3-Column Vertical Infinite Floating Wall */}
      <div
        className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 h-[650px] md:h-[800px] overflow-hidden relative w-full"
        style={{
          maskImage: "linear-gradient(to bottom, transparent, black 6%, black 94%, transparent)",
          WebkitMaskImage: "linear-gradient(to bottom, transparent, black 6%, black 94%, transparent)",
        }}
      >
        {/* Column 1 */}
        <motion.div
          animate={{ y: [0, -1400] }}
          transition={{ repeat: Infinity, duration: 32, ease: "linear" }}
          className="flex flex-col gap-5"
        >
          {[...col1, ...col1].map((review, i) => (
            <ReviewCard key={`col1-${i}-${review.id || review.name}`} review={review} />
          ))}
        </motion.div>

        {/* Column 2 */}
        <motion.div
          animate={{ y: [-700, -2100] }}
          transition={{ repeat: Infinity, duration: 36, ease: "linear" }}
          className="flex flex-col gap-5"
        >
          {[...col2, ...col2].map((review, i) => (
            <ReviewCard key={`col2-${i}-${review.id || review.name}`} review={review} />
          ))}
        </motion.div>

        {/* Column 3 */}
        <motion.div
          animate={{ y: [0, -1400] }}
          transition={{ repeat: Infinity, duration: 30, ease: "linear" }}
          className="flex flex-col gap-5 hidden md:flex"
        >
          {[...col3, ...col3].map((review, i) => (
            <ReviewCard key={`col3-${i}-${review.id || review.name}`} review={review} />
          ))}
        </motion.div>
      </div>
    </section>
  );
}

function ReviewCard({ review }: { review: Review }) {
  return (
    <div className="bg-white/80 dark:bg-zinc-950/80 border border-black/5 dark:border-white/10 rounded-2xl p-6 shadow-sm hover:border-emerald-500/30 transition-all backdrop-blur-md flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-2">
          <StarRating rating={review.rating} />
          {review.metric && (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              {review.metric}
            </span>
          )}
        </div>

        <p className="text-foreground text-xs md:text-[13px] leading-relaxed font-medium mb-5">
          "{review.quote}"
        </p>
      </div>

      <div className="flex items-center gap-3 pt-3 border-t border-black/5 dark:border-white/5">
        <div className="w-9 h-9 rounded-full bg-emerald-500/10 border border-emerald-500/20 overflow-hidden flex items-center justify-center shrink-0">
          <img
            src={`https://api.dicebear.com/7.x/notionists/svg?seed=${encodeURIComponent(review.avatarSeed || review.name)}&backgroundColor=transparent`}
            alt={review.name}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        </div>
        <div className="truncate">
          <div className="flex items-center gap-1.5">
            <span className="font-bold text-xs text-foreground truncate">{review.name}</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
          </div>
          <span className="text-[11px] text-muted-foreground block truncate">{review.desk}</span>
        </div>
      </div>
    </div>
  );
}
