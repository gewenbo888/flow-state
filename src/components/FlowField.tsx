"use client";

import { useEffect, useRef } from "react";

/* ============================================================================
   FlowField — full-bleed cinematic hero canvas for FLOW STATE (心流).
   Consciousness rendered in real-time: deep-space field, a luminous human
   silhouette, neural energy rivers flowing through the body, a slow breath
   pulse, quantum interference ripple, and gentle mouse / auto-orbit reactivity.

   Pure React + Canvas 2D. No external dependencies. SSR-safe.
   ========================================================================== */

/* ---- palette ------------------------------------------------------------- */
const VOID = "#04060c";
const ION = ["#1f6bff", "#3b87ff", "#5aa2ff", "#8cc0ff"] as const;
const CYAN = ["#22d3ee", "#5ce4f5"] as const;
const VIOLET = ["#7c3aed", "#9b5cff"] as const;

/* ---- small helpers ------------------------------------------------------- */
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const clamp = (v: number, lo: number, hi: number): number =>
  v < lo ? lo : v > hi ? hi : v;

/** Convert a #rrggbb hex string into an "r,g,b" fragment for rgba(). */
function rgb(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `${r},${g},${b}`;
}

/* ---- entities ------------------------------------------------------------ */
interface Star {
  x: number; // 0..1 normalized
  y: number; // 0..1 normalized
  z: number; // parallax depth 0.2..1
  r: number; // base radius (css px)
  tw: number; // twinkle phase
  tws: number; // twinkle speed
  hue: string; // "r,g,b"
}

interface Nebula {
  x: number; // 0..1
  y: number; // 0..1
  r: number; // 0..1 fraction of min dimension
  hue: string; // "r,g,b"
  phase: number;
  speed: number;
}

interface Particle {
  s: number; // arc-length progress 0..1 along its river
  spd: number; // speed
  river: number; // which river path
  lat: number; // lateral offset along the path (-1..1) * width
  r: number; // radius css px
  hue: string; // "r,g,b"
  life: number; // jitter so recycling isn't synchronized
}

/** A river is a cubic-ish vertical path expressed as control offsets (normalized
    to the silhouette frame). We sample it analytically each frame. */
interface River {
  ax: number; // top x offset
  bx: number; // upper-mid x offset
  cx: number; // lower-mid x offset
  dx: number; // bottom x offset
  width: number; // lateral spread
}

export default function FlowField() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvasEl = canvasRef.current;
    if (!canvasEl) return;
    const canvas: HTMLCanvasElement = canvasEl;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;
    const context: CanvasRenderingContext2D = ctx;

    const reduceMotion =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const isTouch =
      typeof window !== "undefined" &&
      ("ontouchstart" in window || navigator.maxTouchPoints > 0);

    /* ---- sizing (DPR-aware, capped at 2) -------------------------------- */
    let width = 0; // css px
    let height = 0; // css px
    let dpr = 1;

    /* ---- mouse / orbit state -------------------------------------------- */
    // Normalized target & smoothed pointer in -1..1 around center.
    const pointer = { tx: 0, ty: 0, x: 0, y: 0 };

    /* ---- scene buffers -------------------------------------------------- */
    let stars: Star[] = [];
    let nebulae: Nebula[] = [];
    let particles: Particle[] = [];
    let rivers: River[] = [];

    /* ---- silhouette frame (recomputed on resize) ------------------------ */
    const figure = {
      cx: 0, // center x (css px)
      cy: 0, // center y (css px)
      h: 0, // total figure height (css px)
      w: 0, // shoulder width (css px)
    };

    /* ---- river geometry sampler ----------------------------------------- */
    // t in 0..1 from top(head) to bottom(base). Returns css-px point on the
    // river, relative to the breathing/figure transform applied by caller.
    function riverPoint(
      r: River,
      t: number,
      out: { x: number; y: number }
    ): void {
      const top = figure.cy - figure.h * 0.52;
      const bot = figure.cy + figure.h * 0.5;
      const y = lerp(top, bot, t);
      // Catmull-ish blend across 4 control offsets.
      const u = t;
      const w0 = (1 - u) * (1 - u) * (1 - u);
      const w1 = 3 * (1 - u) * (1 - u) * u;
      const w2 = 3 * (1 - u) * u * u;
      const w3 = u * u * u;
      const offN = r.ax * w0 + r.bx * w1 + r.cx * w2 + r.dx * w3;
      out.x = figure.cx + offN * figure.w;
      out.y = y;
    }

    /* ---- build scene ---------------------------------------------------- */
    function buildStars(): void {
      // Density scaled to area but capped for performance.
      const target = Math.round(
        clamp((width * height) / 4200, 140, 360)
      );
      stars = new Array(target).fill(0).map(() => {
        const pick = Math.random();
        const hue =
          pick < 0.7
            ? rgb(ION[(Math.random() * ION.length) | 0])
            : pick < 0.88
            ? rgb(CYAN[(Math.random() * CYAN.length) | 0])
            : rgb(VIOLET[(Math.random() * VIOLET.length) | 0]);
        return {
          x: Math.random(),
          y: Math.random(),
          z: 0.2 + Math.random() * 0.8,
          r: 0.4 + Math.random() * 1.3,
          tw: Math.random() * Math.PI * 2,
          tws: 0.4 + Math.random() * 1.2,
          hue,
        };
      });
    }

    function buildNebulae(): void {
      nebulae = [
        { x: 0.28, y: 0.34, r: 0.55, hue: rgb(ION[0]), phase: 0, speed: 0.18 },
        { x: 0.74, y: 0.62, r: 0.48, hue: rgb(VIOLET[1]), phase: 2.1, speed: 0.13 },
        { x: 0.52, y: 0.5, r: 0.4, hue: rgb(CYAN[0]), phase: 4.0, speed: 0.22 },
      ];
    }

    function buildRivers(): void {
      // Five flowing channels: a central spine plus two pairs that bow outward
      // through the torso, suggesting neural energy currents along the body.
      rivers = [
        { ax: 0.0, bx: 0.02, cx: -0.02, dx: 0.0, width: 0.06 }, // spine
        { ax: 0.18, bx: 0.55, cx: 0.62, dx: 0.34, width: 0.05 },
        { ax: -0.18, bx: -0.55, cx: -0.62, dx: -0.34, width: 0.05 },
        { ax: 0.4, bx: 0.28, cx: 0.9, dx: 0.55, width: 0.045 },
        { ax: -0.4, bx: -0.28, cx: -0.9, dx: -0.55, width: 0.045 },
      ];
    }

    function buildParticles(): void {
      const target = reduceMotion
        ? 0
        : Math.round(clamp((width * height) / 5200, 120, 320));
      particles = new Array(target).fill(0).map(() => spawnParticle());
    }

    function spawnParticle(): Particle {
      const river = (Math.random() * rivers.length) | 0;
      const pick = Math.random();
      const hue =
        pick < 0.5
          ? rgb(ION[2])
          : pick < 0.8
          ? rgb(CYAN[1])
          : rgb(VIOLET[1]);
      return {
        s: Math.random(),
        spd: 0.04 + Math.random() * 0.09,
        river,
        lat: (Math.random() * 2 - 1),
        r: 0.6 + Math.random() * 1.6,
        hue,
        life: Math.random(),
      };
    }

    function resize(): void {
      const parent = canvas.parentElement;
      const rectW = parent ? parent.clientWidth : window.innerWidth;
      const rectH = parent ? parent.clientHeight : window.innerHeight;
      width = Math.max(1, rectW);
      height = Math.max(1, rectH);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Figure frame: centered, slightly above middle, height ~ 64% of view.
      figure.h = clamp(Math.min(height * 0.72, width * 0.95), 320, 1100);
      figure.w = figure.h * 0.2;
      figure.cx = width * 0.5;
      figure.cy = height * 0.52;

      buildStars();
      buildNebulae();
      buildRivers();
      buildParticles();
    }

    /* ---- silhouette path ------------------------------------------------ */
    // Builds a soft humanoid path (head + neck + torso + suggested limbs)
    // into the current context. Caller has already applied breath transform.
    function tracedFigure(): void {
      const { cx, cy, h, w } = figure;
      const top = cy - h * 0.52;
      const headR = h * 0.075;
      const headCy = top + headR * 1.15;
      const neckY = headCy + headR;
      const shoulderY = neckY + h * 0.05;
      const hipY = cy + h * 0.18;
      const shoulder = w * 1.15;
      const hip = w * 0.85;

      context.beginPath();
      // Head
      context.moveTo(cx, headCy - headR);
      context.arc(cx, headCy, headR, -Math.PI / 2, Math.PI * 1.5);
      context.closePath();

      // Torso (rounded trapezoid) + neck
      context.moveTo(cx - w * 0.18, neckY);
      context.quadraticCurveTo(cx - shoulder, shoulderY, cx - shoulder, shoulderY + h * 0.04);
      // left arm suggestion: down the side
      context.quadraticCurveTo(cx - shoulder * 1.02, hipY - h * 0.02, cx - hip * 0.92, hipY);
      // base / fading legs suggestion
      context.quadraticCurveTo(cx - hip * 0.5, hipY + h * 0.22, cx, cy + h * 0.46);
      context.quadraticCurveTo(cx + hip * 0.5, hipY + h * 0.22, cx + hip * 0.92, hipY);
      // right arm suggestion
      context.quadraticCurveTo(cx + shoulder * 1.02, hipY - h * 0.02, cx + shoulder, shoulderY + h * 0.04);
      context.quadraticCurveTo(cx + shoulder, shoulderY, cx + w * 0.18, neckY);
      context.closePath();
    }

    /* ---- main loop ------------------------------------------------------ */
    let raf = 0;
    let startTs = 0;
    let lastTs = 0;
    const pt = { x: 0, y: 0 }; // scratch for river sampling

    function frame(ts: number): void {
      if (!startTs) startTs = ts;
      if (!lastTs) lastTs = ts;
      const t = (ts - startTs) / 1000; // seconds
      let dt = (ts - lastTs) / 1000;
      lastTs = ts;
      if (dt > 0.05) dt = 0.05; // clamp after tab-switch stalls

      // Breath cycle ~8s.
      const breath = reduceMotion
        ? 0
        : Math.sin((t / 8) * Math.PI * 2);
      const breathScale = 1 + breath * 0.018;
      const breathGlow = 0.5 + 0.5 * (breath * 0.5 + 0.5);

      // Pointer smoothing / auto-orbit on touch.
      if (isTouch && !reduceMotion) {
        pointer.tx = Math.cos(t * 0.25) * 0.6;
        pointer.ty = Math.sin(t * 0.19) * 0.4;
      }
      pointer.x = lerp(pointer.x, pointer.tx, reduceMotion ? 1 : 0.045);
      pointer.y = lerp(pointer.y, pointer.ty, reduceMotion ? 1 : 0.045);

      /* clear to void */
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.clearRect(0, 0, width, height);
      context.fillStyle = VOID;
      context.fillRect(0, 0, width, height);

      const minDim = Math.min(width, height);

      /* ---- nebulae (soft breathing glows) ------------------------------ */
      context.globalCompositeOperation = "lighter";
      for (const n of nebulae) {
        const ph = reduceMotion ? 0 : Math.sin(t * n.speed + n.phase);
        const rad = n.r * minDim * (1 + ph * 0.08);
        const nx = n.x * width + pointer.x * 22 * (n.r);
        const ny = n.y * height + pointer.y * 18 * (n.r);
        const g = context.createRadialGradient(nx, ny, 0, nx, ny, rad);
        const a = 0.1 + 0.05 * (ph * 0.5 + 0.5);
        g.addColorStop(0, `rgba(${n.hue},${a})`);
        g.addColorStop(0.45, `rgba(${n.hue},${a * 0.4})`);
        g.addColorStop(1, `rgba(${n.hue},0)`);
        context.fillStyle = g;
        context.fillRect(0, 0, width, height);
      }

      /* ---- stars (parallax + twinkle) ---------------------------------- */
      for (const s of stars) {
        const px = pointer.x * 26 * s.z;
        const py = pointer.y * 22 * s.z;
        const x = s.x * width + px;
        const y = s.y * height + py;
        const tw = reduceMotion
          ? 0.7
          : 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * s.tws + s.tw));
        const r = s.r * (0.7 + s.z * 0.6);
        context.beginPath();
        context.arc(x, y, r, 0, Math.PI * 2);
        context.fillStyle = `rgba(${s.hue},${0.5 * tw})`;
        context.fill();
        if (s.z > 0.7) {
          // brighter stars get a soft halo
          const g = context.createRadialGradient(x, y, 0, x, y, r * 5);
          g.addColorStop(0, `rgba(${s.hue},${0.22 * tw})`);
          g.addColorStop(1, `rgba(${s.hue},0)`);
          context.fillStyle = g;
          context.beginPath();
          context.arc(x, y, r * 5, 0, Math.PI * 2);
          context.fill();
        }
      }
      context.globalCompositeOperation = "source-over";

      /* ---- breathing transform for figure + rivers --------------------- */
      const driftX = pointer.x * 14;
      const driftY = pointer.y * 12;
      context.save();
      context.translate(figure.cx + driftX, figure.cy + driftY);
      context.scale(breathScale, breathScale);
      context.translate(-figure.cx, -figure.cy);

      /* ---- quantum interference ripple near the figure ----------------- */
      context.globalCompositeOperation = "lighter";
      const ripples = reduceMotion ? 2 : 4;
      for (let i = 0; i < ripples; i++) {
        const phase = reduceMotion
          ? 0.5
          : ((t * 0.12 + i / ripples) % 1);
        const rr = phase * figure.h * 0.85;
        const alpha = (1 - phase) * 0.06;
        if (alpha <= 0.002) continue;
        context.beginPath();
        context.arc(figure.cx, figure.cy + figure.h * 0.05, rr, 0, Math.PI * 2);
        context.strokeStyle = `rgba(${rgb(CYAN[1])},${alpha})`;
        context.lineWidth = 1.2;
        context.stroke();
      }
      context.globalCompositeOperation = "source-over";

      /* ---- luminous silhouette body ------------------------------------ */
      // Inner glow fill via radial gradient masked by the figure path.
      tracedFigure();
      context.save();
      context.clip();
      const bodyG = context.createLinearGradient(
        0,
        figure.cy - figure.h * 0.52,
        0,
        figure.cy + figure.h * 0.5
      );
      bodyG.addColorStop(0, `rgba(${rgb(ION[3])},${0.1 * breathGlow})`);
      bodyG.addColorStop(0.5, `rgba(${rgb(CYAN[0])},${0.07 * breathGlow})`);
      bodyG.addColorStop(1, `rgba(${rgb(VIOLET[1])},${0.06 * breathGlow})`);
      context.fillStyle = bodyG;
      context.fillRect(0, 0, width, height);
      // central core glow at the heart/spine
      const core = context.createRadialGradient(
        figure.cx,
        figure.cy - figure.h * 0.05,
        0,
        figure.cx,
        figure.cy - figure.h * 0.05,
        figure.h * 0.32
      );
      core.addColorStop(0, `rgba(${rgb(CYAN[1])},${0.16 * breathGlow})`);
      core.addColorStop(1, `rgba(${rgb(CYAN[1])},0)`);
      context.globalCompositeOperation = "lighter";
      context.fillStyle = core;
      context.fillRect(0, 0, width, height);
      context.globalCompositeOperation = "source-over";
      context.restore();

      // Outline stroke — faint luminous edge.
      tracedFigure();
      context.strokeStyle = `rgba(${rgb(ION[3])},${0.22 + 0.12 * breathGlow})`;
      context.lineWidth = 1.4;
      context.shadowColor = `rgba(${rgb(CYAN[0])},0.5)`;
      context.shadowBlur = 14;
      context.stroke();
      context.shadowBlur = 0;

      /* ---- neural energy rivers (additive particles) ------------------- */
      context.globalCompositeOperation = "lighter";
      // Figure vertical extent for "inside body" brightening.
      const insideTop = 0.08; // t where head/torso begins
      const insideBot = 0.86; // t where base fades
      for (const p of particles) {
        if (!reduceMotion) {
          p.s += p.spd * dt;
          if (p.s > 1) {
            // recycle from the top with fresh jitter
            p.s -= 1;
            p.lat = Math.random() * 2 - 1;
            p.spd = 0.04 + Math.random() * 0.09;
          }
        }
        const r = rivers[p.river];
        riverPoint(r, p.s, pt);

        // lateral spread + mouse-bend: nearest streams attract toward pointer.
        let lateral = p.lat * r.width * figure.w;
        const pxWorld = figure.cx + pointer.x * (width * 0.32);
        const pyWorld = figure.cy + pointer.y * (height * 0.32);
        const dx = pxWorld - pt.x;
        const dy = pyWorld - pt.y;
        const dist = Math.hypot(dx, dy);
        const bend = clamp(1 - dist / (figure.h * 0.9), 0, 1);
        const x = pt.x + lateral + dx * bend * 0.16;
        const y = pt.y + dy * bend * 0.05;

        // Brightness: brighten while passing through the body region.
        const inBody =
          p.s > insideTop && p.s < insideBot
            ? Math.sin(
                ((p.s - insideTop) / (insideBot - insideTop)) * Math.PI
              )
            : 0.18;
        const a = (0.18 + inBody * 0.6) * (0.7 + 0.3 * breathGlow);
        const rad = p.r * (0.7 + inBody * 1.1);

        const g = context.createRadialGradient(x, y, 0, x, y, rad * 4);
        g.addColorStop(0, `rgba(${p.hue},${a})`);
        g.addColorStop(0.4, `rgba(${p.hue},${a * 0.5})`);
        g.addColorStop(1, `rgba(${p.hue},0)`);
        context.fillStyle = g;
        context.beginPath();
        context.arc(x, y, rad * 4, 0, Math.PI * 2);
        context.fill();

        // bright core dot
        context.fillStyle = `rgba(${rgb(CYAN[1])},${a})`;
        context.beginPath();
        context.arc(x, y, rad * 0.6, 0, Math.PI * 2);
        context.fill();
      }
      context.globalCompositeOperation = "source-over";
      context.restore(); // breathing transform

      /* ---- top & bottom void vignette for hero-text legibility --------- */
      const vg = context.createLinearGradient(0, 0, 0, height);
      vg.addColorStop(0, `rgba(4,6,12,0.55)`);
      vg.addColorStop(0.4, `rgba(4,6,12,0)`);
      vg.addColorStop(0.7, `rgba(4,6,12,0)`);
      vg.addColorStop(1, `rgba(4,6,12,0.7)`);
      context.fillStyle = vg;
      context.fillRect(0, 0, width, height);

      raf = window.requestAnimationFrame(frame);
    }

    /* ---- event handlers ------------------------------------------------- */
    function onPointerMove(e: PointerEvent): void {
      if (isTouch) return; // touch uses auto-orbit
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      pointer.tx = clamp(nx, -1, 1);
      pointer.ty = clamp(ny, -1, 1);
    }

    function onResize(): void {
      resize();
    }

    /* ---- boot ----------------------------------------------------------- */
    resize();
    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    raf = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        display: "block",
        background: "transparent",
        pointerEvents: "none",
      }}
    />
  );
}
