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
