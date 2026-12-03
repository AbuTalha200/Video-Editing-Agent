/**
 * Browser resolution — zero-root, offline-first.
 *
 * Remotion normally downloads Chrome Headless Shell from remotion.media. On locked
 * machines, CI images and sandboxes that host is unreachable. This module makes
 * rendering work anyway by:
 *
 *   1. honouring RENDER_BROWSER if set,
 *   2. using a system Chrome/Chromium if present,
 *   3. extracting the Chromium bundled by @sparticuz/chromium AND the shared
 *      libraries (NSS/NSPR) it needs from the same package's al2023.tar.br,
 *   4. exporting LD_LIBRARY_PATH / FONTCONFIG so the child process finds them.
 *
 * Step 3 is the important one: most "headless Chrome won't start" failures in
 * containers are just libnss3/libnspr4 being absent, and they are already sitting
 * inside this npm dependency.
 */
import { existsSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";

let cached: { exe: string; env: Record<string, string> } | null = null;

const SYSTEM_CANDIDATES = [
  "/usr/bin/google-chrome",
  "/usr/bin/google-chrome-stable",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
  "/snap/bin/chromium",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
];

/** Extend the dynamic loader path for the child browser process. */
function withLibPath(dir: string | null): Record<string, string> {
  const env: Record<string, string> = {};
  if (!dir) return env;
  const prev = process.env.LD_LIBRARY_PATH;
  env.LD_LIBRARY_PATH = prev ? `${dir}:${prev}` : dir;
  return env;
}

/**
 * Extract Chromium + its shared libraries from @sparticuz/chromium.
 * Returns null when the package is unavailable.
 */
async function installBundledChromium(): Promise<{ exe: string; env: Record<string, string> } | null> {
  try {
    const mod = await import("@sparticuz/chromium");
    const chromium = (mod as unknown as { default: typeof import("@sparticuz/chromium").default }).default;
    const exe = await chromium.executablePath();
    if (!exe || !existsSync(exe)) return null;

    // The .so files the browser dlopen()s live in /tmp next to it once extracted,
    // but NSS/NSPR are not always unpacked — make sure they are.
    const libDir = path.join("/tmp", "chromium-libs");
    const nss = path.join(libDir, "lib", "libnss3.so");
    if (!existsSync(nss)) {
      mkdirSync(libDir, { recursive: true });
      const brotli = await import("node:zlib");
      const fs = await import("node:fs/promises");
      const pkgDir = path.join(
        path.dirname(new URL(import.meta.url).pathname),
        "..",
        "node_modules/@sparticuz/chromium/bin"
      );
      const brPath = path.join(pkgDir, "al2023.tar.br");
      if (!existsSync(brPath)) return { exe, env: {} };
      const tarPath = path.join(libDir, "al2023.tar");
      const compressed = await fs.readFile(brPath);
      await fs.writeFile(tarPath, brotli.brotliDecompressSync(compressed));
      execFileSync("tar", ["-xf", tarPath, "-C", libDir], { stdio: "ignore" });
    }
    return { exe, env: withLibPath(path.join(libDir, "lib")) };
  } catch {
    return null;
  }
}

/** Resolve an executable + the env vars its child process needs. */
export async function resolveBrowser(): Promise<{ exe: string; env: Record<string, string> } | null> {
  if (cached) return cached;

  if (process.env.RENDER_BROWSER && existsSync(process.env.RENDER_BROWSER)) {
    cached = { exe: process.env.RENDER_BROWSER, env: {} };
    return cached;
  }
  for (const c of SYSTEM_CANDIDATES) {
    if (existsSync(c)) {
      cached = { exe: c, env: {} };
      return cached;
    }
  }
  cached = await installBundledChromium();
  return cached;
}

/** Chromium flags for sandboxed/containerised environments. */
export function browserFlags(exe: string | null): Record<string, string | boolean> {
  if (!exe) return {};
  const containerish = exe.includes("/tmp/") || exe.includes("chromium") || process.env.CI === "true";
  if (!containerish) return {};
  // `disable-gpu` MUST be false for WebGL: three.js needs a GL context.
  // swiftshader gives us a software GL implementation, which is deterministic.
  return {
    "no-sandbox": true,
    "disable-setuid-sandbox": true,
    "disable-dev-shm-usage": true,
    "font-render-hinting": "none",
    "enable-unsafe-swiftshader": true,
    "use-gl": "angle",
    "use-angle": "swiftshader",
    "in-process-gpu": true,
  };
}

/** ffmpeg shipped inside the repo's node_modules (no system install needed). */
export async function resolveFfmpeg(): Promise<string | null> {
  try {
    const mod = await import("@ffmpeg-installer/ffmpeg");
    const p =
      (mod as unknown as { default?: { path: string }; path?: string }).default?.path ??
      (mod as unknown as { path: string }).path;
    if (p && existsSync(p)) return p;
  } catch {
    /* ignore */
  }
  return null;
}
