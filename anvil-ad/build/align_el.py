"""Build out/voice.wav + out/timeline.json from an ElevenLabs voiceover and its Scribe word timings.

Usage: python3 align_el.py <voice.mp3> <words.json> <out_dir> [lines.json]
The script lines (ids, caption text) come from LINES in tts.py, so the renderer's scene cues keep working.
"""
import ast, json, re, subprocess, sys
import numpy as np
import soundfile as sf

MP3, WORDS, OUT = sys.argv[1:4]
LEAD, TAIL, SR = 0.35, 2.4, 44100

if len(sys.argv) > 4:  # a JSON list of [id, spoken, shown, pause]
    LINES = json.load(open(sys.argv[4]))
else:
    src = open(__file__.replace('align_el.py', 'tts.py')).read()
    start = src.index('LINES = [') + len('LINES = ')
    LINES = ast.literal_eval(src[start:src.index(']\n', start) + 1])

raw = json.load(open(WORDS))
words = raw['words'] if isinstance(raw, dict) else raw
words = [w for w in words if w.get('type', 'word') == 'word']


def chunk_words(ws, maxlen=20):
    chunks, cur = [], []
    for i, wd in enumerate(ws):
        cand = " ".join([ws[j] for j in cur] + [wd])
        if cur and len(cand) > maxlen:
            chunks.append(cur); cur = []
        cur.append(i)
        if re.search(r"[,.?!]$", wd) and len(" ".join(ws[j] for j in cur)) >= 10:
            chunks.append(cur); cur = []
    if cur:
        if chunks and len(cur) == 1 and len(ws[cur[0]]) <= 4 and len(" ".join(ws[j] for j in chunks[-1] + cur)) <= 24:
            chunks[-1] += cur
        else:
            chunks.append(cur)
    return chunks


norm = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())
timeline, k = [], 0
for lid, spoken, shown, _pause in LINES:
    sp = spoken.split()
    shown_words = (shown or spoken).upper().split()
    assert len(sp) == len(shown_words), lid
    seg = words[k:k + len(sp)]
    for a, b in zip(sp, seg):
        if norm(a) != norm(b['text']):
            raise SystemExit(f"mismatch in {lid}: script '{a}' vs audio '{b['text']}'")
    k += len(sp)
    wl = [{"w": shown_words[i], "t0": round(seg[i]['start'] + LEAD, 3), "t1": round(seg[i]['end'] + LEAD, 3)}
          for i in range(len(sp))]
    timeline.append({"id": lid, "t0": wl[0]['t0'], "t1": wl[-1]['t1'], "words": wl,
                     "chunks": chunk_words(shown_words), "text": shown or spoken})
assert k == len(words), f"{len(words) - k} unmatched words"

pcm = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', MP3, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                     capture_output=True, check=True).stdout
a = np.frombuffer(pcm, dtype=np.float32)
a = np.concatenate([np.zeros(int(LEAD * SR), np.float32), a, np.zeros(int(TAIL * SR), np.float32)])
a = a / np.abs(a).max() * 0.89
sf.write(f"{OUT}/voice.wav", a, SR)
dur = len(a) / SR
json.dump({"duration": round(dur, 3), "lines": timeline}, open(f"{OUT}/timeline.json", "w"), indent=1)
nw = sum(len(l['words']) for l in timeline)
print(f"aligned {nw} words in {len(timeline)} lines, duration {dur:.2f}s, {nw / dur:.2f} words/s")
