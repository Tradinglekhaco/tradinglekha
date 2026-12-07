"use client";

import React, { useEffect, useRef } from "react";

interface FrostyDarkRibbonProps {
  className?: string;
}

/**
 * Sculptural 3D-shaded flowing dark obsidian silk ribbon with frosted specular
 * highlights sweeping diagonally across the light landing page background.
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

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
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

    const drawRibbon = (
      t: number,
      opts: {
        yStartRatio: number;
        yEndRatio: number;
        amp1: number;
        amp2: number;
        thickness: number;
        phase: number;
        opacity: number;
        frosted: boolean;
      }
    ) => {
      const steps = 110;
      const padX = width * 0.14;
      const totalW = width + padX * 2;
      const topPts: { x: number; y: number }[] = [];
      const botPts: { x: number; y: number }[] = [];
      const midPts: { x: number; y: number }[] = [];

      const mx = (mouse.x - 0.5) * 28;
      const my = (mouse.y - 0.5) * 24;

      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = -padX + u * totalW;

        // Diagonal sweep from lower-left up toward middle-right (matching reference)
        const diagY =
          height * opts.yStartRatio +
          (height * opts.yEndRatio - height * opts.yStartRatio) *
            (0.5 - 0.5 * Math.cos(u * Math.PI));

        const wave1 =
          Math.sin(u * Math.PI * 2.15 + t * 0.42 + opts.phase) * opts.amp1;
        const wave2 =
          Math.cos(u * Math.PI * 3.4 - t * 0.28 + opts.phase * 1.4) * opts.amp2;

        const cy = diagY + wave1 + wave2 + my * Math.sin(u * Math.PI);

        // Breathing ribbon thickness that pinches and widens like twisted silk
        const twist =
          0.55 +
          0.45 * Math.sin(u * Math.PI * 2.6 + t * 0.35 + opts.phase + 0.7);
        const halfH = opts.thickness * twist;

        const cx = x + mx * (0.5 - Math.abs(u - 0.5));
        midPts.push({ x: cx, y: cy });
        topPts.push({ x: cx, y: cy - halfH });
        botPts.push({ x: cx, y: cy + halfH });
      }

      // 1. Soft frosted drop-shadow mist beneath the ribbon
      ctx.save();
      ctx.globalAlpha = opts.opacity * 0.22;
      ctx.filter = "blur(26px)";
      ctx.beginPath();
      ctx.moveTo(topPts[0].x, topPts[0].y + 18);
      for (let i = 1; i <= steps; i++) {
        ctx.lineTo(topPts[i].x, topPts[i].y + 18);
      }
      for (let i = steps; i >= 0; i--) {
        ctx.lineTo(botPts[i].x, botPts[i].y + 26);
      }
      ctx.closePath();
      ctx.fillStyle = "#09090b";
      ctx.fill();
      ctx.restore();

      // 2. Main sculpted dark-obsidian ribbon body with vertical 3D gradient
      ctx.save();
      ctx.globalAlpha = opts.opacity;
      if (opts.frosted) {
        ctx.filter = "blur(2.5px)";
      }

      ctx.beginPath();
      ctx.moveTo(topPts[0].x, topPts[0].y);
      for (let i = 1; i <= steps; i++) {
        const prev = topPts[i - 1];
        const curr = topPts[i];
        ctx.quadraticCurveTo(prev.x, prev.y, (prev.x + curr.x) / 2, (prev.y + curr.y) / 2);
      }
      ctx.lineTo(topPts[steps].x, topPts[steps].y);
      for (let i = steps; i >= 1; i--) {
        const prev = botPts[i];
        const curr = botPts[i - 1];
        ctx.quadraticCurveTo(prev.x, prev.y, (prev.x + curr.x) / 2, (prev.y + curr.y) / 2);
      }
      ctx.lineTo(botPts[0].x, botPts[0].y);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, height * 0.12, width, height * 0.92);
      grad.addColorStop(0.0, "#050507");
      grad.addColorStop(0.22, "#18181b");
      grad.addColorStop(0.42, "#3f3f46");
      grad.addColorStop(0.55, "#09090b");
      grad.addColorStop(0.78, "#27272a");
      grad.addColorStop(1.0, "#050507");

      ctx.fillStyle = grad;
      ctx.fill();

      // 3. Frosted specular silk highlight ridge along the inner fold
      ctx.clip();
      ctx.filter = "blur(9px)";
      ctx.beginPath();
      ctx.moveTo(midPts[0].x, midPts[0].y - opts.thickness * 0.16);
      for (let i = 1; i <= steps; i++) {
        const curr = midPts[i];
        const offset = Math.sin((i / steps) * Math.PI * 3 + t * 0.35 + opts.phase) * opts.thickness * 0.22;
        ctx.lineTo(curr.x, curr.y - opts.thickness * 0.14 + offset);
      }
      const sheenGrad = ctx.createLinearGradient(0, 0, width, 0);
      sheenGrad.addColorStop(0.0, "rgba(255,255,255,0.08)");
      sheenGrad.addColorStop(0.3, "rgba(255,255,255,0.52)");
      sheenGrad.addColorStop(0.52, "rgba(228,228,231,0.16)");
      sheenGrad.addColorStop(0.75, "rgba(255,255,255,0.48)");
      sheenGrad.addColorStop(1.0, "rgba(255,255,255,0.1)");

      ctx.strokeStyle = sheenGrad;
      ctx.lineWidth = Math.max(10, opts.thickness * 0.42);
      ctx.lineCap = "round";
      ctx.stroke();

      // 4. Crisp frosty top rim light
      ctx.filter = "blur(2px)";
      ctx.beginPath();
      ctx.moveTo(topPts[0].x, topPts[0].y + 2);
      for (let i = 1; i <= steps; i++) {
        ctx.lineTo(topPts[i].x, topPts[i].y + 2);
      }
      ctx.strokeStyle = "rgba(255,255,255,0.34)";
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.restore();
    };

    const startTime = performance.now();
    const render = (now: number) => {
      const t = (now - startTime) * 0.00055; // very slow, fluid motion
      mouse.x += (mouse.tx - mouse.x) * 0.03;
      mouse.y += (mouse.ty - mouse.y) * 0.03;

      ctx.clearRect(0, 0, width, height);

      const isMobile = width < 768;

      // Secondary soft frosted silver-charcoal echo ribbon behind the main fold
      drawRibbon(t, {
        yStartRatio: isMobile ? 0.72 : 0.74,
        yEndRatio: isMobile ? 0.38 : 0.4,
        amp1: isMobile ? 34 : 58,
        amp2: isMobile ? 16 : 26,
        thickness: isMobile ? 30 : 48,
        phase: 1.55,
        opacity: 0.22,
        frosted: true,
      });

      // Primary sculptural dark obsidian ribbon sweeping left -> right
      drawRibbon(t, {
        yStartRatio: isMobile ? 0.68 : 0.66,
        yEndRatio: isMobile ? 0.34 : 0.36,
        amp1: isMobile ? 42 : 76,
        amp2: isMobile ? 18 : 30,
        thickness: isMobile ? 34 : 56,
        phase: 0.25,
        opacity: 0.86,
        frosted: false,
      });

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
      {/* Subtle frosted glass veil so foreground typography stays effortlessly readable */}
      <div className="absolute inset-0 bg-[#FDFCF8]/18 backdrop-blur-[1.5px]" />
    </div>
  );
}
