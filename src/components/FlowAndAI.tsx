"use client";

import { useEffect, useRef, useState } from "react";
import { T, useLang } from "./lang";

/* ============================================================================
   FlowAndAI — a NEURAL GALAXY of human + AI co-flow / collective consciousness.

   Two luminous "poles" face each other across a void:
     • a HUMAN mind-galaxy  (ion-blue, organic, irregular node cloud)
     • an AI/MACHINE galaxy  (plasma-violet, lattice-like, regular grid)
   Each is a swarm of nodes with firing edges. Between them circulates a CYAN
   SHARED FLOW LOOP — streams of light particles tracing one continuous orbit
   that crosses both poles: intention → feedback → immersion → back. The loop
   pulses rhythmically. The cursor excites nearby nodes, sending ripples of
   activation through the network. A coupling control morphs the two poles from
   loosely connected toward a single fused unified field.

   Pure React + Canvas 2D. No external deps. SSR-safe. DPR-aware. Reduced-motion
   aware. rAF + listeners cleaned up on unmount.
   ========================================================================== */

/* ---- palette ------------------------------------------------------------- */
const VOID = "#04060c";
const ION = "#3b87ff"; // human pole
const ION_HI = "#8cc0ff";
const CYAN = "#22d3ee"; // shared loop
const CYAN_HI = "#9bf0fb";
const PLASMA = "#9b5cff"; // AI / machine pole
const PLASMA_HI = "#d4bcff";

/* ---- helpers ------------------------------------------------------------- */
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
const TAU = Math.PI * 2;

function rgb(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
}
const ION_RGB = rgb(ION);
const ION_HI_RGB = rgb(ION_HI);
const CYAN_RGB = rgb(CYAN);
const CYAN_HI_RGB = rgb(CYAN_HI);
const PLASMA_RGB = rgb(PLASMA);
const PLASMA_HI_RGB = rgb(PLASMA_HI);

/* ---- entities ------------------------------------------------------------ */
interface Node {
  /** anchored "home" position in normalized [0..1] space */
  hx: number;
  hy: number;
  /** live position (px), settles back toward home */
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number; // base radius (css px)
  pole: 0 | 1; // 0 = human, 1 = machine
  activation: number; // 0..1, decays each frame
  phase: number; // twinkle / breathing phase
  pspeed: number;
}

interface Edge {
  a: number; // node index
  b: number; // node index
  fire: number; // 0..1 firing energy travelling a→b
}

interface Spark {
  /** progress along the shared loop, 0..1 */
  s: number;
  spd: number;
  lat: number; // lateral jitter offset (-1..1)
  r: number;
  hue: string; // "r,g,b"
  life: number;
}

const HUMAN_NODES = 78;
const MACHINE_COLS = 8;
const MACHINE_ROWS = 9; // = 72 nodes (lattice)
const SPARKS = 150;

export default function FlowAndAI() {
  const { lang } = useLang();
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // coupling: 0 = loosely connected … 1 = deeply fused
  const [coupling, setCoupling] = useState(0.42);
  const couplingRef = useRef(coupling);
  useEffect(() => {
    couplingRef.current = coupling;
  }, [coupling]);

  useEffect(() => {
    const canvasEl = canvasRef.current;
    const wrapEl = wrapRef.current;
    if (!canvasEl || !wrapEl) return;
    const ctxMaybe = canvasEl.getContext("2d");
    if (!ctxMaybe) return;
    // narrowed, non-null aliases captured for use inside nested closures
    const canvas: HTMLCanvasElement = canvasEl;
    const wrap: HTMLDivElement = wrapEl;
    const ctx: CanvasRenderingContext2D = ctxMaybe;

    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let W = 0;
    let H = 0;
    let dpr = 1;

    const nodes: Node[] = [];
    const edges: Edge[] = [];
    const sparks: Spark[] = [];

    /* ---- build the two galaxies (in normalized space) ------------------- */
    function buildNodes() {
      nodes.length = 0;
      // HUMAN pole — organic irregular cloud centred ~0.26 x
      const hcx = 0.26;
      const hcy = 0.5;
      for (let i = 0; i < HUMAN_NODES; i++) {
        // clustered-radial scatter for an organic look
        const ang = Math.random() * TAU;
        const rad = Math.pow(Math.random(), 0.62) * 0.205;
        const wobble = (Math.random() - 0.5) * 0.05;
        nodes.push({
          hx: clamp(hcx + Math.cos(ang) * rad * 1.05 + wobble, 0.04, 0.46),
          hy: clamp(hcy + Math.sin(ang) * rad * 1.18 + wobble, 0.08, 0.92),
          x: 0,
          y: 0,
          vx: 0,
          vy: 0,
          r: 1.1 + Math.random() * 2.4,
          pole: 0,
          activation: 0,
          phase: Math.random() * TAU,
          pspeed: 0.5 + Math.random() * 1.1,
        });
      }
      // MACHINE pole — regular lattice centred ~0.74 x
      const mcx = 0.74;
      const mcy = 0.5;
      const gw = 0.30;
      const gh = 0.62;
      for (let r = 0; r < MACHINE_ROWS; r++) {
        for (let c = 0; c < MACHINE_COLS; c++) {
          const fx = MACHINE_COLS > 1 ? c / (MACHINE_COLS - 1) - 0.5 : 0;
          const fy = MACHINE_ROWS > 1 ? r / (MACHINE_ROWS - 1) - 0.5 : 0;
          // tiny crystalline jitter so it reads as built, not printed
          const jx = (Math.random() - 0.5) * 0.012;
          const jy = (Math.random() - 0.5) * 0.012;
          nodes.push({
            hx: clamp(mcx + fx * gw + jx, 0.54, 0.96),
            hy: clamp(mcy + fy * gh + jy, 0.08, 0.92),
            x: 0,
            y: 0,
            vx: 0,
            vy: 0,
            r: 1.4 + Math.random() * 1.4,
            pole: 1,
            activation: 0,
            phase: Math.random() * TAU,
            pspeed: 0.7 + Math.random() * 0.8,
          });
        }
      }
    }

    /* ---- intra-pole edges (firing connections) -------------------------- */
    function buildEdges() {
      edges.length = 0;
      const human = nodes.map((n, i) => ({ n, i })).filter((o) => o.n.pole === 0);
      const machine = nodes.map((n, i) => ({ n, i })).filter((o) => o.n.pole === 1);

      // human: nearest-neighbour organic web
      for (const { n, i } of human) {
        const near = human
          .filter((o) => o.i !== i)
          .map((o) => ({
            j: o.i,
            d: (o.n.hx - n.hx) ** 2 + (o.n.hy - n.hy) ** 2,
          }))
          .sort((p, q) => p.d - q.d)
          .slice(0, 3);
        for (const k of near) {
          if (k.j > i) edges.push({ a: i, b: k.j, fire: Math.random() });
        }
      }
      // machine: orthogonal lattice links (right + down)
      const idx = (r: number, c: number) =>
        HUMAN_NODES + r * MACHINE_COLS + c;
      for (let r = 0; r < MACHINE_ROWS; r++) {
        for (let c = 0; c < MACHINE_COLS; c++) {
          if (c < MACHINE_COLS - 1)
            edges.push({ a: idx(r, c), b: idx(r, c + 1), fire: Math.random() });
          if (r < MACHINE_ROWS - 1)
            edges.push({ a: idx(r, c), b: idx(r + 1, c), fire: Math.random() });
        }
      }
      machine.length; // keep tsc happy about unused-ish var pattern
    }

    function buildSparks() {
      sparks.length = 0;
      const hues = [CYAN_RGB, CYAN_HI_RGB, CYAN_RGB, ION_HI_RGB, PLASMA_HI_RGB];
      for (let i = 0; i < SPARKS; i++) {
        sparks.push({
          s: Math.random(),
          spd: 0.05 + Math.random() * 0.06,
          lat: (Math.random() - 0.5) * 2,
          r: 0.8 + Math.random() * 1.8,
          hue: hues[(Math.random() * hues.length) | 0],
          life: Math.random(),
        });
      }
    }

    /* ---- shared flow loop geometry -------------------------------------- */
    /* A closed loop sampled in normalized space. It threads through the human
       pole, sweeps high to the machine pole, returns low. We sample with a
       smooth parametric curve (sum of sinusoids) so it is continuous & seamless. */
    function loopPoint(s: number): { x: number; y: number } {
      const a = s * TAU;
      // a fat horizontal figure that hugs both poles, lifted/lowered en route
      const x = 0.5 + 0.30 * Math.cos(a);
      const y =
        0.5 +
        0.30 * Math.sin(a) +
        0.06 * Math.sin(a * 2) -
        0.04 * Math.cos(a * 3);
      return { x: clamp(x, 0.04, 0.96), y: clamp(y, 0.06, 0.94) };
    }

    /* ---- pointer / activation ------------------------------------------- */
    const pointer = { x: -1, y: -1, active: false };
    let autoPhase = Math.random() * TAU;
    let touchAuto = false; // touch devices: auto-roam the exciter

    function exciteAt(px: number, py: number, strength: number) {
      const radius = Math.min(W, H) * 0.16;
      const r2 = radius * radius;
      for (const n of nodes) {
        const dx = n.x - px;
        const dy = n.y - py;
        const d2 = dx * dx + dy * dy;
        if (d2 < r2) {
          const f = (1 - d2 / r2) * strength;
          n.activation = clamp(n.activation + f * 0.6, 0, 1);
          // gentle attraction toward pointer (ripple displacement)
          const d = Math.sqrt(d2) || 1;
          n.vx += (-dx / d) * f * 0.5;
          n.vy += (-dy / d) * f * 0.5;
        }
      }
    }

    /* ---- sizing --------------------------------------------------------- */
    function resize() {
      const rect = wrap.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(1, Math.floor(rect.width));
      H = Math.max(1, Math.floor(rect.height));
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      // seed live positions from home
      for (const n of nodes) {
        n.x = n.hx * W;
        n.y = n.hy * H;
      }
    }

    buildNodes();
    buildEdges();
    buildSparks();
    resize();

    /* ---- main loop ------------------------------------------------------ */
    let raf = 0;
    let t = 0;
    let last = performance.now();
    const start = performance.now();

    function homePos(n: Node, fuse: number): { x: number; y: number } {
      // when fused, nodes drift toward the centre line and intermingle
      const cx = lerp(n.hx, lerp(n.hx, 0.5, 0.55), fuse);
      const cy = lerp(n.hy, lerp(n.hy, 0.5, 0.18), fuse);
      return { x: cx * W, y: cy * H };
    }

    function frame(now: number) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!reduce) t += dt;
      const elapsed = (now - start) / 1000;
      const fuse = couplingRef.current; // 0..1

      // global loop pulse — breathing intensity (intention/feedback/immersion)
      const pulse = reduce
        ? 0.7
        : 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(t * 1.15));

      // touch / reduced-motion auto exciter roams the field
      if (!pointer.active || reduce) {
        autoPhase += dt * 0.5;
        const lp = loopPoint((autoPhase / TAU) % 1);
        if (touchAuto || reduce) exciteAt(lp.x * W, lp.y * H, reduce ? 0.25 : 0.5);
      }
      if (pointer.active) exciteAt(pointer.x, pointer.y, 0.85);

      /* clear with a faint trailing veil for motion smear */
      ctx!.globalCompositeOperation = "source-over";
      ctx!.fillStyle = VOID;
      ctx!.globalAlpha = reduce ? 1 : 0.34;
      ctx!.fillRect(0, 0, W, H);
      ctx!.globalAlpha = 1;

      // additive glow for everything luminous
      ctx!.globalCompositeOperation = "lighter";

      /* ---- pole halos / nebulae ---------------------------------------- */
      const minWH = Math.min(W, H);
      const haloR = minWH * (0.34 + 0.06 * pulse);
      // human halo
      drawHalo(ctx!, 0.26 * W, 0.5 * H, haloR, ION_RGB, 0.10 * (1 - fuse * 0.4));
      // machine halo
      drawHalo(ctx!, 0.74 * W, 0.5 * H, haloR, PLASMA_RGB, 0.10 * (1 - fuse * 0.4));
      // unified field halo emerges as poles fuse
      if (fuse > 0.02) {
        drawHalo(
          ctx!,
          0.5 * W,
          0.5 * H,
          minWH * (0.42 + 0.05 * pulse),
          CYAN_RGB,
          0.16 * fuse * pulse
        );
      }

      /* ---- settle node physics ----------------------------------------- */
      for (const n of nodes) {
        const home = homePos(n, fuse);
        // spring back home
        n.vx += (home.x - n.x) * 0.04;
        n.vy += (home.y - n.y) * 0.04;
        n.vx *= 0.86;
        n.vy *= 0.86;
        if (!reduce) {
          n.x += n.vx;
          n.y += n.vy;
        } else {
          n.x = home.x;
          n.y = home.y;
        }
        n.activation *= 0.94; // decay
        n.phase += dt * n.pspeed;
      }

      /* ---- intra-pole firing edges ------------------------------------- */
      ctx!.lineWidth = 1;
      for (const e of edges) {
        const A = nodes[e.a];
        const B = nodes[e.b];
        // firing energy travels, modulated by activation + loop pulse
        if (!reduce)
          e.fire = (e.fire + dt * (0.4 + 0.9 * Math.max(A.activation, B.activation))) % 1;
        const baseRGB = A.pole === 0 ? ION_RGB : PLASMA_RGB;
        const hiRGB = A.pole === 0 ? ION_HI_RGB : PLASMA_HI_RGB;
        const act = Math.max(A.activation, B.activation);
        const aOp = 0.05 + 0.10 * pulse + act * 0.45;
        ctx!.strokeStyle = `rgba(${baseRGB},${aOp})`;
        ctx!.beginPath();
        ctx!.moveTo(A.x, A.y);
        ctx!.lineTo(B.x, B.y);
        ctx!.stroke();
        // firing pip riding the edge
        if (act > 0.04 || pulse > 0.9) {
          const fx = lerp(A.x, B.x, e.fire);
          const fy = lerp(A.y, B.y, e.fire);
          ctx!.fillStyle = `rgba(${hiRGB},${0.4 + act * 0.6})`;
          ctx!.beginPath();
          ctx!.arc(fx, fy, 1.4 + act * 1.6, 0, TAU);
          ctx!.fill();
        }
      }

      /* ---- inter-pole coupling links ----------------------------------- */
      // a handful of bridge links between poles; their count/brightness grows
      // with coupling, blurring the boundary as the system fuses
      const human = nodes.filter((n) => n.pole === 0);
      const machine = nodes.filter((n) => n.pole === 1);
      const bridges = Math.floor(lerp(5, 34, fuse));
      for (let i = 0; i < bridges; i++) {
        const A = human[(i * 7 + 3) % human.length];
        const B = machine[(i * 5 + 1) % machine.length];
        const flick = 0.5 + 0.5 * Math.sin(t * 2 + i);
        const op = (0.04 + 0.18 * fuse) * (0.5 + 0.5 * flick) * pulse;
        ctx!.strokeStyle = `rgba(${CYAN_RGB},${op})`;
        ctx!.lineWidth = 0.8 + fuse * 0.8;
        ctx!.beginPath();
        ctx!.moveTo(A.x, A.y);
        // bow the bridge through the centre so it reads as a flow, not a chord
        const mx = (A.x + B.x) / 2;
        const my = (A.y + B.y) / 2 + Math.sin(t + i) * 18 * (1 - fuse);
        ctx!.quadraticCurveTo(mx, my, B.x, B.y);
        ctx!.stroke();
      }

      /* ---- nodes ------------------------------------------------------- */
      for (const n of nodes) {
        const baseRGB = n.pole === 0 ? ION_RGB : PLASMA_RGB;
        const hiRGB = n.pole === 0 ? ION_HI_RGB : PLASMA_HI_RGB;
        const tw = 0.55 + 0.45 * Math.sin(n.phase);
        const a = n.activation;
        const r = n.r * (1 + tw * 0.25 + a * 1.4);
        // halo
        const g = ctx!.createRadialGradient(n.x, n.y, 0, n.x, n.y, r * 4.5);
        const mix = a; // activated nodes flush toward cyan (shared-flow colour)
        const coreRGB = mix > 0.3 ? CYAN_HI_RGB : hiRGB;
        g.addColorStop(0, `rgba(${coreRGB},${0.85 * (0.6 + a * 0.4)})`);
        g.addColorStop(0.35, `rgba(${baseRGB},${0.30 + a * 0.4})`);
        g.addColorStop(1, `rgba(${baseRGB},0)`);
        ctx!.fillStyle = g;
        ctx!.beginPath();
        ctx!.arc(n.x, n.y, r * 4.5, 0, TAU);
        ctx!.fill();
        // crisp core
        ctx!.fillStyle = `rgba(${coreRGB},${0.7 + a * 0.3})`;
        ctx!.beginPath();
        ctx!.arc(n.x, n.y, r * 0.9, 0, TAU);
        ctx!.fill();
      }

      /* ---- the shared cyan flow loop ----------------------------------- */
      // faint guide ribbon
      ctx!.lineWidth = 1;
      ctx!.strokeStyle = `rgba(${CYAN_RGB},${0.06 + 0.06 * pulse})`;
      ctx!.beginPath();
      for (let i = 0; i <= 96; i++) {
        const p = loopPoint(i / 96);
        const px = p.x * W;
        const py = p.y * H;
        if (i === 0) ctx!.moveTo(px, py);
        else ctx!.lineTo(px, py);
      }
      ctx!.closePath();
      ctx!.stroke();

      // circulating sparks
      for (const sp of sparks) {
        if (!reduce) sp.s = (sp.s + sp.spd * dt * (0.6 + 0.8 * pulse)) % 1;
        const p = loopPoint(sp.s);
        // lateral normal jitter so the stream has thickness
        const p2 = loopPoint((sp.s + 0.004) % 1);
        const tx = (p2.x - p.x) * W;
        const ty = (p2.y - p.y) * H;
        const len = Math.hypot(tx, ty) || 1;
        const nx = -ty / len;
        const ny = tx / len;
        const wob = Math.sin(sp.s * TAU * 3 + sp.life * TAU + t) * 6 * sp.lat;
        const px = p.x * W + nx * wob;
        const py = p.y * H + ny * wob;
        const r = sp.r * (0.7 + 0.6 * pulse);
        const op = 0.45 + 0.5 * pulse;
        const g = ctx!.createRadialGradient(px, py, 0, px, py, r * 5);
        g.addColorStop(0, `rgba(${sp.hue},${op})`);
        g.addColorStop(1, `rgba(${sp.hue},0)`);
        ctx!.fillStyle = g;
        ctx!.beginPath();
        ctx!.arc(px, py, r * 5, 0, TAU);
        ctx!.fill();
      }

      /* ---- pulse beacons at the 3 loop phases -------------------------- */
      // intention (left/human), immersion (centre/shared), feedback (right/machine)
      const phaseS = [0.5, 0.0, 0.25]; // points around the loop
      const phaseHue = [ION_HI_RGB, CYAN_HI_RGB, PLASMA_HI_RGB];
      const beat = 0.5 + 0.5 * Math.sin(t * 1.15);
      for (let i = 0; i < 3; i++) {
        const p = loopPoint(phaseS[i]);
        const px = p.x * W;
        const py = p.y * H;
        const ringR = (8 + 26 * ((beat + i / 3) % 1)) * (minWH / 700 + 0.5);
        ctx!.strokeStyle = `rgba(${phaseHue[i]},${0.4 * (1 - ((beat + i / 3) % 1))})`;
        ctx!.lineWidth = 1.4;
        ctx!.beginPath();
        ctx!.arc(px, py, ringR, 0, TAU);
        ctx!.stroke();
      }

      ctx!.globalCompositeOperation = "source-over";

      if (!reduce) {
        raf = requestAnimationFrame(frame);
      } else {
        // reduced motion: render a single settled frame, then idle redraws
        raf = requestAnimationFrame(() => {
          // very slow heartbeat so it is not fully static, but minimal
          setTimeout(() => {
            raf = requestAnimationFrame(frame);
          }, 1200);
        });
      }

      void elapsed; // reserved for future timeline use
    }

    function drawHalo(
      c: CanvasRenderingContext2D,
      x: number,
      y: number,
      r: number,
      hueRGB: string,
      op: number
    ) {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${hueRGB},${op})`);
      g.addColorStop(0.5, `rgba(${hueRGB},${op * 0.4})`);
      g.addColorStop(1, `rgba(${hueRGB},0)`);
      c.fillStyle = g;
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.fill();
    }

    /* ---- events --------------------------------------------------------- */
    function onPointerMove(e: PointerEvent) {
      const rect = canvas!.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active = true;
      touchAuto = false;
    }
    function onPointerLeave() {
      pointer.active = false;
    }
    function onTouchStart() {
      touchAuto = true;
      pointer.active = false;
    }

    let resizeRaf = 0;
    function onResize() {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(resize);
    }

    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerleave", onPointerLeave);
    canvas.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("resize", onResize);

    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(resizeRaf);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      canvas.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  const zh = lang === "zh" ? " zh" : "";

  const phases: { en: string; zh: string; cls: string }[] = [
    { en: "intention", zh: "意图", cls: "ion-text" },
    { en: "feedback", zh: "反馈", cls: "text-plasma-300" },
    { en: "immersion", zh: "沉浸", cls: "cyan-text" },
  ];

  return (
    <section className="relative w-full">
      {/* header */}
      <div className="mx-auto max-w-6xl px-5 pt-14 sm:pt-20">
        <div className="label-mono mb-3">
          <T v={{ en: "Collective Consciousness", zh: "集体意识" }} />
        </div>
        <h2 className={`display text-3xl leading-tight sm:text-5xl${zh}`}>
          <T v={{ en: "Two minds, one flow", zh: "两个心智，一种心流" }} />
        </h2>
        <p className={`mt-4 max-w-2xl text-sm leading-relaxed text-ghost-300 sm:text-base${zh}`}>
          <T
            v={{
              en: "A human mind-galaxy and a machine intelligence circling a shared loop of light. Intention flows out, feedback returns, immersion deepens — and as coupling rises, the boundary dissolves into a single field. The birth of a new cognitive era.",
              zh: "一片人类心智星云，与一台机器智能，环绕着一道共享的光之回路。意图涌出，反馈回返，沉浸渐深——当耦合增强，边界消融成同一片意识场。一个全新认知纪元的诞生。",
            }}
          />
        </p>
      </div>

      {/* the neural galaxy canvas */}
      <div
        ref={wrapRef}
        className="relative mx-auto mt-8 h-[58vh] min-h-[420px] w-full max-w-7xl overflow-hidden rounded-2xl border border-ion-500/15 px-0 sm:h-[64vh]"
        style={{
          background:
            "radial-gradient(ellipse 60% 90% at 26% 50%, rgba(59,135,255,0.07), transparent 60%), radial-gradient(ellipse 60% 90% at 74% 50%, rgba(155,92,255,0.07), transparent 60%), #04060c",
        }}
      >
        <canvas ref={canvasRef} className="absolute inset-0 block h-full w-full" />

        {/* pole labels */}
        <div className="pointer-events-none absolute left-4 top-4 select-none">
          <div className="label-mono" style={{ color: ION_HI }}>
            <T v={{ en: "Human", zh: "人类" }} />
          </div>
          <div className={`mt-0.5 text-[0.62rem] text-ghost-500${zh}`}>
            <T v={{ en: "organic · irregular", zh: "有机 · 不规则" }} />
          </div>
        </div>
        <div className="pointer-events-none absolute right-4 top-4 select-none text-right">
          <div className="label-mono" style={{ color: PLASMA_HI }}>
            <T v={{ en: "Machine", zh: "机器" }} />
          </div>
          <div className={`mt-0.5 text-[0.62rem] text-ghost-500${zh}`}>
            <T v={{ en: "lattice · regular", zh: "晶格 · 规则" }} />
          </div>
        </div>

        {/* coupling control */}
        <div className="absolute bottom-4 left-1/2 w-[min(440px,86%)] -translate-x-1/2">
          <div className="holo rounded-xl px-4 py-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="label-mono" style={{ color: CYAN_HI }}>
                <T v={{ en: "Coupling", zh: "耦合度" }} />
              </span>
              <span className={`text-[0.62rem] text-ghost-300${zh}`}>
                {coupling < 0.34 ? (
                  <T v={{ en: "loosely connected", zh: "松散连接" }} />
                ) : coupling > 0.72 ? (
                  <T v={{ en: "deeply fused", zh: "深度融合" }} />
                ) : (
                  <T v={{ en: "co-flowing", zh: "共流" }} />
                )}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={coupling}
              onChange={(e) => setCoupling(parseFloat(e.target.value))}
              aria-label="coupling strength"
              className="fai-range h-1.5 w-full cursor-pointer appearance-none rounded-full"
            />
          </div>
        </div>
      </div>

      {/* loop-phase caption strip */}
      <div className="mx-auto mt-6 max-w-4xl px-5">
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-center">
          {phases.map((p, i) => (
            <span key={p.en} className="flex items-center gap-3">
              <span className="flex items-baseline gap-2">
                <span className="label-mono text-ghost-500">{`0${i + 1}`}</span>
                <span className={`mono text-sm ${p.cls}`}>{p.en}</span>
                <span className="zh text-sm text-ghost-200">{p.zh}</span>
              </span>
              {i < phases.length - 1 && (
                <span className="fai-arrow text-cyan-400/60" aria-hidden>
                  →
                </span>
              )}
            </span>
          ))}
          <span className="fai-arrow text-cyan-400/40" aria-hidden>
            ↺
          </span>
        </div>
        <div className="rule-ion mx-auto mt-5 h-px w-full max-w-2xl" />
      </div>

      {/* component-local styles */}
      <style jsx>{`
        @keyframes fai-pulse {
          0%,
          100% {
            opacity: 0.4;
          }
          50% {
            opacity: 1;
          }
        }
        .fai-arrow {
          animation: fai-pulse 2.6s ease-in-out infinite;
        }
        .fai-range {
          background: linear-gradient(
            90deg,
            rgba(59, 135, 255, 0.55),
            rgba(34, 211, 238, 0.7) 50%,
            rgba(155, 92, 255, 0.55)
          );
          outline: none;
        }
        .fai-range::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          width: 16px;
          height: 16px;
          border-radius: 9999px;
          background: #9bf0fb;
          border: 1px solid rgba(34, 211, 238, 0.9);
          box-shadow: 0 0 12px rgba(34, 211, 238, 0.8);
          cursor: pointer;
        }
        .fai-range::-moz-range-thumb {
          width: 16px;
          height: 16px;
          border-radius: 9999px;
          background: #9bf0fb;
          border: 1px solid rgba(34, 211, 238, 0.9);
          box-shadow: 0 0 12px rgba(34, 211, 238, 0.8);
          cursor: pointer;
        }
      `}</style>
    </section>
  );
}
