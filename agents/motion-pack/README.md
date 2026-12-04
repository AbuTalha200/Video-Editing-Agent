# Motion-pack transitions (vendored) — 50 transitions + 58 ffmpeg modes

> Upstream: [ANVEAI/motion-pack](https://github.com/ANVEAI/motion-pack) · MIT · module `transitions/`

The engine has 9 hand-written transitions. This pack adds a **vocabulary**: 50 named transitions with
measured beat-grid timing, paired SFX and honest advice about when *not* to use them, plus every
built-in ffmpeg `xfade` mode as a ready filter string.

Only the `transitions/` module is vendored (440 KB). The 29 MB of demo renders and the rest of
motion-pack (sfx, music, cuts, blender recipes) are not.

## What is in here

| Path | What it is |
|---|---|
| `transitions/lib/registry.js` | **source of truth**: params, defaults, beat timing, SFX pairing, reasons, tags, use/avoid prose |
| `transitions/lib/registry-x.js` | the 27 transitions added later (merged into the registry) |
| `transitions/lib/tx-shaders.js`, `tx-shaders-x.js` | the GLSL (ES 1.00, also valid in three `ShaderMaterial`) |
| `transitions/lib/tx-dom.js`, `tx-dom-x.js` | DOM/CSS back-ends: 26 exact, 23 approximations |
| `transitions/lib/tx-gl.js`, `tx-three.js` | raw WebGL runner and three.js render-target pass |
| `transitions/lib/xfade.js` | all 58 ffmpeg modes + nearest pack key per mode + `xfadeFilter()` |
| `transitions/lib/sequence.js` | edit list on a beat grid → what is on screen at `t` |
| `transitions/catalog.json` | generated export of the registry (what `tools/transition_lib.py` reads) |
| `transitions/aliases.json` | 146 aliases |
| `transitions/README.md` | upstream's full module documentation |

## Use it

**From this repo (no JS needed):**

```bash
python3 tools/transition_lib.py list                 # all 50
python3 tools/transition_lib.py show whip            # timing, params, SFX, advice
python3 tools/transition_lib.py pick 128             # beat-synced at 128 BPM
python3 tools/transition_lib.py xfade circleopen --duration 0.5 --offset 2.25
```

**In the engine / a web page** — the pack's `lib/` files are plain ES modules:

```js
import { applyDom } from './agents/motion-pack/transitions/lib/tx-dom.js';
// shots are DOM layers: a and b inside clips, never tween the clip itself
applyDom('whip', p, { a, b, root, params: { dir: [1, 0] } });
```

```js
import { createTxRenderer } from '.../lib/tx-gl.js';   // WebGL, all 49 visual effects
const tx = createTxRenderer(canvas); tx.compileAll();
tx.render({ key: 'glitch', from: texA, to: texB, p, params });
```

**ffmpeg (footage path):** the string `transition_lib.py xfade` prints drops straight into
`-filter_complex`, as `tools/cut_engine.py` already builds.

## The rules worth following

- **Timing is measured, not guessed.** Each entry has `ms`, `beats`, `cut` (where the swap happens)
  and per-fps frame counts. `pick <bpm>` shows which are whole frames at your tempo.
- **`cut` is where the swap happens** — put that frame on the beat, not the start of the effect.
- **Respect the avoid notes.** `flash` warns above 3 per second (photosensitivity); `whip` warns about
  more than 3 in a row.
- **SFX are named, not shipped.** Entries reference `sfx/<category>/<name>` ids from motion-pack's own
  sound module, which is not vendored. Fulfil them with Earshot or RealSFX.

Licence and provenance: `LICENSE.upstream` here and `THIRD-PARTY-NOTICES.md` at the repo root.
