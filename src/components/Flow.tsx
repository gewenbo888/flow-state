"use client";

import { ReactNode, useEffect, useRef, useState } from "react";
import { LangProvider, LangToggle, T, useLang } from "./lang";
import { SECTIONS, THIEVES, QUESTIONS, TICKER } from "./content";
import FlowField from "./FlowField";
import FlowChannel from "./FlowChannel";
import BrainwaveSim from "./BrainwaveSim";
import TimeDistortion from "./TimeDistortion";
import GreatMinds from "./GreatMinds";
import FlowVsDistraction from "./FlowVsDistraction";
import EntropyBridge from "./EntropyBridge";
import FlowAndAI from "./FlowAndAI";
import FlowRadar from "./FlowRadar";
import FocusChamber from "./FocusChamber";

/* visual for each section id */
const VIS: Record<string, ReactNode> = {
  what: <FlowChannel />,
  neuro: <BrainwaveSim />,
  time: <TimeDistortion />,
  ego: <EgoDissolve />,
  minds: <GreatMinds />,
  distraction: (
    <div className="space-y-12">
      <FlowVsDistraction />
      <ThievesGrid />
    </div>
  ),
  entropy: <EntropyBridge />,
  ai: (
    <div className="space-y-12">
      <FlowAndAI />
      <QuestionsGrid />
    </div>
  ),
  enter: <FocusChamber />,
};

const NAV: { id: string; en: string; zh: string }[] = [
  { id: "what", en: "What", zh: "何为" },
  { id: "neuro", en: "Brain", zh: "大脑" },
  { id: "time", en: "Time", zh: "时间" },
  { id: "minds", en: "Minds", zh: "心智" },
  { id: "distraction", en: "Distraction", zh: "涣散" },
  { id: "ai", en: "AI", zh: "AI" },
  { id: "enter", en: "Enter", zh: "进入" },
];

function Logo() {
  return (
    <svg viewBox="0 0 32 32" className="h-8 w-8 breathe" aria-hidden>
      <defs>
        <linearGradient id="lg" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#22d3ee" /><stop offset="0.55" stopColor="#3b87ff" /><stop offset="1" stopColor="#9b5cff" />
        </linearGradient>
      </defs>
      <g fill="none" stroke="url(#lg)" strokeWidth="2.1" strokeLinecap="round">
        <path d="M6 11 C 12 6, 20 16, 26 11" /><path d="M6 16 C 12 11, 20 21, 26 16" /><path d="M6 21 C 12 16, 20 26, 26 21" />
      </g>
      <circle cx="16" cy="16" r="1.9" fill="#e4ecfb" />
    </svg>
  );
}

function Header() {
  return (
    <header className="fixed left-0 right-0 top-0 z-50 flex items-center justify-between border-b border-ion-500/12 bg-void-950/70 px-5 py-3 backdrop-blur-md md:px-9">
      <a href="#top" className="flex items-center gap-3">
        <Logo />
        <div className="leading-tight">
          <div className="display text-base text-ghost-50">FLOW</div>
          <div className="zh text-[0.6rem] text-ghost-500">心流</div>
        </div>
      </a>
      <nav className="hidden gap-5 font-mono text-[0.58rem] uppercase tracking-[0.18em] text-ghost-500 lg:flex">
        {NAV.map((s) => (
          <a key={s.id} href={`#${s.id}`} className="transition hover:text-cyan-300">
            <T v={{ en: s.en, zh: s.zh }} />
          </a>
        ))}
      </nav>
      <div className="flex items-center gap-3">
        <LangToggle />
        <a href="https://psyverse.fun" className="hidden font-mono text-[0.58rem] uppercase tracking-[0.18em] text-cyan-400 transition hover:text-ion-300 sm:block">← Psyverse</a>
      </div>
    </header>
  );
}

function Hero() {
  const word = "FLOW";
  return (
    <section id="top" className="relative flex min-h-[100svh] items-center overflow-hidden">
      <div className="absolute inset-0 z-0"><FlowField /></div>
      <div className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-b from-void-950/40 via-transparent to-void-950" />
      <div className="relative z-20 mx-auto w-full max-w-6xl px-6 md:px-12">
        <div className="label-mono rise-in">Psyverse · 心流 · a digital temple of flow</div>
        <div className="mt-3 font-mono text-[0.6rem] uppercase tracking-[0.3em] text-ghost-500 rise-in">
          EN · 中文 · the state where action and awareness become one
        </div>
        <h1 className="display mt-6 select-none text-[22vw] leading-[0.82] text-ghost-50 sm:text-8xl md:text-[10rem]">
          {word.split("").map((c, i) => (
            <span key={i} className="glyph-in ion-text" style={{ animationDelay: `${0.15 + i * 0.13}s` }}>{c}</span>
          ))}
        </h1>
        <h2 className="zh mt-2 text-4xl text-ghost-100 md:text-6xl rise-in" style={{ animationDelay: "0.8s" }}>心流</h2>

        <p className="mt-9 max-w-2xl text-lg leading-relaxed text-ghost-100 md:text-2xl rise-in" style={{ animationDelay: "1s" }}>
          <T v={{
            en: "When action and awareness become one.",
            zh: "当行动与意识融为一体。",
          }} />
        </p>

        <div className="mt-9 max-w-2xl holo rounded-xl p-6 rise-in" style={{ animationDelay: "1.2s" }}>
          <div className="label-mono">Central thesis · 核心论点</div>
          <p className="mt-3 text-xl leading-relaxed text-ghost-50 md:text-2xl">
            <T v={{
              en: "Flow is not productivity. Flow is transcendence — the disappearance of the ego, the union of mind and reality, humanity briefly touching infinity.",
              zh: "心流并非效率。心流是超越——是自我的消失，是心智与实在的合一，是人类短暂地，触碰无限。",
            }} />
          </p>
        </div>

        <div className="mt-10 flex flex-wrap gap-x-8 gap-y-2 font-mono text-[0.62rem] uppercase tracking-[0.2em] text-ghost-500 rise-in" style={{ animationDelay: "1.4s" }}>
          <span><T v={{ en: "9 movements · 九重", zh: "九重 · 9 movements" }} /></span>
          <span><T v={{ en: "live breathing chamber", zh: "实时呼吸密室" }} /></span>
          <span><T v={{ en: "neuroscience · time · ego · entropy · ai", zh: "神经 · 时间 · 自我 · 熵 · 人工智能" }} /></span>
        </div>

        <a href="#what" className="mt-12 inline-flex items-center gap-2 font-mono text-[0.6rem] uppercase tracking-[0.3em] text-cyan-300 rise-in" style={{ animationDelay: "1.6s" }} aria-label="Descend">
          <T v={{ en: "Descend", zh: "下沉" }} />
          <span className="drift inline-block">↓</span>
        </a>
      </div>
    </section>
  );
}

function SectionBlock({ s, vis }: { s: (typeof SECTIONS)[number]; vis?: ReactNode }) {
  return (
    <section id={s.id} className="reveal relative border-t border-ion-500/10 px-6 py-24 md:px-12">
      <div className="mx-auto max-w-6xl">
        <div className="flex items-baseline gap-4">
          <span className="display text-5xl text-ion-500/25 md:text-6xl">{s.num}</span>
          <div>
            <h2 className="display text-3xl text-ghost-50 md:text-5xl"><T v={s.title} /></h2>
            <h3 className="mt-1 text-base text-cyan-400 md:text-lg"><T v={s.sub} /></h3>
          </div>
        </div>
        <div className="mt-5 h-px rule-ion opacity-50" />
        <p className="mt-8 max-w-3xl text-lg leading-relaxed text-ghost-200"><T v={s.body} /></p>
        {vis && <div className="mt-12">{vis}</div>}
      </div>
    </section>
  );
}

/* ---- inline: section 04 — the collapse of the self ---- */
function EgoDissolve() {
  const { lang } = useLang();
  const dots = 90;
  return (
    <div className="holo relative overflow-hidden rounded-2xl p-8 md:p-12">
      <div className="grid grid-cols-1 items-center gap-10 md:grid-cols-2">
        <div className="relative mx-auto h-72 w-full max-w-sm">
          <svg viewBox="0 0 200 280" className="h-full w-full">
            <defs>
              <radialGradient id="ed-aura" cx="50%" cy="40%" r="60%">
                <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
              </radialGradient>
            </defs>
            <ellipse cx="100" cy="130" rx="92" ry="120" fill="url(#ed-aura)" className="pulse" />
            {/* figure as dots that drift outward (boundary thinning) */}
            {Array.from({ length: dots }).map((_, i) => {
              const t = i / dots;
              const a = t * Math.PI * 2 * 7;
              const bodyX = 100 + Math.sin(a) * (18 + 16 * Math.sin(t * Math.PI));
              const bodyY = 40 + t * 200;
              const dur = 6 + (i % 5);
              const delay = (i % 11) * 0.4;
              return (
                <circle key={i} r={1.6} cx={bodyX} cy={bodyY}
                  fill={i % 3 === 0 ? "#5ce4f5" : i % 3 === 1 ? "#8cc0ff" : "#d4bcff"}
                  style={{ animation: `ed-scatter ${dur}s ease-in-out ${delay}s infinite` }} />
              );
            })}
            {/* head */}
            <circle cx="100" cy="46" r="15" fill="none" stroke="#8cc0ff" strokeWidth="1" opacity="0.5" className="pulse" />
          </svg>
        </div>
        <div>
          <div className="label-mono">Default-mode network · 默认模式网络</div>
          <p className={`mt-3 text-lg leading-relaxed text-ghost-200 ${lang === "zh" ? "zh" : ""}`}>
            <T v={{
              en: "The brain's self-referential circuitry — the machinery of 'me' — runs constantly in ordinary waking life. In flow it goes quiet. The boundary between self and world becomes porous, then disappears. What is left is the act, performing itself.",
              zh: "大脑那套自我指涉的回路——「我」的机器——在寻常的清醒生活中不停运转。在心流之中，它归于沉默。自我与世界之间的边界变得多孔，继而消失。所剩下的，是行动，在自行上演。",
            }} />
          </p>
          <blockquote className={`mt-6 border-l-2 border-cyan-500/40 pl-4 text-xl italic text-ghost-50 ${lang === "zh" ? "zh" : ""}`}>
            <T v={{ en: "“The dancer becomes the dance.”", zh: "「舞者，成为了舞蹈。」" }} />
          </blockquote>
        </div>
      </div>
      <style>{`@keyframes ed-scatter { 0%,100% { opacity: 0.85; } 50% { opacity: 0.12; transform: translate(var(--dx,0), 0); } }`}</style>
    </div>
  );
}

/* ---- inline: thieves of attention grid (section 06) ---- */
function ThiefGlyph({ k }: { k: string }) {
  const paths: Record<string, ReactNode> = {
    bell: <><path d="M6 16h12M8 16V11a4 4 0 0 1 8 0v5M11 19a1.5 1.5 0 0 0 2 0" /></>,
    split: <><path d="M12 4v6M12 10 7 18M12 10l5 8" /><circle cx="12" cy="4" r="1.4" /></>,
    fog: <><path d="M5 10h14M4 14h16M6 18h12" /></>,
    scale: <><path d="M12 4v16M5 8h14M5 8l-2 5h4zM19 8l-2 5h4z" /></>,
    eye: <><path d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6z" /><circle cx="12" cy="12" r="2.4" /></>,
    drain: <><path d="M5 6h14M7 6l1.5 9a2 2 0 0 0 2 1.7h3a2 2 0 0 0 2-1.7L17 6M12 17v3" /></>,
  };
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      {paths[k]}
    </svg>
  );
}

function ThievesGrid() {
  const { lang } = useLang();
  return (
    <div>
      <div className="label-mono mb-5">Why we lose flow · 我们为何失去心流</div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {THIEVES.map((th, i) => (
          <div key={i} className="holo rounded-xl p-5">
            <div className="text-cyan-400/80"><ThiefGlyph k={th.icon} /></div>
            <div className={`mt-3 text-lg text-ghost-50 ${lang === "zh" ? "zh" : "display"}`}><T v={th.name} /></div>
            <p className="mt-1.5 text-sm leading-relaxed text-ghost-300"><T v={th.desc} /></p>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---- inline: open questions grid (section 08) ---- */
function QuestionsGrid() {
  const { lang } = useLang();
  return (
    <div>
      <div className="label-mono mb-5">Open questions · 悬而未决</div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {QUESTIONS.map((q, i) => (
          <div key={i} className="holo flex gap-4 rounded-xl p-5">
            <span className="mono shrink-0 text-2xl text-plasma-400/60">{String(i + 1).padStart(2, "0")}</span>
            <div>
              <div className={`text-base leading-snug text-ghost-50 ${lang === "zh" ? "zh" : "display"}`}><T v={q.q} /></div>
              <p className="mt-2 font-mono text-[0.68rem] leading-relaxed text-cyan-400/80"><T v={q.lens} /></p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---- floating language toggle + ambient audio ---- */
function FloatingControls() {
  return (
    <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2">
      <AmbientAudio />
      <div className="rounded-full bg-void-900/80 p-1 shadow-glow backdrop-blur-md">
        <LangToggle />
      </div>
    </div>
  );
}

function AmbientAudio() {
  const { lang } = useLang();
  const [on, setOn] = useState(false);
  const ref = useRef<{ ctx: AudioContext; master: GainNode; filter: BiquadFilterNode; oscs: OscillatorNode[] } | null>(null);

  useEffect(() => {
    if (!on) return;
    const AC = (window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext);
    if (!AC) return;
    const ctx = new AC();
    const master = ctx.createGain();
    master.gain.value = 0;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 600;
    filter.connect(master);
    master.connect(ctx.destination);
    const freqs = [55, 82.4, 110, 164.8];
    const oscs = freqs.map((f, i) => {
      const o = ctx.createOscillator();
      o.type = i % 2 === 0 ? "sine" : "triangle";
      o.frequency.value = f;
      o.detune.value = (i - 1.5) * 4;
      const g = ctx.createGain();
      g.gain.value = 0.18 / freqs.length;
      o.connect(g); g.connect(filter); o.start();
      return o;
    });
    master.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 3);
    ref.current = { ctx, master, filter, oscs };

    let raf = 0;
    const tick = () => {
      const depth = Math.min(1, window.scrollY / Math.max(1, document.body.scrollHeight - window.innerHeight));
      // descend deeper → darker, lower drone
      filter.frequency.value = 300 + (1 - depth) * 1400;
      master.gain.value = 0.35 + depth * 0.3;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      try {
        master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.4);
        oscs.forEach((o) => o.stop(ctx.currentTime + 0.5));
        setTimeout(() => ctx.close(), 700);
      } catch { /* noop */ }
      ref.current = null;
    };
  }, [on]);

  return (
    <button
      onClick={() => setOn((v) => !v)}
      aria-pressed={on}
      title={lang === "zh" ? "环境音" : "Ambient sound"}
      className={`flex h-9 items-center gap-2 rounded-full border px-3 font-mono text-[0.6rem] uppercase tracking-wider backdrop-blur-md transition ${on ? "border-cyan-400/50 bg-cyan-500/15 text-cyan-300" : "border-ion-500/25 bg-void-900/80 text-ghost-500 hover:text-cyan-300"}`}
    >
      <span className={`inline-block h-1.5 w-1.5 rounded-full ${on ? "bg-cyan-300 pulse" : "bg-ghost-700"}`} />
      {on ? <T v={{ en: "sound", zh: "声" }} /> : <T v={{ en: "muted", zh: "静" }} />}
    </button>
  );
}

function Body() {
  const { lang } = useLang();
  const rootRef = useRef<HTMLElement>(null);

  // scroll-reveal
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>(".reveal"));
    if (!("IntersectionObserver" in window)) {
      els.forEach((e) => e.classList.add("shown"));
      return;
    }
    const io = new IntersectionObserver(
      (ents) => ents.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("shown"); io.unobserve(e.target); } }),
      { threshold: 0.12 }
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, []);

  return (
    <main ref={rootRef} className="relative bg-void-950 text-ghost-100">
      <Header />
      <Hero />

      <div className="grid-bg overflow-hidden border-y border-ion-500/12 bg-void-900/60 py-2.5">
        <div className="ticker inline-block whitespace-nowrap font-mono text-[0.65rem] uppercase tracking-[0.3em] text-cyan-400/70">
          {(lang === "zh" ? TICKER.zh : TICKER.en).repeat(3)}
        </div>
      </div>

      {SECTIONS.map((s) => (
        s.id === "enter" ? null : <SectionBlock key={s.id} s={s} vis={VIS[s.id]} />
      ))}

      {/* Meta-model — the synthesis */}
      <section className="reveal relative border-t border-ion-500/10 px-6 py-24 md:px-12">
        <div className="mx-auto max-w-6xl">
          <div className="label-mono">Meta-model · 元模型</div>
          <h2 className="display mt-3 text-3xl text-ghost-50 md:text-5xl">
            <T v={{ en: "The eight conditions of flow", zh: "心流的八个条件" }} />
          </h2>
          <p className="mt-6 max-w-3xl text-lg leading-relaxed text-ghost-200">
            <T v={{
              en: "Flow is not luck. It assembles from eight conditions, and the more of them are present, the wider the channel opens. Rate any activity below and watch the shape of your attention take form.",
              zh: "心流不是运气。它由八个条件组装而成——其中具备得越多，那条水道便开得越宽。在下方为任意一项活动打分，看你注意力的形状，如何成形。",
            }} />
          </p>
          <div className="mt-12"><FlowRadar /></div>
        </div>
      </section>

      {/* Enter Flow — the chamber */}
      {(() => {
        const s = SECTIONS.find((x) => x.id === "enter")!;
        return <SectionBlock s={s} vis={VIS.enter} />;
      })()}

      {/* Closing — the dissolution */}
      <section className="reveal relative overflow-hidden border-t border-ion-500/10 px-6 py-36 md:px-12">
        <div className="aurora pointer-events-none absolute left-1/2 top-1/2 -z-0 h-[60vh] w-[60vh] -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{ background: "radial-gradient(circle, rgba(34,211,238,0.18), rgba(155,92,255,0.10) 45%, transparent 70%)" }} />
        <div className="relative z-10 mx-auto max-w-4xl text-center">
          <p className="label-mono">The ending · 终</p>
          <h2 className="display mt-6 text-5xl leading-tight text-ghost-50 md:text-7xl breathe">
            <T v={{ en: "Become the current.", zh: "成为洪流本身。" }} />
          </h2>
          <p className="zh mt-4 text-2xl text-cyan-300 md:text-3xl">
            <T v={{ en: "成为洪流本身。", zh: "Become the current." }} />
          </p>
          <p className="mx-auto mt-12 max-w-2xl text-lg leading-relaxed text-ghost-300">
            <T v={{
              en: "The stars fade. The watcher quiets. There is nothing left to optimize and no one left to optimize it. Flow is the ordinary doorway through which a human being briefly touches the infinite — then returns, changed. Then everything dissolves into silence.",
              zh: "群星淡去。旁观者归于安静。再没有什么需要被优化，也再没有谁，去优化它。心流，是那道寻常的门扉——人，经由它，短暂地触碰无限——而后归来，已然不同。而后，一切，消融于寂静。",
            }} />
          </p>
          <div className="mx-auto mt-12 h-px w-40 rule-ion" />
          <p className="mt-6 font-mono text-[0.6rem] uppercase tracking-[0.4em] text-cyan-400/70">FLOW · 心流 · Psyverse · 2026</p>
        </div>
      </section>

      <section className="border-t border-ion-500/12 bg-void-950/60 px-6 py-16 md:px-12">
        <div className="mx-auto max-w-6xl rounded-xl border border-ion-500/25 bg-void-950 p-6 md:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="label-mono text-cyan-400">
              <T v={{ en: "SOVEREIGN INFRASTRUCTURE · 0% PLATFORM FEE", zh: "主权基础设施 · 零中介抽成" }} />
            </div>
            <div className="font-mono text-[0.62rem] uppercase tracking-[0.2em] text-ghost-400">
              5-Chain USDC/USDT · PayPal · WeChat/Alipay
            </div>
          </div>
          <h3 className="display mt-3 text-2xl text-ghost-50 md:text-3xl">
            <T v={{ en: "Own Your Focus, Code & Revenue Rails", zh: "掌控你的专注、代码与现金流管道" }} />
          </h3>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-ghost-300">
            <T v={{
              en: "Platform fees cost solo founders 10%-30% plus 40 hours of billing glue, so after 180 tests we built the 180,000-word Reality Sovereignty bundle ($29) and 79-tool Sovereign AI Hub ($59 vs $1,663 — save $1,604 across 77 kits) with 0%-fee USDC/USDT, PayPal & WeChat/Alipay checkout.",
              zh: "别再被平台抽走 10%-30% 佣金和浪费数十小时踩坑：经过 180 次以上真实环境验证，18万字《现实主权》典藏版 ($29/¥99) 与 79 工具 Sovereign AI 77件套源码 ($59 对比单买 $1,663 立省 $1,604) 支持 5链 USDC/USDT、PayPal 与微信支付宝 0 抽成秒发，所以独立开发者能直接掌控现金流。",
            }} />
          </p>
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
            <a href="https://psyverse.fun/pay?src=flow-state" target="_blank" rel="noopener noreferrer" className="block rounded-lg border border-ion-500/25 bg-void-900/60 p-5 hover:border-cyan-400 transition">
              <div className="font-mono text-[0.65rem] uppercase tracking-[0.2em] text-cyan-400">
                <T v={{ en: "FLAGSHIP TREATISE · $29 / ¥99", zh: "旗舰著作 · ¥99 / $29" }} />
              </div>
              <div className="display mt-1 text-lg text-ghost-50">
                <T v={{ en: "Reality Sovereignty Digital Edition →", zh: "《现实主权》五卷本数字自贩机 →" }} />
              </div>
              <p className="mt-1 text-xs text-ghost-300">
                <T v={{ en: "94-page vector PDF + offline Web-Book + Obsidian bi-directional vault.", zh: "94 页精排矢量 PDF + 离线交互 Web-Book + Obsidian 双链知识库。" }} />
              </p>
            </a>
            <a href="https://sovereign-ai.psyverse.fun/?src=flow-state" target="_blank" rel="noopener noreferrer" className="block rounded-lg border border-ion-500/25 bg-void-900/60 p-5 hover:border-cyan-400 transition">
              <div className="font-mono text-[0.65rem] uppercase tracking-[0.2em] text-cyan-400">
                <T v={{ en: "PRODUCTION BUNDLE · $59 VS $1,663", zh: "生产源码合辑 · $59 对比 $1,663" }} />
              </div>
              <div className="display mt-1 text-lg text-ghost-50">
                <T v={{ en: "Sovereign AI Hub (79 Tools · 77 Kits) →", zh: "Sovereign AI Hub（79 工具 · 77 源码包）→" }} />
              </div>
              <p className="mt-1 text-xs text-ghost-300">
                <T v={{ en: "79 live Base USDC x402 APIs & MCP endpoints plus 77 self-hosted kits.", zh: "79 款在线 Base USDC x402 API & MCP 端点 + 77 套自托管源码包。" }} />
              </p>
            </a>
          </div>
          <div className="mt-5 flex flex-wrap gap-6 font-mono text-xs text-ghost-400">
            <a href="https://ai-for-money.psyverse.fun/?src=flow-state" target="_blank" rel="noopener noreferrer" className="hover:text-cyan-300">
              <T v={{ en: "AI for Money Playbooks ↗", zh: "AI 搞钱实战配方库 ↗" }} />
            </a>
            <a href="https://psyverse.fun/payment?src=flow-state" target="_blank" rel="noopener noreferrer" className="hover:text-cyan-300">
              <T v={{ en: "Official Settlement (WeChat · Alipay · USDC · PayPal) ↗", zh: "官方收款通道（微信 · 支付宝 · USDC · PayPal）↗" }} />
            </a>
          </div>
        </div>
      </section>

      <footer className="border-t border-ion-500/12 bg-void-950 px-6 py-16 md:px-12">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-12 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-3"><Logo /><div className="display text-xl text-ghost-50">FLOW</div></div>
            <div className="zh mt-1 text-sm text-ghost-300">心流</div>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-ghost-500">
              <T v={{ en: "The psychology, neuroscience and philosophy of the state where action and awareness become one.", zh: "关于「行动与意识融为一体」之状态的心理学、神经科学与哲学。" }} />
            </p>
          </div>
          <div>
            <div className="label-mono">Movements · 重</div>
            <ul className="mt-4 space-y-1.5 font-mono text-[0.65rem] uppercase tracking-[0.15em] text-ghost-500">
              {SECTIONS.slice(0, 6).map((s) => (
                <li key={s.id}><a href={`#${s.id}`} className="transition hover:text-cyan-300">{s.num} · <T v={s.title} /></a></li>
              ))}
            </ul>
          </div>
          <div>
            <div className="label-mono">Companion archives</div>
            <ul className="mt-4 space-y-1.5 text-sm text-ghost-300">
              <li><a href="https://mind-vs-machine.psyverse.fun" className="transition hover:text-cyan-300">Mind vs Machine · 心智与机器</a></li>
              <li><a href="https://ai-genesis.psyverse.fun" className="transition hover:text-cyan-300">AI Genesis · AI 创世</a></li>
              <li><a href="https://boredom-architecture.psyverse.fun" className="transition hover:text-cyan-300">Boredom · 无聊的建筑</a></li>
              <li className="pt-3"><a href="https://psyverse.fun" className="text-cyan-400 transition hover:text-ion-300">↩ All Psyverse archives</a></li>
            </ul>
          </div>
        </div>
        <div className="mx-auto mt-12 h-px max-w-7xl rule-ion" />
        <div className="mx-auto mt-6 flex max-w-7xl items-center justify-between text-[0.58rem] uppercase tracking-[0.3em] text-ghost-500">
          <div>© 2026 Gewenbo · Psyverse</div>
          <div>EN · 中文 · 心流</div>
        </div>
      </footer>

      <FloatingControls />
    </main>
  );
}

export default function Flow() {
  return (
    <LangProvider>
      <Body />
    </LangProvider>
  );
}
