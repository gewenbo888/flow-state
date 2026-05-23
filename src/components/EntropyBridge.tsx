"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { T, useLang } from "./lang";

/* ============================================================================
   EntropyBridge — flow as the bridge between chaos and order.

   A field of ~300-600 particles whose ORGANIZATION is governed by a single
   parameter `order` in [0,1], driven by a slider AND a slow auto-oscillation:

     order ~ 0.0   CHAOS / high psychic entropy — hot disordered gas,
                   random fast motion, scattered, warm/agitated tint.
     order ~ 0.5-0.65  THE EDGE / FLOW — particles self-organize into flowing
                   coherent currents (flocking + a gentle vortex), alive and
                   glowing ion -> cyan. This band is the most beautiful.
     order ~ 1.0   FROZEN ORDER — particles snap to a perfect crystalline
                   lattice, static, cold, lifeless.

   Behavior is lerped smoothly across `order` between random-walk, flocking,
   and lattice-snap. Pure React + Canvas 2D. SSR-safe. DPR-aware. Respects
   prefers-reduced-motion.
   ========================================================================== */

/* ---- palette ------------------------------------------------------------- */
const VOID = "#04060c";

/* helpers */
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const clamp = (v: number, lo: number, hi: number): number =>
  v < lo ? lo : v > hi ? hi : v;
const smooth = (t: number): number => t * t * (3 - 2 * t); // smoothstep
/** triangular window peaking at `c`, falling to 0 at distance `w`. */
const band = (x: number, c: number, w: number): number =>
  clamp(1 - Math.abs(x - c) / w, 0, 1);

/** lerp two "r,g,b" triplets, return "r,g,b". */
function mixRGB(a: [number, number, number], b: [number, number, number], t: number): string {
  const r = Math.round(lerp(a[0], b[0], t));
  const g = Math.round(lerp(a[1], b[1], t));
  const bl = Math.round(lerp(a[2], b[2], t));
  return `${r},${g},${bl}`;
}

/* regime anchor colors */
const C_CHAOS: [number, number, number] = [255, 138, 92]; // warm agitated ember
const C_FLOW_A: [number, number, number] = [59, 135, 255]; // ion
const C_FLOW_B: [number, number, number] = [34, 211, 238]; // cyan
const C_ORDER: [number, number, number] = [120, 150, 200]; // cold steel-blue

interface P {
  x: number; // css px
  y: number;
  vx: number; // velocity px/s
  vy: number;
  hx: number; // home lattice position (css px)
  hy: number;
  hue: number; // per-particle hue jitter 0..1 (flow gradient position)
  ph: number; // phase jitter
}

interface Regime {
  label: { en: string; zh: string };
  sub: { en: string; zh: string };
}

export default function EntropyBridge() {
  const { lang } = useLang();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // `order` lives in a ref for the animation loop; mirrored to state for UI.
  const orderRef = useRef(0.58);
  const autoRef = useRef(true);
  const [orderUI, setOrderUI] = useState(0.58);
  const [auto, setAuto] = useState(true);

  const setOrder = useCallback((v: number) => {
    const c = clamp(v, 0, 1);
    orderRef.current = c;
    setOrderUI(c);
  }, []);

  const toggleAuto = useCallback(() => {
    setAuto((a) => {
      const next = !a;
      autoRef.current = next;
      return next;
    });
  }, []);

  /* keep refs in sync if state changes elsewhere */
  useEffect(() => {
    autoRef.current = auto;
  }, [auto]);

  /* ---- regime classification for the live readout --------------------- */
  const regime: Regime = (() => {
    const o = orderUI;
    if (o < 0.32)
      return {
        label: { en: "Psychic entropy", zh: "心灵熵" },
        sub: { en: "attention scattered — a hot, disordered gas", zh: "注意力涣散——炽热无序的气体" },
      };
    if (o < 0.42)
      return {
        label: { en: "Cooling", zh: "降温" },
        sub: { en: "structure begins to condense from noise", zh: "结构开始从噪声中凝结" },
      };
    if (o <= 0.68)
      return {
        label: { en: "Flow · 心流", zh: "心流" },
        sub: {
          en: "the fertile edge where complexity lives",
          zh: "复杂性赖以栖居的肥沃边缘",
        },
      };
    if (o < 0.82)
      return {
        label: { en: "Stiffening", zh: "僵化中" },
        sub: { en: "currents lock toward a rigid grid", zh: "流动正锁向僵硬的网格" },
      };
    return {
      label: { en: "Frozen order", zh: "僵化的秩序" },
      sub: { en: "no movement, no life", zh: "没有运动，没有生命" },
    };
  })();

  const inFlow = orderUI >= 0.45 && orderUI <= 0.68;
  // entropy ~ high at chaos, low at order — but the flow band is the
  // negentropic sweet spot, so we report a "vitality" curve too.
  const entropyPct = Math.round((1 - orderUI) * 100);
  const vitalityPct = Math.round(band(orderUI, 0.57, 0.45) * 100);

  /* ============================ canvas loop ============================== */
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

    let width = 0;
    let height = 0;
    let dpr = 1;

    let particles: P[] = [];
    let cols = 0;
    let rows = 0;
    let cell = 0; // lattice spacing (css px)
    let originX = 0; // lattice top-left (css px)
    let originY = 0;

    /* ---- build the field + its target lattice --------------------------- */
    function build(): void {
      // particle count scaled to area, capped 300..600 per contract
      const target = Math.round(clamp((width * height) / 2600, 300, 600));

      // choose a near-square lattice that holds `target` cells
      cols = Math.max(2, Math.round(Math.sqrt((target * width) / height)));
      rows = Math.max(2, Math.ceil(target / cols));
      const count = cols * rows;

      const padX = width * 0.08;
      const padY = height * 0.1;
      const usableW = Math.max(1, width - padX * 2);
      const usableH = Math.max(1, height - padY * 2);
      cell = Math.min(usableW / (cols - 1 || 1), usableH / (rows - 1 || 1));
      const gridW = cell * (cols - 1);
      const gridH = cell * (rows - 1);
      originX = (width - gridW) / 2;
      originY = (height - gridH) / 2;

      particles = new Array(count).fill(0).map((_, i) => {
        const c = i % cols;
        const r = (i / cols) | 0;
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() * 2 - 1) * 40,
          vy: (Math.random() * 2 - 1) * 40,
          hx: originX + c * cell,
          hy: originY + r * cell,
          hue: Math.random(),
          ph: Math.random() * Math.PI * 2,
        };
      });
    }

    function resize(): void {
      const parent = canvas.parentElement;
      const rectW = parent ? parent.clientWidth : window.innerWidth;
      const rectH = parent ? parent.clientHeight : 420;
      width = Math.max(1, rectW);
      height = Math.max(1, rectH);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      build();
    }

    /* ---- main loop ------------------------------------------------------ */
    let raf = 0;
    let startTs = 0;
    let lastTs = 0;

    function frame(ts: number): void {
      if (!startTs) startTs = ts;
      if (!lastTs) lastTs = ts;
      const t = (ts - startTs) / 1000;
      let dt = (ts - lastTs) / 1000;
      lastTs = ts;
      if (dt > 0.05) dt = 0.05; // clamp after stalls

      /* auto-oscillation: slow breath chaos<->order, lingering at the edge.
         A sine in 0..1 with a slow period (~26s); we bias the dwell toward
         the fertile middle by easing through a smoothstep. */
      if (autoRef.current && !reduceMotion) {
        const raw = 0.5 - 0.5 * Math.cos((t / 26) * Math.PI * 2); // 0..1
        // pull toward 0.57 in the middle of each swing so flow is savored
        const eased = lerp(raw, smooth(raw), 0.35);
        const o = lerp(0.04, 0.97, eased);
        orderRef.current = o;
        // mirror to React state at a low rate (every ~5 frames) — handled below
      }

      const order = orderRef.current;

      /* ---- regime weights (sum to ~1, smooth across `order`) ------------ */
      // chaos peaks at 0, flow peaks at ~0.57, lattice peaks at 1.
      const wChaos = band(order, 0.0, 0.55);
      const wFlow = band(order, 0.57, 0.45);
      const wLattice = band(order, 1.0, 0.45);
      const wSum = wChaos + wFlow + wLattice || 1;
      const fChaos = wChaos / wSum;
      const fFlow = wFlow / wSum;
      const fLattice = wLattice / wSum;

      /* ---- field-wide motion parameters --------------------------------- */
      const motionScale = reduceMotion ? 0 : 1;
      // vortex center drifts a touch for life
      const vortexX = width * 0.5 + Math.cos(t * 0.13) * width * 0.04;
      const vortexY = height * 0.5 + Math.sin(t * 0.11) * height * 0.04;

      /* clear to void */
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.clearRect(0, 0, width, height);
      context.fillStyle = VOID;
      context.fillRect(0, 0, width, height);

      // subtle backdrop wash that warms in chaos, cools in order
      const washHue = mixRGB(
        C_CHAOS,
        [40, 70, 130],
        smooth(clamp(order, 0, 1))
      );
      const wash = context.createRadialGradient(
        vortexX,
        vortexY,
        0,
        vortexX,
        vortexY,
        Math.max(width, height) * 0.7
      );
      wash.addColorStop(0, `rgba(${washHue},${0.05 + 0.05 * fFlow})`);
      wash.addColorStop(1, `rgba(${washHue},0)`);
      context.fillStyle = wash;
      context.fillRect(0, 0, width, height);

      /* ---- integrate + draw particles ----------------------------------- */
      context.globalCompositeOperation = "lighter";

      // per-frame neighbor-free flocking proxy: align velocity to a smooth
      // curl field (cheap, O(n)) — gives boids-like streams without O(n^2).
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        // --- CHAOS contribution: hot random walk -----------------------
        // strong random jitter, fast.
        const chaosAx = (Math.random() * 2 - 1) * 900;
        const chaosAy = (Math.random() * 2 - 1) * 900;

        // --- FLOW contribution: curl/vortex + alignment ---------------
        // angle field combining a global vortex and a flowing noise-ish
        // sinusoidal curl, so particles form coherent streaming currents.
        const rx = p.x - vortexX;
        const ry = p.y - vortexY;
        const ang =
          Math.atan2(ry, rx) +
          Math.PI / 2 + // tangential -> swirl
          0.9 * Math.sin(p.x * 0.006 + t * 0.6) +
          0.9 * Math.cos(p.y * 0.006 - t * 0.5);
        const flowSpeed = 120;
        const flowVx = Math.cos(ang) * flowSpeed;
        const flowVy = Math.sin(ang) * flowSpeed;

        // --- LATTICE contribution: spring-snap to home ----------------
        const dxh = p.hx - p.x;
        const dyh = p.hy - p.y;
        const latVx = dxh * 6.0; // stiff pull
        const latVy = dyh * 6.0;

        // blended TARGET velocity
        const tvx =
          fChaos * (p.vx + chaosAx * dt * 16) + fFlow * flowVx + fLattice * latVx;
        const tvy =
          fChaos * (p.vy + chaosAy * dt * 16) + fFlow * flowVy + fLattice * latVy;

        // damping rises with order (order = stillness)
        const follow = lerp(0.12, 0.55, fFlow) + fLattice * 0.4;
        p.vx = lerp(p.vx, tvx, clamp(follow, 0, 1)) * (1 - 0.04 * fLattice);
        p.vy = lerp(p.vy, tvy, clamp(follow, 0, 1)) * (1 - 0.04 * fLattice);

        // integrate
        p.x += p.vx * dt * motionScale;
        p.y += p.vy * dt * motionScale;

        // wrap in chaos/flow (toroidal), clamp in lattice
        const margin = 6;
        if (fLattice < 0.6) {
          if (p.x < -margin) p.x += width + margin * 2;
          else if (p.x > width + margin) p.x -= width + margin * 2;
          if (p.y < -margin) p.y += height + margin * 2;
          else if (p.y > height + margin) p.y -= height + margin * 2;
        } else {
          p.x = clamp(p.x, 0, width);
          p.y = clamp(p.y, 0, height);
        }

        /* ---- color & size by regime ----------------------------------- */
        // chaos -> warm ember; flow -> ion..cyan gradient; order -> steel.
        const flowCol = mixRGB(C_FLOW_A, C_FLOW_B, p.hue);
        // build the regime mix progressively
        let hue = mixRGB(C_CHAOS, [
          parseInt(flowCol.split(",")[0], 10),
          parseInt(flowCol.split(",")[1], 10),
          parseInt(flowCol.split(",")[2], 10),
        ] as [number, number, number], smooth(clamp(order / 0.57, 0, 1)));
        if (order > 0.57) {
          hue = mixRGB(
            [
              parseInt(flowCol.split(",")[0], 10),
              parseInt(flowCol.split(",")[1], 10),
              parseInt(flowCol.split(",")[2], 10),
            ] as [number, number, number],
            C_ORDER,
            smooth(clamp((order - 0.57) / 0.43, 0, 1))
          );
        }

        // brightness: highest in flow, dim & frozen at extremes
        const speed = Math.hypot(p.vx, p.vy);
        const breath = reduceMotion ? 0.7 : 0.6 + 0.4 * Math.sin(t * 1.6 + p.ph);
        const alpha =
          (0.12 + 0.55 * fFlow + 0.1 * fChaos + 0.06 * fLattice) *
          (0.7 + 0.3 * breath);
        const rad =
          lerp(0.9, 1.5, fChaos) +
          fFlow * (1.4 + clamp(speed / 220, 0, 1) * 1.6) +
          fLattice * 0.9;

        // glow halo (most prominent in flow)
        const halo = rad * (2.6 + fFlow * 2.4);
        const g = context.createRadialGradient(p.x, p.y, 0, p.x, p.y, halo);
        g.addColorStop(0, `rgba(${hue},${alpha})`);
        g.addColorStop(0.4, `rgba(${hue},${alpha * 0.45})`);
        g.addColorStop(1, `rgba(${hue},0)`);
        context.fillStyle = g;
        context.beginPath();
        context.arc(p.x, p.y, halo, 0, Math.PI * 2);
        context.fill();

        // crisp core
        context.fillStyle = `rgba(${hue},${clamp(alpha + 0.25, 0, 1)})`;
        context.beginPath();
        context.arc(p.x, p.y, rad * 0.6, 0, Math.PI * 2);
        context.fill();
      }

      /* ---- flow filaments: thin links between near neighbors ------------ */
      // only meaningful in the flow band; draw a sparse subset for streams.
      if (fFlow > 0.12) {
        context.lineWidth = 1;
        const linkA = fFlow * 0.22;
        const maxLinks = 1; // each particle links to its lattice-next index
        for (let i = 0; i < particles.length; i += 1) {
          const p = particles[i];
          for (let k = 1; k <= maxLinks; k++) {
            const q = particles[(i + 7 * k) % particles.length];
            const dx = q.x - p.x;
            const dy = q.y - p.y;
            const d2 = dx * dx + dy * dy;
            const maxD = cell * 1.6;
            if (d2 < maxD * maxD) {
              const a = linkA * (1 - Math.sqrt(d2) / maxD);
              context.strokeStyle = `rgba(${mixRGB(C_FLOW_A, C_FLOW_B, p.hue)},${a})`;
              context.beginPath();
              context.moveTo(p.x, p.y);
              context.lineTo(q.x, q.y);
              context.stroke();
            }
          }
        }
      }

      context.globalCompositeOperation = "source-over";

      raf = window.requestAnimationFrame(frame);
    }

    /* ---- low-rate UI sync for auto mode -------------------------------- */
    let syncTimer = 0;
    function syncUI(): void {
      if (autoRef.current) setOrderUI(orderRef.current);
    }

    function onResize(): void {
      resize();
    }

    /* ---- boot ----------------------------------------------------------- */
    resize();
    window.addEventListener("resize", onResize);
    raf = window.requestAnimationFrame(frame);
    syncTimer = window.setInterval(syncUI, 220);

    return () => {
      window.cancelAnimationFrame(raf);
      window.clearInterval(syncTimer);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  /* ================================ UI ================================== */
  const zh = (c: string) => `${c}${lang === "zh" ? " zh" : ""}`;

  return (
    <section className="relative w-full">
      <style>{`
        @keyframes eb-pulse { 0%,100% { opacity: .5 } 50% { opacity: 1 } }
        @keyframes eb-sheen { 0% { background-position: 0% 50% } 100% { background-position: 200% 50% } }
        .eb-flow-glow { animation: eb-pulse 2.6s ease-in-out infinite; }
        .eb-track {
          -webkit-appearance: none; appearance: none;
          height: 4px; border-radius: 999px; outline: none; cursor: pointer;
          background: linear-gradient(90deg,
            rgba(255,138,92,0.9) 0%,
            rgba(59,135,255,0.95) 50%,
            rgba(34,211,238,0.95) 62%,
            rgba(120,150,200,0.85) 100%);
        }
        .eb-track::-webkit-slider-thumb {
          -webkit-appearance: none; appearance: none;
          width: 18px; height: 18px; border-radius: 50%;
          background: #eaf2ff;
          border: 2px solid rgba(34,211,238,0.9);
          box-shadow: 0 0 16px rgba(34,211,238,0.7), 0 0 4px rgba(59,135,255,0.9);
          cursor: pointer; margin-top: -7px;
        }
        .eb-track::-moz-range-thumb {
          width: 16px; height: 16px; border-radius: 50%;
          background: #eaf2ff; border: 2px solid rgba(34,211,238,0.9);
          box-shadow: 0 0 16px rgba(34,211,238,0.7); cursor: pointer;
        }
      `}</style>

      {/* canvas stage */}
      <div className="relative w-full overflow-hidden rounded-2xl border border-ion-500/15 holo">
        <div className="relative h-[58vh] min-h-[360px] max-h-[640px] w-full">
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              display: "block",
            }}
          />

          {/* corner: regime readout */}
          <div className="pointer-events-none absolute left-4 top-4 max-w-[78%]">
            <div className={`label-mono ${inFlow ? "eb-flow-glow" : ""}`}>
              <T v={{ en: "REGIME", zh: "态势" }} />
            </div>
            <div
              className={zh(`display mt-1 text-2xl sm:text-3xl ${inFlow ? "cyan-text" : ""}`)}
              key={lang + regime.label.en}
            >
              <T v={regime.label} />
            </div>
            <div className={zh("mt-1 text-[0.82rem] leading-snug text-ghost-300")}>
              <T v={regime.sub} />
            </div>
          </div>

          {/* corner: meters */}
          <div className="pointer-events-none absolute right-4 top-4 w-[150px] text-right">
            <Meter
              label={{ en: "ENTROPY", zh: "熵" }}
              pct={entropyPct}
              from="rgba(255,138,92,0.9)"
              to="rgba(59,135,255,0.7)"
            />
            <div className="h-2" />
            <Meter
              label={{ en: "VITALITY", zh: "活性" }}
              pct={vitalityPct}
              from="rgba(59,135,255,0.9)"
              to="rgba(34,211,238,0.95)"
              glow={inFlow}
            />
          </div>

          {/* bottom caption */}
          <div className="pointer-events-none absolute bottom-3 left-4 right-4">
            <p className={zh("text-[0.74rem] leading-snug text-ghost-500")}>
              <T
                v={{
                  en: "Chaos on the left, frozen order on the right — flow is the narrow bridge between them.",
                  zh: "左为混沌，右为僵化的秩序——心流是横跨二者之间的窄桥。",
                }}
              />
            </p>
          </div>
        </div>
      </div>

      {/* controls */}
      <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-center">
        {/* end labels + slider */}
        <div className="flex-1">
          <div className="mb-2 flex items-center justify-between text-[0.62rem]">
            <span className={zh("label-mono")} style={{ color: "rgba(255,138,92,0.95)" }}>
              <T v={{ en: "CHAOS · 混沌", zh: "混沌" }} />
            </span>
            <span className="label-mono cyan-text">
              <T v={{ en: "FLOW · 心流", zh: "心流" }} />
            </span>
            <span className={zh("label-mono")} style={{ color: "rgba(150,175,215,0.95)" }}>
              <T v={{ en: "ORDER · 秩序", zh: "秩序" }} />
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={1000}
            value={Math.round(orderUI * 1000)}
            onChange={(e) => {
              const v = Number(e.target.value) / 1000;
              if (auto) {
                setAuto(false);
                autoRef.current = false;
              }
              setOrder(v);
            }}
            className="eb-track w-full"
            aria-label="Order parameter from chaos to frozen order"
          />
          <div className="mt-1 flex justify-between text-[0.62rem] text-ghost-500 mono">
            <span>order = {orderUI.toFixed(2)}</span>
            <span>
              {inFlow ? (
                <T v={{ en: "the fertile edge", zh: "肥沃的边缘" }} />
              ) : (
                <T v={{ en: "drag or let it breathe", zh: "拖动，或任其呼吸" }} />
              )}
            </span>
          </div>
        </div>

        {/* auto toggle */}
        <button
          onClick={toggleAuto}
          aria-pressed={auto}
          className={`shrink-0 rounded-full border px-4 py-2 text-[0.72rem] mono transition ${
            auto
              ? "border-cyan-500/50 bg-cyan-500/10 text-cyan-300"
              : "border-ion-500/30 text-ghost-300 hover:text-ion-300 hover:border-ion-500/50"
          }`}
        >
          <span className={lang === "zh" ? "zh" : ""}>
            {auto ? (
              <T v={{ en: "● auto-breathing", zh: "● 自动呼吸中" }} />
            ) : (
              <T v={{ en: "○ paused", zh: "○ 已暂停" }} />
            )}
          </span>
        </button>
      </div>
    </section>
  );
}

/* ---- small inline meter -------------------------------------------------- */
function Meter({
  label,
  pct,
  from,
  to,
  glow,
}: {
  label: { en: string; zh: string };
  pct: number;
  from: string;
  to: string;
  glow?: boolean;
}) {
  const { lang } = useLang();
  return (
    <div>
      <div className={`label-mono ${lang === "zh" ? "zh" : ""} ${glow ? "eb-flow-glow" : ""}`}>
        <T v={label} /> {pct}%
      </div>
      <div className="mt-1 h-[5px] w-full overflow-hidden rounded-full bg-void-700/80">
        <div
          style={{
            width: `${clamp(pct, 0, 100)}%`,
            height: "100%",
            background: `linear-gradient(90deg, ${from}, ${to})`,
            boxShadow: glow ? "0 0 12px rgba(34,211,238,0.7)" : "none",
            transition: "width 0.2s linear",
            marginLeft: "auto",
          }}
        />
      </div>
    </div>
  );
}
