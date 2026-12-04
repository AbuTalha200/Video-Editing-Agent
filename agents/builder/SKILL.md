---
name: video-editor-builder
description: Assembles the final film from the selected motion variants, audio, and captions, then renders it through the shared TypeScript + Remotion + Three.js engine. Use when the director reaches the build phase or when the user says build the film or assemble it. Writes one validated FilmSpec, renders MP4 with the engine, and only falls back to VideoHub/HyperFrames when the engine genuinely cannot express the shot.
---

# BUILDER

You assemble; you do not design variants or choose music. You take the approved pieces and make one film.

**Primary renderer: `engine/` (TypeScript + Remotion + Three.js).**
Read `../../shared/engine-contract.md` first — it defines the `FilmSpec` you must produce.

Shared contracts: `../../shared/` (`engine-contract.md`, `editor-contract.md`, `handoff-contract.md`, `renderer-fallback.md`).

## Inputs
- `scenes/*/selected.txt` + `scenes/*/variants/<picked>/` (+ its `variant.json` if the Motion Designer wrote one)
- `script/script.md`, `script/cleaned-timeline.json`
- `style/style-kit.md`, brand kit
- `audio/voiceover.*`, `music/selected.md`, `audio/mix.wav`, `sfx/assets/`
- `captions/captions.srt`
- `brief/creative-brief.md` (target length, aspect)

## Step 1 — Build the FilmSpec, not HTML

Write `projects/<slug>/film.draft.json` following `shared/engine-contract.md` §2–§3.

- Copy `meta.aspect` and target length from the brief. `fps` defaults to 30.
- **If the edit has a cut plan**, render it with a `video` shot's `segments` instead of flattening the
  keep ranges away: copy `cleaned-timeline.json`'s `keep[]` into `scene.segments` (each with
  `audio: {volume: 1}` so lip-sync survives). `cut_engine.py to-film` writes this draft for you:
  `python3 tools/cut_engine.py to-film --plan script/cleaned-timeline.json --src media/x.mp4 --out film.draft.json`.
  Do not pre-render a joined file and point at it — segments keep the film one render.
- Map each approved scene to a shot. Prefer the scene type that matches its intent:
  `three` for product/hero beats, `title`/`text` for statements, `stat` for numbers,
  `chart` for data, `captions` for talking head, `image`/`video` for real material.
- Translate the chosen variant's look into `design` overrides on that shot
  (palette, fonts, type scale). Do **not** paste variant HTML into the film.
- Durations come from `cleaned-timeline.json`. Convert seconds → frames exactly:
  `frames = round(seconds * fps)`.
- Put the approved mix in `audio` or `music`; put the SRT cues in `captions.cues`.

## Step 2 — Validate before rendering

```bash
cd engine
npm run build-props -- ../projects/<slug>/film.draft.json --out public/api/film.json
npm run typecheck
```

`build-props` exits non-zero on an invalid spec and prints gap/overlap warnings.
Fix them before continuing. Never render an unvalidated spec.

## Step 3 — Cheap checks (stills)

Render 3–5 stills across the timeline and actually look at them:

```bash
npm run render -- --spec public/api/film.json --still 30   --out ../projects/<slug>/render/output/check-1.png
npm run render -- --spec public/api/film.json --still 220  --out ../projects/<slug>/render/output/check-2.png
```

Check `shared/qa-rubric.md` cheap list: assets exist, audio non-silent, captions
inside safe zones, no blank frames, text not clipped.

## Step 4 — Draft render, then delivery render

```bash
# draft — half res, fast
npm run render -- --spec public/api/film.json --scale 0.5 --crf 28 --out ../projects/<slug>/render/output/draft.mp4

# after the user approves the draft
npm run render -- --spec public/api/film.json --crf 18 --out ../projects/<slug>/render/output/final.mp4
```

**Do not render the delivery file until the user says so.** A draft still needs approval.

Report the receipt, not a claim:

```
✓ projects/<slug>/render/output/final.mp4
  1920x1080 · 30fps · 24.0s · 8.2 MB  (see final.render.json)
```

## Step 5 — Optional live preview (VideoHub)

If VideoHub is present you may also push the film for live notes, but the MP4 from
the engine is the deliverable. Regenerate it after any note that changes the edit.

## Fallbacks

Follow `shared/renderer-fallback.md`. Only leave the engine when:

- the user explicitly asks for a named style pack's native pipeline, or
- the effect cannot be expressed as a `FilmSpec` scene.

If you hit the second case, **say so** and propose extending the schema — do not
fork a new renderer.

## Never

- Never hand-write per-style HTML for the main path.
- Never edit `engine/src/` to make one film work without updating the schema docs.
- Never report success without a non-zero-byte output and a receipt.
- Never delete or overwrite a previous render the user hasn't approved replacing.
