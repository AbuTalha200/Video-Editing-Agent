/**
 * Remotion entry point.
 *
 * Two ways to use the engine:
 *   1. Studio:  npm run studio   — opens the timeline UI
 *   2. Render:  npm run render -- --spec <file>
 *
 * Why this file registers dynamically:
 * Remotion resolves a composition by id inside the bundle, but render scripts pass a
 * whole FilmSpec as inputProps. If we only registered the on-disk specs, every
 * ad-hoc film (a Motion Designer variant, a Python bridge render, a per-scene
 * preview) would fail with "could not find composition". So we register:
 *   - the demo film (always, so the Studio never opens empty)
 *   - engine/public/api/film.json (the current project, when present)
 *   - whatever spec arrives in inputProps (via getInputProps)
 */
import { registerRoot, Composition, getInputProps } from "remotion";
import React from "react";
import { Film } from "./Film";
import { FilmSpec, resolveSize, totalFrames, type FilmSpecT } from "./schema";
import { demoFilm } from "./demo";

/** Read and validate the spec handed to this render, if any. */
function incomingSpec(): FilmSpecT | null {
  try {
    const props = getInputProps() as Record<string, unknown> | null;
    if (!props || typeof props !== "object") return null;
    // Accept either a bare FilmSpec or { film: FilmSpec }.
    const candidate = "meta" in props && "shots" in props ? props : (props.film as unknown);
    if (!candidate) return null;
    const parsed = FilmSpec.safeParse(candidate);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** Read engine/public/api/film.json when the Studio is opened directly. */
function bundledSpec(): FilmSpecT | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const data = require("../public/api/film.json") as unknown;
    const parsed = FilmSpec.safeParse(data);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

const Root: React.FC = () => {
  const demo = FilmSpec.parse(demoFilm);
  const films: FilmSpecT[] = [];

  // Priority: the spec passed to this render > the on-disk project spec > the demo.
  const fromProps = incomingSpec();
  const fromDisk = bundledSpec();

  const primary = fromProps ?? fromDisk;
  if (primary) films.push(primary);
  if (!primary || primary.meta.slug !== demo.meta.slug) films.push(demo);

  // Guard against duplicate ids (Remotion throws on them).
  const seen = new Set<string>();
  const unique = films.filter((f) => {
    if (seen.has(f.meta.slug)) return false;
    seen.add(f.meta.slug);
    return true;
  });

  return (
    <>
      {unique.map((film) => {
        const { width, height } = resolveSize(film);
        return (
          <Composition
            key={film.meta.slug}
            id={film.meta.slug}
            component={Film}
            durationInFrames={totalFrames(film)}
            fps={film.meta.fps}
            width={width}
            height={height}
            defaultProps={film}
          />
        );
      })}
    </>
  );
};

registerRoot(Root);
