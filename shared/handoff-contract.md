# Handoff Contract

Agents in this pack work as separate skills. They do **not** rely on chat memory. Every agent reads its declared inputs from disk, writes outputs to its folder, and updates `STATE.md`. The Orchestrator validates outputs before advancing.

## Render artefact (all agents)

The build output is a **validated `FilmSpec` JSON**, rendered by `engine/`:

```
projects/<slug>/
  film.json                        # canonical spec (validated, renderable)
  film.draft.json                  # authoring copy while shots are still moving
  film.render.json                 # receipt written by the renderer
  render/output/final.mp4          # deliverable
```

Rules:
- `film.json` must pass `npm run build-props` in `engine/` before any render.
- Types live in `engine/src/schema.ts`; the contract is `shared/engine-contract.md`.
- No agent writes per-style HTML for the main path (see `shared/renderer-fallback.md`).

## Project folder layout

```
projects/<slug>/
  STATE.md
  brief/
    creative-brief.md
  references/                      # Phase 0c output (gate: shared/reference-research.md)
    RESEARCH.md                    # verdict + 5 techniques + clichés + gap + index
    refs.md                        # licence table
    raw/                           # saved reference files
    research/                      # Moodreel project: MEASURE.md, evidence/, style pack
  style/
    style-kit.md
  script/
    script.md
    transcript.json
    cleaned-timeline.json     # written by tools/cut_engine.py detect
    cut.mp4                   # the rendered cut (what the user watches)
    cut-report.md             # every cut + reason + before/after lengths
    cut.draft.json            # optional: the same plan as an engine FilmSpec draft
    motion-annotations.md
  scenes/
    scene-01/
      direction-brief.md
      assets/
        refs.md
        refs/            # downloaded reference images/clips
      variants/
        v1/  v2/  v3/   # self-contained preview folders
      selected.txt       # chosen variant id
    scene-02/ ...
  music/
    shortlist.md
    selected.md
  sfx/
    cue-list.md
    assets/
  audio/
    voiceover.*
    mix.wav
    mix-report.md
  captions/
    captions.srt
    style.md
  render/
    output/
  versions/
    snapshots/           # timestamped STATE.md + key files copies
  notes/
    notes.md             # user feedback imported from VideoHub or chat
```

## Agent I/O

| Agent | Reads | Writes |
|---|---|---|
| Orchestrator | all of the above | `STATE.md`, routing decisions |
| Style Agent | `brief/creative-brief.md`, user reference | `style/style-kit.md`, style skill folder |
| Editor | source video/audio, `brief/creative-brief.md`, `style/style-kit.md` | `script/*` |
| Creative Director | `script/*`, `style/style-kit.md`, brand kit | `scenes/scene-NN/direction-brief.md` |
| Asset Hunter | `scenes/scene-NN/direction-brief.md` | `scenes/scene-NN/assets/*` |
| Motion Designer | `direction-brief.md`, `assets/*`, `style/style-kit.md` | `scenes/scene-NN/variants/v1..v3/`, `selected.txt` |
| Builder | `scenes/*/selected.txt`, `variants/*`, `audio/*`, `captions/*` | `film.json`, `render/output/final.mp4`, `film.render.json` |
| Music Agent | `brief/creative-brief.md`, user music folder | `music/shortlist.md`, `music/selected.md` |
| SFX + Mixer | timeline, `music/selected.md`, user sfx folder | `sfx/*`, `audio/mix.wav`, `audio/mix-report.md` |
| Caption Agent | `script/transcript.json`, `audio/voiceover.*` | `captions/*` |
| TTS Agent | `script/script.md` | `audio/voiceover.*` |
| Reviewer | whole project | `notes/review-*.md` + reopen notes |
| Forensic Analyzer | user reference video(s) (1–10) | `style/style-dna.json`, `style/evidence.md`, `style/forensics/sheets/` |
| Narrative Architect | `style/style-dna.json`, `brief/*`, `script/*` | `style/story-blueprint.md`, `script/storyboard.json` |
| Visual Compiler | `style/style-dna.json`, `script/storyboard.json`, user media | `render/film/` (`index.html`, `design.js`, `storyboard.js`, `engine.js`, `fonts/`) |
| Audio Cloner | `style/style-dna.json`, `script/storyboard.json`, repo/user SFX | `audio/mix.wav`, `audio/mix-report.md` |
| Style-Clone Auditor | original forensic run + `render/film/` + `audio/mix.wav` + rebuild | `notes/clone-audit-*.md`, `notes/compare.json` (18-metric Fidelity Score) |

## Rules

- Never write into another agent's folder.
- Never delete files; list and ask.
- Update `STATE.md` at the start and end of every phase: `phase`, `status`, `decisions`, `next_gate`, `blockers`.
- Snapshot before every user gate: copy `STATE.md` + the phase outputs into `versions/snapshots/<timestamp>/`.
- If an expected input is missing, stop and report it in `STATE.md` under `blockers`; do not invent data.
- Use absolute paths in logs, relative paths in docs.
