# Moving this project to your computer (local Claude Code)

**Goal:** a folder on your Desktop where Claude Code runs *on your computer*. Then I can open your files
(app screenshots, screen recordings, downloads), render videos locally and save them straight to your
Desktop. Everything we made is already saved in your GitHub repo, so nothing gets lost.

Takes about 15 minutes. You only do steps 1–3. Once Claude is running, I install the rest myself.

---

## Step 1: install Claude Code and Git (once)

**Mac:** open **Terminal** and paste:
```
curl -fsSL https://claude.ai/install.sh | bash
```
Git: type `git --version`. If it asks to install the developer tools, click **Install**.

**Windows:** open **PowerShell** and paste:
```
irm https://claude.ai/install.ps1 | iex
```
Git: download it from **git-scm.com** and install with the default options.

Then type `claude` once and log in with **the same claude.ai account** you use here. That's what makes
your connectors (ElevenLabs, vidIQ, Buffer, Google Drive) work locally too.

## Step 2: put the project on your Desktop

In Terminal / PowerShell:
```
cd ~/Desktop
git clone -b ccr-09e49c4e-xpbkzo https://github.com/leonweninger6-wq/Leon.git AnvilStudio
cd AnvilStudio
```
You now have **Desktop → AnvilStudio**. Inside it is the **Marketing Anvil** folder with all the videos,
carousels and notes. (It asks for GitHub login the first time; use your GitHub account.)

## Step 3: continue this exact chat on your computer

Still inside `AnvilStudio`, run:
```
claude --teleport
```
Pick this session from the list ("ANVIL ad…"). It moves this conversation, with all its history, into
your local Claude Code. Requirements: same claude.ai account, and run it inside the cloned folder
(that's why we clone first).

**If teleport doesn't work** (older version, or the session doesn't show up): just run `claude` in the
same folder. The file `CLAUDE.md` in the folder tells me everything important: voices, accounts, the
pipeline, the plan and the rules. Then say:
> "Read CLAUDE.md and Marketing Anvil/04_Notes/08_Master_Video_Plan.md, then set up the video tools."

**Prefer the app to the terminal?** In the **Claude desktop app** → Code, open the `AnvilStudio`
folder as the project. Same result.

## Step 4: let me finish the setup (just say "set up the video tools")
I'll install, with your approval for each step:
- **Node.js** and **Playwright + Chromium** (renders the animation frames)
- **ffmpeg** (turns frames into MP4)
- **Python packages**: numpy, soundfile, pillow, markdown
Then I'll do a test render of a 3-second clip to make sure everything works.

## After the move: how we work
- New videos land in `Desktop/AnvilStudio/Marketing Anvil/01_Videos/…` automatically.
- Drop screen recordings or screenshots of the ANVIL app into `Desktop/AnvilStudio/Marketing Anvil/06_Inbox/`
  and tell me. That's how we make the "App reveal" videos.
- I commit and push my work to GitHub regularly, so there's always a backup.
- I still never post or schedule anything without your OK.

## Good to know
- The cloud session (this one) stays available at claude.ai/code, but after the move, work locally so
  we don't end up with two versions.
- The handoff is one-way: cloud → computer.
- Rendering a 30 s video takes a few minutes on a normal laptop. Your computer needs to be on while I render.
