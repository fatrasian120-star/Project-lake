// Render satu potongan frame [start..end] (inklusif) menjadi mp4 TANPA audio.
// Audio digabung belakangan oleh job merge, jadi semua potongan identik pengaturannya.
// Pakai: node scripts/ci-shard.mjs --comp PeigneurShort --start 0 --end 145 --scale 1 --out out/part_000.mp4 --concurrency 2
import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { ensureBrowser, renderMedia, selectComposition } from "@remotion/renderer";

const arg = (name, def) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : def;
};

const comp = arg("comp", "DemoShort");
const start = Number(arg("start", "0"));
const end = Number(arg("end", "0"));
const scale = Number(arg("scale", "1"));
const concurrency = Number(arg("concurrency", "2"));
const crf = Number(arg("crf", "18"));
const out = path.resolve(arg("out", "out/part_000.mp4"));
fs.mkdirSync(path.dirname(out), { recursive: true });

const chromiumOptions = { gl: "swangle" };
const onBrowserLog = (l) => {
  if (l.type === "error") console.log(`[${l.type}]`, l.text.slice(0, 300));
};

await ensureBrowser();
console.log(`Shard ${start}-${end} (${end - start + 1} frame), skala ${scale}, concurrency ${concurrency}`);
const serveUrl = await bundle({
  entryPoint: path.resolve("src/index.ts"),
  publicDir: path.resolve("public"),
});
const composition = await selectComposition({ serveUrl, id: comp, chromiumOptions });
if (end >= composition.durationInFrames) {
  throw new Error(`end=${end} melebihi durasi komposisi (${composition.durationInFrames} frame)`);
}

const t0 = Date.now();
await renderMedia({
  composition,
  serveUrl,
  codec: "h264",
  pixelFormat: "yuv420p",
  outputLocation: out,
  frameRange: [start, end],
  imageFormat: "jpeg",
  crf,
  scale,
  muted: true,
  concurrency,
  chromiumOptions,
  timeoutInMilliseconds: 600000,
  onBrowserLog,
  onProgress: ({ renderedFrames, encodedFrames }) => {
    if (renderedFrames % 25 === 0) console.log(`rendered ${renderedFrames}, encoded ${encodedFrames}`);
  },
});
const sec = (Date.now() - t0) / 1000;
const n = end - start + 1;
console.log(`Selesai: ${n} frame dalam ${sec.toFixed(1)} dtk = ${(sec / n).toFixed(2)} dtk/frame -> ${out}`);
