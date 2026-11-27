"use client";

import { useEffect, useRef } from "react";
import { useInView, useMotionValue, useSpring } from "framer-motion";

interface AnimatedCounterProps {
  value: number;
  direction?: "up" | "down";
  className?: string;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  currency?: string;
  locale?: string;
}

export function AnimatedCounter({
  value,
  direction = "up",
  className,
  prefix = "",
  suffix = "",
  decimals = 0,
  currency = "USD",
  locale,
}: AnimatedCounterProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const motionValue = useMotionValue(direction === "down" ? value : 0);
  const springValue = useSpring(motionValue, {
    damping: 25,
    stiffness: 150,
    mass: 0.5,
  });
  const isInView = useInView(ref, { once: true, margin: "-10px" });

  const activeLocale = locale || (currency === "INR" ? "en-IN" : "en-US");

  useEffect(() => {
    if (isInView) {
      motionValue.set(value);
    }
  }, [motionValue, isInView, value]);

  useEffect(() => {
    const unsub = springValue.on("change", (latest) => {
      if (ref.current) {
        // Formatting with decimals in appropriate locale
        const formatted = Intl.NumberFormat(activeLocale, {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        }).format(Number(latest));
        
        ref.current.textContent = `${prefix}${formatted}${suffix}`;
      }
    });
    return () => unsub();
  }, [springValue, prefix, suffix, decimals, activeLocale]);

  const initialFormatted = Intl.NumberFormat(activeLocale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(direction === "down" ? Number(value) : 0);

  return <span ref={ref} className={className}>{prefix}{initialFormatted}{suffix}</span>;
}
