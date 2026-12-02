# Paket Prompt Latar (ChatGPT) - Lubang 14 Inci yang Menelan Danau

Dipakai untuk membuat 10 gambar latar. Engine (LakePainted) menambah sendiri: karakter, label, caption, kabut, cahaya, rumput depan, pusaran, air banjir, percikan.
Jadi gambar latar HARUS: tanpa orang, tanpa teks, tanpa perahu/rig tambahan di luar yang diminta.

## Cara pakai di HP
1. Buka SATU chat baru di ChatGPT untuk semua gambar (supaya gaya konsisten).
2. Kirim BLOK GAYA dulu, lalu satu per satu prompt lokasi (tempel blok gaya di awal tiap prompt).
3. Ukuran: minta portrait 1024x1536. Letakkan hal penting di tengah 80% lebar (sisi kiri/kanan akan terpotong ke 9:16).
4. Kalau hasil kurang pas, ketik: "gaya sama dengan gambar sebelumnya, ubah: ...".
5. Simpan dengan nama persis seperti di bawah, unggah ke folder `public/bg/` di repo GitHub (Add file > Upload files). Format jpg/png/webp semua diterima.

## BLOK GAYA (tempel di awal setiap prompt)
Semi-realistic digital painting, painterly textured illustration, warm cinematic lighting, soft atmospheric haze, rich layered depth (foreground, midground, background), harmonious vibrant palette, soft volumetric light, hand-painted brush texture, vertical portrait composition. Absolutely no people, no characters, no text, no letters, no watermark, no logo. Keep the lower-center ground area open and uncluttered (characters will be added later).

## 10 prompt lokasi

1. danau_pagi.jpg
Calm shallow freshwater lake in Louisiana at early morning, cypress trees with hanging moss along the far shore, thin mist over the water, reeds at the edges, pale golden sunrise sky. Wide open water in the lower half. No boats.

2. danau_senja.jpg
The same Louisiana lake at golden hour sunset, glowing orange and pink sky, deeper dark teal water with warm reflections, cypress silhouettes on the far shore, a few birds in the sky. No boats.

3. rig_menara.jpg
1980 oil drilling rig on a steel barge platform in the middle of a lake, tall steel derrick tower, cables, pipes, small shed, daylight, blue sky, cypress shoreline in the distance, rig seen from lake level so the tower rises into the upper half.

4. rig_dek.jpg
Close view of an oil rig working deck on a lake: steel platform with wooden planks, a thick drill pipe at the center going down into a dark opening, pipe racks, tanks, handrails, lake and distant trees behind. Slightly low camera angle, daytime.

5. tambang_garam.jpg
Underground salt mine tunnel, walls of pale white-pink crystalline rock salt, wooden support beams, narrow rail tracks on the floor going into the distance, hanging lamps with warm glow, floating dust in the light, deep perspective.

6. tambang_banjir.jpg
The same salt mine tunnel but flooding: muddy water spreading over the floor reflecting the lamps, cracks in the ceiling, water dripping, tense dramatic warm and cold light, deep perspective.

7. pusaran.jpg
Wide aerial-ish view of a lake whose surface is collapsing into a huge sinkhole: dark funnel depression in the center, churning brown-teal water, white foam, dramatic cloudy sky, muddy shore edges breaking away. No boats, no debris (added later).

8. kanal_terbalik.jpg
A narrow man-made canal through Louisiana swampland, grassy banks, cypress trees, water rushing fast with ripples and foam, bright daylight, long perspective of the canal toward the horizon. Water fills the lower half.

9. bak_mandi.jpg
Cozy old-fashioned bathroom interior, white porcelain bathtub in the center with visible drain and chain plug, tiled wall, window light, warm tones, simple clean painted style. No people, no taps with text.

10. tepi_danau.jpg
Grassy lakeshore on a sunny day, one big tree on the left, lake and distant tree line behind, bright blue sky with soft clouds, wide empty grass area in the lower center for two characters to stand.

## Opsional: lapisan depan (parallax lebih kaya)
Nama `<lokasi>_fg.png` (contoh `danau_pagi_fg.png`). Prompt: "Foreground framing elements only (reeds, rocks, leaves) on a transparent background, along the bottom corners and bottom edge, same painterly style, transparent PNG." Kalau file ada, engine memakainya otomatis dan menggerakkannya lebih cepat dari latar; kalau tidak ada, dilewati.
