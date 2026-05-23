"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { T, useLang, type Bi } from "./lang";

/* ============================================================================
   FocusChamber — the climactic "ENTER FLOW" meditation chamber for FLOW STATE
   (心流). A breathing light on a canvas guides a real calming cadence (inhale ·
   hold · exhale). Reactive particles drift toward the cursor and pulse with the
   breath. A duration picker + countdown + immersion (Fullscreen) mode + an
   optional generated ambient drone make it feel sacred, calming, and alive.

   Pure React + Canvas 2D + lazy WebAudio (only created inside a user gesture).
   No external deps. SSR-safe. DPR-aware. Respects prefers-reduced-motion.
   ========================================================================== */

/* ---- palette ------------------------------------------------------------- */
const VOID = "#04060c";
const ION = "#3b87ff";
const ION_400 = "#5aa2ff";
const ION_300 = "#8cc0ff";
const CYAN = "#22d3ee";
const CYAN_400 = "#5ce4f5";
const PLASMA = "#9b5cff";

/* ---- breathing cadence (a calming 4 · 4 · 6 box-ish pattern) -------------- */
const INHALE = 4; // seconds
const HOLD = 4; // seconds
const EXHALE = 6; // seconds
const CYCLE = INHALE + HOLD + EXHALE; // 14s

type Phase = "inhale" | "hold" | "exhale";

const PHASE_LABEL: Record<Phase, Bi> = {
  inhale: { en: "Inhale", zh: "吸气" },
  hold: { en: "Hold", zh: "屏息" },
  exhale: { en: "Exhale", zh: "呼气" },
};

const DURATIONS = [1, 3, 5, 10] as const;

/* ---- small helpers ------------------------------------------------------- */
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const clamp = (v: number, lo: number, hi: number): number =>
  v < lo ? lo : v > hi ? hi : v;
const easeInOut = (t: number): number =>
  t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

/** Convert a #rrggbb hex string into an "r,g,b" fragment for rgba(). */
function rgb(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
}

/** Where are we in the breath cycle (0..1), and what is the orb's openness? */
function breathState(cycleTime: number): { phase: Phase; open: number } {
  const t = ((cycleTime % CYCLE) + CYCLE) % CYCLE;
  if (t < INHALE) {
    return { phase: "inhale", open: easeInOut(t / INHALE) };
  }
  if (t < INHALE + HOLD) {
    return { phase: "hold", open: 1 };
  }
  const e = (t - INHALE - HOLD) / EXHALE;
  return { phase: "exhale", open: 1 - easeInOut(e) };
}

function fmtTime(totalSec: number): string {
  const s = Math.max(0, Math.ceil(totalSec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

/* ---- reactive particle --------------------------------------------------- */
interface Particle {
  ang: number; // orbital angle
  rad: number; // base orbital radius (fraction of orbRadius)
  spd: number; // angular speed
  size: number;
  hue: string; // "r,g,b"
  jitter: number; // per-particle phase
  // smoothed render position (css px)
  x: number;
  y: number;
}

export default function FocusChamber() {
  const { lang } = useLang();

  const rootRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  /* ---- UI state ----------------------------------------------------------- */
  const [durationMin, setDurationMin] = useState<number>(3);
  const [running, setRunning] = useState(false);
  const [remaining, setRemaining] = useState<number>(3 * 60); // seconds left
  const [complete, setComplete] = useState(false);
  const [immersed, setImmersed] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [phaseLabel, setPhaseLabel] = useState<Phase>("inhale");

  /* ---- refs the rAF loop reads without forcing re-render ------------------ */
  const runningRef = useRef(running);
  const remainingRef = useRef(remaining);
  const immersedRef = useRef(immersed);
  const soundOnRef = useRef(soundOn);
  const breathOpenRef = useRef(0); // current orb openness 0..1 (shared w/ audio)

  /* ---- WebAudio graph (lazy, gesture-created) ----------------------------- */
  const audioRef = useRef<{
    ctx: AudioContext;
    master: GainNode;
    breathGain: GainNode;
    oscs: OscillatorNode[];
    raf: number;
  } | null>(null);

  useEffect(() => { runningRef.current = running; }, [running]);
  useEffect(() => { remainingRef.current = remaining; }, [remaining]);
  useEffect(() => { immersedRef.current = immersed; }, [immersed]);
  useEffect(() => { soundOnRef.current = soundOn; }, [soundOn]);

  /* When the duration changes while idle, reset the clock to match. */
  useEffect(() => {
    if (!runningRef.current) {
      setRemaining(durationMin * 60);
      setComplete(false);
    }
  }, [durationMin]);

  /* ====================================================================== */
  /* CANVAS — breathing orb + reactive particles                            */
  /* ====================================================================== */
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

    let width = 0;
    let height = 0;
    let dpr = 1;
    let orbRadius = 0; // base (resting) radius of the orb, css px

    // pointer in css px, smoothed toward target
    const pointer = { tx: 0, ty: 0, x: 0, y: 0, active: false };

    let particles: Particle[] = [];

    function buildParticles(): void {
      const target = reduceMotion
        ? 0
        : Math.round(clamp((width * height) / 5600, 60, 180));
      particles = new Array(target).fill(0).map(() => {
        const pick = Math.random();
        const hue =
          pick < 0.55
            ? rgb(ION_300)
            : pick < 0.82
            ? rgb(CYAN_400)
            : rgb(PLASMA);
        const ang = Math.random() * Math.PI * 2;
        return {
          ang,
          rad: 1.15 + Math.random() * 1.7,
          spd: (Math.random() * 0.5 + 0.25) * (Math.random() < 0.5 ? 1 : -1),
          size: 0.7 + Math.random() * 1.8,
          hue,
          jitter: Math.random() * Math.PI * 2,
          x: width / 2,
          y: height / 2,
        };
      });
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
      orbRadius = clamp(Math.min(width, height) * 0.16, 54, 210);
      // center pointer if it has never moved
      if (!pointer.active) {
        pointer.tx = pointer.x = width / 2;
        pointer.ty = pointer.y = height / 2;
      }
      buildParticles();
    }

    let raf = 0;
    let startTs = 0;
    let lastTs = 0;
    // breath clock keeps advancing only while running; otherwise gently idles
    // so the orb is always alive but the timed session is honest.
    let breathClock = 0;

    function frame(ts: number): void {
      if (!startTs) startTs = ts;
      if (!lastTs) lastTs = ts;
      let dt = (ts - lastTs) / 1000;
      lastTs = ts;
      if (dt > 0.05) dt = 0.05;

      // The orb always breathes (idle preview + active session).
      breathClock += dt;
      const { phase, open } = breathState(breathClock);
      breathOpenRef.current = open;

      const cx = width / 2;
      const cy = height / 2;
      const immersedNow = immersedRef.current;

      // pointer smoothing / gentle auto-orbit on touch
      if (isTouch && !pointer.active && !reduceMotion) {
        const a = breathClock * 0.3;
        pointer.tx = cx + Math.cos(a) * orbRadius * 1.6;
        pointer.ty = cy + Math.sin(a * 0.8) * orbRadius * 1.2;
      }
      pointer.x = lerp(pointer.x, pointer.tx, reduceMotion ? 1 : 0.06);
      pointer.y = lerp(pointer.y, pointer.ty, reduceMotion ? 1 : 0.06);

      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.clearRect(0, 0, width, height);

      // In immersion the background itself pulses very slowly with the breath.
      if (immersedNow) {
        const bgA = 0.04 + open * 0.1;
        const bg = context.createRadialGradient(
          cx, cy, 0, cx, cy, Math.max(width, height) * 0.75
        );
        bg.addColorStop(0, `rgba(${rgb(ION)},${bgA})`);
        bg.addColorStop(0.5, `rgba(${rgb(PLASMA)},${bgA * 0.5})`);
        bg.addColorStop(1, "rgba(4,6,12,0)");
        context.fillStyle = VOID;
        context.fillRect(0, 0, width, height);
        context.globalCompositeOperation = "lighter";
        context.fillStyle = bg;
        context.fillRect(0, 0, width, height);
        context.globalCompositeOperation = "source-over";
      }

      // current orb radius eases between resting and fully open
      const r = orbRadius * (0.78 + open * 0.5);
      const glowPulse = 0.55 + open * 0.45;

      context.globalCompositeOperation = "lighter";

      /* ---- outer atmosphere / aura ------------------------------------- */
      const aura = context.createRadialGradient(cx, cy, r * 0.4, cx, cy, r * 3.1);
      aura.addColorStop(0, `rgba(${rgb(ION)},${0.22 * glowPulse})`);
      aura.addColorStop(0.4, `rgba(${rgb(CYAN)},${0.1 * glowPulse})`);
      aura.addColorStop(1, `rgba(${rgb(PLASMA)},0)`);
      context.fillStyle = aura;
      context.beginPath();
      context.arc(cx, cy, r * 3.1, 0, Math.PI * 2);
      context.fill();

      /* ---- breath guide rings (expand on inhale) ----------------------- */
      const rings = reduceMotion ? 1 : 3;
      for (let i = 0; i < rings; i++) {
        const rr = r * (1.25 + i * 0.45) * (0.96 + open * 0.12);
        const a = (0.16 - i * 0.045) * glowPulse;
        if (a <= 0.004) continue;
        context.beginPath();
        context.arc(cx, cy, rr, 0, Math.PI * 2);
        context.strokeStyle = `rgba(${rgb(CYAN_400)},${a})`;
        context.lineWidth = 1.1;
        context.stroke();
      }

      /* ---- reactive particles ------------------------------------------ */
      for (const p of particles) {
        if (!reduceMotion) p.ang += p.spd * dt;
        // orbital home around the orb, breathing outward on inhale
        const orbit = p.rad * r * (0.7 + open * 0.55);
        const hx = cx + Math.cos(p.ang) * orbit;
        const hy = cy + Math.sin(p.ang) * orbit * 0.92;
        // drift toward cursor (attraction grows the closer particle already is)
        const dx = pointer.x - hx;
        const dy = pointer.y - hy;
        const dist = Math.hypot(dx, dy) || 1;
        const pull = clamp(1 - dist / (orbRadius * 4.5), 0, 1) * 0.5;
        const tx = hx + dx * pull;
        const ty = hy + dy * pull;
        const k = reduceMotion ? 1 : 0.08;
        p.x = lerp(p.x, tx, k);
        p.y = lerp(p.y, ty, k);

        // twinkle pulses with the breath
        const tw = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(breathClock * 1.3 + p.jitter));
        const a = (0.28 + open * 0.42) * tw;
        const ps = p.size * (0.8 + open * 0.7);

        const g = context.createRadialGradient(p.x, p.y, 0, p.x, p.y, ps * 4);
        g.addColorStop(0, `rgba(${p.hue},${a})`);
        g.addColorStop(0.4, `rgba(${p.hue},${a * 0.5})`);
        g.addColorStop(1, `rgba(${p.hue},0)`);
        context.fillStyle = g;
        context.beginPath();
        context.arc(p.x, p.y, ps * 4, 0, Math.PI * 2);
        context.fill();
      }

      /* ---- the orb itself ---------------------------------------------- */
      const orbG = context.createRadialGradient(
        cx - r * 0.22, cy - r * 0.24, r * 0.05, cx, cy, r
      );
      orbG.addColorStop(0, `rgba(235,245,255,${0.95 * glowPulse})`);
      orbG.addColorStop(0.32, `rgba(${rgb(ION_300)},${0.85 * glowPulse})`);
      orbG.addColorStop(0.7, `rgba(${rgb(ION)},${0.55 * glowPulse})`);
      orbG.addColorStop(1, `rgba(${rgb(PLASMA)},${0.0})`);
      context.fillStyle = orbG;
      context.beginPath();
      context.arc(cx, cy, r, 0, Math.PI * 2);
      context.fill();

      // crisp luminous core
      const coreR = r * (0.36 + open * 0.12);
      const core = context.createRadialGradient(cx, cy, 0, cx, cy, coreR);
      core.addColorStop(0, `rgba(255,255,255,${0.9 * glowPulse})`);
      core.addColorStop(0.6, `rgba(${rgb(CYAN_400)},${0.5 * glowPulse})`);
      core.addColorStop(1, `rgba(${rgb(CYAN_400)},0)`);
      context.fillStyle = core;
      context.beginPath();
      context.arc(cx, cy, coreR, 0, Math.PI * 2);
      context.fill();

      // thin breathing rim
      context.beginPath();
      context.arc(cx, cy, r, 0, Math.PI * 2);
      context.strokeStyle = `rgba(${rgb(ION_400)},${0.35 + 0.35 * open})`;
      context.lineWidth = 1.2;
      context.stroke();

      context.globalCompositeOperation = "source-over";

      // surface phase label to React (throttled by value change)
      setPhaseLabel((prev) => (prev === phase ? prev : phase));

      raf = window.requestAnimationFrame(frame);
    }

    function onPointerMove(e: PointerEvent): void {
      const rect = canvas.getBoundingClientRect();
      pointer.tx = e.clientX - rect.left;
      pointer.ty = e.clientY - rect.top;
      pointer.active = true;
    }
    function onPointerLeave(): void {
      pointer.active = false;
      pointer.tx = width / 2;
      pointer.ty = height / 2;
    }
    function onResize(): void {
      resize();
    }

    resize();
    window.addEventListener("resize", onResize);
    canvas.addEventListener("pointermove", onPointerMove, { passive: true });
    canvas.addEventListener("pointerleave", onPointerLeave, { passive: true });
    raf = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerleave", onPointerLeave);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ====================================================================== */
  /* COUNTDOWN TIMER                                                        */
  /* ====================================================================== */
  useEffect(() => {
    if (!running) return;
    let last = (typeof performance !== "undefined" ? performance.now() : Date.now());
    let acc = 0;
    const id = window.setInterval(() => {
      const now = (typeof performance !== "undefined" ? performance.now() : Date.now());
      acc += (now - last) / 1000;
      last = now;
      if (acc >= 1) {
        const whole = Math.floor(acc);
        acc -= whole;
        setRemaining((prev) => {
          const next = prev - whole;
          if (next <= 0) {
            setRunning(false);
            setComplete(true);
            return 0;
          }
          return next;
        });
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [running]);

  /* ====================================================================== */
  /* WEBAUDIO — soft generated drone synced to the breath                   */
  /* ====================================================================== */
  const stopAudio = useCallback(() => {
    const a = audioRef.current;
    if (!a) return;
    audioRef.current = null;
    try {
      window.cancelAnimationFrame(a.raf);
      const now = a.ctx.currentTime;
      a.master.gain.cancelScheduledValues(now);
      a.master.gain.setValueAtTime(a.master.gain.value, now);
      a.master.gain.linearRampToValueAtTime(0, now + 0.6);
      window.setTimeout(() => {
        try {
          a.oscs.forEach((o) => {
            try { o.stop(); } catch { /* already stopped */ }
            o.disconnect();
          });
          a.breathGain.disconnect();
          a.master.disconnect();
          void a.ctx.close();
        } catch { /* noop */ }
      }, 700);
    } catch { /* noop */ }
  }, []);

  const startAudio = useCallback(() => {
    if (audioRef.current) return;
    const AC: typeof AudioContext | undefined =
      typeof window !== "undefined"
        ? window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext
        : undefined;
    if (!AC) return; // feature-detect: gracefully no-op if unavailable

    const ctx = new AC();
    void ctx.resume();

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.connect(ctx.destination);

    // a slow breath-synced gain rides on top of the master
    const breathGain = ctx.createGain();
    breathGain.gain.value = 1;
    breathGain.connect(master);

    // gentle low-pass to keep it warm
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 620;
    lp.Q.value = 0.4;
    lp.connect(breathGain);

    // a couple of detuned oscillators around a calm low frequency
    const base = 110; // A2 — soft, grounding
    const oscs: OscillatorNode[] = [];
    const specs: Array<{ f: number; type: OscillatorType; g: number }> = [
      { f: base, type: "sine", g: 0.5 },
      { f: base * 1.5, type: "sine", g: 0.22 },
      { f: base * 2.01, type: "triangle", g: 0.14 },
      { f: base / 2, type: "sine", g: 0.3 },
    ];
    specs.forEach((s, i) => {
      const osc = ctx.createOscillator();
      osc.type = s.type;
      osc.frequency.value = s.f;
      osc.detune.value = (i - 1.5) * 5; // slight chorus shimmer
      const g = ctx.createGain();
      g.gain.value = s.g;
      osc.connect(g);
      g.connect(lp);
      osc.start();
      oscs.push(osc);
    });

    // fade master in to a low, soft level
    master.gain.linearRampToValueAtTime(0.12, ctx.currentTime + 2.2);

    // breath LFO via rAF (so it tracks the exact same orb openness)
    let raf = 0;
    const tick = () => {
      const a = audioRef.current;
      if (!a) return;
      const open = breathOpenRef.current; // 0..1
      // softer on exhale, fuller on inhale — but always gentle
      const target = 0.55 + open * 0.45;
      a.breathGain.gain.setTargetAtTime(target, a.ctx.currentTime, 0.25);
      raf = window.requestAnimationFrame(tick);
      a.raf = raf;
    };

    audioRef.current = { ctx, master, breathGain, oscs, raf: 0 };
    raf = window.requestAnimationFrame(tick);
    audioRef.current.raf = raf;
  }, []);

  const toggleSound = useCallback(() => {
    setSoundOn((on) => {
      const next = !on;
      if (next) startAudio();
      else stopAudio();
      return next;
    });
  }, [startAudio, stopAudio]);

  // stop & disconnect audio on unmount
  useEffect(() => () => stopAudio(), [stopAudio]);

  /* ====================================================================== */
  /* FULLSCREEN / IMMERSION                                                 */
  /* ====================================================================== */
  useEffect(() => {
    function onFsChange(): void {
      const fsEl =
        document.fullscreenElement ||
        (document as unknown as { webkitFullscreenElement?: Element })
          .webkitFullscreenElement ||
        null;
      // If the browser exited fullscreen on its own, sync our state back —
      // but keep the CSS-overlay fallback (which has no fullscreenElement)
      // controlled purely by React.
      if (!fsEl && rootRef.current && enteredNativeRef.current) {
        enteredNativeRef.current = false;
        setImmersed(false);
      }
    }
    document.addEventListener("fullscreenchange", onFsChange);
    document.addEventListener("webkitfullscreenchange", onFsChange);
    return () => {
      document.removeEventListener("fullscreenchange", onFsChange);
      document.removeEventListener("webkitfullscreenchange", onFsChange);
    };
  }, []);

  const enteredNativeRef = useRef(false);

  const enterImmersion = useCallback(() => {
    setImmersed(true);
    const el = rootRef.current as
      | (HTMLDivElement & {
          webkitRequestFullscreen?: () => Promise<void> | void;
        })
      | null;
    if (!el) return;
    const req =
      el.requestFullscreen?.bind(el) || el.webkitRequestFullscreen?.bind(el);
    if (req) {
      try {
        const p = req();
        if (p && typeof (p as Promise<void>).then === "function") {
          (p as Promise<void>)
            .then(() => { enteredNativeRef.current = true; })
            .catch(() => { /* denied → CSS overlay fallback already active */ });
        } else {
          enteredNativeRef.current = true;
        }
      } catch {
        /* denied → CSS overlay fallback already active */
      }
    }
  }, []);

  const exitImmersion = useCallback(() => {
    setImmersed(false);
    enteredNativeRef.current = false;
    const exit =
      document.exitFullscreen?.bind(document) ||
      (document as unknown as { webkitExitFullscreen?: () => void })
        .webkitExitFullscreen;
    const fsEl =
      document.fullscreenElement ||
      (document as unknown as { webkitFullscreenElement?: Element })
        .webkitFullscreenElement;
    if (exit && fsEl) {
      try {
        const p = exit();
        if (p && typeof (p as Promise<void>).then === "function") {
          (p as Promise<void>).catch(() => { /* noop */ });
        }
      } catch { /* noop */ }
    }
  }, []);

  // ESC exits the CSS-overlay fallback (native FS already handles ESC itself).
  useEffect(() => {
    if (!immersed) return;
    function onKey(e: KeyboardEvent): void {
      if (e.key === "Escape") exitImmersion();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [immersed, exitImmersion]);

  /* ====================================================================== */
  /* SESSION CONTROLS                                                       */
  /* ====================================================================== */
  const toggleRun = useCallback(() => {
    setComplete(false);
    setRunning((r) => {
      const next = !r;
      // starting fresh from a completed/zero clock → refill
      if (next && remainingRef.current <= 0) {
        setRemaining(durationMin * 60);
      }
      return next;
    });
  }, [durationMin]);

  const resetSession = useCallback(() => {
    setRunning(false);
    setComplete(false);
    setRemaining(durationMin * 60);
  }, [durationMin]);

  const total = durationMin * 60;
  const progress = total > 0 ? clamp(1 - remaining / total, 0, 1) : 0;

  const zh = lang === "zh" ? " zh" : "";

  /* ====================================================================== */
  /* RENDER                                                                 */
  /* ====================================================================== */
  return (
    <section
      id="enter-flow"
      className="relative w-full overflow-hidden bg-void-950 py-20 sm:py-28"
    >
      {/* component-local keyframes */}
      <style>{`
        @keyframes fc-fade-in { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
        @keyframes fc-soft-pulse { 0%,100% { opacity: 0.5; } 50% { opacity: 1; } }
        @keyframes fc-breathe-dim { 0%,100% { opacity: 0.35; } 50% { opacity: 0.85; } }
        .fc-fade { animation: fc-fade-in 0.6s ease both; }
        .fc-phase { animation: fc-fade-in 0.5s ease both; }
        .fc-immersed-timer { animation: fc-breathe-dim 14s ease-in-out infinite; }
      `}</style>

      <div className="mx-auto max-w-5xl px-5">
        {/* heading */}
        <div className={`text-center ${immersed ? "opacity-0" : "opacity-100"} transition-opacity`}>
          <div className="label-mono">
            <T v={{ en: "The Chamber", zh: "心流之室" }} />
          </div>
          <h2 className={`display mt-3 text-3xl text-ghost-50 sm:text-5xl${zh}`}>
            <T v={{ en: "Enter Flow", zh: "进入心流" }} />
          </h2>
          <p className={`mx-auto mt-4 max-w-xl text-sm leading-relaxed text-ghost-300${zh}`}>
            <T
              v={{
                en: "Follow the light. Let it expand as you breathe in, hold, and release. A few quiet minutes to settle the mind and slip into flow.",
                zh: "跟随这束光。吸气时随它舒展，屏息片刻，再缓缓呼出。用几分钟安静下来，滑入心流。",
              }}
            />
          </p>
          <div className="rule-ion mx-auto mt-8 h-px w-40" />
        </div>
      </div>

      {/* ---- the chamber root (this element goes fullscreen) -------------- */}
      <div
        ref={rootRef}
        className={
          immersed
            ? "fixed inset-0 z-[60] flex flex-col items-center justify-center bg-void-950"
            : "relative mx-auto mt-12 flex max-w-3xl flex-col items-center"
        }
      >
        {/* canvas stage */}
        <div
          className={
            immersed
              ? "relative h-full w-full"
              : "relative aspect-square w-full max-w-[560px] overflow-hidden rounded-3xl border border-ion-500/15 bg-void-900/40"
          }
          style={immersed ? undefined : { boxShadow: "inset 0 1px 0 rgba(140,192,255,0.06)" }}
        >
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
            }}
          />

          {/* breath phase word — crossfades on phase change, centered over orb */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="translate-y-[-1px] text-center">
              <div
                key={phaseLabel}
                className={`fc-phase display text-lg tracking-wide text-ghost-50 sm:text-2xl${zh}`}
                style={{ textShadow: "0 0 24px rgba(59,135,255,0.65)" }}
              >
                <T v={PHASE_LABEL[phaseLabel]} />
              </div>
            </div>
          </div>

          {/* completion overlay */}
          {complete && (
            <div className="fc-fade pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 bg-void-950/40 backdrop-blur-[2px]">
              <div className={`display text-2xl text-ghost-50 sm:text-3xl${zh}`} style={{ textShadow: "0 0 30px rgba(34,211,238,0.6)" }}>
                <T v={{ en: "Session complete", zh: "完成" }} />
              </div>
              <div className={`mt-1 text-sm text-ghost-300${zh}`}>
                <T v={{ en: "Carry the stillness with you.", zh: "把这份宁静带走。" }} />
              </div>
            </div>
          )}

          {/* minimal immersion timer + exit (only while immersed) */}
          {immersed && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-5 pb-10 sm:pb-14">
              <div
                className="fc-immersed-timer mono text-2xl tracking-[0.3em] text-ghost-200 sm:text-3xl"
                style={{ textShadow: "0 0 26px rgba(59,135,255,0.45)" }}
              >
                {fmtTime(remaining)}
              </div>
              <button
                onClick={exitImmersion}
                className={`label-mono pointer-events-auto rounded-full border border-ghost-500/25 px-5 py-2 text-ghost-300 transition hover:border-cyan-400/50 hover:text-cyan-300`}
                aria-label="Exit immersion"
              >
                <T v={{ en: "Exit · Esc", zh: "退出 · Esc" }} />
              </button>
            </div>
          )}
        </div>

        {/* ---- controls (hidden during immersion) ----------------------- */}
        {!immersed && (
          <div className="mt-8 w-full max-w-[560px]">
            {/* timer + progress */}
            <div className="flex items-center justify-center gap-4">
              <div
                className="mono text-4xl tracking-[0.18em] text-ghost-50 sm:text-5xl"
                style={{ textShadow: "0 0 30px rgba(59,135,255,0.35)" }}
                aria-live="polite"
              >
                {fmtTime(remaining)}
              </div>
            </div>
            <div className="mx-auto mt-4 h-1 w-full max-w-[420px] overflow-hidden rounded-full bg-void-700">
              <div
                className="h-full rounded-full transition-[width] duration-500 ease-out"
                style={{
                  width: `${progress * 100}%`,
                  background: "linear-gradient(90deg, #3b87ff, #22d3ee, #9b5cff)",
                }}
              />
            </div>

            {/* duration picker */}
            <div className="mt-7 flex flex-col items-center gap-3">
              <div className="label-mono">
                <T v={{ en: "Duration", zh: "时长" }} />
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {DURATIONS.map((d) => {
                  const active = durationMin === d;
                  return (
                    <button
                      key={d}
                      onClick={() => { if (!running) setDurationMin(d); }}
                      disabled={running}
                      aria-pressed={active}
                      className={[
                        "mono rounded-full border px-4 py-2 text-sm transition",
                        active
                          ? "border-ion-400/60 bg-ion-500/15 text-ion-300"
                          : "border-ghost-500/20 text-ghost-300 hover:border-ion-400/40 hover:text-ion-300",
                        running ? "cursor-not-allowed opacity-40" : "",
                      ].join(" ")}
                    >
                      <span>{d}</span>
                      <span className={`ml-1 text-[0.72em] text-ghost-500${zh}`}>
                        <T v={{ en: "min", zh: "分钟" }} />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* primary controls */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <button
                onClick={toggleRun}
                className={[
                  "display rounded-full px-7 py-3 text-sm transition",
                  running
                    ? "border border-cyan-400/40 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20"
                    : "bg-gradient-to-r from-ion-500 to-cyan-500 text-void-950 hover:from-ion-400 hover:to-cyan-400",
                ].join(" ")}
                style={running ? undefined : { boxShadow: "0 0 40px -8px rgba(59,135,255,0.55)" }}
              >
                {running ? (
                  <T v={{ en: "Pause", zh: "暂停" }} />
                ) : remaining < total ? (
                  <T v={{ en: "Resume", zh: "继续" }} />
                ) : (
                  <T v={{ en: "Start", zh: "开始" }} />
                )}
              </button>

              <button
                onClick={resetSession}
                className="label-mono rounded-full border border-ghost-500/25 px-5 py-3 text-ghost-300 transition hover:border-ion-400/50 hover:text-ion-300"
              >
                <T v={{ en: "Reset", zh: "重置" }} />
              </button>

              <button
                onClick={enterImmersion}
                className="label-mono rounded-full border border-plasma-500/30 px-5 py-3 text-plasma-300 transition hover:border-plasma-500/60 hover:bg-plasma-500/10"
              >
                <T v={{ en: "Enter immersion", zh: "进入沉浸" }} />
              </button>

              <button
                onClick={toggleSound}
                aria-pressed={soundOn}
                className={[
                  "rounded-full border px-4 py-3 text-sm transition",
                  soundOn
                    ? "border-cyan-400/50 bg-cyan-500/10 text-cyan-300"
                    : "border-ghost-500/25 text-ghost-300 hover:border-cyan-400/40 hover:text-cyan-300",
                ].join(" ")}
                title="Ambient drone"
              >
                <span aria-hidden="true">{soundOn ? "🔊" : "🔈"}</span>
                <span className={`ml-2 align-middle text-xs${zh}`}>
                  <T v={soundOn ? { en: "Sound on", zh: "声音开" } : { en: "Sound off", zh: "声音关" }} />
                </span>
              </button>
            </div>

            <p className={`mt-6 text-center text-xs leading-relaxed text-ghost-500${zh}`}>
              <T
                v={{
                  en: "4s inhale · 4s hold · 6s exhale. Ambient sound is generated live and starts only on your tap.",
                  zh: "吸气 4 秒 · 屏息 4 秒 · 呼气 6 秒。环境音由程序实时生成，仅在你点击后开始。",
                }}
              />
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
