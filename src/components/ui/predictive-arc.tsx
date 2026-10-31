'use client';

import React from 'react';

export function PredictiveArc() {
  return (
    <div 
      className="fixed top-0 left-0 w-full h-screen flex items-center justify-center overflow-hidden pointer-events-none z-[-2]"
      style={{ contain: 'strict' }}
    >
      <svg 
        className="w-full h-[150%] min-w-[800px] opacity-45 dark:opacity-65 [transform:translate3d(0,0,0)]" 
        viewBox="0 0 1000 400" 
        fill="none" 
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="arcPulseGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0" />
            <stop offset="25%" stopColor="#10b981" stopOpacity="0.8" />
            <stop offset="50%" stopColor="#34d399" stopOpacity="1" />
            <stop offset="75%" stopColor="#10b981" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
          </linearGradient>

          <style>{`
            @keyframes arcDash1 {
              0% { stroke-dashoffset: 1000; }
              100% { stroke-dashoffset: -1000; }
            }
            @keyframes arcDash2 {
              0% { stroke-dashoffset: 1200; }
              100% { stroke-dashoffset: -1200; }
            }
            @keyframes arcDash3 {
              0% { stroke-dashoffset: 800; }
              100% { stroke-dashoffset: -800; }
            }
            .arc-path-1 {
              stroke-dasharray: 400 600;
              animation: arcDash1 4s linear infinite;
              will-change: stroke-dashoffset;
            }
            .arc-path-2 {
              stroke-dasharray: 450 750;
              animation: arcDash2 5.5s linear infinite 0.8s;
              will-change: stroke-dashoffset;
            }
            .arc-path-3 {
              stroke-dasharray: 300 500;
              animation: arcDash3 3.5s linear infinite 0.4s;
              will-change: stroke-dashoffset;
            }
          `}</style>
        </defs>
        
        {/* Base Static Guide Arcs (Zero Animation Cost) */}
        <path d="M 0 400 Q 500 100 1000 400" stroke="rgba(16, 185, 129, 0.12)" strokeWidth="1" fill="none" />
        <path d="M -100 400 Q 500 50 1100 400" stroke="rgba(16, 185, 129, 0.1)" strokeWidth="1" fill="none" />
        <path d="M 100 400 Q 500 150 900 400" stroke="rgba(16, 185, 129, 0.12)" strokeWidth="1" fill="none" />

        {/* Outer Glow Halo Arcs (Hardware-Accelerated CSS Filter) */}
        <g style={{ filter: 'drop-shadow(0 0 8px rgba(16, 185, 129, 0.55))' }}>
          {/* Animated Flowing Line 1 */}
          <path 
            d="M 0 400 Q 500 100 1000 400" 
            stroke="url(#arcPulseGradient)" 
            strokeWidth="2.5" 
            fill="none" 
            className="arc-path-1"
          />
          {/* Animated Flowing Line 2 */}
          <path 
            d="M -100 400 Q 500 50 1100 400" 
            stroke="url(#arcPulseGradient)" 
            strokeWidth="2" 
            fill="none" 
            className="arc-path-2"
          />
          {/* Animated Flowing Line 3 */}
          <path 
            d="M 100 400 Q 500 150 900 400" 
            stroke="url(#arcPulseGradient)" 
            strokeWidth="3" 
            fill="none" 
            className="arc-path-3"
          />
        </g>
      </svg>
    </div>
  );
}
