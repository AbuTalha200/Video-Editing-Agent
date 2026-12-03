/**
 * render.ts — the single render entry point for the whole agent system.
 *
 * Usage:
 *   npm run render -- --spec ../projects/<slug>/film.json --out ../projects/<slug>/render/output/final.mp4
 *   npm run render -- --spec film.json --scale 0.5 --crf 28        # draft
 *   npm run render -- --spec film.json --still 120 --out frame.png  # one frame
 *
 * Exits non-zero on invalid spec, so an agent can gate on it instead of shipping
 * a broken film. This replaces "screenshot HTML with headless Chrome by hand".
 */
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition, renderStill } from "@remotion/renderer";
import path from "node:path";
import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { parseFilmSpec, resolveSize, totalFrames, type FilmSpecT } from "../src/schema";
import { resolveBrowser, browserFlags, resolveFfmpeg } from "./browser";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

/** Minimal argv parser. */
function args(): Record<string, string | boolean> {
  const out: Record<string, string | boolean> = {};
  const argv = process.argv.slice(2);
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    if (!a.startsWith("--")) continue;
    const key = a.slice(2);
    const next = argv[i + 1];
    if (!next || next.startsWith("--")) out[key] = true;
    else {
      out[key] = next;
      i++;
    }
  }
  return out;
}

const COLOR = {
  dim: (s: string) => `\x1b[2m${s}\x1b[0m`,
  cyan: (s: string) => `\x1b[36m${s}\x1b[0m`,
  green: (s: string) => `\x1b[32m${s}\x1b[0m`,
  red: (s: string) => `\x1b[31m${s}\x1b[0m`,
  bold: (s: string) => `\x1b[1m${s}\x1b[0m`,
};

async function loadSpec(file: string): Promise<FilmSpecT> {
  const raw = JSON.parse(await fs.readFile(path.resolve(file), "utf8")) as unknown;
  const parsed = parseFilmSpec(raw);
  return parsed;
}

async function main(): Promise<void> {
  const a = args();
  const specPath = typeof a.spec === "string" ? a.spec : path.join(ROOT, "public/api/film.json");
  const outPath = typeof a.out === "string" ? a.out : path.join(ROOT, "out", "film.mp4");
  const scale = a.scale ? Number(a.scale) : 1;
  const crf = a.crf ? Number(a.crf) : 22;
  const concurrency = a.concurrency ? Number(a.concurrency) : 2;
  const still = a.still !== undefined ? Number(a.still) : null;
  const codec = typeof a.codec === "string" ? a.codec : "h264";

  console.log(COLOR.bold("\n▶ Video Editing Agent — Remotion engine"));
  console.log(COLOR.dim(`  spec: ${specPath}`));

  if (!(await fs.access(specPath).then(() => true).catch(() => false))) {
    console.error(COLOR.red(`✗ Spec not found: ${specPath}`));
    process.exit(1);
  }

  let spec: FilmSpecT;
  try {
    spec = await loadSpec(specPath);
  } catch (err) {
    console.error(COLOR.red("✗ FilmSpec validation failed:"));
    console.error(COLOR.dim(err instanceof Error ? err.message : String(err)));
    process.exit(1);
  }

  const { width, height } = resolveSize(spec);
  const frames = totalFrames(spec);
  console.log(COLOR.dim(`  ${spec.meta.slug} · ${width}x${height} · ${spec.meta.fps}fps · ${frames}f · ${(frames / spec.meta.fps).toFixed(1)}s · ${spec.shots.length} shots`));

  const browser = await resolveBrowser();
  const exe = browser?.exe ?? null;
  // The browser child process needs its own loader path for NSS/NSPR.
  if (browser?.env) Object.assign(process.env, browser.env);
  const ffmpeg = await resolveFfmpeg();
  console.log(COLOR.dim(`  browser: ${exe ?? "(remotion download)"}`));
  if (ffmpeg) console.log(COLOR.dim(`  ffmpeg : ${ffmpeg}`));

  console.log(COLOR.cyan("· bundling…"));
  const serveUrl = await bundle({
    entryPoint: path.join(ROOT, "src/Root.tsx"),
    publicDir: path.join(ROOT, "public"),
    onProgress: (p) => {
      if (p % 25 === 0) process.stdout.write(COLOR.dim(`\r  bundle ${p}%   `));
    },
  });
  process.stdout.write("\r" + " ".repeat(40) + "\r");

    const composition = await selectComposition({
    serveUrl,
    id: spec.meta.slug,
    inputProps: spec,
    browserExecutable: exe ?? undefined,
    chromiumOptions: { gl: "angle", flags: browserFlags(exe) },
  });

  if (still !== null) {
    const outStill = typeof a.out === "string" ? a.out : path.join(ROOT, "out", "still.png");
    await fs.mkdir(path.dirname(outStill), { recursive: true });
    console.log(COLOR.cyan(`· rendering still @ frame ${still}…`));
    await renderStill({
      serveUrl,
      composition,
      output: outStill,
      frame: still,
      inputProps: spec,
      scale,
      imageFormat: "png",
      browserExecutable: exe ?? undefined,
      chromiumOptions: { gl: "angle", flags: browserFlags(exe) },
    });
    console.log(COLOR.green(`✓ still → ${outStill}`));
    return;
  }

  if (!ffmpeg) {
    console.log(COLOR.dim("  ffmpeg: using remotion's bundled ffmpeg"));
  }

  await fs.mkdir(path.dirname(outPath), { recursive: true });
  const t0 = Date.now();
  let lastPct = -1;

  console.log(COLOR.cyan("· rendering…"));
  await renderMedia({
    serveUrl,
    composition,
    codec: codec as "h264" | "vp8" | "vp9" | "prores" | "gif",
    outputLocation: outPath,
    inputProps: spec,
    scale,
    crf,
    concurrency,
    imageFormat: "jpeg",
    jpegQuality: 92,
    browserExecutable: exe ?? undefined,
    chromiumOptions: { gl: "angle", flags: browserFlags(exe) },
    onProgress: ({ progress }) => {
      const pct = Math.round(progress * 100);
      if (pct !== lastPct && pct % 5 === 0) {
        lastPct = pct;
        const elapsed = ((Date.now() - t0) / 1000).toFixed(0);
        process.stdout.write(`\r  ${COLOR.cyan(String(pct).padStart(3) + "%")} ${COLOR.dim(`elapsed ${elapsed}s`)}      `);
      }
    },
  });

  const stat = await fs.stat(outPath).catch(() => null);
  const mb = stat ? (stat.size / 1024 / 1024).toFixed(1) : "?";
  console.log(`\r  ${COLOR.green("100%")} ${COLOR.dim(" ".repeat(30))}`);
  console.log(COLOR.green(`✓ rendered → ${outPath}`) + COLOR.dim(`  (${mb} MB, ${((Date.now() - t0) / 1000).toFixed(1)}s)`));

  // Machine-readable receipt for agents to read.
  const receipt = {
    spec: spec.meta.slug,
    output: outPath,
    width: Math.round(width * scale),
    height: Math.round(height * scale),
    fps: spec.meta.fps,
    durationInFrames: frames,
    durationSeconds: Number((frames / spec.meta.fps).toFixed(3)),
    codec,
    crf,
    bytes: stat?.size ?? null,
    renderMs: Date.now() - t0,
    renderedAt: new Date().toISOString(),
    engine: { name: "remotion", version: "4.0.548", three: "0.187.0" },
  };
  const receiptPath = outPath.replace(/\.(mp4|webm|mov|gif)$/i, "") + ".render.json";
  await fs.writeFile(receiptPath, JSON.stringify(receipt, null, 2));
  console.log(COLOR.dim(`  receipt → ${receiptPath}`));
}

main().catch((e) => {
  console.error(COLOR.red("\n✗ render failed:"));
  console.error(e instanceof Error ? e.stack ?? e.message : String(e));
  process.exit(1);
});
