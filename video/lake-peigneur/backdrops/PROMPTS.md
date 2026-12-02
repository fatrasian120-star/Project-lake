# Prompt video latar (Flow / Veo / Kling / dll)

Taruh hasilnya di folder ini dengan nama persis: `danau_siang.mp4`, `danau_golden.mp4`, `danau_badai.mp4`.
Format apa pun boleh (16:9 dipotong tengah otomatis, 9:16 lebih baik). Durasi 5-8 dtk cukup: diputar maju-mundur (ping-pong) agar loop mulus.

## Aturan umum (WAJIB agar menyatu dengan dunia 3D)
- Kamera **diam / terkunci** (static, locked-off, no camera movement). Gerak kamera ditangani engine.
- **Garis cakrawala (tepi danau/pohon jauh) di sekitar 42% dari atas** frame, rata/horizontal. Nanti ukur dan isi `horizon` di `src/videos/lake/backdrop.ts`.
- **Tanpa orang, perahu, rig, bangunan, teks.** Hanya langit, awan, air, tepi hutan jauh.
- Gaya: stylized cartoon, flat colors, cel-shaded, soft painted clouds, bold simple shapes, selaras dengan karakter berkontur tebal. Hindari fotorealistis (akan bentrok dengan dunia toon).
- Loop: bila ada "first frame + last frame", pakai gambar yang SAMA untuk keduanya.
- Gerakan hidup: awan melayang pelan, air beriak lembut, daun pohon bergoyang, kilau air.

## 1. danau_siang (shot 3-4, 6-9, 17-24)
```
Locked-off static shot, vertical 9:16. Stylized cartoon lake landscape in bright midday. Horizon line at 42% from the top.
Upper half: saturated blue sky with soft painted white clouds drifting slowly to the right. Far shoreline with a row of round
cartoon trees, leaves swaying gently. Lower half: calm turquoise lake water with gentle ripples, white wavelet streaks and sun
glitter moving slowly. Flat cel-shaded colors, thin dark outlines, clean simple shapes. No people, no boats, no buildings, no text.
No camera movement. Seamless loop.
```

## 2. danau_golden (shot 1-2, 25-26)
```
Locked-off static shot, vertical 9:16. Stylized cartoon lake at golden hour. Horizon at 42% from the top. Warm orange-pink sky,
large soft clouds with glowing edges drifting slowly, low sun glow near the right side. Distant shoreline of dark green round
trees swaying lightly. Lower half: calm water reflecting warm gold and pink, slow ripples and sparkling highlights.
Flat cel-shaded colors, soft painterly gradients. No people, no boats, no text. No camera movement. Seamless loop.
```

## 3. danau_badai (shot 16 dan dramatis 13-15)
```
Locked-off static shot, vertical 9:16. Stylized cartoon lake under a gathering storm. Horizon at 40% from the top. Heavy dark
grey-blue clouds rolling and churning, a few bright cloud breaks, distant shoreline of dark trees bending in strong wind.
Lower half: choppy dark teal water with fast whitecaps and swirling foam. Flat cel-shaded colors, bold shapes, dramatic mood.
No people, no boats, no text. No camera movement. Seamless loop.
```

## Setelah klip masuk
1. Unggah klip ke folder ini (repo GitHub).
2. Jalankan **render-stills** dulu (frame mis. `63,300,1400,2700`) dan lihat apakah cakrawala video pas dengan danau 3D.
   Geser dengan `horizonShift` (+ naik / - turun) atau ubah `horizon` per klip di `backdrop.ts`.
3. Jalankan **render-paralel** (mode uji, lalu full). Latar tidak ada = tampilan lama (aman).

## Ukuran file
Klip diurai jadi JPG 720x1280 hanya di server GitHub (tidak masuk repo). Klip 8-10 dtk x 3 = ±10 MB di repo.
