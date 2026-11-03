'use client';
import { motion } from 'framer-motion';
import { WordScrub } from '@/components/motion/word-scrub';
export function StatementSection() {
  return (
    <section className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 py-16 md:py-40 flex flex-col md:flex-row gap-8 md:gap-12 items-center">
      <div className="w-full md:w-1/3 flex justify-start md:justify-center">
        {/* Floating Avatar Chip */}
        <motion.div
          animate={{ y: [0, -10, 0] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          className="bg-white dark:bg-zinc-900 border border-black/5 dark:border-white/10 rounded-full p-2 pr-6 flex items-center gap-4 shadow-xl"
        >
          <div className="flex -space-x-3">
            <div className="w-10 h-10 rounded-full bg-emerald-100 border-2 border-white dark:border-zinc-900 flex items-center justify-center overflow-hidden"><img src="https://api.dicebear.com/7.x/notionists/svg?seed=Felix&backgroundColor=transparent" alt="Trader" className="w-full h-full object-cover" /></div>
            <div className="w-10 h-10 rounded-full bg-blue-100 border-2 border-white dark:border-zinc-900 flex items-center justify-center overflow-hidden"><img src="https://api.dicebear.com/7.x/notionists/svg?seed=Alex&backgroundColor=transparent" alt="Trader" className="w-full h-full object-cover" /></div>
            <div className="w-10 h-10 rounded-full bg-purple-100 border-2 border-white dark:border-zinc-900 flex items-center justify-center overflow-hidden"><img src="https://api.dicebear.com/7.x/notionists/svg?seed=Sam&backgroundColor=transparent" alt="Trader" className="w-full h-full object-cover" /></div>
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-bold text-foreground">Join 10,000+ traders</span>
            <span className="text-xs text-muted-foreground">Leveling up their edge.</span>
          </div>
        </motion.div>
      </div>
      <div className="w-full md:w-2/3">
        <WordScrub text="Trading is hard. Managing your data shouldn't be. Tradinglekha brings institutional-grade analytics to retail traders in one seamless experience." />
      </div>
    </section>
  );
}
