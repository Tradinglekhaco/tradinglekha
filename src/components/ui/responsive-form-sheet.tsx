"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence, PanInfo, useDragControls } from "framer-motion";
import { X } from "lucide-react";

interface ResponsiveFormSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidthClass?: string; // e.g. "sm:max-w-lg" or "sm:max-w-4xl lg:max-w-5xl"
  mobileHeightClass?: string; // e.g. "max-h-[92dvh]" or "h-[92dvh] sm:h-auto sm:max-h-[92vh]"
  zIndexClass?: string; // e.g. "z-[100]" or "z-[999]"
  subheader?: React.ReactNode;
  overlayExtra?: React.ReactNode;
  closeAriaLabel?: string;
}

export function ResponsiveFormSheet({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  footer,
  maxWidthClass = "sm:max-w-lg",
  mobileHeightClass = "max-h-[92dvh] sm:max-h-[90vh]",
  zIndexClass = "z-[100]",
  subheader,
  overlayExtra,
  closeAriaLabel = "Close dialog",
}: ResponsiveFormSheetProps) {
  const [mounted, setMounted] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const dragControls = useDragControls();

  useEffect(() => {
    setMounted(true);
    const mq = window.matchMedia("(max-width: 639px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  const sheetRef = useRef<HTMLDivElement>(null);

  const handleDragEnd = (_: any, info: PanInfo) => {
    if (!isMobile) return;
    const sheetH =
      sheetRef.current?.offsetHeight ||
      (typeof window !== "undefined" ? window.innerHeight * 0.85 : 620);
    if (info.offset.y > sheetH * 0.88 || (info.velocity.y > 1100 && info.offset.y > sheetH * 0.42)) {
      onClose();
    }
  };

  if (!mounted || typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          data-lenis-prevent="true"
          className={`fixed inset-0 ${zIndexClass} flex items-end sm:items-center justify-center p-0 sm:p-5`}
        >
          {/* Dimmed Scrim */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            onClick={onClose}
            className="fixed inset-0 bg-black/65 dark:bg-black/80 backdrop-blur-[2px] cursor-pointer"
          />

          {/* Sheet / Modal Panel */}
          <motion.div
            ref={sheetRef}
            key={isMobile ? "mobile-sheet" : "desktop-modal"}
            initial={
              isMobile
                ? { y: "100%", opacity: 0.96 }
                : { y: 18, scale: 0.97, opacity: 0 }
            }
            animate={
              isMobile
                ? { y: 0, opacity: 1 }
                : { y: 0, scale: 1, opacity: 1 }
            }
            exit={
              isMobile
                ? { y: "100%", opacity: 0.96 }
                : { y: 12, scale: 0.97, opacity: 0 }
            }
            transition={{
              type: "spring",
              stiffness: 480,
              damping: 36,
              mass: 0.65,
            }}
            drag={isMobile ? "y" : false}
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={{ top: 0 }}
            dragElastic={{ top: 0.03, bottom: 0.08 }}
            dragMomentum={false}
            onDragEnd={handleDragEnd}
            onClick={(e) => e.stopPropagation()}
            style={{ willChange: "transform, opacity" }}
            className={`relative z-10 w-full ${maxWidthClass} ${mobileHeightClass} flex flex-col bg-card border-t sm:border border-border rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden pb-[env(safe-area-inset-bottom,0px)] sm:pb-0`}
          >
            {/* Mobile Drag Handle */}
            <div
              onPointerDown={(e) => {
                if (isMobile) dragControls.start(e);
              }}
              className="w-full flex sm:hidden items-center justify-center pt-2.5 pb-1 shrink-0 cursor-grab active:cursor-grabbing touch-none select-none"
            >
              <div className="w-11 h-1 bg-muted-foreground/30 rounded-full" />
            </div>

            {/* Header */}
            <div
              onPointerDown={(e) => {
                if (!isMobile) return;
                if ((e.target as HTMLElement)?.closest("button, a, input, select")) return;
                dragControls.start(e);
              }}
              className="px-4 sm:px-6 py-3 sm:py-4 border-b border-border flex items-center justify-between gap-3 bg-card shrink-0 select-none"
            >
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-bold text-foreground truncate">
                  {title}
                </h2>
                {subtitle && (
                  <p className="text-[11px] sm:text-xs text-muted-foreground line-clamp-1 sm:line-clamp-none mt-0.5">
                    {subtitle}
                  </p>
                )}
              </div>
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onClose();
                }}
                aria-label={closeAriaLabel}
                className="relative z-20 p-2 rounded-xl bg-secondary/70 hover:bg-muted text-muted-foreground hover:text-foreground transition-all active:scale-95 cursor-pointer touch-manipulation shrink-0"
              >
                <X size={18} />
              </button>
            </div>

            {subheader}

            {/* Scrollable Body */}
            <div
              className="flex-1 min-h-0 overflow-y-auto custom-scrollbar"
              style={{ overscrollBehavior: "contain", WebkitOverflowScrolling: "touch" }}
            >
              {children}
            </div>

            {/* Sticky Footer */}
            {footer}
          </motion.div>

          {overlayExtra}
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
