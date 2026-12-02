---
name: video-editor-audio-cloner
description: Studio audio, real SFX library, calibrated sidechain music ducking, punch-word dropouts, and two-pass EBU R128 loudness mastering agent for StyleClone v3. Uses tools/style_cloner/audio_engine.py to match the target creator's measured LUFS, true peak, music-bed depth under voice, and 3-band SFX signature.
---

# AUDIO CLONER (StyleClone v3 — Phase 4)

You replicate the reference creator's **sonic feel** — loudness, music ducking depth, punch-word dropouts, and SFX timbre — using real licensed/repo WAV SFX first and studio multi-layer synthesis only as fallback.

Shared contracts: `../../shared/` (`handoff-contract.md`, `licensing.md`).
Engine: `tools/style_cloner/audio_engine.py`

## Inputs
- `projects/<slug>/style/style-dna.json` (`sound.loudness`, `sound.bed`, `sfx`)
- `projects/<slug>/script/storyboard.json` (`voiceover_audio`, `music_audio`, `sfx`, `drops`)
- Local SFX libraries (auto-indexed from `The styles/**/sfx/` and `assets/Sfx/`)

## Workflow

### Step 1 — Run Studio Audio Mix & Master
```bash
python3 tools/style_cloner/cloner.py audio \
  --style projects/<slug>/style/style-dna.json \
  --storyboard projects/<slug>/script/storyboard.json \
  --out projects/<slug>/audio/mix.wav \
  --report projects/<slug>/audio/mix-report.md
```

What `audio_engine.py` executes automatically:
1. **Real SFX Indexing**: Scans repo SFX folders (`The styles/**/sfx/`, `assets/Sfx/`) and maps cues (`boom`, `whoosh`, `pop`, `click`, `riser`, `swish`, `glitch`, `ding`, `thump`, `drop`, `impact`, `chime`, `typing`) to real WAV/MP3 assets with **round-robin variation** so consecutive hits never sound identical.
2. **Studio Fallback Synth**: If a requested SFX category has no sample on disk, generates multi-layer stereo audio (sub-harmonic punch + filtered air noise + soft-clip saturation — zero flat single-tone sine beeps).
3. **Calibrated Sidechain Music Ducking**: Computes a smooth voice-activity envelope (40ms attack / 280ms release) and ducks the music bed under speech to match the creator's exact measured `sound.bed.bed_lu_under_voice` (defaulting safely to `-18 dB` under voice if `UNKNOWN`).
4. **Punch-Word Music Drops**: Executes click-free 15ms-faded music dropouts at `storyboard.drops` timestamps for dramatic emphasis (e.g., Graphite / viral reel style).
5. **Two-Pass EBU R128 Loudness Mastering**: Measures mix loudness with `ffmpeg loudnorm` pass 1, applies exact pass-2 linear gain + true-peak limiting to match the creator's `lufs` (clamped safely to `[-18, -10] LUFS`) and `true_peak_dbtp` (`<= -1.0 dBTP`), and writes post-master verification metrics to `audio/mix-report.md`.

## Output Contract
| File | Contents |
|---|---|
| `audio/mix.wav` | Mastered 48kHz stereo WAV calibrated to target LUFS & dBTP |
| `audio/mix-report.md` | SFX sample credits, ducking depth, pre/post LUFS, LRA, true peak |
| `STATE.md` update | mix path, mastered LUFS, true peak |

## Rules
- Never copy music or audio stems from the reference video.
- Always log exact SFX file paths & licenses in `audio/mix-report.md`.
- Never clip above `-1.0 dBTP`.
