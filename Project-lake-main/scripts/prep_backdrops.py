#!/usr/bin/env python3
"""Urai klip video AI jadi urutan JPG untuk latar dunia.
  video/lake-peigneur/backdrops/<klip>.mp4  ->  public/bd/<klip>/00001.jpg ...  + src/videos/lake/bd-manifest.json
Dijalankan otomatis oleh workflow (di folder framework setelah proyek ditimpakan). Lokal: python3 scripts/prep_backdrops.py
Tanpa klip = manifest kosong = dunia prosedural lama tetap dipakai."""
import argparse, json, shutil, subprocess, sys
from pathlib import Path

ap = argparse.ArgumentParser()
ap.add_argument("--src", default="video/lake-peigneur/backdrops")
ap.add_argument("--out", default="public/bd")
ap.add_argument("--manifest", default="src/videos/lake/bd-manifest.json")
ap.add_argument("--width", type=int, default=720)
ap.add_argument("--height", type=int, default=1280)
ap.add_argument("--quality", type=int, default=4)  # JPG q:v (2 bagus ... 8 kecil)
a = ap.parse_args()

src, out = Path(a.src), Path(a.out)
if out.exists(): shutil.rmtree(out)
man = {}
clips = sorted(p for p in src.glob("*") if p.suffix.lower() in (".mp4", ".mov", ".webm", ".mkv"))
for c in clips:
    d = out / c.stem; d.mkdir(parents=True, exist_ok=True)
    # 30 fps, isi bingkai 9:16 (potong tengah bila klip 16:9), lalu JPG
    vf = f"fps=30,scale={a.width}:{a.height}:force_original_aspect_ratio=increase,crop={a.width}:{a.height}"
    r = subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(c), "-vf", vf, "-q:v", str(a.quality), str(d / "%05d.jpg")])
    if r.returncode: sys.exit(f"ffmpeg gagal untuk {c}")
    n = len(list(d.glob("*.jpg")))
    man[c.stem] = {"n": n}
    print(f"{c.name}: {n} frame ({n / 30:.1f} dtk)")
Path(a.manifest).parent.mkdir(parents=True, exist_ok=True)
Path(a.manifest).write_text(json.dumps(man, indent=1))
print("manifest:", man if man else "kosong (tidak ada klip, dunia prosedural dipakai)")
