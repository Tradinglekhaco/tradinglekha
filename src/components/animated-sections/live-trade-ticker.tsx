'use client';

const trades = [
  { pair: 'NIFTY50', pnl: '+450.00', type: 'LONG', time: '2m ago', isWin: true },
  { pair: 'BANKNIFTY', pnl: '-120.50', type: 'SHORT', time: '5m ago', isWin: false },
  { pair: 'RELIANCE', pnl: '+890.25', type: 'LONG', time: '12m ago', isWin: true },
  { pair: 'HDFCBANK', pnl: '+2,100.00', type: 'LONG', time: '15m ago', isWin: true },
  { pair: 'INFY', pnl: '-450.00', type: 'SHORT', time: '22m ago', isWin: false },
];

export function LiveTradeTicker() {
  return (
    <section className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 py-12 md:py-28 overflow-hidden">
      <style>{`
        @keyframes verticalTickerScroll {
          0% {
            transform: translate3d(0, 0, 0);
          }
          100% {
            transform: translate3d(0, -50%, 0);
          }
        }
        .ticker-continuous-scroll {
          animation: verticalTickerScroll 22s linear infinite;
          will-change: transform;
        }
      `}</style>

      <div className="w-full bg-secondary dark:bg-zinc-900 rounded-2xl sm:rounded-[24px] border border-border p-1.5 sm:p-2 shadow-sm">
        <div className="bg-card rounded-xl sm:rounded-[20px] border border-border p-5 sm:p-8 md:p-14 flex flex-col md:flex-row gap-8 md:gap-16 items-center shadow-sm">
          
          <div className="w-full md:w-1/2">
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight mb-4 sm:mb-6 text-foreground">
              Your next trade.<br/>
              <span className="text-emerald-500">Analyzed automatically.</span>
            </h2>
            <p className="text-sm sm:text-base md:text-lg text-muted-foreground leading-relaxed">
              Every trade logged across your broker accounts is instantly synced, analyzed, and categorized. Watch your edge play out in real-time without ever touching a spreadsheet.
            </p>
          </div>
          
          <div className="w-full md:w-1/2 relative h-[320px] sm:h-[380px] md:h-[460px] flex justify-center items-center overflow-hidden">
            
            {/* Fading masks relative to card */}
            <div className="absolute top-0 w-full h-24 sm:h-32 bg-gradient-to-b from-card to-transparent z-10 pointer-events-none" />
            <div className="absolute bottom-0 w-full h-24 sm:h-32 bg-gradient-to-t from-card to-transparent z-10 pointer-events-none" />
            
            <div className="w-full max-w-md flex flex-col gap-4 relative overflow-hidden">
              {/* GPU-composited pure CSS scroll - zero main thread CPU */}
              <div className="flex flex-col ticker-continuous-scroll">
                {[...trades, ...trades].map((trade, i) => (
                  <div key={i} className="w-full mb-3.5 bg-background border border-border/50 rounded-2xl p-4 sm:p-5 flex items-center justify-between shadow-xs">
                    <div className="flex items-center gap-3.5">
                      <div className={"w-2 h-2 rounded-full shrink-0 " + (trade.isWin ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]' : 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.8)]')} />
                      <div className="flex flex-col">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-foreground text-sm sm:text-base">{trade.pair}</span>
                          <span className={"px-1.5 py-0.5 rounded text-[10px] font-bold " + (trade.type === 'LONG' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500')}>
                            {trade.type}
                          </span>
                        </div>
                        <span className="text-[11px] text-muted-foreground font-medium">{trade.time}</span>
                      </div>
                    </div>
                    <div className={"font-bold text-base sm:text-lg tabular-nums " + (trade.isWin ? 'text-emerald-500' : 'text-rose-500')}>
                      {trade.pnl}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
