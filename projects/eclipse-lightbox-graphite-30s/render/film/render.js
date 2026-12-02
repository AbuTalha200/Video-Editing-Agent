#!/usr/bin/env node
// render.js — VideoHub / Fallback Snap Helper (VW=1080, VH=1920)
const VW = 1080, VH = 1920;
const path = require("path");
const fs = require("fs");

if (process.argv[2] === "snap") {
  const sec = Number(process.argv[3] || 0.5);
  const outFile = process.argv[4] || path.resolve(__dirname, `snap_${sec.toFixed(2)}.png`);
  (async () => {
    const puppeteer = require(path.join(process.env.HOME || "", ".cache/vea_node/node_modules/puppeteer-core"));
    const browser = await puppeteer.launch({
      executablePath: "/usr/local/bin/google-chrome",
      headless: "new",
      args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage", "--allow-file-access-from-files", "--enable-webgl", "--use-gl=angle", "--use-angle=swiftshader"],
    });
    const page = await browser.newPage();
    await page.setViewport({ width: VW, height: VH, deviceScaleFactor: 1 });
    await page.goto("file://" + path.resolve(__dirname, "index.html"));
    await page.waitForFunction("window.READY === true", { timeout: 30000 });
    await page.evaluate((t) => window.renderOut(t), sec);
    await page.screenshot({ path: outFile });
    await browser.close();
    console.log("Saved snap:", outFile);
  })();
}
module.exports = { VW, VH };
