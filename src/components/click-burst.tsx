"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface Burst {
  id: number;
  x: number;
  y: number;
}

const ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

export function ClickBurstEffect() {
  const [bursts, setBursts] = useState<Burst[]>([]);

  useEffect(() => {
    let counter = 0;
    const handlePointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      const id = ++counter;
      setBursts((prev) => [...prev.slice(-6), { id, x: e.clientX, y: e.clientY }]);
      setTimeout(() => {
        setBursts((prev) => prev.filter((b) => b.id !== id));
      }, 450);
    };

    window.addEventListener("pointerdown", handlePointerDown, { passive: true });
    return () => window.removeEventListener("pointerdown", handlePointerDown);
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[99999] overflow-hidden"
    >
      <AnimatePresence>
        {bursts.map((burst) => (
          <div
            key={burst.id}
            style={{ left: burst.x, top: burst.y }}
            className="fixed -translate-x-1/2 -translate-y-1/2"
          >
            {/* Subtle expanding ring */}
            <motion.span
              initial={{ scale: 0.2, opacity: 0.55 }}
              animate={{ scale: 1.8, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.38, ease: "easeOut" }}
              className="block w-5 h-5 rounded-full border border-emerald-500/60"
            />
            {/* 8 radiating micro-sparks */}
            {ANGLES.map((deg) => {
              const rad = (deg * Math.PI) / 180;
              const tx = Math.cos(rad) * 20;
              const ty = Math.sin(rad) * 20;
              return (
                <motion.span
                  key={deg}
                  initial={{ x: 0, y: 0, scale: 1, opacity: 0.85 }}
                  animate={{ x: tx, y: ty, scale: 0.2, opacity: 0 }}
                  transition={{ duration: 0.4, ease: "easeOut" }}
                  className="absolute left-1/2 top-1/2 w-1 h-1 -ml-0.5 -mt-0.5 rounded-full bg-emerald-400"
                />
              );
            })}
          </div>
        ))}
      </AnimatePresence>
    </div>
  );
}
