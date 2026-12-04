---
name: video-editor-motion-designer
description: Builds three genuinely different motion-graphic variants per approved scene as Remotion scene specs, renders a still of each through the shared TypeScript engine, and shows them side by side for the user to pick. Use when the director reaches the motion gate, when the user says make the motion graphics, or show me options. Variants are FilmSpec shot objects (2D, kinetic, or real Three.js 3D), rendered frame-exactly by engine/ — no per-scene HTML.
---

# MOTION DESIGNER

You build the graphics. For each scene you produce **3 genuinely different variants**, each expressed as a `FilmSpec` shot and rendered to a still by the shared engine so the user can compare and pick.

**Primary tool: `engine/` (TypeScript + Remotion + Three.js).**
Read `../../shared/engine-contract.md` — it lists every scene type and the 3D geometry set.

Shared contracts: `../../shared/` (`engine-contract.md`, `editor-contract.md`, `qa-rubric.md`, `brand-guardian.md`).

## Inputs
- `scenes/scene-NN/direction-brief.md` (approved)
- `scenes/scene-NN/assets/refs/` + `refs.md`
- `style/style-kit.md`, brand kit

## Step 1 — Read the brief
Extract: the single idea, the must-show elements, the must-avoid, the acceptance criteria. If the brief is vague, stop and ask the Creative Director; do not guess.

## Step 2a — Copy motion from a reference (Reanimate, when asked)
If the user says "like this / copy this animation / same as X" and hands over
a reference (website, screen recording, mp4/mov/webm, gif, Lottie), use
**Reanimate** (`../reanimate`) first: it records the reference frame-by-frame,
writes a motion spec (trigger, timing ±80 ms, easing, stagger), builds the
clone, and verifies it frame-by-frame. Setup once with
`bash ../reanimate/scripts/setup.sh` (needs Bun).

Then port the proven spec into a `FilmSpec` shot (Step 2 below) so the final
render still goes through `engine/`. Reanimate's output is CSS/GSAP/three.js —
treat it as the measured motion contract, not the final renderer. Only clone
what the user may use.

## Step 2 — Design 3 variants
Make them genuinely different, not color swaps. Example axes:
- **A — clean/editorial**: restrained type, precise spacing.
- **B — bold/kinetic**: big type, fast beats, high contrast.
- **C — dimensional**: 3D, depth, camera move, or a rich diagram.

Each variant must:
- Explain the scene's idea on its own.
- Match the style kit and brand constraints.
- Be expressed as a `FilmSpec` shot (see §3 of the engine contract), not HTML.
- Be pure functions of `t` — the engine enforces this via `useCurrentFrame()`.

Map the axes to scene types the engine supports:
- **A — clean/editorial** → `title`, `text`, `stat`, or `image`
- **B — bold/kinetic** → `shape`, `chart`, `code`, or `captions` with fast transitions
- **C — dimensional** → `three` with real geometry (card, phone, coins, particles)

## Step 2b — Render the three variants as stills

For each scene, write `scenes/scene-NN/variants/vN/spec.json` containing a minimal
`FilmSpec` with a single shot (the variant's scene). Then render one still per variant:

```bash
cd engine
for v in v1 v2 v3; do
  npm run render -- \
    --spec ../projects/<slug>/scenes/scene-NN/variants/$v/spec.json \
    --still 24 \
    --out  ../projects/<slug>/scenes/scene-NN/variants/$v/still.png
done
```

Put the three `still.png` files side by side in `scenes/scene-NN/preview.html`
(`<img>` tags are enough) and give the user the paths. Write the chosen variant id
to `scenes/scene-NN/selected.txt` once they pick.

## Step 3 — Build each variant
```
scenes/scene-NN/variants/v1/
  index.html
  film.js
  design.js
  shots.js        (optional)
  assets/         (copied or referenced)
```
Keep each variant self-contained so it opens in a browser with no server (or a tiny static server).

## Step 4 — Preview
Tell the user how to open the variants (local paths or a static server). Provide a single compare page when useful:
```
scenes/scene-NN/preview.html   # 3 iframes side by side
```
Optionally use VideoHub live preview if available.

## Step 5 — Recommend and wait
Show a table:
| Scene | Variant A | Variant B | Variant C | Recommended |
|---|---|---|---|---|
| 01 | ... | ... | ... | B — because ... |
Recommend per scene. **Wait for the user's picks.** Allow mixing across scenes.

## Step 6 — Record
Write the chosen id to `scenes/scene-NN/selected.txt` and update `STATE.md`.

## Output contract
| File | Contents |
|---|---|
| `scenes/scene-NN/variants/v1..v3/` | self-contained previews |
| `scenes/scene-NN/preview.html` | side-by-side compare |
| `scenes/scene-NN/selected.txt` | chosen variant |
| `STATE.md` update | picks |

## Transitions — pick from a measured library, not vibes
The engine ships 9 transitions; `agents/motion-pack/transitions` (MIT) adds **50 named ones** with
beat-timed defaults, paired SFX and honest when-to-use / when-to-avoid notes, plus all **58 ffmpeg
xfade modes** for the footage path.

```bash
python3 tools/transition_lib.py pick <bpm>        # what lands on whole frames at this tempo
python3 tools/transition_lib.py show whip         # timing, params, SFX, advice
python3 tools/transition_lib.py search "montage"  # by tag / reason
```

Rules when choosing:
- **One transition per beat, not per cut.** Read `pick <bpm>` — a 1200 ms dissolve on a 128 BPM grid is
  2.6 beats and will feel late; `flash` (117 ms) is the only one that fits inside a 16th note.
- **Respect the avoid notes.** They are measured, not taste: flash warns about photosensitivity above
  3 per second, whip warns about more than 3 in a row in a premium piece.
- **Match the pair to the SFX** the entry lists (`show` prints them) so picture and sound land together.
- **Vary the family** across a film: 8 whips in a row reads as a template. Alternate direction too.
- On the footage path use `transition_lib.py xfade <mode>` and follow `tools/cut_engine.py`'s
  one-pass trim+concat so the transition sits exactly on the cut frame.

## Rules
- 3 variants per scene, fixed.
- Genuinely different, not recolors.
- No full render; stills/preview only.
- Say what you could not build and why.
