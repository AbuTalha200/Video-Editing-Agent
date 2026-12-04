# Install

One agent, one skill folder: this repo. `SKILL.md` at the root is the whole agent;
`tools/` and `engine/` are its hands and render core.

## 1. Put the agent where your skills live

Point Antigravity (or your agent) at this folder, or copy it into your skills
directory:

**Mac / Linux:**
```bash
mkdir -p ~/.antigravity/skills/video-editor
cp -R SKILL.md tools engine docs "The styles" ~/.antigravity/skills/video-editor/
```

**Windows (PowerShell), run inside the repo:**
```powershell
$s = "$HOME\.antigravity\skills\video-editor"
New-Item -ItemType Directory -Force $s | Out-Null
Copy-Item -Recurse -Force .\SKILL.md, .\tools, .\engine, .\docs, ".\The styles" $s
```

Keeping the repo itself as the skill folder works too — `projects/` then lives
next to the agent, which is the simplest setup.

> Only the root `SKILL.md` is the workflow agent. Any `SKILL.md` files under
> `tools/` are upstream tool manuals vendored with Earshot/RealSFX/Moodreel/
> Reanimate/Agent-Reach — they are not extra editing agents. If your skill loader
> auto-discovers nested skills and you want strictly one entry, point it at the
> root `SKILL.md` only.

## 2. Render engine (TypeScript + Remotion + Three.js)

```bash
cd engine
npm install          # offline-safe: no CDN/browser downloads required
npm run typecheck    # expect 0 errors
```

The engine bundles its own Chromium (`@sparticuz/chromium`) and ffmpeg
(`@ffmpeg-installer/ffmpeg`) — no root, no system browser, no network at render time.

Smoke test:
```bash
npm run render -- --spec public/api/film.json --still 60 --out out/check.png
```

## 3. Core tools

Required:
- Node.js 22+
- Python 3.10+
- ffmpeg + ffprobe (the engine bundles its own; system ffmpeg is used by the cut/mix tools)
- whisper-cli + model (optional — transcript, word timings, captions)

Windows one-liners:
```powershell
winget install -e --id OpenJS.NodeJS.LTS
winget install -e --id Gyan.FFmpeg
winget install -e --id Python.Python.3.12
```

### 3a. agent-reach — internet references while designing scenes

Vendored at `tools/agent-reach/` (from [Panniantong/Agent-Reach](https://github.com/Panniantong/Agent-Reach), MIT).
The agent uses it in Phase 3 to pull real references (web search, YouTube
subtitles, GitHub, Reddit…) before writing each scene.

```bash
pip install ./tools/agent-reach
agent-reach setup            # installs/tests the channel tools it needs
agent-reach channels         # what each channel can do
agent-reach doctor --text    # status
```

Read-only: it never posts, and it never logs in for you — channels that need a
login are opened by you (`agent-reach login <channel>`), or skipped with public
results. If agent-reach is unavailable, the agent falls back to its own web tools.

### 3b. Optional sound & style tools

**Earshot** (`tools/earshot`) — code-rendered SFX from words, no library needed:
```bash
pip install "earshot @ git+https://github.com/Leonxlnx/earshot"
python3 tools/earshot_bridge.py doctor
```

**RealSFX** (`tools/real-sfx`) — real recorded SFX from your own library:
```bash
cd tools/real-sfx
python scripts/setup.py check
python scripts/setup.py init --uisfx     # 78 CC0 UI cues to start
python scripts/setup.py init --library main="D:/Sounds/SFX" --index
```

**Moodreel** (`tools/moodreel`) — style measurement + 59-style vocabulary
(recommended for reverse-engineering):
```bash
pip install numpy scipy opencv-python-headless pillow
python3 tools/moodreel/run.py styles
```

**Reanimate** (`tools/reanimate`) — copy an animation from a reference as code
(needs [Bun](https://bun.sh)):
```bash
bash tools/reanimate/scripts/setup.sh
```

**Style cloner** (`tools/style_cloner`) — the 12-dimension reverse study behind
Route B of the style gate; zero mandatory pip deps, ffmpeg only:
```bash
python3 tools/style_cloner/cloner.py doctor
```

## 4. Check

Start a session and say:
> video editor, check my tools

## 5. Use

- "edit this video and cut the dead space: <path>"
- "make a 40 second video about how tides work"
- "reverse engineer this video: <path or link>"
- "use the Graphite style" / "make it look like this creator: <link>"

The agent walks you through: cut → style (or 5 font pairings + 5 palettes) →
scene-by-scene breakout with preview images → 5 music picks → explained SFX plan →
live preview → render **only when you say yes**.

## Where things end up

- Projects: `projects/<slug>/` with `STATE.md`, `script/cut.mp4`, scene plans +
  `preview.png` per scene, `film.json`, `render/output/final.mp4`.
- Reverse-engineered styles: `The styles/<slug>/skill.md` + measured tokens,
  references and fonts — reusable on the next video.
- Music and SFX: you point the agent at your folders when asked.
