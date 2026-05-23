"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { T, useLang } from "./lang";

/* ------------------------------------------------------------------ *
 * The eight mental-state sectors of the Csikszentmihalyi
 * challenge–skill flow model. Sectors are defined by the ANGLE of the
 * vector from the centre of the plane (skill on X, challenge on Y).
 * Angle 45° (skill==challenge, both rising) is the FLOW diagonal.
 * ------------------------------------------------------------------ */

type StateKey =
  | "flow"
  | "arousal"
  | "anxiety"
  | "worry"
  | "apathy"
  | "boredom"
  | "relaxation"
  | "control";

type Bi = { en: string; zh: string };

interface Sector {
  key: StateKey;
  /* centre angle in degrees, measured CCW from +X (skill) axis */
  angle: number;
  name: Bi;
  desc: Bi;
  /* base hue [r,g,b] for the soft region fill */
  rgb: [number, number, number];
}

/* Sectors ordered around the circle. The diagonal (45°) is flow.
   Going counter-clockwise (rising challenge, dropping skill):
     45  flow        — challenge meets skill
     67.5 arousal    — challenge a touch above skill
     90  anxiety     — challenge clearly above skill
     112.5 worry     — high challenge, low skill (top-left)
     135 worry zone / 157.5+ apathy as skill→0 …
   Going clockwise (rising skill, dropping challenge):
     22.5 control    — skill a touch above challenge
     0   relaxation  — high skill, moderate-low challenge
     -22.5 boredom   — skill outstrips the task
   Apathy sits at the low/low corner (≈225°). */
const SECTORS: Sector[] = [
  {
    key: "flow",
    angle: 45,
    name: { en: "FLOW", zh: "心流" },
    desc: {
      en: "Challenge meets skill — the current runs and the self dissolves into the doing.",
      zh: "挑战与能力相称 —— 水流贯通，自我消融于行动之中。",
    },
    rgb: [59, 135, 255],
  },
  {
    key: "arousal",
    angle: 70,
    name: { en: "AROUSAL", zh: "亢奋" },
    desc: {
      en: "Challenge runs a little ahead of skill — alert, stretched, learning at the edge.",
      zh: "挑战略高于能力 —— 警觉、被拉伸，在边缘处学习成长。",
    },
    rgb: [110, 170, 255],
  },
  {
    key: "anxiety",
    angle: 100,
    name: { en: "ANXIETY", zh: "焦虑" },
    desc: {
      en: "The task overwhelms — challenge far outstrips skill and tension climbs.",
      zh: "任务压垮自我 —— 挑战远超能力，紧张攀升。",
    },
    rgb: [155, 92, 255],
  },
  {
    key: "worry",
    angle: 130,
    name: { en: "WORRY", zh: "担忧" },
    desc: {
      en: "High demand, little to meet it — unease without enough skill to act.",
      zh: "要求高而无力应对 —— 缺乏能力的不安。",
    },
    rgb: [180, 110, 220],
  },
  {
    key: "apathy",
    angle: 215,
    name: { en: "APATHY", zh: "冷漠" },
    desc: {
      en: "Nothing demanded, nothing offered — low challenge and low skill flatten attention.",
      zh: "无所要求，亦无所付出 —— 低挑战与低能力使注意力归于平淡。",
    },
    rgb: [90, 100, 125],
  },
  {
    key: "boredom",
    angle: 290,
    name: { en: "BOREDOM", zh: "厌倦" },
    desc: {
      en: "Skill outstrips the task — capacity idles, the mind wanders for want of demand.",
      zh: "能力超出任务 —— 才能闲置，心智因缺乏挑战而游离。",
    },
    rgb: [90, 130, 140],
  },
  {
    key: "relaxation",
    angle: 340,
    name: { en: "RELAXATION", zh: "放松" },
    desc: {
      en: "Strong skill, gentle demand — easy mastery, calm and unhurried.",
      zh: "能力充沛而要求温和 —— 从容驾驭，平静而舒缓。",
    },
    rgb: [60, 200, 230],
  },
  {
    key: "control",
    angle: 20,
    name: { en: "CONTROL", zh: "掌控" },
    desc: {
      en: "Skill a step ahead of challenge — confident command, secure and capable.",
      zh: "能力略高于挑战 —— 自信掌控，稳健而胜任。",
    },
    rgb: [34, 211, 238],
  },
];

const SECTOR_BY_KEY = Object.fromEntries(SECTORS.map((s) => [s.key, s])) as Record<
  StateKey,
  Sector
>;

/* Classify a (skill, challenge) point in [0,1]^2 into a sector. */
function classify(skill: number, challenge: number): { key: StateKey; inFlow: boolean; intensity: number } {
  const dx = skill - 0.5;
  const dy = challenge - 0.5;
  const r = Math.hypot(dx, dy);
  // near the dead centre everything is mild → treat as flow-ish but weak
  let ang = (Math.atan2(dy, dx) * 180) / Math.PI; // -180..180
  if (ang < 0) ang += 360; // 0..360

  // Distance from the perfect-balance diagonal (challenge == skill).
  const diagDist = Math.abs(challenge - skill); // 0 on the diagonal
  // Flow channel: along the diagonal AND not stuck in the very low corner.
  const along = (skill + challenge) / 2; // position along the diagonal
  const inFlow = diagDist < 0.16 && along > 0.18;

  if (inFlow) {
    // intensity 0..1: tighter to diagonal & higher along = stronger flow
    const tight = 1 - diagDist / 0.16;
    const high = Math.min(1, (along - 0.18) / 0.6);
    return { key: "flow", inFlow: true, intensity: Math.max(0.15, tight * 0.65 + high * 0.35) };
  }

  // Apathy dominates the low/low corner regardless of fine angle.
  if (skill < 0.34 && challenge < 0.34) {
    return { key: "apathy", inFlow: false, intensity: Math.min(1, 0.4 + (0.34 - Math.min(skill, challenge)) * 2) };
  }

  // Otherwise pick the nearest sector by angle.
  let best = SECTORS[0];
  let bestD = 999;
  for (const s of SECTORS) {
    let d = Math.abs(ang - s.angle);
    if (d > 180) d = 360 - d;
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  const intensity = Math.min(1, 0.35 + r * 1.1);
  return { key: best.key, inFlow: false, intensity };
}

export default function FlowChannel() {
  const { lang } = useLang();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const reducedRef = useRef(false);

  // Marker position in normalised plane coords [0,1] (skill, challenge).
  const posRef = useRef({ skill: 0.62, challenge: 0.62 });
  const draggingRef = useRef(false);
  // Particles flowing along the diagonal channel.
  const particlesRef = useRef<{ p: number; off: number; spd: number; life: number }[]>([]);

  // React state mirror for the readout panel (updated on move).
  const [readout, setReadout] = useState(() => classify(0.62, 0.62));
  const [coords, setCoords] = useState({ skill: 0.62, challenge: 0.62 });

  const updateReadout = useCallback((skill: number, challenge: number) => {
    setReadout(classify(skill, challenge));
    setCoords({ skill, challenge });
  }, []);

  // ---- pointer handling -------------------------------------------------
  const clientToPlane = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const pad = rect.width * 0.11; // matches PAD fraction below
    const padY = rect.height * 0.11;
    const innerW = rect.width - pad * 2;
    const innerH = rect.height - padY * 2;
    let sx = (clientX - rect.left - pad) / innerW;
    let sy = 1 - (clientY - rect.top - padY) / innerH; // invert: top = high challenge
    sx = Math.max(0, Math.min(1, sx));
    sy = Math.max(0, Math.min(1, sy));
    return { skill: sx, challenge: sy };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    reducedRef.current =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let W = 0;
    let H = 0;
    let dpr = 1;

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(280, rect.width);
      H = W; // square plane
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    ro?.observe(wrap);
    window.addEventListener("resize", resize);

    // seed particles
    if (particlesRef.current.length === 0) {
      for (let i = 0; i < 70; i++) {
        particlesRef.current.push({
          p: Math.random(),
          off: (Math.random() - 0.5) * 0.06,
          spd: 0.06 + Math.random() * 0.08,
          life: Math.random(),
        });
      }
    }

    let t = 0;

    const PADF = 0.11;

    const draw = () => {
      const reduced = reducedRef.current;
      t += reduced ? 0 : 0.016;

      const padX = W * PADF;
      const padY = H * PADF;
      const iw = W - padX * 2;
      const ih = H - padY * 2;

      // plane → pixel helpers (challenge inverted: high at top)
      const px = (s: number) => padX + s * iw;
      const py = (c: number) => padY + (1 - c) * ih;

      ctx.clearRect(0, 0, W, H);

      // backdrop
      ctx.fillStyle = "#05080f";
      ctx.fillRect(0, 0, W, H);

      const { skill, challenge } = posRef.current;
      const cls = classify(skill, challenge);

      // ---- soft sector regions (radial-ish field around centre) -------
      // We paint a coarse grid of cells, colour each by its sector, blur via alpha.
      const cells = 26;
      const cw = iw / cells;
      const chh = ih / cells;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let gx = 0; gx < cells; gx++) {
        for (let gy = 0; gy < cells; gy++) {
          const sVal = (gx + 0.5) / cells;
          const cVal = (gy + 0.5) / cells;
          const local = classify(sVal, cVal);
          const sec = SECTOR_BY_KEY[local.key];
          const [r, g, b] = sec.rgb;
          // alpha: faint everywhere; flow channel brighter, lifts when active
          let a = 0.05 + local.intensity * 0.06;
          if (local.key === "flow") {
            const live = cls.inFlow ? 0.16 : 0.07;
            a = 0.07 + local.intensity * live;
            if (!reduced) a += 0.025 * (0.5 + 0.5 * Math.sin(t * 1.6 + sVal * 6));
          }
          // distance-to-active highlight: gently brighten the active sector
          if (local.key === cls.key) a += 0.05;
          ctx.fillStyle = `rgba(${r},${g},${b},${a})`;
          const x = padX + gx * cw;
          const y = padY + (cells - 1 - gy) * chh;
          ctx.fillRect(x - 0.5, y - 0.5, cw + 1, chh + 1);
        }
      }
      ctx.restore();

      // ---- tick gridlines ---------------------------------------------
      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(90,162,255,0.10)";
      ctx.fillStyle = "rgba(110,124,156,0.7)";
      ctx.font = "9px ui-monospace, monospace";
      const ticks = 5;
      for (let i = 0; i <= ticks; i++) {
        const f = i / ticks;
        ctx.beginPath();
        ctx.moveTo(px(f), py(0));
        ctx.lineTo(px(f), py(1));
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(px(0), py(f));
        ctx.lineTo(px(1), py(f));
        ctx.stroke();
      }

      // frame
      ctx.strokeStyle = "rgba(140,192,255,0.22)";
      ctx.lineWidth = 1.2;
      ctx.strokeRect(px(0), py(1), iw, ih);

      // ---- the flow channel: glowing diagonal band --------------------
      const x0 = px(0.0);
      const y0 = py(0.0);
      const x1 = px(1.0);
      const y1 = py(1.0);
      const grad = ctx.createLinearGradient(x0, y0, x1, y1);
      grad.addColorStop(0, "rgba(59,135,255,0.0)");
      grad.addColorStop(0.25, "rgba(59,135,255,0.55)");
      grad.addColorStop(0.6, "rgba(34,211,238,0.7)");
      grad.addColorStop(1, "rgba(155,92,255,0.55)");

      const flowBoost = cls.inFlow ? 0.55 + cls.intensity * 0.45 : 0.28;
      const pulse = reduced ? 0 : (cls.inFlow ? 0.25 * (0.5 + 0.5 * Math.sin(t * 3)) : 0);

      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round";
      // wide soft halo
      ctx.strokeStyle = grad;
      ctx.globalAlpha = (0.18 + pulse) * flowBoost;
      ctx.lineWidth = (W * 0.085) * (cls.inFlow ? 1.0 : 0.78);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      // tighter core
      ctx.globalAlpha = (0.5 + pulse) * flowBoost;
      ctx.lineWidth = W * 0.018;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      ctx.restore();

      // animated flowing dashes along the channel
      ctx.save();
      ctx.strokeStyle = "rgba(155,240,251,0.85)";
      ctx.lineWidth = 1.6;
      const dashLen = 10;
      const gap = 16;
      ctx.setLineDash([dashLen, gap]);
      ctx.lineDashOffset = reduced ? 0 : -((t * 90) % (dashLen + gap));
      ctx.globalAlpha = cls.inFlow ? 0.95 : 0.5;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // ---- flowing particles along the diagonal -----------------------
      const baseCount = cls.inFlow ? 70 : 30;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const parts = particlesRef.current;
      for (let i = 0; i < parts.length; i++) {
        const pt = parts[i];
        if (!reduced) pt.p += pt.spd * 0.016 * (cls.inFlow ? 1.4 : 0.8);
        if (pt.p > 1) {
          pt.p -= 1;
          pt.off = (Math.random() - 0.5) * (cls.inFlow ? 0.05 : 0.08);
          pt.spd = 0.06 + Math.random() * 0.08;
        }
        if (i >= baseCount) continue; // density scales with flow state
        // position along the diagonal (skill==challenge==pt.p), offset perpendicular
        const s = pt.p;
        const c = pt.p + pt.off;
        const xx = px(Math.max(0, Math.min(1, s + pt.off * 0.5)));
        const yy = py(Math.max(0, Math.min(1, c)));
        const fade = Math.sin(pt.p * Math.PI); // dim at ends
        const rad = (cls.inFlow ? 2.1 : 1.4) * (0.5 + fade);
        const col = pt.p < 0.5 ? "59,135,255" : "34,211,238";
        ctx.fillStyle = `rgba(${col},${(cls.inFlow ? 0.9 : 0.45) * fade})`;
        ctx.beginPath();
        ctx.arc(xx, yy, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // outside the channel: faint "agitation" noise dots when far from flow
      if (!cls.inFlow && !reduced) {
        ctx.save();
        ctx.fillStyle = "rgba(180,110,220,0.08)";
        const jitter = (1 - cls.intensity) * 0 + cls.intensity;
        for (let i = 0; i < 14; i++) {
          const ax = px(skill) + (Math.sin(t * 4 + i) * 14 + (Math.random() - 0.5) * 6) * jitter;
          const ay = py(challenge) + (Math.cos(t * 3.3 + i * 1.7) * 14) * jitter;
          ctx.beginPath();
          ctx.arc(ax, ay, 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // ---- the draggable marker ---------------------------------------
      const mx = px(skill);
      const my = py(challenge);
      const sec = SECTOR_BY_KEY[cls.key];
      const [mr, mg, mb] = sec.rgb;

      // connecting drop-lines to axes
      ctx.save();
      ctx.setLineDash([2, 4]);
      ctx.strokeStyle = `rgba(${mr},${mg},${mb},0.35)`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.lineTo(mx, py(0));
      ctx.moveTo(mx, my);
      ctx.lineTo(px(0), my);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // glow halo
      const haloR = cls.inFlow ? 26 + (reduced ? 0 : 6 * Math.sin(t * 3)) : 16;
      const hg = ctx.createRadialGradient(mx, my, 0, mx, my, haloR);
      hg.addColorStop(0, `rgba(${mr},${mg},${mb},${cls.inFlow ? 0.6 : 0.4})`);
      hg.addColorStop(1, `rgba(${mr},${mg},${mb},0)`);
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(mx, my, haloR, 0, Math.PI * 2);
      ctx.fill();

      // ring
      ctx.strokeStyle = `rgba(${mr},${mg},${mb},0.9)`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(mx, my, 9, 0, Math.PI * 2);
      ctx.stroke();
      // core
      ctx.fillStyle = "#eaf2ff";
      ctx.beginPath();
      ctx.arc(mx, my, 4, 0, Math.PI * 2);
      ctx.fill();

      rafRef.current = requestAnimationFrame(draw);
    };

    rafRef.current = requestAnimationFrame(draw);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      ro?.disconnect();
      window.removeEventListener("resize", resize);
    };
  }, []);

  // ---- pointer event wiring (mouse + touch) -----------------------------
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const moveTo = (clientX: number, clientY: number) => {
      const p = clientToPlane(clientX, clientY);
      if (!p) return;
      posRef.current = p;
      updateReadout(p.skill, p.challenge);
    };

    const onPointerDown = (e: PointerEvent) => {
      draggingRef.current = true;
      canvas.setPointerCapture?.(e.pointerId);
      moveTo(e.clientX, e.clientY);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!draggingRef.current) return;
      e.preventDefault();
      moveTo(e.clientX, e.clientY);
    };
    const onPointerUp = (e: PointerEvent) => {
      draggingRef.current = false;
      canvas.releasePointerCapture?.(e.pointerId);
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerUp);

    return () => {
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerUp);
    };
  }, [clientToPlane, updateReadout]);

  const sec = SECTOR_BY_KEY[readout.key];
  const [r, g, b] = sec.rgb;
  const zh = lang === "zh" ? " zh" : "";

  return (
    <section className="relative w-full">
      <style>{`
        @keyframes fch-flowpulse {
          0%,100% { opacity: 0.55; transform: scale(1); }
          50% { opacity: 1; transform: scale(1.04); }
        }
        @keyframes fch-shimmer {
          0% { background-position: 0% 50%; }
          100% { background-position: 200% 50%; }
        }
        @keyframes fch-blip { 0%,100% { opacity: .4 } 50% { opacity: 1 } }
        .fch-inflow-badge {
          background: linear-gradient(90deg, #3b87ff, #22d3ee, #9b5cff, #22d3ee, #3b87ff);
          background-size: 200% 100%;
          animation: fch-shimmer 4s linear infinite;
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
        }
        @media (prefers-reduced-motion: reduce) {
          .fch-inflow-badge { animation: none; }
        }
      `}</style>

      <div className="mb-6">
        <div className="label-mono mb-2">CHALLENGE × SKILL · 挑战 × 能力</div>
        <h3 className={`display text-2xl sm:text-3xl text-ghost-50${zh}`}>
          <T v={{ en: "The Flow Channel", zh: "心流通道" }} />
        </h3>
        <p className={`mt-2 max-w-2xl text-sm leading-relaxed text-ghost-300${zh}`}>
          <T
            v={{
              en: "Drag the marker across the plane. Where challenge rises to meet skill, the diagonal current carries you into flow. Stray off the diagonal and the field grows dull or agitated — anxiety above, boredom below.",
              zh: "拖动标记穿过这片平面。当挑战恰好迎上能力，对角的水流便载你进入心流。一旦偏离对角线，场域便趋于黯淡或躁动 —— 上方是焦虑，下方是厌倦。",
            }}
          />
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        {/* ---- the plane ---- */}
        <div className="relative">
          <div
            ref={wrapRef}
            className="relative w-full select-none"
            style={{ touchAction: "none", aspectRatio: "1 / 1" }}
          >
            <canvas
              ref={canvasRef}
              role="slider"
              aria-label="Challenge and skill flow plane"
              aria-valuetext={`${sec.name.en}: skill ${(coords.skill * 100) | 0}%, challenge ${(coords.challenge * 100) | 0}%`}
              className="block h-full w-full cursor-grab active:cursor-grabbing rounded-xl border border-ion-500/15"
              style={{ background: "#05080f" }}
            />

            {/* Y axis label — Challenge */}
            <div className="pointer-events-none absolute left-0 top-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-90 whitespace-nowrap">
              <span className={`label-mono text-plasma-300`}>CHALLENGE</span>
              <span className={`ml-2 text-[0.62rem] text-ghost-500 zh`}>挑战</span>
            </div>
            {/* X axis label — Skill */}
            <div className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 whitespace-nowrap">
              <span className={`label-mono text-cyan-300`}>SKILL</span>
              <span className={`ml-2 text-[0.62rem] text-ghost-500 zh`}>能力</span>
            </div>
            {/* lo / hi hints */}
            <div className="pointer-events-none absolute left-[3%] top-[4%] text-[0.55rem] text-ghost-500 mono">
              hi
            </div>
            <div className="pointer-events-none absolute right-[4%] bottom-[12%] text-[0.55rem] text-ghost-500 mono">
              hi
            </div>
          </div>
        </div>

        {/* ---- live readout panel ---- */}
        <div className="flex flex-col gap-4">
          <div
            className="holo rounded-xl p-5"
            style={{ borderColor: `rgba(${r},${g},${b},0.4)` }}
          >
            <div className="label-mono mb-3 flex items-center gap-2">
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{ background: `rgb(${r},${g},${b})`, boxShadow: `0 0 10px rgb(${r},${g},${b})` }}
              />
              CURRENT STATE · 当前状态
            </div>

            {readout.inFlow ? (
              <div
                className="display fch-inflow-badge text-3xl sm:text-4xl leading-none"
                style={{ filter: "drop-shadow(0 0 22px rgba(34,211,238,0.5))" }}
              >
                FLOW · 心流
              </div>
            ) : (
              <div
                className={`display text-3xl sm:text-4xl leading-none${zh}`}
                style={{ color: `rgb(${Math.min(255, r + 60)},${Math.min(255, g + 60)},${Math.min(255, b + 60)})` }}
              >
                <T v={sec.name} />
                <span className="text-ghost-500"> · </span>
                <span className="zh">{sec.name.zh}</span>
              </div>
            )}

            <p className={`mt-4 text-sm leading-relaxed text-ghost-200${zh}`}>
              <T v={sec.desc} />
            </p>

            {readout.inFlow && (
              <div className="mt-4 flex items-center gap-2">
                <span
                  className="inline-block h-2 w-2 rounded-full bg-cyan-400"
                  style={{ animation: "fch-flowpulse 1.6s ease-in-out infinite", boxShadow: "0 0 12px #22d3ee" }}
                />
                <span className={`text-xs cyan-text${zh}`}>
                  <T v={{ en: "In flow — the current runs", zh: "处于心流 —— 水流贯通" }} />
                </span>
              </div>
            )}

            {/* readouts */}
            <div className="mt-5 grid grid-cols-2 gap-3">
              <Meter
                labelEn="Skill"
                labelZh="能力"
                value={coords.skill}
                color="34,211,238"
              />
              <Meter
                labelEn="Challenge"
                labelZh="挑战"
                value={coords.challenge}
                color="155,92,255"
              />
            </div>

            <div className="mt-4 rule-ion h-px w-full opacity-60" />

            <div className={`mt-4 text-xs leading-relaxed text-ghost-500${zh}`}>
              <T
                v={{
                  en: "Eight states ring the diagonal. Flow is the narrow band where the two forces stay matched as both climb.",
                  zh: "八种状态环绕对角线分布。心流是那条狭窄的带 —— 两股力量随高度上升而始终相称。",
                }}
              />
            </div>
          </div>

          {/* legend */}
          <div className="holo rounded-xl p-4">
            <div className="label-mono mb-3">EIGHT STATES · 八态</div>
            <ul className="grid grid-cols-2 gap-x-3 gap-y-2">
              {SECTORS.map((s) => {
                const active = s.key === readout.key;
                return (
                  <li
                    key={s.key}
                    className="flex items-center gap-2 text-xs transition-opacity"
                    style={{ opacity: active ? 1 : 0.55 }}
                  >
                    <span
                      className="inline-block h-2.5 w-2.5 shrink-0 rounded-sm"
                      style={{
                        background: `rgb(${s.rgb[0]},${s.rgb[1]},${s.rgb[2]})`,
                        boxShadow: active ? `0 0 8px rgb(${s.rgb[0]},${s.rgb[1]},${s.rgb[2]})` : "none",
                      }}
                    />
                    <span className={active ? "text-ghost-100" : "text-ghost-300"}>
                      <T v={s.name} />
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

/* tiny labelled meter bar */
function Meter({
  labelEn,
  labelZh,
  value,
  color,
}: {
  labelEn: string;
  labelZh: string;
  value: number;
  color: string;
}) {
  const { lang } = useLang();
  const zh = lang === "zh" ? " zh" : "";
  return (
    <div>
      <div className={`mb-1 flex items-center justify-between text-[0.62rem] text-ghost-300${zh}`}>
        <span>
          <T v={{ en: labelEn, zh: labelZh }} />
        </span>
        <span className="mono text-ghost-500">{(value * 100) | 0}</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-void-700">
        <div
          className="h-full rounded-full transition-[width] duration-100"
          style={{
            width: `${Math.max(2, value * 100)}%`,
            background: `linear-gradient(90deg, rgba(${color},0.35), rgb(${color}))`,
            boxShadow: `0 0 8px rgba(${color},0.6)`,
          }}
        />
      </div>
    </div>
  );
}
