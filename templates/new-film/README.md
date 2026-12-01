# New Film Template

A minimal starter that follows `shared/editor-contract.md`. For VideoHub, copy VideoHub's own `templates/new-film` and keep its `render.js`. For the ffmpeg fallback, use the files here with `shared/renderer-fallback.md`.

## Files
- `index.html` — loads the film.
- `film.js` — `window.renderOut(t)`, `window.VH_SCENES`, `window.READY`.
- `design.js` — `window.VH_DESIGN` tokens.
- `shots.js` — small drawing helpers.
- `README.md` — this file.

## Aspect
- 16:9: `1920x1080`.
- 9:16: `1080x1920` (also set `W`/`H` and `VW`/`VH`).

## Rules
- Frames are pure functions of `t`.
- No `Date.now()`, no unseeded `Math.random()`.
- Draw captions on the canvas.
- Keep `DUR` in sync with the real timeline.
