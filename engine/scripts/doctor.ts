/**
 * doctor.ts — report what the engine can do on this machine.
 *
 *   npm run doctor
 *   npm run doctor -- --json
 *
 * Never exits non-zero for a missing optional capability; it reports instead.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { resolveBrowser, resolveFfmpeg } from "./browser";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const asJson = process.argv.includes("--json");

const C = {
  g: (s: string) => `\x1b[32m${s}\x1b[0m`,
  r: (s: string) => `\x1b[31m${s}\x1b[0m`,
  y: (s: string) => `\x1b[33m${s}\x1b[0m`,
  d: (s: string) => `\x1b[2m${s}\x1b[0m`,
  b: (s: string) => `\x1b[1m${s}\x1b[0m`,
};

function ver(bin: string, args: string[] = ["--version"]): string | null {
  try {
    return execFileSync(bin, args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).split("\n")[0]?.trim() ?? null;
  } catch {
    return null;
  }
}

async function main() {
  const report: Record<string, unknown> = {};
  const rows: Array<[string, string, string]> = [];

  const add = (name: string, value: unknown, note: string, required = true) => {
    report[name.toLowerCase().replace(/\s+/g, "_")] = value;
    const state = value ? C.g("✓") : required ? C.r("✗") : C.y("–");
    rows.push([name, state, note]);
  };

  const nodeV = process.version;
  const nodeMajor = Number(nodeV.replace("v", "").split(".")[0]);
  add("Node.js", nodeMajor >= 20, `${nodeV}${nodeMajor >= 20 ? "" : " (need >= 20)"}`);

  add("node_modules", existsSync(path.join(ROOT, "node_modules")), existsSync(path.join(ROOT, "node_modules")) ? "installed" : "run npm install");

  const browser = await resolveBrowser();
  add("Chromium", browser?.exe ?? null, browser ? path.basename(browser.exe) : "set RENDER_BROWSER or npm install");

  const ffmpeg = await resolveFfmpeg();
  add("ffmpeg (bundled)", ffmpeg, ffmpeg ? path.basename(ffmpeg) : "npm install @ffmpeg-installer/ffmpeg");

  const sysFfmpeg = ver("ffmpeg", ["-version"]);
  add("ffmpeg (system)", sysFfmpeg, sysFfmpeg ? sysFfmpeg.slice(0, 42) : "optional", false);

  for (const [label, file] of [
    ["remotion", "remotion/package.json"],
    ["three", "three/package.json"],
    ["@remotion/three", "@remotion/three/package.json"],
    ["@react-three/fiber", "@react-three/fiber/package.json"],
    ["zod", "zod/package.json"],
    ["gsap", "gsap/package.json"],
  ] as const) {
    const pkgPath = path.join(ROOT, "node_modules", file);
    if (existsSync(pkgPath)) {
      const v = JSON.parse(readFileSync(pkgPath, "utf8")).version as string;
      add(label, v, `v${v}`, false);
    } else {
      add(label, null, "missing", false);
    }
  }

  const fontDir = path.join(ROOT, "public/fonts");
  const fonts = existsSync(fontDir) ? readdirSync(fontDir).filter((f) => f.endsWith(".woff2")) : [];
  add("local fonts", fonts.length, `${fonts.length} .woff2`);

  const specPath = path.join(ROOT, "public/api/film.json");
  add("current spec", existsSync(specPath), existsSync(specPath) ? "public/api/film.json" : "run build-props", false);

  const compPaths = [
    path.join(ROOT, "src/schema.ts"),
    path.join(ROOT, "src/Film.tsx"),
    path.join(ROOT, "src/three/ThreeStage.tsx"),
    path.join(ROOT, "src/three/ShaderStage.tsx"),
    path.join(ROOT, "py/engine_bridge.py"),
  ];
  const missing = compPaths.filter((p) => !existsSync(p));
  add("engine sources", missing.length === 0, missing.length ? `missing ${missing.join(", ")}` : "schema · Film · Three.js · GLSL · Python bridge");
  report["can_render"] = Boolean(browser && ffmpeg && nodeMajor >= 20);

  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
    return;
  }

  console.log(`\n${C.b("▶ Video Editing Agent — engine doctor")}\n`);
  const w = Math.max(...rows.map((r) => r[0].length));
  for (const [name, state, note] of rows) {
    console.log(`  ${state} ${name.padEnd(w)}  ${C.d(note)}`);
  }
  console.log("");
  const canRender = report["can_render"];
  console.log(
    canRender
      ? `${C.g("✓ ready to render")}  ${C.d("npm run render -- --spec public/api/film.json --out out/film.mp4")}`
      : `${C.r("✗ not ready")}  ${C.d("install the missing pieces above")}`
  );
  console.log("");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
