# Reverse Engineer a Reference

Turn 1–10 finished reference videos into a complete, verified `styleclone/3.0` creator style kit, packaged as a
reusable `The styles/<slug>/skill.md` with its references, tools and files. Evidence-first.

Run by the single video editor agent (`SKILL.md`, style gate Route B).
Engine: `python3 tools/style_cloner/cloner.py`. Optional second opinion: `python3 tools/moodreel/run.py styles`.
Internet study of the creator's public work: `agent-reach youtube search` / `agent-reach read` (read-only).

## Inputs
- 1 reference minimum; 2–10 by the same creator is better.
- Local files or links (`cloner.py get URL --out videos` only if allowed).

## 12 Measured Dimensions (`forensic_engine.py`)
1. **Container & Canvas**: resolution, aspect (`16:9` / `9:16`), fps, VFR, codec, bitrate.
2. **Cuts & Transitions**: hard cuts, soft edits (overlays/pops/jump cuts), flashes, fade-to-black, fade-to-white, dissolves, wipes.
3. **Pacing & Hook Curve**: cuts/min, shot median/p10/p90/max, hook (0–15s & 0–60s) vs. body vs. outro acceleration ratio.
4. **Shot-Interior Motion & Smoothness**: excluding ±2 frames around cuts — motion energy, jerk-based smoothness index (0–100), 8×4 coarse block camera-motion class (`static`, `ken_burns_drift`, `punch_in`, `dynamic_camera`, `kinetic_motion`), recommended easing curve.
5. **Perceptual Color (CIELAB)**: overall, flat-graphic, footage, and saturated accent palettes ($\Delta E$ clustered), dark/light/dual-world polarity token ramp.
6. **Color Grading & Texture**: contrast (`p95 - p5`), color temperature (`warm`/`neutral`/`cool`), saturation profile, film grain floor, vignette ratio (center vs. corner luma).
7. **Layout & Text/Caption Zones**: letterbox/pillarbox detection, flat-graphic share, vertical edge-density heatmap (top / upper / center / chest / lower-third).
8. **Typography** *(visual sheets)*: font family archetype, weight, tracking, case, shadow/glow/stroke, inline accent styles.
9. **Captions** *(visual sheets + crops)*: `caption_crops_*.jpg` zoomed on active text band; archetype (`word_pop_bounce`, `karaoke_highlight`, `hormozi_stacked`, `editorial_pill`, `neon_accent_script`).
10. **Speech & Rhythm**: Whisper word timestamps + WPM + pause median/p90 when `whisper-cli` is installed; automatic waveform Otsu VAD pause/talk-share fallback when offline.
11. **Loudness & Adaptive Music Bed**: EBU R128 `lufs`, `lra`, `true_peak_dbtp`, and adaptive music-bed depth under voice (`bed_lu_under_voice`, working even on 15–60s Shorts/Reels with confidence tags).
12. **3-Band Spectral SFX Signature**: sub (`<180Hz` booms/thumps), mid (`180–2500Hz` whooshes/impacts), and high (`>2500Hz` clicks/pops/shimmers) hit rate at pause-aligned cuts vs. baseline.

## Evidence Tags (Mandatory)
- **SEEN** — directly measured by `forensic_engine.py` or clearly visible on sheets (cite number/timestamp).
- **INFERRED** — reasoned from measured/visible evidence (e.g., font resemblance, easing curve, narrative intent).
- **UNKNOWN** — not knowable from a finished video (project software, exact font file, mix stems).

## 4-Tier Visual Inspection Sheets
1. `sheets/sweep_*.jpg` — macro structure & world alternation.
2. `sheets/edits_*.jpg` — 7-frame micro-motion strips (`0.067s` / 2 frames apart) around edits.
3. `sheets/still_*.jpg` — high-res frames from flat graphics & post-edit beats.
4. `sheets/caption_crops_*.jpg` — zoomed crops on the detected active caption/text band.

## Compile Reusable Style Skill
```bash
python3 tools/style_cloner/cloner.py compile-skill <run_dir> --creator "<Creator Name>" --out <out_dir>
```
Emits `<creator>-video-style.zip` + `<creator>-video-style-SKILL.md` containing `style-dna.json`, `style-bible.md`, bundled OFL `.woff2` fonts, `runtime/stage.html`, `runtime/engine.js`, and all Python/Node scripts — with zero reference footage or audio stems copied (`originality_policy: "style-only"`).

Save the result into the style library as `The styles/<slug>/skill.md` together with its files
(`style-dna.json`, `refs/` stills + links, fonts, evidence notes) so the next video can load it by name.

## Closed-Loop Verification (optional QA)
```bash
python3 tools/style_cloner/cloner.py compare <original_run_dir> <rebuild_mp4> --out <audit_dir>
```
Computes 18 objective checks and a **0–100 Style Fidelity Score** (target ≥ 85, zero `BLOCKER`s).

## Rules
- Never copy footage, voice, music, logos, or scripts from the reference; only measurable style DNA.
- Never present inference as measurement.
- Remind once: study the style, make your own video with your own material.
