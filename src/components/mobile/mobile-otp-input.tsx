"use client";

import React, { useRef, useState, useEffect, KeyboardEvent, ClipboardEvent } from "react";
import { motion, type Variants } from "framer-motion";
import { Check } from "lucide-react";
import { playSound } from "@/lib/sound";

interface MobileOtpInputProps {
  value: string;
  onChange: (otp: string) => void;
  onComplete?: (otp: string) => void;
  hasError?: boolean;
  isSuccess?: boolean;
  disabled?: boolean;
}

export function MobileOtpInput({
  value,
  onChange,
  onComplete,
  hasError = false,
  isSuccess = false,
  disabled = false,
}: MobileOtpInputProps) {
  const [digits, setDigits] = useState<string[]>(Array(6).fill(""));
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Synchronize internal digits with passed value
  useEffect(() => {
    const chars = value.split("").slice(0, 6);
    const newDigits = Array(6).fill("");
    for (let i = 0; i < 6; i++) {
      newDigits[i] = chars[i] || "";
    }
    setDigits(newDigits);
  }, [value]);

  const handleChange = (index: number, val: string) => {
    if (disabled) return;
    const clean = val.replace(/\D/g, "");
    if (!clean) {
      const next = [...digits];
      next[index] = "";
      setDigits(next);
      onChange(next.join(""));
      return;
    }

    // Single digit input
    const next = [...digits];
    next[index] = clean[clean.length - 1]; // take the latest entered char
    setDigits(next);
    const result = next.join("");
    onChange(result);
    playSound("click");

    // Auto-advance to next input
    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    if (result.length === 6 && onComplete) {
      onComplete(result);
    }
  };

  const handleKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      if (!digits[index] && index > 0) {
        inputRefs.current[index - 1]?.focus();
        const next = [...digits];
        next[index - 1] = "";
        setDigits(next);
        onChange(next.join(""));
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text/plain").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;

    const next = Array(6).fill("");
    for (let i = 0; i < 6; i++) {
      next[i] = pasted[i] || "";
    }
    setDigits(next);
    const result = next.join("");
    onChange(result);
    playSound("click");

    // Focus last filled or 6th box
    const focusIdx = Math.min(pasted.length, 5);
    inputRefs.current[focusIdx]?.focus();

    if (pasted.length === 6 && onComplete) {
      onComplete(result);
    }
  };

  // Shake animation variant for errors
  const shakeVariants: Variants = {
    idle: { x: 0 },
    shake: {
      x: [-6, 6, -4, 4, -2, 2, 0],
      transition: { duration: 0.35, ease: "easeInOut" },
    },
  };

  return (
    <motion.div
      variants={shakeVariants}
      animate={hasError ? "shake" : "idle"}
      className="w-full flex items-center justify-between gap-2 max-w-sm mx-auto"
    >
      {Array.from({ length: 6 }).map((_, index) => {
        const isFilled = Boolean(digits[index]);
        return (
          <div key={index} className="relative flex-1 aspect-square max-w-[48px]">
            <input
              ref={(el) => {
                inputRefs.current[index] = el;
              }}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete={index === 0 ? "one-time-code" : "off"}
              maxLength={1}
              value={digits[index]}
              disabled={disabled}
              onChange={(e) => handleChange(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              onPaste={handlePaste}
              className={`w-full h-full text-center text-lg font-bold font-mono rounded-xl border bg-secondary/60 transition-all outline-none touch-manipulation ${
                hasError
                  ? "border-rose-500 bg-rose-500/10 text-rose-500"
                  : isSuccess
                  ? "border-emerald-500 bg-emerald-500/10 text-emerald-500"
                  : isFilled
                  ? "border-foreground bg-card text-foreground shadow-xs"
                  : "border-border text-foreground focus:border-primary focus:bg-card focus:ring-2 focus:ring-primary/20"
              }`}
            />
            {isSuccess && index === 5 && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="absolute inset-0 flex items-center justify-center bg-emerald-500/20 rounded-xl pointer-events-none"
              >
                <Check size={18} className="text-emerald-500 stroke-[3]" />
              </motion.div>
            )}
          </div>
        );
      })}
    </motion.div>
  );
}
