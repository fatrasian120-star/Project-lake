// Latar dunia dari VIDEO AI (Flow/Veo/Kling/dll). Klip diurai jadi urutan JPG di CI (scripts/prep_backdrops.py ->
// public/bd/<klip>/00001.jpg + src/videos/lake/bd-manifest.json). Bila klip belum ada, dunia prosedural lama dipakai
// apa adanya (aman: tidak ada klip = tampilan lama).
//
// Cara kerja: sebuah kuad layar (layer NOINK, tanpa outline, di belakang segalanya) menampilkan video. Garis cakrawala
// di video DIKUNCI ke cakrawala 3D (mengikuti pitch kamera), zoom mengikuti FOV, dan geser horizontal mengikuti yaw.
// Perahu, rig, karakter, bayangan, partikel tetap 3D di depan video, jadi tetap kena DOF/ink/bloom/grade.
//   mode "sky"  : video menggantikan langit saja; air/tepi/pohon 3D tetap.
//   mode "full" : air + tepi + pohon 3D disembunyikan, video jadi seluruh dunia (benda 3D "duduk" di air video).
import * as THREE from "three";
import { getInputProps, staticFile } from "remotion";
import manifest from "./bd-manifest.json";
import { NOINK } from "./ink";
import { SHOTS, camAt } from "./story";

export type BackdropClip = {
  horizon: number;      // posisi garis cakrawala di video, pecahan dari ATAS (0.42 = 42% dari atas)
  zoom?: number;        // zoom dasar (>=1.1 menyembunyikan tepi saat kamera bergerak). default 1.2
  push?: number;        // dorongan zoom pelan sepanjang shot (0.04 = 4%). default 0.04
  panScale?: number;    // seberapa besar video mengikuti yaw kamera (0 = diam di layar, 1 = terkunci ke dunia). default 0.6
  horizonShift?: number;// koreksi halus cakrawala 3D (pecahan tinggi layar, + = naik). default 0
  tint?: [number, number, number]; // pengali warna agar cocok dengan grading shot
  exposure?: number;    // default 1
  rate?: number;        // kecepatan putar (1 = normal)
  start?: number;       // detik awal dalam klip
  pingpong?: boolean;   // maju-mundur untuk loop mulus (default true)
};

export type ShotBackdrop = { clip: string; mode: "sky" | "full"; maxCamY?: number; minElev?: number };

/** Klip yang tersedia. Kunci = nama file video di video/lake-peigneur/backdrops/<kunci>.mp4 */
export const CLIPS: Record<string, BackdropClip> = {
  // horizon & zoom diukur dari klip asli (720x1280): garis air/tepi di 49% / 60% / 64% dari atas
  danau_siang: { horizon: 0.49, zoom: 1.2, tint: [1, 1, 1] },
  danau_golden: { horizon: 0.60, zoom: 1.4, tint: [1.02, 0.98, 0.94] },
  danau_badai: { horizon: 0.64, zoom: 1.45, tint: [0.95, 0.97, 1.0], rate: 1.15 },
};

/** Shot -> klip. Shot tambang (5, 10-12) sengaja tidak ada: terowongan 3D tertutup. */
export const SHOT_BD: Record<number, ShotBackdrop> = {
  1: { clip: "danau_golden", mode: "full" }, 2: { clip: "danau_golden", mode: "full" },
  3: { clip: "danau_siang", mode: "full" }, 4: { clip: "danau_siang", mode: "full" },
  6: { clip: "danau_siang", mode: "full" }, 7: { clip: "danau_siang", mode: "full" },
  8: { clip: "danau_siang", mode: "full" }, 9: { clip: "danau_siang", mode: "full" },
  13: { clip: "danau_badai", mode: "sky" }, 14: { clip: "danau_badai", mode: "sky" }, 15: { clip: "danau_badai", mode: "sky" },
  16: { clip: "danau_badai", mode: "full" }, 17: { clip: "danau_siang", mode: "full" },
  18: { clip: "danau_siang", mode: "sky" }, 19: { clip: "danau_siang", mode: "sky" }, 20: { clip: "danau_siang", mode: "sky" },
  21: { clip: "danau_siang", mode: "sky" }, 22: { clip: "danau_siang", mode: "sky" }, 23: { clip: "danau_siang", mode: "sky" }, 24: { clip: "danau_siang", mode: "sky" },
  25: { clip: "danau_golden", mode: "full" }, 26: { clip: "danau_golden", mode: "full", maxCamY: 6 },
};

const FRAMES = manifest as Record<string, { n: number }>;
export const hasClip = (key: string) => !!FRAMES[key]?.n;
export const backdropEnabled = () => (getInputProps() as { backdrop?: boolean }).backdrop !== false;

const SLACK = 1.25; // kuad dibuat 25% lebih besar dari layar agar roll kamera tidak membuka tepi
const DIST = 900;

const VERT = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const FRAG = /* glsl */ `
uniform sampler2D map; uniform float uHor, uHY, uZoom, uPan, uExp, uSlack; uniform vec3 uTint; varying vec2 vUv;
void main(){
  vec2 s = (vUv - 0.5) * uSlack + 0.5;
  vec2 uv = vec2(0.5 + (s.x - 0.5) / uZoom + uPan, uHor + (s.y - uHY) / uZoom);
  vec3 c = texture2D(map, clamp(uv, vec2(0.002), vec2(0.998))).rgb * uTint * uExp;
  gl_FragColor = vec4(c, 1.0);
}`;

export class VideoBackdrop {
  mesh: THREE.Mesh;
  url = "";
  private tex = new THREE.Texture();
  private mat: THREE.ShaderMaterial;
  private fwd = new THREE.Vector3();

  constructor() {
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.minFilter = THREE.LinearFilter; this.tex.magFilter = THREE.LinearFilter; this.tex.generateMipmaps = false;
    this.mat = new THREE.ShaderMaterial({
      uniforms: {
        map: { value: this.tex }, uHor: { value: 0.58 }, uHY: { value: 0.5 }, uZoom: { value: 1.2 }, uPan: { value: 0 },
        uExp: { value: 1 }, uSlack: { value: SLACK }, uTint: { value: new THREE.Vector3(1, 1, 1) },
      },
      vertexShader: VERT, fragmentShader: FRAG, depthTest: false, depthWrite: false, fog: false, side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.mat);
    this.mesh.renderOrder = -3; this.mesh.frustumCulled = false; this.mesh.layers.set(NOINK); this.mesh.visible = false;
  }

  /** URL frame JPG untuk shot `id` pada frame global `f` (null bila shot ini tanpa klip). */
  urlFor(id: number, f: number): string | null {
    const sb = SHOT_BD[id], clip = sb && CLIPS[sb.clip], n = sb ? FRAMES[sb.clip]?.n ?? 0 : 0;
    if (!sb || !clip || !n || !backdropEnabled()) return null;
    const s = SHOTS[id - 1];
    const t = (f - s.a) * (clip.rate ?? 1) + (clip.start ?? 0) * 30;
    let k: number;
    if (clip.pingpong === false || n < 3) k = ((Math.round(t) % n) + n) % n;
    else { const p = 2 * (n - 1), m = ((Math.round(t) % p) + p) % p; k = m < n ? m : p - m; }
    return staticFile(`bd/${sb.clip}/${String(k + 1).padStart(5, "0")}.jpg`);
  }

  async load(url: string) {
    if (url === this.url) return;
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await img.decode();
    this.tex.image = img; this.tex.needsUpdate = true; this.url = url;
  }

  /** dipanggil tiap frame setelah kamera diatur; q0 = orientasi kamera SEBELUM roll. Kembalikan apakah video aktif. */
  place(id: number, f: number, cam: THREE.PerspectiveCamera, q0: THREE.Quaternion): { on: boolean; full: boolean } {
    const sb = SHOT_BD[id], clip = sb && CLIPS[sb.clip];
    if (!sb || !clip || !hasClip(sb.clip) || !this.url || !backdropEnabled()) { this.mesh.visible = false; return { on: false, full: false }; }
    const fovR = THREE.MathUtils.degToRad(cam.fov), aspect = 1080 / 1920, th = Math.tan(fovR / 2);
    this.fwd.set(0, 0, -1).applyQuaternion(q0);
    const elev = Math.asin(THREE.MathUtils.clamp(this.fwd.y, -1, 1));
    const hNdc = -Math.tan(elev) / th + (clip.horizonShift ?? 0) * 2;            // cakrawala 3D di layar (NDC)
    const s = SHOTS[id - 1], p0 = camAt(id, s.a);
    const psi = (x: number, z: number) => Math.atan2(x, -z);
    const dpsi = psi(this.fwd.x, this.fwd.z) - psi(p0.look[0] - p0.pos[0], p0.look[2] - p0.pos[2]);
    const dp = Math.atan2(Math.sin(dpsi), Math.cos(dpsi));
    const hfov = 2 * Math.atan(th * aspect);
    const u = THREE.MathUtils.clamp((f - s.a) / Math.max(1, s.b - s.a), 0, 1);
    const zoom = (clip.zoom ?? 1.2) * (Math.tan(THREE.MathUtils.degToRad(38) / 2) / th) * (1 + (clip.push ?? 0.04) * u);
    const z = THREE.MathUtils.clamp(zoom, 0.9, 3);
    const U = this.mat.uniforms;
    U.uHor.value = 1 - clip.horizon; U.uHY.value = 0.5 + 0.5 * hNdc; U.uZoom.value = z;
    U.uPan.value = (dp / hfov / z) * (clip.panScale ?? 0.6);
    U.uExp.value = clip.exposure ?? 1; U.uTint.value.set(...(clip.tint ?? [1, 1, 1]));
    const h = 2 * DIST * th * SLACK;
    this.mesh.scale.set(h * aspect, h, 1);
    this.mesh.position.copy(cam.position).addScaledVector(this.fwd, DIST);
    this.mesh.quaternion.copy(q0);
    this.mesh.visible = true;
    const full = sb.mode === "full" && cam.position.y < (sb.maxCamY ?? 7) && elev > (sb.minElev ?? -0.5);
    return { on: true, full };
  }
}
