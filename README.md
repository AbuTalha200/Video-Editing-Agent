# Video Editor Agent

A multi-agent video editing and motion-graphics system for **Google Antigravity**, built from the director-pack idea but split into focused agents with explicit handoffs, approval gates, and a disk-based state contract.

**Render core: `engine/` — TypeScript + Remotion + Three.js.**
One typed `FilmSpec`, one renderer, one output. Every agent builds against it.

## What it does

Turns simple words into a finished video:

1. **Researches references first (Phase 0c, mandatory).** It searches the web across Pinterest, Dribbble, Behance,
   LottieFiles, YouTube and more, *watches* at least six motion pieces, and measures them with **Moodreel** —
   every finding tagged observed / derived / inferred, written to `references/RESEARCH.md`. No design happens
   before this gate is `ready`.
2. Asks for a style (create new / reverse-engineer / pick existing) only when you didn't specify one.
3. Cuts dead space, filler words, and repeated lines — **for real**: `tools/cut_engine.py` detects the cuts
   and renders `script/cut.mp4`, so the edit is a file you can watch, not a plan you have to trust.
4. Creative Director writes a per-scene direction brief (what each graphic must explain + how it should look),
   citing the measured research. You approve.
5. Asset Hunter does a targeted hunt for the specific gaps the briefs name, saves links + licenses.
6. Motion Designer builds **3 variants per scene**; you pick per scene in a live web preview.
7. Music Agent shortlists 5 tracks; you pick one.
8. SFX + Audio Mixer adds effects (Earshot code-rendered sounds and/or RealSFX
   real recordings from your library), ducks music, masters levels.
9. Caption Agent generates editable captions.
10. Optional Reviewer checks QA/accessibility.
11. Render only when you say so — through `engine/` (Remotion → MP4), with VideoHub
    preview and HyperFrames as fallbacks.

## The engine (shared by every agent)

`engine/` is not a style skill. It is the render core the whole system targets.

| | |
|---|---|
| Language | **TypeScript** (strict), React 19 |
| Renderer | **Remotion 4** — one `Composition`, frame-exact |
| 3D | **Three.js r187** via `@remotion/three` + `@react-three/fiber` |
| Contract | `FilmSpec` — Zod-validated, 11 scene types, 15 3D primitives |
| Fonts | local `.woff2` (OFL) — no CDN at render time |
| ffmpeg / Chrome | bundled via npm — works offline, no root |

```bash
cd engine
npm install
npm run typecheck                                   # 0 errors or the film is invalid
npm run render -- --spec public/api/film.json --still 150 --out out/check.png
npm run render -- --spec public/api/film.json --out out/film.mp4
npm run studio                                      # timeline UI
```

Full contract: `shared/engine-contract.md`. Renderer order: `shared/renderer-fallback.md`.

**Scene types:** `three`, `title`, `text`, `stat`, `image`, `video`, `chart`,
`shape`, `code`, `captions`, `outro`.
**3D primitives:** box, roundedBox, sphere, torus, torusKnot, cylinder, cone, plane,
ring, icosahedron, card, phone, coins, grid, particles.
**Transitions:** fade, slideLeft, slideUp, wipeRight, iris, zoomBlur, whip, flash.

## Agents

| Agent | Folder | Purpose |
|---|---|---|
| Orchestrator | `agents/orchestrator` | Entry point, gates, state, routing |
| Reference Scout | `agents/reference-scout` | **Phase 0c** — broad web research, measure refs, ready/blocked gate |
| Moodreel (vendored) | `agents/moodreel` | Style measurement + distillation into a code kit (creativity engine) |
| Style Agent | `agents/style-agent` | Create a style or reverse-engineer a reference |
| Editor | `agents/editor` | Cut dead space/fillers/repeats (real render), transcript, annotations |
| Creative Director | `agents/creative-director` | Scene selection + direction briefs + brand |
| Asset Hunter | `agents/asset-hunter` | Targeted free-asset hunt for brief gaps + licenses |
| Motion Designer | `agents/motion-designer` | 3 variants per scene + live preview, picks from 50 measured transitions |
| Builder | `agents/builder` | Assemble final composition |
| Music Agent | `agents/music-agent` | 5-track shortlist + ducking |
| SFX + Mixer | `agents/sfx-mixer` | Sound effects + audio master |
| Caption Agent | `agents/caption-agent` | SRT/VTT, styling, safe zones |
| TTS Agent (optional) | `agents/tts-agent` | Generate narration when allowed |
| Reviewer (optional) | `agents/reviewer` | QA/accessibility critique |

## Shared contracts

- `shared/handoff-contract.md` — folder layout + what each agent reads/writes
- `shared/state-template.md` — `STATE.md` schema
- `shared/decision-rules.md` — how to resolve ambiguity
- `shared/qa-rubric.md` — cheap vs queue checks
- `shared/brand-guardian.md` — brand consistency rules
- `shared/licensing.md` — free-source + attribution rules
- `shared/job-types.md` — **which gates a job needs**: `cut` / `re-cut` / `motion` / `restyle` / `fix`
- `shared/reference-research.md` — **the creativity gate**: quotas, measurement rules, `RESEARCH.md` contract
- `shared/fallback-style.md` — default navy/orange style
- `shared/editor-contract.md` — VideoHub film contract
- `shared/engine-contract.md` — **the** FilmSpec contract + agent-to-command map
- `shared/renderer-fallback.md` — renderer order: engine → VideoHub → HyperFrames → ffmpeg

## Quick start

See `INSTALL.md`. In short: copy the `agents/` and `shared/` folders into your
Antigravity skills location, run `cd engine && npm install`, then say
**"director, check my tools"**. To edit footage, say **"edit this and cut the dead space: <path>"**.

Third-party skills (Earshot, RealSFX, Reanimate, Moodreel, motion-pack transitions) are vendored under
`agents/` with licences in `THIRD-PARTY-NOTICES.md`. Moodreel needs
`pip install numpy scipy opencv-python-headless pillow`; Earshot is
`pip install "earshot @ git+https://github.com/Leonxlnx/earshot"`.

## Golden rules

1. Never render until the user says so.
2. Ask only what is genuinely open, in one message.
3. The user decides style, looks, music, final fixes. You recommend.
4. Frames are pure functions of `t` — enforced by the engine, not just requested.
4b. Every new film is a validated `FilmSpec`. Extend the schema rather than forking a renderer.
5. Never touch user-owned data; never delete without approval.
6. Say what you could not do.
7. Keep `STATE.md` current.
8. Reply in the user's language.
