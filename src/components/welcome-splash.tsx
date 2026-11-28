"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface WelcomeSplashProps {
  isOpen: boolean;
  name: string;
  variant: "new" | "returning";
  onComplete: () => void;
}

const WELCOME_SOURCE_KEY = "tradinglekha_welcome_source";
const WELCOME_DATE_PREFIX = "tradinglekha_welcome_date_";

export function markLandingDashboardEntry() {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(WELCOME_SOURCE_KEY, "landing");
  } catch {}
}

export function markManualLoginWelcome() {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(WELCOME_SOURCE_KEY, "login");
  } catch {}
}

export function getLocalDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function consumeWelcomeTrigger(userId?: string | null): "new" | "returning" | null {
  if (typeof window === "undefined") return null;

  const params = new URLSearchParams(window.location.search);
  const welcomeParam = params.get("welcome");
  let sessionSource: string | null = null;
  try {
    sessionSource = sessionStorage.getItem(WELCOME_SOURCE_KEY);
  } catch {}

  if (welcomeParam) {
    params.delete("welcome");
    const cleanUrl = `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ""}`;
    window.history.replaceState(null, "", cleanUrl);
  }
  try {
    sessionStorage.removeItem(WELCOME_SOURCE_KEY);
  } catch {}

  const today = getLocalDateKey();
  const storageKey = `${WELCOME_DATE_PREFIX}${userId || "anon"}`;

  if (welcomeParam === "1" || welcomeParam === "new") {
    try {
      localStorage.setItem(storageKey, today);
    } catch {}
    return "new";
  }

  // Always show on explicit manual login (email/password or skip-OTP)
  if (sessionSource === "login" || welcomeParam === "back") {
    try {
      localStorage.setItem(storageKey, today);
    } catch {}
    return "returning";
  }

  // Otherwise show once per day on the user's first visit of the day
  try {
    const lastShown = localStorage.getItem(storageKey);
    if (lastShown === today) {
      return null;
    }
    localStorage.setItem(storageKey, today);
    return "returning";
  } catch {
    return null;
  }
}

export function WelcomeSplash({
  isOpen,
  name,
  variant,
  onComplete,
}: WelcomeSplashProps) {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setExiting(false);

    // Hold crisp text then fade out around ~3.4s, completing at ~3.85s (matching 4s reference)
    const exitTimer = setTimeout(() => {
      setExiting(true);
    }, 3350);

    const doneTimer = setTimeout(() => {
      onComplete();
    }, 3850);

    return () => {
      clearTimeout(exitTimer);
      clearTimeout(doneTimer);
    };
  }, [isOpen, onComplete]);

  const greetingLine = variant === "new" ? "Welcome," : "Welcome back,";

  return (
    <AnimatePresence>
      {isOpen && !exiting && (
        <motion.div
          key="welcome-splash-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, filter: "blur(8px)", scale: 1.015 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[10000] bg-[#07090e] text-white flex items-center justify-center overflow-hidden select-none"
          aria-live="polite"
        >
          {/* Top-left subtle organic ambient sheen */}
          <motion.div
            initial={{ opacity: 0.25, scale: 0.96 }}
            animate={{ opacity: 0.55, scale: 1.03 }}
            transition={{ duration: 3.4, ease: "easeOut" }}
            className="pointer-events-none absolute -top-32 -left-32 w-[620px] h-[520px] rounded-full"
            style={{
              background:
                "radial-gradient(ellipse at 35% 35%, rgba(45, 58, 92, 0.24) 0%, rgba(22, 29, 48, 0.12) 45%, transparent 72%)",
              filter: "blur(36px)",
            }}
          />

          {/* Subtle curved wave highlight in top-left */}
          <div
            className="pointer-events-none absolute -top-20 -left-24 w-[520px] h-[360px] opacity-30"
            style={{
              background:
                "radial-gradient(120% 80% at 15% 20%, rgba(148, 163, 184, 0.12) 0%, transparent 60%)",
              transform: "rotate(-14deg)",
              filter: "blur(24px)",
            }}
          />

          {/* Bottom-right subtle radial dot-matrix pattern */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.65 }}
            transition={{ duration: 1.4, ease: "easeOut" }}
            className="pointer-events-none absolute bottom-0 right-0 w-[340px] h-[240px] sm:w-[440px] sm:h-[300px]"
            style={{
              backgroundImage: "radial-gradient(rgba(226, 232, 240, 0.28) 1px, transparent 1px)",
              backgroundSize: "12px 12px",
              maskImage: "radial-gradient(ellipse at 100% 100%, black 10%, transparent 74%)",
              WebkitMaskImage:
                "radial-gradient(ellipse at 100% 100%, black 10%, transparent 74%)",
            }}
          />

          {/* Center Greeting */}
          <div className="relative z-10 flex flex-col items-center text-center px-6">
            <motion.p
              initial={{ opacity: 0, filter: "blur(10px)", y: 6 }}
              animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              className="font-serif italic text-xl sm:text-2xl tracking-wide text-[#94a3b8]"
            >
              {greetingLine}
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, filter: "blur(16px)", scale: 0.96, y: 4 }}
              animate={{ opacity: 1, filter: "blur(0px)", scale: 1, y: 0 }}
              transition={{
                duration: 1.05,
                delay: 0.38,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="mt-1.5 text-3xl sm:text-[42px] font-bold tracking-tight text-white leading-tight"
            >
              {name}
            </motion.h1>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
