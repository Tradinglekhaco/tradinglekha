'use client';

import { useRef, ReactNode } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';

export function StickyStackSection({ children, index, total }: { children: ReactNode; index: number; total: number }) {
  const targetRef = useRef<HTMLDivElement>(null);
  
  // Track scroll progress of THIS section
  const { scrollYProgress } = useScroll({
    target: targetRef,
    offset: ['start start', 'end start']
  });

  // When this section reaches the top, as the next section scrolls up over it,
  // this section will scale down and dim.
  // We only scale down if it's NOT the last section.
  const scale = useTransform(scrollYProgress, [0, 1], [1, index === total - 1 ? 1 : 0.92]);
  const opacity = useTransform(scrollYProgress, [0, 1], [1, index === total - 1 ? 1 : 0.4]);
  const y = useTransform(scrollYProgress, [0, 1], [0, index === total - 1 ? 0 : 50]);

  return (
    <motion.section
      ref={targetRef}
      style={{ scale, opacity, y }}
      className="sticky top-0 h-auto min-h-screen w-full flex flex-col bg-background origin-top"
    >
      <div className="flex-1 w-full rounded-t-[3rem] overflow-hidden">
        {children}
      </div>
    </motion.section>
  );
}
