# ANVIL marketing studio: context for Claude Code

This repo holds the marketing videos for **ANVIL**, the owner's app (a workout tracker plus strength
coach). Claude makes animated short-form videos (TikTok / Instagram Reels / YouTube Shorts) with
voiceovers, and helps run two social accounts. Started in a cloud session in Dec 2026 and continued
locally on the owner's computer.

## Start here
- `Marketing Anvil/00_START_HERE.md`: the overview for the owner.
- `Marketing Anvil/04_Notes/08_Master_Video_Plan.md`: **the current plan** (research, 8 formats, every
  idea with priority, the 30-day production order, engine upgrades to build next).
- `Marketing Anvil/04_Notes/04_Hooks_and_Scripts_Bank.md`: ready scripts S1–S10 (S8 is dropped) plus 40 hooks.
- `Marketing Anvil/04_Notes/03_Content_Calendar.md` and `05_Tracking/Post_Tracker.csv`.
- `anvil-ad/README.md`: how the renderer works.

## Accounts and voices (decided by the owner, don't change without asking)
- **A = ANVIL**: James voice, "why" explainers, physics, logbook stories, app reveals.
- **B = LIFT LAB · by ANVIL**: Jessica voice, fun stats and "A or B?" study showdowns.
  Pages set `window.BRAND = {name:'LIFT LAB', sub:'by ANVIL'}`.
- ElevenLabs model `eleven_v4`. **James** `QhpsGjDKZmM9qRYdMhBD` (primary), **Jessica**
  `r1KmysJdVYZjJCm4mL3b` (secondary). Locked in `anvil-ad/voices.json`.
- CTA keyword: **"Comment LIFT"**. The owner prefers the original v2 wording of the long-arms ad
  (with "Compare your bench only with your own last time."). The punchier v3 was rejected.
- Look: the ANVIL app theme. Dark #0B0B0C, blue gradient accent (#4D7EE0 → #DCE8FF → #6FA3F6), Archivo +
  Barlow Condensed headings, white mannequins with red working muscles, word-by-word karaoke captions.

## Video pipeline (`anvil-ad/build/`)
1. Voice: ElevenLabs MCP `creative_generate_speech` (voice ids above, eleven_v4). Pin the chosen take with
   `creative_add_flow_asset_node`, transcribe with `creative_transcribe_audio` (Scribe) → words JSON.
2. `python3 align_el.py <voice.mp3> <words.json> <out_dir> [scripts/<name>_lines.json]` → `timeline.json`
   (line ids → word timings, caption chunks). Scenes use `T(id)`, `E(id)`, `WT(id, word)`.
3. A page = `<name>.html` (sets `TIMELINE_URL`, optional `BRAND`) + `engine.js` + `scene_common.js` + `scene_<name>.js`.
4. `PAGE=<name>.html OUTDIR=out/<name> node render.js video out/<name>/video.mp4 30`
   (Playwright frames → ffmpeg, 1080×1920, 30 fps). Stills: `node render.js stills <dir> <t1> <t2>…`;
   `NOCAP=1` hides captions (for carousels).
5. `OUTDIR=out/<name> python3 mix.py` (synthesised SFX + voice), then
   `ffmpeg -i video.mp4 -i mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -af loudnorm=I=-14:TP=-1 -shortest final.mp4`.
6. Copy finished videos into `Marketing Anvil/01_Videos/<account>/`.

Setup: `cd anvil-ad/build && npm install && npx playwright install chromium` and
`pip install -r requirements.txt`. Also needs **ffmpeg** on PATH. Fonts are in `anvil-ad/fonts/` (OFL).
Barlow Condensed has no "→" or "↑" glyphs; use "»" in PIL text.

## Next jobs (from the master plan, section 6)
1. Music bed in `mix.py` (quiet, ducked under the voice; royalty-free or synthesised).
2. Study Showdown module (race bars, week counter, TIE/WINS tags, citation footer).
3. Persistent header banner, 2–3 s end card, loop mode.
4. POV meme template; 35 s cut of the long-arms ad.
5. Then follow the production order in the plan (L1, G2, M1–M3 first: these need no voice credits).

## Connectors (claude.ai account; they work in local Claude Code when logged in to the same account)
- **ElevenLabs**: free plan, ~1,760 of 10,000 credits left (resets ~1 Jan). ~1,000 credits per 30 s voiceover
  (2 takes). **Commercial posting needs Starter ($5/month)**. Remind the owner before posting.
- **vidIQ**: free plan, 150 credits/month (resets ~7 Jan). Outlier search 5, watch 10, account discovery 10.
  About 65 left after the 7 Dec research.
- **Buffer**: organisation in Europe/Vienna. Its 3 free channels are currently *other* accounts
  (narratix_stories TikTok, laliotoshiba IG, lalio.toshiba TikTok). The free plan allows 8 channel
  connections in total, ever. Don't touch those channels.
- **Google Drive**: My Drive → "Marketing Anvil" (folder id `1PB_rR4aMl0alrfuf1RuDPxINeNKXubP9`). Uploads are capped
  at 10 MB (compress long videos). Upload notes as HTML so they convert cleanly to Google Docs.

## Rules
- **Never post, comment, DM, follow or schedule** without the owner's explicit OK for that specific action.
- Never fake engagement between the two accounts, and never post identical videos on both.
- Don't clone real people's voices. Only use ElevenLabs library voices.
- Health content: no medical claims. Cite studies as "one study found…" and verify numbers before rendering.
- Feature claims: only what ANVIL actually does (plans workouts, logs sets, shows volume and progress, tells you what to lift next).
- Keep the owner's email and personal details out of anything sent to outside services.
- Ask for API keys only through the proper credential flow, never in chat.
- Claude can't hear audio. Pick voices by measurement (`tools/voicestats.py`); the owner decides by ear.
