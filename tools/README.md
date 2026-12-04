# Tools — the agent's hands

One agent (`../SKILL.md`) calls all of these itself. No sub-agents.

## cut_engine.py
The scissors. Detects silence, filler words and repeats, then **renders a real cut** —
a watchable `cut.mp4`, not a plan. Stdlib only; needs `ffmpeg` (and `ffprobe` if
present — it falls back to parsing `ffmpeg -i`).

```bash
# analyse: silence, fillers, repeats -> a plan with evidence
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
The agent uses this while writing each scene's transition plan (Phase 3).

## agent-reach (vendored from GitHub)
Internet references while designing scenes — [Panniantong/Agent-Reach](https://github.com/Panniantong/Agent-Reach),
MIT, v1.6.1. One read-only CLI for web search, YouTube (info/subtitles/transcripts), GitHub,
Reddit, Bilibili, XiaoHongShu and more; prints JSON.

```bash
pip install ./tools/agent-reach
agent-reach setup                          # installs/tests channel tools
agent-reach channels                       # actions + params per channel
agent-reach web search "3D clock behind talking head motion design" --limit 5
agent-reach youtube search "talking head 3D object shadow" --limit 5
agent-reach read <url>                     # picks the channel from the link
agent-reach doctor --text                  # status
```

The agent pulls 2–3 references per scene **before** writing the breakout, saves
links/notes/frames into `scenes/scene-NN/refs/`, and tags findings observed /
derived / inferred. Read-only red lines: never post/comment/like; never log in for
the user or ask for credentials — login channels are opened by the user
(`agent-reach login <channel>`) or skipped with public results. Full upstream
docs: `agent-reach/README.md`, `agent-reach/docs/README_en.md`,
`agent-reach/agent_reach/skill/SKILL_en.md`.

## style_cloner/
The 12-dimension reverse study behind the style gate's Route B: cuts, pacing,
color (CIELAB), grading, layout/caption zones, speech rhythm, loudness, SFX
signature — plus visual inspection sheets, an audio master, and `compile-skill`
which packages a reusable `The styles/<slug>/skill.md` (style-only: no reference
footage, voice or music copied). Zero mandatory pip deps; ffmpeg only.

```bash
python3 tools/style_cloner/cloner.py doctor
python3 tools/style_cloner/cloner.py measure ref.mp4 --out style/run --name "Creator"
python3 tools/style_cloner/cloner.py compile-skill style/run --creator "Creator" --out "The styles/creator/"
python3 tools/style_cloner/cloner.py compare style/run final.mp4 --out audit/   # 18-metric fidelity
```

See `style_cloner/README.md` and `../docs/reverse-engineering.md`.

## moodreel/ (vendored)
Style measurement + distillation, 59 built-in styles. Used by the style gate
(reverse study, color references) and as motion vocabulary for scene plans.

```bash
pip install numpy scipy opencv-python-headless pillow
python3 tools/moodreel/run.py styles
python3 tools/moodreel/run.py measure <project>
```

## earshot_bridge.py + earshot/ (vendored)
Wrapper for Earshot (code-rendered SFX from words). Stdlib-only; shells out to the
`earshot` CLI when installed, raises a clear install hint when not.

```bash
pip install "earshot @ git+https://github.com/Leonxlnx/earshot"
python3 tools/earshot_bridge.py doctor
python3 tools/earshot_bridge.py make "a soft whoosh" -o sfx/whoosh.wav
```

`tools/style_cloner/audio_engine.py` tries Earshot first for every SFX cue, then
the real library, then the procedural synth. Without Earshot installed, the agent
falls back to RealSFX / your library / the built-in synth. See `earshot/README.md`.

## real-sfx/ (vendored)
Real recorded SFX from your own library, placed on the exact frame.

```bash
cd tools/real-sfx
python scripts/setup.py check
python scripts/setup.py init --uisfx                      # 78 CC0 UI cues
python scripts/setup.py init --library main="D:/Sounds/SFX" --index
```

## reanimate/ (vendored)
Copy any animation from any video/website as code — used when the user says
"like this / copy this animation". The agent ports the proven motion spec into a
Remotion `FilmSpec` shot; the final render still goes through `engine/`.
Needs Bun: `bash tools/reanimate/scripts/setup.sh`.

## motion-pack/ (vendored)
The transition catalog source (MIT): 50 transitions + 58 xfade modes, read by
`transition_lib.py`. Plain ES modules in `transitions/lib/` for DOM/WebGL/three.js.

## render_frames.js
Frame-exact fallback renderer (HyperFrames path) for when the engine and VideoHub
are unavailable.

```bash
node tools/render_frames.js --html path/to/index.html --fps 30 --dur 10 --out frames/
ffmpeg -y -framerate 30 -i frames/%06d.png -c:v libx264 -pix_fmt yuv420p film.mp4
```

Requires `puppeteer-core` (with Edge/Chrome) or `playwright`.
