"use client";

import { type ReactNode, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";

import { cn } from "@/lib/utils";

type TextMorphProps = {
  words?: string[];
  interval?: number;
  activeIndex?: number;
  className?: string;
  charClassName?: string;
  prefix?: ReactNode;
};

const defaultWords = ["engineer", "designer"];

export function TextMorph({
  words = defaultWords,
  interval = 2500,
  activeIndex,
  className,
  charClassName,
  prefix = "20 •",
}: TextMorphProps) {
  const [internalIndex, setInternalIndex] = useState(0);
  const index = activeIndex !== undefined ? activeIndex % Math.max(words.length, 1) : internalIndex;

  useEffect(() => {
    if (activeIndex !== undefined || !words.length) return;

    const timer = setInterval(() => {
      setInternalIndex((prev) => (prev + 1) % words.length);
    }, interval);

    return () => clearInterval(timer);
  }, [words, interval, activeIndex]);

  const chars = useMemo(() => {
    return Array.from(words[index] ?? "");
  }, [index, words]);

  if (!words.length) return null;

  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      {prefix !== null && prefix !== undefined && prefix !== "" ? (
        <span>{prefix}</span>
      ) : null}
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={index}
          className="inline-flex flex-nowrap items-baseline justify-center whitespace-nowrap py-1 px-1"
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -5 }}
          transition={{ duration: 0.4 }}
        >
          {chars.map((char, i) => (
            <motion.span
              key={i}
              className={charClassName}
              initial={{ opacity: 0, y: 5, filter: "blur(5px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -5, filter: "blur(5px)" }}
              transition={{
                delay: i * 0.03,
                duration: 0.3,
              }}
            >
              {char === " " ? "\u00A0" : char}
            </motion.span>
          ))}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export function ScrollTextMorph({
  text,
  className,
  charClassName,
  delay = 0,
}: {
  text: string;
  className?: string;
  charClassName?: string;
  delay?: number;
}) {
  const words = useMemo(() => text.split(" "), [text]);
  let charOffset = 0;

  return (
    <span className={cn("inline", className)} aria-label={text}>
      {words.map((word, wIdx) => {
        const startOffset = charOffset;
        charOffset += word.length + 1;

        return (
          <span key={wIdx}>
            <span className="inline-block whitespace-nowrap">
              {Array.from(word).map((char, cIdx) => (
                <motion.span
                  key={cIdx}
                  className={cn("inline-block", charClassName)}
                  initial={{ opacity: 0, y: 6, filter: "blur(5px)" }}
                  whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  viewport={{ once: true, margin: "-20px" }}
                  transition={{
                    delay: delay + Math.min((startOffset + cIdx) * 0.015, 0.45),
                    duration: 0.32,
                    ease: "easeOut",
                  }}
                >
                  {char}
                </motion.span>
              ))}
            </span>
            {wIdx < words.length - 1 ? " " : null}
          </span>
        );
      })}
    </span>
  );
}

export default TextMorph;
