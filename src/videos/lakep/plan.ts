// Rencana "Lubang 14 Inci yang Menelan Danau" versi latar lukisan berlapis (gaya Cerita Bang Andy).
// Pergantian shot dikunci ke beats.json: tiap shot punya bobot (w) di dalam beat-nya, jadi kalau suara dibuat ulang
// (TTS) batas shot otomatis ikut bergeser dan caption otomatis ikut words.json.
import beatsJson from "../../../video/lake-peigneur/voice/beats.json";
import wordsJson from "../../../video/lake-peigneur/voice/words.json";
import scriptJson from "../../../video/lake-peigneur/script.json";

export type BeatT = { id: number; startFrame: number; endFrame: number };
export type WordT = { word: string; start: number; end: number; beat: number; i: number; startFrame: number; endFrame: number };

export const BEATS = beatsJson as BeatT[];
export const WORDS = wordsJson as WordT[];
export const TOTAL = BEATS[BEATS.length - 1].endFrame + 18;
export const FLASH_AT = BEATS[1].startFrame - 12;

// tanda baca per kata (token naskah == kata di words.json, 1:1) untuk memotong caption
const TOKENS: string[] = (scriptJson as { beats: { text: string }[] }).beats.flatMap((b) => b.text.split(/\s+/).filter(Boolean));
export const PUNCT: boolean[] = WORDS.map((_, i) => (TOKENS.length === WORDS.length ? /[.,?!…]$/.test(TOKENS[i]) : false));
export const SENTENCE_END: boolean[] = WORDS.map((_, i) => (TOKENS.length === WORDS.length ? /[.?!…]$/.test(TOKENS[i]) : false));

export type Tone = "day" | "golden" | "mine" | "indoor";
export type LocKey =
  | "danau_pagi" | "danau_senja" | "rig_menara" | "rig_dek" | "tambang_garam"
  | "tambang_banjir" | "pusaran" | "kanal_terbalik" | "bak_mandi" | "tepi_danau";

export type Loc = { ground: number; tone: Tone; grass: boolean; waterTop?: number };
export const LOCS: Record<LocKey, Loc> = {
  danau_pagi: { ground: 0.78, tone: "day", grass: true, waterTop: 0.5 },
  danau_senja: { ground: 0.78, tone: "golden", grass: true, waterTop: 0.5 },
  rig_menara: { ground: 0.82, tone: "day", grass: false, waterTop: 0.6 },
  rig_dek: { ground: 0.84, tone: "day", grass: false },
  tambang_garam: { ground: 0.82, tone: "mine", grass: false },
  tambang_banjir: { ground: 0.82, tone: "mine", grass: false },
  pusaran: { ground: 0.82, tone: "day", grass: false, waterTop: 0.3 },
  kanal_terbalik: { ground: 0.82, tone: "day", grass: true, waterTop: 0.45 },
  bak_mandi: { ground: 0.84, tone: "indoor", grass: false },
  tepi_danau: { ground: 0.76, tone: "day", grass: true, waterTop: 0.5 },
};

export type ActorId = "nelayan" | "kru1" | "kru2" | "tambang1" | "tambang2";
export type Expr = "netral" | "kaget" | "cemas" | "senyum" | "datar" | "nyengir" | "bingung";
export type Arms = "turun" | "naik" | "tunjuk" | "pegang";
export type ActorSpec = {
  id: ActorId; x: number; x1?: number; y?: number; s?: number; flip?: boolean;
  expr: Expr; arms?: Arms; walk?: boolean; sit?: boolean; mark?: "?" | "!"; delay?: number;
};

export type LabelStyle = "pill" | "merah" | "kuning" | "hijau" | "ledak";
export type LabelSpec = { text: string; style?: LabelStyle; x?: number; y?: number; t0?: number; rot?: number; size?: number };

export type FxKey = "haze" | "rays" | "dust" | "smoke" | "mist" | "glint" | "spray" | "flood" | "swirl" | "debris" | "arrows" | "uang";
export type FxParams = {
  flood?: [number, number];
  swirl?: { x: number; y: number; size: number };
  spray?: { x: number; y: number };
  arrows?: { y: number; dir: 1 | -1 };
  rays?: "left" | "right";
};

export type Cam = { z0: number; z1: number; fx?: number; fy?: number; px?: number; py?: number; r0?: number; r1?: number };
export type ShotDef = {
  beat: number; w: number; loc: LocKey; cam: Cam; actors?: ActorSpec[]; labels?: LabelSpec[];
  fx?: FxKey[]; fxp?: FxParams; shake?: { at: number; len: number; amp: number };
};
export type Shot = ShotDef & { a: number; b: number; idx: number; fade: number };

const RAW: ShotDef[] = [
  // ---- beat 1: hook
  { beat: 1, w: 63, loc: "rig_dek", cam: { z0: 1.0, z1: 1.14, fx: 0.5, fy: 0.7 }, fx: ["haze", "dust"],
    labels: [{ text: "14 INCI", style: "ledak", y: 0.3, t0: 6, size: 92 }] },
  { beat: 1, w: 81, loc: "pusaran", cam: { z0: 1.2, z1: 1.0, fx: 0.55, fy: 0.52 }, fx: ["swirl", "debris", "spray", "mist"],
    fxp: { swirl: { x: 0.55, y: 0.52, size: 0.95 }, spray: { x: 0.55, y: 0.52 } },
    labels: [{ text: "SATU DANAU UTUH", style: "merah", y: 0.24, t0: 10 }] },
  // ---- beat 2: setting
  { beat: 2, w: 126, loc: "danau_pagi", cam: { z0: 1.0, z1: 1.12, fx: 0.4, fy: 0.6 }, fx: ["haze", "rays", "glint", "dust"],
    fxp: { rays: "left" },
    actors: [{ id: "nelayan", x: 0.4, y: 0.74, s: 0.9, expr: "senyum", sit: true, arms: "pegang" }],
    labels: [{ text: "LOUISIANA, 1980", style: "pill", y: 0.2, t0: 6 }] },
  { beat: 2, w: 138, loc: "danau_pagi", cam: { z0: 1.2, z1: 1.34, fx: 0.5, fy: 0.62 }, fx: ["haze", "glint", "dust"],
    actors: [{ id: "nelayan", x: 0.5, y: 0.8, s: 1.2, expr: "senyum", sit: true, arms: "pegang" }],
    labels: [{ text: "DALAMNYA CUMA 3 METER", style: "kuning", y: 0.2, t0: 8 }] },
  { beat: 2, w: 201, loc: "tambang_garam", cam: { z0: 1.0, z1: 1.16, fx: 0.5, fy: 0.55 }, fx: ["dust", "haze"],
    actors: [
      { id: "tambang1", x: 0.32, s: 1.0, expr: "netral", arms: "turun" },
      { id: "tambang2", x: 0.66, s: 1.0, expr: "netral", arms: "pegang", delay: 6 },
    ],
    labels: [
      { text: "TAMBANG GARAM", style: "kuning", y: 0.18, t0: 8 },
      { text: "DIGALI SEJAK 1919", style: "pill", y: 0.26, t0: 40 },
    ] },
  // ---- beat 3: aksi
  { beat: 3, w: 129, loc: "rig_menara", cam: { z0: 1.0, z1: 1.14, fx: 0.5, fy: 0.3, py: 0.4 }, fx: ["haze", "glint", "rays"],
    fxp: { rays: "right" },
    actors: [
      { id: "kru1", x: 0.3, s: 0.9, expr: "netral", arms: "turun" },
      { id: "kru2", x: 0.64, s: 0.9, expr: "netral", arms: "pegang", delay: 5 },
    ],
    labels: [{ text: "RIG PENGEBOR MINYAK", style: "pill", y: 0.16, t0: 8 }] },
  { beat: 3, w: 69, loc: "rig_dek", cam: { z0: 1.1, z1: 1.28, fx: 0.5, fy: 0.6 }, fx: ["dust"],
    actors: [{ id: "kru1", x: 0.24, s: 1.2, expr: "kaget", arms: "naik", mark: "!" }],
    shake: { at: 8, len: 14, amp: 12 },
    labels: [{ text: "MATA BOR TERSANGKUT!", style: "merah", y: 0.2, t0: 6 }] },
  { beat: 3, w: 81, loc: "rig_dek", cam: { z0: 1.32, z1: 1.2, fx: 0.3, fy: 0.5 }, fx: ["dust"],
    actors: [{ id: "kru2", x: 0.78, s: 1.1, expr: "cemas", arms: "pegang", mark: "?" }],
    shake: { at: 0, len: 80, amp: 3 },
    labels: [{ text: "SUARA-SUARA ANEH...", style: "pill", y: 0.2, t0: 6 }] },
  { beat: 3, w: 63, loc: "rig_dek", cam: { z0: 1.0, z1: 1.1, fx: 0.5, fy: 0.6 }, fx: ["dust"],
    actors: [
      { id: "kru1", x: 0.35, x1: 0.05, s: 1.0, flip: true, expr: "kaget", arms: "naik", walk: true },
      { id: "kru2", x: 0.62, x1: 0.2, s: 1.0, flip: true, expr: "kaget", arms: "naik", walk: true, delay: 3 },
    ],
    labels: [{ text: "KRU MEMILIH LARI!", style: "merah", y: 0.2, t0: 4 }] },
  { beat: 3, w: 147, loc: "tambang_garam", cam: { z0: 1.0, z1: 1.18, fx: 0.5, fy: 0.55 }, fx: ["dust", "flood"],
    fxp: { flood: [0.0, 0.05] },
    actors: [
      { id: "tambang1", x: 0.34, s: 1.0, expr: "bingung", arms: "turun", mark: "?" },
      { id: "tambang2", x: 0.66, s: 1.0, expr: "kaget", arms: "tunjuk", flip: true, delay: 8 },
    ],
    labels: [{ text: "AIR MULAI MENGALIR", style: "pill", y: 0.18, t0: 10 }] },
  { beat: 3, w: 90, loc: "tambang_banjir", cam: { z0: 1.05, z1: 1.2, fx: 0.5, fy: 0.6 }, fx: ["dust", "flood", "spray"],
    fxp: { flood: [0.05, 0.12], spray: { x: 0.5, y: 0.86 } },
    actors: [{ id: "tambang1", x: 0.5, s: 1.15, expr: "kaget", arms: "naik" }],
    labels: [{ text: "AIR TAWAR MELARUTKAN GARAM", style: "kuning", y: 0.18, t0: 8 }] },
  { beat: 3, w: 144, loc: "tambang_banjir", cam: { z0: 1.0, z1: 1.28, fx: 0.5, fy: 0.7 }, fx: ["dust", "flood", "spray"],
    fxp: { flood: [0.12, 0.26], spray: { x: 0.5, y: 0.8 } },
    shake: { at: 0, len: 144, amp: 5 },
    labels: [
      { text: "LUBANGNYA MELEBAR", style: "merah", y: 0.16, t0: 6 },
      { text: "DAN MELEBAR LAGI...", style: "merah", y: 0.24, t0: 60 },
    ] },
  // ---- beat 4: snap
  { beat: 4, w: 66, loc: "rig_menara", cam: { z0: 1.0, z1: 1.2, fx: 0.5, fy: 0.9, r0: 0, r1: 7, py: 0.5 }, fx: ["spray"],
    fxp: { spray: { x: 0.5, y: 0.8 } },
    shake: { at: 0, len: 66, amp: 14 },
    labels: [{ text: "RIG TENGGELAM!", style: "ledak", y: 0.28, t0: 4, size: 78 }] },
  { beat: 4, w: 168, loc: "pusaran", cam: { z0: 1.0, z1: 1.3, fx: 0.55, fy: 0.52, r0: -2, r1: 4 }, fx: ["swirl", "debris", "spray"],
    fxp: { swirl: { x: 0.55, y: 0.52, size: 1.0 }, spray: { x: 0.55, y: 0.52 } },
    labels: [
      { text: "11 TONGKANG", style: "kuning", y: 0.14, t0: 8 },
      { text: "KAPAL & POHON", style: "pill", y: 0.22, t0: 50 },
      { text: "SEBAGIAN PULAU", style: "merah", y: 0.3, t0: 100 },
    ] },
  { beat: 4, w: 162, loc: "kanal_terbalik", cam: { z0: 1.0, z1: 1.18, fx: 0.5, fy: 0.6 }, fx: ["arrows", "glint", "mist"],
    fxp: { arrows: { y: 0.7, dir: -1 } },
    labels: [
      { text: "KANAL 19 KM", style: "pill", y: 0.16, t0: 10 },
      { text: "MENGALIR TERBALIK!", style: "ledak", y: 0.3, t0: 50, size: 70 },
    ] },
  // ---- beat 5: deadpan
  { beat: 5, w: 114, loc: "tepi_danau", cam: { z0: 1.05, z1: 1.18, fx: 0.5, fy: 0.6 }, fx: ["haze", "dust", "rays"],
    fxp: { rays: "left" },
    actors: [
      { id: "kru1", x: 0.32, s: 1.05, expr: "senyum", arms: "turun" },
      { id: "kru2", x: 0.66, s: 1.05, expr: "senyum", arms: "turun", delay: 5 },
    ],
    labels: [{ text: "TIDAK ADA KORBAN JIWA", style: "hijau", y: 0.2, t0: 8 }] },
  { beat: 5, w: 114, loc: "pusaran", cam: { z0: 1.0, z1: 1.12, fx: 0.5, fy: 0.5 }, fx: ["swirl", "mist", "spray"],
    fxp: { swirl: { x: 0.55, y: 0.52, size: 0.85 }, spray: { x: 0.55, y: 0.52 } },
    labels: [{ text: "DANAUNYA TIDAK SELAMAT", style: "merah", y: 0.2, t0: 12 }] },
  // ---- beat 6: analogi
  { beat: 6, w: 96, loc: "bak_mandi", cam: { z0: 1.0, z1: 1.12, fx: 0.5, fy: 0.55 }, fx: ["dust"],
    labels: [{ text: "BAYANGKAN BAK MANDI", style: "pill", y: 0.18, t0: 8 }] },
  { beat: 6, w: 114, loc: "bak_mandi", cam: { z0: 1.1, z1: 1.45, fx: 0.5, fy: 0.52 }, fx: ["swirl", "spray"],
    fxp: { swirl: { x: 0.5, y: 0.53, size: 0.4 }, spray: { x: 0.5, y: 0.52 } },
    labels: [{ text: "SUMBATNYA DICABUT!", style: "merah", y: 0.18, t0: 8 }] },
  { beat: 6, w: 111, loc: "bak_mandi", cam: { z0: 1.45, z1: 1.2, fx: 0.5, fy: 0.52 }, fx: ["swirl"],
    fxp: { swirl: { x: 0.5, y: 0.53, size: 0.5 } },
    labels: [
      { text: "DINDINGNYA GARAM", style: "kuning", y: 0.16, t0: 6 },
      { text: "MAKIN DERAS, MAKIN BESAR", style: "pill", y: 0.24, t0: 55 },
    ] },
  // ---- beat 7: konsekuensi
  { beat: 7, w: 63, loc: "tepi_danau", cam: { z0: 1.0, z1: 1.1, fx: 0.5, fy: 0.6 }, fx: ["haze", "dust"],
    actors: [
      { id: "kru1", x: 0.3, s: 1.05, expr: "bingung", arms: "turun", mark: "?" },
      { id: "kru2", x: 0.68, s: 1.05, expr: "bingung", arms: "turun", mark: "?", delay: 4 },
    ],
    labels: [{ text: "SIAPA YANG SALAH?", style: "pill", y: 0.2, t0: 4 }] },
  { beat: 7, w: 66, loc: "tepi_danau", cam: { z0: 1.15, z1: 1.3, fx: 0.5, fy: 0.62 }, fx: ["dust"],
    actors: [{ id: "kru1", x: 0.5, s: 1.2, expr: "datar", arms: "turun" }],
    labels: [{ text: "TIDAK TERBUKTI", style: "merah", y: 0.2, t0: 5, size: 66 }] },
  { beat: 7, w: 114, loc: "tepi_danau", cam: { z0: 1.0, z1: 1.14, fx: 0.5, fy: 0.6 }, fx: ["haze", "dust"],
    actors: [
      { id: "kru1", x: 0.3, s: 1.0, expr: "cemas", arms: "tunjuk", mark: "?" },
      { id: "kru2", x: 0.68, s: 1.0, expr: "bingung", arms: "turun", flip: true, delay: 4 },
    ],
    labels: [
      { text: "BOR SALAH TEMPAT?", style: "pill", y: 0.16, t0: 6 },
      { text: "ATAU PETA TAMBANGNYA KELIRU?", style: "kuning", y: 0.24, t0: 55 },
    ] },
  { beat: 7, w: 159, loc: "tepi_danau", cam: { z0: 1.05, z1: 1.2, fx: 0.5, fy: 0.62 }, fx: ["dust", "uang", "rays"],
    fxp: { rays: "right" },
    actors: [
      { id: "kru1", x: 0.3, s: 1.05, expr: "senyum", arms: "pegang" },
      { id: "kru2", x: 0.68, s: 1.05, expr: "senyum", arms: "pegang", delay: 5 },
    ],
    labels: [{ text: "AKHIRNYA BAYAR GANTI RUGI", style: "ledak", y: 0.28, t0: 14, size: 66 }] },
  // ---- beat 8: twist
  { beat: 8, w: 132, loc: "danau_senja", cam: { z0: 1.0, z1: 1.14, fx: 0.4, fy: 0.55 }, fx: ["haze", "rays", "glint", "dust"],
    fxp: { rays: "left" },
    actors: [{ id: "nelayan", x: 0.36, y: 0.76, s: 0.9, expr: "senyum", sit: true, arms: "pegang" }],
    labels: [{ text: "KINI: DANAU TERDALAM DI LOUISIANA", style: "kuning", y: 0.18, t0: 10 }] },
  { beat: 8, w: 104, loc: "danau_senja", cam: { z0: 1.1, z1: 1.38, fx: 0.5, fy: 0.62 }, fx: ["haze", "glint", "dust", "rays"],
    fxp: { rays: "left" },
    actors: [{ id: "nelayan", x: 0.5, y: 0.8, s: 1.25, expr: "datar", sit: true, arms: "pegang" }],
    labels: [{ text: "GARA-GARA SATU LUBANG KECIL", style: "ledak", y: 0.26, t0: 10, size: 68 }] },
];

const regionStart = (k: number) => (k === 0 ? 0 : BEATS[k].startFrame - 1);
const regionEnd = (k: number) => (k === BEATS.length - 1 ? TOTAL : BEATS[k + 1].startFrame - 1);

export const SHOTS: Shot[] = (() => {
  const out: Shot[] = [];
  for (let bi = 1; bi <= BEATS.length; bi++) {
    const list = RAW.filter((s) => s.beat === bi);
    const wsum = list.reduce((acc, s) => acc + s.w, 0);
    const a0 = regionStart(bi - 1);
    const b0 = regionEnd(bi - 1);
    let acc = 0;
    list.forEach((s, i) => {
      const a = Math.round(a0 + ((b0 - a0) * acc) / wsum);
      acc += s.w;
      const b = i === list.length - 1 ? b0 : Math.round(a0 + ((b0 - a0) * acc) / wsum);
      const prev = out[out.length - 1];
      out.push({ ...s, a, b, idx: out.length, fade: prev && prev.loc !== s.loc ? 6 : 0 });
    });
  }
  return out;
})();
