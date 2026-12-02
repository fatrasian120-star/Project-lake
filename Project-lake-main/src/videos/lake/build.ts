// Procedural 3D sets & props for "Lubang 14 Inci yang Menelan Danau" (Lake Peigneur)
// Built on the proven two-tone Lambert + InkPass + hand-painted Canvas2D texture pipeline.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { rng, ctex, rep, grassHD, stoneHD, planksHD, beamHD } from "./paint";
import { twoTone } from "./shade";
import { NOINK } from "./ink";

export type Kit = Record<string, THREE.Object3D>;
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// ---------------- materials (shared, cached, all two-tone shaded) ----------------
const mats = new Map<string, THREE.Material>();
export const lam = (key: string, make: () => THREE.MeshLambertMaterialParameters) => {
  let m = mats.get(key) as THREE.MeshLambertMaterial | undefined;
  if (!m) {
    m = twoTone(new THREE.MeshLambertMaterial(make()));
    mats.set(key, m);
  }
  return m;
};

const f32 = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) => {
  const out = new Float32Array(a.count * a.itemSize);
  for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = a.getComponent(i, k);
  return new THREE.Float32BufferAttribute(out, a.itemSize);
};

export class Batch {
  private g = new Map<THREE.Material, THREE.BufferGeometry[]>();
  add(geo: THREE.BufferGeometry, mat: THREE.Material, m?: THREE.Matrix4) {
    const src = geo.index ? geo.toNonIndexed() : geo;
    const x = new THREE.BufferGeometry();
    x.setAttribute("position", f32(src.attributes.position));
    if (src.attributes.normal) x.setAttribute("normal", f32(src.attributes.normal)); else x.computeVertexNormals();
    x.setAttribute("uv", src.attributes.uv ? f32(src.attributes.uv) : new THREE.Float32BufferAttribute(new Float32Array(src.attributes.position.count * 2), 2));
    if (m) x.applyMatrix4(m);
    const l = this.g.get(mat);
    if (l) l.push(x); else this.g.set(mat, [x]);
  }
  build(parent: THREE.Object3D, cast = true) {
    for (const [mat, list] of this.g) {
      const mesh = new THREE.Mesh(mergeGeometries(list, false), mat);
      mesh.castShadow = cast; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false;
      parent.add(mesh);
    }
    this.g.clear();
  }
}

// ---------------- cartoon trees ----------------
const LEAF = ["#5aa83c", "#4c9a37", "#69b545", "#55a243", "#3f8f3c"];
const leafTex = (i: number) => ctex("leafS" + i, 256, 128, (g) => {
  const base = new THREE.Color(LEAF[i % LEAF.length]), top = base.clone().offsetHSL(0.01, 0.03, 0.08), bot = base.clone().offsetHSL(-0.01, 0, -0.08);
  const gr = g.createLinearGradient(0, 0, 0, 128);
  gr.addColorStop(0, "#" + top.getHexString()); gr.addColorStop(0.5, "#" + base.getHexString()); gr.addColorStop(1, "#" + bot.getHexString());
  g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
});
const leafMat = (i: number) => lam("leafS" + i, () => ({ map: leafTex(i) }));
const barkMat = () => lam("barkS", () => ({ color: "#8f5d3b" }));
const SPH = new THREE.SphereGeometry(1, 14, 10);
const TRUNK = new THREE.CylinderGeometry(0.55, 1, 1, 8, 1).translate(0, 0.5, 0);

export const addTree = (b: Batch, x: number, y: number, z: number, h: number, seed: number) => {
  const r = rng(Math.abs(Math.floor(seed * 97 + 13)));
  const leaf = leafMat(Math.floor(r() * 4));
  const tr = 0.07 * h, th = 0.42 * h;
  b.add(TRUNK, barkMat(), new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion(), V(tr, th, tr)));
  const cy = y + 0.62 * h;
  const put = (dx: number, dy: number, dz: number, rad: number) =>
    b.add(SPH, leaf, new THREE.Matrix4().compose(V(x + dx, cy + dy, z + dz), new THREE.Quaternion(), V(rad, rad * 0.88, rad)));
  put(0, 0, 0, 0.28 * h);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + r() * 0.5, d = 0.18 * h;
    put(Math.cos(a) * d, -0.05 * h, Math.sin(a) * d, 0.21 * h);
  }
  put(0, 0.16 * h, 0, 0.19 * h);
};

/** Helper to draw auto-fitted text inside Canvas2D textures so it never clips */
const fitText = (
  g: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  maxW: number,
  startPx: number,
  weight = "900",
  family = "sans-serif"
) => {
  let sz = startPx;
  g.font = `${weight} ${sz}px ${family}`;
  while (g.measureText(text).width > maxW && sz > 16) {
    sz -= 2;
    g.font = `${weight} ${sz}px ${family}`;
  }
  g.fillText(text, cx, cy);
};

// ---------------- Hand-Painted Custom Canvas2D Textures ----------------

// ===============================================================================================================
// SET 1: DANAU PEIGNEUR (air, tepi hutan, perahu nelayan, tiang ukur kedalaman 3 m, rig pengebor)
// ===============================================================================================================
const waterTex = () => ctex("lakeWaterTex", 512, 512, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, "#5aa9c6"); gr.addColorStop(1, "#3f8eb2");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "rgba(255,255,255,0.35)"; g.lineWidth = 3; g.lineCap = "round";
  for (let i = 0; i < 70; i++) {
    const x = r() * 512, y = r() * 512, w = 24 + r() * 46;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 6, x + w, y); g.stroke();
  }
});

export type LakeSet = { scenery: THREE.Object3D[]; root: THREE.Group; boat: THREE.Group; gauge: THREE.Group; rig: THREE.Group; drift: THREE.Group;
  tub: { root: THREE.Group; water: THREE.Mesh; drain: THREE.Group; plug: THREE.Mesh } };

export const buildLakeSet = (): LakeSet => {
  const root = new THREE.Group(), boat = new THREE.Group(), gauge = new THREE.Group(), rig = new THREE.Group();
  const b = new Batch();

  // ---- air + tepi danau + pepohonan ----
  const waterM = lam("lkWater", () => ({ map: rep(waterTex(), 14, 14) }));
  const grassM = lam("lkGrass", () => ({ map: rep(grassHD(), 10, 2) }));
  b.add(new THREE.BoxGeometry(110, 0.6, 110).translate(0, -0.3, -20), waterM);
  b.add(new THREE.BoxGeometry(110, 0.9, 16).translate(0, -0.05, -38), grassM);
  b.add(new THREE.BoxGeometry(16, 0.9, 70).translate(-38, -0.05, -10), grassM);
  b.add(new THREE.BoxGeometry(16, 0.9, 70).translate(38, -0.05, -10), grassM);
  for (let i = 0; i < 16; i++) {
    const x = -40 + i * 5.4 + ((i * 7) % 3), z = -33 - ((i * 5) % 6);
    addTree(b, x, 0.4, z, 4.2 + ((i * 3) % 4) * 0.5, 11 + i * 7);
  }
  for (let i = 0; i < 6; i++) {
    addTree(b, -29 - (i % 2) * 3, 0.4, -4 - i * 7, 4.4 + (i % 3) * 0.4, 101 + i * 5);
    addTree(b, 29 + (i % 2) * 3, 0.4, -4 - i * 7, 4.4 + (i % 3) * 0.4, 151 + i * 5);
  }
  // kanal sempit memotong tepi kanan (x 30..46, z -7.5), dipakai shot 15 (kanal mengalir terbalik)
  b.add(new THREE.BoxGeometry(16, 0.05, 3).translate(38, 0.43, -7.5), waterM);
  b.build(root, false);
  const scenery = [...root.children]; // air + tepi + pohon: disembunyikan saat latar video mode "full"

  // ---- perahu nelayan (posisi dunia: 0,0,-2.2) ----
  const bb = new Batch();
  const hullM = lam("lkHull", () => ({ color: "#b9743f" }));
  const inM = lam("lkHullIn", () => ({ color: "#d8a266" }));
  const trimM = lam("lkHullTrim", () => ({ color: "#7a4526" }));
  const redM = lam("lkRed", () => ({ color: "#d9423a" }));
  const lineM = lam("lkLine", () => ({ color: "#f3efe4" }));
  bb.add(new THREE.BoxGeometry(2.6, 0.34, 0.95).translate(0, 0.04, 0), hullM);
  bb.add(new THREE.BoxGeometry(0.67, 0.34, 0.67).rotateY(Math.PI / 4).translate(1.45, 0.04, 0), hullM);
  bb.add(new THREE.BoxGeometry(0.2, 0.3, 0.95).translate(-1.35, 0.06, 0), hullM);
  bb.add(new THREE.BoxGeometry(2.3, 0.04, 0.72).translate(0, 0.2, 0), inM);
  bb.add(new THREE.BoxGeometry(0.3, 0.07, 0.92).translate(-0.25, 0.27, 0), trimM);
  bb.add(new THREE.BoxGeometry(2.6, 0.07, 0.07).translate(0, 0.23, 0.47), trimM);
  bb.add(new THREE.BoxGeometry(2.6, 0.07, 0.07).translate(0, 0.23, -0.47), trimM);
  bb.add(new THREE.BoxGeometry(1.8, 0.03, 0.03).rotateZ(0.5).translate(1.0, 0.75, 0.2), trimM);
  bb.add(new THREE.BoxGeometry(0.008, 1.5, 0.008).translate(1.79, 0.45, 0.2), lineM);
  bb.add(new THREE.SphereGeometry(0.06, 12, 8).translate(1.79, 0.03, 0.2), redM);
  bb.build(boat, true);
  boat.position.set(0, 0, -2.2);

  // ---- tiang ukur kedalaman: 3 garis merah-putih = 3 m ----
  const gb = new Batch();
  const cream = lam("lkGaugeW", () => ({ color: "#f4ecd8" }));
  for (let i = 0; i < 3; i++) gb.add(new THREE.BoxGeometry(0.14, 0.8, 0.14).translate(0, 0.4 + 0.8 * i, 0), i % 2 ? cream : redM);
  gb.add(new THREE.BoxGeometry(0.2, 0.08, 0.2).translate(0, 2.44, 0), trimM);
  gb.build(gauge, true);
  gauge.position.set(1.9, 0, -1.6);

  // ---- rig pengebor minyak (posisi dunia: 0,0,-8; dek setinggi y = 0.9) ----
  const rb = new Batch();
  const steelM = lam("lkSteel", () => ({ color: "#6f7f8c" }));
  const yellowM = lam("lkYellow", () => ({ color: "#f2b632" }));
  const darkM = lam("lkPipe", () => ({ color: "#3a3f45" }));
  const orangeM = lam("lkOrange", () => ({ color: "#e0662c" }));
  const whiteM = lam("lkHut", () => ({ color: "#ece7dc" }));
  const roofM = lam("lkRoof", () => ({ color: "#b8403a" }));
  const deckM = lam("lkDeck", () => ({ map: rep(planksHD(), 2, 2) }));
  const holeM = lam("lkHole", () => ({ color: "#14202a" }));
  rb.add(new THREE.BoxGeometry(6, 1.2, 4.6).translate(0, 0.3, 0), steelM);
  rb.add(new THREE.BoxGeometry(5.9, 0.04, 4.5).translate(0, 0.92, 0), deckM);
  rb.add(new THREE.BoxGeometry(0.9, 0.05, 0.9).translate(0, 0.945, 0), holeM); // moon pool tempat pipa masuk
  for (const sx of [-1, 1]) {
    rb.add(new THREE.BoxGeometry(0.06, 0.06, 4.5).translate(sx * 2.95, 1.75, 0), yellowM);
    for (const z of [-2.2, -0.7, 0.8, 2.2]) rb.add(new THREE.BoxGeometry(0.06, 0.85, 0.06).translate(sx * 2.95, 1.33, z), yellowM);
  }
  rb.add(new THREE.BoxGeometry(5.9, 0.06, 0.06).translate(0, 1.75, -2.25), yellowM);
  rb.add(new THREE.BoxGeometry(6.04, 0.18, 4.64).translate(0, 0.62, 0), yellowM);
  for (let k = 0; k < 4; k++) {
    const hx = 1.1 - 0.16 * k, hz = 1.0 - 0.15 * k, y0 = 0.9 + 2.0 * k, yc = y0 + 1.0, yt = y0 + 2.0;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) rb.add(new THREE.BoxGeometry(0.14, 2.0, 0.14).translate(sx * hx, yc, sz * hz), yellowM);
    for (const sz of [-1, 1]) rb.add(new THREE.BoxGeometry(2 * hx, 0.1, 0.1).translate(0, yt, sz * hz), steelM);
    for (const sx of [-1, 1]) rb.add(new THREE.BoxGeometry(0.1, 0.1, 2 * hz).translate(sx * hx, yt, 0), steelM);
  }
  rb.add(new THREE.BoxGeometry(1.0, 0.5, 0.9).translate(0, 9.15, 0), yellowM);
  rb.add(new THREE.CylinderGeometry(0.09, 0.09, 9.7, 10).translate(0, 3.65, 0), darkM);
  rb.add(new THREE.BoxGeometry(1.2, 0.9, 0.9).translate(1.8, 1.35, 1.0), orangeM);
  rb.add(new THREE.BoxGeometry(1.4, 1.2, 1.1).translate(-1.9, 1.5, 1.2), whiteM);
  rb.add(new THREE.BoxGeometry(1.6, 0.14, 1.3).translate(-1.9, 2.17, 1.2), roofM);
  rb.build(rig, true);
  const warn = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 1.2, 0.4), fog: false }));
  warn.position.set(0, 9.55, 0); warn.layers.set(NOINK);
  rig.add(warn);
  rig.position.set(0, 0, -8);

  // ---- 13 tongkang + 4 pohon hanyut (shot 14), diposisikan per frame di World.update lewat driftPose ----
  const drift = new THREE.Group();
  const bargeCols = ["#8a6a4a", "#6d7f8c", "#a2503c", "#5a7a5a"];
  for (let i = 0; i < 13; i++) {
    const g = new THREE.Group(), bgb = new Batch(), col = bargeCols[i % 4];
    const hm = lam(`lkBarge${col}`, () => ({ color: col }));
    bgb.add(new THREE.BoxGeometry(2.4, 0.35, 1.0).translate(0, 0.05, 0), hm);
    bgb.add(new THREE.BoxGeometry(1.0, 0.3, 0.7).translate(0.3, 0.38, 0), trimM);
    bgb.build(g, true);
    drift.add(g);
  }
  for (let j = 0; j < 4; j++) {
    const g = new THREE.Group(), tb = new Batch();
    addTree(tb, 0, 0, 0, 3.2, 301 + j * 13);
    tb.build(g, true);
    drift.add(g);
  }
  drift.visible = false;

  // ---- bak mandi (analogi, shot 18-20): mengapung di (0,0,-2); lubang pembuangan di x 0.6 ----
  const tubRoot = new THREE.Group(), tbb = new Batch();
  const tubM = lam("lkTub", () => ({ color: "#f3efe6" }));
  const tubIn = lam("lkTubIn", () => ({ color: "#d6e2ea" }));
  for (const sz of [-1, 1]) tbb.add(new THREE.BoxGeometry(3.2, 0.9, 0.12).translate(0, 0.45, sz * 0.7), tubM);
  for (const sx of [-1, 1]) tbb.add(new THREE.BoxGeometry(0.12, 0.9, 1.52).translate(sx * 1.6, 0.45, 0), tubM);
  tbb.add(new THREE.BoxGeometry(3.2, 0.12, 1.52).translate(0, 0.06, 0), tubIn);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) tbb.add(new THREE.BoxGeometry(0.22, 0.14, 0.22).translate(sx * 1.35, -0.04, sz * 0.55), trimM);
  tbb.build(tubRoot, true);
  const tubWater = new THREE.Mesh(new THREE.BoxGeometry(2.96, 1, 1.28).translate(0, 0.5, 0), lam("lkTubWater", () => ({ color: "#62c4ea" })));
  tubWater.position.y = 0.12; tubWater.receiveShadow = true; tubWater.scale.y = 0.62;
  const saltM = lam("lkSalt", () => ({ color: "#f4eaf6" })), holeM2 = lam("lkHole2", () => ({ color: "#0c1822" }));
  const tubDrain = new THREE.Group();
  const ringM = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.03, 28), saltM);
  const holeMesh = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.04, 28), holeM2);
  holeMesh.position.y = 0.012;
  tubDrain.add(ringM, holeMesh);
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2, c = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12 + 0.05 * (k % 3), 0.28), saltM);
    c.position.set(1.12 * Math.cos(a), 0.06, 1.12 * Math.sin(a)); c.rotation.y = k * 0.7; c.castShadow = true;
    tubDrain.add(c);
  }
  tubDrain.position.set(0.6, 0.135, 0); tubDrain.scale.set(0.001, 1, 0.001); tubDrain.visible = false;
  const plug = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.12, 14), lam("lkPlug", () => ({ color: "#9aa6b0" })));
  plug.position.set(0.6, 0.18, 0); plug.castShadow = true;
  tubRoot.add(tubWater, tubDrain, plug);
  tubRoot.position.set(0, 0, -2); tubRoot.visible = false;

  root.add(boat, gauge, rig, drift, tubRoot);
  return { scenery, root, boat, gauge, rig, drift, tub: { root: tubRoot, water: tubWater, drain: tubDrain, plug } };
};

// ===============================================================================================================
// SET 2: TEROWONGAN TAMBANG GARAM (dinding garam berlapis, rangka kayu, lampu kuning, rembesan air)
// ===============================================================================================================
const saltTex = () => ctex("mineSaltTex", 512, 512, (g, r) => {
  g.fillStyle = "#efe3d8"; g.fillRect(0, 0, 512, 512);
  const cols = ["#e6d3c6", "#f6eee6", "#dcc2b8", "#f1e0d2", "#e9cfc4"];
  for (let i = 0; i < 46; i++) { g.fillStyle = cols[i % cols.length]; g.fillRect(0, r() * 512, 512, 5 + r() * 16); }
  for (let i = 0; i < 520; i++) { g.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.4})`; const s = 2 + r() * 5; g.fillRect(r() * 512, r() * 512, s, s); }
  g.strokeStyle = "rgba(120,90,80,0.35)"; g.lineWidth = 2;
  for (let i = 0; i < 26; i++) { const x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 40, y + 10 + r() * 22); g.stroke(); }
});

export type MineSet = { root: THREE.Group; flood: THREE.Mesh };

export const buildMineSet = (): MineSet => {
  const root = new THREE.Group();
  const b = new Batch(), top = new Batch();
  const saltM = lam("mnSalt", () => ({ map: rep(saltTex(), 1, 6) }));
  const floorM = lam("mnFloor", () => ({ color: "#cdb8ab" }));
  const timberM = lam("mnTimber", () => ({ color: "#8a5a34" }));
  const railM = lam("mnRail", () => ({ color: "#3b3640" }));
  const crackM = lam("mnCrack", () => ({ color: "#2a2230" }));
  const jetM = lam("mnJet", () => ({ color: "#7fd0ea" }));
  const cz = -18, L = 44;

  b.add(new THREE.BoxGeometry(3.8, 0.3, L).translate(0, -0.15, cz), floorM);
  b.add(new THREE.BoxGeometry(0.5, 3.4, L).translate(-2.05, 1.7, cz), saltM);
  b.add(new THREE.BoxGeometry(0.5, 3.4, L).translate(2.05, 1.7, cz), saltM);
  b.add(new THREE.BoxGeometry(4.6, 3.4, 0.5).translate(0, 1.7, -40), saltM);
  for (let z = 0; z >= -36; z -= 4) {
    for (const sx of [-1, 1]) b.add(new THREE.BoxGeometry(0.2, 3.2, 0.2).translate(sx * 1.65, 1.6, z), timberM);
    b.add(new THREE.BoxGeometry(3.7, 0.22, 0.24).translate(0, 3.2, z), timberM);
  }
  for (const sx of [-0.5, 0.5]) b.add(new THREE.BoxGeometry(0.06, 0.06, L).translate(sx, 0.03, cz), railM);
  // rembesan: retakan di dinding kanan + pancuran kecil
  b.add(new THREE.BoxGeometry(0.05, 0.55, 0.8).translate(1.77, 0.95, -6), crackM);
  b.add(new THREE.BoxGeometry(0.5, 0.12, 0.14).translate(1.5, 0.92, -6), jetM);
  b.add(new THREE.BoxGeometry(0.1, 0.8, 0.1).translate(1.27, 0.5, -6), jetM);
  b.build(root, false);
  top.add(new THREE.BoxGeometry(4.6, 0.5, L).translate(0, 3.65, cz), saltM);
  top.build(root, false);

  // lampu gantung kuning (NOINK, bercahaya)
  const lampM = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 1.9, 0.8), fog: false });
  for (let z = -2; z >= -34; z -= 8) {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), lampM);
    lamp.position.set(0, 2.95, z); lamp.layers.set(NOINK); root.add(lamp);
  }

  // genangan yang melebar: diskalakan di world.update
  const flood = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 36), lam("mnWater", () => ({ color: "#59bddb" })));
  flood.position.set(1.0, 0.03, -6); flood.receiveShadow = true;
  root.add(flood);
  return { root, flood };
};
