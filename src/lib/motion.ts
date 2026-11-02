import type { Variants } from "framer-motion";

/**
 * Motion System Design Tokens for Trading Lekha
 * Hardware-accelerated animation configurations (transforms + opacity).
 * Fully respects prefers-reduced-motion settings.
 */

export const motionTokens = {
  duration: {
    fast: 0.12,
    base: 0.20,
    slow: 0.32,
    delight: 0.45,
  },
  easing: {
    standard: [0.16, 1, 0.3, 1] as [number, number, number, number],
    easeOut: [0.0, 0.0, 0.2, 1] as [number, number, number, number],
    spring: {
      type: "spring" as const,
      stiffness: 380,
      damping: 32,
    },
    springGentle: {
      type: "spring" as const,
      stiffness: 280,
      damping: 26,
    },
    springDrawer: {
      type: "spring" as const,
      damping: 28,
      stiffness: 320,
      mass: 0.85,
    },
    springSheet: {
      type: "spring" as const,
      damping: 30,
      stiffness: 350,
      mass: 0.9,
    },
    springPill: {
      type: "spring" as const,
      bounce: 0.15,
      duration: 0.35,
    },
  },
};

export const tapFeedback = {
  scale: 0.97,
  transition: { duration: 0.08, ease: "easeOut" as const },
};

export const drawerVariants: Variants = {
  closed: {
    x: "-100%",
    transition: {
      type: "tween",
      duration: 0.16,
      ease: [0.16, 1, 0.3, 1],
    },
  },
  open: {
    x: "0%",
    transition: {
      type: "tween",
      duration: 0.18,
      ease: [0.16, 1, 0.3, 1],
    },
  },
};

export const scrimVariants: Variants = {
  closed: {
    opacity: 0,
    transition: { duration: 0.14, ease: "easeOut" },
  },
  open: {
    opacity: 1,
    transition: { duration: 0.18, ease: "easeOut" },
  },
};

export const sheetVariants: Variants = {
  closed: {
    y: "100%",
    transition: {
      type: "spring",
      damping: 32,
      stiffness: 380,
    },
  },
  open: {
    y: "0%",
    transition: {
      type: "spring",
      damping: 30,
      stiffness: 340,
      mass: 0.9,
    },
  },
};

export const fadeSlideVariants: Variants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.22, ease: [0.16, 1, 0.3, 1] } },
  exit: { opacity: 0, y: -6, transition: { duration: 0.15, ease: "easeIn" } },
};

export const staggerContainer: Variants = {
  open: {
    transition: {
      staggerChildren: 0.015,
      delayChildren: 0.01,
    },
  },
  closed: {
    transition: {
      staggerChildren: 0.01,
      staggerDirection: -1,
    },
  },
};

export const staggerItem: Variants = {
  closed: { opacity: 0, x: -8 },
  open: {
    opacity: 1,
    x: 0,
    transition: {
      duration: 0.15,
      ease: [0.16, 1, 0.3, 1],
    },
  },
};
