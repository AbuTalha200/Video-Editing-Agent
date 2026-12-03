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
