"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { ReactLenis } from "lenis/react";

export function SmoothScroll({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isDashboard = pathname?.startsWith("/dashboard");
  const isCheckout = pathname?.includes("checkout") || pathname?.startsWith("/pricing/checkout");
  const [enableLenis, setEnableLenis] = useState(false);

  useEffect(() => {
    // Detect mobile/tablet touch devices to ensure native 120Hz momentum scrolling
    const checkEnableLenis = () => {
      if (isDashboard || isCheckout) {
        setEnableLenis(false);
        return;
      }
      const isTouchOrMobile =
        typeof window !== "undefined" &&
        (window.matchMedia("(pointer: coarse)").matches ||
          window.matchMedia("(max-width: 1024px)").matches ||
          "ontouchstart" in window ||
          navigator.maxTouchPoints > 0);
      setEnableLenis(!isTouchOrMobile);
    };

    checkEnableLenis();
    window.addEventListener("resize", checkEnableLenis, { passive: true });
    return () => window.removeEventListener("resize", checkEnableLenis);
  }, [isDashboard, isCheckout]);

  return (
    <>
      {enableLenis && (
        <ReactLenis root options={{ lerp: 0.14, duration: 0.85, syncTouch: false }} />
      )}
      {children}
    </>
  );
}
