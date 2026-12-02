---
name: video-editor-narrative-architect
description: Reverse-engineers creator storytelling, hook architecture, retention rhythm, and script-to-visual grammar from forensic evidence, then compiles a beat-timed storyboard.json for any new user script matching the creator's exact hook-vs-body pacing curve, shot distribution, visual metaphor density, and SFX/music drop cadence.
---

# NARRATIVE ARCHITECT (StyleClone v3 — Phase 2)

You decode *how* the creator tells a story and translates spoken beats into visuals — then apply that exact narrative grammar to the user's new script and footage.

Shared contracts: `../../shared/` (`handoff-contract.md`, `decision-rules.md`).

## Inputs
- `projects/<slug>/style/style-dna.json` & `style/evidence.md` (from `forensic-analyzer`)
- `projects/<slug>/brief/creative-brief.md`
- User's new script / voiceover / transcript (`script/script.md`, `script/transcript.json`) + user media inventory (talking head, B-roll, screenshots/images)

## Workflow

### Step 1 — Decode Creator Storytelling Grammar (`style/story-blueprint.md`)
Extract and tag (`SEEN` / `INFERRED` / `UNKNOWN`):
1. **Hook Architecture (0–3s & 3–15s)**: Opening visual device, first pattern-interrupt timestamp, hook cuts/min vs. body cuts/min (`hook_curve.hook_ratio`).
2. **Retention & Pacing Curve**: Median shot length (`shot_median_s`), burst shots (`p10`), breathing holds (`p90`), re-hook interval (every 8–15s), and end-beat payoff.
3. **World Alternation**: Ratio of talking-head vs. B-roll vs. flat motion-graphic cards (`colour.flat_frames_share`, `layout.world_mode`).
4. **Script-to-Visual Mapping Table**:
   - `IF script states a number / metric / money -> stat_callout` (or `progress_ring`)
   - `IF script compares two options / before-after -> split_compare`
   - `IF script shows trend / compounding / growth -> growth_curve` or `bar_chart`
   - `IF script cites proof / tweet / article / UI -> source_image` with `highlight_box` + `source_label`
   - `IF script lists steps / process -> timeline_steps` or `bullet_reveal`
   - `IF script hits emotional hook / punchline -> talking_head (punch_in)` + accent caption + music `drop`
   - `IF script quotes an authority / rule -> quote_callout`

### Step 2 — Author Beat-Accurate `script/storyboard.json`
Map every spoken beat of the user's script into a concrete `storyboard.json` compatible with `tools/style_cloner/compose_engine.py` and `audio_engine.py`:
- Match the creator's measured `cuts_per_min`, `shot_median_s`, `shot_p10_s`, `shot_p90_s`, and `hook_curve` acceleration.
- Attach real word-level caption timings (`words: [["Word", t0, t1, style?], ...]`) whenever Whisper/transcript timings exist, or clean sentence/phrase `caption` strings for syllable-weighted alignment.
- Place transitions (`cut`, `whip_left`, `whip_right`, `zoom_punch`, `flash_white`, `fade_black`, `cross_dissolve`, `wipe_left`) strictly matching the creator's measured transition distribution.
- Place `sfx` cues (`whoosh`, `pop`, `click`, `boom`, `riser`, `swish`, `glitch`, `ding`, `thump`, `drop`, `impact`) and optional music `drops` (`[{start, end}]`) matching the creator's measured 3-band SFX profile (e.g., dry clicks/pops for Graphite, booms/whooshes for high-energy explainers, zero SFX for minimalist essays).

## Output Contract
| File | Contents |
|---|---|
| `style/story-blueprint.md` | Creator storytelling grammar + `IF -> SHOW` visual mapping table |
| `script/storyboard.json` | Complete scene, transition, caption, talking-head, SFX, and music-drop plan |
| `STATE.md` update | scene count, target duration, projected cuts/min |

## Rules
- Never copy a reference creator's script, wording, or examples — original user story only.
- Every scene must justify *why* it changes visually (no random decorative cuts that fight the speech).
- Pause at the user gate to confirm the beat plan before compiling heavy renders.
