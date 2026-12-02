import React, { useEffect, useState } from "react";
import { continueRender, delayRender, interpolate, spring, useCurrentFrame } from "remotion";
import { FLASH_AT, LabelSpec, LabelStyle, PUNCT, Tone, WORDS, WordT, BEATS } from "./plan";
import { FONT, FPS, H, INK, R, W, clamp } from "./kit";

export const TONES: Record<Tone, { tint: string; tintA: number; vig: number; filter: string; actor: string }> = {
  day: { tint: "255,176,92", tintA: 0.1, vig: 0.45, filter: "contrast(1.06) saturate(1.12)", actor: "none" },
  golden: { tint: "255,140,60", tintA: 0.18, vig: 0.55, filter: "contrast(1.08) saturate(1.18)", actor: "sepia(.2) saturate(1.1)" },
  mine: { tint: "255,150,70", tintA: 0.12, vig: 0.65, filter: "contrast(1.1) saturate(1.05) brightness(.95)", actor: "brightness(.95) saturate(.95)" },
  indoor: { tint: "255,200,140", tintA: 0.1, vig: 0.4, filter: "contrast(1.04) saturate(1.08)", actor: "none" },
};

// font Poppins dari Google Fonts (ada fallback kalau gagal dimuat)
export const useFont = () => {
  const [handle] = useState(() => delayRender("font"));
  useEffect(() => {
    let done = false;
    const fin = () => {
      if (!done) {
        done = true;
        continueRender(handle);
      }
    };
    const timer = setTimeout(fin, 6000);
    try {
      const l = document.createElement("link");
      l.rel = "stylesheet";
      l.href = "https://fonts.googleapis.com/css2?family=Poppins:wght@700;800;900&display=swap";
      l.onload = () => {
        Promise.all([document.fonts.load("900 40px Poppins"), document.fonts.load("800 40px Poppins")]).then(fin, fin);
      };
      l.onerror = fin;
      document.head.appendChild(l);
    } catch (e) {
      fin();
    }
    return () => clearTimeout(timer);
  }, [handle]);
};

const GRAIN =
  'url("data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>'
  ) +
  '")';

export const Grade: React.FC<{ tone: Tone; t: number }> = ({ tone, t }) => {
  const g = TONES[tone];
  return (
    <>
      <div style={{ position: "absolute", inset: 0, background: `rgb(${g.tint})`, opacity: g.tintA * 3, mixBlendMode: "overlay" }} />
      <div style={{ position: "absolute", inset: 0, background: `radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 52%, rgba(20,8,0,${g.vig}) 100%)` }} />
      <div style={{ position: "absolute", inset: 0, backgroundImage: GRAIN, backgroundPosition: `${R(t) * 300}px ${R(t + 9) * 300}px`, opacity: 0.1, mixBlendMode: "overlay" }} />
    </>
  );
};

export const FlashLayer: React.FC = () => {
  const f = useCurrentFrame();
  const o = interpolate(f, [FLASH_AT, FLASH_AT + 2, FLASH_AT + 10], [0, 0.9, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  if (o <= 0) return null;
  return <div style={{ position: "absolute", inset: 0, background: "#fff4d8", opacity: o }} />;
};

const burstClip = (() => {
  const pts: string[] = [];
  const n = 30;
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2;
    const r = i % 2 === 0 ? 1 : 0.86;
    pts.push(`${(50 + 50 * r * Math.cos(a)).toFixed(2)}% ${(50 + 50 * r * Math.sin(a)).toFixed(2)}%`);
  }
  return `polygon(${pts.join(",")})`;
})();

const PILL: Record<Exclude<LabelStyle, "ledak">, { bg: string; fg: string }> = {
  pill: { bg: "#f7f1e3", fg: INK },
  merah: { bg: "#d63a2e", fg: "#ffffff" },
  kuning: { bg: "#ffd23f", fg: INK },
  hijau: { bg: "#2fb867", fg: "#ffffff" },
};

export const Label: React.FC<{ spec: LabelSpec; t: number; i: number }> = ({ spec, t, i }) => {
  const tt = t - (spec.t0 ?? 6);
  if (tt < 0) return null;
  const sp = spring({ frame: tt, fps: FPS, config: { damping: 11, mass: 0.55, stiffness: 140 } });
  const sc = 0.4 + 0.6 * sp;
  const rot = spec.rot ?? (i % 2 === 0 ? -2.5 : 2);
  const style = spec.style ?? "pill";
  const box: React.CSSProperties = {
    position: "absolute", left: (spec.x ?? 0.5) * W, top: (spec.y ?? 0.2 + i * 0.08) * H,
    transform: `translate(-50%, -50%) rotate(${rot}deg) scale(${sc})`, width: "max-content", maxWidth: 900,
    textAlign: "center", fontFamily: FONT, fontWeight: 800, textTransform: "uppercase", letterSpacing: 0.5, opacity: clamp(tt / 3),
  };
  if (style === "ledak") {
    const fs = spec.size ?? 80;
    return (
      <div style={{ ...box, filter: "drop-shadow(0 10px 0 rgba(0,0,0,.28))" }}>
        <div style={{ clipPath: burstClip, background: INK, padding: 7 }}>
          <div style={{ clipPath: burstClip, background: "#ffd23f", padding: "70px 120px" }}>
            <div style={{ fontSize: fs, lineHeight: 1.05, fontWeight: 900, color: "#d62d20", WebkitTextStroke: "0px", textShadow: "0 3px 0 rgba(255,255,255,.6)" }}>{spec.text}</div>
          </div>
        </div>
      </div>
    );
  }
  const c = PILL[style];
  return (
    <div style={{ ...box, background: c.bg, color: c.fg, border: `6px solid ${INK}`, borderRadius: 26, padding: "16px 36px", fontSize: spec.size ?? 50, lineHeight: 1.1, boxShadow: "0 9px 0 rgba(0,0,0,.28)" }}>
      {spec.text}
    </div>
  );
};

// ---- caption: potong per frasa dari words.json + tanda baca naskah
type Chunk = { a: number; b: number; words: WordT[]; idx: number[] };
const CHUNKS: Chunk[] = (() => {
  const out: Chunk[] = [];
  let cur: number[] = [];
  const flush = () => {
    if (cur.length) {
      out.push({ a: WORDS[cur[0]].startFrame, b: WORDS[cur[cur.length - 1]].endFrame, words: cur.map((i) => WORDS[i]), idx: cur });
      cur = [];
    }
  };
  WORDS.forEach((w, i) => {
    cur.push(i);
    const next = WORDS[i + 1];
    const chars = cur.reduce((acc, k) => acc + WORDS[k].word.length + 1, 0);
    const brk = !next || next.beat !== w.beat || cur.length >= 4 || chars >= 26 || (PUNCT[i] && cur.length >= 2) || next.start - w.end > 0.45;
    if (brk) flush();
  });
  return out;
})();

export const Caption: React.FC = () => {
  const f = useCurrentFrame();
  let ci = -1;
  for (let k = 0; k < CHUNKS.length; k++) {
    const c = CHUNKS[k];
    const nextA = k + 1 < CHUNKS.length ? CHUNKS[k + 1].a : 1e9;
    if (f >= c.a - 2 && f < Math.min(nextA - 1, c.b + 12)) {
      ci = k;
      break;
    }
  }
  if (ci < 0) return null;
  const c = CHUNKS[ci];
  const pop = clamp((f - (c.a - 2)) / 4);
  return (
    <>
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: H * 0.34, background: "linear-gradient(to top, rgba(10,4,0,.62), rgba(10,4,0,0))" }} />
    <div style={{ position: "absolute", left: 90, right: 90, top: H * 0.79, textAlign: "center", fontFamily: FONT, fontWeight: 900, fontSize: 70, lineHeight: 1.12, transform: `scale(${0.9 + 0.1 * pop})`, opacity: pop }}>
      {c.words.map((w, j) => {
        const active = f >= w.startFrame && f <= w.endFrame + 2;
        return (
          <span key={w.i + "_" + j} style={{
            display: "inline-block", margin: "0 14px", color: active ? "#ffd23f" : "#fff", transform: active ? "scale(1.1)" : "scale(1)",
            WebkitTextStroke: `12px ${INK}`, paintOrder: "stroke fill", textShadow: "0 7px 0 rgba(0,0,0,.35)",
          }}>{w.word}</span>
        );
      })}
    </div>
    </>
  );
};

export const BEAT_COUNT = BEATS.length;
