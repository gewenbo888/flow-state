"use client";

import { useEffect, useRef, useState } from "react";
import { T, useLang } from "./lang";

/**
 * TimeDistortion — a visualization of how TIME DISSOLVES inside flow.
 *
 * A temporal tunnel: concentric rings receding into a vanishing point, with
 * slow-motion light particles streaming inward and a procedurally-drawn
 * melting Dalí-style clock floating at the center. The cursor bends spacetime —
 * its position warps the tunnel toward it (gravitational-lens displacement),
 * and its speed sets the subjective time rate: still cursor → near-freeze,
 * fast cursor → time races. A live bilingual readout reports the rate.
 */

type Particle = {
  ang: number; // angular position around tunnel
  depth: number; // 0 (far, at vanishing point) → 1 (near, edge)
  speed: number; // base inward speed
  hue: number; // 0 ion, 1 cyan, 2 plasma
  size: number;
};

const RING_COUNT = 26;
const PARTICLE_COUNT = 170;

// palette
const ION: [number, number, number] = [59, 135, 255];
const CYAN: [number, number, number] = [34, 211, 238];
const PLASMA: [number, number, number] = [155, 92, 255];

function hueColor(h: number): [number, number, number] {
  if (h < 1) return ION;
  if (h < 2) return CYAN;
  return PLASMA;
}

export default function TimeDistortion() {
  const { lang } = useLang();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // live subjective-time-rate, surfaced to React for the holo readout
  const [rate, setRate] = useState(1);

  // mutable state that must not trigger re-render
  const stateRef = useRef({
    // pointer in CSS pixels, relative to canvas
    pointer: { x: 0, y: 0 },
    // smoothed warp target (lerped toward pointer offset from center)
    warp: { x: 0, y: 0 },
    // smoothed warp strength 0..1
    strength: 0,
    // smoothed time rate
    timeRate: 1,
    // last pointer for velocity
    last: { x: 0, y: 0, t: 0 },
    // instantaneous pointer speed (px/ms), smoothed
    velocity: 0,
    // accumulated clock-phase (drives hand rotation; advances with time rate)
    clockPhase: 0,
    hasPointer: false,
  });

  useEffect(() => {
    const canvasEl = canvasRef.current;
    if (!canvasEl) return;
    const ctxMaybe = canvasEl.getContext("2d");
    if (!ctxMaybe) return;
    // bind to non-null locals so closures keep the narrowed types
    const canvas: HTMLCanvasElement = canvasEl;
    const ctx: CanvasRenderingContext2D = ctxMaybe;

    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const S = stateRef.current;

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let cssW = 0;
    let cssH = 0;

    const particles: Particle[] = [];
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      particles.push({
        ang: Math.random() * Math.PI * 2,
        depth: Math.random(),
        speed: 0.05 + Math.random() * 0.12,
        hue: Math.floor(Math.random() * 3),
        size: 0.6 + Math.random() * 1.8,
      });
    }

    function resize() {
      const rect = canvas.getBoundingClientRect();
      cssW = Math.max(1, rect.width);
      cssH = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      // center the pointer initially so the scene reads sensibly before move
      if (!S.hasPointer) {
        S.pointer.x = cssW / 2;
        S.pointer.y = cssH / 2;
        S.last.x = S.pointer.x;
        S.last.y = S.pointer.y;
      }
    }
    resize();

    function onPointer(e: PointerEvent) {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const now = performance.now();
      const dt = Math.max(1, now - S.last.t);
      const dx = x - S.last.x;
      const dy = y - S.last.y;
      const inst = Math.sqrt(dx * dx + dy * dy) / dt; // px per ms
      // smooth velocity
      S.velocity = S.velocity + (inst - S.velocity) * 0.4;
      S.pointer.x = x;
      S.pointer.y = y;
      S.last.x = x;
      S.last.y = y;
      S.last.t = now;
      S.hasPointer = true;
    }

    function onLeave() {
      // when leaving, drift pointer back toward center → time freezes
      S.hasPointer = false;
    }

    window.addEventListener("resize", resize);
    canvas.addEventListener("pointermove", onPointer);
    canvas.addEventListener("pointerleave", onLeave);

    let raf = 0;
    let prev = performance.now();
    let rateReportAccum = 0;
    let lastReported = -1;

    const TWO_PI = Math.PI * 2;

    function lerp(a: number, b: number, t: number) {
      return a + (b - a) * t;
    }

    function draw(t: number) {
      const frameDt = Math.min(50, t - prev);
      prev = t;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const cx = cssW / 2;
      const cy = cssH / 2;
      const maxR = Math.sqrt(cx * cx + cy * cy) * 1.04;

      // ---- decay pointer velocity when idle ----
      // velocity naturally bleeds toward 0 each frame; movement re-injects it
      S.velocity *= reduceMotion ? 0.85 : 0.93;

      // ---- subjective time rate from cursor speed ----
      // map smoothed velocity (px/ms) → rate. still ≈ 0.18×, fast ≈ 4×
      const targetRate = reduceMotion
        ? 0.6
        : Math.min(4, 0.18 + S.velocity * 2.3);
      S.timeRate = lerp(S.timeRate, targetRate, 0.07);

      // ---- warp target: offset of pointer from center, normalized ----
      // when no pointer, ease warp back to neutral (no displacement)
      const px = S.hasPointer ? S.pointer.x : cx;
      const py = S.hasPointer ? S.pointer.y : cy;
      const offX = (px - cx) / Math.max(1, cx);
      const offY = (py - cy) / Math.max(1, cy);
      // warp strength rises with movement; lens pull rises with offset
      const targetStrength = reduceMotion
        ? 0.15
        : Math.min(1, 0.12 + S.velocity * 1.6);
      S.strength = lerp(S.strength, targetStrength, 0.06);
      S.warp.x = lerp(S.warp.x, offX, 0.05);
      S.warp.y = lerp(S.warp.y, offY, 0.05);

      // lens displacement magnitude in px, biased by strength
      const lensX = S.warp.x * S.strength * Math.min(cssW, cssH) * 0.42;
      const lensY = S.warp.y * S.strength * Math.min(cssW, cssH) * 0.42;

      // effective per-frame time advance
      const adv = (frameDt / 16.6667) * S.timeRate;
      S.clockPhase += adv * 0.012;

      // ===== background: deep void with vignette toward vanishing point =====
      ctx.globalCompositeOperation = "source-over";
      const bg = ctx.createRadialGradient(
        cx + lensX * 0.5,
        cy + lensY * 0.5,
        0,
        cx + lensX * 0.5,
        cy + lensY * 0.5,
        maxR
      );
      bg.addColorStop(0, "rgba(8,14,30,0.55)");
      bg.addColorStop(0.5, "rgba(4,6,12,0.85)");
      bg.addColorStop(1, "rgba(2,3,8,1)");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, cssW, cssH);

      // additive glow from here on for the tunnel + streaks
      ctx.globalCompositeOperation = "lighter";

      // vanishing point shifts toward cursor (the spacetime "well")
      const vpX = cx + lensX;
      const vpY = cy + lensY;

      // ===== concentric receding rings (the temporal tunnel) =====
      // depth parameter d: 0 at vanishing point → 1 at outer edge.
      // a slow rotation per ring sells the receding-tunnel feel.
      for (let i = 0; i < RING_COUNT; i++) {
        // phase makes rings appear to fly outward over time
        const phase = (i / RING_COUNT + S.clockPhase * 0.5) % 1;
        const d = phase;
        // non-linear radius → tunnel perspective
        const r = Math.pow(d, 1.7) * maxR;
        if (r < 2) continue;

        // ring center lerps from vanishing point (far) to true center (near)
        const lx = lerp(vpX, cx, d);
        const ly = lerp(vpY, cy, d);

        // gravitational-lens squash: rings near the cursor stretch toward it
        const pull = (1 - d) * S.strength;
        const ex = 1 + S.warp.x * pull * 0.9;
        const ey = 1 + S.warp.y * pull * 0.9;

        const col = i % 3 === 0 ? CYAN : i % 3 === 1 ? ION : PLASMA;
        const alpha = (0.04 + d * 0.16) * (0.5 + 0.5 * S.timeRate / 4);

        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(S.clockPhase * (i % 2 === 0 ? 0.4 : -0.3) + i * 0.2);
        ctx.scale(Math.abs(ex), Math.abs(ey));
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, TWO_PI);
        ctx.lineWidth = 0.6 + d * 1.6;
        ctx.strokeStyle = `rgba(${col[0]},${col[1]},${col[2]},${alpha})`;
        ctx.stroke();
        ctx.restore();
      }

      // ===== radial vanishing-point spokes (grid receding) =====
      const spokes = 18;
      for (let i = 0; i < spokes; i++) {
        const a = (i / spokes) * TWO_PI + S.clockPhase * 0.15;
        const ix = vpX + Math.cos(a) * maxR;
        const iy = vpY + Math.sin(a) * maxR;
        const g = ctx.createLinearGradient(vpX, vpY, ix, iy);
        g.addColorStop(0, "rgba(140,192,255,0.0)");
        g.addColorStop(0.18, `rgba(59,135,255,${0.05 + S.strength * 0.06})`);
        g.addColorStop(1, "rgba(34,211,238,0.0)");
        ctx.beginPath();
        ctx.moveTo(vpX, vpY);
        ctx.lineTo(ix, iy);
        ctx.lineWidth = 1;
        ctx.strokeStyle = g;
        ctx.stroke();
      }

      // ===== slow-motion light particles streaming inward → vanishing point =====
      for (const p of particles) {
        // particles flow inward (depth shrinks toward 0) at time-scaled speed
        p.depth -= p.speed * adv * 0.02;
        if (p.depth <= 0.01) {
          p.depth = 1;
          p.ang = Math.random() * TWO_PI;
        }
        const d = p.depth;
        const r = Math.pow(d, 1.7) * maxR;
        // each particle orbits slightly + is pulled by the lens
        const lx = lerp(vpX, cx, d);
        const ly = lerp(vpY, cy, d);
        const ang = p.ang + S.clockPhase * 0.6 * (1 - d);
        const pull = (1 - d) * S.strength;
        const x = lx + Math.cos(ang) * r * (1 + S.warp.x * pull);
        const y = ly + Math.sin(ang) * r * (1 + S.warp.y * pull);

        // streak length grows with time rate (motion blur of streaming light)
        const streak = (4 + S.timeRate * 22) * (0.3 + d);
        const tailAng = Math.atan2(y - ly, x - lx);
        const tx = x - Math.cos(tailAng) * streak * 0.16;
        const ty = y - Math.sin(tailAng) * streak * 0.16;

        const col = hueColor(p.hue);
        const a = (0.12 + d * 0.6) * Math.min(1, 0.3 + S.timeRate / 3);

        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(x, y);
        ctx.lineWidth = p.size * (0.5 + d);
        ctx.strokeStyle = `rgba(${col[0]},${col[1]},${col[2]},${a})`;
        ctx.lineCap = "round";
        ctx.stroke();

        // bright head
        ctx.beginPath();
        ctx.arc(x, y, p.size * (0.5 + d) * 0.9, 0, TWO_PI);
        ctx.fillStyle = `rgba(${Math.min(255, col[0] + 70)},${Math.min(
          255,
          col[1] + 60
        )},255,${a * 0.9})`;
        ctx.fill();
      }

      // ===== the melting Dalí clock, floating at the center of the tunnel =====
      drawMeltingClock(ctx, cx, cy, Math.min(cssW, cssH), S);

      // ===== report the live subjective time rate to React (throttled) =====
      rateReportAccum += frameDt;
      if (rateReportAccum > 90) {
        rateReportAccum = 0;
        const rounded = Math.round(S.timeRate * 10) / 10;
        if (rounded !== lastReported) {
          lastReported = rounded;
          setRate(rounded);
        }
      }

      raf = requestAnimationFrame(draw);
    }

    /** Procedural surreal clock whose hands + ticks bend and drip. */
    function drawMeltingClock(
      c: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      span: number,
      St: typeof S
    ) {
      const R = span * 0.16; // clock radius
      // melt amount grows when time crawls (slow rate = more dissolved)
      const melt = 1 - Math.min(1, St.timeRate / 2.2); // 0 fast → ~0.9 still
      const droop = R * (0.5 + melt * 1.7);

      // clock drifts gently with the warp (it floats within the tunnel)
      const fx = cx + St.warp.x * span * 0.05;
      const fy = cy + St.warp.y * span * 0.05 + Math.sin(St.clockPhase * 1.3) * R * 0.04;

      c.save();
      c.translate(fx, fy);

      // soft halo behind the dial (additive)
      c.globalCompositeOperation = "lighter";
      const halo = c.createRadialGradient(0, 0, 0, 0, 0, R * 2.1);
      halo.addColorStop(0, "rgba(59,135,255,0.20)");
      halo.addColorStop(0.5, "rgba(155,92,255,0.10)");
      halo.addColorStop(1, "rgba(4,6,12,0)");
      c.fillStyle = halo;
      c.beginPath();
      c.arc(0, 0, R * 2.1, 0, Math.PI * 2);
      c.fill();

      // dial body: a circle that sags into a drip at the bottom (bezier melt)
      c.globalCompositeOperation = "source-over";
      c.beginPath();
      const segs = 80;
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2 - Math.PI / 2;
        // vertical melt factor: stronger near the bottom of the dial
        const downness = Math.max(0, Math.sin(a)); // 0 top → 1 bottom
        const sag = droop * Math.pow(downness, 2.2);
        const rr = R * (1 + melt * 0.12 * Math.sin(a * 3 + St.clockPhase));
        const x = Math.cos(a) * rr * (1 - melt * 0.18 * downness);
        const y = Math.sin(a) * rr + sag;
        if (i === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.closePath();
      const face = c.createLinearGradient(0, -R, 0, R + droop);
      face.addColorStop(0, "rgba(16,26,43,0.92)");
      face.addColorStop(1, "rgba(7,11,20,0.96)");
      c.fillStyle = face;
      c.fill();
      c.lineWidth = 2;
      c.strokeStyle = "rgba(140,192,255,0.55)";
      c.stroke();

      // tick marks — they elongate and smear toward the bottom (melting)
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
        const downness = Math.max(0, Math.sin(a));
        const smear = melt * droop * Math.pow(downness, 2.4);
        const inner = R * 0.82;
        const outer = R * (0.95 + melt * 0.05);
        const x1 = Math.cos(a) * inner;
        const y1 = Math.sin(a) * inner;
        const x2 = Math.cos(a) * outer;
        const y2 = Math.sin(a) * outer + smear;
        c.beginPath();
        c.moveTo(x1, y1);
        // bend the tick with a control point dragged downward
        c.quadraticCurveTo(
          (x1 + x2) / 2 + smear * 0.2,
          (y1 + y2) / 2 + smear * 0.6,
          x2,
          y2
        );
        c.lineWidth = i % 3 === 0 ? 3 : 1.4;
        c.strokeStyle = `rgba(155,224,251,${0.7 - melt * 0.2})`;
        c.lineCap = "round";
        c.stroke();
      }

      // hands — bent, elongated, smearing; rotation advances with time rate
      // when time crawls they nearly stop; when it races they sweep.
      const minuteAng = St.clockPhase * 1.0;
      const hourAng = St.clockPhase * 0.0833;

      const drawHand = (
        ang: number,
        len: number,
        width: number,
        col: string
      ) => {
        const ex = Math.cos(ang - Math.PI / 2);
        const ey = Math.sin(ang - Math.PI / 2);
        const tipX = ex * len;
        // hands droop downward as they melt (gravity on the tip)
        const tipY = ey * len + melt * droop * 0.5 * Math.max(0, ey + 0.4);
        // bend control point sags
        const ctrlX = ex * len * 0.5 - melt * 8;
        const ctrlY = ey * len * 0.5 + melt * droop * 0.35;
        c.beginPath();
        c.moveTo(0, 0);
        c.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
        c.lineWidth = width;
        c.strokeStyle = col;
        c.lineCap = "round";
        // glow
        c.shadowColor = col;
        c.shadowBlur = 12;
        c.stroke();
        c.shadowBlur = 0;
      };

      drawHand(hourAng, R * 0.5, 4.5, "rgba(140,192,255,0.95)");
      drawHand(minuteAng, R * 0.78, 3, "rgba(155,240,251,0.95)");

      // center hub
      c.beginPath();
      c.arc(0, 0, 4.5, 0, Math.PI * 2);
      c.fillStyle = "rgba(155,92,255,0.95)";
      c.shadowColor = "rgba(155,92,255,0.9)";
      c.shadowBlur = 14;
      c.fill();
      c.shadowBlur = 0;

      // a slow molten drip falling off the bottom when time is frozen
      if (melt > 0.4) {
        const dripLen = (melt - 0.4) * droop * 1.4;
        const dx = -R * 0.18;
        c.beginPath();
        c.moveTo(dx - 3, R + droop * 0.5);
        c.quadraticCurveTo(dx, R + droop * 0.5 + dripLen, dx + 3, R + droop * 0.5);
        c.fillStyle = "rgba(7,11,20,0.96)";
        c.fill();
        c.strokeStyle = "rgba(140,192,255,0.4)";
        c.lineWidth = 1;
        c.stroke();
        // droplet
        c.beginPath();
        c.arc(dx, R + droop * 0.5 + dripLen, 4 + melt * 3, 0, Math.PI * 2);
        c.fillStyle = "rgba(34,211,238,0.5)";
        c.fill();
      }

      c.restore();
      c.globalCompositeOperation = "lighter";
    }

    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      canvas.removeEventListener("pointermove", onPointer);
      canvas.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  // ---- bilingual descriptor for the current rate ----
  const descriptor = (() => {
    if (rate < 0.4) return { en: "time freezes", zh: "时间凝固" };
    if (rate < 0.85) return { en: "time crawls", zh: "时间缓行" };
    if (rate < 1.4) return { en: "time flows", zh: "时间流淌" };
    if (rate < 2.6) return { en: "time quickens", zh: "时间加速" };
    return { en: "time races", zh: "时间飞驰" };
  })();

  return (
    <section className="relative w-full overflow-hidden bg-void-950 grid-bg">
      {/* component-local keyframes */}
      <style>{`
        @keyframes td-pulse { 0%,100% { opacity:.55 } 50% { opacity:1 } }
        @keyframes td-rise { from { opacity:0; transform:translateY(14px) } to { opacity:1; transform:translateY(0) } }
        .td-rise { animation: td-rise .9s cubic-bezier(.2,.7,.2,1) both; }
        .td-pulse { animation: td-pulse 2.6s ease-in-out infinite; }
      `}</style>

      <div className="relative mx-auto max-w-6xl px-5 py-16 sm:py-20">
        {/* heading */}
        <div className="td-rise mb-6 text-center">
          <div className={`label-mono mb-3 ${lang === "zh" ? "zh" : ""}`}>
            <T v={{ en: "Temporal Field // 04", zh: "时间场 // 04" }} />
          </div>
          <h2 className={`display text-3xl sm:text-5xl ion-text ${lang === "zh" ? "zh" : ""}`}>
            <T v={{ en: "Time Dissolves", zh: "时间消融" }} />
          </h2>
          <p className={`mx-auto mt-4 max-w-2xl text-sm sm:text-base text-ghost-300 ${lang === "zh" ? "zh" : ""}`}>
            <T
              v={{
                en: "In flow, the clock loses its grip. Move your cursor to bend spacetime — fast motion races the field, stillness lets time crawl toward a freeze.",
                zh: "进入心流，时钟失去掌控。移动光标即可弯曲时空——快速移动让场域飞驰，静止则让时间缓行直至凝固。",
              }}
            />
          </p>
        </div>

        <div className="mx-auto my-5 h-px w-40 rule-ion" />

        {/* canvas centerpiece */}
        <div className="td-rise relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-ion-500/15 bg-void-900/40 sm:aspect-[2/1]">
          <canvas
            ref={canvasRef}
            className="absolute inset-0 h-full w-full touch-none"
            aria-hidden="true"
          />

          {/* live subjective-time-rate readout (holo label) */}
          <div className="pointer-events-none absolute left-4 top-4 select-none holo rounded-lg px-4 py-3">
            <div className={`label-mono ${lang === "zh" ? "zh" : ""}`}>
              <T v={{ en: "Subjective Time Rate", zh: "主观时间速率" }} />
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="mono text-2xl sm:text-3xl cyan-text td-pulse">
                ×{rate.toFixed(1)}
              </span>
              <span className={`text-sm text-ghost-300 ${lang === "zh" ? "zh" : ""}`}>
                <T v={descriptor} />
              </span>
            </div>
            {/* rate meter */}
            <div className="mt-2 h-1 w-40 overflow-hidden rounded-full bg-ghost-500/15">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${Math.min(100, (rate / 4) * 100)}%`,
                  background:
                    "linear-gradient(90deg,#3b87ff,#22d3ee 55%,#9b5cff)",
                  transition: "width .15s linear",
                }}
              />
            </div>
          </div>

          {/* corner hint */}
          <div className="pointer-events-none absolute bottom-4 right-4 select-none">
            <div className={`label-mono text-right ${lang === "zh" ? "zh" : ""}`}>
              <T v={{ en: "Move cursor → bend spacetime", zh: "移动光标 → 弯曲时空" }} />
            </div>
          </div>
        </div>

        {/* footnote */}
        <p className={`td-rise mx-auto mt-6 max-w-xl text-center text-xs text-ghost-500 ${lang === "zh" ? "zh" : ""}`}>
          <T
            v={{
              en: "The melting clock at the center is procedural — its hands bend, its ticks smear, and it drips when the field falls still.",
              zh: "中央的融化时钟由程序绘制——指针弯曲、刻度晕染，当场域静止时缓缓滴落。",
            }}
          />
        </p>
      </div>
    </section>
  );
}
