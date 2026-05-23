"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useCallback,
} from "react";
import { T, useLang } from "./lang";
import { MINDS } from "./content";

/* ───────────────────────────────────────────────────────────
   FLOW · 心流 — The flow of great minds
   A grid of living energy spheres, one per master of immersion.
   Click → a cinematic modal: orb, quote, neural activity,
   and the emotional-state transition strip.
   ─────────────────────────────────────────────────────────── */

type Mind = (typeof MINDS)[number];

/* hex → "r,g,b" so we can build rgba() strings on canvas */
function rgbOf(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const v = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const n = parseInt(v, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/* ───────────────────────── Energy orb (canvas) ───────────────
   Pulsing core + orbiting particles + sweeping ring, tinted in
   the mind's accent. `intensity` (0..1, eased) drives brightness,
   particle speed and bloom. Used at grid scale and modal scale.
   ─────────────────────────────────────────────────────────── */
function EnergyOrb({
  accent,
  size,
  active,
  big = false,
  seed = 0,
}: {
  accent: string;
  size: number;
  active: boolean;
  big?: boolean;
  seed?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rgb = useMemo(() => rgbOf(accent), [accent]);
  const intensityRef = useRef(0);
  const activeRef = useRef(active);
  activeRef.current = active;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduce = prefersReducedMotion();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    const [r, g, b] = rgb;
    const cx = size / 2;
    const cy = size / 2;
    const coreR = size * (big ? 0.16 : 0.2);
    const count = big ? 34 : 16;

    type P = { ang: number; rad: number; spd: number; ph: number; sz: number };
    const parts: P[] = Array.from({ length: count }, (_, i) => {
      const rnd = Math.sin(seed * 13.13 + i * 7.7) * 0.5 + 0.5;
      return {
        ang: rnd * Math.PI * 2,
        rad: size * (0.26 + rnd * (big ? 0.2 : 0.16)),
        spd: (0.18 + rnd * 0.5) * (i % 2 ? 1 : -1),
        ph: rnd * Math.PI * 2,
        sz: (big ? 1.6 : 1.1) * (0.7 + rnd),
      };
    });

    let raf = 0;
    let t = 0;

    const draw = () => {
      t += reduce ? 0 : 0.016;
      const target = activeRef.current ? 1 : 0;
      intensityRef.current += (target - intensityRef.current) * 0.08;
      const I = intensityRef.current;
      const base = 0.42 + I * 0.58;

      ctx.clearRect(0, 0, size, size);

      // outer bloom
      const bloom = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 0.5);
      bloom.addColorStop(0, `rgba(${r},${g},${b},${0.16 + I * 0.22})`);
      bloom.addColorStop(0.5, `rgba(${r},${g},${b},${0.05 + I * 0.08})`);
      bloom.addColorStop(1, `rgba(${r},${g},${b},0)`);
      ctx.fillStyle = bloom;
      ctx.fillRect(0, 0, size, size);

      // sweeping rings
      const ringN = big ? 3 : 2;
      for (let k = 0; k < ringN; k++) {
        const rr = coreR + (size * 0.12) + k * (size * 0.075);
        const sweep = t * (0.4 + k * 0.18) + k * 1.7;
        ctx.beginPath();
        ctx.lineWidth = big ? 1.4 : 1;
        ctx.strokeStyle = `rgba(${r},${g},${b},${(0.1 + I * 0.22) / (k + 1)})`;
        ctx.arc(cx, cy, rr, 0, Math.PI * 2);
        ctx.stroke();
        // bright arc that travels the ring
        ctx.beginPath();
        ctx.lineWidth = big ? 2.4 : 1.6;
        const grad = ctx.createLinearGradient(cx - rr, cy, cx + rr, cy);
        grad.addColorStop(0, `rgba(${r},${g},${b},0)`);
        grad.addColorStop(1, `rgba(${r},${g},${b},${0.5 + I * 0.5})`);
        ctx.strokeStyle = grad;
        ctx.arc(cx, cy, rr, sweep, sweep + 1.1);
        ctx.stroke();
      }

      // orbiting particles
      ctx.globalCompositeOperation = "lighter";
      for (const p of parts) {
        const a = p.ang + t * p.spd * (0.5 + I);
        const wob = Math.sin(t * 1.3 + p.ph) * size * 0.02;
        const px = cx + Math.cos(a) * (p.rad + wob);
        const py = cy + Math.sin(a) * (p.rad + wob) * 0.92;
        const tw = 0.55 + 0.45 * Math.sin(t * 2 + p.ph);
        const pr = p.sz * (0.8 + I * 0.8);
        const pg = ctx.createRadialGradient(px, py, 0, px, py, pr * 3);
        pg.addColorStop(0, `rgba(${r},${g},${b},${(0.55 + I * 0.4) * tw})`);
        pg.addColorStop(1, `rgba(${r},${g},${b},0)`);
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.arc(px, py, pr * 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // breathing core
      const pulse = reduce ? 0.5 : 0.5 + 0.5 * Math.sin(t * 1.4);
      const cr = coreR * (0.9 + pulse * 0.16 + I * 0.1);
      const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, cr * 2.2);
      core.addColorStop(0, `rgba(255,255,255,${base * 0.95})`);
      core.addColorStop(0.28, `rgba(${r},${g},${b},${base})`);
      core.addColorStop(0.7, `rgba(${r},${g},${b},${base * 0.45})`);
      core.addColorStop(1, `rgba(${r},${g},${b},0)`);
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(cx, cy, cr * 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = "source-over";

      if (reduce) {
        // single static frame is enough; stop after settling intensity
        if (Math.abs(target - I) < 0.01) return;
      }
      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [accent, size, big, seed, rgb]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size, display: "block" }}
      aria-hidden="true"
    />
  );
}

/* ──────────────── Neural activity mini-viz (canvas) ───────────
   Firing nodes connected by edges; pulses travel the network in
   the accent color. Suggests cortical activity / brain state.
   ─────────────────────────────────────────────────────────── */
function NeuralActivity({ accent }: { accent: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rgb = useMemo(() => rgbOf(accent), [accent]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduce = prefersReducedMotion();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = canvas.clientWidth || 280;
    const H = canvas.clientHeight || 90;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);
    const [r, g, b] = rgb;

    const N = 13;
    const nodes = Array.from({ length: N }, (_, i) => {
      const rnd = (k: number) => Math.sin(i * 9.1 + k * 3.7) * 0.5 + 0.5;
      return {
        x: 14 + rnd(1) * (W - 28),
        y: 12 + rnd(2) * (H - 24),
        ph: rnd(3) * Math.PI * 2,
        fr: 0.6 + rnd(4) * 1.4,
      };
    });
    // edges between near neighbours
    const edges: [number, number][] = [];
    for (let i = 0; i < N; i++) {
      for (let j = i + 1; j < N; j++) {
        const d = Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y);
        if (d < W * 0.34) edges.push([i, j]);
      }
    }

    let raf = 0;
    let t = 0;
    const draw = () => {
      t += reduce ? 0 : 0.018;
      ctx.clearRect(0, 0, W, H);

      // edges + travelling pulses
      ctx.lineWidth = 0.7;
      for (let e = 0; e < edges.length; e++) {
        const [i, j] = edges[e];
        const a = nodes[i];
        const c = nodes[j];
        ctx.strokeStyle = `rgba(${r},${g},${b},0.14)`;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(c.x, c.y);
        ctx.stroke();
        const prog = (t * 0.4 + e * 0.27) % 1;
        const px = a.x + (c.x - a.x) * prog;
        const py = a.y + (c.y - a.y) * prog;
        const pg = ctx.createRadialGradient(px, py, 0, px, py, 5);
        pg.addColorStop(0, `rgba(${r},${g},${b},0.8)`);
        pg.addColorStop(1, `rgba(${r},${g},${b},0)`);
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.arc(px, py, 5, 0, Math.PI * 2);
        ctx.fill();
      }

      // firing nodes
      ctx.globalCompositeOperation = "lighter";
      for (const nd of nodes) {
        const fire = 0.4 + 0.6 * Math.pow(Math.sin(t * nd.fr + nd.ph) * 0.5 + 0.5, 3);
        const rad = 1.6 + fire * 2.4;
        const ng = ctx.createRadialGradient(nd.x, nd.y, 0, nd.x, nd.y, rad * 3);
        ng.addColorStop(0, `rgba(255,255,255,${0.5 * fire})`);
        ng.addColorStop(0.4, `rgba(${r},${g},${b},${0.8 * fire})`);
        ng.addColorStop(1, `rgba(${r},${g},${b},0)`);
        ctx.fillStyle = ng;
        ctx.beginPath();
        ctx.arc(nd.x, nd.y, rad * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";

      if (reduce) return;
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [accent, rgb]);

  return (
    <canvas
      ref={canvasRef}
      className="h-[92px] w-full"
      style={{ display: "block" }}
      aria-hidden="true"
    />
  );
}

/* ─────────── Emotional-state transition strip (SVG/CSS) ───────
   effort → absorption → self-loss → timelessness
   A small gradient timeline whose travelling marker advances
   through the four phases, tinted in the accent.
   ─────────────────────────────────────────────────────────── */
const PHASES: { en: string; zh: string }[] = [
  { en: "effort", zh: "努力" },
  { en: "absorption", zh: "专注" },
  { en: "self-loss", zh: "忘我" },
  { en: "timelessness", zh: "无时" },
];

function TransitionStrip({ accent }: { accent: string }) {
  const { lang } = useLang();
  return (
    <div className="select-none">
      <div
        className="relative h-1.5 w-full overflow-hidden rounded-full"
        style={{
          background:
            "linear-gradient(90deg, rgba(228,236,251,0.10), rgba(228,236,251,0.04))",
        }}
      >
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(90deg, rgba(228,236,251,0.18), ${accent}cc 55%, #ffffffcc)`,
            opacity: 0.85,
          }}
        />
        <span
          className="gm-marker absolute top-1/2 h-3 w-3 -translate-y-1/2 rounded-full"
          style={{
            background: "#fff",
            boxShadow: `0 0 10px 2px ${accent}, 0 0 20px ${accent}88`,
          }}
        />
      </div>
      <div className="mt-2 flex items-center justify-between">
        {PHASES.map((p, i) => (
          <div key={p.en} className="flex flex-1 items-center">
            <span
              className={`label-mono whitespace-nowrap ${lang === "zh" ? "zh" : ""}`}
              style={{
                fontSize: lang === "zh" ? "0.66rem" : "0.56rem",
                color: i === PHASES.length - 1 ? "#fff" : undefined,
                opacity: 0.55 + (i / (PHASES.length - 1)) * 0.45,
              }}
            >
              {p[lang]}
            </span>
            {i < PHASES.length - 1 && (
              <span
                className="mx-1 flex-1 text-center text-ghost-500/40"
                style={{ fontSize: "0.6rem" }}
              >
                →
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ───────────────────────── Sphere card ───────────────────── */
function SphereCard({
  mind,
  idx,
  onOpen,
}: {
  mind: Mind;
  idx: number;
  onOpen: () => void;
}) {
  const { lang } = useLang();
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const active = hover || focus;

  return (
    <button
      type="button"
      onClick={onOpen}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setFocus(true)}
      onBlur={() => setFocus(false)}
      className="holo group relative flex flex-col items-center gap-3 rounded-2xl px-4 pb-5 pt-7 text-center outline-none transition-transform duration-500 focus-visible:ring-1 focus-visible:ring-ion-400/60"
      style={{
        transform: active ? "translateY(-4px)" : "translateY(0)",
        boxShadow: active
          ? `0 0 50px -18px ${mind.accent}, 0 18px 50px -28px ${mind.accent}`
          : undefined,
      }}
      aria-label={`${mind.name[lang]} — ${mind.domain[lang]}`}
    >
      <span
        className="label-mono absolute left-4 top-3 opacity-50"
        style={{ color: mind.accent }}
      >
        {String(idx + 1).padStart(2, "0")}
      </span>
      <div className="relative" style={{ width: 132, height: 132 }}>
        <EnergyOrb accent={mind.accent} size={132} active={active} seed={idx} />
      </div>
      <div className="flex flex-col items-center gap-0.5">
        <span
          className={`display text-base ${lang === "zh" ? "zh" : ""}`}
          style={{ color: active ? "#fff" : "#e4ecfb" }}
        >
          {mind.name[lang]}
        </span>
        <T
          v={mind.domain}
          className="text-[0.72rem] leading-snug text-ghost-500"
        />
      </div>
      <span
        className="mt-1 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5"
        style={{
          borderColor: `${mind.accent}33`,
          background: `${mind.accent}10`,
        }}
      >
        <span
          className="h-1.5 w-1.5 rounded-full"
          style={{ background: mind.accent, boxShadow: `0 0 8px ${mind.accent}` }}
        />
        <T v={mind.band} className="label-mono" />
      </span>
    </button>
  );
}

/* ───────────────────────────── Modal ─────────────────────── */
function Modal({ mind, onClose }: { mind: Mind; onClose: () => void }) {
  const { lang } = useLang();
  const [shown, setShown] = useState(false);
  const closeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(id);
  }, []);

  // body scroll lock
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // ESC to close + focus the close button
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    closeRef.current?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={mind.name[lang]}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      style={{
        background: "rgba(2,4,9,0.74)",
        backdropFilter: "blur(14px)",
        WebkitBackdropFilter: "blur(14px)",
        opacity: shown ? 1 : 0,
        transition: "opacity 0.4s ease",
      }}
    >
      <div
        className="holo relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl px-6 py-8 sm:px-10 sm:py-10"
        style={{
          borderColor: `${mind.accent}33`,
          boxShadow: `0 40px 120px -40px ${mind.accent}, 0 0 0 1px ${mind.accent}1a`,
          background:
            "linear-gradient(160deg, rgba(12,20,36,0.92), rgba(5,8,16,0.97))",
          transform: shown ? "scale(1) translateY(0)" : "scale(0.94) translateY(14px)",
          opacity: shown ? 1 : 0,
          transition: "transform 0.55s cubic-bezier(0.2,0.8,0.2,1), opacity 0.5s ease",
        }}
      >
        {/* accent halo top */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-40 rounded-t-3xl"
          style={{
            background: `radial-gradient(ellipse 60% 100% at 50% 0%, ${mind.accent}26, transparent 70%)`,
          }}
        />

        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label={lang === "zh" ? "关闭" : "Close"}
          className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-ghost-500/20 text-ghost-300 transition hover:border-ion-400/60 hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ion-400/70"
        >
          <svg width="15" height="15" viewBox="0 0 15 15" fill="none">
            <path
              d="M2 2l11 11M13 2L2 13"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          </svg>
        </button>

        {/* header: orb + name */}
        <div className="relative flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:gap-8">
          <div
            className="shrink-0"
            style={{ width: 168, height: 168 }}
            aria-hidden="true"
          >
            <EnergyOrb accent={mind.accent} size={168} active big seed={7} />
          </div>
          <div className="flex flex-col items-center gap-2 text-center sm:items-start sm:text-left">
            <span
              className="label-mono"
              style={{ color: mind.accent }}
            >
              {lang === "zh" ? "沉浸的大师" : "Master of immersion"}
            </span>
            <h2
              className={`display text-3xl leading-tight sm:text-4xl ${lang === "zh" ? "zh" : ""}`}
              style={{
                color: "#fff",
                textShadow: `0 0 30px ${mind.accent}66`,
              }}
            >
              {mind.name[lang]}
            </h2>
            <T v={mind.domain} className="text-sm text-ghost-300" />
            <span
              className="mt-1 inline-flex items-center gap-2 rounded-full border px-3 py-1"
              style={{
                borderColor: `${mind.accent}40`,
                background: `${mind.accent}12`,
              }}
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{
                  background: mind.accent,
                  boxShadow: `0 0 8px ${mind.accent}`,
                }}
              />
              <T v={mind.band} className="label-mono" />
            </span>
          </div>
        </div>

        {/* quote */}
        <blockquote
          className={`relative mt-9 text-balance text-center text-xl font-light leading-relaxed sm:text-2xl ${lang === "zh" ? "zh" : ""}`}
          style={{ color: "#eaf2ff" }}
        >
          <span
            aria-hidden="true"
            className="display absolute -left-1 -top-6 select-none text-5xl opacity-30"
            style={{ color: mind.accent }}
          >
            “
          </span>
          {mind.quote[lang]}
        </blockquote>

        {/* body */}
        <p
          className={`mx-auto mt-7 max-w-2xl text-[0.95rem] leading-relaxed text-ghost-200 ${lang === "zh" ? "zh" : ""}`}
          style={{ textAlign: lang === "zh" ? "justify" : "left" }}
        >
          {mind.body[lang]}
        </p>

        {/* neural activity + transition strip */}
        <div className="mt-9 grid gap-6 sm:grid-cols-2">
          <div
            className="rounded-2xl border p-4"
            style={{
              borderColor: `${mind.accent}22`,
              background: "rgba(5,8,16,0.55)",
            }}
          >
            <span className="label-mono block">
              {lang === "zh" ? "神经活动" : "Neural activity"}
            </span>
            <div className="mt-2">
              <NeuralActivity accent={mind.accent} />
            </div>
          </div>
          <div
            className="flex flex-col justify-center rounded-2xl border p-4"
            style={{
              borderColor: `${mind.accent}22`,
              background: "rgba(5,8,16,0.55)",
            }}
          >
            <span className="label-mono block">
              {lang === "zh" ? "情绪状态迁移" : "Emotional state transition"}
            </span>
            <div className="mt-4">
              <TransitionStrip accent={mind.accent} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ──────────────────────────── Root ───────────────────────── */
export default function GreatMinds() {
  const { lang } = useLang();
  const [openKey, setOpenKey] = useState<string | null>(null);

  const open = useCallback((key: string) => setOpenKey(key), []);
  const close = useCallback(() => setOpenKey(null), []);

  const active = useMemo(
    () => MINDS.find((m) => m.key === openKey) ?? null,
    [openKey]
  );

  return (
    <section
      id="minds"
      className="relative mx-auto w-full max-w-6xl px-5 py-24 sm:px-8"
    >
      {/* heading */}
      <div className="mb-12 flex flex-col items-center text-center">
        <span className="label-mono mb-3">
          {lang === "zh" ? "第 05 章 · 伟大心智的心流" : "Movement 05 · The flow of great minds"}
        </span>
        <h2
          className={`display text-3xl leading-tight sm:text-5xl ${lang === "zh" ? "zh" : ""}`}
        >
          <T
            v={{ en: "One country, ", zh: "同一个国度，" }}
            className="text-ghost-100"
          />
          <span className="ion-text">
            <T v={{ en: "many dialects", zh: "许多种方言" }} />
          </span>
        </h2>
        <p
          className={`mt-4 max-w-2xl text-sm leading-relaxed text-ghost-300 ${lang === "zh" ? "zh" : ""}`}
        >
          <T
            v={{
              en: "Eight masters of immersion, eight ways into the same silence. Enter a sphere to hear them speak.",
              zh: "八位沉浸的大师，通往同一种寂静的八条路。进入一颗能量球，听他们诉说。",
            }}
          />
        </p>
        <div className="rule-ion mt-7 h-px w-40" />
      </div>

      {/* sphere grid */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {MINDS.map((m, i) => (
          <SphereCard key={m.key} mind={m} idx={i} onOpen={() => open(m.key)} />
        ))}
      </div>

      {active && <Modal mind={active} onClose={close} />}

      {/* component-local keyframes */}
      <style jsx global>{`
        @keyframes gm-travel {
          0% {
            left: 0%;
          }
          100% {
            left: 100%;
          }
        }
        .gm-marker {
          left: 0%;
          margin-left: -6px;
          animation: gm-travel 7s cubic-bezier(0.4, 0, 0.6, 1) infinite alternate;
        }
        @media (prefers-reduced-motion: reduce) {
          .gm-marker {
            animation: none;
            left: 100%;
          }
        }
      `}</style>
    </section>
  );
}
