"use client";

import { useMemo, useState } from "react";
import { T, useLang } from "./lang";
import { CONDITIONS } from "./content";

/* ───────────────────────────────────────────────────────────
   Meta-model · The eight conditions of flow as an interactive radar.
   Rate an activity on each axis; the polygon and the readiness
   score respond live. Pure SVG, no deps.
   ─────────────────────────────────────────────────────────── */

const PRESETS: { name: { en: string; zh: string }; v: number[]; accent: string }[] = [
  { name: { en: "Deep work", zh: "深度工作" }, v: [0.9, 0.7, 0.85, 0.95, 0.8, 0.85, 0.8, 0.75], accent: "#3b87ff" },
  { name: { en: "Doomscrolling", zh: "刷信息流" }, v: [0.1, 0.6, 0.15, 0.2, 0.25, 0.1, 0.4, 0.3], accent: "#f5a524" },
  { name: { en: "Meditation", zh: "冥想" }, v: [0.7, 0.5, 0.6, 0.95, 0.9, 0.95, 0.9, 0.95], accent: "#9b5cff" },
  { name: { en: "Anxious task", zh: "焦虑的任务" }, v: [0.6, 0.4, 0.2, 0.7, 0.25, 0.3, 0.45, 0.2], accent: "#f43f6b" },
];

export default function FlowRadar() {
  const { lang } = useLang();
  const [vals, setVals] = useState<number[]>(PRESETS[0].v.slice());
  const [accent, setAccent] = useState<string>(PRESETS[0].accent);
  const n = CONDITIONS.length;

  const score = useMemo(() => Math.round((vals.reduce((a, b) => a + b, 0) / n) * 100), [vals, n]);
  const weakest = useMemo(() => vals.indexOf(Math.min(...vals)), [vals]);

  const verdict = useMemo<{ en: string; zh: string }>(() => {
    if (score >= 80) return { en: "In flow — the current is running. Protect it.", zh: "心流之中——洪流正在奔涌。守护它。" };
    if (score >= 60) return { en: "On the threshold. One or two conditions away.", zh: "在门槛之上。只差一两个条件。" };
    if (score >= 40) return { en: "Scattered. The channel keeps closing.", zh: "涣散。那条水道不断闭合。" };
    return { en: "Psychic entropy. Attention has no shore to land on.", zh: "心灵熵。注意力没有可供登陆的岸。" };
  }, [score]);

  // radar geometry
  const size = 320, cx = size / 2, cy = size / 2, R = size / 2 - 8;
  const angle = (i: number) => -Math.PI / 2 + (i / n) * Math.PI * 2;
  const pt = (i: number, r: number) => [cx + Math.cos(angle(i)) * R * r, cy + Math.sin(angle(i)) * R * r];
  const poly = vals.map((v, i) => pt(i, Math.max(0.04, v)).join(",")).join(" ");

  const setAxis = (i: number, v: number) =>
    setVals((p) => p.map((x, j) => (j === i ? v : x)));

  const applyPreset = (p: (typeof PRESETS)[number]) => {
    setVals(p.v.slice());
    setAccent(p.accent);
  };

  return (
    <div className="holo rounded-2xl p-5 md:p-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[340px_1fr]">
        {/* radar */}
        <div className="flex flex-col items-center">
          <svg viewBox={`0 0 ${size} ${size}`} className="w-full max-w-[340px]" role="img" aria-label="Flow conditions radar">
            <defs>
              <radialGradient id="fr-fill" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor={accent} stopOpacity="0.55" />
                <stop offset="100%" stopColor={accent} stopOpacity="0.08" />
              </radialGradient>
              <filter id="fr-glow"><feGaussianBlur stdDeviation="3.4" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
            </defs>
            {/* rings */}
            {[0.25, 0.5, 0.75, 1].map((r) => (
              <polygon key={r}
                points={CONDITIONS.map((_, i) => pt(i, r).join(",")).join(" ")}
                fill="none" stroke="rgba(140,192,255,0.12)" strokeWidth="1" />
            ))}
            {/* spokes + labels */}
            {CONDITIONS.map((c, i) => {
              const [x, y] = pt(i, 1);
              const [lx, ly] = pt(i, 1.16);
              return (
                <g key={c.key}>
                  <line x1={cx} y1={cy} x2={x} y2={y} stroke="rgba(140,192,255,0.10)" strokeWidth="1" />
                  <text x={lx} y={ly} textAnchor="middle" dominantBaseline="middle"
                    className={lang === "zh" ? "zh" : ""}
                    style={{ fontSize: 9, fill: i === weakest ? "#f5a524" : "#9fb1d2", fontFamily: lang === "zh" ? "Noto Sans SC" : "JetBrains Mono", letterSpacing: lang === "zh" ? 0 : 0.4 }}>
                    {c.name[lang]}
                  </text>
                </g>
              );
            })}
            {/* data polygon */}
            <polygon points={poly} fill="url(#fr-fill)" stroke={accent} strokeWidth="2" filter="url(#fr-glow)" style={{ transition: "all 0.4s cubic-bezier(0.2,0.7,0.2,1)" }} />
            {vals.map((v, i) => {
              const [x, y] = pt(i, Math.max(0.04, v));
              return <circle key={i} cx={x} cy={y} r="3" fill={accent} style={{ transition: "all 0.4s cubic-bezier(0.2,0.7,0.2,1)" }} />;
            })}
          </svg>

          <div className="mt-4 text-center">
            <div className="display text-5xl" style={{ color: accent }}>{score}</div>
            <div className="label-mono mt-1">Flow readiness · 心流就绪度</div>
            <p className={`mt-3 max-w-xs text-sm leading-relaxed text-ghost-300 ${lang === "zh" ? "zh" : ""}`}>{verdict[lang]}</p>
          </div>
        </div>

        {/* controls */}
        <div>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button key={p.name.en} onClick={() => applyPreset(p)}
                className={`rounded-full border px-3 py-1 font-mono text-[0.62rem] uppercase tracking-wider transition ${lang === "zh" ? "zh tracking-normal" : ""}`}
                style={{ borderColor: `${p.accent}55`, color: p.accent }}>
                {p.name[lang]}
              </button>
            ))}
          </div>
          <div className="mt-5 grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
            {CONDITIONS.map((c, i) => (
              <div key={c.key}>
                <div className="flex items-baseline justify-between">
                  <span className={`text-sm text-ghost-100 ${lang === "zh" ? "zh" : "display"}`}><T v={c.name} /></span>
                  <span className="mono text-[0.7rem]" style={{ color: accent }}>{Math.round(vals[i] * 100)}</span>
                </div>
                <input
                  type="range" min={0} max={100} value={Math.round(vals[i] * 100)}
                  onChange={(e) => setAxis(i, Number(e.target.value) / 100)}
                  aria-label={c.name[lang]}
                  className="fr-range mt-1.5 w-full"
                  style={{ accentColor: accent }}
                />
                <p className="mt-1 text-[0.7rem] leading-snug text-ghost-500"><T v={c.desc} /></p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <style>{`
        .fr-range { height: 3px; border-radius: 999px; background: rgba(140,192,255,0.16); -webkit-appearance: none; appearance: none; cursor: pointer; }
        .fr-range::-webkit-slider-thumb { -webkit-appearance: none; width: 14px; height: 14px; border-radius: 50%; background: #e4ecfb; box-shadow: 0 0 10px rgba(59,135,255,0.7); }
        .fr-range::-moz-range-thumb { width: 14px; height: 14px; border: 0; border-radius: 50%; background: #e4ecfb; box-shadow: 0 0 10px rgba(59,135,255,0.7); }
      `}</style>
    </div>
  );
}
