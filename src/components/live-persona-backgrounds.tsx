"use client";

import React, { useEffect, useRef } from "react";

export type LiveBgTheme =
  | "aurora-silk"
  | "dot-spotlight"
  | "constellation"
  | "swiss-paper";

export function LivePersonaBackground({ theme = "aurora-silk" }: { theme?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouseRef = useRef({ x: -9999, y: -9999 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    let height = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const handleMouseMove = (e: MouseEvent) => {
      mouseRef.current = { x: e.clientX, y: e.clientY };
    };
    window.addEventListener("mousemove", handleMouseMove, { passive: true });

    // Particles for constellation
    const nodes = Array.from({ length: 48 }, () => ({
      x: Math.random() * (width || 1200),
      y: Math.random() * (height || 800),
      vx: (Math.random() - 0.5) * 0.45,
      vy: (Math.random() - 0.5) * 0.45,
      r: Math.random() * 1.6 + 0.8,
    }));

    let t = 0;
    const render = () => {
      t += 0.014;
      ctx.clearRect(0, 0, width, height);

      if (theme === "swiss-paper") {
        // Crisp light editorial dot matrix with subtle wave shimmer
        const spacing = 28;
        for (let x = spacing / 2; x < width; x += spacing) {
          for (let y = spacing / 2; y < height; y += spacing) {
            const dx = mouseRef.current.x - x;
            const dy = mouseRef.current.y - y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const boost = dist < 140 ? (1 - dist / 140) * 1.4 : 0;
            const alpha = 0.14 + boost * 0.35;
            ctx.fillStyle = boost > 0.2 ? `rgba(16, 185, 129, ${alpha})` : `rgba(15, 23, 42, ${alpha})`;
            ctx.beginPath();
            ctx.arc(x, y, 1.1 + boost, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else if (theme === "dot-spotlight") {
        // React Bits-style interactive spotlight dot grid
        const spacing = 26;
        for (let x = spacing / 2; x < width; x += spacing) {
          for (let y = spacing / 2; y < height; y += spacing) {
            const dx = mouseRef.current.x - x;
            const dy = mouseRef.current.y - y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const active = dist < 170 ? 1 - dist / 170 : 0;
            const radius = 1 + active * 2.1;
            ctx.fillStyle =
              active > 0.05
                ? `rgba(16, 185, 129, ${0.18 + active * 0.72})`
                : `rgba(255, 255, 255, 0.11)`;
            ctx.beginPath();
            ctx.arc(x, y, radius, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else if (theme === "constellation") {
        // Drifting geometric constellation vectors
        nodes.forEach((n) => {
          n.x += n.vx;
          n.y += n.vy;
          if (n.x < 0 || n.x > width) n.vx *= -1;
          if (n.y < 0 || n.y > height) n.vy *= -1;
        });

        for (let i = 0; i < nodes.length; i++) {
          for (let j = i + 1; j < nodes.length; j++) {
            const dx = nodes[i].x - nodes[j].x;
            const dy = nodes[i].y - nodes[j].y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < 145) {
              ctx.strokeStyle = `rgba(56, 189, 248, ${(1 - dist / 145) * 0.28})`;
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(nodes[i].x, nodes[i].y);
              ctx.lineTo(nodes[j].x, nodes[j].y);
              ctx.stroke();
            }
          }
          ctx.fillStyle = "rgba(186, 230, 253, 0.65)";
          ctx.beginPath();
          ctx.arc(nodes[i].x, nodes[i].y, nodes[i].r, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Default: Aurora Silk flowing wave ribbons
        const ribbons = [
          { amp: 56, freq: 0.0028, speed: 1.0, yRatio: 0.36, color: "rgba(16, 185, 129, 0.22)" },
          { amp: 44, freq: 0.0036, speed: 1.3, yRatio: 0.48, color: "rgba(6, 182, 212, 0.16)" },
          { amp: 68, freq: 0.0022, speed: 0.8, yRatio: 0.60, color: "rgba(139, 92, 246, 0.14)" },
        ];
        ribbons.forEach((r, idx) => {
          ctx.beginPath();
          const baseY = height * r.yRatio;
          for (let x = 0; x <= width; x += 12) {
            const y =
              baseY +
              Math.sin(x * r.freq + t * r.speed + idx) * r.amp +
              Math.cos(x * r.freq * 0.5 - t * 0.7) * (r.amp * 0.45);
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = r.color;
          ctx.lineWidth = 2.2;
          ctx.stroke();

          ctx.lineTo(width, height);
          ctx.lineTo(0, height);
          ctx.closePath();
          ctx.fillStyle = r.color.replace(/[\d.]+\)$/, "0.035)");
          ctx.fill();
        });
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", handleMouseMove);
    };
  }, [theme]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-0"
      aria-hidden="true"
    />
  );
}
