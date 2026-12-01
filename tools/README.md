# Tools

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
