# StyleClone v3 — Improvement & Impact Blueprint (5.5/10 → 10/10)

This blueprint specifies every architectural upgrade required to evolve the v2 `youtube-style-cloner` (rated **5.5/10**) into a **10/10 Universal Video Style Cloning System** integrated natively with the multi-agent `Video-Editing-Agent-` workflow.

---

## 1. Root-Cause Diagnosis of v2 (Why v2 Was 5.5/10)

1. **Analyzer vs. Renderer mismatch**: `rav.py` measured real metrics (cuts, CIELAB colors, loudness, pauses), but `render_styled_video.py` ignored most of them and drew static PIL rectangles with hardcoded `NotoSans` fonts and sine-wave beeps.
2. **Missing dimensions**: Zero measurement of motion smoothness, camera movement, easing curves, color grading/temperature/contrast, film grain/vignette, text/caption placement zones, multi-band SFX character (sub-boom vs. whoosh vs. click), or narrative/hook storytelling arcs.
3. **Broken code & schema drift**: `render_styled_video.py` failed with an `IndentationError` on line 212; `cmd_batch` read `bed.lu` instead of `bed_lu_under_voice`; `cmd_compile_skill` read `pace` instead of `pacing` on single-video runs; `progress_ring` and `lower_third` were advertised but unimplemented.
4. **Offline/cross-platform fragility**: Hardcoded Linux font paths (`/usr/share/fonts/truetype/noto/...`), hard dependency on `ffprobe` and `cv2`/`scipy`/`soundfile`, and `word_pop` captions that didn't align to real speech timing.

---

## 2. Planned Improvements & What Each Improvement Affects

| # | Improvement | Target Component | Direct Effect on Final Cloned Video |
|---|---|---|---|
| **1** | **Optical-Grid Motion & Smoothness Forensic Analyzer** (frame-to-frame block displacement, motion energy, jerk/acceleration smoothness index, camera-motion classifier, 7-frame @ 0.067s micro-motion edit strips) | `tools/style_cloner/forensic_engine.py` + `agents/forensic-analyzer` | **Smoothness, Camera Motion & Easing**: Replaces blind 0.15s gaps with 2-frame precision so the compiler selects the exact easing curve (`spring`, `expoOut`, `backOut`, `cubicOut`, `snap`), punch-in cadence, and Ken Burns drift speed. |
| **2** | **Color Grading, Lighting & Texture Forensics** (separate overall vs. flat-graphic vs. footage vs. accent CIELAB palettes, contrast ratio `p95-p5`, color temperature, saturation profile, film grain noise floor, vignette corner-to-center ratio) | `tools/style_cloner/forensic_engine.py` | **Color Combination & Visual Polish**: Clones not just 3 hex swatches, but dark/light polarity, warm/cool color cast, contrast punch, film grain intensity, vignette strength, and background texture (graph paper, dot grid, dark studio, warm paper) — while protecting talking-head skin tones by default. |
| **3** | **Layout & Typography Zone Detector + Caption Crops** (letterbox check, vertical edge-density heatmap across top/upper/center/chest/lower-third bands, zoomed `caption_crops_*.jpg` sheets) | `tools/style_cloner/forensic_engine.py` | **Typography & Caption Placement**: Measures *where* titles and captions live (in % frame height) and extracts crisp readable crops so the AI matches font personality, tracking, case, weight, glow/stroke, and safe zones. |
| **4** | **3-Band Spectral SFX & Adaptive Music-Bed Analyzer** (sub `<180Hz` booms/thumps, mid `180–2500Hz` whooshes/impacts, high `>2500Hz` clicks/pops/shimmers at cuts vs. pause baseline; adaptive block sizing for 15–60s clips; waveform VAD fallback when Whisper is absent) | `tools/style_cloner/forensic_engine.py` | **SFX, Music Balance & Short-Form Support**: Works on Shorts/Reels (<60s) as well as long-form YouTube videos; identifies *what kind* of SFX a creator uses (dry clicks vs. sub booms vs. air whooshes) and exact music-under-voice ducking depth. |
| **5** | **Storytelling & Retention Architecture Sub-Agent** (hook-vs-body-vs-outro pacing analysis, 0–3s & 3–15s pattern interrupts, open-loop / proof / tension / payoff beat mapping, `IF script beat -> SHOW visual` grammar) | `agents/narrative-architect/SKILL.md` | **Storytelling & Retention**: Turns raw scripts into creator-authentic beat sheets with matched cut acceleration, hook cadence, re-hook triggers, and visual-metaphor density instead of uniform mechanical cuts. |
| **6** | **Broadcast-Grade HTML5/CSS/Canvas Pure-Function-of-`t` Composition Engine** (`window.renderOut(t)`, `window.READY`, `window.VH_SCENES`, `window.VH_DESIGN` — 100% compatible with `shared/editor-contract.md` & VideoHub) | `tools/style_cloner/compose_engine.py` + `runtime/stage.html` + `runtime/engine.js` + `agents/visual-compiler` | **Motion Graphics, Typography, Transitions & Dual Aspect (16:9 + 9:16)**: Replaces crude PIL boxes with crisp vector HTML5 Canvas + bundled OFL web fonts (Plus Jakarta Sans, Barlow Condensed, Kaushan Script, Caveat Brush, Patrick Hand), 12 rich skinnable scene types, 8 transitions (`cut`, `whip_left/right`, `zoom_punch`, `flash_white`, `fade_black`, `cross_dissolve`, `wipe_left`), 8 physics/easing curves, film grain/glow/vignette, and interactive live browser preview. |
| **7** | **Word-Level Synced Caption Engine (5 Creator Archetypes)** (`word_pop_bounce`, `karaoke_highlight`, `hormozi_stacked`, `editorial_pill`, `neon_accent_script`) | `tools/style_cloner/runtime/engine.js` | **Captions Style**: Syncs every word to real Whisper word timestamps (or syllable-weighted fallback), supports inline accent words (like Graphite's glowing red script), multi-line wrapping, safe-zone clamping, and spring pop-in animation. |
| **8** | **Real SFX Library + Sidechain Ducking + Two-Pass EBU R128 Audio Engine** | `tools/style_cloner/audio_engine.py` + `agents/audio-cloner` | **SFX & Audio Mix**: Auto-indexes real `.wav`/`.mp3` SFX already in `The styles/**/sfx/` and `assets/Sfx/` with round-robin variation (no robotic repeats), upgrades fallback synthesis to multi-layer stereo design, ducks music smoothly under voice to exact `bed_lu_under_voice`, executes punch-word music `drops`, and masters to exact target LUFS/dBTP via two-pass `loudnorm`. |
| **9** | **Unified v3 Schema (`style-dna.json`) + Bug-Free Skill Compiler** | `tools/style_cloner/forensic_engine.py` + `cloner.py` | **Reliability & Reuse**: Fixes all v2 crashes/key mismatches, unifies single-video and batch schemas, and compiles any cloned creator into a standalone downloadable `<creator>-video-style.zip` + `SKILL.md` + VideoHub film + live preview. |
| **10** | **18-Metric Closed-Loop Adversarial QA Auditor Sub-Agent** (0–100 Style Fidelity Score across pacing, cuts, hook delta, motion smoothness, color $\Delta E$, contrast, temperature, loudness, LRA, true peak, music bed, 3-band SFX, graphic share, plus visual side-by-side audit) | `agents/style-clone-auditor/SKILL.md` + `forensic_engine.py compare` | **Zero-Drift Verification**: Catches visual, pacing, audio, typography, and copyright flaws automatically before delivery, forcing targeted fixes until the rebuild clears the fidelity threshold. |

---

## 3. Proposed Multi-Agent Workflow Integration

Fits directly into the existing `Video-Editing-Agent-` disk-based handoff contract (`STATE.md` + `shared/handoff-contract.md`):

```
User Reference Video(s) (1–10) + New Script / Assets
        │
        ▼
[1] agents/forensic-analyzer   ──► style/style-dna.json + evidence.md + 4-tier sheets
        │
        ▼
[2] agents/narrative-architect ──► script/story-blueprint.md + script/storyboard.json
        │
        ▼
[3] agents/visual-compiler     ──► render/film/ (VideoHub-ready stage.html + engine.js + design.js)
        │
        ▼
[4] agents/audio-cloner        ──► audio/mix.wav + audio/mix-report.md (real SFX + ducking + LUFS)
        │
        ▼
[5] agents/style-clone-auditor ──► notes/clone-audit.md + compare.json (18 metrics, 0–100 score)
        │                          └─ If score < 85 or critical GAP → loop back & fix!
        ▼
Downloadable Creator Skill ZIP + Live Browser Preview + Rendered MP4 (only on user approval)
```
