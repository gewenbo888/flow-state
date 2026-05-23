"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { T, useLang, type Bi } from "./lang";

/* ── brainwave bands ──────────────────────────────────────────────
   state s ∈ [0,1]: 0 = ordinary mind (Beta, fast/jagged),
   1 = deep flow (Theta, slow/large/smooth). Alpha sits in the middle. */

type Band = {
  key: string;
  glyph: string;
  name: Bi;
  hz: Bi;
  feel: Bi;
  color: string; // hex
  rgb: [number, number, number];
};

const BANDS: Band[] = [
  {
    key: "beta",
    glyph: "β",
    name: { en: "Beta", zh: "贝塔波" },
    hz: { en: "13–30 Hz", zh: "13–30 赫兹" },
    feel: { en: "alert, self-conscious", zh: "警觉、自我意识" },
    color: "#5aa2ff",
    rgb: [90, 162, 255],
  },
  {
    key: "alpha",
    glyph: "α",
    name: { en: "Alpha", zh: "阿尔法波" },
    hz: { en: "8–12 Hz", zh: "8–12 赫兹" },
    feel: { en: "relaxed focus", zh: "放松的专注" },
    color: "#22d3ee",
    rgb: [34, 211, 238],
  },
  {
    key: "theta",
    glyph: "θ",
    name: { en: "Theta", zh: "西塔波" },
    hz: { en: "4–7 Hz", zh: "4–7 赫兹" },
    feel: { en: "deep flow, insight", zh: "深度心流、洞见" },
    color: "#9b5cff",
    rgb: [155, 92, 255],
  },
];

/* dominant band index by state */
function dominant(s: number) {
  if (s < 0.4) return 0; // beta
  if (s < 0.74) return 1; // alpha
  return 2; // theta
}

type Chem = {
  key: string;
  name: Bi;
  note: Bi;
  at: number; // state threshold at which it ignites
  rgb: [number, number, number];
};

/* the flow neurochemical cascade — ignites in sequence toward flow */
const CHEM: Chem[] = [
  { key: "dop", name: { en: "Dopamine", zh: "多巴胺" }, note: { en: "drive · pattern", zh: "驱动 · 模式" }, at: 0.18, rgb: [90, 162, 255] },
  { key: "ne", name: { en: "Norepinephrine", zh: "去甲肾上腺素" }, note: { en: "arousal · focus", zh: "唤醒 · 聚焦" }, at: 0.36, rgb: [92, 228, 245] },
  { key: "endo", name: { en: "Endorphins", zh: "内啡肽" }, note: { en: "ease · no pain", zh: "舒缓 · 无痛" }, at: 0.54, rgb: [34, 211, 238] },
  { key: "anan", name: { en: "Anandamide", zh: "花生四烯乙醇胺" }, note: { en: "lateral leaps", zh: "横向跳跃" }, at: 0.72, rgb: [155, 92, 255] },
  { key: "ser", name: { en: "Serotonin", zh: "血清素" }, note: { en: "afterglow · calm", zh: "余韵 · 平静" }, at: 0.88, rgb: [185, 140, 255] },
];

export default function BrainwaveSim() {
  const { lang } = useLang();
  const zh = lang === "zh" ? " zh" : "";

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  // state slider 0..1, plus auto-sweep
  const [state, setState] = useState(0.08);
  const [auto, setAuto] = useState(true);

  // refs the rAF loop reads without re-subscribing
  const stateRef = useRef(state);
  const autoRef = useRef(auto);
  stateRef.current = state;
  autoRef.current = auto;

  const dom = dominant(state);
  const band = BANDS[dom];

  const reduced = useRef(false);

  // draw loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    reduced.current = mq.matches;
    const onMq = () => (reduced.current = mq.matches);
    mq.addEventListener?.("change", onMq);

    let w = 0;
    let h = 0;
    let dpr = 1;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = wrap.getBoundingClientRect();
      w = Math.max(280, rect.width);
      h = Math.max(220, rect.height);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    let raf = 0;
    let phase = 0;
    let last = performance.now();
    let sweep = 0; // 0..2π drives the auto sine sweep

    // composite waveform: blend three sine families by state.
    // weights shift Beta→Alpha→Theta as s goes 0→1.
    const sampleY = (x01: number, s: number, ph: number) => {
      // band weights (smooth triangular blend)
      const wBeta = Math.max(0, 1 - s / 0.5);
      const wTheta = Math.max(0, (s - 0.5) / 0.5);
      const wAlpha = 1 - Math.abs(s - 0.5) / 0.5;
      const wA = Math.max(0, wAlpha);

      const tx = x01 * Math.PI * 2;

      // Beta: high freq, low amplitude, jagged (sum of harmonics + jitter)
      const betaF = 9 + 5 * (1 - s);
      const beta =
        0.5 * Math.sin(tx * betaF + ph * 2.4) +
        0.3 * Math.sin(tx * (betaF * 1.9) + ph * 3.1) +
        0.22 * Math.sin(tx * (betaF * 3.3) + ph * 4.6) +
        0.12 * Math.sin(tx * (betaF * 6.1) + ph * 6.2);

      // Alpha: mid freq, rounded
      const alphaF = 4.2;
      const alpha =
        0.85 * Math.sin(tx * alphaF + ph * 1.3) +
        0.18 * Math.sin(tx * (alphaF * 2) + ph * 1.9);

      // Theta: low freq, large smooth swells
      const thetaF = 2.0;
      const theta =
        1.15 * Math.sin(tx * thetaF + ph * 0.7) +
        0.22 * Math.sin(tx * (thetaF * 1.6) + ph * 1.0);

      // amplitude grows as we relax into flow
      const amp = 0.34 + 0.42 * s;
      return (beta * wBeta + alpha * wA + theta * wTheta) * amp;
    };

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      // auto-sweep nudges the slider (smooth ease in/out, 0..1..0)
      if (autoRef.current && !reduced.current) {
        sweep += dt * 0.22;
        const eased = 0.5 - 0.5 * Math.cos(sweep);
        const ns = 0.04 + eased * 0.94;
        stateRef.current = ns;
        setState(ns); // keep UI panels in sync
      }
      const s = stateRef.current;

      // phase speed slows dramatically as flow deepens
      const speed = reduced.current ? 0 : 1.0 - s * 0.72;
      phase += dt * (1.8 * speed + 0.05);

      ctx.clearRect(0, 0, w, h);

      // baseline glow grid
      const mid = h * 0.5;
      ctx.save();
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = "rgba(90,162,255,0.10)";
      ctx.lineWidth = 1;
      for (let gy = mid - h * 0.34; gy <= mid + h * 0.34; gy += h * 0.17) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }
      ctx.restore();

      // interpolate stroke color across bands
      const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
      let cr: number, cg: number, cb: number;
      if (s < 0.5) {
        const k = s / 0.5;
        cr = lerp(BANDS[0].rgb[0], BANDS[1].rgb[0], k);
        cg = lerp(BANDS[0].rgb[1], BANDS[1].rgb[1], k);
        cb = lerp(BANDS[0].rgb[2], BANDS[1].rgb[2], k);
      } else {
        const k = (s - 0.5) / 0.5;
        cr = lerp(BANDS[1].rgb[0], BANDS[2].rgb[0], k);
        cg = lerp(BANDS[1].rgb[1], BANDS[2].rgb[1], k);
        cb = lerp(BANDS[1].rgb[2], BANDS[2].rgb[2], k);
      }
      const col = (a: number) => `rgba(${cr | 0},${cg | 0},${cb | 0},${a})`;

      const ampPx = h * 0.36;
      const steps = Math.max(120, Math.floor(w / 2));

      const drawWave = (offset: number, alpha: number, width: number) => {
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const x01 = i / steps;
          const y = mid + sampleY(x01, s, phase + offset) * ampPx;
          const px = x01 * w;
          if (i === 0) ctx.moveTo(px, y);
          else ctx.lineTo(px, y);
        }
        ctx.strokeStyle = col(alpha);
        ctx.lineWidth = width;
        ctx.shadowColor = col(0.9);
        ctx.shadowBlur = 18 + 14 * s;
        ctx.stroke();
      };

      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      // ghost echoes for additive glow + depth
      drawWave(0.6, 0.18, 1);
      drawWave(0.32, 0.3, 1.4);
      drawWave(0, 0.95, 2.1);

      // moving scan dot riding the wave
      const headX = ((phase * 0.06) % 1 + 1) % 1;
      const headY = mid + sampleY(headX, s, phase) * ampPx;
      ctx.beginPath();
      ctx.arc(headX * w, headY, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = col(1);
      ctx.shadowColor = col(1);
      ctx.shadowBlur = 26;
      ctx.fill();
      ctx.restore();

      if (!reduced.current) raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    // single static frame when reduced motion
    if (reduced.current) {
      cancelAnimationFrame(raf);
      render(performance.now());
    }

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      mq.removeEventListener?.("change", onMq);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onSlider = useCallback((v: number) => {
    setAuto(false);
    autoRef.current = false;
    setState(v);
    stateRef.current = v;
  }, []);

  // hypofrontality: prefrontal opacity fades as flow deepens
  const pfcOpacity = 0.85 - state * 0.7;

  return (
    <section className="relative w-full">
      <div className="mb-6 flex flex-col gap-2">
        <span className="label-mono">EEG · 脑波</span>
        <h3 className={`display text-2xl text-ghost-50 sm:text-3xl${zh}`}>
          <T v={{ en: "The brain entering flow", zh: "大脑进入心流" }} />
        </h3>
        <p className={`max-w-2xl text-sm leading-relaxed text-ghost-300${zh}`}>
          <T
            v={{
              en: "Watch the composite brainwave slow and swell as attention drops out of the busy Beta chatter into the wide, smooth rhythms of flow.",
              zh: "观察这条合成脑波——当注意力从忙碌的贝塔噪声落入心流那宽阔、平滑的节律时，它逐渐变慢、变大。",
            }}
          />
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        {/* ── waveform canvas ── */}
        <div className="holo relative overflow-hidden rounded-2xl p-4">
          {/* dominant band badge */}
          <div className="pointer-events-none absolute left-4 top-4 z-10 flex items-baseline gap-3">
            <span
              className="display text-4xl leading-none"
              style={{ color: band.color, textShadow: `0 0 28px ${band.color}` }}
            >
              {band.glyph}
            </span>
            <span className="flex flex-col">
              <span className={`display text-base text-ghost-50${zh}`}>
                <T v={band.name} />{" "}
                <span className="mono text-xs text-ghost-300">{band.hz[lang]}</span>
              </span>
              <span className={`text-xs text-ghost-300${zh}`}>
                <T v={band.feel} />
              </span>
            </span>
          </div>

          <div ref={wrapRef} className="h-[260px] w-full sm:h-[300px]">
            <canvas ref={canvasRef} className="block h-full w-full" aria-hidden />
          </div>

          {/* band scale ticks */}
          <div className="mt-1 grid grid-cols-3 gap-2 px-1">
            {BANDS.map((b, i) => (
              <div
                key={b.key}
                className="flex flex-col items-center gap-1 text-center transition-opacity duration-300"
                style={{ opacity: dom === i ? 1 : 0.42 }}
              >
                <span className="rule-ion h-px w-full" />
                <span
                  className={`mono text-[0.62rem] tracking-widest`}
                  style={{ color: dom === i ? b.color : "#6b7c9c" }}
                >
                  {b.glyph} {b.hz[lang].replace(/ ?(Hz|赫兹)/, "")}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* ── right column: brain glyph + neurochemistry ── */}
        <div className="flex flex-col gap-5">
          {/* brain glyph with hypofrontality */}
          <div className="holo flex items-center gap-4 rounded-2xl p-4">
            <svg viewBox="0 0 120 96" className="h-20 w-24 shrink-0" aria-hidden>
              <defs>
                <radialGradient id="bw-brainglow" cx="50%" cy="50%" r="60%">
                  <stop offset="0%" stopColor="#3b87ff" stopOpacity="0.5" />
                  <stop offset="100%" stopColor="#3b87ff" stopOpacity="0" />
                </radialGradient>
              </defs>
              <ellipse cx="60" cy="50" rx="46" ry="34" fill="url(#bw-brainglow)" />
              {/* whole-brain outline */}
              <path
                d="M40 24c-14 0-24 10-24 24 0 12 8 22 22 24 4 6 12 8 22 8s18-2 24-8c12-2 18-12 18-22 0-12-8-20-18-22-2-8-12-12-22-12-8 0-16 2-22 8z"
                fill="rgba(11,17,29,0.6)"
                stroke="rgba(140,192,255,0.45)"
                strokeWidth="1.4"
              />
              {/* gyri suggestion */}
              <path
                d="M30 50c8-4 12 4 20 0M48 64c8-4 14 4 22 0M52 36c8-4 14 4 24 0"
                fill="none"
                stroke="rgba(90,162,255,0.4)"
                strokeWidth="1.2"
              />
              {/* prefrontal cortex region — dims as flow deepens */}
              <path
                d="M40 24c-14 0-24 10-24 24 0 6 2 11 6 15l24-6c-2-8-2-18 2-28-3-1-6-2-8-5z"
                fill="#3b87ff"
                style={{ opacity: pfcOpacity }}
                stroke="rgba(155,92,255,0.5)"
                strokeWidth="0.8"
              />
            </svg>
            <div className="flex flex-col gap-1">
              <span className="label-mono">PFC · 前额叶</span>
              <span className={`text-sm text-ghost-100${zh}`}>
                <T v={{ en: "Transient hypofrontality", zh: "短暂前额叶功能减退" }} />
              </span>
              <span className={`text-xs leading-snug text-ghost-300${zh}`}>
                <T
                  v={{
                    en: "The inner critic quiets — the prefrontal cortex powers down as flow takes over.",
                    zh: "内在批判声沉寂——心流接管时，前额叶皮层逐渐降低活动。",
                  }}
                />
              </span>
            </div>
          </div>

          {/* neurochemistry cascade */}
          <div className="holo rounded-2xl p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="label-mono">Neurochemistry · 神经化学</span>
              <span className="mono text-[0.62rem] text-ghost-500">{Math.round(state * 100)}%</span>
            </div>
            <div className="flex flex-col gap-2">
              {CHEM.map((c) => {
                const on = state >= c.at;
                const rgb = `${c.rgb[0]},${c.rgb[1]},${c.rgb[2]}`;
                return (
                  <div
                    key={c.key}
                    className="flex items-center gap-3 rounded-lg px-3 py-2 transition-all duration-500"
                    style={{
                      background: on ? `rgba(${rgb},0.12)` : "rgba(11,17,29,0.5)",
                      border: `1px solid rgba(${rgb},${on ? 0.5 : 0.1})`,
                      boxShadow: on ? `0 0 22px -6px rgba(${rgb},0.7)` : "none",
                    }}
                  >
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full transition-all duration-500"
                      style={{
                        background: on ? `rgb(${rgb})` : "rgba(107,124,156,0.4)",
                        boxShadow: on ? `0 0 12px rgb(${rgb})` : "none",
                      }}
                    />
                    <span className="flex flex-1 items-baseline justify-between gap-2">
                      <span
                        className={`text-sm transition-colors duration-500${zh}`}
                        style={{ color: on ? "#f2f6ff" : "#6b7c9c" }}
                      >
                        <T v={c.name} />
                      </span>
                      <span
                        className={`text-[0.68rem] transition-opacity duration-500${zh}`}
                        style={{ color: `rgb(${rgb})`, opacity: on ? 0.85 : 0.25 }}
                      >
                        <T v={c.note} />
                      </span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* ── controls ── */}
      <div className="holo mt-5 flex flex-col gap-4 rounded-2xl p-5 sm:flex-row sm:items-center">
        <div className="flex flex-1 flex-col gap-2">
          <div className="flex items-center justify-between text-xs">
            <span className={`text-ghost-300${zh}`}>
              <T v={{ en: "ordinary mind", zh: "日常" }} />
            </span>
            <span className="label-mono">←  STATE  →</span>
            <span className="cyan-text text-xs">
              <T v={{ en: "flow", zh: "心流" }} />
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.001}
            value={state}
            onChange={(e) => onSlider(parseFloat(e.target.value))}
            aria-label="ordinary mind to flow"
            className="bw-range w-full"
            style={{
              background: `linear-gradient(90deg, #5aa2ff 0%, #22d3ee 50%, #9b5cff 100%)`,
            }}
          />
        </div>

        <button
          onClick={() => {
            setAuto((a) => {
              const next = !a;
              autoRef.current = next;
              return next;
            });
          }}
          aria-pressed={auto}
          className={`shrink-0 rounded-full border px-5 py-2 text-sm transition ${
            auto
              ? "border-cyan-400/60 bg-cyan-500/15 text-cyan-300 shadow-glowcyan"
              : "border-ion-500/30 text-ghost-300 hover:border-ion-400/60 hover:text-ion-300"
          }`}
        >
          <span className={zh.trim()}>
            {auto ? (
              <T v={{ en: "◉ auto-sweep on", zh: "◉ 自动扫描中" }} />
            ) : (
              <T v={{ en: "○ auto-sweep", zh: "○ 自动扫描" }} />
            )}
          </span>
        </button>
      </div>

      <style jsx>{`
        @keyframes bw-thumbpulse {
          0%,
          100% {
            box-shadow: 0 0 0 0 rgba(34, 211, 238, 0.45);
          }
          50% {
            box-shadow: 0 0 0 6px rgba(34, 211, 238, 0);
          }
        }
        .bw-range {
          -webkit-appearance: none;
          appearance: none;
          height: 6px;
          border-radius: 999px;
          outline: none;
          cursor: pointer;
        }
        .bw-range::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          width: 18px;
          height: 18px;
          border-radius: 50%;
          background: #f2f6ff;
          border: 2px solid #22d3ee;
          box-shadow: 0 0 14px rgba(34, 211, 238, 0.8);
          animation: bw-thumbpulse 2.2s ease-in-out infinite;
        }
        .bw-range::-moz-range-thumb {
          width: 18px;
          height: 18px;
          border-radius: 50%;
          background: #f2f6ff;
          border: 2px solid #22d3ee;
          box-shadow: 0 0 14px rgba(34, 211, 238, 0.8);
        }
        @media (prefers-reduced-motion: reduce) {
          .bw-range::-webkit-slider-thumb {
            animation: none;
          }
        }
      `}</style>
    </section>
  );
}
