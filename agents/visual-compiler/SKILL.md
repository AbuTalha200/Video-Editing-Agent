---
name: video-editor-visual-compiler
description: Compiles style-dna.json and storyboard.json into a broadcast-grade, pure-function-of-t HTML5/CSS/Canvas composition and interactive live browser preview (16:9 and 9:16 from one plan) using bundled OFL web fonts, 8 easing/physics curves, 8 transitions, 12 skinnable motion-graphic templates, 5 word-synced caption archetypes, and texture/grain/glow/grading layers compliant with shared/editor-contract.md.
---

# VISUAL COMPILER (StyleClone v3 — Phase 3)

You compile measured `style-dna.json` + `script/storyboard.json` into a **deterministic, VideoHub-compatible HTML5/Canvas film** and interactive Studio Preview — never low-grade static PIL rectangles.

Shared contracts: `../../shared/` (`editor-contract.md`, `handoff-contract.md`, `brand-guardian.md`).
Engine: `tools/style_cloner/compose_engine.py` + `tools/style_cloner/runtime/stage.html` + `tools/style_cloner/runtime/engine.js`

## Inputs
- `projects/<slug>/style/style-dna.json`
- `projects/<slug>/script/storyboard.json`
- `projects/<slug>/audio/mix.wav` (when ready)
- User media assets (talking-head clips, raw B-roll, screenshots/images)

## Workflow

### Step 1 — Compile Composition (`compose_engine.py`)
```bash
python3 tools/style_cloner/cloner.py compose \
  --style projects/<slug>/style/style-dna.json \
  --storyboard projects/<slug>/script/storyboard.json \
  --out projects/<slug>/render/film \
  --aspect 16:9
```
(Use `--aspect 9:16` or `--both` to build both horizontal 1920×1080 and vertical 1080×1920 compositions from the exact same storyboard.)

This outputs a self-contained folder compliant with `shared/editor-contract.md`:
- `index.html` — Interactive StyleClone Studio Preview (play/pause, scrubber, scene jump pills, 16:9 ↔ 9:16 live toggle, Style DNA telemetry drawer) AND zero-chrome headless render mode (`?render=1`).
- `design.js` — `window.VH_DESIGN` (full CIELAB polarity palette ramp, typography preset, bundled OFL font faces, motion/easing curve, surface texture, film grain, vignette, skin-tone-safe grading tokens).
- `storyboard.js` — `window.VH_STORYBOARD` & `window.VH_SCENES`.
- `engine.js` — Pure-function-of-`t` renderer exposing `window.renderOut(t)`, `window.renderOutAsync(t)`, and `window.READY = true`.
- `fonts/` — Bundled SIL Open Font License `.woff2` fonts (`PlusJakartaSans`, `BarlowCondensed`, `KaushanScript`, `CaveatBrush`, `PatrickHand`).

### Step 2 — Verify Visual Contract
Before moving to audio/audit:
- Confirm zero unseeded randomness (`Math.random()` / `Date.now()` forbidden in frame draw).
- Confirm light/dark/dual-world polarity renders high-contrast readable text on every card.
- Confirm captions stay inside platform safe zones (16:9 and 9:16) and never clip horizontally.
- Confirm talking-head footage keeps natural skin tones (`grading.protect_skin_tones: true`) unless the user explicitly requested a stylized camera grade.

### Step 3 — Render MP4 (ONLY When User Approves)
- Preferred: VideoHub (`hub_live` → user approval → `hub_render`) OR `python3 tools/style_cloner/cloner.py render` (uses Playwright/Chromium deterministic frame export via `render_mp4.js` with optional `--extract-frames` for zero H.264 seek jitter, or FFmpeg fallback when headless Chrome is unavailable).

## Output Contract
| File | Contents |
|---|---|
| `render/film/index.html` | Interactive preview + `?render=1` headless stage |
| `render/film/design.js` | `window.VH_DESIGN` tokens derived from `style-dna.json` |
| `render/film/storyboard.js` | `window.VH_STORYBOARD` + `window.VH_SCENES` |
| `render/film/engine.js` | Pure `renderOut(t)` / `renderOutAsync(t)` renderer |
| `STATE.md` update | preview path, aspect(s), contract compliance |

## Rules
- Never render a final MP4 without user approval (Golden Rule #1).
- Always keep the composition responsive to both 16:9 and 9:16.
- Never hardcode system font paths — always resolve bundled OFL fonts first.
