import React, { useRef, useState } from "react";
import { continueRender, delayRender, staticFile } from "remotion";
import { Cam, LOCS, LocKey, Tone } from "./plan";
import { H, W, R, clamp, lerp, smooth } from "./kit";

// <img> aman: mencoba beberapa ekstensi (jpg/png/jpeg/webp) di public/bg/, kalau tidak ada -> fallback, render tidak crash.
const EXTS = ["jpg", "png", "jpeg", "webp"];
export const SafeImg: React.FC<{ name: string; style?: React.CSSProperties; fallback?: React.ReactNode; exts?: string[] }> = ({
  name, style, fallback = null, exts = EXTS,
}) => {
  const [i, setI] = useState(0);
  const [handle] = useState(() => delayRender(`bg ${name}`));
  const released = useRef(false);
  const release = () => {
    if (!released.current) {
      released.current = true;
      continueRender(handle);
    }
  };
  if (i >= exts.length) {
    release();
    return <>{fallback}</>;
  }
  return (
    <img
      src={staticFile(`bg/${name}.${exts[i]}`)}
      onLoad={release}
      onError={() => {
        if (i + 1 < exts.length) setI(i + 1);
        else {
          setI(exts.length);
          release();
        }
      }}
      style={style}
    />
  );
};

const FALLBACK: Record<Tone, string> = {
  day: "linear-gradient(#7dbbe8 0%, #cfe6f3 42%, #5fa7a0 48%, #2c7c90 68%, #d9c690 100%)",
  golden: "linear-gradient(#5b4a8a 0%, #f08a52 38%, #f6c27a 48%, #2f7f93 56%, #1d5668 100%)",
  mine: "linear-gradient(#2a1f33 0%, #6b5a66 40%, #c9b8a6 70%, #8a7868 100%)",
  indoor: "linear-gradient(#e9dcc6 0%, #d8c7a8 55%, #b79d78 100%)",
};

export const camAt = (cam: Cam, t: number, len: number) => {
  const q = clamp(t / Math.max(1, len));
  const p = 0.5 * q + 0.5 * smooth(q);
  const z = lerp(cam.z0, cam.z1, p);
  const maxX = Math.max(0, (z - 1) * W * 0.5);
  const maxY = Math.max(0, (z - 1) * H * 0.5);
  return {
    z,
    tx: (cam.px ?? 0) * p * maxX,
    ty: (cam.py ?? 0) * p * maxY,
    rot: lerp(cam.r0 ?? 0, cam.r1 ?? 0, p),
    ox: (cam.fx ?? 0.5) * 100,
    oy: (cam.fy ?? 0.5) * 100,
  };
};

export const Plate: React.FC<{ loc: LocKey; t: number; len: number; cam: Cam }> = ({ loc, t, len, cam }) => {
  const c = camAt(cam, t, len);
  const tone = LOCS[loc].tone;
  const fill: React.CSSProperties = { position: "absolute", left: 0, top: 0, width: W, height: H, objectFit: "cover" };
  const fgZ = 1 + (c.z - 1) * 1.7;
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", background: "#000" }}>
      <div
        style={{
          ...fill,
          transformOrigin: `${c.ox}% ${c.oy}%`,
          transform: `translate(${c.tx}px, ${c.ty}px) rotate(${c.rot}deg) scale(${c.z})`,
        }}
      >
        <SafeImg
          name={loc}
          style={fill}
          fallback={
            <div style={{ ...fill, background: FALLBACK[tone], display: "flex", alignItems: "flex-start", justifyContent: "center" }}>
              <div style={{ marginTop: 260, color: "rgba(255,255,255,.55)", font: "800 54px Arial, sans-serif" }}>[ latar: {loc} ]</div>
            </div>
          }
        />
      </div>
      <div
        style={{
          ...fill,
          transformOrigin: `${c.ox}% ${c.oy}%`,
          transform: `translate(${-c.tx * 1.8}px, ${c.ty * 1.8}px) rotate(${c.rot}deg) scale(${fgZ})`,
        }}
      >
        <SafeImg name={`${loc}_fg`} exts={["png", "webp"]} style={fill} />
      </div>
    </div>
  );
};

const GRASS: Record<Tone, string[]> = {
  day: ["#6f9a2c", "#8fb339", "#b9b24a", "#4f7d25", "#d1c25c"],
  golden: ["#a08a2a", "#c9a23a", "#e0b04e", "#8a7a28", "#f0c35e"],
  mine: ["#5a5a4a"],
  indoor: ["#5a5a4a"],
};

// rumput depan (blur ringan, bergoyang) seperti di video referensi
export const Grass: React.FC<{ t: number; tone: Tone; cam: Cam; len: number }> = ({ t, tone, cam, len }) => {
  const c = camAt(cam, t, len);
  const cols = GRASS[tone];
  const hh = 340;
  const blades = Array.from({ length: 110 }, (_, i) => {
    const x = (i / 110) * (W + 80) - 40 + (R(i * 3.1) - 0.5) * 22;
    const h = 120 + R(i * 7.7) * 190;
    const sway = Math.sin(t / 38 + i * 0.7) * (10 + R(i) * 10);
    const bend = (R(i * 5.3) - 0.5) * 60;
    const col = cols[Math.floor(R(i * 9.9) * cols.length)];
    const w = 5 + R(i * 2.2) * 7;
    return <path key={i} d={`M ${x} ${hh} Q ${x + bend * 0.5} ${hh - h * 0.55} ${x + bend + sway} ${hh - h}`} stroke={col} strokeWidth={w} strokeLinecap="round" fill="none" />;
  });
  return (
    <svg width={W} height={hh} viewBox={`0 0 ${W} ${hh}`}
      style={{ position: "absolute", left: 0, bottom: -20, filter: "blur(2.2px)", transform: `scale(${1 + (c.z - 1) * 1.4})`, transformOrigin: "50% 100%" }}>
      <rect x={0} y={hh - 30} width={W} height={60} fill={cols[3] ?? cols[0]} opacity={0.9} />
      {blades}
    </svg>
  );
};

// lapisan yang ikut bergerak/zoom bersama latar (pusaran, puing, percikan menempel di lukisan)
export const World: React.FC<{ cam: Cam; t: number; len: number; children?: React.ReactNode }> = ({ cam, t, len, children }) => {
  const c = camAt(cam, t, len);
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformOrigin: `${c.ox}% ${c.oy}%`, transform: `translate(${c.tx}px, ${c.ty}px) rotate(${c.rot}deg) scale(${c.z})` }}>
      {children}
    </div>
  );
};
