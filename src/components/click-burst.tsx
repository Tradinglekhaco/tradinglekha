"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface Burst {
  id: number;
  x: number;
  y: number;
}

const SUBTLE_ANGLES = [0, 72, 144, 216, 288];

export function ClickBurstEffect() {
  const [bursts, setBursts] = useState<Burst[]>([]);

  useEffect(() => {
    let counter = 0;
    const handlePointerDown = (e: PointerEvent) => {
      // Desktop mouse clicks only — disabled on mobile/touch devices
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      if (typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches) {
        return;
      }
      const id = ++counter;
      setBursts((prev) => [...prev.slice(-4), { id, x: e.clientX, y: e.clientY }]);
      setTimeout(() => {
        setBursts((prev) => prev.filter((b) => b.id !== id));
      }, 520);
    };

    window.addEventListener("pointerdown", handlePointerDown, { passive: true });
    return () => window.removeEventListener("pointerdown", handlePointerDown);
  }, []);

  return (
    <div
      aria-hidden="true"
      className="hidden md:block pointer-events-none fixed inset-0 z-[99999] overflow-hidden"
    >
      <AnimatePresence>
        {bursts.map((burst) => (
          <div
            key={burst.id}
            style={{ left: burst.x, top: burst.y }}
            className="fixed -translate-x-1/2 -translate-y-1/2"
          >
            {/* Soft, smooth expanding ripple */}
            <motion.span
              initial={{ scale: 0.35, opacity: 0.32 }}
              animate={{ scale: 1.65, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
              className="block w-4 h-4 rounded-full border border-emerald-500/45"
            />
            {/* 5 delicate, smooth micro-sparks */}
            {SUBTLE_ANGLES.map((deg) => {
              const rad = (deg * Math.PI) / 180;
              const tx = Math.cos(rad) * 12;
              const ty = Math.sin(rad) * 12;
              return (
                <motion.span
                  key={deg}
                  initial={{ x: 0, y: 0, scale: 0.8, opacity: 0.45 }}
                  animate={{ x: tx, y: ty, scale: 0.2, opacity: 0 }}
                  transition={{ duration: 0.46, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute left-1/2 top-1/2 w-[2.5px] h-[2.5px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-400/80"
                />
              );
            })}
          </div>
        ))}
      </AnimatePresence>
    </div>
  );
}
