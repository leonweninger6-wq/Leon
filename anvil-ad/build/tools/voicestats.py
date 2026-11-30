"""Voice statistics: F0 median/spread (semitones), F0 movement, voiced rate, long-term spectrum.
Usage: python3 voicestats.py file.wav [file2.wav ...]  -> prints json lines"""
import sys, json
import numpy as np, soundfile as sf

def load(p, sr=16000):
    a, s = sf.read(p)
    if a.ndim > 1: a = a.mean(1)
    x = np.arange(int(len(a) * sr / s)) * s / sr
    return np.interp(x, np.arange(len(a)), a), sr

def f0_track(a, sr, fmin=70, fmax=400):
    hop, win = int(sr * 0.01), int(sr * 0.04)
    f0, en = [], []
    for i in range(0, len(a) - win, hop):
        fr = a[i:i + win] * np.hanning(win)
        e = np.sqrt((fr ** 2).mean()); en.append(e)
        ac = np.correlate(fr, fr, 'full')[win - 1:]
        lo, hi = int(sr / fmax), int(sr / fmin)
        if ac[0] <= 0: f0.append(0); continue
        k = lo + np.argmax(ac[lo:hi]); r = ac[k] / ac[0]
        f0.append(sr / k if r > 0.45 else 0)
    return np.array(f0), np.array(en)

def ltas(a, sr):
    n = 1024; spec = np.zeros(n // 2 + 1); c = 0
    for i in range(0, len(a) - n, n // 2):
        fr = a[i:i + n] * np.hanning(n)
        if np.sqrt((fr ** 2).mean()) < 0.01: continue
        spec += np.abs(np.fft.rfft(fr)) ** 2; c += 1
    spec /= max(c, 1); f = np.fft.rfftfreq(n, 1 / sr)
    edges = np.geomspace(100, 7500, 19)
    bands = [10 * np.log10(spec[(f >= edges[i]) & (f < edges[i + 1])].mean() + 1e-12) for i in range(18)]
    b = np.array(bands); return (b - b.mean()).round(2).tolist()

for p in sys.argv[1:]:
    a, sr = load(p)
    f0, en = f0_track(a, sr)
    thr = np.percentile(en, 90) * 0.15
    v = (f0 > 0) & (en > thr)
    st = 12 * np.log2(f0[v] / 100)
    # pitch movement: mean abs change between consecutive voiced frames (semitones / 10ms)
    d = np.abs(np.diff(st)); d = d[d < 2]
    speech = (en > thr).mean()
    print(json.dumps({"file": p.split('/')[-1], "f0_med": round(float(np.median(f0[v])), 1),
        "st_std": round(float(st.std()), 2), "st_range90": round(float(np.percentile(st, 95) - np.percentile(st, 5)), 2),
        "movement": round(float(d.mean()), 3), "speech_frac": round(float(speech), 2), "ltas": ltas(a, sr)}))
