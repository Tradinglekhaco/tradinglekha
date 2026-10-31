"use client";

import { useEffect, useState, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";

export function NavigationProgressBar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [progress, setProgress] = useState<number | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const activeUrlRef = useRef<string>("");

  useEffect(() => {
    // Current route updated -> complete progress bar
    if (progress !== null) {
      setProgress(100);
      const timer = setTimeout(() => {
        setProgress(null);
      }, 200);
      return () => clearTimeout(timer);
    }
  }, [pathname, searchParams]);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      // Find closest anchor tag
      const target = (e.target as HTMLElement)?.closest("a");
      if (!target) return;

      const href = target.getAttribute("href");
      if (!href) return;

      // Ignore external links, downloads, new tabs, anchors, and tel/mailto
      if (
        target.target === "_blank" ||
        target.hasAttribute("download") ||
        href.startsWith("http") ||
        href.startsWith("#") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:")
      ) {
        return;
      }

      const currentPath = window.location.pathname + window.location.search;
      if (href === currentPath || href === window.location.pathname) {
        return;
      }

      // Start instant navigation progress
      if (timerRef.current) clearTimeout(timerRef.current);
      setProgress(20);

      // Advance smoothly while waiting for server response
      const t1 = setTimeout(() => {
        setProgress(60);
      }, 100);

      const t2 = setTimeout(() => {
        setProgress(85);
      }, 350);

      // Failsafe auto-reset after 6s in case navigation was cancelled
      const t3 = setTimeout(() => {
        setProgress(null);
      }, 6000);

      timerRef.current = t3;
    };

    document.addEventListener("click", handleClick, { capture: true });
    return () => {
      document.removeEventListener("click", handleClick, { capture: true });
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  if (progress === null) return null;

  return (
    <div
      className="fixed top-0 left-0 right-0 z-[99999] pointer-events-none"
      aria-hidden="true"
    >
      <div
        className="h-[2.5px] bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.8)] transition-all duration-200 ease-out"
        style={{
          width: `${progress}%`,
          opacity: progress === 100 ? 0 : 1,
          transitionProperty: "width, opacity",
          transitionDuration: progress === 100 ? "200ms" : "150ms",
        }}
      />
    </div>
  );
}
