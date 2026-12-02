// Render beberapa frame jadi JPG di GitHub Actions (Linux, GL software "swangle").
// Pakai: node scripts/ci-stills.mjs --comp DemoShort --frames 35,355,1050 --scale 0.5 --out preview/stills
import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { ensureBrowser, renderStill, selectComposition } from "@remotion/renderer";

const arg = (name, def) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : def;
};

const comp = arg("comp", "DemoShort");
const frames = arg("frames", "0").split(",").map((x) => Number(x.trim())).filter((x) => Number.isFinite(x));
const scale = Number(arg("scale", "0.5"));
const outDir = path.resolve(arg("out", "preview/stills"));
fs.mkdirSync(outDir, { recursive: true });

const chromiumOptions = { gl: "swangle" };
const onBrowserLog = (l) => {
  if (l.type === "error" || l.type === "warning") console.log(`[${l.type}]`, l.text.slice(0, 300));
};

await ensureBrowser();
console.log("Bundling...");
const serveUrl = await bundle({
  entryPoint: path.resolve("src/index.ts"),
  publicDir: path.resolve("public"),
});
const composition = await selectComposition({ serveUrl, id: comp, chromiumOptions });
console.log(`Komposisi ${comp}: ${composition.durationInFrames} frame, ${composition.width}x${composition.height}`);

for (const f of frames) {
  const t0 = Date.now();
  const output = path.join(outDir, `${comp}_f${String(f).padStart(5, "0")}.jpg`);
  await renderStill({
    composition,
    serveUrl,
    frame: f,
    output,
    imageFormat: "jpeg",
    jpegQuality: 88,
    scale,
    chromiumOptions,
    timeoutInMilliseconds: 240000,
    onBrowserLog,
  });
  console.log(`still f${f}: ${((Date.now() - t0) / 1000).toFixed(1)} dtk -> ${output}`);
}
console.log("Selesai.");
