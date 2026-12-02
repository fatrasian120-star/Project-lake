import React from "react";
import { spring } from "remotion";
import { ActorId, ActorSpec, Arms, Expr, Tone } from "./plan";
import { FONT, FPS, H, INK, W, clamp, glide, lerp } from "./kit";

type Look = { body: string; hat: "hard" | "helm" | "jerami"; hatCol: string; shoe: string; stripe: boolean; pants: string };
const LOOK: Record<ActorId, Look> = {
  nelayan: { body: "#e8891d", hat: "jerami", hatCol: "#ecd58f", shoe: "#6a3d1a", stripe: false, pants: "#6b5636" },
  kru1: { body: "#f5c518", hat: "hard", hatCol: "#f7d51d", shoe: "#5a3416", stripe: true, pants: "#2b3a58" },
  kru2: { body: "#e8651a", hat: "hard", hatCol: "#f7d51d", shoe: "#5a3416", stripe: true, pants: "#2b3a58" },
  tambang1: { body: "#3f7fd0", hat: "helm", hatCol: "#d93a2f", shoe: "#2c2018", stripe: false, pants: "#34343f" },
  tambang2: { body: "#b6692a", hat: "helm", hatCol: "#1fa59b", shoe: "#2c2018", stripe: false, pants: "#46372a" },
};

const LIGHT: Record<Tone, { rim: string; sh: string; amb: string; ambA: number }> = {
  day: { rim: "rgba(255,248,225,.8)", sh: "20,30,10", amb: "255,200,120", ambA: 0.06 },
  golden: { rim: "rgba(255,185,100,.95)", sh: "60,25,5", amb: "255,150,70", ambA: 0.16 },
  mine: { rim: "rgba(255,170,90,.9)", sh: "20,8,0", amb: "255,140,60", ambA: 0.14 },
  indoor: { rim: "rgba(255,244,214,.75)", sh: "50,30,10", amb: "255,210,150", ambA: 0.08 },
};

const arc = (cx: number, cy: number, rx: number, ry: number, a1: number, a2: number) => {
  const p = (d: number) => `${(cx + rx * Math.cos((d * Math.PI) / 180)).toFixed(1)} ${(cy + ry * Math.sin((d * Math.PI) / 180)).toFixed(1)}`;
  return `M ${p(a1)} A ${rx} ${ry} 0 0 1 ${p(a2)}`;
};

const stroke = (w = 8) => ({ stroke: INK, strokeWidth: w, strokeLinecap: "round" as const, strokeLinejoin: "round" as const });

const Face: React.FC<{ expr: Expr; blink: boolean; look: number }> = ({ expr, blink, look }) => {
  const ey = 172;
  const s = blink ? 0.12 : 1;
  const dots = (
    <g transform={`translate(${look} ${ey * (1 - s)}) scale(1 ${s})`}>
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
  turun: { l: [52, 350, 46, 428], r: [248, 350, 254, 428] },
  naik: { l: [40, 265, 38, 195], r: [260, 265, 262, 195] },
  tunjuk: { l: [52, 350, 46, 428], r: [270, 282, 314, 288] },
  pegang: { l: [66, 362, 114, 408], r: [234, 362, 186, 408] },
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
      <ellipse cx={116} cy={90} rx={26} ry={9} fill="#fff" opacity={0.38} transform="rotate(-18 116 90)" />
      {look.hat === "helm" && (
        <g>
          <circle cx={150} cy={96} r={20} fill="#fff6c8" opacity={0.55} />
          <circle cx={150} cy={96} r={11} fill="#fff1a0" {...stroke(5)} />
        </g>
      )}
    </g>
  );
};

type StickProps = { id: ActorId; expr: Expr; arms: Arms; t: number; walk: boolean; sit: boolean; mark?: "?" | "!"; seed: number; tone: Tone; flip: boolean };
export const Stick: React.FC<StickProps> = ({ id, expr, arms, t, walk, sit, mark, seed, tone, flip }) => {
  const look = LOOK[id];
  const gid = `bg_${id}`;
  const hid = `hd_${id}`;
  const cid = `bc_${id}`;
  const lt = LIGHT[tone];
  const litLeft = !flip; // cahaya dari kiri layar; wrapper di-flip, jadi gambar sisi sebaliknya
  const sway = walk ? 0 : Math.sin(t / 30 + seed) * 1.2;
  const swing = arms === "turun" ? Math.sin(t / 13 + seed) * 3 : 0;
  const look2 = Math.sin(t / 40 + seed) * 1.6;
  const breathe = 1 + 0.012 * Math.sin(t / 9 + seed);
  const bob = Math.sin(t / 9 + 1 + seed) * 2;
  const trem = expr === "kaget" ? Math.sin(t * 1.9) * 2.2 : 0;
  const ph = walk ? Math.sin(t / 3.2) : 0;
  const bounce = walk ? -Math.abs(ph) * 10 : 0;
  const blink = (t + seed * 37) % 110 < 4;
  const hand0 = HANDS[arms];
  const up = sit && arms === "pegang" ? -26 : 0;
  const hand = { l: [hand0.l[0], hand0.l[1] + up, hand0.l[2], hand0.l[3] + up] as [number, number, number, number], r: [hand0.r[0], hand0.r[1] + up, hand0.r[2], hand0.r[3] + up] as [number, number, number, number] };
  const wig = expr === "kaget" && arms === "naik" ? Math.sin(t * 1.7) * 4 : 0;
  const leg = (hx: number, a: number) => {
    const fx = hx + Math.sin(a) * 190;
    const fy = 440 + Math.cos(a) * 190;
    return { fx, fy, d: `M ${hx} 440 L ${fx} ${fy}` };
  };
  const lg = leg(116, ph * 0.5);
  const rg = leg(184, -ph * 0.5);
  const arm = (a: [number, number, number, number], sx: number, dx: number) => {
    const d = `M ${sx} 298 Q ${a[0]} ${a[1]} ${a[2] + dx} ${a[3]}`;
    return (
      <g>
        <path d={d} fill="none" stroke={INK} strokeWidth={25} strokeLinecap="round" />
        <path d={d} fill="none" stroke={look.body} strokeWidth={16} strokeLinecap="round" />
        <circle cx={a[2] + dx} cy={a[3]} r={16} fill="#fbf7ee" {...stroke(6)} />
      </g>
    );
  };
  return (
    <svg width="100%" height="100%" viewBox="0 0 300 660" style={{ overflow: "visible" }}>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity={0.28} />
          <stop offset="0.45" stopColor="#fff" stopOpacity={0} />
          <stop offset="1" stopColor="#000" stopOpacity={0.24} />
        </linearGradient>
        <radialGradient id={hid} cx={litLeft ? 0.32 : 0.68} cy="0.3" r="0.85">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.65" stopColor="#fbf7ee" />
          <stop offset="1" stopColor="#e3d8c4" />
        </radialGradient>
        <clipPath id={cid}><ellipse cx={150} cy={325} rx={76} ry={104} /></clipPath>
        <filter id="shadowBlur"><feGaussianBlur stdDeviation="10" /></filter>
        <filter id="shadowTight"><feGaussianBlur stdDeviation="4" /></filter>
      </defs>
      {!sit && (
        <g>
          <ellipse cx={150 + (litLeft ? 40 : -40)} cy={642} rx={150} ry={22} fill={`rgba(${lt.sh},.38)`} filter="url(#shadowBlur)" />
          <ellipse cx={150} cy={641} rx={80} ry={11} fill={`rgba(${lt.sh},.65)`} filter="url(#shadowTight)" />
        </g>
      )}
      {sit && (
        <g>
          <ellipse cx={150} cy={486} rx={185} ry={16} fill="rgba(0,28,40,.35)" filter="url(#shadowBlur)" />
          {[0, 1].map((k) => {
            const ph2 = ((t + k * 30) % 60) / 60;
            return <ellipse key={k} cx={150} cy={488} rx={180 + ph2 * 80} ry={13 + ph2 * 9} fill="none" stroke="rgba(255,255,255,.55)" strokeWidth={4} opacity={1 - ph2} />;
          })}
        </g>
      )}
      <g transform={`translate(${trem} ${bounce}) rotate(${sway} 150 640)`}>
        {!sit && (
          <g>
            <path d={lg.d} fill="none" stroke={INK} strokeWidth={31} strokeLinecap="round" />
            <path d={rg.d} fill="none" stroke={INK} strokeWidth={31} strokeLinecap="round" />
            <path d={lg.d} fill="none" stroke={look.pants} strokeWidth={21} strokeLinecap="round" />
            <path d={rg.d} fill="none" stroke={look.pants} strokeWidth={21} strokeLinecap="round" />
            <ellipse cx={lg.fx - 5} cy={lg.fy + 8} rx={30} ry={14} fill={look.shoe} {...stroke(6)} />
            <ellipse cx={rg.fx + 5} cy={rg.fy + 8} rx={30} ry={14} fill={look.shoe} {...stroke(6)} />
          </g>
        )}
        <g transform={`translate(0 ${440 * (1 - breathe)}) scale(1 ${breathe})`}>
          <ellipse cx={150} cy={325} rx={76} ry={104} fill={look.body} {...stroke(9)} />
          <ellipse cx={150} cy={325} rx={76} ry={104} fill={`url(#${gid})`} />
          <ellipse cx={150} cy={325} rx={76} ry={104} fill={`rgba(${lt.amb},${lt.ambA})`} />
          <g clipPath={`url(#${cid})`}>
            {look.stripe && (
              <g>
                <rect x={60} y={300} width={180} height={16} fill="#e9edf2" opacity={0.92} />
                <rect x={60} y={330} width={180} height={16} fill="#e9edf2" opacity={0.92} />
              </g>
            )}
            <rect x={60} y={396} width={180} height={16} fill="#25252e" />
            <rect x={138} y={393} width={24} height={22} rx={4} fill="#d8b24a" {...stroke(4)} />
          </g>
          <path d={litLeft ? arc(150, 325, 68, 96, 120, 240) : arc(150, 325, 68, 96, -60, 60)} fill="none" stroke={lt.rim} strokeWidth={8} strokeLinecap="round" />
        </g>
        {arm(hand.l, 80, -wig + swing)}
        {arm(hand.r, 220, wig - swing)}
        <g transform={`translate(0 ${bob})`}>
          <circle cx={150} cy={152} r={82} fill={`url(#${hid})`} {...stroke(9)} />
          <circle cx={150} cy={152} r={82} fill={`rgba(${lt.amb},${lt.ambA * 0.8})`} />
          <path d={litLeft ? arc(150, 152, 74, 74, 128, 232) : arc(150, 152, 74, 74, -52, 52)} fill="none" stroke={lt.rim} strokeWidth={8} strokeLinecap="round" />
          <Face expr={expr} blink={blink} look={look2} />
          <Hat look={look} />
          {mark && (
            <text x={150} y={20} textAnchor="middle" fontSize={96} fontWeight={900} fontFamily={FONT} fill="#ffd23f" stroke={INK} strokeWidth={10}
              style={{ paintOrder: "stroke" }} transform={`rotate(${Math.sin(t / 7) * 6} 150 0)`}>{mark}</text>
          )}
        </g>
        {sit && (
          <g>
            <path d="M 210 400 L 346 170" fill="none" stroke="#4a3320" strokeWidth={7} strokeLinecap="round" />
            <path d={`M 346 170 L ${350 + Math.sin(t / 12) * 3} 336`} fill="none" stroke={INK} strokeWidth={2.5} />
            <circle cx={350 + Math.sin(t / 12) * 3} cy={340} r={8} fill="#e23a2a" {...stroke(3)} />
            <path d="M -50 398 L 350 398 L 312 482 L -12 482 Z" fill="#e08a1e" {...stroke(9)} />
            <rect x={-40} y={398} width={380} height={18} fill="#a85d12" {...stroke(5)} />
            <path d="M 14 448 L 288 448" fill="none" stroke="#a85d12" strokeWidth={5} opacity={0.8} />
          </g>
        )}
      </g>
    </svg>
  );
};

export const Actor: React.FC<{ spec: ActorSpec; t: number; p: number; groundY: number; filter: string; tone: Tone }> = ({ spec, t, p, groundY, filter, tone }) => {
  const k = (spec.s ?? 1) * 1.15;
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
        top: feetY - 640 * k,
        width: 300 * k,
        height: 660 * k,
        opacity: clamp(tt / 5),
        filter,
        transformOrigin: "50% 97%",
        transform: `scale(${sc}) ${sitMove} scaleX(${spec.flip ? -1 : 1})`,
      }}
    >
      <Stick id={spec.id} expr={spec.expr} arms={spec.arms ?? "turun"} t={t} walk={!!spec.walk} sit={!!spec.sit} mark={spec.mark} seed={seed} tone={tone} flip={!!spec.flip} />
    </div>
  );
};
