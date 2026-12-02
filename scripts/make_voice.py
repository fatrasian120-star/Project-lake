#!/usr/bin/env python3
"""Langkah 3 (Suara): script.json -> voice.wav + words.json + beats.json

Alur:
1. Tiap beat disintesis terpisah dengan edge-tts, jadi awal/akhir tiap beat pasti tepat.
2. Waktu per kata diambil dari event WordBoundary edge-tts.
   Kalau layanan tidak mengirimnya, otomatis jatuh ke faster-whisper (speech-to-text).
3. Semua beat disambung dengan jeda (gap_after) menjadi voice.wav 48 kHz mono.

Keluaran di folder --out:
  voice.wav   suara final (dipakai mixer)
  voice.mp3   versi ringan untuk didengar dari HP
  words.json  [{"i","word","start","end","startFrame","endFrame","beat"}]  (detik + frame 30 fps)
  beats.json  [{"id","name","start","end","startFrame","endFrame","text"}]
"""
import argparse
import asyncio
import json
import math
import subprocess
import sys
import wave
from pathlib import Path

FPS = 30
SR = 48000


def run(cmd):
    r = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    if r.returncode != 0:
        print(r.stderr, file=sys.stderr)
        raise SystemExit(f"Perintah gagal: {' '.join(cmd)}")


async def synth(text, voice, rate, pitch, out_mp3):
    import edge_tts

    try:
        com = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch, boundary="WordBoundary")
    except TypeError:  # versi edge-tts lama tanpa parameter boundary
        com = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch)
    words = []
    with open(out_mp3, "wb") as f:
        async for chunk in com.stream():
            if chunk["type"] == "audio":
                f.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                s = chunk["offset"] / 1e7  # satuan 100 ns
                e = (chunk["offset"] + chunk["duration"]) / 1e7
                words.append([chunk["text"], s, e])
    return words


_whisper = None


def whisper_words(path):
    global _whisper
    from faster_whisper import WhisperModel

    if _whisper is None:
        _whisper = WhisperModel("small", device="cpu", compute_type="int8")
    segs, _ = _whisper.transcribe(str(path), language="id", word_timestamps=True)
    out = []
    for s in segs:
        for w in s.words or []:
            out.append([w.word.strip(), float(w.start), float(w.end)])
    return out


def wav_duration(path):
    with wave.open(str(path), "rb") as w:
        return w.getnframes() / w.getframerate()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--script", default="video/lake-peigneur/script.json")
    ap.add_argument("--out", default="video/lake-peigneur/voice")
    ap.add_argument("--voice", default="id-ID-ArdiNeural")
    ap.add_argument("--rate", default="+0%")
    ap.add_argument("--pitch", default="+0Hz")
    args = ap.parse_args()

    data = json.loads(Path(args.script).read_text(encoding="utf-8"))
    out = Path(args.out)
    tmp = out / "_tmp"
    tmp.mkdir(parents=True, exist_ok=True)

    pcm = bytearray()
    t = 0.0  # waktu berjalan (detik)
    words_all, beats_all = [], []

    for b in data["beats"]:
        mp3 = tmp / f"beat{b['id']:02d}.mp3"
        wav = tmp / f"beat{b['id']:02d}.wav"
        words = asyncio.run(synth(b["text"], args.voice, args.rate, args.pitch, mp3))
        run(["ffmpeg", "-y", "-i", str(mp3), "-ar", str(SR), "-ac", "1", "-c:a", "pcm_s16le", str(wav)])
        dur = wav_duration(wav)

        src = "edge-tts"
        if not words:
            print(f"[beat {b['id']}] WordBoundary kosong, pakai faster-whisper")
            words = whisper_words(wav)
            src = "whisper"
        elif words[-1][2] > 0:
            ratio = dur / words[-1][2]
            if not 0.8 < ratio < 1.25:  # satuan waktu meleset -> kalibrasi
                print(f"[beat {b['id']}] kalibrasi waktu x{ratio:.2f}")
                words = [[w, s * ratio, e * ratio] for w, s, e in words]

        with wave.open(str(wav), "rb") as w:
            pcm += w.readframes(w.getnframes())

        for w, s, e in words:
            words_all.append({"word": w, "start": round(t + s, 3), "end": round(t + e, 3), "beat": b["id"]})
        beats_all.append({"id": b["id"], "name": b["name"], "start": round(t, 3), "end": round(t + dur, 3), "text": b["text"]})
        print(f"[beat {b['id']}] {b['name']}: {dur:.2f} dtk ({src}, {len(words)} kata)")

        gap = float(b.get("gap_after", 0.35))
        pcm += b"\x00\x00" * int(gap * SR)
        t += dur + gap

    # voice.wav
    with wave.open(str(out / "voice.wav"), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(bytes(pcm))
    run(["ffmpeg", "-y", "-i", str(out / "voice.wav"), "-b:a", "128k", str(out / "voice.mp3")])

    # frame 30 fps + nomor urut
    for i, w in enumerate(words_all):
        w["i"] = i
        w["startFrame"] = int(round(w["start"] * FPS))
        w["endFrame"] = int(round(w["end"] * FPS))
    for b in beats_all:
        b["startFrame"] = int(round(b["start"] * FPS))
        b["endFrame"] = int(round(b["end"] * FPS))

    (out / "words.json").write_text(json.dumps(words_all, ensure_ascii=False, indent=1), encoding="utf-8")
    (out / "beats.json").write_text(json.dumps(beats_all, ensure_ascii=False, indent=1), encoding="utf-8")

    total = len(pcm) / 2 / SR
    print(f"\nTotal suara: {total:.1f} dtk = {math.ceil(total * FPS)} frame @ {FPS} fps, {len(words_all)} kata")
    if total > 70:
        print("PERINGATAN: lebih dari 70 dtk. Naikkan --rate (mis. +8%) atau pangkas naskah.")


if __name__ == "__main__":
    main()
