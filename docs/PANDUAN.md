# Panduan LakePainted (gaya latar lukisan berlapis)

## Pasang (dari HP)
1. Unggah `lake-painted.zip` ke root repo (Add file > Upload files).
2. Actions > unzip > Run workflow, isi zip_path = `lake-painted.zip`. Ini menimpa `src/Root.tsx` dan menambah `src/videos/lakep/`. Komposisi lama `LakeShort` tetap ada.
3. Buat 10 gambar latar dengan `PROMPT-LATAR.md`, unggah ke `public/bg/`.

## Uji
Actions > render-stills: composition = `LakePainted`, frames = `100,330,800,1100,1450,1700,2020,2400,2800`.
Latar yang belum ada otomatis jadi gradien berlabel "[ latar: nama ]", jadi render tidak error.

## Render penuh
Actions > render-paralel: composition = `LakePainted`, mode = full, total_frames = 2915 (angka di log still bila suara dibuat ulang).

## Perbaiki fakta di narasi (disarankan)
Sumber utama menyebut SEBELAS tongkang (bukan tiga belas). Di `video/lake-peigneur/script.json` ganti "tiga belas tongkang" menjadi "sebelas tongkang", jalankan workflow suara. Batas shot dan caption mengikuti suara baru otomatis. Label di layar sudah "11 TONGKANG".

## Mengubah isi
Semua ada di `src/videos/lakep/plan.ts`: tiap shot = latar, kamera (zoom/geser), karakter, label, efek.
Karakter: nelayan, kru1, kru2, tambang1, tambang2. Ekspresi: netral, kaget, cemas, senyum, datar, nyengir, bingung.
