# Install

## 1. Copy the agents into Antigravity's skills folder

Antigravity uses markdown skill files. Create a `video-editor-agent` folder in your skills directory and copy the agents and shared contracts into it.

**Windows (PowerShell), run inside `E:\Video Editor Agent`:**
```powershell
$s = "$HOME\.antigravity\skills\video-editor-agent"
New-Item -ItemType Directory -Force $s | Out-Null
Copy-Item -Recurse -Force .\agents $s
Copy-Item -Recurse -Force .\shared $s
```

If your Antigravity build uses a different skills root, point `$s` at it.

**Mac / Linux:**
```bash
mkdir -p ~/.antigravity/skills/video-editor-agent
cp -R agents shared ~/.antigravity/skills/video-editor-agent/
```

## 2. Install the render engine (TypeScript + Remotion + Three.js)

```bash
cd engine
npm install          # offline-safe: no CDN/browser downloads required
npm run typecheck    # expect 0 errors
```

The engine bundles its own Chromium (`@sparticuz/chromium`) and ffmpeg
(`@ffmpeg-installer/ffmpeg`), so you do **not** need root, a system browser
install, or a network connection at render time.

Smoke test:
```bash
npm run render -- --spec public/api/film.json --still 60 --out out/check.png
```

## 3. Install the tools

Required:
- Node.js 22+
- ffmpeg + ffprobe (optional if you use `engine/`, which bundles its own)
- Python 3.8+
- whisper-cli + model (captions and speech timing; optional)
- Edge or Chrome (only needed for the legacy HyperFrames/VideoHub path)
- VideoHub with MCP server `videohub` (Windows 10/11; optional fallback via ffmpeg)

Windows one-liners:
```powershell
winget install -e --id OpenJS.NodeJS.LTS
winget install -e --id Gyan.FFmpeg
winget install -e --id Python.Python.3.12
```

### 3b. Earshot, RealSFX, Reanimate, Moodreel (vendored skills in `agents/`)

Earshot, RealSFX and Reanimate are optional — the repo works without them (SFX
falls back to the built-in synth + your library; motion is designed from
scratch). **Moodreel is strongly recommended**: it powers the mandatory Phase 0c
reference gate and the Style Agent's measurement.

**Earshot** (`agents/earshot`) — code-rendered SFX from words, no library needed.
Python 3.10+, CPU-only. Install from GitHub (the PyPI name is taken):
```bash
pip install "earshot @ git+https://github.com/Leonxlnx/earshot"
pip install "earshot[listen,mcp] @ git+https://github.com/Leonxlnx/earshot"  # optional: listening + MCP
earshot doctor
python3 tools/earshot_bridge.py doctor
```

**RealSFX** (`agents/real-sfx`) — real recorded SFX from your own library.
Python 3.9+ + ffmpeg/ffprobe (already required above):
```bash
cd agents/real-sfx
python scripts/setup.py check            # what is missing?
python scripts/setup.py init --uisfx     # 78 CC0 UI cues, no library needed yet
python scripts/setup.py init --library main="D:/Sounds/SFX" --index
```

**Reanimate** (`agents/reanimate`) — copy any animation from any video/website
as code. Needs [Bun](https://bun.sh) (first run downloads Chromium + ffmpeg, ~250 MB):
```bash
bash agents/reanimate/scripts/setup.sh   # prints "ready"
```

**Moodreel** (`agents/moodreel`) — measures references and distills styles into
code kits; powers the mandatory reference-research gate. Python 3.11+, ffmpeg,
and (for rendering only) Node 20+:
```bash
pip install numpy scipy opencv-python-headless pillow
python3 agents/moodreel/run.py styles                # lists 59 built-in styles
npm ci                                              # optional: only to render MP4s
```
No network is needed at runtime; it renders pages in local Chrome/Puppeteer.

## 3c. A note on the reference-first rule

Every **motion-graphics or restyle** project runs **Phase 0c — Reference research** before any style or
creative-direction work. A plain **cut** job (just tighten footage) skips it — the job type is set in Phase 0
and recorded in `STATE.md` (`shared/job-types.md`). The agent
hunts the web, watches motion, and measures with Moodreel; the results go to `references/RESEARCH.md` with a
`ready` / `blocked` verdict, and the Orchestrator will not advance on `blocked`. The only skip is an explicit
"no references, just build it", which is recorded in `STATE.md → Decisions`. Contract:
`shared/reference-research.md`.

## 4. Check

Start a new Antigravity session and say:
> director, check my tools

## 5. Use

Say what you want in simple words:
- "make a 40 second video about how tides work"
- "edit this video and cut the dead space: <path>"
- "reverse engineer this video: <path or link>"

## Where things end up

- Projects: `projects/<slug>/` with `STATE.md` and per-agent folders.
- Style skills made by the Style Agent: saved into your skills folder.
- Films: VideoHub films folder (`hub_workspace` tells you where), or `projects/<slug>/render/output` for the ffmpeg fallback.
- Music and SFX: you point the agents at your folders when asked.
