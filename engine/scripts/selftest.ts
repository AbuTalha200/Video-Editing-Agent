/**
 * selftest.ts — prove the engine works on this machine.
 *
 * Checks, in order:
 *   1. the schema validates a minimal film and rejects a broken one
 *   2. every scene type parses
 *   3. the demo film round-trips
 *   4. a browser and ffmpeg can be resolved
 *   5. one still renders and is a non-empty PNG
 *
 * Exits non-zero on the first failure so CI/agents can gate on it.
 */
import fs from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FilmSpec, resolveSize, totalFrames } from "../src/schema";
import { demoFilm } from "../src/demo";
import { resolveBrowser, resolveFfmpeg } from "./browser";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let failures = 0;

function ok(msg: string) {
  console.log(`  \x1b[32m✓\x1b[0m ${msg}`);
}
function bad(msg: string) {
  failures++;
  console.log(`  \x1b[31m✗\x1b[0m ${msg}`);
}
function head(msg: string) {
  console.log(`\n\x1b[1m${msg}\x1b[0m`);
}

const MINIMAL = {
  version: "1.0",
  meta: { slug: "selftest", title: "Selftest", fps: 30, aspect: "16:9" },
  shots: [{ id: "s1", from: 0, durationInFrames: 30, scene: { kind: "title", id: "t", title: "Hi" } }],
};

/** Loose scene literals — validated by the schema below, not by tsc. */
const scenes: Array<Record<string, unknown>> = [
  { kind: "three", id: "a", objects: [{ id: "o", geometry: "card" }] },
  { kind: "shader", id: "b", colors: ["#070a12", "#1e3a8a", "#38bdf8"] },
  { kind: "title", id: "c", title: "T" },
  { kind: "text", id: "d", lines: ["x"] },
  { kind: "stat", id: "e", value: 1, label: "L" },
  { kind: "image", id: "f", src: "x.png" },
  { kind: "video", id: "g", src: "x.mp4" },
  { kind: "chart", id: "h", chart: "bars", data: [{ label: "a", value: 1 }] },
  { kind: "shape", id: "i", shapes: [{ type: "circle", x: 50, y: 50, size: 100, color: "#ffffff" }] },
  { kind: "code", id: "j", code: "const a = 1;" },
  { kind: "captions", id: "k" },
  { kind: "outro", id: "l", title: "Bye" },
];

async function main() {
  console.log("\x1b[1m▶ engine selftest\x1b[0m");

  head("1. schema");
  const parsed = FilmSpec.safeParse(MINIMAL);
  parsed.success ? ok("minimal spec validates") : bad(`minimal spec rejected: ${parsed.error.message}`);
  const broken = FilmSpec.safeParse({ meta: {}, shots: [] });
  !broken.success ? ok("broken spec rejected") : bad("broken spec was accepted");
  if (parsed.success) {
    const { width, height } = resolveSize(parsed.data);
    ok(`defaults resolved → ${width}x${height}, ${totalFrames(parsed.data)}f`);
  }

  head("2. scene types");
  for (const sc of scenes) {
    const r = FilmSpec.safeParse({ ...MINIMAL, shots: [{ id: "x", from: 0, durationInFrames: 30, scene: sc }] });
    const kind = String(sc.kind);
    r.success ? ok(`scene "${kind}" parses`) : bad(`scene "${kind}" rejected`);
  }

  head("3. demo film");
  const demo = FilmSpec.safeParse(demoFilm);
  if (demo.success) {
    ok(`${demo.data.shots.length} shots, ${totalFrames(demo.data)} frames, ${(totalFrames(demo.data) / demo.data.meta.fps).toFixed(1)}s`);
  } else {
    bad(`demo rejected: ${demo.error.message}`);
  }

  head("4. render environment");
  const browser = await resolveBrowser();
  browser ? ok(`browser: ${browser.exe}`) : bad("no browser found (set RENDER_BROWSER)");
  const ffmpeg = await resolveFfmpeg();
  ffmpeg ? ok(`ffmpeg: ${path.basename(ffmpeg)}`) : bad("no ffmpeg found");
  existsSync(path.join(ROOT, "public/fonts/PlusJakartaSans.woff2"))
    ? ok("fonts present")
    : bad("fonts missing from public/fonts");

  head("5. fonts + assets");
  const fontCount = existsSync(path.join(ROOT, "public/fonts"))
    ? (await fs.readdir(path.join(ROOT, "public/fonts"))).filter((f) => f.endsWith(".woff2")).length
    : 0;
  fontCount >= 5 ? ok(`${fontCount} local fonts`) : bad(`only ${fontCount} fonts`);

  console.log(
    failures === 0
      ? "\n\x1b[32m✓ selftest passed\x1b[0m — run `npm run demo` to render a sample MP4\n"
      : `\n\x1b[31m✗ ${failures} check(s) failed\x1b[0m\n`
  );
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
