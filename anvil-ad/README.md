# ANVIL — "Long arms on bench" ad

`ANVIL_ad.mp4`: 1080×1920 vertical, 30 fps, ~68 s, voiceover + sound effects, built for Reels/TikTok/Shorts.

## What the reference ad (Repivo) does — and how ANVIL's version mirrors it

| Beat | Repivo (pull-ups, tall vs short) | ANVIL (bench, long vs short arms) |
|---|---|---|
| Hook | "Send this to your tall friend who hates…" | "Send this to your long-armed friend who hates bench." |
| Fairness setup | "Same eighty kilos" + 1.70 m / 1.95 m cards | "Same eighty kilos on the bar" + SHORT ARMS / LONG ARMS cards |
| Question | EASIER? / HARDER? / EXACT SAME? tags | same pattern, green / red / white tags |
| Twist | "But it's not that simple" (red tag) | "But it's not that simple" (red, shaking tag) |
| Measurement | dead hang → chin over bar: 52 cm vs 60 cm, +15 % | lockout → chest: 38 cm vs 46 cm, about +20 % |
| Multiply | 12 reps: 6.2 m vs 7.2 m, "+1 meter ≈ 2 extra reps" | 10 reps: 3.8 m vs 4.6 m, "+0.8 m ≈ almost 2 extra reps" |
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

## Voiceover script

> Send this to your long-armed friend who hates bench. Same eighty kilos on the bar.
> Who has it easier, who has it harder, or is it the exact same?
> People say a bench is a bench. Same bar, same plates, completely fair. But it's not that simple.
> Watch the bar path, from lockout down to your chest. With short arms, the bar travels about
> thirty-eight centimeters. With long arms, same eighty kilos, it travels about forty-six
> centimeters. That's about twenty percent further, on every single rep.
> Now multiply that across ten reps. The short lifter presses about three point eight meters.
> The long lifter presses about four point six meters. That's almost two extra reps of pure pressing.
> And longer arms also mean longer levers at your shoulders and elbows, so the bottom of every rep
> is harder too. So if your arms are long, you're not weaker. You're doing more work.
> Compare your bench only with your own last time.
> That's why we built ANVIL. It plans your workout and logs every set, then tells you exactly what
> to lift next, so you always know what to beat.
> Comment LIFT, and we'll send you the app for free.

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
python3 tts.py <kokoro_model_dir> out      # voiceover + word timings (Kokoro TTS, voice am_michael)
node render.js stills /tmp/prev 1.5 28.5   # preview frames
node render.js video out/video.mp4 30      # frames → video, also writes out/cues.json
python3 mix.py                             # sound effects + voice → out/mix.wav
ffmpeg -i out/video.mp4 -i out/mix.wav -c:v copy -c:a aac -b:a 192k -af loudnorm=I=-14:TP=-1 -shortest ../ANVIL_ad.mp4
```

Kokoro model files: `kokoro-v1.0.onnx` and `voices-v1.0.bin` from the kokoro-onnx GitHub releases
(`pip install kokoro-onnx soundfile`). Fonts (OFL) are in `fonts/`.
