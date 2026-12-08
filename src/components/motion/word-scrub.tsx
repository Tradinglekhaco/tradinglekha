'use client';

import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';

export interface WordScrubLine {
  text: string;
  accent?: boolean;
}

export function WordScrub({
  text,
  lines,
}: {
  text?: string;
  lines?: WordScrubLine[];
}) {
  const element = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: element,
    offset: ['start 0.92', 'end 0.45'],
  });

  const resolvedLines: WordScrubLine[] =
    lines && lines.length > 0 ? lines : [{ text: text || '' }];

  const totalWords = resolvedLines.reduce(
    (sum, line) => sum + line.text.split(' ').filter(Boolean).length,
    0
  );

  let globalIndex = 0;

  return (
    <div
      ref={element}
      className="text-3xl sm:text-5xl md:text-6xl lg:text-[64px] font-bold tracking-tighter text-foreground leading-[1.2] max-w-6xl mx-auto text-center space-y-2 sm:space-y-3"
    >
      {resolvedLines.map((line, lineIdx) => {
        const words = line.text.split(' ').filter(Boolean);
        return (
          <p
            key={lineIdx}
            className={line.accent ? 'text-emerald-500' : undefined}
          >
            {words.map((word, wIdx) => {
              const i = globalIndex++;
              const start = i / Math.max(1, totalWords);
              const end = Math.min(1, start + 1.4 / Math.max(1, totalWords));
              return (
                <Word
                  key={`${lineIdx}-${wIdx}`}
                  word={word}
                  progress={scrollYProgress}
                  range={[start, end]}
                />
              );
            })}
          </p>
        );
      })}
    </div>
  );
}

const Word = ({
  word,
  progress,
  range,
}: {
  word: string;
  progress: any;
  range: [number, number];
}) => {
  const opacity = useTransform(progress, range, [0.15, 1]);
  const y = useTransform(progress, range, [10, 0]);
  const blur = useTransform(progress, range, ['blur(4px)', 'blur(0px)']);

  return (
    <motion.span
      style={{ opacity, y, filter: blur }}
      className="inline-block mr-[0.26em] mt-[0.08em] will-change-transform"
    >
      {word}
    </motion.span>
  );
};
