'use client';

import { motion } from 'framer-motion';

const brokersRow1 = ['Zerodha', 'Upstox', 'AngelOne', 'Groww', 'Fyers', 'Zerodha', 'Upstox', 'AngelOne', 'Groww', 'Fyers'];
const brokersRow2 = ['Binance', 'Bybit', 'KuCoin', 'OKX', 'Kraken', 'Binance', 'Bybit', 'KuCoin', 'OKX', 'Kraken'];

export function BrokerMarquee() {
  return (
    <section className="w-full py-12 sm:py-24 overflow-hidden relative flex flex-col gap-6 sm:gap-10 bg-zinc-50/50 dark:bg-zinc-900/10 border-y border-black/5 dark:border-white/5">
      <div className="absolute top-0 bottom-0 left-0 w-20 sm:w-32 md:w-64 bg-gradient-to-r from-background to-transparent z-10 pointer-events-none" />
      <div className="absolute top-0 bottom-0 right-0 w-20 sm:w-32 md:w-64 bg-gradient-to-l from-background to-transparent z-10 pointer-events-none" />
      
      <div className="text-center mb-2 sm:mb-4 relative z-20 px-4">
        <p className="text-xs sm:text-sm font-bold text-muted-foreground uppercase tracking-widest">Connects with 50+ Brokers & Exchanges</p>
      </div>

      <motion.div 
        animate={{ x: ['0%', '-50%'] }}
        transition={{ duration: 40, repeat: Infinity, ease: 'linear' }}
        className="flex gap-4 md:gap-8 w-max px-4"
      >
        {brokersRow1.map((broker, i) => (
          <div key={i} className="px-5 py-3.5 sm:px-8 sm:py-5 rounded-xl sm:rounded-2xl border border-black/5 dark:border-white/5 bg-white dark:bg-[#0a0a0a] shadow-sm flex items-center justify-center shrink-0 w-36 sm:w-48 md:w-64 transition-all hover:shadow-md hover:border-black/10 dark:hover:border-white/10 group">
            <span className="font-extrabold text-base sm:text-xl text-foreground/40 group-hover:text-foreground/80 transition-colors tracking-tight">{broker}</span>
          </div>
        ))}
      </motion.div>

      <motion.div 
        animate={{ x: ['-50%', '0%'] }}
        transition={{ duration: 35, repeat: Infinity, ease: 'linear' }}
        className="flex gap-4 md:gap-8 w-max px-4 -ml-16 sm:-ml-24"
      >
        {brokersRow2.map((broker, i) => (
          <div key={i} className="px-5 py-3.5 sm:px-8 sm:py-5 rounded-xl sm:rounded-2xl border border-black/5 dark:border-white/5 bg-white dark:bg-[#0a0a0a] shadow-sm flex items-center justify-center shrink-0 w-36 sm:w-48 md:w-64 transition-all hover:shadow-md hover:border-black/10 dark:hover:border-white/10 group">
            <span className="font-extrabold text-base sm:text-xl text-foreground/40 group-hover:text-foreground/80 transition-colors tracking-tight">{broker}</span>
          </div>
        ))}
      </motion.div>
    </section>
  );
}
