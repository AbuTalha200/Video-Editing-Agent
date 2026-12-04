# engine/ — Video Editing Agent render core

**TypeScript + Remotion + Three.js + GLSL + Python bridge.**
One typed contract (`FilmSpec`), one renderer, one output — used by the single video editor agent.

This folder is *not* a style skill. Style packs under `The styles/` are optional
recipes; this is the machine the agent runs on.

---

## Why it exists

| Problem before | Fix |
|---|---|
| each style shipped its own HTML renderer | one Remotion composition for all |
| no type safety between agents | `FilmSpec` validated by Zod, `tsc` strict |
| 3D copied into every skill | shared `src/three/ThreeStage.tsx` |
| fonts fetched from a CDN | local `.woff2` in `public/fonts` |
| Chrome/ffmpeg downloads failed offline | bundled via npm, auto-extracted |
| "it renders" with no proof | `*.render.json` receipt per render |

---

## Install

```bash
cd engine
npm install                 # offline-safe: no CDN / browser downloads
npm run typecheck           # must be 0 errors
```

Requirements: **Node >= 20** only. Chrome and ffmpeg come from npm dependencies
(`@sparticuz/chromium`, `@ffmpeg-installer/ffmpeg`).

---

## Commands

```bash
npm run doctor              # what this machine can do
npm run typecheck           # strict TS check + Zod schema integrity

# validate / normalise an agent-authored draft
npm run build-props -- <draft.json> --out public/api/film.json

# one frame (cheap, do this first)
npm run render -- --spec public/api/film.json --still 150 --out out/check.png

# draft then delivery
npm run render -- --spec public/api/film.json --scale 0.5 --crf 28 --out out/draft.mp4
npm run render -- --spec public/api/film.json --crf 18 --out out/final.mp4

npm run studio              # Remotion timeline UI (needs a display)
npm run selftest            # end-to-end smoke test
npm run demo                # write + render the demo film
```

Every render writes `out/<name>.render.json` with dimensions, duration, codec,
byte size and engine versions. **Exit code 0 + a receipt = success.**

---

## Layout

```
engine/
  src/
    schema.ts            FilmSpec — the contract (Zod + types)
    Film.tsx             the composition: shots, transitions, captions, HUD, audio
    Root.tsx             Remotion registration (dynamic compositions)
    demo.ts              hand-authored example film
    lib/anim.ts          easing, springs, keyframes, deterministic randomness
    lib/fonts.ts         local font registry (no CDN)
    components/scenes.tsx  11 scene views
    three/ThreeStage.tsx    declarative three.js object compiler
    three/ShaderStage.tsx   raw GLSL shader stage
  scripts/
    render.ts            the render CLI the agent calls
    build-props.ts       draft -> validated FilmSpec
    browser.ts           Chrome + NSS/NSPR resolution (root-free)
    doctor.ts, selftest.ts, gen-demo.ts
  py/
    engine_bridge.py     Python facade + FilmSpecBuilder (stdlib only)
  public/
    fonts/*.woff2        OFL fonts used by renders
    media/               drop project media here (or use absolute URLs)
    api/film.json        current project spec (generated)
```

---

## Scene types

`three` · `shader` · `title` · `text` · `stat` · `image` · `video` · `chart` ·
`shape` · `code` · `captions` · `outro`

3D primitives: `box`, `roundedBox`, `sphere`, `torus`, `torusKnot`, `cylinder`,
`cone`, `plane`, `ring`, `icosahedron`, `card`, `phone`, `coins`, `grid`, `particles`.

Transitions: `fade`, `slideLeft`, `slideUp`, `wipeRight`, `iris`, `zoomBlur`,
`whip`, `flash`.

Full field reference: `../docs/engine-contract.md`.

---

## From Python

```python
import sys; sys.path.insert(0, "engine/py")
from engine_bridge import Engine, FilmSpecBuilder

e = Engine()

spec = (
    FilmSpecBuilder("my-film", "My film", aspect="9:16", fps=30)
    .title("Hook", kicker="In 60 seconds", dur=2.5)
    .three_hero("Real 3D", geometry="card", dur=4.0)
    .stat(18, label="agents", dur=2.0)
    .outro("done", cta="link in bio", dur=3.0)
    .captions(e.srt_to_cues("captions/captions.srt"))
    .music("media/bed.mp3", volume=0.22)
    .build()
)

spec = e.spec_from_dict(spec)             # validated through Zod
path = e.write_spec(spec, "out/film.json")
receipt = e.render(path, "out/final.mp4", scale=0.5)
print(receipt)                             # out/final.mp4  1080x1920 @30fps  11.50s  2.1 MB
```

---

## Determinism

Every visual is a pure function of the frame. `src/lib/anim.ts` exposes:

- `pop()` springs, `wordReveal()` staggered type, `keyframes()` tracks
- `seeded(seed, i)` — deterministic pseudo-random (never `Math.random()`)
- `inOut()`, `countUp()`, `shake()`, `scaleFor()`

Two renders of the same spec on the same machine are byte-identical. This is what
lets Motion Designer render three variants and compare them fairly.

---

## Offline / container notes

- No network at render time. Fonts, Chrome and ffmpeg are local.
- WebGL uses ANGLE + SwiftShader when there is no GPU; that is deterministic.
- `scripts/browser.ts` extracts NSS/NSPR from `@sparticuz/chromium`'s
  `al2023.tar.br` and sets `LD_LIBRARY_PATH` for the child browser. This is why
  it works without root or `apt`.
- Override with `RENDER_BROWSER=/path/to/chrome` if you prefer a system browser.
