"""Generate the ANVIL ad voiceover with Kokoro (local) and a word-level timeline.

Usage: python3 tts.py <kokoro_model_dir> <out_dir>
Writes <out_dir>/voice.wav and <out_dir>/timeline.json
"""
import json, re, sys
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

MODEL_DIR, OUT = sys.argv[1], sys.argv[2]
VOICE, SPEED = "am_michael", 1.12
SR = 24000

# id, spoken text (what the voice reads), caption text (what is shown), pause after (s)
LINES = [
    ("hook",     "Send this to your long-armed friend who hates bench.", None, 0.30),
    ("same",     "Same eighty kilos on the bar.", None, 0.35),
    ("easier",   "Who has it easier,", None, 0.10),
    ("harder",   "who has it harder,", None, 0.10),
    ("exact",    "or is it the exact same?", None, 0.40),
    ("people",   "People say a bench is a bench.", None, 0.15),
    ("fair",     "Same bar, same plates, completely fair.", None, 0.20),
    ("simple",   "But it's not that simple.", None, 0.45),
    ("watch",    "Watch the bar path, from lockout down to your chest.", None, 0.20),
    ("short",    "With short arms, the bar travels about thirty-eight centimeters.", None, 0.40),
    ("long",     "With long arms, same eighty kilos,", None, 0.10),
    ("long2",    "it travels about forty-six centimeters.", None, 0.25),
    ("pct",      "That's about twenty percent further, on every single rep.", None, 0.45),
    ("multiply", "Now multiply that across ten reps.", None, 0.20),
    ("shortsum", "The short lifter presses about three point eight meters.", None, 0.20),
    ("longsum",  "The long lifter presses about four point six meters.", None, 0.30),
    ("extra",    "That's almost two extra reps of pure pressing.", None, 0.45),
    ("lever",    "And longer arms also mean longer levers at your shoulders and elbows,", None, 0.10),
    ("bottom",   "so the bottom of every rep is harder too.", None, 0.45),
    ("weaker",   "So if your arms are long, you're not weaker.", None, 0.15),
    ("work",     "You're doing more work.", None, 0.25),
    ("compare",  "Compare your bench only with your own last time.", None, 0.50),
    ("built",    "That's why we built Anvil.", "That's why we built ANVIL.", 0.20),
    ("plans",    "It plans your workout and logs every set,", None, 0.10),
    ("next",     "then tells you exactly what to lift next,", None, 0.10),
    ("beat",     "so you always know what to beat.", None, 0.55),
    ("cta",      "Comment Lift, and we'll send you the app for free.", "Comment LIFT, and we'll send you the app for free.", 2.40),
]

k = Kokoro(f"{MODEL_DIR}/kokoro-v1.0.onnx", f"{MODEL_DIR}/voices-v1.0.bin")


def trim(a, thr=0.012):
    env = np.convolve(np.abs(a), np.ones(240) / 240, mode="same")
    idx = np.where(env > thr)[0]
    if len(idx) == 0:
        return a
    s, e = max(idx[0] - 600, 0), min(idx[-1] + 1200, len(a))
    return a[s:e]


def word_weights(words):
    w = []
    for word in words:
        core = re.sub(r"[^A-Za-z0-9]", "", word)
        weight = 1.2 + len(core) * 0.9 + (1.2 if "-" in word else 0)
        w.append(weight)
    return np.array(w)


def chunk_words(words, maxlen=20):
    chunks, cur = [], []
    for i, wd in enumerate(words):
        cand = " ".join([words[j] for j in cur] + [wd])
        if cur and len(cand) > maxlen:
            chunks.append(cur)
            cur = []
        cur.append(i)
        if re.search(r"[,.?!]$", wd) and len(" ".join(words[j] for j in cur)) >= 10:
            chunks.append(cur)
            cur = []
    if cur:
        # avoid a dangling single short word
        if chunks and len(cur) == 1 and len(words[cur[0]]) <= 4 and len(" ".join(words[j] for j in chunks[-1] + cur)) <= 24:
            chunks[-1] += cur
        else:
            chunks.append(cur)
    return chunks


audio, timeline, t = [], [], 0.45  # small lead-in
audio.append(np.zeros(int(SR * t), dtype=np.float32))
for lid, spoken, shown, pause in LINES:
    s, sr = k.create(spoken, voice=VOICE, speed=SPEED, lang="en-us")
    assert sr == SR
    s = trim(s.astype(np.float32))
    dur = len(s) / SR
    shown = shown or spoken
    words = shown.upper().split()
    wts = word_weights(words)
    # leave ~0.05s lead and a little tail
    usable = max(dur - 0.12, 0.2)
    edges = np.concatenate([[0], np.cumsum(wts) / wts.sum()]) * usable + 0.04
    wlist = [{"w": words[i], "t0": round(t + edges[i], 3), "t1": round(t + edges[i + 1], 3)} for i in range(len(words))]
    chunks = chunk_words(words)
    timeline.append({"id": lid, "t0": round(t, 3), "t1": round(t + dur, 3), "words": wlist,
                     "chunks": chunks, "text": shown})
    audio.append(s)
    audio.append(np.zeros(int(SR * pause), dtype=np.float32))
    t += dur + pause
    print(f"{lid:9s} {timeline[-1]['t0']:6.2f}-{timeline[-1]['t1']:6.2f}  {shown}")

full = np.concatenate(audio)
peak = np.abs(full).max()
full = full / peak * 0.89
sf.write(f"{OUT}/voice.wav", full, SR)
json.dump({"duration": round(len(full) / SR, 3), "lines": timeline}, open(f"{OUT}/timeline.json", "w"), indent=1)
print("total", len(full) / SR)
