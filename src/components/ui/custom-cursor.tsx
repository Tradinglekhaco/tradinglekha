'use client';

import { useEffect, useState, useRef } from 'react';
import { motion, useSpring } from 'framer-motion';

export function CustomCursor() {
  const [cursorText, setCursorText] = useState('');
  const [isHovered, setIsHovered] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  // Ultra-snappy, near-zero latency spring physics for 120Hz/144Hz native feel
  const springX = useSpring(0, { stiffness: 950, damping: 45, mass: 0.1 });
  const springY = useSpring(0, { stiffness: 950, damping: 45, mass: 0.1 });

  const hoverRef = useRef(false);
  const textRef = useRef('');

  useEffect(() => {
    // Only run on desktop pointer devices
    if (typeof window === 'undefined' || window.matchMedia('(pointer: coarse)').matches) return;

    const moveCursor = (e: MouseEvent) => {
      springX.set(e.clientX - 16);
      springY.set(e.clientY - 16);
      if (!isVisible) setIsVisible(true);
    };

    const handleMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target) return;

      const el = target.closest('[data-cursor]');
      const clickable = target.closest('a, button, input, select, textarea, [role="button"]');

      const nextHover = Boolean(el || clickable);
      const nextText = el ? (el.getAttribute('data-cursor') || '') : '';

      if (hoverRef.current !== nextHover || textRef.current !== nextText) {
        hoverRef.current = nextHover;
        textRef.current = nextText;
        setIsHovered(nextHover);
        setCursorText(nextText);
      }
    };

    const handleMouseLeave = () => {
      setIsVisible(false);
    };

    const handleMouseEnter = () => {
      setIsVisible(true);
    };

    window.addEventListener('mousemove', moveCursor, { passive: true });
    window.addEventListener('mouseover', handleMouseOver, { passive: true });
    document.addEventListener('mouseleave', handleMouseLeave);
    document.addEventListener('mouseenter', handleMouseEnter);

    return () => {
      window.removeEventListener('mousemove', moveCursor);
      window.removeEventListener('mouseover', handleMouseOver);
      document.removeEventListener('mouseleave', handleMouseLeave);
      document.removeEventListener('mouseenter', handleMouseEnter);
    };
  }, [springX, springY, isVisible]);

  if (!isVisible) return null;

  return (
    <motion.div
      className="fixed top-0 left-0 w-8 h-8 rounded-full pointer-events-none z-[9999] flex items-center justify-center backdrop-blur-md bg-white/10 border border-white/20 shadow-[0_0_15px_rgba(255,255,255,0.1)]"
      style={{
        x: springX,
        y: springY,
        backgroundColor: isHovered ? 'rgba(255, 255, 255, 0.2)' : 'rgba(255, 255, 255, 0.05)',
        border: isHovered ? '1px solid rgba(255,255,255,0.4)' : '1px solid rgba(255,255,255,0.1)',
        scale: isHovered ? (cursorText ? 2.5 : 1.5) : 1,
        willChange: 'transform',
        transform: 'translate3d(0, 0, 0)',
      }}
      transition={{ scale: { type: 'spring', stiffness: 500, damping: 30 } }}
    >
      {cursorText && (
        <span className="text-[5px] font-bold text-black uppercase tracking-widest absolute">
          {cursorText}
        </span>
      )}
    </motion.div>
  );
}

