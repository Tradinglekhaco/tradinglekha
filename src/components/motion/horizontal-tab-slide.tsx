"use client";

import React, { useRef, useEffect, useState } from "react";
import { motion } from "framer-motion";

interface HorizontalTabSlideProps {
  activeKey: string;
  tabOrder: readonly string[];
  children: React.ReactNode;
  className?: string;
}

export function HorizontalTabSlide({
  activeKey,
  tabOrder,
  children,
  className = "",
}: HorizontalTabSlideProps) {
  const prevIndexRef = useRef<number>(Math.max(0, tabOrder.indexOf(activeKey)));
  const [direction, setDirection] = useState<number>(1);

  useEffect(() => {
    const nextIdx = tabOrder.indexOf(activeKey);
    if (nextIdx !== -1 && nextIdx !== prevIndexRef.current) {
      setDirection(nextIdx > prevIndexRef.current ? 1 : -1);
      prevIndexRef.current = nextIdx;
    }
  }, [activeKey, tabOrder]);

  return (
    <div className="overflow-x-hidden w-full">
      <motion.div
        key={activeKey}
        initial={{
          opacity: 0,
          x: direction >= 0 ? 28 : -28,
        }}
        animate={{
          opacity: 1,
          x: 0,
        }}
        transition={{
          duration: 0.24,
          ease: [0.22, 1, 0.36, 1],
        }}
        style={{ willChange: "transform, opacity" }}
        className={className}
      >
        {children}
      </motion.div>
    </div>
  );
}
