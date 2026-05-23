"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { T, useLang } from "./lang";

/* ============================================================================
   FlowVsDistraction — a draggable slider that morphs a single split-screen
   canvas between two states of attention:

     slider = 0  →  DISTRACTION  (分心): chaotic, dense, agitated. Many fast
                    jittering particles, notification chips floating up, a
                    jagged fragmented brainwave, visual noise, anxious amber/
                    rose warning tints. Low attention coherence.

     slider = 1  →  FLOW (心流): calm, sparse, ordered. Particles slow and
                    align into one coherent ion/cyan current, notifications
                    gone, a single smooth low-frequency brainwave, clarity,
                    deep calm color. High attention coherence.

   Everything blends continuously as the slider moves. Mouse + touch + keyboard
   arrows drive it (a11y). An optional, muted-by-default audio toggle plays a
   faint tone whose harshness scales with distraction and resolves to a calm
   drone toward flow. Pure React + Canvas 2D (+ lazy WebAudio). SSR-safe.
   ========================================================================== */

/* ---- palette ------------------------------------------------------------- */
const VOID = "#04060c";
const ION = "#3b87ff";
const ION_HI = "#8cc0ff";
const CYAN = "#22d3ee";
const CYAN_HI = "#5ce4f5";
const PLASMA = "#9b5cff";
const AMBER = "#f5a524";
const ROSE = "#f43f6b";

/* ---- helpers ------------------------------------------------------------- */
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const clamp = (v: number, lo: number, hi: number): number =>
  v < lo ? lo : v > hi ? hi : v;
const ease = (t: number): number => t * t * (3 - 2 * t); // smoothstep

/** "#rrggbb" -> "r,g,b" for rgba(). */
function rgb(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
}
/** Blend two "#rrggbb" hexes -> "r,g,b" for rgba(). */
function mix2(a: string, b: string, t: number): string {
  const na = parseInt(a.slice(1), 16);
  const nb = parseInt(b.slice(1), 16);
  const r = Math.round(lerp((na >> 16) & 255, (nb >> 16) & 255, t));
  const g = Math.round(lerp((na >> 8) & 255, (nb >> 8) & 255, t));
  const bl = Math.round(lerp(na & 255, nb & 255, t));
  return `${r},${g},${bl}`;
}

/* ---- entities ------------------------------------------------------------ */
interface Particle {
  // distraction "home": random scattered position (0..1 of canvas)
  hx: number;
  hy: number;
  // jitter phase + speed (used in distraction state)
  jp: number;
  js: number;
  // flow lane: which of N coherent streams it belongs to, and progress
  lane: number;
  prog: number; // 0..1 along the stream
  laneOff: number; // small lateral offset within the lane (-1..1)
  spd: number; // base flow speed
  r: number; // radius
}

interface Notif {
  x: number; // 0..1 horizontal (mostly left/distraction half)
  y: number; // current vertical, in css px (rises)
  vy: number; // rise speed (css px/s)
  msg: number; // index into NOTIFS
  born: number; // spawn time (s)
  life: number; // total lifetime (s)
  wob: number; // wobble phase
}

const NOTIFS: { en: string; zh: string; tint: string }[] = [
  { en: "🔔 new message", zh: "🔔 新消息", tint: AMBER },
  { en: "12 unread", zh: "12 条未读", tint: ROSE },
  { en: "breaking", zh: "突发", tint: ROSE },
  { en: "@you", zh: "@你", tint: ION_HI },
  { en: "like ❤", zh: "点赞 ❤", tint: ROSE },
  { en: "3 reminders", zh: "3 个提醒", tint: AMBER },
  { en: "meeting in 5m", zh: "5 分钟后开会", tint: AMBER },
  { en: "trending now", zh: "正在热议", tint: ROSE },
  { en: "+8 mentions", zh: "+8 提及", tint: ION_HI },
  { en: "battery 14%", zh: "电量 14%", tint: AMBER },
  { en: "reply needed", zh: "待回复", tint: ROSE },
  { en: "live ●", zh: "直播 ●", tint: ROSE },
];

export default function FlowVsDistraction() {
  const { lang } = useLang();
  const zh = lang === "zh";

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  // slider value lives in a ref for the rAF loop, mirrored to state for the UI.
  const valueRef = useRef(0.18);
  const [value, setValue] = useState(0.18);
  const [audioOn, setAudioOn] = useState(false);
  const audioOnRef = useRef(false);
  const draggingRef = useRef(false);
  const trackRef = useRef<HTMLDivElement | null>(null);

  // smoothed coherence for the on-screen meter (animated independently)
  const [coherence, setCoherence] = useState(Math.round(18 + 0.18 * 78));

  /* ---- WebAudio (lazy, user-gesture only) ------------------------------- */
  const audioRef = useRef<{
    ctx: AudioContext;
    osc: OscillatorNode;
    osc2: OscillatorNode;
    noise: AudioBufferSourceNode;
    noiseGain: GainNode;
    master: GainNode;
    lp: BiquadFilterNode;
  } | null>(null);

  const stopAudio = useCallback(() => {
    const a = audioRef.current;
    if (!a) return;
    try {
      a.master.gain.cancelScheduledValues(a.ctx.currentTime);
      a.master.gain.setValueAtTime(a.master.gain.value, a.ctx.currentTime);
      a.master.gain.linearRampToValueAtTime(0, a.ctx.currentTime + 0.18);
    } catch {
      /* ignore */
    }
    const ref = a;
    window.setTimeout(() => {
      try {
        ref.osc.stop();
        ref.osc2.stop();
        ref.noise.stop();
      } catch {
        /* already stopped */
      }
      try {
        ref.ctx.close();
      } catch {
        /* ignore */
      }
    }, 220);
    audioRef.current = null;
  }, []);

  const startAudio = useCallback(() => {
    if (audioRef.current) return;
    if (typeof window === "undefined") return;
    const Ctor: typeof AudioContext | undefined =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctor) return; // unsupported → silently skip
    let ctx: AudioContext;
    try {
      ctx = new Ctor();
    } catch {
      return;
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    const master = ctx.createGain();
    master.gain.value = 0; // ramp up
    master.connect(ctx.destination);

    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 900;
    lp.Q.value = 0.6;
    lp.connect(master);

    // Two slightly detuned oscillators → drone toward flow.
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = 110;
    const oscGain = ctx.createGain();
    oscGain.gain.value = 0.5;
    osc.connect(oscGain).connect(lp);

    const osc2 = ctx.createOscillator();
    osc2.type = "triangle";
    osc2.frequency.value = 110 * 1.5;
    const osc2Gain = ctx.createGain();
    osc2Gain.gain.value = 0.18;
    osc2.connect(osc2Gain).connect(lp);

    // White-noise buffer → harshness toward distraction.
    const bufLen = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufLen; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const noiseGain = ctx.createGain();
    noiseGain.gain.value = 0;
    noise.connect(noiseGain).connect(lp);

    try {
      osc.start();
      osc2.start();
      noise.start();
    } catch {
      try {
        ctx.close();
      } catch {
        /* ignore */
      }
      return;
    }

    // fade master in to a faint level
    master.gain.linearRampToValueAtTime(0.06, ctx.currentTime + 0.4);

    audioRef.current = { ctx, osc, osc2, noise, noiseGain, master, lp };
  }, []);

  const toggleAudio = useCallback(() => {
    setAudioOn((on) => {
      const next = !on;
      audioOnRef.current = next;
      if (next) startAudio();
      else stopAudio();
      return next;
    });
  }, [startAudio, stopAudio]);

  // ensure audio teardown on unmount
  useEffect(() => {
    return () => {
      stopAudio();
    };
  }, [stopAudio]);

  /* ---- slider input ----------------------------------------------------- */
  const setFromClientX = useCallback((clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const v = clamp((clientX - rect.left) / Math.max(1, rect.width), 0, 1);
    valueRef.current = v;
    setValue(v);
  }, []);

  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      draggingRef.current = true;
      (e.target as Element).setPointerCapture?.(e.pointerId);
      setFromClientX(e.clientX);
    },
    [setFromClientX]
  );
  const onPointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!draggingRef.current) return;
      setFromClientX(e.clientX);
    },
    [setFromClientX]
  );
  const onPointerUp = useCallback((e: React.PointerEvent) => {
    draggingRef.current = false;
    (e.target as Element).releasePointerCapture?.(e.pointerId);
  }, []);

  const onKeyDown = useCallback((e: React.KeyboardEvent) => {
    let step = 0;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") step = 0.05;
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") step = -0.05;
    else if (e.key === "PageUp") step = 0.2;
    else if (e.key === "PageDown") step = -0.2;
    else if (e.key === "Home") {
      e.preventDefault();
      valueRef.current = 0;
      setValue(0);
      return;
    } else if (e.key === "End") {
      e.preventDefault();
      valueRef.current = 1;
      setValue(1);
      return;
    } else return;
    e.preventDefault();
    const v = clamp(valueRef.current + step, 0, 1);
    valueRef.current = v;
    setValue(v);
  }, []);

  /* ---- canvas render loop ----------------------------------------------- */
  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const canvas: HTMLCanvasElement = cv;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;
    const c: CanvasRenderingContext2D = ctx;

    const reduceMotion =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = 0;
    let height = 0;
    let dpr = 1;

    let particles: Particle[] = [];
    let notifs: Notif[] = [];
    // smoothed coherence value for canvas (so meter & visuals share momentum)
    let smoothV = valueRef.current;
    let lastMeterPush = 0;

    /* lane geometry — coherent flow streams (computed in render, normalized) */
    const LANES = 5;

    function buildParticles(): void {
      const target = reduceMotion
        ? Math.round(clamp((width * height) / 16000, 40, 90))
        : Math.round(clamp((width * height) / 6000, 90, 280));
      particles = new Array(target).fill(0).map((): Particle => {
        return {
          hx: Math.random(),
          hy: Math.random(),
          jp: Math.random() * Math.PI * 2,
          js: 6 + Math.random() * 14,
          lane: (Math.random() * LANES) | 0,
          prog: Math.random(),
          laneOff: Math.random() * 2 - 1,
          spd: 0.05 + Math.random() * 0.07,
          r: 0.7 + Math.random() * 1.7,
        };
      });
    }

    function resize(): void {
      const parent = canvas.parentElement;
      const rw = parent ? parent.clientWidth : window.innerWidth;
      const rh = parent ? parent.clientHeight : 360;
      width = Math.max(1, rw);
      height = Math.max(1, rh);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildParticles();
    }

    /** flow stream point for a lane at progress p (0..1), in css px. */
    function lanePoint(
      lane: number,
      p: number,
      out: { x: number; y: number }
    ): void {
      const x = lerp(width * 0.04, width * 0.98, p);
      // each lane is a gentle sine, vertically spread across the canvas
      const base = ((lane + 0.5) / LANES) * height;
      const amp = height * 0.06;
      const phase = lane * 1.3;
      out.x = x;
      out.y = base + Math.sin(p * Math.PI * 2 + phase) * amp;
    }

    let raf = 0;
    let startTs = 0;
    let lastTs = 0;
    const pt = { x: 0, y: 0 };

    function spawnNotif(now: number, density: number): void {
      // cap concurrent notifications
      const cap = reduceMotion ? 6 : 14;
      if (notifs.length >= cap) return;
      // spawn probability scales with distraction
      if (Math.random() > density) return;
      notifs.push({
        // bias toward the left (distraction) but allow drift across
        x: Math.random() * 0.62 + Math.random() * 0.1,
        y: height + 10,
        vy: 26 + Math.random() * 46,
        msg: (Math.random() * NOTIFS.length) | 0,
        born: now,
        life: 2.6 + Math.random() * 2.4,
        wob: Math.random() * Math.PI * 2,
      });
    }

    function frame(ts: number): void {
      if (!startTs) startTs = ts;
      if (!lastTs) lastTs = ts;
      const t = (ts - startTs) / 1000;
      let dt = (ts - lastTs) / 1000;
      lastTs = ts;
      if (dt > 0.05) dt = 0.05;

      // ease the slider value for buttery transitions
      const target = valueRef.current;
      smoothV = lerp(smoothV, target, reduceMotion ? 1 : clamp(dt * 6, 0, 1));
      const v = ease(clamp(smoothV, 0, 1)); // 0 distraction → 1 flow
      const d = 1 - v; // distraction amount

      // push the meter value to React occasionally (avoid per-frame setState)
      if (t - lastMeterPush > 0.08) {
        lastMeterPush = t;
        const coh = Math.round(18 + v * 78); // 18% → 96%
        setCoherence((prev) => (prev !== coh ? coh : prev));
      }

      // live audio mapping
      const a = audioRef.current;
      if (a && audioOnRef.current) {
        const now = a.ctx.currentTime;
        // toward flow: low calm drone, open-ish lowpass, no noise
        // toward distraction: higher fundamental, slight detune beating, noise
        const fund = lerp(180, 96, v); // Hz
        a.osc.frequency.setTargetAtTime(fund, now, 0.08);
        a.osc2.frequency.setTargetAtTime(
          fund * lerp(2.51, 1.5, v), // dissonant ratio in distraction
          now,
          0.08
        );
        a.lp.frequency.setTargetAtTime(lerp(2600, 520, v), now, 0.1);
        a.lp.Q.setTargetAtTime(lerp(4.5, 0.5, v), now, 0.1);
        a.noiseGain.gain.setTargetAtTime(d * 0.12, now, 0.1);
        a.master.gain.setTargetAtTime(lerp(0.075, 0.05, v), now, 0.2);
      }

      /* ---- background: clarify & deepen toward flow -------------------- */
      // base void, gently darker/cleaner toward flow
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.fillStyle = VOID;
      c.fillRect(0, 0, width, height);

      // ambient wash: agitated amber/rose on the left in distraction,
      // calm ion/cyan field toward flow.
      const washA = 0.05 + d * 0.16;
      const g1 = c.createRadialGradient(
        width * lerp(0.28, 0.5, v),
        height * 0.5,
        0,
        width * lerp(0.28, 0.5, v),
        height * 0.5,
        Math.max(width, height) * lerp(0.5, 0.9, v)
      );
      const warm = mix2(ROSE, ION, v);
      g1.addColorStop(0, `rgba(${warm},${washA})`);
      g1.addColorStop(1, `rgba(${warm},0)`);
      c.fillStyle = g1;
      c.fillRect(0, 0, width, height);

      const g2 = c.createRadialGradient(
        width * 0.78,
        height * 0.42,
        0,
        width * 0.78,
        height * 0.42,
        Math.max(width, height) * 0.7
      );
      const cool = mix2(PLASMA, CYAN, v);
      g2.addColorStop(0, `rgba(${cool},${0.04 + v * 0.08})`);
      g2.addColorStop(1, `rgba(${cool},0)`);
      c.fillStyle = g2;
      c.fillRect(0, 0, width, height);

      /* ---- visual noise (only in distraction) ------------------------- */
      if (d > 0.02 && !reduceMotion) {
        const flecks = Math.round(d * 90);
        c.globalCompositeOperation = "lighter";
        for (let i = 0; i < flecks; i++) {
          const x = Math.random() * width;
          const y = Math.random() * height;
          const s = Math.random() * 1.6 + 0.3;
          c.fillStyle = `rgba(${rgb(AMBER)},${Math.random() * 0.16 * d})`;
          c.fillRect(x, y, s, s);
        }
        c.globalCompositeOperation = "source-over";
      }

      /* ---- particles: jitter (distraction) → coherent stream (flow) ---- */
      c.globalCompositeOperation = "lighter";
      const pColD = ROSE;
      for (const p of particles) {
        // distraction target: scattered home + violent jitter
        const jAmp = d * Math.min(width, height) * 0.04;
        const jx =
          p.hx * width +
          (reduceMotion ? 0 : Math.sin(t * p.js + p.jp) * jAmp) +
          (reduceMotion ? 0 : (Math.random() - 0.5) * jAmp * 0.4);
        const jy =
          p.hy * height +
          (reduceMotion ? 0 : Math.cos(t * p.js * 0.9 + p.jp) * jAmp) +
          (reduceMotion ? 0 : (Math.random() - 0.5) * jAmp * 0.4);

        // flow target: advance along a coherent lane
        if (!reduceMotion) {
          p.prog += p.spd * dt * lerp(0.3, 1, v);
          if (p.prog > 1) p.prog -= 1;
        }
        lanePoint(p.lane, p.prog, pt);
        const fy = pt.y + p.laneOff * height * 0.018 * lerp(2.4, 1, v);
        const fx = pt.x;

        // blend distraction position → flow position
        const x = lerp(jx, fx, v);
        const y = lerp(jy, fy, v);

        // color: rose/amber agitated → ion/cyan coherent
        const hue =
          v < 0.5 ? mix2(pColD, ION, v * 2) : mix2(ION, CYAN_HI, (v - 0.5) * 2);
        const alpha = lerp(0.5, 0.85, v);
        const rad = p.r * lerp(1, 1.25, v);

        const grd = c.createRadialGradient(x, y, 0, x, y, rad * 3.4);
        grd.addColorStop(0, `rgba(${hue},${alpha})`);
        grd.addColorStop(0.4, `rgba(${hue},${alpha * 0.45})`);
        grd.addColorStop(1, `rgba(${hue},0)`);
        c.fillStyle = grd;
        c.beginPath();
        c.arc(x, y, rad * 3.4, 0, Math.PI * 2);
        c.fill();

        c.fillStyle = `rgba(${hue},${alpha})`;
        c.beginPath();
        c.arc(x, y, rad * 0.7, 0, Math.PI * 2);
        c.fill();
      }
      c.globalCompositeOperation = "source-over";

      /* ---- brainwave: jagged fragments (distraction) → smooth (flow) --- */
      const waveY = height * 0.5;
      const drawWave = (
        color: string,
        amp: number,
        freq: number,
        rough: number,
        lw: number,
        glow: number,
        opacity: number
      ): void => {
        c.beginPath();
        const seg = reduceMotion ? 4 : 2;
        for (let sx = 0; sx <= width; sx += seg) {
          const u = sx / width;
          // smooth base wave
          let yy =
            Math.sin(u * Math.PI * 2 * freq + t * lerp(5.5, 1.1, v)) * amp;
          // layered roughness for distraction
          if (rough > 0) {
            yy +=
              Math.sin(u * Math.PI * 2 * (freq * 5.3) + t * 9) * amp * 0.5 * rough;
            yy +=
              (Math.sin(u * 920.0 + t * 30) +
                Math.sin(u * 1730.0 + t * 41)) *
              amp *
              0.32 *
              rough;
          }
          const py = waveY + yy;
          if (sx === 0) c.moveTo(sx, py);
          else c.lineTo(sx, py);
        }
        c.strokeStyle = `rgba(${color},${opacity})`;
        c.lineWidth = lw;
        c.lineJoin = "round";
        c.shadowColor = `rgba(${color},${glow})`;
        c.shadowBlur = glow * 22;
        c.stroke();
        c.shadowBlur = 0;
      };

      // distraction wave (fades out as v→1)
      if (d > 0.02) {
        drawWave(
          mix2(ROSE, AMBER, 0.4),
          height * (0.05 + d * 0.07),
          7 + d * 6,
          d,
          1.4,
          0.3 * d,
          0.55 * d
        );
      }
      // flow wave (fades in, smooth + slow + low frequency)
      if (v > 0.02) {
        drawWave(
          mix2(ION, CYAN, 0.5),
          height * (0.05 + v * 0.05),
          lerp(7, 1.6, v),
          0,
          lerp(1.4, 2.4, v),
          0.5 * v,
          0.7 * v
        );
      }

      /* ---- notifications: dense (distraction) → none (flow) ----------- */
      if (!reduceMotion) {
        // spawn rate scales hard with distraction
        const density = d * d * 0.5;
        if (Math.random() < density * 0.9) spawnNotif(t, 1);
      }
      const fontPx = Math.max(11, Math.min(15, width / 64));
      for (let i = notifs.length - 1; i >= 0; i--) {
        const nf = notifs[i];
        const age = t - nf.born;
        if (age > nf.life || nf.y < -40) {
          notifs.splice(i, 1);
          continue;
        }
        if (!reduceMotion) nf.y -= nf.vy * dt;
        // global notification opacity fades with flow → chips vanish near flow
        const lifeFade =
          age < 0.4
            ? age / 0.4
            : age > nf.life - 0.6
            ? Math.max(0, (nf.life - age) / 0.6)
            : 1;
        const op = lifeFade * clamp(d * 1.4, 0, 1);
        if (op <= 0.02) continue;

        const def = NOTIFS[nf.msg];
        const label = zh ? def.zh : def.en;
        const wob = reduceMotion ? 0 : Math.sin(t * 2 + nf.wob) * 6 * d;
        const x = nf.x * width + wob;
        const y = nf.y;

        c.font = `${zh ? 500 : 600} ${fontPx}px ${
          zh
            ? '"Noto Sans SC", sans-serif'
            : '"JetBrains Mono", ui-monospace, monospace'
        }`;
        const tw = c.measureText(label).width;
        const padX = 10;
        const padY = 6;
        const chipW = tw + padX * 2;
        const chipH = fontPx + padY * 2;

        // chip background
        c.fillStyle = `rgba(10,14,22,${0.78 * op})`;
        roundRect(c, x, y, chipW, chipH, 7);
        c.fill();
        // tinted border
        c.strokeStyle = `rgba(${rgb(def.tint)},${0.85 * op})`;
        c.lineWidth = 1;
        roundRect(c, x, y, chipW, chipH, 7);
        c.stroke();
        // pulsing dot
        const dot = 3 + Math.sin(t * 6 + nf.wob) * 1.2 * d;
        c.fillStyle = `rgba(${rgb(def.tint)},${op})`;
        c.beginPath();
        c.arc(x + 1.5, y - 1.5, Math.max(2, dot), 0, Math.PI * 2);
        c.fill();
        // label
        c.fillStyle = `rgba(${rgb(ION_HI)},${op})`;
        c.textBaseline = "middle";
        c.fillText(label, x + padX, y + chipH / 2 + 0.5);
      }
      // if we've reached flow, drain any stragglers fast
      if (v > 0.92 && notifs.length) notifs = [];

      /* ---- center divider seam (subtle, shifts toward flow) ----------- */
      const seamX = lerp(width * 0.5, width * 0.5, 1); // centered
      const seamG = c.createLinearGradient(0, 0, 0, height);
      seamG.addColorStop(0, "rgba(140,192,255,0)");
      seamG.addColorStop(0.5, `rgba(140,192,255,${0.06 + v * 0.05})`);
      seamG.addColorStop(1, "rgba(140,192,255,0)");
      c.fillStyle = seamG;
      c.fillRect(seamX - 0.5, 0, 1, height);

      /* ---- edge vignette for legibility ------------------------------- */
      const vg = c.createLinearGradient(0, 0, 0, height);
      vg.addColorStop(0, "rgba(4,6,12,0.45)");
      vg.addColorStop(0.35, "rgba(4,6,12,0)");
      vg.addColorStop(0.65, "rgba(4,6,12,0)");
      vg.addColorStop(1, "rgba(4,6,12,0.55)");
      c.fillStyle = vg;
      c.fillRect(0, 0, width, height);

      raf = window.requestAnimationFrame(frame);
    }

    function roundRect(
      ctx2: CanvasRenderingContext2D,
      x: number,
      y: number,
      w: number,
      h: number,
      r: number
    ): void {
      const rr = Math.min(r, w / 2, h / 2);
      ctx2.beginPath();
      ctx2.moveTo(x + rr, y);
      ctx2.arcTo(x + w, y, x + w, y + h, rr);
      ctx2.arcTo(x + w, y + h, x, y + h, rr);
      ctx2.arcTo(x, y + h, x, y, rr);
      ctx2.arcTo(x, y, x + w, y, rr);
      ctx2.closePath();
    }

    function onResize(): void {
      resize();
    }

    resize();
    window.addEventListener("resize", onResize);
    raf = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
    };
    // zh is intentionally a dependency so notification labels follow language
  }, [zh]);

  const pct = Math.round(value * 100);

  return (
    <section className="relative w-full">
      {/* heading row */}
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="label-mono mb-2">
            <T v={{ en: "Attention · interactive", zh: "注意力 · 可交互" }} />
          </div>
          <h2 className="display text-2xl text-ghost-100 sm:text-3xl">
            <T
              v={{
                en: "Distraction vs. Flow",
                zh: "分心 与 心流",
              }}
            />
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-ghost-300">
            <T
              v={{
                en: "Drag the slider. Watch attention collapse into noise — or resolve into one coherent current.",
                zh: "拖动滑块。看注意力如何崩解为噪音——或汇聚成一道连贯的水流。",
              }}
              className={zh ? "zh" : ""}
            />
          </p>
        </div>

        {/* audio toggle */}
        <button
          type="button"
          onClick={toggleAudio}
          aria-pressed={audioOn}
          className={`label-mono group inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 transition ${
            audioOn
              ? "border-cyan-400/50 bg-cyan-500/10 text-cyan-300"
              : "border-ghost-500/25 text-ghost-500 hover:border-ion-400/40 hover:text-ion-400"
          }`}
        >
          <span aria-hidden="true">{audioOn ? "🔊" : "🔈"}</span>
          <span>
            {audioOn ? (
              <T v={{ en: "sound on", zh: "声音 开" }} />
            ) : (
              <T v={{ en: "sound off", zh: "声音 关" }} />
            )}
          </span>
        </button>
      </div>

      {/* canvas stage */}
      <div className="holo relative w-full overflow-hidden rounded-2xl">
        <div className="relative h-[300px] w-full sm:h-[360px] md:h-[420px]">
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="absolute inset-0 block h-full w-full"
          />

          {/* corner labels — both states named, lit by proximity to the value */}
          <div
            className="pointer-events-none absolute left-4 top-4 select-none"
            style={{ opacity: 0.35 + (1 - value) * 0.6 }}
          >
            <div
              className="display text-sm tracking-tight"
              style={{ color: ROSE }}
            >
              <T v={{ en: "DISTRACTION", zh: "分心" }} className={zh ? "zh" : ""} />
            </div>
            <div className="label-mono mt-0.5" style={{ color: "rgba(245,165,36,0.8)" }}>
              <T v={{ en: "fragmented", zh: "支离破碎" }} className={zh ? "zh" : ""} />
            </div>
          </div>

          <div
            className="pointer-events-none absolute right-4 top-4 select-none text-right"
            style={{ opacity: 0.35 + value * 0.6 }}
          >
            <div className="display text-sm tracking-tight cyan-text">
              <T v={{ en: "FLOW · 心流", zh: "心流 · FLOW" }} className={zh ? "zh" : ""} />
            </div>
            <div className="label-mono mt-0.5">
              <T v={{ en: "coherent", zh: "全神贯注" }} className={zh ? "zh" : ""} />
            </div>
          </div>

          {/* coherence meter (bottom-left) */}
          <div className="pointer-events-none absolute bottom-4 left-4 select-none">
            <div className="label-mono mb-1 text-ghost-500">
              <T v={{ en: "attention coherence", zh: "注意力一致性" }} className={zh ? "zh" : ""} />
            </div>
            <div className="flex items-baseline gap-2">
              <span
                className="mono text-2xl font-bold tabular-nums"
                style={{
                  color: `rgb(${mix2(ROSE, CYAN_HI, value)})`,
                  textShadow: `0 0 22px rgba(${mix2(ROSE, CYAN, value)},0.6)`,
                }}
              >
                {coherence}%
              </span>
            </div>
            {/* meter bar */}
            <div className="mt-1.5 h-1.5 w-40 overflow-hidden rounded-full bg-void-900/80 ring-1 ring-ghost-500/15">
              <div
                className="h-full rounded-full transition-[width] duration-150 ease-out"
                style={{
                  width: `${coherence}%`,
                  background: `linear-gradient(90deg, rgba(${rgb(ROSE)},0.9), rgba(${rgb(
                    ION
                  )},0.9), rgba(${rgb(CYAN)},0.95))`,
                }}
              />
            </div>
          </div>

          {/* state caption (bottom-right) */}
          <div className="pointer-events-none absolute bottom-4 right-4 max-w-[44%] select-none text-right">
            <p
              className="text-[0.78rem] leading-snug text-ghost-200 transition-opacity duration-300"
              style={{ opacity: value > 0.55 ? 0.92 : 0 }}
            >
              <T
                v={{
                  en: "One stream. Slow waves. Nothing pulling.",
                  zh: "一道水流。缓慢的脑波。无物拉扯。",
                }}
                className={zh ? "zh" : ""}
              />
            </p>
            <p
              className="text-[0.78rem] leading-snug transition-opacity duration-300"
              style={{ color: "rgba(244,63,107,0.92)", opacity: value < 0.45 ? 0.92 : 0 }}
            >
              <T
                v={{
                  en: "Twelve fires. None of them yours.",
                  zh: "十二处火。没有一处是你点的。",
                }}
                className={zh ? "zh" : ""}
              />
            </p>
          </div>
        </div>

        {/* ---- the slider control ---- */}
        <div className="border-t border-ghost-500/10 bg-void-900/40 px-4 py-4 sm:px-6">
          <div className="mb-2 flex items-center justify-between text-[0.7rem]">
            <span className="label-mono" style={{ color: "rgba(244,63,107,0.85)" }}>
              <T v={{ en: "0 · noise", zh: "0 · 噪音" }} className={zh ? "zh" : ""} />
            </span>
            <span className="label-mono text-ghost-500">
              <T v={{ en: "drag · arrows · touch", zh: "拖动 · 方向键 · 触摸" }} className={zh ? "zh" : ""} />
            </span>
            <span className="label-mono cyan-text">
              <T v={{ en: "flow · 1", zh: "心流 · 1" }} className={zh ? "zh" : ""} />
            </span>
          </div>

          <div
            ref={trackRef}
            role="slider"
            tabIndex={0}
            aria-label={
              zh
                ? "注意力状态：从分心到心流"
                : "Attention state: from distraction to flow"
            }
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct}
            aria-valuetext={
              zh ? `心流 ${pct}%，一致性 ${coherence}%` : `flow ${pct}%, coherence ${coherence}%`
            }
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onKeyDown={onKeyDown}
            className="fvd-track relative h-9 w-full cursor-pointer touch-none select-none rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ion-400/70"
            style={{ touchAction: "none" }}
          >
            {/* track groove */}
            <div className="pointer-events-none absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 overflow-hidden rounded-full bg-void-950 ring-1 ring-ghost-500/15">
              <div
                className="h-full"
                style={{
                  background:
                    "linear-gradient(90deg, rgba(244,63,107,0.55), rgba(245,165,36,0.4) 26%, rgba(59,135,255,0.55) 64%, rgba(34,211,238,0.7))",
                }}
              />
            </div>
            {/* filled portion glow */}
            <div
              className="pointer-events-none absolute top-1/2 left-0 h-2 -translate-y-1/2 rounded-full"
              style={{
                width: `${pct}%`,
                boxShadow: `0 0 18px rgba(${mix2(ROSE, CYAN, value)},0.5)`,
              }}
            />
            {/* thumb */}
            <div
              className="fvd-thumb pointer-events-none absolute top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border"
              style={{
                left: `${pct}%`,
                background: `radial-gradient(circle at 35% 30%, #ffffff, rgb(${mix2(
                  ROSE,
                  CYAN_HI,
                  value
                )}))`,
                borderColor: `rgba(${mix2(ROSE, CYAN, value)},0.9)`,
                boxShadow: `0 0 0 4px rgba(${mix2(
                  ROSE,
                  CYAN,
                  value
                )},0.18), 0 0 22px rgba(${mix2(ROSE, CYAN, value)},0.65)`,
              }}
            />
          </div>
        </div>
      </div>

      <div className="rule-ion mt-6 h-px w-full" />

      {/* component-local keyframes */}
      <style>{`
        @keyframes fvd-pulse {
          0%, 100% { transform: translate(-50%, -50%) scale(1); }
          50% { transform: translate(-50%, -50%) scale(1.06); }
        }
        .fvd-thumb { animation: fvd-pulse 3.2s ease-in-out infinite; will-change: transform; }
        .fvd-track:active { cursor: grabbing; }
        @media (prefers-reduced-motion: reduce) {
          .fvd-thumb { animation: none; }
        }
      `}</style>
    </section>
  );
}
