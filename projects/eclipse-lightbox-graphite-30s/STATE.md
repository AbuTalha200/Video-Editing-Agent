# Project State — `eclipse-lightbox-graphite-30s`

- **phase**: `done`
- **active_agent**: `orchestrator`
- **style_system**: **Eclipse (`25-Eclipse`) × Lightbox (`26-Lightbox`) × Graphite (`24-Graphite`)**
- **deliverable**: `render/output/eclipse-lightbox-graphite-30s.mp4` (`1080×1920`, `30.000000s`, `900` frames @ `30/1 fps`, `bt709` H.264 + AAC `192k`, `-14.5 LUFS`, `-1.2 dBTP`)
- **live_preview_server**: `http://0.0.0.0:8080/` (`preview-studio.html` with Mastered MP4 Player + Live Variant Canvas + 1-Click Direct Prompt Generator)

## User Gate Decisions
1. **Brief, Style & 30s Script (`brief_script_gate`)**: `approve_tri_mix` (User approved).
2. **Voiceover Synthesis (`tts_gate`)**: `allow_tts` with user-selected `voice-00`.
3. **Scene Motion Variants (`scene-01` .. `scene-06`)**: **User explicitly selected `v3` across all six scenes** (`scenes/scene-01..06/selected.txt` = `v3`).
4. **Music Track**: `#1 01-obsidian-pulse.wav` (`84 BPM`, `CC0` original score, `music/selected.md`).
5. **Direct Prompt UI Rule**: Added permanent **Copy Direct Prompt** button + interactive prompt builder across `preview-studio.html`, `scenes/scene-01..06/preview.html`, `agents/motion-designer/SKILL.md`, and `agents/orchestrator/SKILL.md`.
6. **26.60s–27.80s Glitch Fix**: Resolved all 3 root causes (remapped `CUT` scenes to temporally smoothed binder-free frames `[42..75]`, eliminated `t=27.72s` corona step threshold, and anchored solid `#050505` lower vignette above `y=1545`) and verified in Pass 2 fresh 900-frame render.

## Independent Sub-Agent Audit & Valuation Verdicts
- **`reviewer`** (`notes/review-20261201.md`): `ready` (`8/8` rubric dimensions PASS, `0` open `Must fix`).
- **`retention-pacing-critic`** (`notes/retention-audit-20261201.md`): **`91 / 100`** (`high-retention-ready`).
- **`visual-craft-inspector`** (`notes/visual-craft-audit-20261201.md`): **`90 / 100`** (`craft-approved`, `0.0` out-of-order pixel diff, `3.12` post-H.264 skin RGB delta).
- **`commercial-value-judge`** (`notes/valuation-verdict-20261201.md`): **`90 / 100` → `$42–$48 USD`** (`worth-30-to-50` confirmed).

## Blockers
- None.
