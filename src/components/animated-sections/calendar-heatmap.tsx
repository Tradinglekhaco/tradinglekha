'use client';

import { useRef, useMemo } from 'react';
import { useInView } from 'framer-motion';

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
  const parsedRows = pattern.map(row => row.replace(/\s+/g, '0'));
  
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
  const isInView = useInView(containerRef, { once: true, margin: '-60px' });
  const data = useMemo(() => generateHeatmapData(), []);

  const intensityMap: Record<number, string> = {
    0: 'bg-zinc-100 dark:bg-zinc-800/40',
    1: 'bg-emerald-200 dark:bg-emerald-500/25 dark:border dark:border-emerald-500/35',
    2: 'bg-emerald-300 dark:bg-emerald-500/45 dark:border dark:border-emerald-500/45',
    3: 'bg-emerald-400 dark:bg-emerald-500/70 dark:border dark:border-emerald-400/60',
    4: 'bg-emerald-500 dark:bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.4)]',
  };

  return (
    <section className="w-full max-w-[1200px] mx-auto px-3 sm:px-6 py-12 md:py-28">
      <div className="flex flex-col items-center">
        <div className="text-center mb-6 sm:mb-12">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight mb-3 sm:mb-4 text-foreground">
            Consistency <span className="text-emerald-500">Visualized.</span>
          </h2>
          <p className="text-sm sm:text-base md:text-lg text-muted-foreground max-w-xl mx-auto">
            Every green square is a day you followed your rules. Build a streak you'll be afraid to break.
          </p>
        </div>
        
        <div 
          ref={containerRef} 
          className="w-full bg-secondary dark:bg-zinc-900 border border-border rounded-2xl sm:rounded-[24px] p-1.5 sm:p-2 shadow-sm"
        >
          <div className="bg-card rounded-xl sm:rounded-[20px] border border-border shadow-sm p-3 sm:p-6 md:p-8 min-h-[220px] sm:min-h-[280px] relative overflow-hidden flex flex-col justify-center">
            
            {/* 100% Fit container without horizontal scroll on mobile */}
            <div className="w-full flex justify-center items-center overflow-hidden py-1 sm:py-2">
              <div 
                className={`grid grid-flow-col gap-[1px] min-[390px]:gap-[1.5px] sm:gap-[2px] md:gap-[2.5px] lg:gap-[3px] transition-all duration-700 ease-out ${
                  isInView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"
                }`}
                style={{ 
                  gridTemplateRows: 'repeat(7, minmax(0, 1fr))',
                  willChange: 'opacity, transform',
                }}
              >
                {data.map((day) => (
                  <div
                    key={day.id}
                    className={`w-[4.2px] h-[4.2px] min-[380px]:w-[4.8px] min-[380px]:h-[4.8px] sm:w-2 sm:h-2 md:w-3 md:h-3 lg:w-3.5 lg:h-3.5 rounded-[1px] sm:rounded-[2px] transition-colors hover:ring-2 ring-emerald-400 ring-offset-1 dark:ring-offset-[#0a0a0a] ${intensityMap[day.intensity]}`}
                  />
                ))}
              </div>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-0 items-start sm:items-center justify-between mt-5 pt-4 sm:pt-6 border-t border-border text-xs font-medium text-muted-foreground">
              <div className="flex items-center gap-4 text-[11px] sm:text-xs">
                <span>Total Trades: <strong className="text-foreground">1,248</strong></span>
                <span>Win Rate: <strong className="text-foreground">62%</strong></span>
              </div>
              <div className="flex items-center gap-2 text-[11px] sm:text-xs">
                <span>Less</span>
                <div className="flex gap-1">
                  <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-[2px] bg-zinc-100 dark:bg-zinc-800/40" />
                  <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-[2px] bg-emerald-200 dark:bg-emerald-500/25 dark:border dark:border-emerald-500/35" />
                  <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-[2px] bg-emerald-300 dark:bg-emerald-500/45 dark:border dark:border-emerald-500/45" />
                  <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-[2px] bg-emerald-400 dark:bg-emerald-500/70 dark:border dark:border-emerald-400/60" />
                  <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-[2px] bg-emerald-500 dark:bg-emerald-400" />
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
