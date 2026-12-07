"use client";

import React, { useEffect, useRef } from "react";

interface FrostyDarkRibbonProps {
  className?: string;
}

interface CloudPuff {
  ox: number;
  oy: number;
  rx: number;
  ry: number;
  alpha: number;
  shade: string;
}

interface CloudCluster {
  x: number;
  yRatio: number;
  speed: number;
  scale: number;
  bobAmp: number;
  bobSpeed: number;
  phase: number;
  puffs: CloudPuff[];
}

/**
 * Atmospheric slow-drifting dark charcoal/black clouds floating across
 * the light landing page background with soft frosted depth.
 */
export function FrostyDarkRibbon({ className = "" }: FrostyDarkRibbonProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    let height = 0;
    const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };

    const buildClusters = (): CloudCluster[] => [
      {
        x: 0.12,
        yRatio: 0.18,
        speed: 0.0085,
        scale: 1.15,
        bobAmp: 14,
        bobSpeed: 0.35,
        phase: 0.2,
        puffs: [
          { ox: -140, oy: 18, rx: 190, ry: 115, alpha: 0.16, shade: "9,9,11" },
          { ox: 0, oy: -12, rx: 240, ry: 135, alpha: 0.22, shade: "15,15,18" },
          { ox: 155, oy: 22, rx: 180, ry: 105, alpha: 0.15, shade: "24,24,27" },
          { ox: 35, oy: 36, rx: 210, ry: 95, alpha: 0.14, shade: "9,9,11" },
        ],
      },
      {
        x: 0.72,
        yRatio: 0.28,
        speed: -0.0068,
        scale: 1.05,
        bobAmp: 18,
        bobSpeed: 0.28,
        phase: 1.9,
        puffs: [
          { ox: -130, oy: 12, rx: 185, ry: 110, alpha: 0.17, shade: "9,9,11" },
          { ox: 15, oy: -18, rx: 230, ry: 130, alpha: 0.23, shade: "18,18,21" },
          { ox: 145, oy: 16, rx: 175, ry: 100, alpha: 0.15, shade: "39,39,42" },
        ],
      },
      {
        x: 0.38,
        yRatio: 0.58,
        speed: 0.0062,
        scale: 1.25,
        bobAmp: 16,
        bobSpeed: 0.24,
        phase: 3.4,
        puffs: [
          { ox: -165, oy: 20, rx: 200, ry: 110, alpha: 0.14, shade: "15,15,18" },
          { ox: -15, oy: -10, rx: 260, ry: 145, alpha: 0.19, shade: "9,9,11" },
          { ox: 165, oy: 14, rx: 195, ry: 112, alpha: 0.13, shade: "24,24,27" },
          { ox: 50, oy: 34, rx: 220, ry: 95, alpha: 0.12, shade: "9,9,11" },
        ],
      },
      {
        x: 0.88,
        yRatio: 0.78,
        speed: -0.0075,
        scale: 1.1,
        bobAmp: 12,
        bobSpeed: 0.31,
        phase: 4.8,
        puffs: [
          { ox: -135, oy: 10, rx: 190, ry: 108, alpha: 0.15, shade: "9,9,11" },
          { ox: 20, oy: -14, rx: 235, ry: 128, alpha: 0.2, shade: "15,15,18" },
          { ox: 150, oy: 18, rx: 170, ry: 98, alpha: 0.13, shade: "39,39,42" },
        ],
      },
      {
        x: 0.05,
        yRatio: 0.84,
        speed: 0.0055,
        scale: 0.95,
        bobAmp: 15,
        bobSpeed: 0.26,
        phase: 5.7,
        puffs: [
          { ox: -110, oy: 14, rx: 170, ry: 100, alpha: 0.13, shade: "24,24,27" },
          { ox: 15, oy: -8, rx: 215, ry: 120, alpha: 0.18, shade: "9,9,11" },
          { ox: 130, oy: 16, rx: 160, ry: 92, alpha: 0.12, shade: "18,18,21" },
        ],
      },
    ];

    const clusters = buildClusters();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const onPointerMove = (e: PointerEvent) => {
      mouse.tx = e.clientX / Math.max(1, window.innerWidth);
      mouse.ty = e.clientY / Math.max(1, window.innerHeight);
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    let lastTime = performance.now();
    const startTime = lastTime;

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const elapsed = (now - startTime) / 1000;

      mouse.x += (mouse.tx - mouse.x) * 0.025;
      mouse.y += (mouse.ty - mouse.y) * 0.025;

      ctx.clearRect(0, 0, width, height);

      const sizeFactor = width < 640 ? 0.62 : width < 1024 ? 0.85 : 1;
      const mx = (mouse.x - 0.5) * 32;
      const my = (mouse.y - 0.5) * 22;

      for (let i = 0; i < clusters.length; i++) {
        const c = clusters[i];
        c.x += c.speed * dt;
        // Seamless horizontal wrap with generous offscreen margin
        if (c.x > 1.38) c.x = -0.38;
        if (c.x < -0.38) c.x = 1.38;

        const parallax = 0.6 + (i % 3) * 0.25;
        const cx = c.x * width + mx * parallax;
        const cy =
          c.yRatio * height +
          Math.sin(elapsed * c.bobSpeed + c.phase) * c.bobAmp +
          my * parallax;

        for (let j = 0; j < c.puffs.length; j++) {
          const p = c.puffs[j];
          const px = cx + p.ox * c.scale * sizeFactor;
          const py = cy + p.oy * c.scale * sizeFactor;
          const rx = p.rx * c.scale * sizeFactor;
          const ry = p.ry * c.scale * sizeFactor;

          ctx.save();
          ctx.translate(px, py);
          ctx.scale(1, ry / rx);

          const grad = ctx.createRadialGradient(0, 0, rx * 0.06, 0, 0, rx);
          grad.addColorStop(0, `rgba(${p.shade}, ${p.alpha})`);
          grad.addColorStop(0.45, `rgba(${p.shade}, ${(p.alpha * 0.62).toFixed(3)})`);
          grad.addColorStop(0.78, `rgba(${p.shade}, ${(p.alpha * 0.18).toFixed(3)})`);
          grad.addColorStop(1, `rgba(${p.shade}, 0)`);

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(0, 0, rx, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, []);

  return (
    <div
      className={`fixed inset-0 pointer-events-none z-0 overflow-hidden ${className}`}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="w-full h-full block" />
      <div className="absolute inset-0 bg-[#FDFCF8]/15 backdrop-blur-[1px]" />
    </div>
  );
}
