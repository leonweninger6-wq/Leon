# ANVIL Studio: where we stand (10 Dec 2026)

This folder is **everything** from the cloud session: videos, voices, carousels, notes, research, the
video engine that makes the animations, and the instructions for Claude to pick up right where we left off.

## How to continue on your computer (5 minutes)
1. Unzip this folder and put it on your **Desktop**. Rename it **`AnvilStudio`** if it has a different name.
2. Install Claude Code once:
   - **Mac** (Terminal): `curl -fsSL https://claude.ai/install.sh | bash`
   - **Windows** (PowerShell): `irm https://claude.ai/install.ps1 | iex`
   Or use the **Claude desktop app → Code** and open the `AnvilStudio` folder.
3. Open the folder in a terminal (`cd ~/Desktop/AnvilStudio`), type `claude`, and log in with the **same
   claude.ai account**. That keeps ElevenLabs, vidIQ, Buffer and Google Drive connected.
4. Say: **"Read CLAUDE.md and 00_WHERE_WE_STAND.md, then set up the video tools."**
   Claude reads the context and installs Node/Playwright, ffmpeg and the Python packages (you approve each step).

`CLAUDE.md` holds the voices, accounts, pipeline, connectors and rules. Claude reads it automatically.

---

## ✅ Done
| What | Where |
|---|---|
| **Main ad** "Long arms vs short arms bench" (76 s), James voice | `Marketing Anvil/01_Videos/Account_A_ANVIL_James/A1_…` |
| **Short** "Why your bench is stuck" (35 s), James | `…/Account_A_ANVIL_James/A2_…` |
| **Short** "How much did you actually lift?" (31 s), Jessica, LIFT LAB logo | `…/Account_B_LiftLab_Jessica/B1_…` |
| Main ad, Jessica version, LIFT LAB logo (79 s) | `…/Account_B_LiftLab_Jessica/B2_…` |
| Both voices side by side (ANVIL logo) | `Marketing Anvil/01_Videos/Compare_James_vs_Jessica/` |
| 3 photo carousels (22 slides), TikTok 9:16 + Instagram 4:5 | `Marketing Anvil/03_Carousels/` |
| Voices locked: **James** (ANVIL) + **Jessica** (LIFT LAB), plus the sample reels | `Marketing Anvil/02_Voices/`, `anvil-ad/voices.json` |
| Strategy: 2 accounts × TikTok, Instagram, YouTube Shorts | `Marketing Anvil/04_Notes/01_Strategy_and_Accounts.md` |
| Free ways for Claude to access social media | `04_Notes/02_Access_Plan_Free.md` |
| 30-day calendar + CSV | `04_Notes/03_Content_Calendar.md` |
| 10 scripts (S8 dropped) + 40 hooks | `04_Notes/04_Hooks_and_Scripts_Bank.md` |
| Ready-to-paste captions | `04_Notes/05_Captions_Ready_To_Post.md` |
| Research + **master video plan** (about 50 ideas, prioritised) | `04_Notes/06_…` and **`04_Notes/08_Master_Video_Plan.md`** |
| Tracking sheet | `Marketing Anvil/05_Tracking/Post_Tracker.csv` |
| The animation engine (renders every video from code) | `anvil-ad/build/` (how it works: `anvil-ad/README.md`) |

## ⏳ Not done yet (needs you)
- [ ] **Create the accounts**: A = ANVIL, B = LIFT LAB · by ANVIL, on TikTok, Instagram and YouTube. Handles
      are suggested in `01_Strategy_and_Accounts.md`. Switch each to a Business/Creator account.
- [ ] **Check 2 things in the videos**: the end card says **"FREE"** and shows **App Store + Google Play**.
      If either isn't true for ANVIL, tell Claude and it'll fix it.
- [ ] **ElevenLabs Starter ($5/month)** before posting the voiced videos. The free plan doesn't allow
      commercial use. ~1,760 free credits are left (enough for about 2 short voiceovers).
- [ ] **Screen recordings of the ANVIL app** (10–30 s each: planning a workout, logging a set, the Coach
      screen) → put them in `Marketing Anvil/06_Inbox/`.
- [ ] **Buffer** (for scheduling): its 3 free slots hold your other accounts. To use it for ANVIL you'd need
      to swap some out. The free plan allows only 8 connections ever, so swap carefully.
- [ ] Nothing has been posted. Claude never posts without your OK.

## ▶️ Next for Claude (in this order)
1. Set up the video tools on your computer and do a 3-second test render.
2. Engine upgrades: **music bed**, **"A or B?" study template**, header banner, short end card / loop,
   POV meme template, a 35 s cut of the main ad.
3. First free videos (no voice credits): **L1** "Overhead or pushdown?", **G2** "Last time 7 reps, today 8",
   memes **M1–M3**.
4. Then follow the week-by-week order in `08_Master_Video_Plan.md` (Christmas: 3-week break study + S7;
   New Year: sleep study, S6 "How much will you lift in 2027?", the beginner series).

## Key facts
- CTA everywhere: **"Comment LIFT"** (and we'll send you the app).
- Look: ANVIL dark theme, blue gradient, Archivo/Barlow Condensed, white mannequins with red muscles.
- Research highlight: animated **"A or B?" study videos** (15–20 s, often without voice) get millions of
  views, even for workout apps. That's the main format for LIFT LAB.
- Credits: vidIQ 65 of 150 left (resets 7 Jan). ElevenLabs ~1,760 left (resets ~1 Jan).
- Online copies: Google Drive → My Drive → "Marketing Anvil", and the GitHub repo (branch `ccr-09e49c4e-xpbkzo`).
