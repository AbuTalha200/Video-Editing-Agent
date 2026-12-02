# STATE — Eclipse × Lightbox × Graphite 30s Showcase Short

updated: 2026-12-01T15:00:00Z
phase: 3 — Creative Direction & Voice Gate
status: waiting-on-user
next_gate: direction-briefs
blockers: none

## Tools Check (Phase 0)
- Node.js: `v22.22.3` (ready)
- ffmpeg + ffprobe: `ffmpeg 9.0.2` + `ffprobe` (ready)
- Python: `Python 3.11.2` + `.venv` (`numpy`, `scipy`, `soundfile`, `Pillow`, `opencv-python-headless`, `mediapipe` selfie segmentation) (ready)
- Headless Chrome: Chromium `158` w/ WebGL (`WebKit WebGL`) + `puppeteer-core` (ready)
- whisper-cli: unavailable locally — word timings will be aligned directly from synthesized TTS chunks + waveform energy onsets
- VideoHub: Windows-only MCP server unavailable on Linux — using `shared/renderer-fallback.md` (frame-exact headless Chrome + `ffmpeg`) plus a live HTTP browser preview server

## Brief
- goal: Build a 30.0s vertical showcase short fusing `Eclipse`, `Lightbox`, and `Graphite`, audited by independent QA & commercial valuation sub-agents
- audience/platform: YouTube Shorts / Instagram Reels / TikTok (`9:16`)
- aspect: `9:16` (`1080x1920`)
- fps: `30`
- length: `30.0 s`
- narration: TTS allowed (pending user voice audition & gate confirmation)

## Brand Guardian Pre-Check (Phase 3)
- colors: pass (strict monochrome `#050505`/`#DDDDDD`/`#E7E6E4`/`#FFFFFF` + untouched `bt709` speaker skin + single `#E62620` crimson accent)
- fonts: pass (`Inter Tight`, `Instrument Serif`, `Plus Jakarta Sans`, `Kaushan Script`, `Caveat Brush` — all SIL OFL `.woff2` verified on disk)
- logo: pass (no external brand logo used; zero unapproved marks)
- tone: pass (concise, authoritative editorial tone)
- motion: pass (pure functions of `t`, matched throws, 12f circle wipe, 0f Graphite cuts)

## Decisions
| Date | Decision | By | Why |
|---|---|---|---|
| 2026-12-01 | Fuse `Eclipse`, `Lightbox`, and `Graphite` into unified `style/style-kit.md` | user + Style Agent | User requested mixture of Eclipse, Lightbox, and Graphite |
| 2026-12-01 | Base footage: `assets/footage/pexels-8048256-man-talking-16x9.mp4` | Orchestrator | Sharpest `1920x1080` studio take in repo under free Pexels license |
| 2026-12-01 | Add 3 independent QA/valuation sub-agents (`retention-pacing-critic`, `visual-craft-inspector`, `commercial-value-judge`) | Orchestrator | User forbade self-grading and required new sub-agents to evaluate $30–$50 worth |

## Phase log
| Phase | Agent | Started | Finished | Output |
|---|---|---|---|---|
| 0 | Orchestrator | 2026-12-01T14:52Z | 2026-12-01T14:58Z | `brief/creative-brief.md`, `STATE.md`, tools check |
| 1 | Style Agent | 2026-12-01T14:58Z | 2026-12-01T14:59Z | `style/style-kit.md`, `style/style-skill/SKILL.md` |
| 2 | Editor | 2026-12-01T14:59Z | 2026-12-01T15:00Z | `script/script.md`, `script/cleaned-timeline.json`, `script/transcript.json`, `script/motion-annotations.md` |
| 3 | Creative Director | 2026-12-01T15:00Z | 2026-12-01T15:00Z | `scenes/scene-01..06/direction-brief.md` (awaiting user approval before Asset Hunt) |

## Style
- style skill: `projects/eclipse-lightbox-graphite-30s/style/style-skill/SKILL.md`
- source: existing hybrid (`24- Graphite` + `25-Eclipse` + `26-Lightbox`)
- brand kit: `style/style-kit.md`

## Script
- source: generated (`The Two-Second Rule`, 72 words, `30.0 s`) + raw speaker cut list
- cuts: dead space / gesture resets trimmed with `100 ms` handles (`4` cuts)
- approved: pending user gate

## Scenes
| Scene | t0 | t1 | Direction brief approved | Variant picked |
|---|---|---|---|---|
| `scene-01` | `0.00` | `4.60` | pending | pending |
| `scene-02` | `4.60` | `9.40` | pending | pending |
| `scene-03` | `9.40` | `14.20` | pending | pending |
| `scene-04` | `14.20` | `19.40` | pending | pending |
| `scene-05` | `19.40` | `25.00` | pending | pending |
| `scene-06` | `25.00` | `30.00` | pending | pending |

## Music
- shortlist: pending (Phase 6)
- selected: pending

## Audio
- voiceover: pending TTS gate + voice audition
- mix: pending (Phase 7)

## Captions
- status: pending (Phase 8)

## Review
- requested: yes (user explicitly requested review + new sub-agents valuation check)
- findings: pending (Phase 9 / 9a / 9b / 9c)

## Render
- mode: pending user render authorization (ffmpeg frame-exact fallback + live web preview)
- version: none yet
- path: pending
