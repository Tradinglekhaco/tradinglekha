"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { ReactLenis } from "lenis/react";

export function SmoothScroll({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isDashboard = pathname?.startsWith("/dashboard");
  const isCheckout = pathname?.includes("checkout") || pathname?.startsWith("/pricing/checkout");
  const [isTouchOrMobile, setIsTouchOrMobile] = useState(false);

  useEffect(() => {
    // Detect mobile touch devices to ensure native 120Hz momentum scrolling matching dashboard
    const checkTouchMobile = () => {
      const isMobile =
        typeof window !== "undefined" &&
        (window.matchMedia("(pointer: coarse)").matches ||
          window.matchMedia("(max-width: 768px)").matches ||
          "ontouchstart" in window ||
          navigator.maxTouchPoints > 0);
      setIsTouchOrMobile(Boolean(isMobile));
    };

    checkTouchMobile();
    window.addEventListener("resize", checkTouchMobile, { passive: true });
    return () => window.removeEventListener("resize", checkTouchMobile);
  }, []);

  // Native hardware-accelerated 120Hz scrolling for dashboard, checkout, and all mobile devices
  if (isDashboard || isCheckout || isTouchOrMobile) {
    return <>{children}</>;
  }

  return (
    <ReactLenis root options={{ lerp: 0.14, duration: 0.85, syncTouch: false }}>
      {children}
    </ReactLenis>
  );
}
