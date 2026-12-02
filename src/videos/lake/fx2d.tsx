// Efek visual 2D di atas dunia 3D (DOM, tidak kena ink/DOF): debu cahaya, berkas matahari, tetes di lensa, riak kejut,
// garis kecepatan, debu tambang + lampu berkedip, denyut jantung. Semua waktu dikunci ke story.ts (30 fps).
// Matikan semua: --props='{"fx":false}'. Matikan satu: ubah FX_ON di bawah.
import React from "react";
import { AbsoluteFill, getInputProps, interpolate, random, useCurrentFrame } from "remotion";
import { FPS, shotAt } from "./story";

export const FX_ON = { motes: true, rays: true, lensDrops: true, impacts: true, mineDust: true, lampFlicker: true, heartbeat: true, lensRain: true };

/** [detik, jenis] — sinkron dengan entakan kamera & SFX di scripts/make_mix.py */
const IMPACTS: [number, "ring" | "big" | "stamp"][] = [
  [2.1, "ring"],    // "menelan"
  [24.8, "ring"],   // bor tersangkut
  [25.4, "ring"],
  [45.2, "big"],    // rig tenggelam
  [78.9, "stamp"],  // stempel "terbukti"
];

const Motes: React.FC<{ f: number; warm: boolean }> = ({ f, warm }) => (
  <AbsoluteFill style={{ mixBlendMode: "screen", pointerEvents: "none" }}>
    {Array.from({ length: 34 }, (_, i) => {
      const r = (k: string) => random(`m${i}${k}`);
      const p = (((f / FPS) * (0.04 + r("v") * 0.05) + r("p")) % 1 + 1) % 1;
      const x = ((r("x") + Math.sin(f / 50 + i) * 0.03 + p * 0.12) % 1.1) * 1080;
      const y = (1 - p) * 1920;
      const s = 4 + r("s") * 9, a = Math.sin(p * Math.PI) * (0.25 + r("a") * 0.45);
      return <div key={i} style={{ position: "absolute", left: x, top: y, width: s, height: s, borderRadius: "50%", opacity: a,
        background: warm ? "#ffe2a8" : "#e8f6ff", boxShadow: `0 0 ${s * 3}px ${warm ? "#ffd07a" : "#cfeaff"}`, filter: "blur(0.6px)" }} />;
    })}
  </AbsoluteFill>
);

const Rays: React.FC<{ f: number }> = ({ f }) => {
  const sway = Math.sin(f / 70) * 4, pulse = 0.55 + 0.25 * Math.sin(f / 45);
  return (
    <AbsoluteFill style={{ mixBlendMode: "screen", opacity: 0.32 * pulse, pointerEvents: "none",
      background: `repeating-conic-gradient(from ${196 + sway}deg at 86% -8%, rgba(255,226,160,0) 0deg, rgba(255,226,160,0.9) 2.2deg, rgba(255,226,160,0) 6deg, rgba(255,226,160,0) 9deg)`,
      WebkitMaskImage: "radial-gradient(ellipse 95% 80% at 86% -8%, #000 0%, transparent 78%)", maskImage: "radial-gradient(ellipse 95% 80% at 86% -8%, #000 0%, transparent 78%)" }} />
  );
};

/** tetes air di lensa kamera: meluncur turun pelan, ada kilap kecil */
const LensDrops: React.FC<{ f: number; k: number }> = ({ f, k }) => (
  <AbsoluteFill style={{ pointerEvents: "none", opacity: k }}>
    {Array.from({ length: 16 }, (_, i) => {
      const r = (q: string) => random(`ld${i}${q}`);
      const life = 90 + r("l") * 150, t = ((f + r("o") * life) % life) / life;
      const x = r("x") * 1000 + 30 + Math.sin(t * 6 + i) * 4, y0 = r("y") * 1500 + 100, y = y0 + t * t * 260;
      const s = 22 + r("s") * 34, a = Math.min(1, t * 6) * (1 - t * 0.6);
      return (
        <div key={i} style={{ position: "absolute", left: x, top: y, opacity: a }}>
          <div style={{ width: s, height: s * 1.35, borderRadius: "50% 50% 55% 55%", background: "radial-gradient(circle at 35% 30%, rgba(255,255,255,0.85) 0%, rgba(210,235,255,0.25) 28%, rgba(120,170,220,0.18) 70%)",
            boxShadow: "inset -3px -4px 8px rgba(20,40,80,0.35), 0 4px 10px rgba(0,0,0,0.25)", backdropFilter: "blur(2px) saturate(1.2)" }} />
          <div style={{ position: "absolute", left: s * 0.42, top: -t * 90, width: 3, height: t * 90, background: "linear-gradient(to top, rgba(200,225,255,0.35), rgba(200,225,255,0))", borderRadius: 3 }} />
        </div>
      );
    })}
  </AbsoluteFill>
);

const LensRain: React.FC<{ f: number; k: number }> = ({ f, k }) => (
  <AbsoluteFill style={{ pointerEvents: "none", opacity: 0.5 * k }}>
    {Array.from({ length: 46 }, (_, i) => {
      const r = (q: string) => random(`lr${i}${q}`);
      const y = (((f * (38 + r("v") * 30)) + r("y") * 2400) % 2400) - 240;
      return <div key={i} style={{ position: "absolute", left: r("x") * 1100 - 10, top: y, width: 3, height: 90 + r("h") * 110,
        background: "linear-gradient(to bottom, rgba(220,235,255,0), rgba(220,235,255,0.7))", transform: "rotate(9deg)", borderRadius: 3 }} />;
    })}
  </AbsoluteFill>
);

/** riak kejut + garis kecepatan + kilat; `big` = rig tenggelam, `stamp` = stempel */
const Impact: React.FC<{ d: number; kind: "ring" | "big" | "stamp" }> = ({ d, kind }) => {
  const big = kind === "big", stamp = kind === "stamp";
  const dur = big ? 26 : 18;
  if (d < 0 || d > dur + 4) return null;
  const k = Math.min(d / dur, 1), e = 1 - (1 - k) ** 3;
  const ringCol = stamp ? "255,230,160" : "255,255,255";
  const rings = big ? [0, 5, 10] : [0];
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {(big || kind === "ring") && d < 6 && <AbsoluteFill style={{ background: stamp ? "#fff4d0" : "#fff", opacity: (1 - d / 6) * (big ? 0.55 : 0.22) }} />}
      {rings.map((dl, i) => {
        const kk = Math.min(Math.max((d - dl) / dur, 0), 1), ee = 1 - (1 - kk) ** 3;
        if (d < dl) return null;
        const sz = 160 + ee * (big ? 1900 : 1100);
        return <div key={i} style={{ position: "absolute", left: 540 - sz / 2, top: (stamp ? 1050 : 900) - sz / 2, width: sz, height: sz, borderRadius: "50%",
          border: `${Math.max(2, (big ? 26 : 16) * (1 - kk))}px solid rgba(${ringCol},${0.75 * (1 - kk)})`, boxShadow: `0 0 40px rgba(${ringCol},${0.35 * (1 - kk)})` }} />;
      })}
      {!stamp && d < 14 && (
        <AbsoluteFill style={{ opacity: (1 - d / 14) * (big ? 0.5 : 0.28), mixBlendMode: "screen",
          background: `repeating-conic-gradient(from ${d * 3}deg at 50% 47%, rgba(255,255,255,0) 0deg, rgba(255,255,255,0.95) 0.7deg, rgba(255,255,255,0) 2.6deg, rgba(255,255,255,0) 6deg)`,
          WebkitMaskImage: "radial-gradient(circle at 50% 47%, transparent 22%, #000 70%)", maskImage: "radial-gradient(circle at 50% 47%, transparent 22%, #000 70%)" }} />
      )}
      <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 50%, rgba(0,0,0,0) ${interpolate(e, [0, 1], [30, 70])}%, rgba(8,12,24,${0.4 * (1 - k)}) 100%)` }} />
    </AbsoluteFill>
  );
};

const MineDust: React.FC<{ f: number; k: number }> = ({ f, k }) => (
  <AbsoluteFill style={{ pointerEvents: "none", opacity: k }}>
    {Array.from({ length: 60 }, (_, i) => {
      const r = (q: string) => random(`md${i}${q}`);
      const period = 100 + r("p") * 140, t = ((f + r("o") * period) % period) / period;
      const x = r("x") * 1080 + Math.sin(t * 7 + i) * 18, y = -30 + t * 1980, s = 3 + r("s") * 7;
      return <div key={i} style={{ position: "absolute", left: x, top: y, width: s, height: s, borderRadius: "50%", background: "#fff1d8",
        opacity: Math.sin(t * Math.PI) * (0.35 + r("a") * 0.4), filter: "blur(0.8px)" }} />;
    })}
  </AbsoluteFill>
);

const LampFlicker: React.FC<{ f: number }> = ({ f }) => {
  const n = random(`fl${Math.floor(f / 2)}`), n2 = random(`fb${Math.floor(f / 7)}`);
  const a = 0.05 + 0.12 * n * n2 + (random(`fz${Math.floor(f / 11)}`) > 0.93 ? 0.15 : 0);
  return <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 60% at 50% 30%, rgba(255,190,90,0.55), rgba(0,0,0,0) 70%)", opacity: a, mixBlendMode: "screen", pointerEvents: "none" }} />;
};

const Heartbeat: React.FC<{ t: number }> = ({ t }) => {
  const ph = (t - 20) % 0.8, on = t > 20 && t < 57;
  if (!on) return null;
  const k = Math.max(0, 1 - ph / 0.35) * interpolate(t, [20, 45, 57], [0.1, 0.32, 0.5], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 40%, rgba(120,10,20,0.9) 130%)", opacity: k, pointerEvents: "none" }} />;
};

export const Fx2D: React.FC = () => {
  const f = useCurrentFrame(), t = f / FPS;
  if ((getInputProps() as { fx?: boolean }).fx === false) return null;
  const s = shotAt(f), mine = s.kind === "mine";
  const golden = s.light === "golden", day = s.light === "day";
  const storm = [13, 14, 15, 16, 17].includes(s.id);
  const edge = (a: number, b: number) => Math.min(1, Math.max(0, Math.min((f - a) / 8, (b - f) / 8))); // fade 8 frame di tepi shot
  const k = edge(s.a, s.b);
  return (
    <>
      {FX_ON.motes && !mine && <Motes f={f} warm={golden} />}
      {FX_ON.rays && golden && <Rays f={f} />}
      {FX_ON.lensDrops && storm && s.id !== 14 && <LensDrops f={f} k={k} />}
      {FX_ON.lensRain && storm && <LensRain f={f} k={k} />}
      {FX_ON.mineDust && mine && <MineDust f={f} k={k} />}
      {FX_ON.lampFlicker && mine && <LampFlicker f={f} />}
      {FX_ON.heartbeat && <Heartbeat t={t} />}
      {FX_ON.impacts && IMPACTS.map(([t0, kind], i) => <Impact key={i} d={f - Math.round(t0 * FPS)} kind={kind} />)}
      {day && null}
    </>
  );
};
