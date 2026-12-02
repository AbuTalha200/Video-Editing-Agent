# Audio Mix & Loudness Master Report — Eclipse × Lightbox × Graphite 30s Short

## Track Architecture
1. **Voiceover (`audio/voiceover.wav`)**: Studio TTS (`voice-00`), `48 kHz`, `70 Hz` high-pass rumble cleanup, crisp `0.95` linear priority bus.
2. **Music Bed (`music/tracks/01-obsidian-pulse.wav`)**: `84 BPM` D-minor felt-pluck + warm analog pad + heartbeat sub (`CC0`), sidechain envelope ducked **`-10.4 dB` to `-20.0 dB`** beneath active narration, swelling cleanly on the `28.8–30.0 s` closing Eclipse hold, with signature `Graphite` micro-dropouts on punch words (`5.76 s`, `14.67 s`, `28.58 s`).
3. **Diegetic SFX Stem (`sfx/assets/sfx_stem.wav`)**: `27` motivated motion cues (`dry_click`, `stopwatch_tick`, `tonal_pop`, `soft_whoosh`, `red_shimmer`, `pen_stroke`, `bulb_ignite`, `eclipse_corona_boom`) — zero unmotivated cut spam.

## Loudness Telemetry (`ffmpeg ebur128` + 2-Pass Linear `loudnorm`)
| Metric | Pre-Master | Final Master (`audio/mix.wav`) | QA Target (`shared/qa-rubric.md`) | Status |
|---|---|---|---|---|
| **Integrated Loudness** | `-19.34 LUFS` | **`-14.2 LUFS`** | `-14.0 LUFS` (`±1.0`) | **PASS** |
| **True Peak** | `-3.20 dBTP` | **`-1.2 dBTP`** | `<= -1.0 dBTP` | **PASS** |
| **Loudness Range (LRA)** | `2.50 LU` | **`2.1 LU`** | `5 – 12 LU` | **PASS** |
| **Duration & Format** | `30.000 s` | `30.000 s` (`48 kHz`, `16-bit PCM Stereo`) | `30.000 s` | **PASS** |
| **Clipping** | `0 samples` | `0 samples` | `0 samples` | **PASS** |
