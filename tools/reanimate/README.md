# Reanimate — copy any animation from any video

**Upstream:** [NiazMorshed2007/reanimate](https://github.com/NiazMorshed2007/reanimate) (MIT, commit `3f7a55a`)
**This folder:** vendored skill — `SKILL.md`, `references/`, `scripts/` (TypeScript, run with Bun).

This is the `re-` tool: **paste any animation (website, screen recording, mp4/mov/webm, gif, Lottie) and get it
back as code** — it records the reference frame-by-frame in a headless browser, writes a motion spec (trigger,
timing ±80 ms, easing, stagger, distance), builds the clone in your stack, then verifies it against the
reference frame-by-frame and iterates until the comparison passes. It also traces canvas/WebGL/WebGPU/three.js
(shaders, uniforms, scene graphs) via `--gl`.

## Setup (once)

Requires [Bun](https://bun.sh) (first run downloads Playwright Chromium + static ffmpeg, ~250 MB):

```bash
bash tools/reanimate/scripts/setup.sh   # installs deps once, prints "ready"
```

Usage (from the skill): `/reanimate this loader, 0:03 to 0:05 of ~/Downloads/loader.mov`

## How this repo uses it

The video editor agent (`SKILL.md`, Phase 3 — scene breakout) uses Reanimate when the user says
"like this / copy this animation / same as X": Reanimate proves the motion (spec + side-by-side sheets),
then the agent ports the proven spec into a Remotion `FilmSpec` shot so the final render still goes
through `engine/`. Reanimate's own output is CSS/GSAP/three.js — treat it as the measured motion
contract, not the final renderer.

> Rights: only clone what you may use. Fonts, images and code from another site still belong to their owners.

See `THIRD-PARTY-NOTICES.md` for licences.
