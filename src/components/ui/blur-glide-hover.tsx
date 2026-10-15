'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

interface BlurGlideHoverProps {
  items: { id: string | number; [key: string]: any }[];
  renderItem: (item: any, isHovered: boolean, isActive: boolean) => React.ReactNode;
  activeId?: string | number;
  className?: string;
  itemClassName?: string;
}

export function BlurGlideHover({ items, renderItem, activeId, className, itemClassName }: BlurGlideHoverProps) {
  const [hoveredId, setHoveredId] = useState<string | number | null>(null);

  return (
    <div className={cn('relative', className)}>
      {items.map((item) => (
        <div
          key={item.id}
          className={cn('relative z-10', itemClassName)}
          onMouseEnter={() => setHoveredId(item.id)}
          onMouseLeave={() => setHoveredId(null)}
        >
          {hoveredId === item.id && (
            <motion.div
              layoutId="blur-glide-hover"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, filter: 'blur(4px)' }}
              transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              className="absolute inset-0 z-[-1] rounded-lg bg-zinc-200/50 dark:bg-zinc-800/50 backdrop-blur-sm shadow-sm"
            />
          )}
          {renderItem(item, hoveredId === item.id, activeId === item.id)}
        </div>
      ))}
    </div>
  );
}
