"use client";

import React, { useEffect, useRef, useState } from "react";
import { useTheme } from "next-themes";

export interface AnimatedFireGlowProps {
  mode?: "wave" | "swell" | "drift" | "none";
  speed?: number;
  intensity?: number;
  glowPulse?: number;
  className?: string;
  children?: React.ReactNode;
}

const VERTEX_SHADER = `
  attribute vec2 a_position;
  varying vec2 v_uv;
  void main() {
    v_uv = a_position * 0.5 + 0.5;
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision mediump float;
  varying vec2 v_uv;

  uniform float u_time;
  uniform vec2 u_resolution;
  uniform vec2 u_mouse;
  uniform float u_mouseActive;
  uniform float u_intensity;
  uniform float u_glowPulse;
  uniform float u_mode;
  uniform float u_isDark;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 2.02;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = v_uv;
    float t = u_time;

    // Gentle breathing pulse
    float pulse = 1.0 + sin(t * (1.1 + u_glowPulse * 2.2)) * (0.12 * u_glowPulse);

    // Broad, sweeping, silky wave contours rising from bottom (uv.y = 0)
    float x = uv.x * 1.35;
    float waveA = 0.0;
    float waveB = 0.0;

    if (u_mode < 0.5) {
      // Long, broad, unhurried wave
      waveA = sin(x * 2.1 + t * 0.45) * 0.14
            + cos(x * 1.15 - t * 0.30) * 0.08;
      waveB = sin(x * 1.60 - t * 0.40 + 1.2) * 0.11;
    } else if (u_mode < 1.5) {
      // Swell
      waveA = sin(x * 1.5 + t * 0.55) * 0.15;
      waveB = cos(x * 1.1 - t * 0.42) * 0.11;
    } else if (u_mode < 2.5) {
      // Drift
      waveA = (fbm(vec2(x * 0.6 + t * 0.15, 1.2)) - 0.5) * 0.22;
      waveB = (fbm(vec2(x * 0.7 - t * 0.12, 3.7)) - 0.5) * 0.16;
    }

    // Soft cursor swell (like a luminous heat bloom following the pointer)
    float aspect = max(u_resolution.x / max(u_resolution.y, 1.0), 1.0);
    vec2 mouseDelta = vec2((uv.x - u_mouse.x) * aspect, uv.y - u_mouse.y);
    float mouseDist = length(mouseDelta);
    float cursorSwell = exp(-mouseDist * mouseDist * 3.8) * u_mouseActive;

    // Height thresholds for outer halo & inner core glow
    float outerHeight = 0.44 + waveA + cursorSwell * 0.16;
    float innerHeight = 0.24 + waveB * 0.85 + cursorSwell * 0.12;

    // Ultra-soft gaussian-like falloff from bottom up to transparent top
    float outerMask = smoothstep(outerHeight + 0.34, max(0.0, outerHeight - 0.24), uv.y);
    outerMask = pow(outerMask, 1.55);

    float innerMask = smoothstep(innerHeight + 0.26, 0.0, uv.y);
    innerMask = pow(innerMask, 1.45);

    // Extra luminous core near mouse & crest
    float crest = exp(-pow((uv.y - outerHeight * 0.55) * 3.6, 2.0)) * 0.45;
    float bloom = cursorSwell * 0.38 * smoothstep(0.85, 0.05, uv.y);

    // Tradinglekha brand colors: Emerald (#10b981), Mint (#34d399), Teal (#14b8a6), Blue (#3b82f6)
    vec3 emerald = vec3(0.063, 0.725, 0.506);
    vec3 mint    = vec3(0.204, 0.827, 0.600);
    vec3 teal    = vec3(0.078, 0.722, 0.651);
    vec3 skyBlue = vec3(0.231, 0.510, 0.965);
    vec3 brightMint = vec3(0.431, 0.906, 0.718);

    // Mid-wave transitions from teal -> blue, bottom core glows emerald -> bright mint
    float hueShift = 0.5 + 0.5 * sin(uv.x * 2.5 - t * 0.45);
    vec3 midColor = mix(teal, skyBlue, hueShift * 0.42);
    vec3 coreColor = mix(emerald, mint, 0.45 + 0.35 * sin(uv.x * 3.1 + t * 0.6));
    coreColor = mix(coreColor, brightMint, clamp(bloom * 1.4, 0.0, 0.65));

    vec3 glowColor = mix(midColor, coreColor, clamp(innerMask * 1.15, 0.0, 1.0));
    glowColor += brightMint * (crest * 0.15 + bloom * 0.35);

    // Mild, silky wave density in both light and dark modes while fading cleanly to 0 at the top
    float waveDensity = outerMask * 0.62 + innerMask * 0.52 + bloom * 0.25;
    float maxAlpha = u_isDark > 0.5 ? 0.42 : 0.54;
    float alpha = clamp(waveDensity * u_intensity * pulse * maxAlpha, 0.0, 0.62);

    // Subtle dithering to keep gradients completely band-free
    float grain = (hash(gl_FragCoord.xy + fract(t) * 60.0) - 0.5) * 0.012;
    glowColor = clamp(glowColor + grain, 0.0, 1.0);

    gl_FragColor = vec4(glowColor, alpha);
  }
`;

export function AnimatedFireGlow({
  mode = "wave",
  speed = 1.0,
  intensity = 1.0,
  glowPulse = 0.35,
  className = "",
  children,
}: AnimatedFireGlowProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouseRef = useRef({
    targetX: 0.5,
    targetY: 0.25,
    x: 0.5,
    y: 0.25,
    targetActive: 0,
    active: 0,
  });

  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted ? resolvedTheme === "dark" : false;

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: true,
      premultipliedAlpha: false,
      powerPreference: "low-power",
    });
    if (!gl) return;

    const compileShader = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const vert = compileShader(gl.VERTEX_SHADER, VERTEX_SHADER);
    const frag = compileShader(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vert || !frag) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vert);
    gl.attachShader(program, frag);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;

    gl.useProgram(program);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(program, "a_position");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const timeLoc = gl.getUniformLocation(program, "u_time");
    const resLoc = gl.getUniformLocation(program, "u_resolution");
    const mouseLoc = gl.getUniformLocation(program, "u_mouse");
    const mouseActiveLoc = gl.getUniformLocation(program, "u_mouseActive");
    const intLoc = gl.getUniformLocation(program, "u_intensity");
    const pulseLoc = gl.getUniformLocation(program, "u_glowPulse");
    const modeLoc = gl.getUniformLocation(program, "u_mode");
    const darkLoc = gl.getUniformLocation(program, "u_isDark");

    const modeValue =
      mode === "wave" ? 0.0 : mode === "swell" ? 1.0 : mode === "drift" ? 2.0 : 3.0;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.floor(rect.width * dpr));
      const h = Math.max(1, Math.floor(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(container);

    let rafId = 0;
    const start = performance.now();

    const render = (now: number) => {
      const elapsed = mode === "none" ? 0 : ((now - start) / 1000) * speed;

      const m = mouseRef.current;
      m.x += (m.targetX - m.x) * 0.08;
      m.y += (m.targetY - m.y) * 0.08;
      m.active += (m.targetActive - m.active) * 0.06;

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.uniform1f(timeLoc, elapsed);
      gl.uniform2f(resLoc, canvas.width, canvas.height);
      gl.uniform2f(mouseLoc, m.x, m.y);
      gl.uniform1f(mouseActiveLoc, m.active);
      gl.uniform1f(intLoc, intensity);
      gl.uniform1f(pulseLoc, glowPulse);
      gl.uniform1f(modeLoc, modeValue);
      gl.uniform1f(darkLoc, isDark ? 1.0 : 0.0);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
      if (mode !== "none") {
        rafId = requestAnimationFrame(render);
      }
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      gl.deleteProgram(program);
      gl.deleteShader(vert);
      gl.deleteShader(frag);
      gl.deleteBuffer(buffer);
    };
  }, [mode, speed, intensity, glowPulse, isDark]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    mouseRef.current.targetX = (e.clientX - rect.left) / Math.max(rect.width, 1);
    mouseRef.current.targetY = 1.0 - (e.clientY - rect.top) / Math.max(rect.height, 1);
    mouseRef.current.targetActive = 1;
  };

  const handleMouseLeave = () => {
    mouseRef.current.targetActive = 0;
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`relative overflow-hidden ${className}`}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />
      <div className="relative z-10 w-full">{children}</div>
    </div>
  );
}
