# RealSFX — real recorded sounds for motion videos

**Upstream:** [Clipwing/skills](https://github.com/Clipwing/skills) → `skills/real-sfx` (commit `edbefcb`)
**This folder:** vendored skill — `SKILL.md`, `scripts/`, `references/`, `tests/`, `evals/`, `config.example.json`.
The upstream `README.md` is kept as `README.upstream.md`. `vendor/node_modules` (uisfx, ~7 MB) and `config.json`
(user paths) are **not** vendored — regenerate them with setup below.

## What it does

Sound-designs a motion video with **real recorded sounds from your own library** — never synthesized (except the
bundled CC0 UI pack). It finds moments from the project's cue list / HyperFrames composition / screen recording /
picture itself, picks and processes real recordings, places each on the exact frame at the author's own level,
keeps music and voice, and returns a new MP4 + a separate SFX WAV track + cue report + critique scoreboard.

## Setup (once)

Requires Python 3.9+ and FFmpeg + ffprobe on PATH (already required by this repo).

```bash
cd tools/real-sfx
python scripts/setup.py check                                  # what is missing?
python scripts/setup.py init --uisfx                           # 78 CC0 UI cues, no library needed yet
python scripts/setup.py init --library main="D:/Sounds/SFX" --index   # point at your library
```

Free real-recording sources worth checking (read each licence): Freesound (CC0 filter), Sonniss GDC bundles,
Mixkit, Pixabay SFX.

## How this repo uses it

The video editor agent (`SKILL.md`, Phase 5 — SFX) uses this skill when the user has (or wants) a real library.
Run scripts from this folder; put working files in the project's own `work/` / `result/` folders, never in the
skill folder. `config.json` is git-ignored (it holds your paths) — copy `config.example.json` to start.

See `THIRD-PARTY-NOTICES.md` for licences (scripts MIT per upstream README; uisfx sounds CC0).
