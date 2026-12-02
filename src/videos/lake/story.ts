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
export const RIG_IDS = [6, 7, 8, 9, 13, 14];
export const RIG_CREW_IDS = [6, 7, 8, 9];
export const WHIRL_IDS = [13, 14, 15];
export const WHIRL_FX_IDS = [13, 14, 15, 16, 17];
export const TUB_IDS = [18, 19, 20];
export const SHORE_CAST_IDS = [21, 22, 23, 24];
export const LAKE_CAST_IDS = [1, 2, 3, 4, 16, 17, 25, 26];
export const MINE_CAST_IDS = [10, 11, 12];

export type WorldState = {
  id: number; f: number; t: number; u: number;
  setKind: SetKind; showRig: boolean; showBoat: boolean; showStars: boolean; showMoon: boolean; flood: number;
  rig: { y: number; rx: number; rz: number; sx: number };
  tub: { lvl: number; drain: number; plugVis: boolean; plugLift: number }; gaugeY: number;
};

// ---------------- Fase 2 (beat 3-4): rig bergetar lalu tenggelam, pusaran, tongkang, kanal ----------------
export const SINK_F0 = 1352; // "tenggelam" ~ f1356 (entakan 45.2 dtk)
export const SINK_F1 = 1442;
export const WHIRL_F0 = 1345;

const shakeAmp = (id: number, f: number) =>
  id === 7 ? 0.6 * smooth((f - 738) / 20) : id === 8 ? 1.0 : id === 9 ? 1.2 : id === 13 && f < SINK_F0 ? 1.3 : 0;

export const rigPose = (id: number, f: number) => {
  const a = shakeAmp(id, f);
  let y = 0, rx = 0, rz = 0.008 * a * Math.sin(f * 2.3);
  const sx = 0.03 * a * Math.sin(f * 3.1 + 1);
  if (id === 13 || id === 14) {
    const e = clamp01((f - SINK_F0) / (SINK_F1 - SINK_F0));
    y = -10.8 * e * e; rz += 0.22 * smooth(e * 1.2); rx = 0.07 * e;
  }
  return { y, rx, rz, sx };
};

/** ukuran pusaran (meter), 0 = belum ada; mengecil lagi di shot 16-17 */
export const whirlSize = (f: number) =>
  f < WHIRL_F0 ? 0 : f < 1728 ? 3 + 12 * smooth((f - WHIRL_F0) / 120) : 15 * (1 - smooth((f - 1728) / 228));

/** bak mandi (shot 18-20): sumbat dicabut ~f2018-2046, air surut, lubang bergaris garam melebar */
export const tubPose = (f: number) => ({
  lvl: f < 2030 ? 0.62 : 0.62 - 0.57 * smooth((f - 2030) / 230),
  drain: f < 2030 ? 0 : 0.09 + 0.55 * smooth((f - 2052) / 225),
  plugVis: f < 2048,
  plugLift: f < 2018 ? 0 : 1.2 * easeOut((f - 2018) / 28),
});
/** tiang ukur tenggelam di shot 25-26: danau yang dangkal kini dalam */
export const gaugeY = (id: number, f: number) => (id === 25 || id === 26 ? -2.7 * smooth((f - 2700) / 100) : 0);

/** 13 tongkang (i 0-12) + 4 pohon hanyut (i 13-16) berputar masuk ke pusaran di shot 14 */
export const DRIFT_N = 17;
export const driftPose = (i: number, f: number) => {
  const tree = i >= 13, j = tree ? i - 13 : i;
  const R0 = tree ? 6.5 + j * 0.9 : 3.2 + (j % 5) * 1.15;
  const th0 = (tree ? 0.9 : 0) + i * 2.399;
  const start = 1402 + (tree ? 18 + j * 14 : j * 8.5);
  const u = clamp01((f - start) / 85);
  const r = R0 * (1 - 0.92 * Math.pow(u, 2.2));
  const th = th0 + (0.5 * (f - 1398)) / 30 + 5.0 * u * u;
  const sink = smooth((u - 0.7) / 0.3);
  return {
    x: r * Math.cos(th), z: -8 + r * Math.sin(th),
    y: 0.03 * Math.sin(f * 0.2 + i) - 1.8 * sink,
    ry: tree ? 0 : -th - Math.PI / 2, rz: (i % 2 ? 1 : -1) * 0.9 * sink, s: 1 - 0.4 * sink,
  };
};

/** chevron panah di kanal (x 30..46) yang bergerak MENUJU danau (arah -x): kanal mengalir terbalik */
export const chevronX = (f: number, k: number) => 46 - ((((f - 1566) * 0.28 + k * 1.6) % 16) + 16) % 16;

export const boatBob = (t: number) => 0.025 * Math.sin(t * 1.7);

export const worldState = (id: number, f: number): WorldState => {
  const s = SHOTS[id - 1];
  const u = clamp01((f - s.a) / Math.max(1, s.b - s.a));
  const t = f / FPS;
  const flood = id === 10 ? lerp(0.15, 0.6, u) : id === 11 ? lerp(0.6, 0.8, u) : id === 12 ? lerp(0.8, 1, u) : 0;
  return {
    id, f, t, u, setKind: s.kind,
    showRig: RIG_IDS.includes(id), showBoat: s.kind === "lake" && !RIG_IDS.includes(id) && !WHIRL_IDS.includes(id) && !TUB_IDS.includes(id),
    showStars: false, showMoon: false, flood, rig: rigPose(id, f), tub: tubPose(f), gaugeY: gaugeY(id, f),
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
const S4a = (f: number) => dolly([2.4, 1.6, 5.8], [0.2, 0.8, -2.2], pushK(f, 270, 0.0025, 0.005, 20), { fov: 46, roll: -0.02 });
const S4b = (f: number) => dolly([-0.4, 0.95, 1.6], [-0.2, 0.6, -2.2], pushK(f, 350, 0.003), { fov: 34, roll: 0.035 });
// Shot 7 (3b, f738-807): mata bor tersangkut, kamera dekat di dek rig, push-in cepat.
const S7a = (f: number) => dolly([2.7, 1.8, -4.0], [0.0, 1.5, -8.0], pushK(f, 738, 0.003, 0.008, 20), { fov: 40, roll: -0.04 });
// Shot 10 (3e, f951-1098): penambang melihat air merembes; tracking lorong lalu sudut rendah ke genangan.
const S10a = (f: number) => dolly([0.2, 1.2, 1.2], [0.1, 0.95, -6.0], pushK(f, 951, 0.0025), { fov: 38, roll: 0.02 });
const S10b = (f: number) => dolly([-0.5, 0.55, -2.6], [0.6, 0.2, -6.0], pushK(f, 1020, 0.003), { fov: 36, roll: -0.05 });

// ---- Fase 2: beat 3-4 ----
// Shot 6 (3a): rig bekerja di atas danau, wide dari sisi perahu, push-in pelan.
const S6 = (f: number) => dolly([4.4, 1.7, 0.2], [0.0, 3.9, -8.0], pushK(f, 609, 0.0018), { fov: 46, roll: -0.02 });
// Shot 8 (3c): suara aneh; kamera dekat dek, entakan kecil dari tremor rig.
const S8 = (f: number) => dolly([-0.7, 1.5, -3.4], [-0.6, 1.4, -6.6], pushK(f, 807, 0.004, 0.008, 16), { fov: 36, roll: 0.03 });
// Shot 9 (3d): kru berlari ke kanan; kamera ikut (tracking).
const S9 = (f: number): Shot => {
  const cx = lerp(-0.2, 2.4, smooth((f - 888) / 63));
  return { pos: [cx - 0.5, 1.45, -3.2], look: [cx + 0.5, 1.3, -6.5], fov: 42, roll: -0.03 };
};
// Shot 11-12 (3f-3g): genangan melebar, sudut rendah lalu push-in ke wajah penambang.
const S11 = (f: number) => dolly([-0.35, 0.6, -1.2], [0.5, 0.25, -6.8], pushK(f, 1098, 0.003), { fov: 36, roll: -0.06 });
const S12 = (f: number) => dolly([0.5, 1.25, -2.4], [0.55, 1.1, -5.6], pushK(f, 1188, 0.0035, 0.006, 22), { fov: 34, roll: 0.04 });
// Shot 13 (4a): rig mulai tenggelam, wide tinggi dari samping.
const S13 = (f: number) => dolly([8.2, 3.2, 3.8], [0, 4.4, -8], pushK(f, 1332, 0.0015), { fov: 50, roll: 0.03 });
// Shot 14 (4b): udara, orbit pelan di atas pusaran (tongkang + pohon berputar masuk).
const S14 = (f: number): Shot => {
  const a = 0.6 + (f - 1398) * 0.0035;
  return { pos: [24 * Math.cos(a), 24, -8 + 24 * Math.sin(a)], look: [0, 0, -8], fov: 46, roll: 0.02 };
};
// Shot 15 (4c): kanal 19 km dari tepi kanan; panah mengalir menuju danau (terbalik).
const S15 = (f: number) => dolly([44.5, 9.5, -7.5], [10, 0.1, -7.5], pushK(f, 1566, 0.0012), { fov: 40, roll: 0.02 });

// ---- Fase 2: beat 5-8 ----
// Shot 16-17 (5a-5b): nelayan lega, lalu kamera menarik mundur ke wide; pusaran mengecil di belakang.
const S16 = (f: number) => dolly([-0.3, 0.85, 0.6], [-0.25, 0.65, -2.2], pushK(f, 1728, 0.0025), { fov: 32, roll: -0.03 });
const S17a = (f: number) => dolly([-0.1, 1.0, 0.9], [-0.25, 0.7, -2.2], pushK(f, 1842, 0.002), { fov: 34, roll: 0.02 });
const S17b = (_f: number): Shot => ({ pos: [5.5, 2.2, 4.0], look: [0.5, 0.6, -5.0], fov: 44, roll: 0.0 });
// Shot 18-20 (6a-6c): bak mandi mengapung di danau (0,0,-2): wide, lalu lubang pembuangan, lalu lubang melebar.
const S18 = (f: number) => dolly([5.5, 2.0, -1.8], [0, 0.4, -2.0], pushK(f, 1956, 0.002), { fov: 42, roll: -0.02 });
const S19 = (f: number) => dolly([1.0, 1.75, -0.9], [0.6, 0.15, -2.0], pushK(f, 2052, 0.0025), { fov: 34, roll: 0.04 });
const S20 = (f: number) => dolly([0.85, 1.8, -1.0], [0.6, 0.1, -2.0], pushK(f, 2166, 0.003), { fov: 38, roll: -0.04 });
// Shot 21-24 (7a-7d): dua kru di tepi danau saling menyalahkan (z -31.5, rumput y 0.4).
const S21 = (f: number) => dolly([0, 1.35, -26.2], [0, 1.25, -31.5], pushK(f, 2277, 0.0015), { fov: 38, roll: 0.0 });
const S22 = (f: number) => dolly([-1.0, 1.3, -28.0], [-0.7, 1.25, -31.5], pushK(f, 2340, 0.0025, 0.005, 14), { fov: 36, roll: 0.03 });
const S23 = (f: number) => dolly([1.0, 1.3, -28.0], [0.7, 1.25, -31.5], pushK(f, 2406, 0.0025), { fov: 36, roll: -0.03 });
const S24 = (f: number) => dolly([0, 1.5, -25.5], [0, 1.3, -31.0], pushK(f, 2520, 0.0015), { fov: 40, roll: 0.0 });
// Shot 25-26 (8a-8b): golden hour; tiang ukur tenggelam, lalu crane naik ke udara.
const S25 = (f: number) => dolly([3.4, 1.3, 2.8], [0.9, 0.8, -2.0], pushK(f, 2679, 0.0018), { fov: 42, roll: 0.02 });
const S26a = (f: number) => dolly([0.2, 0.7, 0.8], [-0.25, 0.6, -2.2], pushK(f, 2811, 0.002), { fov: 34, roll: 0.0 });
const S26b = (_f: number): Shot => ({ pos: [4.5, 14, 5], look: [0, 0, -6], fov: 44, roll: 0.0 });

const HERO: Record<number, Key[]> = {
  4: [{ f: 270, s: S4a }, { f: 350, dur: 24, s: S4b }],
  7: [{ f: 738, s: S7a }],
  10: [{ f: 951, s: S10a }, { f: 1020, dur: 22, s: S10b }],
  6: [{ f: 609, s: S6 }], 8: [{ f: 807, s: S8 }], 9: [{ f: 888, s: S9 }],
  11: [{ f: 1098, s: S11 }], 12: [{ f: 1188, s: S12 }],
  13: [{ f: 1332, s: S13 }], 14: [{ f: 1398, s: S14 }], 15: [{ f: 1566, s: S15 }],
  16: [{ f: 1728, s: S16 }], 17: [{ f: 1842, s: S17a }, { f: 1880, dur: 60, s: S17b }],
  18: [{ f: 1956, s: S18 }], 19: [{ f: 2052, s: S19 }], 20: [{ f: 2166, s: S20 }],
  21: [{ f: 2277, s: S21 }], 22: [{ f: 2340, s: S22 }], 23: [{ f: 2406, s: S23 }], 24: [{ f: 2520, s: S24 }],
  25: [{ f: 2679, s: S25 }], 26: [{ f: 2811, s: S26a }, { f: 2830, dur: 90, s: S26b }],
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
  if (s.id === 4 && f >= 350) return { cInf: 12 };
  if (s.id === 7 || s.id === 10) return { cInf: 10 };
  return { cInf: 4.5 };
};
