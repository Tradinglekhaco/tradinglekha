'use client';


import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';
import { Play } from 'lucide-react';
import { MagneticButton } from '@/components/motion/magnetic-button';
import { PredictiveArc } from '../ui/predictive-arc';
import { markLandingDashboardEntry } from '@/components/welcome-splash';


// Helper for word-by-word reveal with real whitespace for accessibility and SEO
const WordReveal = ({ text, delay = 0 }: { text: string; delay?: number }) => {
  const words = text.split(' ');
  return (
    <span className="inline" aria-label={text}>
      {words.map((word, i) => (
        <span key={i} className="inline-block overflow-hidden align-bottom pb-2 -mb-2">
          <motion.span
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{
              duration: 0.45,
              ease: [0.16, 1, 0.3, 1],
              delay: delay + i * 0.02,
            }}
            className="inline-block"
          >
            {word}
          </motion.span>
          {i < words.length - 1 && <span className="inline-block w-[0.25em]">&nbsp;</span>}
        </span>
      ))}
    </span>
  );
};

export function CinematicHero({ user }: { user: any }) {
  const [isLoggedIn, setIsLoggedIn] = useState(!!user);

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
      <div className="fixed inset-0 pointer-events-none z-[-2]">
        <PredictiveArc />
      </div>

      {/* Sticky Text Section on desktop, Natural flow on mobile */}
      <div className="relative min-h-[82vh] md:sticky md:top-0 md:h-screen w-full flex flex-col items-center justify-start pt-28 sm:pt-36 md:pt-[22vh] pb-12 md:pb-0 pointer-events-auto z-0">
        <motion.section 
          className="w-full max-w-[1200px] px-4 sm:px-6 flex flex-col items-center text-center pointer-events-auto relative"
        >
          <h1 className="text-4xl sm:text-6xl md:text-[80px] lg:text-[90px] font-bold tracking-tighter leading-[1.1] text-zinc-900 dark:text-white max-w-5xl mb-4 sm:mb-8">
            <WordReveal text="The trading copilot" delay={0.05} /> <br className="hidden md:block"/>
            <span className="relative inline-block mt-1 sm:mt-2">
              <motion.span 
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.5, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="absolute inset-0 bg-emerald-500/10 dark:bg-emerald-500/20 rounded-xl -z-10 origin-left"
              />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-500 to-teal-400 px-2 sm:px-4">
                <WordReveal text="that never sleeps." delay={0.15} />
              </span>
            </span>
          </h1>
          
          <motion.p 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.25, ease: 'easeOut' }}
            className="text-sm sm:text-lg md:text-xl text-zinc-500 dark:text-zinc-400 max-w-2xl mb-6 sm:mb-12 leading-relaxed font-medium"
          >
            Log your trades instantly, discover hidden patterns in your data, and let AI tell you exactly when to step away from the charts.
          </motion.p>
          
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.3, ease: 'easeOut' }}
            className="flex flex-col sm:flex-row items-center gap-3 sm:gap-4 w-full sm:w-auto"
          >
            <MagneticButton>
              {isLoggedIn ? (
                <Link href="/dashboard" onClick={() => markLandingDashboardEntry()} className="w-full sm:w-auto bg-emerald-500 text-white rounded-full px-8 py-3.5 sm:py-4 font-bold tracking-tight text-[15px] hover:bg-emerald-600 transition-all shadow-[0_8px_30px_rgb(16,185,129,0.3)] inline-flex items-center justify-center">
                  Dashboard
                </Link>
              ) : (
                <Link href="/auth/signup" className="w-full sm:w-auto bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 rounded-full px-8 py-3.5 sm:py-4 font-bold tracking-tight text-[15px] hover:scale-105 transition-transform shadow-[0_8px_30px_rgb(0,0,0,0.12)] inline-flex items-center justify-center">
                  Get Started
                </Link>
              )}
            </MagneticButton>
            <MagneticButton>
              <Link
                href="/#features"
                className="w-full sm:w-auto bg-transparent text-zinc-900 dark:text-white rounded-full px-8 py-3.5 sm:py-4 font-bold tracking-tight text-[15px] border border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/5 transition-colors inline-flex items-center justify-center gap-2"
              >
                <Play size={16} className="fill-current" /> Explore Demos
              </Link>
            </MagneticButton>
          </motion.div>
        </motion.section>
      </div>

      {/* Dashboard Image / Discipline Board Mockup */}
      <div className="relative z-20 w-full flex flex-col items-center justify-center pointer-events-none mt-10 sm:mt-12 md:mt-[65vh] pb-8 md:pb-[10vh]">
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="w-full max-w-[1300px] px-3 sm:px-6 pointer-events-auto"
        >
          <div className="relative rounded-2xl sm:rounded-[2.5rem] border border-black/5 dark:border-white/10 bg-white/40 dark:bg-zinc-950/40 backdrop-blur-2xl p-2 sm:p-3 md:p-4 shadow-[0_20px_50px_rgb(0,0,0,0.1)] dark:shadow-[0_20px_50px_rgb(0,0,0,0.3)] mx-auto overflow-hidden">
            <div className="rounded-xl sm:rounded-[2rem] overflow-hidden border border-black/5 dark:border-white/10 bg-background dark:bg-zinc-950 relative flex flex-col">
              
              {/* Browser Header */}
              <div className="h-9 sm:h-10 md:h-12 border-b border-border/50 dark:border-white/10 flex items-center px-3 sm:px-4 md:px-6 gap-2 bg-secondary/50 dark:bg-zinc-900/50 shrink-0">
                <div className="flex gap-1.5">
                  <div className="w-2 sm:w-2.5 h-2 sm:h-2.5 md:w-3 md:h-3 rounded-full bg-zinc-300 dark:bg-zinc-700" />
                  <div className="w-2 sm:w-2.5 h-2 sm:h-2.5 md:w-3 md:h-3 rounded-full bg-zinc-300 dark:bg-zinc-700" />
                  <div className="w-2 sm:w-2.5 h-2 sm:h-2.5 md:w-3 md:h-3 rounded-full bg-zinc-300 dark:bg-zinc-700" />
                </div>
                <div className="mx-auto flex items-center justify-center bg-background dark:bg-zinc-950 rounded-md px-3 sm:px-6 md:px-32 py-0.5 sm:py-1 border border-border/50 dark:border-white/5">
                  <span className="text-[10px] sm:text-[11px] text-muted-foreground font-mono">tradinglekha.com/dashboard</span>
                </div>
              </div>
              
              {/* Image: Actual Dashboard image in 16:9 ratio with zero clipping on sides */}
              <div className="w-full relative aspect-[16/9] bg-[#09090B]">
                <Image 
                  src="/images/dashboard-light.png" 
                  alt="Tradinglekha Analytics Dashboard Preview" 
                  fill 
                  sizes="(max-width: 768px) 100vw, (max-width: 1280px) 90vw, 1300px"
                  className="object-contain object-top dark:hidden"
                  priority
                />
                <Image 
                  src="/images/dashboard-dark.png" 
                  alt="Tradinglekha Analytics Dashboard Preview Dark" 
                  fill 
                  sizes="(max-width: 768px) 100vw, (max-width: 1280px) 90vw, 1300px"
                  className="object-contain object-top hidden dark:block"
                  priority
                />
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

