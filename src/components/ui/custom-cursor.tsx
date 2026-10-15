'use client';

import { useEffect, useState } from 'react';
import { motion, useSpring } from 'framer-motion';

export function CustomCursor() {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [cursorText, setCursorText] = useState('');
  const [isHovered, setIsHovered] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  // Smooth springs for cursor physics
  const springX = useSpring(0, { stiffness: 500, damping: 28, mass: 0.5 });
  const springY = useSpring(0, { stiffness: 500, damping: 28, mass: 0.5 });

  useEffect(() => {
    // Only run on desktop
    if (window.matchMedia('(pointer: coarse)').matches) return;
    setIsVisible(true);

    const moveCursor = (e: MouseEvent) => {
      springX.set(e.clientX - 16);
      springY.set(e.clientY - 16);
    };

    const handleMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const el = target.closest('[data-cursor]');
      if (el) {
        setIsHovered(true);
        setCursorText(el.getAttribute('data-cursor') || '');
      } else if (target.closest('a, button')) {
        setIsHovered(true);
        setCursorText('');
      } else {
        setIsHovered(false);
        setCursorText('');
      }
    };

    window.addEventListener('mousemove', moveCursor);
    window.addEventListener('mouseover', handleMouseOver);

    return () => {
      window.removeEventListener('mousemove', moveCursor);
      window.removeEventListener('mouseover', handleMouseOver);
    };
  }, [springX, springY]);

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
      }}
      transition={{ scale: { type: 'spring', stiffness: 300, damping: 20 } }}
    >
      {cursorText && (
        <span className="text-[5px] font-bold text-black uppercase tracking-widest absolute">
          {cursorText}
        </span>
      )}
    </motion.div>
  );
}

