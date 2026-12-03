/** Emit the TypeScript demo film as canonical JSON (round-trips through the schema). */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FilmSpec } from "../src/schema";
import { demoFilm } from "../src/demo";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const spec = FilmSpec.parse(demoFilm);
await fs.mkdir(path.join(ROOT, "public/api"), { recursive: true });
await fs.writeFile(path.join(ROOT, "public/api/film.json"), JSON.stringify(spec, null, 2));
console.log("✓ wrote public/api/film.json");
