'use client';

import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';

export function WordScrub({ text }: { text: string }) {
  const element = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({
    target: element,
    offset: ['start 0.92', 'end 0.45'],
  });

  const words = text.split(' ');

  return (
    <p
      ref={element}
      className="text-3xl sm:text-5xl md:text-6xl lg:text-[64px] font-bold tracking-tighter text-foreground leading-[1.15] max-w-6xl mx-auto text-center"
    >
      {words.map((word, i) => {
        const start = i / words.length;
        const end = Math.min(1, start + 1.4 / words.length);
        return <Word key={i} word={word} progress={scrollYProgress} range={[start, end]} />;
      })}
    </p>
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
