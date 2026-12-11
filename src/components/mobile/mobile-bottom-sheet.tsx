"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence, PanInfo, useDragControls } from "framer-motion";
import { X } from "lucide-react";
import { playSound } from "@/lib/sound";
import { scrimVariants, sheetVariants } from "@/lib/motion";

interface MobileBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: React.ReactNode;
  maxHeight?: string; // e.g. "max-h-[92dvh]"
  headerRight?: React.ReactNode;
  stickyFooter?: React.ReactNode;
  hideOnDesktopClass?: string;
}

export function MobileBottomSheet({
  isOpen,
  onClose,
  title,
  description,
  children,
  maxHeight = "max-h-[92dvh]",
  headerRight,
  stickyFooter,
  hideOnDesktopClass = "md:hidden",
}: MobileBottomSheetProps) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const dragControls = useDragControls();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Lock body scroll when sheet is open
  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        playSound("click");
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  const handleDragEnd = (_: any, info: PanInfo) => {
    const sheetH =
      sheetRef.current?.offsetHeight ||
      (typeof window !== "undefined" ? window.innerHeight * 0.85 : 600);
    if (info.offset.y > sheetH * 0.88 || (info.velocity.y > 1100 && info.offset.y > sheetH * 0.42)) {
      playSound("click");
      onClose();
    }
  };

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className={`fixed inset-0 z-50 flex flex-col justify-end ${hideOnDesktopClass}`}
        >
          {/* Dimmed Scrim */}
          <motion.div
            variants={scrimVariants}
            initial="closed"
            animate="open"
            exit="closed"
            onClick={() => {
              playSound("click");
              onClose();
            }}
            className="fixed inset-0 bg-black/65 dark:bg-black/80 cursor-pointer"
          />

          {/* Sheet Container */}
          <motion.div
            ref={sheetRef}
            variants={sheetVariants}
            initial="closed"
            animate="open"
            exit="closed"
            drag="y"
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={{ top: 0 }}
            dragElastic={{ top: 0.03, bottom: 0.08 }}
            dragMomentum={false}
            transition={{ type: "spring", stiffness: 480, damping: 36, mass: 0.65 }}
            onDragEnd={handleDragEnd}
            style={{ willChange: "transform" }}
            className={`relative w-full ${maxHeight} flex flex-col bg-card border-t border-border rounded-t-2xl shadow-2xl z-10 overflow-hidden touch-pan-y pb-[env(safe-area-inset-bottom,0px)]`}
          >
            {/* Top Drag Handle */}
            <div
              onPointerDown={(e) => dragControls.start(e)}
              className="w-full flex items-center justify-center pt-2.5 pb-1 cursor-grab active:cursor-grabbing shrink-0 touch-none select-none"
            >
              <div className="w-12 h-1 bg-muted-foreground/30 rounded-full" />
            </div>

            {/* Sticky Sheet Header */}
            <div
              onPointerDown={(e) => {
                if ((e.target as HTMLElement)?.closest("button, a, input, select")) return;
                dragControls.start(e);
              }}
              className="px-4 py-2.5 border-b border-border flex items-center justify-between gap-3 bg-card shrink-0 select-none"
            >
              <div className="min-w-0">
                {title && (
                  <h3 className="text-base font-bold text-foreground truncate">
                    {title}
                  </h3>
                )}
                {description && (
                  <p className="text-xs text-muted-foreground truncate">
                    {description}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {headerRight}
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onTouchStart={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    playSound("click");
                    onClose();
                  }}
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary active:scale-90 transition-all cursor-pointer touch-manipulation"
                  aria-label="Close sheet"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Scrollable Content Area */}
            <div
              className="flex-1 min-h-0 overflow-y-auto px-4 py-3 custom-scrollbar"
              style={{ overscrollBehavior: "contain", WebkitOverflowScrolling: "touch" }}
            >
              {children}
            </div>

            {/* Optional Sticky Footer */}
            {stickyFooter && (
              <div className="p-3 border-t border-border bg-card shrink-0">
                {stickyFooter}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
