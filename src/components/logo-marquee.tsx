"use client";

import React from "react";
import { Logo } from "@/components/logo";

export function LogoMarquee() {
  const items = Array.from({ length: 10 });

  return (
    <div className="w-full relative z-20 py-4 sm:py-6 overflow-hidden">
      <style>{`
        @keyframes tradinglekha-marquee {
          0% {
            transform: translate3d(0, 0, 0);
          }
          100% {
            transform: translate3d(-50%, 0, 0);
          }
        }
        .tradinglekha-marquee-track {
          display: flex;
          width: max-content;
          align-items: center;
          will-change: transform;
          animation: tradinglekha-marquee 32s linear infinite;
        }
        .tradinglekha-marquee-track:hover {
          animation-play-state: paused;
        }
      `}</style>

      <div
        className="w-full overflow-hidden"
        style={{
          maskImage:
            "linear-gradient(to right, transparent, black 10%, black 90%, transparent)",
          WebkitMaskImage:
            "linear-gradient(to right, transparent, black 10%, black 90%, transparent)",
        }}
      >
        <div className="tradinglekha-marquee-track">
          {[0, 1].map((loopIdx) => (
            <div key={loopIdx} className="flex shrink-0 items-center" aria-hidden={loopIdx === 1}>
              {items.map((_, idx) => (
                <div
                  key={`${loopIdx}-${idx}`}
                  className="flex shrink-0 items-center px-6 sm:px-8 md:px-10 opacity-85 hover:opacity-100 transition-opacity"
                >
                  <Logo className="h-11 sm:h-14 md:h-16 w-auto object-contain" />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
