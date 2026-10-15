'use client';

import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';

export function WordScrub({ text }: { text: string }) {
  const element = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({
    target: element,
    offset: ['start 0.9', 'start 0.25']
  });

  const words = text.split(' ');

  return (
    <p ref={element} className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tighter text-foreground leading-[1.15] max-w-4xl">
      {words.map((word, i) => {
        const start = i / words.length;
        const end = start + (1 / words.length);
        
        // Disable hooks in map by computing here. It's fine for small arrays if we pre-calculate in a component.
        // Actually, cleaner to use a sub-component for each word to avoid hook inside loop.
        return <Word key={i} word={word} progress={scrollYProgress} range={[start, end]} />;
      })}
    </p>
  );
}

const Word = ({ word, progress, range }: { word: string; progress: any; range: [number, number] }) => {
  const opacity = useTransform(progress, range, [0.2, 1]);
  return (
    <motion.span style={{ opacity }} className="inline-block mr-[0.25em] mt-[0.1em]">
      {word}
    </motion.span>
  );
};
