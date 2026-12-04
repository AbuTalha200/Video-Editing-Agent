# Agent Index

| # | Agent | Folder | Phase |
|---|---|---|---|
| 1 | Orchestrator | `agents/orchestrator` | all |
| 2 | Style Agent | `agents/style-agent` | 1 |
| 3 | Editor | `agents/editor` | 2 |
| 4 | Creative Director | `agents/creative-director` | 3 |
| 5 | Asset Hunter | `agents/asset-hunter` | 4 |
| 6 | Motion Designer | `agents/motion-designer` | 5 |
| 7 | Builder | `agents/builder` | build |
| 8 | Music Agent | `agents/music-agent` | 6 |
| 9 | SFX + Mixer | `agents/sfx-mixer` | 7 |
| 10 | Caption Agent | `agents/caption-agent` | 8 |
| 11 | TTS Agent (optional) | `agents/tts-agent` | 2b |
| 12 | Reviewer (optional) | `agents/reviewer` | 9 |
| 13 | Forensic Analyzer (StyleClone v3) | `agents/forensic-analyzer` | 1a (reverse-engineer) |
| 14 | Narrative Architect (StyleClone v3) | `agents/narrative-architect` | 1b (story & beat plan) |
| 15 | Visual Compiler (StyleClone v3) | `agents/visual-compiler` | 1c (HTML5/Canvas stage) |
| 16 | Audio Cloner (StyleClone v3) | `agents/audio-cloner` | 1d (SFX, ducking, LUFS) |
| 17 | Style-Clone Auditor (StyleClone v3) | `agents/style-clone-auditor` | QA (18-metric audit) |
| 18 | Motion Craft Reviewer ($1K Agency Bar) | `agents/motion-craft-reviewer` | Pre-Prod + Preview + Final QA |
| 19 | Earshot (optional, vendored) | `agents/earshot` | 7 (code-rendered SFX) |
| 20 | RealSFX (optional, vendored) | `agents/real-sfx` | 7 (real recorded SFX) |
| 21 | Reanimate (optional, vendored) | `agents/reanimate` | 5 (copy motion from a reference) |
| 22 | Reference Scout (creativity gate) | `agents/reference-scout` | 0c (research before design) |
| 23 | Moodreel (vendored, creativity engine) | `agents/moodreel` | 0c + 1 (measure & distill) |
| 24 | Motion-pack transitions (vendored) | `agents/motion-pack` | 5 (50 transitions + 58 xfade) |

Shared contracts live in `shared/`. Project template lives in `projects/_template/`. StyleClone v3 engine lives in `tools/style_cloner/`. Third-party licences: `THIRD-PARTY-NOTICES.md`.
