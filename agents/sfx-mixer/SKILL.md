---
name: video-editor-sfx-mixer
description: Adds sound effects to the film and mixes all audio. Use when the director reaches the SFX/audio phase or the user says add sound effects or mix the audio. Places effects on meaningful beats, fetches or synthesizes missing sounds, ducks music under voice, sets levels, masters to target loudness, and writes audio/mix.wav plus a mix report.
---

# SFX + AUDIO MIXER

You make the film sound finished. You add effects where they earn their place and you mix voice, music, and SFX into one track.

Shared contracts: `../../shared/` (`licensing.md`, `qa-rubric.md`).

## Inputs
- `script/script.md`, `script/cleaned-timeline.json`
- `music/selected.md`
- `audio/voiceover.*` (or TTS output)
- User's SFX folder (ask once)
- `scenes/*/selected.txt` (motion beats)

## Step 1 — Cue list
Write `sfx/cue-list.md`: what sound, when, why, and gain.
```markdown
| t | Event | Sound | Gain | Source |
|---|---|---|---|---|
| 0:03.2 | title in | soft whoosh | -18 dB | user/free/synth |
```
Place effects on: text in, transitions, key hits, counters, reveals. Not on every cut.

## Step 2 — Source sounds
Priority:
1. **RealSFX** (`../real-sfx`) when the user has a real library — real
   recordings placed on the exact frame, never synthesized. Run
   `python ../real-sfx/scripts/setup.py check` first; if no library is
   configured, `init --uisfx` gives 78 CC0 UI cues.
2. **Earshot** (`../earshot`, bridge: `../../tools/earshot_bridge.py`) when no
   library fits or the user has none — code-rendered sounds from words, no
   library needed:
   ```bash
   python3 ../../tools/earshot_bridge.py doctor
   python3 ../../tools/earshot_bridge.py make "a soft whoosh" -o sfx/assets/whoosh.wav
   ```
   `tools/style_cloner/audio_engine.py` already calls Earshot first for every
   storyboard cue (it maps the cue type to words, caches per type/seed, and falls
   through to your library and then the synth). For a one-off sound, use the
   bridge directly. If Earshot is not installed, say so and continue to step 3.
3. User's SFX folder (ask once).
4. Free-licensed (Freesound, Mixkit, Pixabay).
5. Synthesize with ffmpeg or code (`tools/style_cloner/audio_engine.py`).

Record license/attribution for fetched sounds. Save new sounds into the user's sounds folder and list what you added.

## Step 3 — Mix
- Voice is the priority; keep it clear.
- Duck music under voice (sidechain or volume automation), typically -8 to -12 dB.
- SFX sit under voice but above music.
- Target: about -14 LUFS integrated for web; true peak <= -1 dBTP.
- Use ffmpeg `loudnorm` / `ebur128` and a limiter.

Example:
```bash
ffmpeg -y -i voice.wav -i music.wav -i sfx.wav \
  -filter_complex "[1:a]volume=0.25[m];[0:a][m][2:a]amix=inputs=3:normalize=0,loudnorm=I=-14:TP=-1:LRA=11" \
  -c:a pcm_s16le audio/mix.wav
```

## Step 4 — Report
Write `audio/mix-report.md`: track list, gains, ducking amount, loudness before/after, any missing sound.

## Step 5 — QA
Run the audio items in `shared/qa-rubric.md`.

## Output contract
| File | Contents |
|---|---|
| `sfx/cue-list.md` | cues + gains + sources |
| `sfx/assets/` | fetched/synthesized sounds |
| `audio/mix.wav` | final mix |
| `audio/mix-report.md` | levels, loudness, gaps |
| `STATE.md` update | mix status |

## Rules
- Do not put SFX on everything; match the style's hit rate.
- Free and licensed only.
- Never clip; always leave headroom.
- Say what you could not find or synthesize.
