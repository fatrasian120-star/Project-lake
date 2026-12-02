import React from "react";
import { spring } from "remotion";
import { ActorId, ActorSpec, Arms, Expr } from "./plan";
import { FONT, FPS, H, INK, W, clamp, glide, lerp } from "./kit";

type Look = { body: string; hat: "hard" | "helm" | "jerami"; hatCol: string; shoe: string };
const LOOK: Record<ActorId, Look> = {
  nelayan: { body: "#e8891d", hat: "jerami", hatCol: "#ecd58f", shoe: "#6a3d1a" },
  kru1: { body: "#f5c518", hat: "hard", hatCol: "#f7d51d", shoe: "#5a3416" },
  kru2: { body: "#e8651a", hat: "hard", hatCol: "#f7d51d", shoe: "#5a3416" },
  tambang1: { body: "#3f4d68", hat: "helm", hatCol: "#d93a2f", shoe: "#2c2018" },
  tambang2: { body: "#6b4326", hat: "helm", hatCol: "#1fa59b", shoe: "#2c2018" },
};

const stroke = (w = 8) => ({ stroke: INK, strokeWidth: w, strokeLinecap: "round" as const, strokeLinejoin: "round" as const });

const Face: React.FC<{ expr: Expr; blink: boolean }> = ({ expr, blink }) => {
  const ey = 172;
  const s = blink ? 0.12 : 1;
  const dots = (
    <g transform={`translate(0 ${ey * (1 - s)}) scale(1 ${s})`}>
      <circle cx={122} cy={ey} r={7} fill={INK} />
      <circle cx={178} cy={ey} r={7} fill={INK} />
    </g>
  );
  const line = (d: string, w = 6) => <path d={d} fill="none" {...stroke(w)} />;
  switch (expr) {
    case "kaget":
      return (
        <g>
          <circle cx={120} cy={168} r={16} fill="#fff" {...stroke(5)} />
          <circle cx={180} cy={168} r={16} fill="#fff" {...stroke(5)} />
          <circle cx={120} cy={170} r={5} fill={INK} />
          <circle cx={180} cy={170} r={5} fill={INK} />
          <ellipse cx={150} cy={212} rx={14} ry={20} fill="#3a0f1a" {...stroke(6)} />
        </g>
      );
    case "cemas":
      return (
        <g>
          {dots}
          {line("M 106 160 L 138 150")}
          {line("M 194 160 L 162 150")}
          {line("M 126 210 q 6 -9 12 0 t 12 0 t 12 0 t 12 0")}
        </g>
      );
    case "senyum":
      return (
        <g>
          {line("M 108 174 Q 122 156 136 174", 7)}
          {line("M 164 174 Q 178 156 192 174", 7)}
          {line("M 122 196 Q 150 228 178 196", 7)}
          <circle cx={100} cy={198} r={11} fill="#f4a3a3" opacity={0.55} />
          <circle cx={200} cy={198} r={11} fill="#f4a3a3" opacity={0.55} />
        </g>
      );
    case "datar":
      return (
        <g>
          <circle cx={122} cy={178} r={6} fill={INK} />
          <circle cx={178} cy={178} r={6} fill={INK} />
          {line("M 102 168 L 142 168", 9)}
          {line("M 158 168 L 198 168", 9)}
          {line("M 132 212 Q 150 205 168 212")}
        </g>
      );
    case "nyengir":
      return (
        <g>
          {line("M 108 174 Q 122 156 136 174", 7)}
          {line("M 164 174 Q 178 156 192 174", 7)}
          <path d="M 116 194 Q 150 236 184 194 Z" fill="#fff" {...stroke(6)} />
          {line("M 150 200 L 150 222", 4)}
        </g>
      );
    case "bingung":
      return (
        <g>
          {dots}
          {line("M 106 150 Q 122 138 138 152")}
          {line("M 162 158 L 194 158")}
          {line("M 130 208 q 6 -7 12 0 t 12 0 t 12 0")}
        </g>
      );
    default:
      return (
        <g>
          {dots}
          {line("M 134 206 Q 150 216 166 206")}
        </g>
      );
  }
};

const HANDS: Record<Arms, { l: [number, number, number, number]; r: [number, number, number, number] }> = {
  turun: { l: [66, 360, 62, 420], r: [234, 360, 238, 420] },
  naik: { l: [50, 270, 45, 215], r: [250, 270, 255, 215] },
  tunjuk: { l: [66, 360, 62, 420], r: [260, 285, 308, 290] },
  pegang: { l: [80, 360, 112, 394], r: [220, 360, 188, 394] },
};

const Hat: React.FC<{ look: Look }> = ({ look }) => {
  if (look.hat === "jerami") {
    return (
      <g>
        <path d="M 86 128 C 86 70 214 70 214 128 Z" fill={look.hatCol} {...stroke(8)} />
        <ellipse cx={150} cy={130} rx={112} ry={20} fill={look.hatCol} {...stroke(8)} />
        <path d="M 90 118 Q 150 104 210 118" fill="none" stroke="#b98e3a" strokeWidth={8} strokeLinecap="round" />
      </g>
    );
  }
  return (
    <g>
      <path d="M 72 134 C 70 56 230 56 228 134 Z" fill={look.hatCol} {...stroke(8)} />
      <rect x={58} y={126} width={184} height={20} rx={10} fill={look.hatCol} {...stroke(8)} />
      <path d="M 150 62 L 150 124" fill="none" {...stroke(6)} />
      {look.hat === "helm" && (
        <g>
          <circle cx={150} cy={96} r={20} fill="#fff6c8" opacity={0.55} />
          <circle cx={150} cy={96} r={11} fill="#fff1a0" {...stroke(5)} />
        </g>
      )}
    </g>
  );
};

type StickProps = { id: ActorId; expr: Expr; arms: Arms; t: number; walk: boolean; sit: boolean; mark?: "?" | "!"; seed: number };
export const Stick: React.FC<StickProps> = ({ id, expr, arms, t, walk, sit, mark, seed }) => {
  const look = LOOK[id];
  const gid = `bg_${id}`;
  const breathe = 1 + 0.012 * Math.sin(t / 9 + seed);
  const bob = Math.sin(t / 9 + 1 + seed) * 2;
  const trem = expr === "kaget" ? Math.sin(t * 1.9) * 2.2 : 0;
  const ph = walk ? Math.sin(t / 3.2) : 0;
  const bounce = walk ? -Math.abs(ph) * 10 : 0;
  const blink = (t + seed * 37) % 110 < 4;
  const hand = HANDS[arms];
  const wig = expr === "kaget" && arms === "naik" ? Math.sin(t * 1.7) * 4 : 0;
  const leg = (hx: number, a: number) => {
    const fx = hx + Math.sin(a) * 165;
    const fy = 430 + Math.cos(a) * 165;
    return { fx, fy, d: `M ${hx} 430 L ${fx} ${fy}` };
  };
  const lg = leg(120, ph * 0.5);
  const rg = leg(180, -ph * 0.5);
  const arm = (a: [number, number, number, number], sx: number, dx: number) => (
    <g>
      <path d={`M ${sx} 300 Q ${a[0]} ${a[1]} ${a[2] + dx} ${a[3]}`} fill="none" stroke="#8b4a1c" strokeWidth={8} strokeLinecap="round" />
      <circle cx={a[2] + dx} cy={a[3]} r={11} fill={INK} />
    </g>
  );
  return (
    <svg width="100%" height="100%" viewBox="0 0 300 620" style={{ overflow: "visible" }}>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity={0.28} />
          <stop offset="0.45" stopColor="#fff" stopOpacity={0} />
          <stop offset="1" stopColor="#000" stopOpacity={0.22} />
        </linearGradient>
        <filter id="shadowBlur"><feGaussianBlur stdDeviation="7" /></filter>
      </defs>
      {!sit && <ellipse cx={150} cy={602} rx={100} ry={15} fill="rgba(12,6,24,.38)" filter="url(#shadowBlur)" />}
      <g transform={`translate(${trem} ${bounce})`}>
        {!sit && (
          <g>
            <path d={lg.d} fill="none" {...stroke(9)} />
            <path d={rg.d} fill="none" {...stroke(9)} />
            <ellipse cx={lg.fx - 4} cy={lg.fy + 6} rx={21} ry={9} fill={look.shoe} {...stroke(5)} />
            <ellipse cx={rg.fx + 4} cy={rg.fy + 6} rx={21} ry={9} fill={look.shoe} {...stroke(5)} />
          </g>
        )}
        <g transform={`translate(0 ${430 * (1 - breathe)}) scale(1 ${breathe})`}>
          <ellipse cx={150} cy={330} rx={66} ry={98} fill={look.body} {...stroke(8)} />
          <ellipse cx={150} cy={330} rx={66} ry={98} fill={`url(#${gid})`} />
        </g>
        {arm(hand.l, 92, -wig)}
        {arm(hand.r, 208, wig)}
        <g transform={`translate(0 ${bob})`}>
          <circle cx={150} cy={152} r={80} fill="#fbf7ee" {...stroke(8)} />
          <Face expr={expr} blink={blink} />
          <Hat look={look} />
          {mark && (
            <text x={150} y={22} textAnchor="middle" fontSize={92} fontWeight={900} fontFamily={FONT} fill="#ffd23f" stroke={INK} strokeWidth={10}
              style={{ paintOrder: "stroke" }} transform={`rotate(${Math.sin(t / 7) * 6} 150 0)`}>{mark}</text>
          )}
        </g>
        {sit && (
          <g>
            <path d="M 200 396 L 336 170" fill="none" stroke="#4a3320" strokeWidth={6} strokeLinecap="round" />
            <path d={`M 336 170 L ${340 + Math.sin(t / 12) * 3} 330`} fill="none" stroke={INK} strokeWidth={2.5} />
            <circle cx={340 + Math.sin(t / 12) * 3} cy={334} r={7} fill="#e23a2a" {...stroke(3)} />
            <path d="M -40 392 L 340 392 L 304 474 L -4 474 Z" fill="#e08a1e" {...stroke(8)} />
            <rect x={-30} y={392} width={360} height={16} fill="#a85d12" {...stroke(5)} />
            <path d="M 20 440 L 280 440" fill="none" stroke="#a85d12" strokeWidth={5} opacity={0.8} />
          </g>
        )}
      </g>
    </svg>
  );
};

export const Actor: React.FC<{ spec: ActorSpec; t: number; p: number; groundY: number; filter: string }> = ({ spec, t, p, groundY, filter }) => {
  const k = (spec.s ?? 1) * 0.9;
  const x = lerp(spec.x, spec.x1 ?? spec.x, glide(p)) * W;
  const feetY = (spec.y ?? groundY) * H;
  const tt = t - (spec.delay ?? 0);
  if (tt < 0) return null;
  const sp = spring({ frame: tt, fps: FPS, config: { damping: 12, mass: 0.6 } });
  const sc = 0.72 + 0.28 * sp;
  const seed = spec.x * 10 + (spec.delay ?? 0);
  const sitMove = spec.sit ? `translateY(${Math.sin(t / 16) * 7}px) rotate(${Math.sin(t / 22) * 1.6}deg)` : "";
  return (
    <div
      style={{
        position: "absolute",
        left: x - 150 * k,
        top: feetY - 600 * k,
        width: 300 * k,
        height: 620 * k,
        opacity: clamp(tt / 5),
        filter,
        transformOrigin: "50% 97%",
        transform: `scale(${sc}) ${sitMove} scaleX(${spec.flip ? -1 : 1})`,
      }}
    >
      <Stick id={spec.id} expr={spec.expr} arms={spec.arms ?? "turun"} t={t} walk={!!spec.walk} sit={!!spec.sit} mark={spec.mark} seed={seed} />
    </div>
  );
};
