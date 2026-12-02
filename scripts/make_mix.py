#!/usr/bin/env python3
"""Langkah audio: voice.wav + SFX sintetis + musik latar -> video/lake-peigneur/audio/lake_mix.wav (48 kHz mono).
Semua suara dibuat dari kode (tanpa file luar). Waktu SFX dikunci ke story.ts (30 fps).
Pakai: python3 scripts/make_mix.py"""
import wave, sys
from pathlib import Path
import numpy as np
from scipy.signal import butter, lfilter

SR = 48000
root = Path(__file__).resolve().parent.parent
vp = root / "video/lake-peigneur/voice/voice.wav"
out = root / "video/lake-peigneur/audio/lake_mix.wav"
rng = np.random.default_rng(7)

with wave.open(str(vp)) as w:
    voice = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
N = len(voice)
T = N / SR
t_all = np.arange(N) / SR

def f2s(f): return f / 30.0
def lp(x, fc, o=2): b, a = butter(o, fc / (SR / 2), "low"); return lfilter(b, a, x)
def hp(x, fc, o=2): b, a = butter(o, fc / (SR / 2), "high"); return lfilter(b, a, x)
def bp(x, lo, hi, o=2): b, a = butter(o, [lo / (SR / 2), hi / (SR / 2)], "band"); return lfilter(b, a, x)
def noise(n): return rng.standard_normal(n).astype(np.float32)
def env_ad(n, a, d):
    e = np.ones(n, np.float32); na = max(1, int(a * SR)); e[:na] = np.linspace(0, 1, na)
    e[na:] = np.exp(-np.arange(n - na) / (d * SR)); return e

sfx = np.zeros(N, np.float32)
def put(t0, x, g=1.0):
    i = int(t0 * SR)
    if i >= N: return
    x = x[: N - i]; sfx[i:i + len(x)] += x * g

def thud(f0=120, f1=45, dur=0.5, g=1.0):
    n = int(dur * SR); t = np.arange(n) / SR; f = f1 + (f0 - f1) * np.exp(-t * 14)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * env_ad(n, 0.003, dur / 4)).astype(np.float32) * g
def splash(dur=0.9, g=1.0, fc=3500):
    n = int(dur * SR); return lp(noise(n), fc) * env_ad(n, 0.01, dur / 3) * g
def whoosh(dur=0.6, g=1.0, up=True):
    n = int(dur * SR); x = noise(n); k = np.linspace(0, 1, n) if up else np.linspace(1, 0, n)
    y = np.zeros(n, np.float32); step = 2400
    for i in range(0, n - step, step):
        fc = 300 + 5000 * k[i] ** 2; y[i:i + step] = bp(x[i:i + step], fc * 0.6, fc * 1.4, 1)
    return y * np.sin(np.linspace(0, np.pi, n)) ** 1.5 * g
def clunk(f=180, dur=0.45, g=1.0):
    n = int(dur * SR); t = np.arange(n) / SR
    tone = (np.sin(2 * np.pi * f * t) + 0.6 * np.sin(2 * np.pi * f * 2.76 * t)) * np.exp(-t * 11)
    return (tone + 0.5 * hp(noise(n), 1500) * np.exp(-t * 40)).astype(np.float32) * g
def creak(dur=0.5, g=1.0):
    n = int(dur * SR); t = np.arange(n) / SR; f = 420 + 160 * np.sin(2 * np.pi * 7 * t) + 120 * t
    return (np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.4 + 0.2 * noise(n)).astype(np.float32) * np.sin(np.pi * t / dur) * g * 0.5
def step(g=1.0):
    n = int(0.12 * SR); return lp(noise(n), 700) * env_ad(n, 0.002, 0.03) * g
def ping(f, g=1.0):
    n = int(0.5 * SR); t = np.arange(n) / SR; return (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 2.0 * t)).astype(np.float32) * np.exp(-t * 9) * g
def bed(t0, t1, fc, g, lfo=0.0, lo=80):
    i0, i1 = int(t0 * SR), min(N, int(t1 * SR)); n = i1 - i0
    x = bp(noise(n), lo, fc, 2)
    e = np.minimum(1, np.minimum(np.arange(n) / (0.8 * SR), (n - np.arange(n)) / (1.2 * SR))).astype(np.float32)
    if lfo: e = e * (0.7 + 0.3 * np.sin(2 * np.pi * lfo * np.arange(n) / SR))
    sfx[i0:i1] += x * e * g

# ---- SFX (waktu detik, dari story.ts) ----
put(2.1, thud(150, 50, 0.7), 0.5); put(2.1, splash(1.0, 0.25, 1800))          # "menelan"
put(f2s(133), whoosh(0.5, 0.5, True))                                           # flash setelah hook
bed(0.0, 4.4, 3000, 0.02, 0.2)                                                  # air tenang (hook)
bed(4.8, 19.9, 2500, 0.025, 0.15)                                               # danau (setting)
for tt in (24.8, 25.4): put(tt, clunk(170, 0.5, 0.55), 1.0)                     # bor tersangkut
put(f2s(808), creak(0.6, 0.5)); put(f2s(838), creak(0.55, 0.5)); put(f2s(862), creak(0.5, 0.6))  # derit
for k in range(8): put(f2s(890) + k * 0.2, step(0.5 if k % 2 else 0.4))         # kru berlari
bed(f2s(951), f2s(1332), 4500, 0.07, 0.6, 200)                                  # air merembes di tambang
bed(f2s(1098), f2s(1332), 800, 0.06, 0.4, 40)                                   # gemuruh makin dalam
put(45.2, thud(110, 35, 1.4), 0.9); put(45.2, splash(1.6, 0.5, 4000))           # rig tenggelam
bed(45.5, 57.4, 1200, 0.12, 0.35, 60)                                           # pusaran
for i in range(13): put(46.5 + i * 0.75, splash(0.5, 0.18, 1500))               # tongkang tenggelam
put(f2s(1566), whoosh(0.8, 0.25, False))                                         # kanal terbalik
put(f2s(2018) + 0.05, thud(500, 300, 0.12), 0.7)                                 # pop sumbat
bed(f2s(2040), f2s(2277), 1800, 0.06, 1.5, 120)                                  # air surut di bak
for k in range(10): put(f2s(2050) + k * 0.6, splash(0.3, 0.1, 900))             # glug
put(78.9, thud(90, 40, 0.5), 1.0); put(78.9, hp(noise(int(0.12 * SR)), 800) * env_ad(int(0.12 * SR), 0.001, 0.03), 0.6)  # stempel
for k in range(14): put(f2s(2530) + k * 0.28 + 0.07 * (k % 3), ping([1318, 1568, 1760, 2093][k % 4]), 0.12)  # koin
bed(89.4, T, 2500, 0.02, 0.15)                                                  # air tenang (twist)


# ======================= SFX LAPIS 2 (dunia lebih hidup) =======================
# Semua sintetis & dikunci ke story.ts. Atur volume global lapis ini lewat SFX2 (0 = mati).
SFX2 = 1.0
def put2(t0, x, g=1.0): put(t0, x, g * SFX2)
def bird(f0=3200, dur=0.18, g=1.0):
    n = int(dur * SR); t = np.arange(n) / SR
    f = f0 * (1 + 0.45 * np.sin(2 * np.pi * (9 + 6 * rng.random()) * t) * np.exp(-t * 5) + 0.35 * t / dur)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / dur) ** 2).astype(np.float32) * g
def drip(g=1.0):
    n = int(0.35 * SR); t = np.arange(n) / SR; f = 900 * np.exp(-t * 14) + 380
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 16)).astype(np.float32) * g
def bubble(g=1.0):
    n = int(0.12 * SR); t = np.arange(n) / SR; f = 300 + 1800 * t / 0.12
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 28)).astype(np.float32) * g
def groan(dur=3.0, f0=95, f1=48, g=1.0):
    n = int(dur * SR); t = np.arange(n) / SR; f = np.linspace(f0, f1, n) * (1 + 0.025 * np.sin(2 * np.pi * 5.5 * t))
    saw = 2 * ((np.cumsum(f) / SR) % 1) - 1
    return lp(saw.astype(np.float32), 420) * np.sin(np.pi * t / dur) ** 1.2 * g
def riser(dur=1.8, g=1.0):
    n = int(dur * SR); x = noise(n); y = np.zeros(n, np.float32); step = 2400; k = np.linspace(0, 1, n)
    for i in range(0, n - step, step):
        fc = 250 + 7000 * k[i] ** 2.2; y[i:i + step] = bp(x[i:i + step], fc * 0.5, fc * 1.5, 1)
    return y * (k ** 2.0) * g
def boom(dur=2.2, g=1.0):
    n = int(dur * SR); t = np.arange(n) / SR; f = 38 + 90 * np.exp(-t * 9)
    return ((np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.35 * lp(noise(n), 260)) * np.exp(-t * 2.2)).astype(np.float32) * g
def hum(t0, t1, f0, g, wob=0.0):
    i0, i1 = int(t0 * SR), min(N, int(t1 * SR)); n = i1 - i0; t = np.arange(n) / SR
    y = (np.sin(2 * np.pi * f0 * t) + 0.5 * np.sin(2 * np.pi * f0 * 2 * t) + 0.25 * np.sin(2 * np.pi * f0 * 3 * t)).astype(np.float32)
    e = np.minimum(1, np.minimum(t / 0.8, (t1 - t0 - t) / 1.0)).astype(np.float32)
    if wob: e = e * (0.75 + 0.25 * np.sin(2 * np.pi * wob * t))
    sfx[i0:i1] += y * e * g * SFX2
def rnd_times(t0, t1, n, seed):
    r = np.random.default_rng(seed); return np.sort(r.uniform(t0, t1, n))

# --- kicau burung & riak air: danau tenang (hook, setting, penutup)
for (a, b, n) in [(0.4, 4.2, 5), (5.5, 19.0, 11), (89.8, T - 0.5, 9)]:
    for tt in rnd_times(a, b, n, int(a * 10)):
        f0 = float(rng.choice([2600, 3100, 3600, 4200]))
        for k in range(int(rng.integers(2, 5))): put2(tt + k * 0.17, bird(f0 * (1 + 0.05 * k)), 0.05)
bed(0.0, 4.4, 900, 0.03 * SFX2, 0.35, 60); bed(89.4, T, 900, 0.03 * SFX2, 0.3, 60)    # riak air lembut
bed(20.3, 29.6, 5000, 0.02 * SFX2, 0.2, 1200)                                          # angin di atas danau (rig bekerja)
# --- rig bekerja: dengung mesin + denting rantai (f609-888 = 20.3-29.6 dtk)
hum(20.3, 29.6, 55, 0.05, 1.8)
for tt in np.arange(20.6, 24.6, 0.55): put2(tt, clunk(260, 0.22, 1.0), 0.16)
# --- dentuman "menelan", riser sebelum flash hook (f129-133), flash
put2(2.1, boom(2.4), 0.55); put2(f2s(120), riser(0.45, 1.0), 0.35)
# --- tambang: dengung lampu, tetes air, retak garam (f408-609 & f951-1332)
for (a, b) in [(f2s(408), f2s(609)), (f2s(951), f2s(1332))]:
    hum(a, b, 100, 0.022, 0.0)
    for tt in rnd_times(a + 0.5, b - 0.3, max(4, int((b - a) * 1.1)), int(a)): put2(tt, drip(), 0.12)
for tt in (33.5, 36.2, 38.9, 41.0): put2(tt, hp(noise(int(0.22 * SR)), 1200) * env_ad(int(0.22 * SR), 0.002, 0.05), 0.12)
# --- menjelang tenggelam: rig mengerang + riser panjang, gelembung, gemuruh (43.4-45.2 -> 45.2 dentuman)
put2(41.2, groan(3.6, 95, 52, 1.0), 0.32); put2(43.3, riser(1.9, 1.0), 0.45)
put2(45.2, boom(3.0), 0.8)
for tt in rnd_times(46.0, 57.0, 38, 45): put2(tt, bubble(), 0.07)                       # pusaran bergelembung
bed(46.0, 57.4, 300, 0.1 * SFX2, 0.2, 30)                                               # gemuruh dalam
put2(f2s(1566) - 0.1, riser(0.9, 1.0), 0.12)
# --- bak mandi (f1956-2277) & stempel: sedikit gelembung + 'sedot'
for tt in rnd_times(f2s(2046), f2s(2260), 18, 77): put2(tt, bubble(), 0.07)
put2(78.9 - 0.45, riser(0.45, 1.0), 0.3)
# --- penutup: tiang ukur tenggelam (f2700-2800)
put2(f2s(2700), groan(2.2, 120, 70, 1.0), 0.14)

# ---- musik latar: pad minor + denyut, ducking terhadap suara ----
def pad(freqs, t0, t1, g):
    i0, i1 = int(t0 * SR), min(N, int(t1 * SR)); n = i1 - i0; t = np.arange(n) / SR; y = np.zeros(n, np.float32)
    for fq in freqs:
        for dt in (-0.4, 0.0, 0.4):
            y += np.sin(2 * np.pi * (fq + dt) * t + rng.uniform(0, 6.28)).astype(np.float32)
    e = np.minimum(1, np.minimum(t / 2.5, (t1 - t0 - t) / 3.0)).astype(np.float32)
    music[i0:i1] += lp(y, 1400) * e * g / (3 * len(freqs))
music = np.zeros(N, np.float32)
A, C, E, F, G, D = 110.0, 130.8, 164.8, 87.3, 98.0, 146.8
pad([A, E, C * 2], 0, 20, 1.0)            # setting: tenang-misterius
pad([A, E, A * 2], 20, 45, 1.2)           # aksi: tegang
pad([F, C * 2, A * 2], 45, 58, 1.4)       # snap: klimaks
pad([G, D * 2, G * 2], 58, 65.5, 0.9)     # deadpan: hampa
pad([C, G, E * 2], 65.5, 76, 0.9)         # analogi: ringan
pad([A, E, C * 2], 76, 89.4, 1.0)         # konsekuensi
pad([C, G, E * 2, C * 4], 89.4, T, 1.1)   # twist: hangat
beat = np.zeros(N, np.float32)             # denyut jantung 20-57 dtk
for tt in np.arange(20, 57, 0.8): 
    i = int(tt * SR); x = thud(70, 45, 0.25, 1.0); beat[i:i + len(x)] += x[: N - i]
music += beat * np.interp(t_all, [20, 45, 57, 58], [0.1, 0.35, 0.5, 0.0])

# ducking: musik turun saat suara narator aktif
w = int(0.05 * SR); envv = np.sqrt(np.convolve(voice ** 2, np.ones(w) / w, "same"))
envv = lp(envv, 6, 1); envv = np.clip(envv / (np.percentile(envv, 95) + 1e-6), 0, 1)
duck = 1 - 0.65 * envv
music = music * duck * 0.2
sfx = sfx * (1 - 0.35 * envv)

mix = voice + music + sfx
peak = np.max(np.abs(mix)); mix = mix * (0.92 / peak) if peak > 0.92 else mix
out.parent.mkdir(parents=True, exist_ok=True)
with wave.open(str(out), "wb") as o:
    o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR)
    o.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
print(f"OK {out} {T:.2f}s peak_voice={np.max(np.abs(voice)):.2f} peak_mix={np.max(np.abs(mix)):.2f}")
