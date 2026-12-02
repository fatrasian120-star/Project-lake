// Timeline "Lubang 14 Inci yang Menelan Danau" (Lake Peigneur 1980): 26 shot, 2915 frame @ 30 fps = 97.16 s.
// Dikunci ke video/lake-peigneur/voice/beats.json + words.json (komentar di tiap baris = id shot di shots.json).
// Tata kamera mengikuti skill/references/reports/motion.md: push-in pelan, glide smootherstep, cut keras pada lompatan besar,
// entakan 7 frame pada kata pukulan, flash putih 4 frame setelah hook.
import { LightName } from "./lights";

export const FPS = 30;
export const TOTAL = 2915;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export type SetKind = "lake" | "mine";
export type ShotDef = { id: number; a: number; b: number; light: LightName; kind: SetKind; sunAz?: number; sunEl?: number };

export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 63, light: "golden", kind: "lake" }, // 1a
  { id: 2, a: 63, b: 144, light: "golden", kind: "lake" }, // 1b
  { id: 3, a: 144, b: 270, light: "day", kind: "lake" }, // 2a
  { id: 4, a: 270, b: 408, light: "day", kind: "lake" }, // 2b
  { id: 5, a: 408, b: 609, light: "night", kind: "mine" }, // 2c
  { id: 6, a: 609, b: 738, light: "day", kind: "lake" }, // 3a
  { id: 7, a: 738, b: 807, light: "day", kind: "lake" }, // 3b
  { id: 8, a: 807, b: 888, light: "day", kind: "lake" }, // 3c
  { id: 9, a: 888, b: 951, light: "day", kind: "lake" }, // 3d
  { id: 10, a: 951, b: 1098, light: "night", kind: "mine" }, // 3e
  { id: 11, a: 1098, b: 1188, light: "night", kind: "mine" }, // 3f
  { id: 12, a: 1188, b: 1332, light: "night", kind: "mine" }, // 3g
  { id: 13, a: 1332, b: 1398, light: "day", kind: "lake" }, // 4a
  { id: 14, a: 1398, b: 1566, light: "day", kind: "lake" }, // 4b
  { id: 15, a: 1566, b: 1728, light: "day", kind: "lake" }, // 4c
  { id: 16, a: 1728, b: 1842, light: "day", kind: "lake" }, // 5a
  { id: 17, a: 1842, b: 1956, light: "day", kind: "lake" }, // 5b
  { id: 18, a: 1956, b: 2052, light: "day", kind: "lake" }, // 6a
  { id: 19, a: 2052, b: 2166, light: "day", kind: "lake" }, // 6b
  { id: 20, a: 2166, b: 2277, light: "day", kind: "lake" }, // 6c
  { id: 21, a: 2277, b: 2340, light: "day", kind: "lake" }, // 7a
  { id: 22, a: 2340, b: 2406, light: "day", kind: "lake" }, // 7b
  { id: 23, a: 2406, b: 2520, light: "day", kind: "lake" }, // 7c
  { id: 24, a: 2520, b: 2679, light: "day", kind: "lake" }, // 7d
  { id: 25, a: 2679, b: 2811, light: "golden", kind: "lake" }, // 8a
  { id: 26, a: 2811, b: TOTAL, light: "golden", kind: "lake" }, // 8b
];

// crossfade 6 frame saat pindah antara set danau dan set tambang
export const XFADE: Record<number, number> = { 5: 6, 6: 6, 10: 6, 13: 6 };
export const FLASH_AT = 133; // tepat sebelum beat 2 (setting) dimulai di frame 145

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) {
      return [
        { id: s.id - 1, alpha: 1 },
        { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) },
      ];
    }
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// shot yang memperlihatkan rig (3a-3d dan 4a)
export const RIG_IDS = [6, 7, 8, 9, 13];
export const LAKE_CAST_IDS = [1, 2, 3, 4, 16, 17, 25, 26];
export const MINE_CAST_IDS = [10, 11, 12];

export type WorldState = {
  id: number; f: number; t: number; u: number;
  setKind: SetKind; showRig: boolean; showBoat: boolean; showStars: boolean; showMoon: boolean; flood: number;
};

export const boatBob = (t: number) => 0.025 * Math.sin(t * 1.7);

export const worldState = (id: number, f: number): WorldState => {
  const s = SHOTS[id - 1];
  const u = clamp01((f - s.a) / Math.max(1, s.b - s.a));
  const t = f / FPS;
  const flood = id === 10 ? lerp(0.15, 0.6, u) : id === 11 ? lerp(0.6, 0.8, u) : id === 12 ? lerp(0.8, 1, u) : 0;
  return {
    id, f, t, u, setKind: s.kind,
    showRig: RIG_IDS.includes(id), showBoat: s.kind === "lake" && !RIG_IDS.includes(id),
    showStars: false, showMoon: false, flood,
  };
};

// ---------------- Camera engine ----------------
export type CamPose = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<CamPose> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };

const mix = (a: CamPose, b: CamPose, k: number): CamPose => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3,
  look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k,
  roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): CamPose => ({ fov: 38, roll: 0, ...c });
const run = (keys: Key[], f: number): CamPose => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 22)));
  }
  return cur;
};
const T = (f: number) => f / FPS;

/** faktor push-in sejak f0: subjek membesar ~rate per frame; punch menambah laju selama n frame pertama */
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 28) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 7, (n - i - 0.5) / 7));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<CamPose> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });

// ---- Hero shot (Fase 1 look-dev) ----
// Shot 4 (2b, f270-408): nelayan di perahu + tiang ukur 3 m. Wide pelan, lalu glide rendah ke arah nelayan.
const S4a = (f: number) => dolly([1.5, 1.3, 3.6], [0.2, 0.75, -2.2], pushK(f, 270, 0.0025, 0.005, 20), { fov: 38, roll: -0.02 });
const S4b = (f: number) => dolly([-0.9, 0.85, 0.9], [0.2, 0.55, -2.2], pushK(f, 330, 0.003), { fov: 34, roll: 0.035 });
// Shot 7 (3b, f738-807): mata bor tersangkut, kamera dekat di dek rig, push-in cepat.
const S7a = (f: number) => dolly([1.7, 1.55, -4.6], [0.0, 1.0, -8.0], pushK(f, 738, 0.003, 0.008, 20), { fov: 34, roll: -0.04 });
// Shot 10 (3e, f951-1098): penambang melihat air merembes; tracking lorong lalu sudut rendah ke genangan.
const S10a = (f: number) => dolly([0.2, 1.2, 1.2], [0.1, 0.95, -6.0], pushK(f, 951, 0.0025), { fov: 38, roll: 0.02 });
const S10b = (f: number) => dolly([-0.5, 0.55, -2.6], [0.6, 0.2, -6.0], pushK(f, 1020, 0.003), { fov: 36, roll: -0.05 });

const HERO: Record<number, Key[]> = {
  4: [{ f: 270, s: S4a }, { f: 330, dur: 24, s: S4b }],
  7: [{ f: 738, s: S7a }],
  10: [{ f: 951, s: S10a }, { f: 1020, dur: 22, s: S10b }],
};

// kamera sementara untuk shot yang belum dikerjakan (diganti per shot di fase berikutnya)
const gen = (s: ShotDef): Key[] => {
  if (s.kind === "mine") return [{ f: s.a, s: (f) => dolly([0.2, 1.2, 1.2], [0.1, 0.95, -6], pushK(f, s.a, 0.0025), { fov: 38 }) }];
  if (RIG_IDS.includes(s.id)) return [{ f: s.a, s: (f) => dolly([1.9, 1.8, -4.4], [0, 2.2, -8], pushK(f, s.a, 0.002), { fov: 38 }) }];
  return [{ f: s.a, s: (f) => dolly([1.5, 1.3, 3.6], [0.2, 0.9, -2.2], pushK(f, s.a, 0.002), { fov: 38 }) }];
};
const CAMS: Record<number, Key[]> = {};
for (const s of SHOTS) CAMS[s.id] = HERO[s.id] ?? gen(s);

// Entakan kamera pada kata pukulan: [detik, kekuatan]
const KICKS: [number, number][] = [
  [2.1, 0.9],   // "menelan"
  [24.8, 1.1],  // "tersangkut"
  [25.4, 1.0],
  [45.2, 1.4],  // "tenggelam"
  [78.9, 1.1],  // "terbukti" (stempel)
];

export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};

export const camAt = (id: number, f: number): CamPose => {
  const c = run(CAMS[id] ?? CAMS[1], f), a = kickAt(T(f));
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return {
    ...c,
    look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m],
    roll: c.roll + a * 0.004,
  };
};

export const dofAt = (f: number): { cInf: number; focus?: (frame: number) => V3 } => {
  const s = shotAt(f);
  if (s.id === 4 && f >= 330) return { cInf: 12 };
  if (s.id === 7 || s.id === 10) return { cInf: 10 };
  return { cInf: 4.5 };
};
