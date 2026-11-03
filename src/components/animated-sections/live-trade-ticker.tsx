'use client';

import { motion } from 'framer-motion';

const trades = [
  { pair: 'NIFTY50', pnl: '+450.00', type: 'LONG', time: '2m ago', isWin: true },
  { pair: 'BANKNIFTY', pnl: '-120.50', type: 'SHORT', time: '5m ago', isWin: false },
  { pair: 'RELIANCE', pnl: '+890.25', type: 'LONG', time: '12m ago', isWin: true },
  { pair: 'HDFCBANK', pnl: '+2,100.00', type: 'LONG', time: '15m ago', isWin: true },
  { pair: 'INFY', pnl: '-450.00', type: 'SHORT', time: '22m ago', isWin: false },
];

export function LiveTradeTicker() {
  return (
    <section className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 py-16 md:py-32 overflow-hidden">
      <div className="w-full bg-secondary dark:bg-zinc-900 rounded-2xl sm:rounded-[24px] border border-border p-1.5 sm:p-2 shadow-sm">
        <div className="bg-card rounded-xl sm:rounded-[20px] border border-border p-5 sm:p-8 md:p-16 flex flex-col md:flex-row gap-8 md:gap-16 items-center shadow-sm">
          
          <div className="w-full md:w-1/2">
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight mb-4 sm:mb-6 text-foreground">Your next trade.<br/><span className="text-emerald-500">Analyzed automatically.</span></h2>
            <p className="text-sm sm:text-base md:text-lg text-muted-foreground leading-relaxed">Every trade logged across your broker accounts is instantly synced, analyzed, and categorized. Watch your edge play out in real-time without ever touching a spreadsheet.</p>
          </div>
          
          <div className="w-full md:w-1/2 relative h-[340px] sm:h-[400px] md:h-[500px] flex justify-center items-center overflow-hidden">
            
            {/* Fading masks relative to card */}
            <div className="absolute top-0 w-full h-32 bg-gradient-to-b from-card to-transparent z-10 pointer-events-none" />
            <div className="absolute bottom-0 w-full h-32 bg-gradient-to-t from-card to-transparent z-10 pointer-events-none" />
            
            <div className="w-full max-w-md flex flex-col gap-4 relative">
              <motion.div
                animate={{ y: ['0%', '-50%'] }}
                transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
                className="flex flex-col"
              >
                {[...trades, ...trades].map((trade, i) => {
                  return (
                    <div key={i} className="w-full mb-4 bg-background border border-border/50 rounded-[20px] p-5 flex items-center justify-between shadow-sm">
                      <div className="flex items-center gap-4">
                        <div className={"w-2 h-2 rounded-full " + (trade.isWin ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]' : 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.8)]')} />
                        <div className="flex flex-col">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-foreground">{trade.pair}</span>
                            <span className={"px-1.5 py-0.5 rounded text-[10px] font-bold " + (trade.type === 'LONG' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500')}>
                              {trade.type}
                            </span>
                          </div>
                          <span className="text-xs text-muted-foreground font-medium">{trade.time}</span>
                        </div>
                      </div>
                      <div className={"font-bold text-lg " + (trade.isWin ? 'text-emerald-500' : 'text-rose-500')}>
                        {trade.pnl}
                      </div>
                    </div>
                  );
                })}
              </motion.div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
