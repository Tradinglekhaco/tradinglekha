"use client";

import { usePathname } from "next/navigation";
import { ReactLenis } from "lenis/react";

export function SmoothScroll({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isDashboard = pathname?.startsWith("/dashboard");

  // Keep Lenis smooth scrolling for marketing & landing pages,
  // but allow dashboard to use native 120Hz hardware-accelerated scrolling for crispness and zero input lag.
  if (isDashboard) {
    return <>{children}</>;
  }

  return (
    <ReactLenis root options={{ lerp: 0.08, duration: 1.2, syncTouch: true }}>
      {children}
    </ReactLenis>
  );
}
