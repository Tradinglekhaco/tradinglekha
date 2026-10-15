'use client';

import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { Check } from 'lucide-react';

const checks = [
  'Pre-market routine completed',
  'Risk per trade < 2%',
  'No revenge trading',
  'Followed setup criteria perfectly'
];

export function DisciplineScoreRing() {
  const containerRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(containerRef, { once: true, margin: '-100px' });
  
  const radius = 80;
  const circumference = 2 * Math.PI * radius;

  return (
    <section className="w-full max-w-[1200px] mx-auto px-6 py-32">
      <div className="flex flex-col md:flex-row gap-16 items-center bg-[#0a0a0a] rounded-[2.5rem] p-12 text-white shadow-2xl relative overflow-hidden">
        
        {/* Abstract background shapes */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-[80px] pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-emerald-500/5 rounded-full blur-[80px] pointer-events-none" />

        <div ref={containerRef} className="w-full md:w-1/2 flex justify-center relative">
          {/* Animated Ring */}
          <div className="relative w-64 h-64 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90 filter drop-shadow-[0_0_15px_rgba(16,185,129,0.3)]">
              <circle
                cx="128" cy="128" r="80"
                stroke="rgba(255,255,255,0.05)"
                strokeWidth="12"
                fill="none"
              />
              <motion.circle
                cx="128" cy="128" r="80"
                stroke="url(#ringGrad)"
                strokeWidth="12"
                fill="none"
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={isInView ? { strokeDashoffset: circumference * 0.15 } : { strokeDashoffset: circumference }}
                transition={{ duration: 2.5, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
                strokeLinecap="round"
              />
              <defs>
                <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#10b981" />
                  <stop offset="100%" stopColor="#34d399" />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-6xl font-bold tracking-tighter">85<span className="text-2xl text-emerald-500">%</span></span>
              <span className="text-xs text-zinc-400 uppercase tracking-widest mt-2 font-bold">Discipline</span>
            </div>
          </div>
        </div>

        <div className="w-full md:w-1/2 flex flex-col gap-6 z-10">
          <div>
            <h2 className="text-4xl md:text-5xl font-bold tracking-tight mb-4 text-white">Discipline <span className="text-emerald-500">over everything.</span></h2>
            <p className="text-lg text-zinc-400 mb-2">Most traders don't fail because of their strategy. They fail because they break their rules.</p>
          </div>
          <div className="flex flex-col gap-4 mt-4">
            {checks.map((check, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -20 }}
                animate={isInView ? { opacity: 1, x: 0 } : { opacity: 0, x: -20 }}
                transition={{ delay: 1 + (i * 0.15), type: 'spring' }}
                className="flex items-center gap-4 bg-white/5 border border-white/10 rounded-2xl p-4 backdrop-blur-sm"
              >
                <div className="bg-emerald-500/20 border border-emerald-500/50 rounded-full p-1.5 text-emerald-400 flex-shrink-0 shadow-[0_0_10px_rgba(16,185,129,0.2)]">
                  <Check size={16} strokeWidth={3} />
                </div>
                <span className="text-sm md:text-base font-semibold">{check}</span>
              </motion.div>
            ))}
          </div>
        </div>
        
      </div>
    </section>
  );
}
