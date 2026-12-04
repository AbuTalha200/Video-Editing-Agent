# Video Editor — one agent, one film

A **single-agent** video editor for Google Antigravity (or any skill-based agent).
No orchestrator, no sub-agents, no handoffs. One agent (`SKILL.md`) does the whole
job with its tools, and stops at your gates.

Give it a video, or tell it to make one. It works like this:

```
you: "edit this video: talk.mp4"          or          "make a 40s video about tides"
 │
 1  CUT        it cuts the raw for real — silence, fillers, repeats → script/cut.mp4 you can watch
 │
 2  STYLE      you gave a style/reference? → it reverse-studies it and writes a reusable
 │             The styles/<name>/skill.md (measured tokens + refs + fonts + files)
 │             no style? → 5 caption FONT PAIRINGS to pick from (rendered test cards),
 │             then 5 COLOR PALETTES. Don't like any? give it a reference — it studies it
 │             and proposes again until you're happy
 │
 3  SCENES     scene by scene, in words, with every specific detail:
 │             "the 3D clock sits BEHIND the talking head, shadow on the back plane,
 │              whip-in 240ms cubic-bezier(0.65,0,0.35,1), karaoke captions, word 'running'
 │              pops in accent…" — plus WHY it chose that (its thought process).
 │             It pulls real references with agent-reach while designing each scene.
 │             You accept or improve it with your own reasoning → it revises → it shows
 │             a rendered IMAGE of the scene → back and forth until you say yes. Then next scene.
 │
 4  MUSIC      5 background tracks, each with a reason → you pick one
 │
 5  SFX        it tells you WHERE it will add WHICH sound and WHY → you accept or change
 │             → it mixes: voice on top, music ducked, −14 LUFS master
 │
 6  PREVIEW    the whole film opens in a live preview (Remotion Studio) — scrub, watch, fix
 │
 7  RENDER     only when you finally say YES → engine renders final.mp4 + receipt
```

## Repo map

| Path | What |
|---|---|
| `SKILL.md` | **the agent** — the entire workflow in one file |
| `engine/` | render core: TypeScript + Remotion 4 + Three.js, one Zod-validated `FilmSpec` → MP4, bundled ffmpeg/Chromium, local OFL fonts |
| `tools/` | cut_engine, transition_lib, style_cloner, moodreel, earshot, real-sfx, reanimate, motion-pack, **agent-reach** (vendored from GitHub) |
| `The styles/` | style library: 11 existing packs + every style the agent reverse-engineers (`skill.md` + files) |
| `projects/` | one folder per video, `STATE.md` tracks the gates |
| `docs/` | `engine-contract.md` (FilmSpec), `reverse-engineering.md`, `licensing.md` |
| `assets/`, `VIdeo/` | your images, footage, sample media |

## Quick start

```bash
cd engine && npm install && npm run typecheck     # render core, 0 errors
pip install ./tools/agent-reach                   # internet references for scene design
```

Copy this folder into your Antigravity skills location (see `INSTALL.md`), then say:

- **"edit this and cut the dead space: <path>"**
- **"make a 40 second video about how tides work"**
- **"reverse engineer this video: <path or link>"**

## The engine

One typed `FilmSpec`, one renderer, one output. 11 scene types (`three`, `title`,
`text`, `stat`, `image`, `video`, `chart`, `shape`, `code`, `captions`, `outro`),
15 3D primitives, 8 transitions. Frames are pure functions of `t` — enforced, not
requested. Full contract: `docs/engine-contract.md`.

```bash
cd engine
npm run render -- --spec public/api/film.json --still 150 --out out/check.png   # one frame
npm run studio                                                                  # live preview
npm run render -- --spec public/api/film.json --out out/film.mp4                # delivery
```

## Golden rules

1. Never render the final video until you say yes.
2. You decide style, fonts, colors, every scene, music, SFX. The agent recommends — with reasons.
3. Every scene plan explains its thought process, and shows a real rendered preview image.
4. References are pulled while designing (agent-reach), tagged observed / derived / inferred.
5. Never touch or delete your media; a cut never changes meaning.
6. `STATE.md` stays current; the agent says what it could not do.

Third-party tools (Earshot, RealSFX, Reanimate, Moodreel, motion-pack, Agent-Reach)
are vendored under `tools/` with licences in `THIRD-PARTY-NOTICES.md`.
