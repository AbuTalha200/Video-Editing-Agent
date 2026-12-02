#!/usr/bin/env node
/**
 * StyleClone v3 Deterministic MP4 Renderer (render_mp4.js)
 *
 * Serves the compiled film directory over a local ephemeral HTTP server,
 * loads `index.html?render=1&aspect=...` in headless Chromium (Playwright or
 * Puppeteer), awaits `window.renderOutAsync(t)` per frame (Auditor fix B1:
 * deterministic <video> seeking with zero stale B-frames), and pipes PNG frames
 * straight into ffmpeg + optional mastered mix.wav -> H.264+AAC MP4.
 *
 * Usage:
 *   node tools/style_cloner/render_mp4.js \
 *     --film projects/<slug>/render/film \
 *     --out projects/<slug>/render/output/final.mp4 \
 *     [--audio projects/<slug>/audio/mix.wav] \
 *     [--aspect 16:9|9:16] [--fps 30] [--dur 12]
 */

const fs = require("fs");
const http = require("http");
const path = require("path");
const { spawn } = require("child_process");

function arg(name, fallback = null) {
  const i = process.argv.indexOf("--" + name);
  return i >= 0 && i + 1 < process.argv.length ? process.argv[i + 1] : fallback;
}

const filmDir = path.resolve(arg("film", ""));
const outMp4 = path.resolve(arg("out", "output.mp4"));
const audioPath = arg("audio");
const aspect = arg("aspect", "16:9");
const fps = Number(arg("fps", 30));
const explicitDur = arg("dur") ? Number(arg("dur")) : null;
const ffmpegBin = arg("ffmpeg", process.env.FFMPEG_PATH || "ffmpeg");

if (!filmDir || !fs.existsSync(path.join(filmDir, "index.html"))) {
  console.error("Missing valid --film folder containing index.html");
  process.exit(1);
}

const MIME = {
  ".html": "text/html",
  ".js": "application/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".mp4": "video/mp4",
  ".wav": "audio/wav",
  ".mp3": "audio/mpeg",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
};

function startStaticServer(root) {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const cleanUrl = (req.url || "/").split("?")[0];
      const filePath = path.join(root, cleanUrl === "/" ? "index.html" : decodeURIComponent(cleanUrl));
      if (!filePath.startsWith(root) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404);
        res.end("Not found");
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
      fs.createReadStream(filePath).pipe(res);
    });
    srv.listen(0, "127.0.0.1", () => resolve({ srv, port: srv.address().port }));
  });
}

async function launchBrowser() {
  try {
    const { chromium } = require("playwright");
    return await chromium.launch({ headless: true });
  } catch (_) {}
  try {
    const puppeteer = require("puppeteer-core");
    const cands = [
      process.env.CHROME_PATH,
      "/usr/bin/chromium",
      "/usr/bin/google-chrome",
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
      "C:/Program Files/Google/Chrome/Application/chrome.exe",
      "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    ].filter(Boolean);
    const exe = cands.find((p) => fs.existsSync(p));
    if (!exe) throw new Error("No Chrome/Chromium binary found");
    return await puppeteer.launch({ executablePath: exe, headless: "new" });
  } catch (e) {
    console.error("Headless browser unavailable. Install playwright (`npm i playwright && npx playwright install chromium`) or puppeteer-core + Chrome.\n" + e.message);
    process.exit(2);
  }
}

(async () => {
  const W = aspect === "9:16" ? 1080 : 1920;
  const H = aspect === "9:16" ? 1920 : 1080;
  const { srv, port } = await startStaticServer(filmDir);
  const browser = await launchBrowser();
  try {
    const page = await browser.newPage({ viewport: { width: W, height: H } });
    if (page.setViewport) await page.setViewport({ width: W, height: H });
    const url = `http://127.0.0.1:${port}/index.html?render=1&aspect=${encodeURIComponent(aspect)}`;
    await page.goto(url, { waitUntil: "networkidle" });
    await page.waitForFunction("window.READY === true", { timeout: 20000 });

    const dur = explicitDur || await page.evaluate(() => {
      const sc = window.VH_SCENES || [];
      return sc.length ? Math.max(...sc.map((s) => s.t1)) : 10;
    });
    const totalFrames = Math.ceil(dur * fps);
    fs.mkdirSync(path.dirname(outMp4), { recursive: true });

    const ffArgs = [
      "-y", "-v", "error",
      "-f", "image2pipe", "-vcodec", "png", "-r", String(fps), "-i", "-",
    ];
    if (audioPath && fs.existsSync(audioPath)) {
      ffArgs.push("-i", path.resolve(audioPath), "-c:a", "aac", "-b:a", "192k", "-shortest");
    }
    ffArgs.push(
      "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18", "-preset", "fast",
      "-movflags", "+faststart", outMp4
    );

    const ff = spawn(ffmpegBin, ffArgs, { stdio: ["pipe", "inherit", "inherit"] });
    for (let i = 0; i < totalFrames; i++) {
      const t = i / fps;
      await page.evaluate(async (time) => {
        if (window.renderOutAsync) await window.renderOutAsync(time);
        else window.renderOut(time);
      }, t);
      const buf = await page.screenshot({ type: "png" });
      if (!ff.stdin.write(buf)) {
        await new Promise((r) => ff.stdin.once("drain", r));
      }
      if (i % fps === 0) process.stdout.write(`rendered ${i}/${totalFrames} frames (${t.toFixed(1)}s)\n`);
    }
    ff.stdin.end();
    await new Promise((res, rej) => ff.on("close", (code) => (code === 0 ? res() : rej(new Error(`ffmpeg exited ${code}`)))));
    console.log(`Rendered MP4: ${outMp4} (${W}x${H} @ ${fps}fps, ${dur.toFixed(2)}s)`);
  } finally {
    await browser.close();
    srv.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
