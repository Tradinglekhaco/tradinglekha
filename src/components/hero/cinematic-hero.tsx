'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { MagneticButton } from '@/components/motion/magnetic-button';
import { markLandingDashboardEntry } from '@/components/welcome-splash';
import { TextMorph } from '@/components/forgeui/text-morph';

const HERO_MOTTOS = [
  { highlight: 'Find', rest: 'your flaws' },
  { highlight: 'Stop', rest: 'being the liquidity' },
  { highlight: 'Master', rest: 'your discipline' },
  { highlight: 'Protect', rest: 'your mental capital' },
  { highlight: 'Scale', rest: 'what actually works' },
];

const HERO_HIGHLIGHTS = HERO_MOTTOS.map((m) => m.highlight);
const HERO_RESTS = HERO_MOTTOS.map((m) => m.rest);

export function CinematicHero({ user }: { user: any }) {
  const [isLoggedIn, setIsLoggedIn] = useState(!!user);
  const [mottoIndex, setMottoIndex] = useState(0);

  // Morph automatically on a smooth timer
  useEffect(() => {
    const interval = setInterval(() => {
      setMottoIndex((prev) => (prev + 1) % HERO_MOTTOS.length);
    }, 3500);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (user) {
      setIsLoggedIn(true);
      return;
    }
    const cachedUser =
      typeof window !== 'undefined' &&
      (localStorage.getItem('tradinglekha_user') ||
        localStorage.getItem('tradinglekha_tier') ||
        localStorage.getItem('tradinglekha_user_profiles'));
    if (cachedUser) {
      setIsLoggedIn(true);
    }
  }, [user]);

  return (
    <div className="relative w-full z-10">
      <div className="relative w-full flex flex-col items-center justify-center pt-28 sm:pt-36 md:pt-40 pb-3 pointer-events-auto z-0">
        <motion.section className="w-full max-w-[1200px] px-4 sm:px-6 flex flex-col items-center text-center pointer-events-auto relative">
          {/* Auto-Morphing Single-Line Motto Headline */}
          <div className="mb-6 sm:mb-8 flex flex-col items-center justify-center select-none">
            <h1 className="inline-flex flex-wrap sm:flex-nowrap items-baseline justify-center gap-x-2 sm:gap-x-3 px-2 tracking-tight text-zinc-900 dark:text-white leading-[1.1]">
              <span
                aria-hidden="true"
                className="text-3xl sm:text-5xl md:text-6xl font-black text-zinc-400/70 dark:text-zinc-600"
              >
                &ldquo;
              </span>

              <TextMorph
                words={HERO_HIGHLIGHTS}
                activeIndex={mottoIndex}
                prefix={null}
                charClassName="text-3xl sm:text-5xl md:text-[58px] lg:text-[68px] font-extrabold tracking-tighter text-emerald-500 inline-block"
              />

              <TextMorph
                words={HERO_RESTS}
                activeIndex={mottoIndex}
                prefix={null}
                charClassName="text-3xl sm:text-5xl md:text-[58px] lg:text-[68px] font-bold tracking-tighter text-zinc-900 dark:text-white inline-block"
              />

              <span
                aria-hidden="true"
                className="text-3xl sm:text-5xl md:text-6xl font-black text-zinc-900 dark:text-white"
              >
                &rdquo;
              </span>
            </h1>
          </div>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.15, ease: 'easeOut' }}
            className="text-sm sm:text-lg md:text-[19px] text-zinc-500 dark:text-zinc-400 max-w-2xl mb-7 sm:mb-9 leading-relaxed font-medium"
          >
            A{' '}
            <span className="underline decoration-emerald-500/80 underline-offset-4 font-semibold text-zinc-900 dark:text-zinc-100">
              FREE trading journal.
            </span>{' '}
            Import broker CSVs in seconds, score your 6-pillar execution discipline, and uncover where you actually win or lose.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.22, ease: 'easeOut' }}
            className="flex flex-col sm:flex-row items-center gap-3 sm:gap-4 w-full sm:w-auto"
          >
            <MagneticButton>
              {isLoggedIn ? (
                <Link
                  href="/dashboard"
                  onClick={() => markLandingDashboardEntry()}
                  className="w-full sm:w-auto bg-emerald-500 hover:bg-emerald-600 text-white rounded-full px-7 py-3.5 font-bold tracking-tight text-[15px] hover:scale-105 transition-all shadow-[0_8px_30px_rgb(16,185,129,0.3)] inline-flex items-center justify-center gap-2.5"
                >
                  <span>Open the journal</span>
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-white/20">
                    <ArrowRight size={13} />
                  </span>
                </Link>
              ) : (
                <Link
                  href="/auth/signup"
                  className="w-full sm:w-auto bg-emerald-500 hover:bg-emerald-600 text-white rounded-full px-7 py-3.5 font-bold tracking-tight text-[15px] hover:scale-105 transition-all shadow-[0_8px_30px_rgb(16,185,129,0.3)] inline-flex items-center justify-center gap-2.5"
                >
                  <span>Get Started</span>
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-white/20">
                    <ArrowRight size={13} />
                  </span>
                </Link>
              )}
            </MagneticButton>
            <MagneticButton>
              <Link
                href="/#features"
                onClick={(e) => {
                  const el = document.getElementById('features');
                  if (el) {
                    e.preventDefault();
                    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    window.history.replaceState(null, '', '/#features');
                  }
                }}
                className="w-full sm:w-auto bg-white/80 dark:bg-zinc-900/70 backdrop-blur-md text-zinc-900 dark:text-white rounded-full px-7 py-3.5 font-semibold tracking-tight text-[15px] border border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/10 transition-all inline-flex items-center justify-center shadow-xs cursor-pointer"
              >
                See it work
              </Link>
            </MagneticButton>
          </motion.div>

          {/* Compact Trust & Platform Highlights */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.3, ease: 'easeOut' }}
            className="mt-7 sm:mt-8 flex flex-wrap items-center justify-center gap-6 sm:gap-10 text-center"
          >
            <div>
              <div className="text-sm sm:text-base font-bold text-zinc-900 dark:text-white">6-Pillar</div>
              <div className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400">discipline score</div>
            </div>
            <div>
              <div className="text-sm sm:text-base font-bold text-zinc-900 dark:text-white">Advanced Analytics</div>
              <div className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400">leaks &amp; R-multiples</div>
            </div>
            <div>
              <div className="text-sm sm:text-base font-bold text-zinc-900 dark:text-white">INR &amp; USD</div>
              <div className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400">multi-market P&amp;L</div>
            </div>
          </motion.div>
        </motion.section>
      </div>
    </div>
  );
}
