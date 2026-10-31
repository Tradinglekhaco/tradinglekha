'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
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
              layoutId="glide-hover"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="absolute inset-0 z-[-1] rounded-lg bg-secondary/80 border border-border/40 shadow-xs"
            />
          )}
          {renderItem(item, hoveredId === item.id, activeId === item.id)}
        </div>
      ))}
    </div>
  );
}
