/**
 * build-props.ts — compile agent markdown/JSON handoffs into a validated FilmSpec.
 *
 *   npm run build-props -- projects/<slug>/brief/film.draft.json --out public/api/film.json
 *
 * Accepts loose authoring input (agents write fast, often with omissions) and fills
 * defaults from the schema, then writes a canonical film.json. Agents should call
 * this before render so schema errors surface at authoring time.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { FilmSpec, resolveSize, totalFrames, type FilmSpecT } from "../src/schema";

function args(): Record<string, string | boolean> {
  const out: Record<string, string | boolean> = {};
  const argv = process.argv.slice(2).filter((v, i) => !(i === 0 && v === "--"));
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

/** Fill `from` automatically when the author did not set shot positions. */
function autoSequence(spec: FilmSpecT): FilmSpecT {
  let cursor = 0;
  const shots = spec.shots.map((s) => {
    const from = s.from > 0 ? s.from : cursor;
    cursor = Math.max(cursor, from) + s.durationInFrames;
    return { ...s, from };
  });
  return { ...spec, shots };
}

async function main(): Promise<void> {
  const a = args();
  const input = typeof a.input === "string" ? a.input : (process.argv[2] as string | undefined);
  const out = typeof a.out === "string" ? a.out : "public/api/film.json";
  if (!input) {
    console.error("usage: npm run build-props -- <draft.json> [--out public/api/film.json]");
    process.exit(2);
  }

  const raw = JSON.parse(await fs.readFile(path.resolve(input), "utf8")) as unknown;
  const parsed = FilmSpec.parse(raw);
  const spec = autoSequence(parsed);

  const { width, height } = resolveSize(spec);
  const frames = totalFrames(spec);

  await fs.mkdir(path.dirname(path.resolve(out)), { recursive: true });
  await fs.writeFile(path.resolve(out), JSON.stringify(spec, null, 2));

  console.log(`✓ ${spec.meta.slug}`);
  console.log(`  ${spec.shots.length} shots · ${width}x${height} · ${frames}f · ${(frames / spec.meta.fps).toFixed(1)}s`);
  console.log(`  → ${out}`);

  // Warn about gaps / overlaps so the Creative Director can fix the edit.
  const sorted = [...spec.shots].sort((x, y) => x.from - y.from);
  for (let i = 1; i < sorted.length; i++) {
    const prevEnd = sorted[i - 1]!.from + sorted[i - 1]!.durationInFrames;
    if (sorted[i]!.from > prevEnd) console.warn(`  ⚠ gap of ${sorted[i]!.from - prevEnd}f before ${sorted[i]!.id}`);
    if (sorted[i]!.from < prevEnd) console.warn(`  ⚠ overlap of ${prevEnd - sorted[i]!.from}f at ${sorted[i]!.id}`);
  }
}

main().catch((e) => {
  console.error("✗ invalid FilmSpec:");
  console.error(e instanceof Error ? e.message : String(e));
  process.exit(1);
});
