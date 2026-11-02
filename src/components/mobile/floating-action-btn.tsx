"use client";

import React, { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Plus } from "lucide-react";
import { playSound } from "@/lib/sound";

interface FloatingActionButtonProps {
  onClick: () => void;
  isSheetOpen?: boolean;
}

export function FloatingActionButton({
  onClick,
  isSheetOpen = false,
}: FloatingActionButtonProps) {
  const pathname = usePathname();
  const [isVisible, setIsVisible] = useState(true);
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);

  // Active across all pages in mobile version only
  const isTargetPage = pathname.startsWith("/dashboard") || pathname.startsWith("/pricing");

  // Detect virtual keyboard on mobile via visualViewport
  useEffect(() => {
    if (typeof window === "undefined" || !window.visualViewport) return;

    const handleResize = () => {
      const viewport = window.visualViewport;
      if (!viewport) return;
      const isKeyboard = viewport.height < window.innerHeight * 0.78;
      setIsKeyboardOpen(isKeyboard);
    };

    window.visualViewport.addEventListener("resize", handleResize);
    return () => {
      window.visualViewport?.removeEventListener("resize", handleResize);
    };
  }, []);

  // Detect scroll direction (hide on scroll down, show on scroll up)
  useEffect(() => {
    if (typeof window === "undefined") return;

    let lastScrollY = window.scrollY;
    let ticking = false;

    const updateScrollDirection = () => {
      const scrollY = window.scrollY;
      const diff = scrollY - lastScrollY;

      if (Math.abs(diff) > 8) {
        if (diff > 0 && scrollY > 80) {
          setIsVisible(false); // scrolling down
        } else {
          setIsVisible(true); // scrolling up
        }
        lastScrollY = scrollY > 0 ? scrollY : 0;
      }
      ticking = false;
    };

    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(updateScrollDirection);
        ticking = true;
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const shouldRender = isTargetPage && isVisible && !isSheetOpen && !isKeyboardOpen;

  return (
    <AnimatePresence>
      {shouldRender && (
        <motion.div
          initial={{ scale: 0, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0, opacity: 0, y: 20 }}
          transition={{ type: "spring", stiffness: 400, damping: 25 }}
          className="fixed right-4 bottom-[calc(env(safe-area-inset-bottom,0px)+18px)] z-30 md:hidden"
        >
          <button
            type="button"
            onClick={() => {
              playSound("click");
              onClick();
            }}
            aria-label="Log new trade entry"
            className="w-14 h-14 rounded-full bg-primary text-primary-foreground shadow-2xl flex items-center justify-center hover:opacity-90 active:scale-95 transition-all touch-manipulation cursor-pointer border-2 border-primary/20"
            title="Log Trade Entry"
          >
            <Plus size={26} className="stroke-[2.5]" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
