import React from "react";
import { FxKey, FxParams, Tone } from "./plan";
import { H, INK, R, W, clamp, lerp } from "./kit";

type P = { fx: FxKey[]; fxp: FxParams; t: number; p: number; tone: Tone; waterTop: number };
const has = (fx: FxKey[], k: FxKey) => fx.indexOf(k) >= 0;
const abs: React.CSSProperties = { position: "absolute", inset: 0 };

const Haze: React.FC<{ t: number }> = ({ t }) => (
  <div style={abs}>
    {[0.26, 0.5].map((y, i) => (
      <div key={i} style={{
        position: "absolute", left: -200, width: W + 400, top: H * y, height: H * 0.28,
        background: "linear-gradient(to bottom, rgba(255,236,210,0), rgba(255,236,210,.22), rgba(255,236,210,0))",
        filter: "blur(18px)", transform: `translateX(${Math.sin(t / 90 + i * 2) * 70}px)`,
      }} />
    ))}
  </div>
);

const Rays: React.FC<{ t: number; side: "left" | "right" }> = ({ t, side }) => {
  const left = side === "left";
  return (
    <div style={{ ...abs, mixBlendMode: "screen", opacity: 0.36 + Math.sin(t / 40) * 0.1, filter: "blur(6px)" }}>
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} style={{
          position: "absolute", top: -60, left: (left ? 0.05 : 0.95) * W - 80 + (left ? i * 36 : -i * 36), width: 150, height: 2400,
          transformOrigin: "50% 0%", transform: `rotate(${(left ? -1 : 1) * (36 - i * 6 + Math.sin(t / 60 + i) * 2)}deg)`,
          background: "linear-gradient(to bottom, rgba(255,240,200,.5), rgba(255,240,200,0) 85%)",
        }} />
      ))}
    </div>
  );
};

const Dust: React.FC<{ t: number; tone: Tone }> = ({ t, tone }) => {
  const col = tone === "mine" ? "255,230,190" : "255,246,214";
  return (
    <div style={abs}>
      {Array.from({ length: 30 }, (_, i) => {
        const sp = 0.4 + R(i + 200) * 0.9;
        const y = (((R(i + 100) * H - t * sp) % H) + H) % H;
        const x = R(i) * W + Math.sin(t / 50 + i) * 30;
        const s = 3 + R(i + 50) * 6;
        const o = 0.25 + 0.4 * Math.pow(Math.sin(t / 20 + i), 2);
        return <div key={i} style={{ position: "absolute", left: x, top: y, width: s, height: s, borderRadius: "50%", background: `rgba(${col},${o})`, boxShadow: `0 0 ${s * 2}px rgba(${col},${o})` }} />;
      })}
    </div>
  );
};

const Smoke: React.FC<{ t: number }> = ({ t }) => (
  <div style={abs}>
    {Array.from({ length: 7 }, (_, i) => {
      const ph = ((t + i * 21) % 150) / 150;
      const s = 200 + ph * 260;
      return <div key={i} style={{
        position: "absolute", left: R(i) * W * 0.8 + W * 0.1 + ph * 60 - s / 2, top: H * 0.62 - ph * H * 0.38 - s / 2, width: s, height: s, borderRadius: "50%",
        background: "radial-gradient(circle, rgba(70,60,60,.9), rgba(70,60,60,0) 70%)", opacity: Math.sin(ph * Math.PI) * 0.35, filter: "blur(10px)",
      }} />;
    })}
  </div>
);

const Mist: React.FC<{ t: number }> = ({ t }) => (
  <div style={abs}>
    <div style={{ position: "absolute", left: -100, right: -100, bottom: 0, height: H * 0.3, background: "linear-gradient(to top, rgba(255,255,255,.34), rgba(255,255,255,0))", transform: `translateX(${Math.sin(t / 70) * 40}px)` }} />
    <div style={{ position: "absolute", left: -100, right: -100, bottom: H * 0.1, height: H * 0.2, background: "linear-gradient(to top, rgba(255,255,255,.16), rgba(255,255,255,0))", filter: "blur(12px)", transform: `translateX(${Math.cos(t / 55) * 50}px)` }} />
  </div>
);

const Glint: React.FC<{ t: number; top: number }> = ({ t, top }) => {
  const y0 = top * H + 60;
  const span = H * 0.86 - y0;
  return (
    <div style={abs}>
      {Array.from({ length: 36 }, (_, i) => {
        const fy = R(i + 1);
        const y = y0 + fy * span;
        const w = (30 + R(i + 40) * 60) * (0.4 + fy * 1.1);
        const o = Math.pow(Math.max(0, Math.sin(t / 8 + R(i + 80) * 6)), 3) * 0.85;
        return <div key={i} style={{ position: "absolute", left: R(i + 20) * W, top: y, width: w, height: 4 + fy * 3, borderRadius: 4, background: "#fff", opacity: o }} />;
      })}
    </div>
  );
};

const Spray: React.FC<{ t: number; sx: number; sy: number }> = ({ t, sx, sy }) => (
  <div style={abs}>
    {Array.from({ length: 34 }, (_, i) => {
      const ph = ((t + i * 7) % 44) / 44;
      const x = sx * W + (R(i) - 0.5) * 420 * ph;
      const y = sy * H - (500 + R(i + 9) * 500) * ph + 1500 * ph * ph;
      const s = 8 + R(i + 30) * 16;
      return <div key={i} style={{ position: "absolute", left: x, top: y, width: s, height: s, borderRadius: "50%", background: "rgba(235,248,255,.92)", opacity: 1 - ph }} />;
    })}
  </div>
);

const Flood: React.FC<{ t: number; level: number; tone: Tone }> = ({ t, level, tone }) => {
  const mine = tone === "mine";
  const y0 = H * (1 - level);
  const pts = (off: number, amp: number) => {
    let d = "";
    for (let x = 0; x <= W + 40; x += 40) d += `${x === 0 ? "M" : "L"} ${x} ${y0 + off + Math.sin(x / 90 + t / 10 + off) * amp} `;
    return d;
  };
  const fill = (off: number, amp: number) => `${pts(off, amp)}L ${W + 40} ${H} L 0 ${H} Z`;
  return (
    <svg style={abs} width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
      <path d={fill(0, 14)} fill={mine ? "rgba(176,104,50,.62)" : "rgba(46,128,152,.74)"} />
      <path d={fill(22, 10)} fill={mine ? "rgba(235,170,100,.25)" : "rgba(120,200,220,.28)"} />
      <path d={pts(0, 14)} fill="none" stroke={mine ? "rgba(255,225,170,.6)" : "rgba(255,255,255,.55)"} strokeWidth={5} />
    </svg>
  );
};

const spiral = (j: number, r0: number) => {
  let d = "";
  for (let i = 0; i <= 80; i++) {
    const th = (i / 80) * 4 * Math.PI;
    const r = (th / (4 * Math.PI)) * r0;
    const a = th + (j * 2 * Math.PI) / 3;
    d += `${i === 0 ? "M" : "L"} ${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)} `;
  }
  return d;
};

const Swirl: React.FC<{ t: number; x: number; y: number; size: number }> = ({ t, x, y, size }) => {
  const r0 = 520 * size;
  return (
    <svg style={abs} width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
      <defs>
        <radialGradient id="swirlCore"><stop offset="0" stopColor="#06303f" stopOpacity={0.9} /><stop offset="1" stopColor="#06303f" stopOpacity={0} /></radialGradient>
      </defs>
      <g transform={`translate(${x * W} ${y * H}) scale(1 0.62)`}>
        <circle r={r0 * 0.36} fill="url(#swirlCore)" />
        <g transform={`rotate(${t * 2.4})`} opacity={0.8}>
          {[0, 1, 2].map((j) => <path key={j} d={spiral(j, r0)} fill="none" stroke="#fff" strokeWidth={9 * size} strokeLinecap="round" opacity={0.42} />)}
        </g>
      </g>
    </svg>
  );
};

const Debris: React.FC<{ t: number; p: number; x: number; y: number; size: number }> = ({ t, p, x, y, size }) => {
  const r0 = 520 * size;
  return (
    <svg style={abs} width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
      {Array.from({ length: 16 }, (_, i) => {
        const rr = r0 * (0.3 + R(i + 3) * 0.7) * (1 - 0.45 * p);
        const ang = R(i) * Math.PI * 2 + t * (0.025 + (1 - rr / r0) * 0.06);
        const cx = x * W + Math.cos(ang) * rr;
        const cy = y * H + Math.sin(ang) * rr * 0.62;
        const sc = 0.7 + (cy / H) * 0.5;
        if (i % 4 === 3) {
          return (
            <g key={i} transform={`translate(${cx} ${cy}) scale(${sc})`}>
              <rect x={-4} y={-6} width={8} height={26} fill="#5a3a1c" stroke={INK} strokeWidth={3} />
              <circle cx={0} cy={-18} r={24} fill="#3f8f2a" stroke={INK} strokeWidth={4} />
            </g>
          );
        }
        return <rect key={i} x={-34} y={-13} width={68} height={26} rx={4} fill={i % 2 ? "#a2602c" : "#6f4a2a"} stroke={INK} strokeWidth={4} transform={`translate(${cx} ${cy}) rotate(${(ang * 180) / Math.PI + 90}) scale(${sc})`} />;
      })}
    </svg>
  );
};

const Arrows: React.FC<{ t: number; y: number; dir: 1 | -1 }> = ({ t, y, dir }) => (
  <svg style={abs} width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
    {Array.from({ length: 7 }, (_, i) => {
      const x = ((((i * 190 + t * 8 * dir) % (W + 200)) + (W + 200)) % (W + 200)) - 100;
      return <path key={i} d="M -34 -34 L 8 0 L -34 34" transform={`translate(${x} ${y * H}) scale(${-dir} 1)`} fill="none" stroke="#fff" strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" opacity={0.6} />;
    })}
  </svg>
);

const Uang: React.FC<{ t: number }> = ({ t }) => (
  <svg style={abs} width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
    {[0.26, 0.5, 0.74].map((fx, i) => {
      const s = clamp((t - i * 6) / 10);
      return (
        <g key={i} opacity={s} transform={`translate(${fx * W} ${H * 0.4 + Math.sin(t / 10 + i) * 12 - (1 - s) * 40}) rotate(${(i - 1) * 14}) scale(${0.6 + 0.4 * s})`}>
          <rect x={-100} y={-50} width={200} height={100} rx={12} fill="#17c08a" stroke={INK} strokeWidth={7} />
          <circle r={28} fill="#e9fff4" stroke={INK} strokeWidth={5} />
          <text textAnchor="middle" y={13} fontSize={38} fontWeight={900} fill={INK} fontFamily="Arial, sans-serif">$</text>
        </g>
      );
    })}
  </svg>
);

// lapisan yang menempel pada latar (dibungkus <World> di Main)
export const FxWorld: React.FC<P> = ({ fx, fxp, t, p }) => (
  <>
    {has(fx, "swirl") && fxp.swirl && <Swirl t={t} x={fxp.swirl.x} y={fxp.swirl.y} size={fxp.swirl.size} />}
    {has(fx, "debris") && fxp.swirl && <Debris t={t} p={p} x={fxp.swirl.x} y={fxp.swirl.y} size={fxp.swirl.size} />}
    {has(fx, "spray") && fxp.spray && <Spray t={t} sx={fxp.spray.x} sy={fxp.spray.y} />}
  </>
);

// lapisan belakang layar (di atas latar, di bawah karakter)
export const FxBack: React.FC<P> = ({ fx, fxp, t, waterTop }) => (
  <>
    {has(fx, "haze") && <Haze t={t} />}
    {has(fx, "rays") && <Rays t={t} side={fxp.rays ?? "left"} />}
    {has(fx, "glint") && <Glint t={t} top={waterTop} />}
    {has(fx, "arrows") && fxp.arrows && <Arrows t={t} y={fxp.arrows.y} dir={fxp.arrows.dir} />}
    {has(fx, "smoke") && <Smoke t={t} />}
  </>
);

// lapisan depan (di atas karakter)
export const FxFront: React.FC<P> = ({ fx, fxp, t, p, tone }) => (
  <>
    {has(fx, "flood") && fxp.flood && <Flood t={t} level={lerp(fxp.flood[0], fxp.flood[1], p)} tone={tone} />}
    {has(fx, "mist") && <Mist t={t} />}
    {has(fx, "dust") && <Dust t={t} tone={tone} />}
    {has(fx, "uang") && <Uang t={t} />}
  </>
);
