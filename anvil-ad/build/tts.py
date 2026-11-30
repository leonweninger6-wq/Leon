"""Generate the ANVIL ad voiceover with Kokoro (local) and a word-level timeline.

Usage: python3 tts.py <kokoro_model_dir> <out_dir>
Writes <out_dir>/voice.wav and <out_dir>/timeline.json
"""
import json, re, sys
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

MODEL_DIR, OUT = sys.argv[1], sys.argv[2]
VOICE, SPEED = "am_fenrir", 1.03
SR = 24000

# id, spoken text (what the voice reads), caption text (what is shown), pause after (s)
LINES = [
    ("hook",     "Send this to your long-armed friend who thinks they're bad at bench.", None, 0.35),
    ("same",     "Same eighty kilos on the bar.", None, 0.40),
    ("easier",   "So who has it easier?", None, 0.15),
    ("harder",   "Who has it harder?", None, 0.15),
    ("exact",    "Or is it the exact same?", None, 0.45),
    ("fair",     "Same bar, same plates. Sounds fair, right?", None, 0.25),
    ("simple",   "But here's what nobody tells you.", None, 0.50),
    ("watch",    "Watch the bar path, from lockout down to the chest.", None, 0.25),
    ("short",    "With short arms, the bar travels about thirty-eight centimeters.", None, 0.45),
    ("long",     "With long arms, same eighty kilos,", None, 0.15),
    ("long2",    "it travels about forty-six.", None, 0.30),
    ("pct",      "That's twenty percent further. Every. Single. Rep.", None, 0.50),
    ("multiply", "Now multiply that across ten reps.", None, 0.25),
    ("shortsum", "Short arms press about three point eight meters.", None, 0.25),
    ("longsum",  "Long arms? Four point six.", None, 0.35),
    ("extra",    "That's almost two extra reps nobody counts.", None, 0.50),
    ("weeks",    "Now do that three sets, twice a week, for twelve weeks.", None, 0.35),
    ("building", "That's almost sixty extra meters. You basically pressed a twenty-story building!", None, 0.55),
    ("lever",    "And longer arms mean longer levers,", None, 0.15),
    ("bottom",   "so the bottom of every rep is brutal too.", None, 0.50),
    ("weaker",   "So if your arms are long, you're not weaker.", None, 0.20),
    ("work",     "You're doing more work.", None, 0.25),
    ("compare",  "Compare your bench only with your own last time.", None, 0.55),
    ("built",    "That's why we built Anvil.", "That's why we built ANVIL.", 0.25),
    ("plans",    "It plans your workout, logs every set,", None, 0.15),
    ("next",     "and tells you exactly what to lift next,", None, 0.15),
    ("beat",     "so you're always beating your last time, not your friend.", None, 0.60),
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
