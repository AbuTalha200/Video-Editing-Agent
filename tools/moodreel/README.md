# Moodreel (vendored) — the creativity engine

> Upstream: [gnipbao/moodreel](https://github.com/gnipbao/moodreel) · MIT · v0.1.0 (pre-alpha) · commit
> [`1105a68`](https://github.com/gnipbao/moodreel/commit/1105a68) · **"Moodboard in, reel out."**

This is the answer to "the agent has no creativity and ignores references": Moodreel **forces the agent to measure
references before it designs anything**. Colours, sizes and above all *timing* come from `moodreel measure`, not
from a model's opinion. You get a style pack with every number traced to its source, and a code kit that draws new
films in that style.

It is vendored here so `reference-scout`, `style-agent` and the Orchestrator can call it in place. Only the parts
that matter are included; upstream's 31 MB `docs/`, 16 MB `packs/` and example media are not.

## What is in this folder

| Path | What it is |
|---|---|
| `skills/moodreel/SKILL.md` | The skill instructions: **Distill** (references → style pack) and **Produce** (topic + style → film) |
| `moodreel/` | The Python package and CLI (`intake`, `measure`, `kit`, `scaffold`, `frame-check`, `scene-check`, `motion`, `motion-check`, `pack`, `styles`, `film`, `render`, `sketch`, `compare`, `export`, …) |
| `kit/` | JS primitives the drawn films are built from (`stage.js`, `text.js`, `eases.js`, `three.js`, 3D kit, …) |
| `styles/` | **59 built-in named styles**, each with `STYLE.md`, `DEMO.md`, `style.json` (art-deco, blueprint, dataviz, dark-keynote, glass-product, hd-2d, …) |
| `render/render.mjs` | Headless-Chrome renderer: `window.render(t)` pages → MP4/stills, deterministic, frame by frame |
| `skills/moodreel/references/` | The deep guides: distill (intake, ledger, checks, remaking) and produce (drawing, delivery, wall) |
| `LICENSE`, `NOTICE` | Upstream MIT licence + third-party notices (some styles imported from lemo-opuscar, MIT) |

## Install

```bash
pip install numpy scipy opencv-python-headless pillow      # Python 3.11+
# optional, only for rendering MP4s with render/render.mjs:
npm ci --prefix tools/moodreel                            # puppeteer, three, framevelo
```

`ffmpeg` and Chrome/Chromium are needed for video measurement and rendering. Everything that produces text
(`styles`, `intake`, `measure`, `dossier`, `pack`) works without them.

## Usage

`run.py` is a launcher that puts this folder's package on the path and calls the CLI — it works from any
working directory, with no install (upstream has no `__main__.py`, so `python3 -m moodreel` fails in a checkout):

```bash
python3 tools/moodreel/run.py styles           # the 59 built-in styles
python3 tools/moodreel/run.py intake  <project> <refs…> --source web
python3 tools/moodreel/run.py measure <project>  # palette, surface, layout, type, motion, rhythm
python3 tools/moodreel/run.py kit     <project>  # write the style's kit from measurements
python3 tools/moodreel/run.py scaffold <project>
python3 tools/moodreel/run.py frame-check <project>
python3 tools/moodreel/run.py pack    <project> --slug … --name …   # add the style to the library
```

Prefer a real command? `pip install -e tools/moodreel` once, then `moodreel …` works anywhere.

To make a film in a style: `python3 tools/moodreel/run.py film new <project> --style <slug>`, then follow
`skills/moodreel/SKILL.md` → Produce. Video `measure`/`motion` need `ffmpeg` on PATH.

## How this repo uses it

The single video editor agent (`SKILL.md`) calls Moodreel directly:

- **Style gate, Route B (reverse study)** — measure the user's reference videos here, with observed / derived /
  inferred tags, alongside `tools/style_cloner`. When the user gave 2+ references, distill them into a real pack
  instead of hand-writing tokens.
- **Style gate, Route C (color reference)** — extract a palette from a reference image/frame the user provides.
- **Scene breakout** — reference `styles/*/STYLE.md` and `DEMO.md` for measured motion grammar.
- The renderer is a **secondary** renderer: this repo's main path stays `engine/` (Remotion). Moodreel is used for
  measurement and distillation, and its `export` command can emit Remotion/HyperFrames compositions.

## Rules that matter

- **Measure before you describe.** Timing comes from measurement; a vision model can name what it sees, it cannot
  time it.
- **Every number has a source** — observed, derived or inferred, recorded in `LEDGER.md`. `moodreel pack --strict`
  refuses untraceable values.
- **Grammar, not content** — take palette logic, rhythm, motion, framing; never layouts, characters, logos, footage,
  music or typefaces.
- Determinism: a film is `window.render(t)`, no `Date.now()`, no unseeded randomness.

See `skills/moodreel/SKILL.md` for the full flow and `THIRD-PARTY-NOTICES.md` at the repo root for licensing.
