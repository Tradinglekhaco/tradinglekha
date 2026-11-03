'use client';

import { useRef, useMemo } from 'react';
import { motion, useInView } from 'framer-motion';

// Hardcoded pattern for "TRADINGLEKHA" across a 7x52 grid.
const pattern = [
  "111 110 010 110 1 1001 011 100 111 101 101 010",
  "010 101 101 101 1 1101 100 100 100 110 101 101",
  "010 110 111 101 1 1011 101 100 110 100 111 111",
  "010 101 101 101 1 1001 101 100 100 110 101 101",
  "010 101 101 110 1 1001 111 111 111 101 101 101"
];

// Convert to 7x52 matrix
const generateHeatmapData = () => {
  const data = Array.from({ length: 364 }).map((_, i) => ({ id: i, intensity: 0 }));
  
  // replace spaces with 0 to create the gaps between letters
  const parsedRows = pattern.map(row => row.replace(/s+/g, '0'));
  
  // Color ALL blocks dark green (3 or 4)
  for (let i = 0; i < 364; i++) {
    const rand = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
    data[i].intensity = rand > 0.5 ? 4 : 3;
  }

  // "carve out" the text by setting its pixels to 0 (dark/empty)
  const cols = parsedRows[0].length;
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < cols; c++) {
      const targetRow = r + 1;
      const targetCol = c + 3;
      const index = targetCol * 7 + targetRow;
      
      if (parsedRows[r][c] === '1') {
        data[index].intensity = 0;
      }
    }
  }

  return data;
};

export function CalendarHeatmapReveal() {
  const containerRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(containerRef, { once: true, margin: '-100px' });
  const data = useMemo(() => generateHeatmapData(), []);

  const intensityMap: Record<number, string> = {
    0: 'bg-zinc-100 dark:bg-zinc-800/40',
    1: 'bg-emerald-200 dark:bg-emerald-500/25 dark:border dark:border-emerald-500/35',
    2: 'bg-emerald-300 dark:bg-emerald-500/45 dark:border dark:border-emerald-500/45',
    3: 'bg-emerald-400 dark:bg-emerald-500/70 dark:border dark:border-emerald-400/60',
    4: 'bg-emerald-500 dark:bg-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.5)]',
  };

  return (
    <section className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 py-16 md:py-32">
      <style>{`
        @keyframes popIn {
          0% { opacity: 0; transform: scale(0.5); }
          100% { opacity: 1; transform: scale(1); }
        }
        .animate-pop {
          opacity: 0;
          animation: popIn 0.3s ease-out forwards;
        }
      `}</style>

      <div className="flex flex-col items-center">
        <div className="text-center mb-8 sm:mb-12">
           <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight mb-3 sm:mb-4 text-foreground">Consistency <span className="text-emerald-500">Visualized.</span></h2>
           <p className="text-sm sm:text-base md:text-lg text-muted-foreground">Every green square is a day you followed your rules. Build a streak you'll be afraid to break.</p>
        </div>
        
        <div 
          ref={containerRef} 
          className="w-full bg-secondary dark:bg-zinc-900 border border-border rounded-[24px] p-2 shadow-sm"
        >
          <div className="bg-card rounded-[20px] border border-border shadow-sm p-4 sm:p-8 min-h-[260px] sm:min-h-[300px] relative overflow-hidden flex flex-col justify-center">
            <div className="w-full overflow-x-auto pb-4 scrollbar-hide flex justify-start md:justify-center">
              <div className="grid grid-flow-col gap-[3px]" style={{ gridTemplateRows: 'repeat(7, minmax(0, 1fr))' }}>
                {data.map((day, i) => {
                  const col = Math.floor(i / 7);
                  const row = i % 7;
                  const delay = (col + row) * 0.012;

                  return (
                    <div
                      key={day.id}
                      style={{ animationDelay: `${delay}s` }}
                      className={`w-3 h-3 md:w-3.5 md:h-3.5 rounded-[2px] cursor-pointer transition-colors hover:ring-2 ring-emerald-400 ring-offset-1 dark:ring-offset-[#0a0a0a] ${intensityMap[day.intensity]} ${isInView ? "animate-pop" : "opacity-0"}`}
                    />
                  );
                })}
              </div>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-0 items-start sm:items-center justify-between mt-6 pt-6 border-t border-border text-xs font-medium text-muted-foreground">
               <div className="flex items-center gap-4">
                  <span>Total Trades: <strong className="text-foreground">1,248</strong></span>
                  <span>Win Rate: <strong className="text-foreground">62%</strong></span>
               </div>
               <div className="flex items-center gap-2">
                  <span>Less</span>
                  <div className="flex gap-1">
                     <div className="w-3 h-3 rounded-[2px] bg-zinc-100 dark:bg-zinc-800/40" />
                     <div className="w-3 h-3 rounded-[2px] bg-emerald-200 dark:bg-emerald-500/25 dark:border dark:border-emerald-500/35" />
                     <div className="w-3 h-3 rounded-[2px] bg-emerald-300 dark:bg-emerald-500/45 dark:border dark:border-emerald-500/45" />
                     <div className="w-3 h-3 rounded-[2px] bg-emerald-400 dark:bg-emerald-500/70 dark:border dark:border-emerald-400/60" />
                     <div className="w-3 h-3 rounded-[2px] bg-emerald-500 dark:bg-emerald-400" />
                  </div>
                  <span>More</span>
               </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
