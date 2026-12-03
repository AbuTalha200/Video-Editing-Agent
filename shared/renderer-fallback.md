# Renderer Fallback Order

Three renderers exist in this repo. Use them **in this order**.

## 1. Remotion engine (default)

`engine/` — TypeScript + Remotion + Three.js. This is the default for every new
film and for anything the Builder assembles.

```bash
cd engine
npm run build-props -- <draft.json> --out public/api/film.json
npm run render -- --spec public/api/film.json --out ../projects/<slug>/render/output/final.mp4
```

Pros: typed `FilmSpec`, real 3D, deterministic frames, frame-exact stills, local
fonts, works offline, writes a `*.render.json` receipt.

## 2. VideoHub (Windows-only host)

If VideoHub and the `videohub` MCP server are available, you may still open a film
in it for live notes and partial re-render. VideoHub plays pages that follow
`shared/editor-contract.md` (`window.renderOut(t)`).

Rule: VideoHub is for **preview and notes**. The authoritative output for delivery
is still the Remotion render, unless the user explicitly asks for a VideoHub render.

## 3. HyperFrames style skills (legacy, per-style)

Packs under `The styles/` ship their own HyperFrames projects
(`npx hyperframes render`). They remain valid and unchanged.

Use them only when:

- the user names a specific style pack and asks for its native pipeline, **or**
- the effect genuinely cannot be expressed in the engine yet.

Do not start a new film on this path. Do not fork a new renderer for a new style —
extend `engine/src/schema.ts` instead (see `shared/engine-contract.md` §5).

## 4. Raw ffmpeg (last resort)

If all of the above are unavailable, build scenes as self-contained HTML following
`shared/editor-contract.md` and render with `tools/render_frames.js` + ffmpeg.

```bash
node tools/render_frames.js --html scene.html --fps 30 --dur 10 --out frames/
ffmpeg -y -framerate 30 -i frames/%06d.png -c:v libx264 -pix_fmt yuv420p scene.mp4
```

## Rules that apply to all four

- Keep frames pure functions of `t`.
- Never claim a render succeeded without checking the exit code and the output file.
- Report which renderer was used and the output path.
- Write output under `projects/<slug>/render/output/`.
