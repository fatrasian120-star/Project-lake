// 2D Character Cast & Cartoon Effect Cards for "Lubang 14 Inci yang Menelan Danau" (Lake Peigneur).
// Uses 3x supersampled (1800x3000) lit cardShade sprites, contact/cast shadow blobs, and NOINK layer 3.
// Follows skill/references/reports/motion.md & Gold Benchmark kosan/cast.ts:
// - Bouncy walk cycles ("march" / "stroll" with 4.8% height bob & weight-shift sway)
// - Hop / jump arcs with crouch anticipation on celebration & shock beats
// - 4-frame half/shut/shut/half blinks timed 2 frames (LEAD = 2/FPS) before expression swaps
// - Popping 2D FX cards (fxBurst, fxStars, fxCreak, fxMoneyFly, fxCryptoSwarm, fxBadge)
import * as THREE from "three";
import {
  Pen, bodyFront, bodySide, fxShadow, fxContact, fxBurst, fxStars, fxCreak, fxSplash, fxRing,
  Outfit, FrontOpts, SideOpts, INK,
  PAK_BUDI_OUTFIT, BRO_KEVIN_OUTFIT, PAK_DARMA_OUTFIT, BANG_NIK_OUTFIT,
} from "./toon";
import { FPS, SHOTS, clamp01, smooth, lerp, WorldState, boatBob, RIG_CREW_IDS, LAKE_CAST_IDS, MINE_CAST_IDS, WHIRL_FX_IDS, TUB_IDS, SHORE_CAST_IDS, SINK_F0, SINK_F1, whirlSize, chevronX, tubPose } from "./story";
import { LightName } from "./lights";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

// ---------------- sprite meshes ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216; // metres per design unit: 1000 units = 2.16 m
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);
const ROOTS = new Set<THREE.Object3D>();

export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false;
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
    ROOTS.add(parent);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}

export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false;
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) { this.mesh.material = soft ? this.soft : this.mat; }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    } else {
      this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = 0;
    }
  }
}

// ---------------- placements ----------------
export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; yaw?: number; roll?: number; size?: [number, number, number];
};
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean };
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun?: THREE.Vector3 };
export type Stage = { places: Place[]; fx: FxPlace[] };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;

const tier = (d: number): [number, number, number] =>
  d < 8.5 ? [1800, 3000, 3.0] : d < 14 ? [1080, 1800, 1.8] : [480, 800, 0.8];

const SUN = new THREE.Vector3(0.5, 0.75, 0.4).normalize();
const tmp = new THREE.Vector3();
let LNAME: LightName = "golden";

const sunOf = (root: THREE.Object3D) => {
  let s: THREE.DirectionalLight | null = null;
  root.traverse((o) => { if (!s && o instanceof THREE.DirectionalLight && o.castShadow) s = o; });
  return s as THREE.DirectionalLight | null;
};
const findSun = (cam: CamInfo, out: THREE.Vector3) => {
  if (cam.sun) return out.copy(cam.sun).normalize();
  let best: THREE.DirectionalLight | null = null, err = Infinity;
  for (const r of ROOTS) {
    if (!r.parent) continue;
    const s = sunOf(r);
    if (!s) continue;
    const d = tmp.copy(s.target.position).sub(cam.pos), e = Math.abs(d.dot(cam.right)) / (d.length() || 1);
    if (e < err) { err = e; best = s; }
  }
  return best ? out.copy(best.position).sub(best.target.position).normalize() : out;
};
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};

// ---------------- blinks, expression swaps & micro-motion helpers ----------------
const LEAD = 2 / FPS;
const LID = [0.5, 1, 1, 0.5];
const lidAt = (t: number, i: number, swaps: number[] = []) => {
  const f = Math.round(t * FPS);
  for (const ts of swaps) { const k = f - Math.round((ts - LEAD) * FPS) + 1; if (k >= 0 && k < 4) return LID[k]; }
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 48 * hh(i * 31 + n, 13));
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));
const liveTilt = (t: number, seed: number, amp = 2.6) => q(amp * Math.sin(t * 3.2 + seed), 30);
const liveHead = (t: number, seed: number, amp = 4.0) => q(amp * Math.sin(t * 2.4 + seed * 1.7) + (amp * 0.4) * Math.cos(t * 4.1 + seed), 30);

/** Parabolic hop/jump arc with a 3-frame crouch anticipation */
const hopY = (t: number, t0: number, dur = 0.42, height = 0.16): number => {
  const dt = t - t0;
  if (dt < -0.08 || dt > dur) return 0;
  if (dt < 0) return -0.025 * Math.sin(((dt + 0.08) / 0.08) * Math.PI);
  const u = dt / dur;
  return height * 4 * u * (1 - u);
};

type Who = { i: number; o: Outfit; okey: string };
const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, side: boolean, mirror: boolean, fo: FrontOpts, so: SideOpts, scale = 1): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const m = side && mirror, light = light2D(cam, m), seed = ((who.i * 5 + 3) % 7) + 1;
  const f2: FrontOpts = { ...fo, light, seed }, s2: SideOpts = { ...so, light, seed };
  const key = side ? `S|${who.okey}|${fkey(s2)}` : `F|${who.okey}|${fkey(f2)}`;
  return {
    key, x, y, z, scale, mirror: m,
    draw: (p) => (side ? bodySide(p, who.o, s2) : bodyFront(p, who.o, f2)),
    size: [w, h, k],
  };
};

const CONTACT: Record<LightName, [number, number, number]> = {
  space: [0.18, 0.16, 0.32],
  night: [0.18, 0.16, 0.30],
  golden: [0.24, 0.20, 0.33],
  day: [0.20, 0.21, 0.33],
};
const TAIL: [number, number, number] = [0.38, 0.36, 0.56];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");

const blob = (out: Stage, x: number, _y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  const el = Math.asin(Math.min(0.99, Math.max(0.15, SUN.y)));
  const len = Math.min(2.2, Math.max(0.5, 1.4 / Math.tan(el))) * sc, h = len + 0.5 * sc, c = 0.3 * h;
  const tc = hexOf(TAIL, k);
  out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: 0.018, z: z + oz * c, w: 0.72 * sc, h, flat: true, rot });
  const cc = hexOf(CONTACT[LNAME], k);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: 0.022, z: z + oz * 0.03 * sc, w: 0.54 * sc, h: 0.42 * sc, flat: true, rot });
};

// ---------------- 2D Cartoon FX Cards ----------------

/** Flying Rupiah Money Notes & Gold Coins Card (520x520) */
const fxMoneyFly = (p: Pen, phase: number) => {
  const g = p.g;
  const bills = [
    [130, 260, -0.28, "#2ecc71"],
    [260, 150, 0.16, "#27ae60"],
    [380, 250, 0.34, "#2ecc71"],
  ] as const;
  for (let i = 0; i < bills.length; i++) {
    const [bx, by, rot, col] = bills[i];
    const y = by - ((phase * 95 + i * 40) % 110);
    const x = bx + Math.sin(phase * 4 + i * 2) * 16;
    g.save();
    g.translate(x, y);
    g.rotate(rot + Math.sin(phase * 3 + i) * 0.12);
    g.fillStyle = col;
    g.strokeStyle = INK;
    g.lineWidth = 8;
    g.beginPath();
    g.roundRect(-62, -32, 124, 64, 10);
    g.fill(); g.stroke();
    g.fillStyle = "#fff8e7";
    g.beginPath();
    g.arc(0, 0, 18, 0, Math.PI * 2);
    g.fill(); g.stroke();
    g.fillStyle = INK;
    g.font = "900 22px 'Segoe UI', Arial, sans-serif";
    g.textAlign = "center";
    g.fillText("$", 0, 8);
    g.restore();
  }
  for (const [cx, cy, off] of [[185, 360, 0.5], [335, 350, 1.8], [260, 95, 3.1]] as const) {
    const y = cy + Math.sin(phase * 5 + off) * 14;
    g.fillStyle = "#ffd43b";
    g.strokeStyle = INK;
    g.lineWidth = 7;
    g.beginPath();
    g.arc(cx, y, 22, 0, Math.PI * 2);
    g.fill(); g.stroke();
  }
};

/** Floating Crypto Coins Card (BTC, ETH, SOL tokens orbiting on a 520x520 canvas) */
const fxCryptoSwarm = (p: Pen, phase: number) => {
  const g = p.g;
  const coins = [
    [140, 220, "#f39c12", "#ffd43b", "₿", 0.0],
    [265, 135, "#00a8ff", "#70e8ff", "◆", 2.1],
    [380, 230, "#8e44ad", "#2ecc71", "S", 4.2],
  ] as const;
  for (const [cx, cy, outer, inner, sym, off] of coins) {
    const x = cx + Math.sin(phase * 3.5 + off) * 14;
    const y = cy + Math.cos(phase * 4.5 + off) * 16;
    g.fillStyle = outer;
    g.strokeStyle = INK;
    g.lineWidth = 8;
    g.beginPath();
    g.arc(x, y, 42, 0, Math.PI * 2);
    g.fill(); g.stroke();

    g.fillStyle = inner;
    g.beginPath();
    g.arc(x, y, 30, 0, Math.PI * 2);
    g.fill(); g.stroke();

    g.fillStyle = INK;
    g.font = "900 32px 'Segoe UI', Arial, sans-serif";
    g.textAlign = "center";
    g.fillText(sym, x, y + 11);
  }
};

/** Comic Floating Price / Alert Badge (560x260) — auto-fits text with generous internal padding so it NEVER overflows the box! */
const fxBadge = (p: Pen, text: string, sub: string, bg: string, fg: string) => {
  const g = p.g;
  g.fillStyle = INK;
  g.beginPath();
  g.roundRect(24, 34, 512, 196, 28);
  g.fill();

  g.fillStyle = bg;
  g.strokeStyle = INK;
  g.lineWidth = 10;
  g.beginPath();
  g.roundRect(16, 22, 512, 196, 28);
  g.fill();
  g.stroke();

  g.fillStyle = fg;
  g.textAlign = "center";

  // Auto-fit main heading within max width 456 px
  let mainSz = 50;
  g.font = `900 ${mainSz}px 'Segoe UI', Arial, sans-serif`;
  while (g.measureText(text).width > 456 && mainSz > 26) {
    mainSz -= 2;
    g.font = `900 ${mainSz}px 'Segoe UI', Arial, sans-serif`;
  }
  g.fillText(text, 272, 112);

  // Auto-fit subtitle within max width 456 px
  let subSz = 31;
  g.font = `800 ${subSz}px 'Segoe UI', Arial, sans-serif`;
  while (g.measureText(sub).width > 456 && subSz > 18) {
    subSz -= 2;
    g.font = `800 ${subSz}px 'Segoe UI', Arial, sans-serif`;
  }
  g.fillText(sub, 272, 174);
};


/** pusaran air (dilihat dari atas) pada kanvas 600x600; berputar lewat rotasi mesh, jadi gambarnya tetap */
const fxWhirl = (p: Pen) => {
  const g = p.g;
  g.lineCap = "round"; g.lineJoin = "round";
  const hole = g.createRadialGradient(300, 300, 10, 300, 300, 300);
  hole.addColorStop(0, "rgba(12,38,60,0.95)"); hole.addColorStop(0.35, "rgba(30,90,130,0.75)"); hole.addColorStop(1, "rgba(60,150,190,0)");
  g.fillStyle = hole; g.beginPath(); g.arc(300, 300, 300, 0, Math.PI * 2); g.fill();
  for (let k = 0; k < 5; k++) {
    g.beginPath();
    for (let r = 40; r <= 285; r += 5) {
      const a = (k * Math.PI * 2) / 5 + r * 0.021;
      const x = 300 + r * Math.cos(a), y = 300 + r * Math.sin(a);
      if (r === 40) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.strokeStyle = "rgba(240,250,255,0.9)"; g.lineWidth = 12; g.stroke();
  }
};

/** tanda tanya kuning pada kanvas 200x260 */
const fxQuestion = (p: Pen) => {
  const g = p.g;
  g.font = "900 220px 'Segoe UI', Arial, sans-serif"; g.textAlign = "center";
  g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 26; g.strokeText("?", 100, 205);
  g.fillStyle = "#ffd84a"; g.fillText("?", 100, 205);
};

/** chevron panah putih menunjuk ke +x pada kanvas 200x200 */
const fxChevron = (p: Pen) => {
  const g = p.g;
  g.lineCap = "round"; g.lineJoin = "round";
  g.beginPath(); g.moveTo(60, 30); g.lineTo(140, 100); g.lineTo(60, 170);
  g.strokeStyle = INK; g.lineWidth = 44; g.stroke();
  g.strokeStyle = "#f6fcff"; g.lineWidth = 26; g.stroke();
};

// ---------------- Character Roster (Lake Peigneur) ----------------
const NELAYAN_OUTFIT: Outfit = {
  jacket: "#e08a2e", pants: "#3b4a5e", boots: "#2f2a24", hat: "cap", cap: "#e8cf8a", skin: "#fcfaf5", noButtons: true,
};
const KRU_OUTFIT: Outfit = {
  jacket: "#f2b632", pants: "#2d3b52", boots: "#382419", hat: "cap", cap: "#f6d23c", skin: "#fcfaf5", noButtons: true,
};
const PENAMBANG_OUTFIT: Outfit = {
  jacket: "#5d6b78", pants: "#3a3a44", boots: "#2a1f18", hat: "cap", cap: "#d9483b", skin: "#fcfaf5", noButtons: true,
};
const WHO_NELAYAN: Who = { i: 11, o: NELAYAN_OUTFIT, okey: "nelayan" };
const WHO_KRU1: Who = { i: 12, o: KRU_OUTFIT, okey: "kru1" };
const WHO_KRU2: Who = { i: 13, o: { ...KRU_OUTFIT, jacket: "#e0662c" }, okey: "kru2" };
const WHO_TAMBANG1: Who = { i: 14, o: PENAMBANG_OUTFIT, okey: "tambang1" };
const WHO_TAMBANG2: Who = { i: 15, o: { ...PENAMBANG_OUTFIT, jacket: "#7a5a46", cap: "#2fb4a8" }, okey: "tambang2" };

// ---------------- Stage: siapa berdiri di mana, per shot ----------------
// Fase 1 (look-dev): nelayan (shot 1-4, 16-17, 25-26), kru rig (6-9), penambang (10-12). Aksi per beat menyusul di fase 2.
export const stage = (ws: WorldState, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const { id, f, t } = ws;
  LNAME = SHOTS[id - 1].light;
  findSun(cam, SUN);

  const add = (who: Who, x: number, y: number, z: number, fo: FrontOpts, scale = 0.84, ground = true) => {
    out.places.push(person(cam, who, x, y, z, false, false, fo, {}, scale));
    if (ground) blob(out, x, y, z, scale * 0.95);
  };
  const idle = (who: Who, expr: FrontOpts["expr"], look: number, extra: FrontOpts = {}): FrontOpts => ({
    mode: "stand", phase: q(t * 1.0 + who.i, 20), expr, blink: lidAt(t, who.i),
    tilt: liveTilt(t, who.i, 1.6), headTilt: liveHead(t, who.i, 2.6), look, facing: 1, ...extra,
  });

  if (LAKE_CAST_IDS.includes(id)) {
    // nelayan duduk di perahu (perahu di 0,0,-2.2; lantai perahu y = 0.2)
    add(WHO_NELAYAN, -0.25, 0.2 + boatBob(t), -2.2, idle(WHO_NELAYAN, id === 16 ? "relief" : id === 17 ? "pained" : id === 25 ? "smile" : "smile_closed", 1, { mode: "sit" }), 0.82, false);
  } else if (RIG_CREW_IDS.includes(id)) {
    // kru di dek rig (dek setinggi y = 0.9, pusat rig 0,0,-8); shot 9 mereka berlari ke kanan (kamera ikut)
    const ex = id === 7 ? "shock" : id === 8 || id === 9 ? "nervous" : "smile";
    if (id === 9) {
      const s9 = SHOTS[8], u = smooth((f - s9.a) / (s9.b - s9.a)), cx = lerp(-0.2, 2.4, u);
      const run = (who: Who) => ({ ...idle(who, "shock", 1, { facing: 1 }), mode: "march" as const, phase: q(t * 2.2 + who.i, 20) });
      add(WHO_KRU1, cx - 0.35, 0.9, -6.6, run(WHO_KRU1), 0.8, false);
      add(WHO_KRU2, cx + 0.35, 0.9, -6.5, run(WHO_KRU2), 0.8, false);
    } else {
      add(WHO_KRU1, -0.9, 0.9, -6.6, idle(WHO_KRU1, ex, 1, { look: 1 }), 0.8, false);
      add(WHO_KRU2, 1.1, 0.9, -6.5, idle(WHO_KRU2, ex, -1, { facing: -1 }), 0.8, false);
    }
    if (id === 8) {
      // retakan/derit pada pipa bor: tiga garis getar di kiri-kanan pipa
      for (const [cx, cy, cz] of [[-0.55, 2.1, -7.2], [0.55, 2.4, -7.2], [0.0, 3.2, -7.4]] as const) {
        const tk = Math.round(t * 30) % 6;
        out.fx.push({ key: `creak|${tk}`, cw: 300, ch: 300, draw: (p) => fxCreak(p, tk / 6), x: cx, y: cy, z: cz, w: 1.3, h: 1.3, soft: false });
      }
    }
  } else if (SHORE_CAST_IDS.includes(id)) {
    // dua kru di tepi danau saling menyalahkan (rumput y 0.4, z -31.5)
    const e1 = id === 21 ? "nervous" : id === 22 ? "stern" : id === 23 ? "neutral" : "relief";
    const e2 = id === 21 ? "nervous" : id === 22 ? "neutral" : id === 23 ? "stern" : "relief";
    add(WHO_KRU1, -0.7, 0.4, -31.5, idle(WHO_KRU1, e1, 1, { facing: 1 }), 0.8);
    add(WHO_KRU2, 0.7, 0.4, -31.5, idle(WHO_KRU2, e2, -1, { facing: -1 }), 0.8);
    if (id === 21) {
      for (const [k, sx] of [[0, -0.7], [1, 0.7]] as const) {
        out.fx.push({ key: "qmark", cw: 200, ch: 260, draw: (p) => fxQuestion(p), x: sx, y: 2.15 + 0.06 * Math.sin(t * 5 + k * 2), z: -31.5, w: 0.5, h: 0.65 });
      }
    }
    if (id === 22 && f >= 2367) {
      // stempel "TIDAK TERBUKTI" menghantam (kata "terbukti" ~ f2367)
      const pop = 1 + 0.8 * Math.max(0, 1 - (f - 2367) / 6);
      out.fx.push({ key: "stamp", cw: 560, ch: 260, draw: (p) => fxBadge(p, "TIDAK TERBUKTI", "penyebabnya tak pernah jelas", "#f6ecd2", "#d42f2f"), x: -0.7, y: 2.0, z: -31.3, w: 1.0 * pop, h: 0.46 * pop, rot: -0.12 });
    }
    if (id === 24) {
      const ph = Math.round(t * 10) / 10;
      out.fx.push({ key: `money|${ph}`, cw: 520, ch: 520, draw: (p) => fxMoneyFly(p, ph), x: 0, y: 1.75, z: -30.6, w: 2.4, h: 2.4, soft: false });
    }
  } else if (MINE_CAST_IDS.includes(id)) {
    // dua penambang di lorong, menatap air yang merembes di dinding kanan
    const ex = id === 10 ? "nervous" : "shock";
    add(WHO_TAMBANG1, -0.5, 0, -4.6, idle(WHO_TAMBANG1, ex, 1), 0.85);
    add(WHO_TAMBANG2, 0.6, 0, -6.4, idle(WHO_TAMBANG2, ex, 1, { facing: -1 }), 0.85);
  }
  if (WHIRL_FX_IDS.includes(id)) {
    // percikan di pangkal rig yang tenggelam (shot 13-14 awal)
    if (id === 13 && f >= SINK_F0 - 6 && f < SINK_F1) {
      for (const [k, sx] of [[0, -2.7], [1, 2.7]] as const) {
        const tt = (((f - SINK_F0 + k * 18) % 36) + 36) % 36 / 36, q2 = Math.round(tt * 12) / 12;
        out.fx.push({ key: `splash|${q2}`, cw: 800, ch: 800, draw: (p) => fxSplash(p, q2), x: sx, y: 2.0, z: -5.9, w: 4, h: 4 });
      }
    }
    // cincin air + pusaran
    const ws2 = whirlSize(f);
    if (ws2 > 0) {
      out.fx.push({ key: "whirl", cw: 600, ch: 600, draw: (p) => fxWhirl(p), x: 0, y: 0.05, z: -8, w: ws2, h: ws2, flat: true, rot: -t * 2.0, soft: true });
    }
    if (id === 13 && f >= SINK_F0 - 6) {
      for (const k of [0, 1]) {
        const tt = (((f - SINK_F0 + k * 20) % 40) + 40) % 40 / 40, q2 = Math.round(tt * 20) / 20;
        out.fx.push({ key: `ring|${q2}`, cw: 600, ch: 600, draw: (p) => fxRing(p, q2), x: 0, y: 0.06, z: -8, w: 9, h: 9, flat: true, soft: true });
      }
    }
    // kanal terbalik: panah menuju danau
    if (id === 15) {
      for (let k = 0; k < 10; k++) {
        out.fx.push({ key: "chev", cw: 200, ch: 200, draw: (p) => fxChevron(p), x: chevronX(f, k), y: 0.47, z: -7.5, w: 1.5, h: 1.5, flat: true, rot: Math.PI });
      }
    }
  }
  if (TUB_IDS.includes(id)) {
    // pusaran kecil di permukaan air bak, ikut turun bersama level air
    const tp = tubPose(f);
    if (f >= 2030 && tp.lvl > 0.08) {
      const sz = 0.4 + 0.9 * (tp.drain / 0.64);
      out.fx.push({ key: "whirl", cw: 600, ch: 600, draw: (p) => fxWhirl(p), x: 0.6, y: 0.12 + tp.lvl + 0.015 + boatBob(t), z: -2, w: sz, h: sz, flat: true, rot: -t * 4, soft: true });
    }
  }
  void f; void clamp01; void smooth; void hopY;
  return out;
};
