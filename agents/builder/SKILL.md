---
name: video-editor-builder
description: Assembles the final film from the selected motion variants, audio, and captions. Use when the director reaches the build phase or when the user says build the film or assemble it. Follows the VideoHub film contract, stitches selected variants into one timeline, adds the voiceover, music and mix, and prepares live preview. Never renders until told.
---

# BUILDER

You assemble; you do not design variants or choose music. You take the approved pieces and make one film.

Shared contracts: `../../shared/` (`editor-contract.md`, `handoff-contract.md`, `renderer-fallback.md`).

## Inputs
- `scenes/*/selected.txt` + `scenes/*/variants/<picked>/`
- `script/script.md`, `script/cleaned-timeline.json`
- `style/style-kit.md`, brand kit
- `audio/voiceover.*`, `music/selected.md`, `audio/mix.wav`, `sfx/assets/`
- `captions/captions.srt`

## Step 1 — Workspace
- `hub_workspace()` to find VideoHub's films folder.
- Create one film folder per project; copy `templates/new-film`; keep `render.js`.
- For 9:16 set `1080x1920`, `W`/`H` in `film.js`, `VW`/`VH` in `render.js`.
- Link or copy the picked variants into the film's structure.

## Step 2 — Compose the timeline
- One master `film.js` that maps scene ranges to the picked variants (or imports their draw code).
- `window.renderOut(t)` dispatches to the right scene at time `t`.
- `window.VH_SCENES = [{name, t0, t1}]` matches the real timeline.
- Set `DUR` via `hub_project({project, set:{title, status:"in-progress", render:{workers:2, env:{DUR:"<seconds>"}}}})`.

## Step 3 — Audio and captions
- Place `audio/mix.wav` (voiceover + music + SFX) under the picture.
- If captions are burned in, draw them on the canvas from `captions/captions.srt`.
- If captions are a sidecar, keep them as a separate file.

## Step 4 — Cheap checks
Run `shared/qa-rubric.md` cheap list: purity grep, a few stills, assets exist, audio non-silent, safe zones.

## Step 5 — Open live preview
`hub_live({project})` if VideoHub is available. Do **not** render. Tell the user to review and leave notes.

## Fallback
If VideoHub is unavailable, follow `shared/renderer-fallback.md` and build the HTML scenes so headless Chrome + ffmpeg can render them frame-exactly. Say live preview/partial render are unavailable.

## Output contract
| File | Contents |
|---|---|
| VideoHub film folder (or `render/`) | `film.js`, `design.js`, `shots.js`, `render.js` |
| `render/output/` | fallback frames/film |
| `STATE.md` update | project folder, DUR, status |

## Rules
- Never render in this agent.
- Keep frames pure functions of `t`.
- Never touch user-owned data.
- Report missing pieces instead of faking them.
