'use client';

import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';

export function EquityCurveDraw() {
  const containerRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(containerRef, { once: true, margin: '-100px' });

  const pathData = "M 0 350 C 100 350, 150 250, 200 280 C 250 310, 300 150, 400 180 C 500 210, 550 50, 650 90 C 700 110, 750 40, 800 40 L 800 400 L 0 400 Z";
  const strokePathData = "M 0 350 C 100 350, 150 250, 200 280 C 250 310, 300 150, 400 180 C 500 210, 550 50, 650 90 C 700 110, 750 40, 800 40";

  return (
    <section className="w-full max-w-[1200px] mx-auto px-6 py-32">
      <div className="flex flex-col md:flex-row gap-16 items-center">
        <div className="w-full md:w-1/3">
          <h2 className="text-4xl md:text-5xl font-bold tracking-tight mb-6 text-foreground">Your edge, <span className="text-emerald-500">quantified.</span></h2>
          <p className="text-lg text-muted-foreground leading-relaxed">Watch your equity curve grow as our AI cuts out the noise and forces you to focus only on the setups that actually work.</p>
        </div>
        
        <div className="w-full md:w-2/3 bg-secondary rounded-[24px] border border-border p-2 shadow-sm">
          <div ref={containerRef} className="w-full h-[300px] md:h-[450px] relative bg-card border border-border rounded-[20px] overflow-hidden shadow-sm flex flex-col">
            
            <div className="flex justify-between items-center px-6 py-4 border-b border-border z-20 bg-card/80 backdrop-blur-sm">
              <div>
                <h3 className="text-sm font-bold text-foreground">Cumulative Net PnL</h3>
                <p className="text-2xl font-black text-emerald-500">+\,250.00</p>
              </div>
              <div className="bg-muted px-3 py-1.5 rounded-md text-xs font-medium text-foreground border border-border">
                All Time
              </div>
            </div>

            <div className="flex-1 relative">
              <div className="absolute inset-0 opacity-10 dark:opacity-20 bg-[linear-gradient(to_right,#808080_1px,transparent_1px),linear-gradient(to_bottom,#808080_1px,transparent_1px)] bg-[size:40px_40px]" />
              
              <svg viewBox="0 0 800 400" className="w-full h-full preserve-3d" preserveAspectRatio="none">
                <motion.path
                  d={pathData}
                  fill="url(#equityGrad)"
                  initial={{ opacity: 0 }}
                  animate={isInView ? { opacity: 1 } : { opacity: 0 }}
                  transition={{ duration: 1.5, delay: 1 }}
                />
                <motion.path
                  d={strokePathData}
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="6"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={isInView ? { pathLength: 1 } : { pathLength: 0 }}
                  transition={{ duration: 2.5, ease: [0.16, 1, 0.3, 1] }}
                />
                <defs>
                  <linearGradient id="equityGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity="0.4" />
                    <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
                  </linearGradient>
                </defs>
              </svg>
              
              {[
                { x: '25%', y: '68%', label: 'Breakout' },
                { x: '50%', y: '45%', label: 'Pullback' },
                { x: '81%', y: '23%', label: 'Reversal' }
              ].map((pos, i) => (
                <motion.div
                  key={i}
                  initial={{ scale: 0, opacity: 0 }}
                  animate={isInView ? { scale: 1, opacity: 1 } : { scale: 0, opacity: 0 }}
                  transition={{ delay: 1.2 + (i * 0.4), type: 'spring' }}
                  className="absolute group flex flex-col items-center"
                  style={{ left: pos.x, top: pos.y, transform: 'translate(-50%, -50%)' }}
                >
                  <div className="w-3 h-3 md:w-4 md:h-4 bg-white border-[3px] border-emerald-500 rounded-full shadow-[0_0_15px_rgba(16,185,129,0.5)] z-10" />
                  <div className="absolute top-6 px-2 py-1 rounded bg-black/80 text-white text-[10px] font-bold opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                    {pos.label}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
