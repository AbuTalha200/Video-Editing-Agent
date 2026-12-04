# Tools

## earshot_bridge.py
Wrapper for Earshot (code-rendered SFX). Stdlib-only; shells out to the
`earshot` CLI when installed, raises a clear install hint when not.

```bash
pip install "earshot @ git+https://github.com/Leonxlnx/earshot"
python3 tools/earshot_bridge.py doctor
python3 tools/earshot_bridge.py make "a soft whoosh" -o sfx/whoosh.wav
```

**It is wired into the audio pipeline, not just documented.** `tools/style_cloner/audio_engine.py`
tries Earshot first for every storyboard SFX cue (`type: whoosh | boom | pop | chime | riser | …`), maps
the type to plain words (`EARSHOT_WORDS`), caches each rendered sound per `(type, seed)`, and falls through
to the real SFX library and then to the procedural synth only if Earshot is missing or a render fails.
The mix report's cue sheet shows which source each cue took (`earshot:…` / a library path /
`procedural_studio_synth:…`). Disable with `--no-earshot`.

See `agents/earshot/README.md`. Without Earshot installed, `agents/sfx-mixer`
falls back to RealSFX / user library / built-in synth.

## cut_engine.py
The scissors. `cleaned-timeline.json` used to be written and never read; this consumes it and makes a real
cut. Stdlib only; needs `ffmpeg` (and `ffprobe` if present — it falls back to parsing `ffmpeg -i`).

```bash
# analyse: silence, filler words, repeats -> a plan with evidence
python3 tools/cut_engine.py detect talk.mp4 --transcript script/transcript.json \
    --out script/cleaned-timeline.json

# execute: trim + concat in one re-encoded ffmpeg pass, with a report
python3 tools/cut_engine.py cut talk.mp4 --plan script/cleaned-timeline.json \
    --out script/cut.mp4 --report script/cut-report.md

# or hand the plan to the engine so the cut renders inside the film
python3 tools/cut_engine.py to-film --plan script/cleaned-timeline.json \
    --src media/talk.mp4 --out film.draft.json
```

- Silence: `-35 dB` for `0.6 s` by default; `0.09 s` handles either side so joins breathe.
- Fillers: "um/uh/er" always; "like/sort of/basically" only when isolated by pauses, so meaning is kept.
- Repeats: stutters keep the first take; a repeated 3-word run is dropped once.
- `--dry-run` prints the ffmpeg filter graph without encoding; every run reports drift vs the plan.
- Verified: 7.00 s source with two 1.2 s silences → 4.97 s cut, drift +0.01 s, 0 silences left.

## transition_lib.py
The transition vocabulary, offline. Reads the vendored motion-pack catalog (MIT): **50 named
transitions** with beat-timed defaults, paired SFX and when-to-use / when-to-avoid advice, plus all
**58 ffmpeg xfade modes**. No deps, no network.

```bash
python3 tools/transition_lib.py list                  # all 50, with free-time + beats
python3 tools/transition_lib.py show whip             # timing, params, SFX, advice, xfade mapping
python3 tools/transition_lib.py search "beat drop"    # by tag / reason / text
python3 tools/transition_lib.py pick 128              # what lands on whole frames at 128 BPM
python3 tools/transition_lib.py xfade circleopen --duration 0.5 --offset 2.25
```

The last one prints a ready filter: `[0:v][1:v]xfade=transition=circleopen:duration=0.5000:offset=2.2500[v]`.
Verified by rendering circleopen / hblur / pixelize through ffmpeg — each produced a 5.5 s clip with a
visible mid-transition frame. The engine's own 9 transitions stay where they are; this is the vocabulary
the Motion Designer picks from and the ffmpeg recipes for the footage path.

## render_frames.js
Frame-exact fallback renderer for when VideoHub is unavailable.

```bash
node tools/render_frames.js --html path/to/index.html --fps 30 --dur 10 --out frames/
```

Requires `puppeteer-core` (with Edge/Chrome) or `playwright`:
```bash
npm i puppeteer-core
# or
npm i playwright && npx playwright install chromium
```

Then:
```bash
ffmpeg -y -framerate 30 -i frames/%06d.png -c:v libx264 -pix_fmt yuv420p film.mp4
ffmpeg -y -i film.mp4 -i audio/mix.wav -c:v copy -c:a aac -b:a 192k -shortest final.mp4
```
