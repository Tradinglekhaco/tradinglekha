"use client";

import React, { useEffect, useRef, useState } from "react";

interface LazySectionProps {
  children: React.ReactNode;
  minHeight?: number | string;
  rootMargin?: string;
  className?: string;
  id?: string;
  forceMount?: boolean;
}

/**
 * Defers mounting heavy below-the-fold sections until they approach the viewport,
 * keeping initial hero paint and hydration fast and smooth.
 */
export function LazySection({
  children,
  minHeight = 240,
  rootMargin = "450px 0px",
  className = "w-full",
  id,
  forceMount = false,
}: LazySectionProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [shouldMount, setShouldMount] = useState(forceMount);

  useEffect(() => {
    if (shouldMount) return;
    if (typeof window === "undefined" || typeof IntersectionObserver === "undefined") {
      setShouldMount(true);
      return;
    }

    const node = containerRef.current;
    if (!node) {
      setShouldMount(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldMount(true);
          observer.disconnect();
        }
      },
      { rootMargin }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [shouldMount, rootMargin]);

  return (
    <div
      ref={containerRef}
      id={id}
      className={className}
      style={shouldMount ? undefined : { minHeight }}
    >
      {shouldMount ? children : null}
    </div>
  );
}
