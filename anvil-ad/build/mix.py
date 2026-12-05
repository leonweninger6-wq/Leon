"""Synthesize the SFX from out/cues.json and mix them under out/voice.wav -> out/mix.wav"""
import json, os
import numpy as np
import soundfile as sf

SR = 48000
OUT = os.environ.get("OUTDIR", "out")
rng = np.random.default_rng(7)


def env(n, a, d):
    t = np.arange(n) / SR
    return np.minimum(t / max(a, 1e-4), 1.0) * np.exp(-t / d)


def lowpass(x, cutoff):
    """one-pole low-pass with time-varying cutoff (array or float)"""
    cutoff = np.broadcast_to(cutoff, x.shape)
    a = np.exp(-2 * np.pi * cutoff / SR)
    y = np.zeros_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc = (1 - a[i]) * x[i] + a[i] * acc
        y[i] = acc
    return y


def whoosh(dur=0.42, up=False):
    n = int(SR * dur)
    t = np.linspace(0, 1, n)
    shape = np.sin(np.pi * (t ** (0.6 if up else 0.4))) ** 2
    cut = 400 + 5200 * (t if up else np.sin(np.pi * t))
    noise = rng.standard_normal(n)
    hp = noise - lowpass(noise, 300)
    return lowpass(hp, cut) * shape * 1.6


def pop():
    n = int(SR * 0.09)
    t = np.arange(n) / SR
    f = 900 * np.exp(-t * 28) + 260
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.002, 0.03)
    return s * 0.9


def tick():
    n = int(SR * 0.05)
    t = np.arange(n) / SR
    s = np.sin(2 * np.pi * 2300 * t) * env(n, 0.0005, 0.012)
    s += 0.25 * rng.standard_normal(n) * env(n, 0.0002, 0.004)
    return s * 0.6


def ding():
    n = int(SR * 0.9)
    t = np.arange(n) / SR
    s = np.zeros(n)
    for f, a, d in [(1318.5, 1, 0.35), (2637, 0.35, 0.18), (1975.5, 0.3, 0.25)]:
        s += a * np.sin(2 * np.pi * f * t) * env(n, 0.002, d)
    return s * 0.45


def hit():
    n = int(SR * 0.45)
    t = np.arange(n) / SR
    f = 120 * np.exp(-t * 12) + 45
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.002, 0.12)
    nz = lowpass(rng.standard_normal(n), 2500) * env(n, 0.001, 0.03)
    return (s + 0.8 * nz) * 0.9


def clang():
    n = int(SR * 1.8)
    t = np.arange(n) / SR
    base = 612
    s = np.zeros(n)
    for r, a, d in [(1, 1, 0.9), (2.76, 0.55, 0.45), (5.40, 0.35, 0.25), (8.93, 0.2, 0.12), (1.51, 0.3, 0.6)]:
        s += a * np.sin(2 * np.pi * base * r * t + rng.uniform(0, 6)) * env(n, 0.0008, d)
    trans = rng.standard_normal(n) * env(n, 0.0002, 0.008)
    h = hit()
    return s * 0.42 + trans * 0.45 + np.pad(h, (0, n - len(h))) * 0.7


def tap():
    n = int(SR * 0.03)
    t = np.arange(n) / SR
    return (np.sin(2 * np.pi * 3200 * t) * env(n, 0.0003, 0.006) + 0.3 * rng.standard_normal(n) * env(n, 0.0001, 0.003)) * 0.7


GEN = {"whoosh": lambda: whoosh(), "rise": lambda: whoosh(0.55, up=True), "pop": pop, "tick": tick,
       "ding": ding, "hit": hit, "clang": clang, "tap": tap}
LEVEL = {"whoosh": 0.16, "rise": 0.14, "pop": 0.22, "tick": 0.22, "ding": 0.13, "hit": 0.3, "clang": 0.26, "tap": 0.25}

voice, vsr = sf.read(f"{OUT}/voice.wav")
# resample voice 24k -> 48k (linear interpolation is fine for 2x)
x = np.arange(len(voice) * SR // vsr) * vsr / SR
voice48 = np.interp(x, np.arange(len(voice)), voice)
out = np.zeros(len(voice48) + SR)
out[:len(voice48)] += voice48

cues = json.load(open(f"{OUT}/cues.json"))
cache = {}
for c in cues:
    s = GEN[c["type"]]()
    s = s / (np.abs(s).max() + 1e-9) * LEVEL[c["type"]] * c.get("gain", 1)
    i = int(c["t"] * SR)
    if i >= len(out):
        continue
    e = min(len(out), i + len(s))
    out[i:e] += s[: e - i]

out = out[: len(voice48) + int(0.2 * SR)]
out = out / np.abs(out).max() * 0.95
sf.write(f"{OUT}/mix.wav", np.stack([out, out], axis=1), SR)
print("mixed", len(out) / SR, "s,", len(cues), "cues")
