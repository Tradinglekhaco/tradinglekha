'use client';

import { motion } from 'framer-motion';

export function PredictiveArc() {
  return (
    <div className="fixed top-0 left-0 w-full h-screen flex items-center justify-center overflow-hidden pointer-events-none z-[-2]">
      <svg className="w-full h-[150%] min-w-[800px] opacity-40 dark:opacity-60" viewBox="0 0 1000 400" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="arcGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="transparent" />
            <stop offset="50%" stopColor="#10b981" />
            <stop offset="100%" stopColor="transparent" />
          </linearGradient>
          <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="8" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>
        
        {/* Base Arcs */}
        <path d="M 0 400 Q 500 100 1000 400" stroke="rgba(16, 185, 129, 0.1)" strokeWidth="1" fill="none" />
        <path d="M -100 400 Q 500 50 1100 400" stroke="rgba(16, 185, 129, 0.1)" strokeWidth="1" fill="none" />
        <path d="M 100 400 Q 500 150 900 400" stroke="rgba(16, 185, 129, 0.1)" strokeWidth="1" fill="none" />

        {/* Animated Glow Arcs */}
        <motion.path 
          d="M 0 400 Q 500 100 1000 400" 
          stroke="url(#arcGradient)" 
          strokeWidth="3" 
          fill="none" 
          filter="url(#glow)"
          initial={{ strokeDasharray: "1000 1000", strokeDashoffset: 1000 }}
          animate={{ strokeDashoffset: [1000, -1000] }}
          transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
        />
        <motion.path 
          d="M -100 400 Q 500 50 1100 400" 
          stroke="url(#arcGradient)" 
          strokeWidth="2" 
          fill="none" 
          filter="url(#glow)"
          initial={{ strokeDasharray: "1200 1200", strokeDashoffset: 1200 }}
          animate={{ strokeDashoffset: [1200, -1200] }}
          transition={{ duration: 5, delay: 1, repeat: Infinity, ease: "linear" }}
        />
        <motion.path 
          d="M 100 400 Q 500 150 900 400" 
          stroke="url(#arcGradient)" 
          strokeWidth="4" 
          fill="none" 
          filter="url(#glow)"
          initial={{ strokeDasharray: "800 800", strokeDashoffset: 800 }}
          animate={{ strokeDashoffset: [800, -800] }}
          transition={{ duration: 3, delay: 0.5, repeat: Infinity, ease: "linear" }}
        />
      </svg>
    </div>
  );
}

