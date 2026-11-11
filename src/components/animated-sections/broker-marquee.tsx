'use client';

const brokersRow1 = ['Zerodha', 'Upstox', 'AngelOne', 'Groww', 'Fyers', 'Zerodha', 'Upstox', 'AngelOne', 'Groww', 'Fyers'];
const brokersRow2 = ['Binance', 'Bybit', 'KuCoin', 'OKX', 'Kraken', 'Binance', 'Bybit', 'KuCoin', 'OKX', 'Kraken'];

export function BrokerMarquee() {
  return (
    <section className="w-full py-12 sm:py-20 overflow-hidden relative flex flex-col gap-6 sm:gap-8 bg-zinc-50/50 dark:bg-zinc-900/10 border-y border-black/5 dark:border-white/5">
      <style>{`
        @keyframes marqueeScrollLeft {
          0% { transform: translate3d(0, 0, 0); }
          100% { transform: translate3d(-50%, 0, 0); }
        }
        @keyframes marqueeScrollRight {
          0% { transform: translate3d(-50%, 0, 0); }
          100% { transform: translate3d(0, 0, 0); }
        }
        .marquee-row-1 {
          animation: marqueeScrollLeft 38s linear infinite;
          will-change: transform;
        }
        .marquee-row-2 {
          animation: marqueeScrollRight 34s linear infinite;
          will-change: transform;
        }
      `}</style>

      <div className="absolute top-0 bottom-0 left-0 w-16 sm:w-32 md:w-64 bg-gradient-to-r from-background to-transparent z-10 pointer-events-none" />
      <div className="absolute top-0 bottom-0 right-0 w-16 sm:w-32 md:w-64 bg-gradient-to-l from-background to-transparent z-10 pointer-events-none" />
      
      <div className="text-center mb-1 sm:mb-2 relative z-20 px-4">
        <p className="text-xs sm:text-sm font-bold text-muted-foreground uppercase tracking-widest">
          Connects with 50+ Brokers & Exchanges
        </p>
      </div>

      <div className="flex gap-4 md:gap-8 w-max px-4 marquee-row-1">
        {brokersRow1.map((broker, i) => (
          <div
            key={i}
            className="px-5 py-3 sm:px-7 sm:py-4 rounded-xl sm:rounded-2xl border border-black/5 dark:border-white/5 bg-white dark:bg-[#0a0a0a] shadow-xs flex items-center justify-center shrink-0 w-36 sm:w-48 md:w-60 transition-all hover:shadow-md hover:border-black/10 dark:hover:border-white/10 group"
          >
            <span className="font-extrabold text-sm sm:text-lg text-foreground/45 group-hover:text-foreground/80 transition-colors tracking-tight">
              {broker}
            </span>
          </div>
        ))}
      </div>

      <div className="flex gap-4 md:gap-8 w-max px-4 -ml-16 sm:-ml-24 marquee-row-2">
        {brokersRow2.map((broker, i) => (
          <div
            key={i}
            className="px-5 py-3 sm:px-7 sm:py-4 rounded-xl sm:rounded-2xl border border-black/5 dark:border-white/5 bg-white dark:bg-[#0a0a0a] shadow-xs flex items-center justify-center shrink-0 w-36 sm:w-48 md:w-60 transition-all hover:shadow-md hover:border-black/10 dark:hover:border-white/10 group"
          >
            <span className="font-extrabold text-sm sm:text-lg text-foreground/45 group-hover:text-foreground/80 transition-colors tracking-tight">
              {broker}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
