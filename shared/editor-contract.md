# Editor Contract (VideoHub)

VideoHub's live preview only plays pages that follow this contract. The Builder and Motion Designer must follow it.

## Film folder
- One folder per film in VideoHub's films folder (`hub_workspace()` tells you where).
- Copy `templates/new-film`; keep its `render.js`.

## Canvas
- 16:9: `1920x1080`.
- 9:16: `1080x1920`; also set `W`/`H` in `film.js` and `VW`/`VH` in `render.js`.

## Required globals
- `window.renderOut(t)` — draws the whole frame at time `t` (seconds).
- `window.READY = true` — set when assets are loaded and the film can be drawn.
- `window.VH_SCENES = [{name, t0, t1}]` — scene ranges.
- `window.VH_DESIGN` in `design.js` — style tokens.
- `shots.js` helpers where they fit.

## Purity
- Frames are pure functions of `t`: no `Date.now()`, no unseeded `Math.random()`, no state carried between frames.
- All animation derives from `t`.

## Captions
- Draw captions on the canvas, not as HTML over it.

## Length
- Save the length: `hub_project({project, set:{title, status:"in-progress", render:{workers:2, env:{DUR:"<seconds>"}}}})`.

## Review and render
- Open with `hub_live({project})`; never render until the user says so.
- `hub_render({project, mode:"full", wait:true})`; later fixes use `mode:"partial", notes:[ids]`.
- One render at a time.
