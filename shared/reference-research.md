# Reference Research — the creativity gate

**The rule: no design happens before references are collected, measured and read back.**

A brief written from the script alone is a guess. Creativity here does not mean "invent from nothing" —
it means *look at what the best work in this space does, measure it, take the grammar, leave the content*.
This gate exists because reference hunting used to run *after* the Creative Director had already decided how
everything should look. Now it runs **before**, and naming one reference is not enough.

Every project that has a style or motion-graphics brief passes through this gate. It is owned by
`agents/asset-hunter` (hunt) + `agents/moodreel` (measure/distill); `creative-director` and `style-agent`
**read its output** and may not start until `references/RESEARCH.md` exists with a verdict of `ready`.

## Where it sits in the pipeline

```
Phase 0 brief + job type ─► Phase 0c REFERENCE RESEARCH ─► Phase 1 style ─► Phase 3 creative direction ─► Phase 4 asset hunt
```

Phase 0c is required for `motion` and `restyle` jobs, `light` for `re-cut`, and skipped for `cut`/`fix` —
the job type is decided in Phase 0 (`shared/job-types.md`). If a required mode is missing, `STATE.md →
blockers` gets `reference-research: missing` and the Orchestrator does not advance. The other skip is an
explicit user instruction ("no references, just build it"), recorded in `STATE.md` with the reason and date.

**This gate never applies to a plain cut.** Removing pauses and filler does not need six reference films;
see `shared/job-types.md` for what a `cut` job does instead (one style check: keep the source's existing look).

## What "enough" means — the quota

| Item | Minimum | Where |
|---|---|---|
| Distinct sources searched | 4 | Pinterest, Dribbble, Behance, Mobbin, Awwwards, Cosmos, 21st.dev, LottieFiles, Rive, YouTube, studio case studies |
| Motion pieces *watched* (not just seen in a search list) | 6 | at least 3 in motion (video/GIF/Lottie preview), not stills only |
| Reference files saved | 8 | `references/raw/` with source + licence in `references/refs.md` |
| Packs/boards distilled | 1 | optional: `moodreel` distill if the user gave their own refs |
| Written findings | 5 named techniques | each with a number (duration, ease, size ratio, colour, rhythm) |

More is fine. Fewer is a blocker, not a style choice. Say what you could not find rather than padding the count.

## Step 1 — Hunt broad, before any design opinion

Search the **subject** and the **feeling**, not just the visual type:

- the topic itself (`how <topic> works`, `<topic> explained animation`)
- the visual form (`kinetic typography reel`, `data animation`, `isometric explainer`)
- the mood (`luxury product film`, `playful motion graphics`, `editorial title sequence`)
- the technique (`morph transition`, `line boil`, `parallax collage`, `3D camera move`)

Per source take the strongest 2–3 pieces. Save stills, record links. Use web search/fetch tools; if a site
blocks fetching, record the URL and move on; never scrape against terms. Follow `shared/licensing.md` for
anything downloaded.

## Step 2 — Watch in motion

For each of the 6 motion pieces, read at least 3 frames across the clip (or a GIF/Lottie preview) and note
**what changes and when**. A still cannot tell you timing; timing is where most of the craft lives.
If the piece has a video file and `ffmpeg` is present, `moodreel measure` / `moodreel motion` gives numbers.

## Step 3 — Measure, do not describe

Use `agents/moodreel` (its skill is `agents/moodreel/skills/moodreel/SKILL.md`; `run.py` resolves its own
`styles/` and `kit/` from any working directory):

```bash
# from the repo root — run.py is the in-place launcher (no pip install needed)
python3 agents/moodreel/run.py intake  projects/<slug>/references/research <refs…> --source web
python3 agents/moodreel/run.py measure projects/<slug>/references/research
python3 agents/moodreel/run.py styles          # 59 built-in styles to compare the references against
```

Read `MEASURE.md` and the evidence images it points to. Then write findings in the moodreel ledger format:

| Value | Source tag | Meaning |
|---|---|---|
| `1.2 s hold, power3.out` | **observed** | read off the reference |
| `~17 px/s drift` | **derived** | computed from measurements |
| `"feels expensive, so slow the reveal"` | **inferred** | your judgement, never written as a rule |

A number without a source tag is not allowed into `style-kit.md` or a `direction-brief.md`.

## Step 4 — Write `references/RESEARCH.md`

```markdown
# Reference research — <project>
date: <ISO>            verdict: ready | blocked
sources searched: 6    motion pieces watched: 7    files saved: 14

## The 5 techniques worth stealing (grammar, not content)
1. **Hard-cut + 2-frame flash** — cut_hit on every beat, 40 ms white flash (observed: 6/7 reels;
   derived: 96 BPM → cut every 625 ms). Use for: scene changes in the data section.
2. ...
5. ...

## What everybody does (the cliché list — avoid unless we subvert it)
- ...

## What nobody does (the gap we can own)
- ...

## Reference index
| # | File | Source URL | Author | Licence | What to look at |
|---|---|---|---|---|---|
| 01 | refs/01.jpg | https://... | name | CC0 | type scale |
```

`verdict: ready` requires the quota table above to be full. Anything less is `blocked` with the missing rows named.

## Step 5 — Feed design, do not decorate it

`creative-director` reads `RESEARCH.md` **before** choosing scenes and must cite at least one technique or
"gap we can own" entry in every direction brief (`## References consulted`). `style-agent` reads it before
defining tokens and tags every token with its source (observed/derived/inferred). The `asset-hunter`'s Phase 4
hunt is then **targeted**: it fills the specific gaps named in the briefs, not a fresh broad search.

## Anti-patterns (these count as a failed gate)

- Searching after the brief is written and calling it research.
- Six references that are all the same aesthetic (six Dribbble posts by one studio).
- Describing a reference ("clean, modern, bold") instead of measuring it ("48 px display, 0.6 tracking, 1.4 ratio").
- Copying a layout or a logo instead of the grammar.
- Filling the quota with stills and never watching anything move.
