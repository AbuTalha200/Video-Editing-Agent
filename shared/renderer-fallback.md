# Renderer Fallback (ffmpeg)

VideoHub is Windows-only. If it is missing or broken, use this fallback so the pipeline still finishes.

## When to use
- VideoHub not installed, MCP server `videohub` unavailable, or the user is on Mac/Linux.
- Say plainly that live preview and partial re-render are unavailable; the fallback renders the whole film.

## Approach
1. Build each scene as a self-contained HTML page that follows `shared/editor-contract.md` (`window.renderOut(t)`).
2. Render frame-exactly with headless Chrome + ffmpeg:
   ```bash
   # example: render frames 0..N at 30 fps
   node tools/render_frames.js --html scene.html --fps 30 --dur 10 --out frames/
   ffmpeg -y -framerate 30 -i frames/%06d.png -c:v libx264 -pix_fmt yuv420p scene.mp4
   ```
3. Concat scenes:
   ```bash
   ffmpeg -y -f concat -safe 0 -i concat.txt -c copy film.mp4
   ```
4. Mux audio:
   ```bash
   ffmpeg -y -i film.mp4 -i audio/mix.wav -c:v copy -c:a aac -b:a 192k -shortest final.mp4
   ```

## Rules
- Keep frames pure functions of `t` so this fallback and VideoHub produce the same result.
- Write output to `render/output/`.
- Report the version and path; do not claim VideoHub features (live notes, partial render).
- If `render_frames.js` is not present, generate it from the contract: load the page headlessly, call `renderOut(t)`, screenshot each frame.
