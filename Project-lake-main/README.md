# Project-lake — "Lubang 14 Inci yang Menelan Danau"

Remotion + Three.js (framework `2d-in-3d-animation-agent`), 97,2 dtk, 26 shot. Cara render: Actions > render-paralel.

## Tambahan v2: dunia hidup
### 1. Latar video AI (`src/videos/lake/backdrop.ts`)
Video AI jadi lapisan dunia di belakang semua benda 3D. Cakrawala video dikunci ke cakrawala 3D, zoom mengikuti FOV, geser mengikuti yaw.
- `mode: "sky"`  video menggantikan langit; air/tepi/pohon 3D tetap.
- `mode: "full"` air + tepi + pohon 3D disembunyikan; perahu, rig, karakter, bayangan tetap 3D di atas air video.
  Otomatis kembali ke dunia 3D bila kamera naik tinggi/menunduk (`maxCamY`, `minElev`), mis. crane naik shot 26.
- Klip: `video/lake-peigneur/backdrops/<nama>.mp4`; prompt ada di `PROMPTS.md`. Pemetaan shot -> klip: `SHOT_BD`.
- Tanpa klip = tampilan lama persis. Matikan sementara: `--props` / input `{"backdrop":false}`.
- CI mengurai klip jadi JPG (`scripts/prep_backdrops.py`) di langkah baru workflow. Tidak ada file besar di repo.

### 2. Efek visual (`src/videos/lake/fx2d.tsx`)
Debu cahaya, berkas matahari (golden hour), tetes + hujan di lensa (shot badai/pusaran), riak kejut + garis kecepatan + kilat
pada 5 momen pukulan (menelan, bor tersangkut x2, rig tenggelam, stempel), debu & lampu berkedip di tambang, vignette denyut jantung.
Sakelar per efek: `FX_ON`. Matikan semua: `{"fx":false}`.

### 3. Efek suara (`scripts/make_mix.py`)
Lapis SFX baru: kicau burung, riak air, angin, dengung mesin rig + denting rantai, riser sebelum flash/pusaran/stempel, dentuman,
rig mengerang sebelum tenggelam, gelembung pusaran, tetes air & retak garam di tambang, dengung lampu. `SFX2 = 0` mematikan lapis ini.
`lake_mix.wav` sudah dibuat ulang; jalankan `python3 scripts/make_mix.py` bila suara/timeline berubah.
Workflow render-paralel kini memasang `lake_mix.wav` (sebelumnya hanya `voice.wav`, jadi SFX/musik tidak ikut di video akhir).

## Urutan kerja
1. Buat 3 klip (PROMPTS.md) -> taruh di `video/lake-peigneur/backdrops/`.
2. render-stills -> cek cakrawala -> sesuaikan `horizon` / `horizonShift`.
3. render-paralel (uji -> full).

## Catatan
Folder `.github/` di zip TIDAK ikut diekstrak oleh workflow unzip. Unggah 2 file workflow yang berubah secara manual:
`render-paralel.yml` dan `render-stills.yml`.
