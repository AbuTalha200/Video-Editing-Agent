#!/usr/bin/env node
/**
 * render_frames.js — frame-exact fallback renderer.
 *
 * Usage:
 *   node tools/render_frames.js --html <file> --fps 60 --dur 30 --width 1080 --height 1920 --format jpeg --out frames/
 *
 * It loads the HTML, calls window.renderOut(t) for each frame, and writes PNG or JPEG frames.
 * Requires either `puppeteer-core` (with Edge/Chrome installed) or `playwright`.
 *
 * Install one of:
 *   npm i puppeteer-core
 *   npm i playwright && npx playwright install chromium
 */
const fs = require("fs");
const path = require("path");

function arg(name, fallback) {
  const i = process.argv.indexOf("--" + name);
  return i >= 0 ? process.argv[i + 1] : fallback;
}

const html = arg("html");
const fps = Number(arg("fps", 30));
const dur = Number(arg("dur", 10));
const out = arg("out", "frames");
const width = Number(arg("width", 1920));
const height = Number(arg("height", 1080));
const format = arg("format", "png");
const extension = format === "jpeg" ? "jpg" : "png";
if (!["png", "jpeg"].includes(format)) {
  console.error("--format must be png or jpeg");
  process.exit(1);
}
if (!html) {
  console.error("Missing --html");
  process.exit(1);
}
const absHtml = path.resolve(html);
const outDir = path.resolve(out);
fs.mkdirSync(outDir, { recursive: true });

async function getBrowser() {
  // Prefer playwright if available.
  try {
    const { chromium } = require("playwright");
    return await chromium.launch();
  } catch (_) {}
  try {
    const puppeteer = require("puppeteer-core");
    const candidates = [
      process.env.CHROME_PATH,
      "C:/Program Files/Google/Chrome/Application/chrome.exe",
      "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
      "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
      "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
      "/usr/bin/google-chrome",
      "/usr/bin/chromium",
      "/usr/bin/chromium-browser",
    ].filter(Boolean);
    const executablePath = candidates.find((p) => fs.existsSync(p));
    if (!executablePath) throw new Error("No Chrome/Edge found");
    return await puppeteer.launch({
      executablePath,
      headless: "new",
      args: ["--no-sandbox", "--disable-dev-shm-usage"],
    });
  } catch (e) {
    console.error(
      "No headless browser available. Install one:\n  npm i puppeteer-core\n  npm i playwright && npx playwright install chromium\n" +
        e.message
    );
    process.exit(1);
  }
}

(async () => {
  const browser = await getBrowser();
  const page = await browser.newPage();
  await page.setViewport({ width, height, deviceScaleFactor: 1 });
  await page.goto("file://" + absHtml.replace(/\\/g, "/"));
  await page.waitForFunction("window.READY === true", { timeout: 15000 });
  const total = Math.round(fps * dur);
  for (let i = 0; i < total; i++) {
    const t = i / fps;
    await page.evaluate((time) => window.renderOut(time), t);
    const file = path.join(outDir, String(i).padStart(6, "0") + `.${extension}`);
    await page.screenshot({ path: file, type: format, ...(format === "jpeg" ? { quality: 98 } : {}) });
    if (i % fps === 0) process.stdout.write(`frame ${i}/${total}\n`);
  }
  await browser.close();
  console.log(`Done: ${total} frames in ${outDir}`);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
