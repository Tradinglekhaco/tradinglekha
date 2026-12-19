"use client";

import React, { useEffect, useRef, useState } from "react";
import { Instrument_Serif } from "next/font/google";
import { motion, AnimatePresence } from "framer-motion";
import { useTheme } from "next-themes";

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["italic"],
  display: "swap",
});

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

const WELCOME_ENABLED_KEY = "tradinglekha_welcome_splash_enabled";

export function getWelcomeSplashEnabled(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return localStorage.getItem(WELCOME_ENABLED_KEY) !== "false";
  } catch {
    return true;
  }
}

export function setWelcomeSplashEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(WELCOME_ENABLED_KEY, enabled ? "true" : "false");
    window.dispatchEvent(new CustomEvent("welcomeSplashPrefUpdated", { detail: { enabled } }));
  } catch {}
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

  if (!getWelcomeSplashEnabled()) {
    return null;
  }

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
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = !mounted ? true : resolvedTheme === "dark";

  useEffect(() => {
    if (!isOpen) return;
    setExiting(false);

    // Hold crisp text then smoothly dissolve into the dashboard
    const exitTimer = setTimeout(() => {
      setExiting(true);
    }, 2700);

    const doneTimer = setTimeout(() => {
      onCompleteRef.current();
    }, 3280);

    return () => {
      clearTimeout(exitTimer);
      clearTimeout(doneTimer);
    };
  }, [isOpen]);

  const cleanName = (name || "").trim();
  const greetingLine =
    variant === "new"
      ? cleanName
        ? "Welcome,"
        : "Welcome"
      : cleanName
      ? "Welcome back,"
      : "Welcome back";

  return (
    <AnimatePresence>
      {isOpen && !exiting && (
        <motion.div
          key="welcome-splash-overlay"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, filter: "blur(10px)", scale: 1.015 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-[10000] bg-white text-zinc-900 dark:bg-[#080a0f] dark:text-white flex items-center justify-center overflow-hidden select-none"
          aria-live="polite"
        >
          {/* Top-left subtle organic silk / liquid sheen */}
          <motion.div
            initial={{ opacity: 0.35, scale: 0.98, x: -10, y: -10 }}
            animate={{ opacity: 0.65, scale: 1.04, x: 0, y: 0 }}
            transition={{ duration: 2.8, ease: "easeOut" }}
            className="pointer-events-none absolute -top-36 -left-36 w-[680px] h-[540px]"
            style={{
              background: isDark
                ? "radial-gradient(ellipse at 28% 28%, rgba(56, 72, 112, 0.24) 0%, rgba(24, 32, 54, 0.14) 42%, transparent 72%)"
                : "radial-gradient(ellipse at 28% 28%, rgba(99, 102, 241, 0.10) 0%, rgba(148, 163, 184, 0.08) 42%, transparent 72%)",
              filter: "blur(40px)",
            }}
          />

          {/* Layered curved silk ribbon highlights in top-left */}
          <motion.div
            initial={{ opacity: 0.18, rotate: -16 }}
            animate={{ opacity: 0.36, rotate: -12 }}
            transition={{ duration: 3.0, ease: "easeOut" }}
            className="pointer-events-none absolute -top-24 -left-28 w-[560px] h-[340px]"
            style={{
              background: isDark
                ? "radial-gradient(110% 70% at 20% 25%, rgba(148, 163, 184, 0.14) 0%, rgba(100, 116, 139, 0.05) 45%, transparent 70%)"
                : "radial-gradient(110% 70% at 20% 25%, rgba(100, 116, 139, 0.10) 0%, rgba(148, 163, 184, 0.04) 45%, transparent 70%)",
              filter: "blur(26px)",
            }}
          />

          {/* Subtle center radial depth vignette */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background: isDark
                ? "radial-gradient(circle at 50% 50%, rgba(30, 41, 59, 0.14) 0%, transparent 55%)"
                : "radial-gradient(circle at 50% 50%, rgba(226, 232, 240, 0.30) 0%, transparent 55%)",
            }}
          />

          {/* Bottom-right subtle radial dot-matrix pattern */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.72 }}
            transition={{ duration: 1.3, ease: "easeOut" }}
            className="pointer-events-none absolute bottom-0 right-0 w-[340px] h-[240px] sm:w-[460px] sm:h-[320px]"
            style={{
              backgroundImage: isDark
                ? "radial-gradient(rgba(203, 213, 225, 0.26) 1px, transparent 1px)"
                : "radial-gradient(rgba(15, 23, 42, 0.14) 1px, transparent 1px)",
              backgroundSize: "11px 11px",
              maskImage: "radial-gradient(ellipse at 100% 100%, black 8%, transparent 72%)",
              WebkitMaskImage:
                "radial-gradient(ellipse at 100% 100%, black 8%, transparent 72%)",
            }}
          />

          {/* Center Greeting */}
          <div className="relative z-10 flex flex-col items-center text-center px-6">
            <motion.p
              initial={{ opacity: 0, filter: "blur(12px)", y: 8, scale: 0.98 }}
              animate={{ opacity: 1, filter: "blur(0px)", y: 0, scale: 1 }}
              transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
              className={`${instrumentSerif.className} italic text-2xl sm:text-[30px] tracking-[0.01em] text-zinc-500 dark:text-[#8294b0] leading-none`}
            >
              {greetingLine}
            </motion.p>

            {cleanName && (
              <motion.h1
                initial={{ opacity: 0, filter: "blur(18px)", scale: 0.95, y: 6 }}
                animate={{ opacity: 1, filter: "blur(0px)", scale: 1, y: 0 }}
                transition={{
                  duration: 0.95,
                  delay: 0.26,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="mt-2 text-4xl sm:text-[50px] font-bold tracking-[-0.03em] text-zinc-900 dark:text-white leading-[1.08]"
                style={{
                  textShadow: isDark
                    ? "0 0 36px rgba(255, 255, 255, 0.08)"
                    : "0 0 28px rgba(15, 23, 42, 0.06)",
                }}
              >
                {cleanName}
              </motion.h1>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
