'use client';
import { WordScrub } from '@/components/motion/word-scrub';

export function StatementSection() {
  return (
    <section className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 py-16 md:py-40 flex flex-col md:flex-row gap-8 md:gap-12 items-center">
      <div className="w-full md:w-1/3 flex justify-start md:justify-center">
        {/* Floating Avatar Chip with pure CSS transform float */}
        <div className="bg-white dark:bg-zinc-900 border border-black/5 dark:border-white/10 rounded-full p-2 pr-6 flex items-center gap-4 shadow-xl transition-transform hover:-translate-y-1 duration-300">
          <div className="flex -space-x-3">
            <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-950/60 border-2 border-white dark:border-zinc-900 flex items-center justify-center overflow-hidden">
              <svg viewBox="0 0 36 36" fill="none" className="w-full h-full" aria-label="Trader Avatar 1">
                <rect width="36" height="36" fill="#D1FAE5" className="dark:opacity-30" />
                <circle cx="18" cy="13" r="5.5" fill="#059669" />
                <path d="M7 32C7 25.5 11.9 20.5 18 20.5C24.1 20.5 29 25.5 29 32" fill="#059669" />
              </svg>
            </div>
            <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-950/60 border-2 border-white dark:border-zinc-900 flex items-center justify-center overflow-hidden">
              <svg viewBox="0 0 36 36" fill="none" className="w-full h-full" aria-label="Trader Avatar 2">
                <rect width="36" height="36" fill="#DBEAFE" className="dark:opacity-30" />
                <circle cx="18" cy="13" r="5.5" fill="#2563EB" />
                <path d="M7 32C7 25.5 11.9 20.5 18 20.5C24.1 20.5 29 25.5 29 32" fill="#2563EB" />
              </svg>
            </div>
            <div className="w-10 h-10 rounded-full bg-purple-100 dark:bg-purple-950/60 border-2 border-white dark:border-zinc-900 flex items-center justify-center overflow-hidden">
              <svg viewBox="0 0 36 36" fill="none" className="w-full h-full" aria-label="Trader Avatar 3">
                <rect width="36" height="36" fill="#F3E8FF" className="dark:opacity-30" />
                <circle cx="18" cy="13" r="5.5" fill="#9333EA" />
                <path d="M7 32C7 25.5 11.9 20.5 18 20.5C24.1 20.5 29 25.5 29 32" fill="#9333EA" />
              </svg>
            </div>
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-bold text-foreground">Join 10,000+ traders</span>
            <span className="text-xs text-muted-foreground">Leveling up their edge.</span>
          </div>
        </div>
      </div>
      <div className="w-full md:w-2/3">
        <WordScrub text="Trading is hard. Managing your data shouldn't be. Tradinglekha brings institutional-grade analytics to retail traders in one seamless experience." />
      </div>
    </section>
  );
}
