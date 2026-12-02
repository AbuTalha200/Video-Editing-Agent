# STATE — Eclipse × Lightbox × Graphite 30s Showcase Short

updated: 2026-12-01T15:35:00Z
phase: 5-6 & 8 — Motion Variants, Music Shortlist & Caption Edit Gate
status: waiting-on-user
next_gate: motion-selection
blockers: none

## Tools Check (Phase 0)
- Node.js: `v22.22.3` (ready)
- ffmpeg + ffprobe: `ffmpeg 9.0.2` + `ffprobe` (ready)
- Python: `Python 3.11.2` + `.venv` (`numpy`, `scipy`, `soundfile`, `Pillow`, `opencv-python-headless`, `mediapipe` selfie segmentation) (ready)
- Headless Chrome: Chromium `158` w/ WebGL (`WebKit WebGL`) + `puppeteer-core` (ready)
- whisper-cli: unavailable locally — word timings aligned directly from synthesized TTS chunks + acoustic syllable energy onsets
- VideoHub: Windows-only MCP server unavailable on Linux — using `shared/renderer-fallback.md` (frame-exact headless Chrome + `ffmpeg`) plus Live Preview Studio server (`0.0.0.0:8080`)

## Brief
- goal: Build a 30.0s vertical showcase short fusing `Eclipse`, `Lightbox`, and `Graphite`, audited by independent QA & commercial valuation sub-agents
- audience/platform: YouTube Shorts / Instagram Reels / TikTok (`9:16`)
- aspect: `9:16` (`1080x1920`)
- fps: `30`
- length: `30.0 s`
- narration: TTS authorized (`voice-00`) — generated at `audio/voiceover.wav` (`48 kHz`)

## Decisions
| Date | Decision | By | Why |
|---|---|---|---|
| 2026-12-01 | Approved Tri-Mix (`Eclipse × Lightbox × Graphite`), 30s script & 6 scene briefs | user | Gate 1 (`approve_tri_mix`) |
| 2026-12-01 | Authorized TTS narration using `voice-00` | user | Gate 1 (`allow_tts` + voice audition) |
| 2026-12-01 | Requested pause at Live Preview to pick variants, music & caption edits | user | Gate 1 (`pause_for_picks`) |
| 2026-12-01 | Authorized full 30s MP4 render after QA & sub-agent review | user | Gate 1 (`authorize_render`) |
| 2026-12-01 | Excluded `Editor V2/music/song.m4a` due to unconfirmed license in `LICENSE-NOTES.md`; synthesized 5 original CC0 tracks | Music Agent | Strict compliance with `shared/licensing.md` |

## Phase log
| Phase | Agent | Started | Finished | Output |
|---|---|---|---|---|
| 0 | Orchestrator | 2026-12-01T14:52Z | 2026-12-01T14:58Z | `brief/creative-brief.md`, `STATE.md` |
| 1 | Style Agent | 2026-12-01T14:58Z | 2026-12-01T14:59Z | `style/style-kit.md`, `style/style-skill/SKILL.md` |
| 2 | Editor | 2026-12-01T14:59Z | 2026-12-01T15:00Z | `script/*` |
| 2b | TTS Agent | 2026-12-01T15:15Z | 2026-12-01T15:18Z | `audio/voiceover.wav`, `audio/voiceover.mp3`, `audio/voiceover-timings.json` |
| 3 | Creative Director | 2026-12-01T15:00Z | 2026-12-01T15:14Z | `scenes/scene-01..06/direction-brief.md` (approved) |
| 4 | Asset Hunter | 2026-12-01T15:19Z | 2026-12-01T15:24Z | `scenes/scene-01..06/assets/refs.md`, `notes.md`, `refs/*`, `render/credits.md` |
| 5 | Motion Designer | 2026-12-01T15:24Z | 2026-12-01T15:34Z | `scenes/scene-01..06/variants/v1..v3/`, `preview.html`, `preview-studio.html` |
| 6 | Music Agent | 2026-12-01T15:25Z | 2026-12-01T15:27Z | `music/shortlist.md`, `music/tracks/01..05.wav` (awaiting user pick) |
| 8 | Caption Agent | 2026-12-01T15:27Z | 2026-12-01T15:28Z | `captions/captions.srt`, `captions.vtt`, `style.md`, `transcript.txt` (awaiting user edit gate) |

## Style
- style skill: `projects/eclipse-lightbox-graphite-30s/style/style-skill/SKILL.md`
- source: existing hybrid (`24- Graphite` + `25-Eclipse` + `26-Lightbox`)
- brand kit: `style/style-kit.md`

## Script
- source: generated (`The Two-Second Rule`, 76 words, `30.0 s`)
- cuts: 4 visual dead-space trims with `100 ms` handles
- approved: yes

## Scenes
| Scene | t0 | t1 | Direction brief approved | Variant picked |
|---|---|---|---|---|
| `scene-01` | `0.00` | `6.12` | yes | pending (`v3` recommended) |
| `scene-02` | `6.12` | `9.60` | yes | pending (`v3` recommended) |
| `scene-03` | `9.60` | `15.56` | yes | pending (`v3` recommended) |
| `scene-04` | `15.56` | `19.78` | yes | pending (`v3` recommended) |
| `scene-05` | `19.78` | `25.18` | yes | pending (`v3` recommended) |
| `scene-06` | `25.18` | `30.00` | yes | pending (`v3` recommended) |

## Music
- shortlist: `music/shortlist.md` (5 measured CC0 tracks)
- selected: pending (`01-obsidian-pulse` recommended)

## Audio
- voiceover: `audio/voiceover.wav` (`voice-00`, `30.00 s`, `48 kHz`)
- mix: pending Phase 7 (after music & variant selection)

## Captions
- status: draft ready (`captions/captions.srt`, awaiting user edit confirmation)

## Review
- requested: yes
- findings: pending Phase 9 / 9a / 9b / 9c

## Render
- mode: authorized (`authorize_render`) — awaiting Phase 7 build & Phase 9 sub-agent clearance
- version: none yet
- path: pending
