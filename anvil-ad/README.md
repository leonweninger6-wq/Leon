# ANVIL — "Long arms on bench" ad

`ANVIL_ad.mp4`: 1080×1920 vertical, 30 fps, ~65 s, voiceover + sound effects, built for Reels/TikTok/Shorts.

## Final version: `ANVIL_ad_James.mp4` (ElevenLabs voice)

- **Voices (locked in `voices.json`):** primary **James – Conversational, Energetic, Punchy**
  (`QhpsGjDKZmM9qRYdMhBD`), secondary **Jessica – Playful, Bright, Warm** (`r1KmysJdVYZjJCm4mL3b`),
  ElevenLabs model `eleven_v4`.
- **Script:** v2 wording plus "Compare your bench only with your own last time." ~76 s at about
  2.6 words/s.
- **Voiceover files:** `voiceover/james_v2.mp3` and its word timings from ElevenLabs Scribe,
  `voiceover/james_v2_words.json`.
- **Re-render with these files:**
  ```
  cd build
  python3 align_el.py ../voiceover/james_v2.mp3 ../voiceover/james_v2_words.json out
  node render.js video out/video.mp4 30 && python3 mix.py
  ffmpeg -i out/video.mp4 -i out/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -af loudnorm=I=-14:TP=-1 -shortest ../ANVIL_ad_James.mp4
  ```
- **Posting:** this needs an ElevenLabs paid plan (Starter or higher) for commercial use.

## What the reference ad (Repivo) does — and how ANVIL's version mirrors it

| Beat | Repivo (pull-ups, tall vs short) | ANVIL (bench, long vs short arms) |
|---|---|---|
| Hook | "Send this to your tall friend who hates…" | "Send this to your long-armed friend who hates bench." |
| Fairness setup | "Same eighty kilos" + 1.70 m / 1.95 m cards | "Same eighty kilos on the bar" + SHORT ARMS / LONG ARMS cards |
| Question | EASIER? / HARDER? / EXACT SAME? tags | same pattern, green / red / white tags |
| Twist | "But it's not that simple" (red tag) | "But it's not that simple" (red, shaking tag) |
| Measurement | dead hang → chin over bar: 52 cm vs 60 cm, +15 % | lockout → chest: 38 cm vs 46 cm, about +20 % |
| Multiply | 12 reps: 6.2 m vs 7.2 m, "+1 meter ≈ 2 extra reps" | 10 reps: 3.8 m vs 4.6 m, "+0.8 m ≈ almost 2 extra reps" |
| *(new)* Scale-up | — | 72 sets over 12 weeks → 57.6 m, "a twenty-story building" (grid + building animation) |
| Leverage | longer levers → more torque | longer levers at shoulders/elbows → harder bottom |
| Reframe | "You're not weaker, you're doing a bigger job" | "You're not weaker. You're doing more work." |
| Product | app keeps your numbers, "Set 1 · last time 9 reps" | ANVIL plans the workout, logs sets, coach says what to lift next, "Set 1 · last time 80 kg × 8 · to beat 82.5 kg" |
| CTA | FREE · COMMENT LOG · we'll send you the app | FREE · COMMENT LIFT · we'll send you the app |

Style carried over: word-by-word karaoke captions in bold condensed caps, mannequin figures with
red working muscles, stat chips top-right, camera zooms between "both lifters" and "one lifter",
pop / whoosh / tick / ding sound effects under a calm male voiceover, no music bed.
ANVIL-specific: the app's dark theme, its blue gradient accent, the wide heavy Archivo headings and
spaced grey labels, real ANVIL screens (Today → Upper A, Bench Press logging, ANVIL Coach), and an
anvil "clang" on the brand name and the CTA.

## Voiceover script (v3, `ANVIL_ad_v3.mp4`, ~70 s)

`ANVIL_ad.mp4` is v2 (same visuals, earlier wording). Voice: Kokoro `am_fenrir`, speed 1.03 (~2.95 words/s,
matching the reference narrator), picked by measuring the reference voice: median pitch 145 Hz vs
143 Hz, a wide pitch range (an animated delivery) and the closest tone colour of all the candidates.

> Send this to your long-armed friend who thinks they're bad at bench. Same eighty kilos on the bar.
> So who has it easier? Who has it harder? Or is it the exact same?
> Same bar, same plates. Sounds fair, right? But here's what nobody tells you.
> Watch the bar path, from lockout down to the chest. With short arms, the bar travels about
> thirty-eight centimeters. With long arms, same eighty kilos, it travels about forty-six.
> That's twenty percent further. Every. Single. Rep.
> Now multiply that across ten reps. Short arms press about three point eight meters.
> Long arms? Four point six. That's almost two extra reps nobody counts.
> Now do that three sets, twice a week, for twelve weeks. That's almost sixty extra meters.
> You basically pressed a twenty-story building!
> And longer arms mean longer levers, so the bottom of every rep is brutal too.
> So if your arms are long, you're not weaker. You're doing more work.
> Compare your bench only with your own last time.
> That's why we built ANVIL. It plans your workout, logs every set, and tells you exactly what to
> lift next, so you're always beating your last time, not your friend.
> Comment LIFT, and we'll send you the app for free.

Math: 10 reps × 38 cm = 3.8 m, 10 × 46 cm = 4.6 m, difference 0.8 m ≈ 1.7 reps.
3 sets × 2 sessions × 12 weeks = 72 sets × 0.8 m = 57.6 m ≈ a 20-story building (~3 m per floor).

## Post caption (ready to paste)

```
Long arms = longer bar path = more work every single rep 🏋️
Stop comparing your bench to your short-armed gym buddy. Compare it to YOUR last session.

Comment LIFT and we'll send you ANVIL for free 🔨

#bench #benchpress #gym #gymtok #fitness #strengthtraining #progressiveoverload #workoutapp
```

## Before posting, check

- **"Free"**: the ad says the app is free (like Repivo's). Remove it if ANVIL isn't.
- **Store badges**: the end card shows "App Store" and "Google Play". Drop whichever store ANVIL isn't on.
- **Comment automation**: "Comment LIFT" needs an auto-DM (ManyChat or similar) to send the link.

## Re-rendering

Everything is generated from code, so wording, numbers and colours can be changed and re-rendered:

```
cd build
python3 tts.py <kokoro_model_dir> out      # voiceover + word timings (Kokoro TTS, voice am_fenrir)
node render.js stills /tmp/prev 1.5 28.5   # preview frames
node render.js video out/video.mp4 30      # frames → video, also writes out/cues.json
python3 mix.py                             # sound effects + voice → out/mix.wav
ffmpeg -i out/video.mp4 -i out/mix.wav -c:v copy -c:a aac -b:a 192k -af loudnorm=I=-14:TP=-1 -shortest ../ANVIL_ad.mp4
```

Kokoro model files: `kokoro-v1.0.onnx` and `voices-v1.0.bin` from the kokoro-onnx GitHub releases
(`pip install kokoro-onnx soundfile`). Fonts (OFL) are in `fonts/`.

## Engine (since v4) and the other videos
- `build/engine.js` holds the shared animation engine. Each video is a page plus a scene file:
  `ad.html` (main long-arms ad), `volume.html` + `scene_volume.js`, `stuck.html` + `scene_stuck.js`,
  plus `*_liftlab.html` variants that show the "LIFT LAB · by ANVIL" logo (set via `window.BRAND`).
- Render a page: `PAGE=volume.html OUTDIR=out/volume node render.js video out/volume/video.mp4 30`,
  then `OUTDIR=out/volume python3 mix.py`, then mux with ffmpeg as above.
- Align an ElevenLabs voiceover: `python3 align_el.py <voice.mp3> <words.json> <out_dir> [scripts/<name>_lines.json]`.
- Stills without captions (for carousels): `NOCAP=1 node render.js stills <dir> <t1> <t2> ...`.
- Marketing deliverables (videos per account, carousels, notes, calendar) live in `../Marketing Anvil/`.
