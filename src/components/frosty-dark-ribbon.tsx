"use client";

import React, { useEffect, useRef } from "react";

interface FrostyDarkRibbonProps {
  className?: string;
}

const VERTEX_SHADER = `
  attribute vec2 a_position;
  varying vec2 v_uv;
  void main() {
    v_uv = a_position * 0.5 + 0.5;
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

// Domain-warped fBm swirling mist shader tuned for a bright light-mode background
// with delicate, airy charcoal-slate smoke wisps (much lighter than the dark reference).
const FRAGMENT_SHADER = `
  precision highp float;
  varying vec2 v_uv;
  uniform float u_time;
  uniform vec2 u_resolution;
  uniform vec2 u_mouse;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = rot * p * 2.02 + vec2(13.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 aspect = vec2(u_resolution.x / max(1.0, u_resolution.y), 1.0);
    vec2 p = (v_uv - 0.5) * aspect * 2.15;

    // Gentle pointer parallax
    p += (u_mouse - 0.5) * 0.12;

    float t = u_time * 0.085;

    // Two-stage domain warping creates the fluid, curling smoke tendrils from the video
    vec2 q = vec2(
      fbm(p + vec2(t * 0.65, -t * 0.25)),
      fbm(p + vec2(-t * 0.45 + 4.3, t * 0.35 + 1.9))
    );

    vec2 r = vec2(
      fbm(p + 2.4 * q + vec2(1.7 + t * 0.38, 9.2 - t * 0.22)),
      fbm(p + 2.4 * q + vec2(8.3 - t * 0.32, 2.8 + t * 0.26))
    );

    float f = fbm(p + 2.1 * r);

    // Shape mist density so it stays very light & airy with only subtle dark tendrils
    float mist = smoothstep(0.32, 0.88, f);
    float wispyDetail = smoothstep(0.45, 0.92, length(r) * 0.68);

    // Bright TradingLekha light base (#FDFCF8)
    vec3 baseLight = vec3(0.992, 0.988, 0.973);
    // Soft frosty cool-gray mist + very subtle charcoal wisps
    vec3 softMist = vec3(0.865, 0.875, 0.892);
    vec3 subtleCharcoal = vec3(0.68, 0.70, 0.74);

    vec3 col = mix(baseLight, softMist, mist * 0.52);
    col = mix(col, subtleCharcoal, wispyDetail * mist * 0.28);

    // Keep the center slightly brighter so hero text always pops cleanly
    float centerLift = smoothstep(0.15, 0.95, length((v_uv - vec2(0.5, 0.42)) * vec2(1.15, 1.0)));
    col = mix(baseLight, col, 0.55 + 0.45 * centerLift);

    gl_FragColor = vec4(col, 1.0);
  }
`;

export function FrostyDarkRibbon({ className = "" }: FrostyDarkRibbonProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl =
      canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" }) ||
      canvas.getContext("experimental-webgl");

    if (!gl) return;
    const glCtx = gl as WebGLRenderingContext;

    const compile = (type: number, src: string) => {
      const shader = glCtx.createShader(type);
      if (!shader) return null;
      glCtx.shaderSource(shader, src);
      glCtx.compileShader(shader);
      if (!glCtx.getShaderParameter(shader, glCtx.COMPILE_STATUS)) {
        glCtx.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const vs = compile(glCtx.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compile(glCtx.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) return;

    const program = glCtx.createProgram();
    if (!program) return;
    glCtx.attachShader(program, vs);
    glCtx.attachShader(program, fs);
    glCtx.linkProgram(program);
    if (!glCtx.getProgramParameter(program, glCtx.LINK_STATUS)) return;

    glCtx.useProgram(program);

    const buffer = glCtx.createBuffer();
    glCtx.bindBuffer(glCtx.ARRAY_BUFFER, buffer);
    glCtx.bufferData(
      glCtx.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      glCtx.STATIC_DRAW
    );

    const posLoc = glCtx.getAttribLocation(program, "a_position");
    glCtx.enableVertexAttribArray(posLoc);
    glCtx.vertexAttribPointer(posLoc, 2, glCtx.FLOAT, false, 0, 0);

    const uTime = glCtx.getUniformLocation(program, "u_time");
    const uRes = glCtx.getUniformLocation(program, "u_resolution");
    const uMouse = glCtx.getUniformLocation(program, "u_mouse");

    let rafId = 0;
    const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };

    const resize = () => {
      // Half-res DPR keeps the misty fBm ultra-silky and super light on GPU
      const scale = Math.min(window.devicePixelRatio || 1, 1.25) * 0.65;
      const w = Math.max(1, Math.floor(window.innerWidth * scale));
      const h = Math.max(1, Math.floor(window.innerHeight * scale));
      canvas.width = w;
      canvas.height = h;
      glCtx.viewport(0, 0, w, h);
    };

    const onPointerMove = (e: PointerEvent) => {
      mouse.tx = e.clientX / Math.max(1, window.innerWidth);
      mouse.ty = 1.0 - e.clientY / Math.max(1, window.innerHeight);
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    const startTime = performance.now();
    const render = (now: number) => {
      mouse.x += (mouse.tx - mouse.x) * 0.03;
      mouse.y += (mouse.ty - mouse.y) * 0.03;

      glCtx.uniform1f(uTime, (now - startTime) * 0.001);
      glCtx.uniform2f(uRes, canvas.width, canvas.height);
      glCtx.uniform2f(uMouse, mouse.x, mouse.y);
      glCtx.drawArrays(glCtx.TRIANGLES, 0, 6);

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      glCtx.deleteProgram(program);
      glCtx.deleteShader(vs);
      glCtx.deleteShader(fs);
      glCtx.deleteBuffer(buffer);
    };
  }, []);

  return (
    <div
      className={`fixed inset-0 pointer-events-none z-0 overflow-hidden bg-[#FDFCF8] ${className}`}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="w-full h-full block" />
    </div>
  );
}
