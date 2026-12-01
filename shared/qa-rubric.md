# QA Rubric

Two tiers: cheap checks (run during build) and queue checks (before saying done).

## Cheap checks (no render)
- [ ] `film.js` defines `window.renderOut(t)`, `window.READY = true`, `window.VH_SCENES`.
- [ ] No `Date.now()`, no unseeded `Math.random()`, no cross-frame state.
- [ ] Canvas size matches aspect ratio (1920x1080 or 1080x1920).
- [ ] Captions drawn on canvas, not as HTML over it.
- [ ] A few stills at key timestamps look right (`node render.js snap <s>`).
- [ ] Text fits inside safe zones (90% width/height).
- [ ] No missing assets (every referenced file exists).
- [ ] Audio mix exists and is non-silent.

## Queue checks (needs render)
- [ ] Duration matches `DUR`.
- [ ] Sync: narration, captions, and motion hits line up at 3 sampled points.
- [ ] Loudness: integrated around -14 LUFS for web (platform-aware).
- [ ] No clipping (true peak <= -1 dBTP).
- [ ] Music ducks under voice.
- [ ] SFX are not on every cut (match the style's hit rate).
- [ ] Captions readable at phone size and within safe zones.
- [ ] No black frames or frozen frames longer than 0.5s.
- [ ] Brand: colors/fonts/logo match the brand kit.

## Accessibility
- Caption contrast >= 4.5:1.
- Avoid rapid flashing (> 3 flashes/sec).
- Provide a transcript if captions are burned in.

## On failure
Fix the cause in code, re-run the cheap checks, then re-render only the affected notes (`mode:"partial"`).
