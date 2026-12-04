# Engine Contract (TypeScript + Remotion + Three.js)

**This is the default renderer for the video editor agent.** Every phase that creates,
changes, checks or renders a film goes through `engine/`. The old per-style HTML +
headless-screenshot path is a *fallback*, not the main road.

Read this before building or rendering anything. The workflow that uses it is `../SKILL.md`.

---

## 1. Why this exists

Before the engine, each style skill shipped its own HTML page, its own copy of
`three.js`, its own font loading and its own screenshot loop. That gave us:

- renderers that disagreed with each other
- no type safety between agents (markdown in, hope out)
- WebGL breaking because fonts/three were fetched from a CDN
- no way to preview a film without a browser open on the right machine

The engine replaces all of that with **one typed contract**:

| Concern | Old world | Engine |
|---|---|---|
| Film definition | free-form markdown | `FilmSpec` (Zod, validated) |
| Renderer | per-style HTML | Remotion composition |
| 3D | vendored `three.module.js` per skill | shared `src/three/ThreeStage.tsx` |
| Fonts | Google Fonts / CDN | local `engine/public/fonts/*.woff2` |
| Frame exactness | "please keep frames pure" | enforced by `useCurrentFrame()` |
| Render | screenshot loop + ffmpeg | `renderMedia()` + bundled ffmpeg |
| Output proof | none | `*.render.json` receipt |

---

## 2. The one contract: `FilmSpec`

Defined in `engine/src/schema.ts` (TypeScript + Zod). Shape:

```jsonc
{
  "version": "1.0",
  "meta": {
    "slug": "my-video",         // composition id + output name
    "title": "My video",
    "fps": 30,
    "aspect": "16:9"             // 16:9 | 9:16 | 1:1 | 4:5 | 21:9
  },
  "design": {                    // design tokens; all optional, all defaulted
    "palette": { "bg": "#070a12", "accent": "#38bdf8", "accent2": "#f97316" },
    "fonts":   { "heading": "PlusJakartaSans", "mono": "JetBrainsMono" },
    "type":    { "h1": 132, "caption": 40 },
    "grain": 0.05, "vignette": 0.35
  },
  "shots": [ /* ordered shots — see §3 */ ],
  "captions": { "cues": [{ "start": 0.3, "end": 1.6, "text": "hello", "highlight": "hello" }],
                "style": "karaoke", "position": "bottom", "safeZone": 0.1 },
  "audio":  [{ "src": "media/vo.mp3", "volume": 1 }],
  "music":  { "src": "media/bed.mp3", "volume": 0.22, "fadeIn": 1, "fadeOut": 1.5 },
  "hud":    { "label": "engine demo", "progressBar": true }
}
```

**Rules**

- `from` and `durationInFrames` are frames, not seconds. `seconds * fps = frames`.
- Shot `from` may be omitted; `build-props` auto-sequences shots end to end and
  prints gap/overlap warnings.
- Every scene may carry `"design": { … }` to override tokens for that scene only.
- Only `meta.slug`, `meta.title`, `shots[]` are required; everything else defaults.

---

## 3. Scene types an agent can request

| `kind` | Use for | Key fields |
|---|---|---|
| `three` | real 3D hero shots, product/object beats | `objects[]`, `camera`, `lights`, `headline`, `ground` |
| `title` | openings, section cards | `kicker`, `title`, `subtitle`, `wordStagger` |
| `text` | bold statements, stacked type | `lines[]`, `highlight`, `size`, `underline` |
| `stat` | numbers, odometers | `value`, `prefix`, `suffix`, `decimals`, `label` |
| `image` | photos, screenshots | `src`, `fit`, `kenBurns`, `overlay`, `caption` |
| `video` | real footage, or a cut list | `src`, `startFrom`, `trimAfter`, `segments[]` (`start`, `end`, `speed`, `audio.volume`), `muted`, `fit`, `caption` |
| `chart` | bars / line / donut / progress | `chart`, `data[]`, `title`, `unit` |
| `shape` | abstract motion, backgrounds | `shapes[]`, `headline` |
| `code` | developer, technical explainers | `code`, `filename`, `typeSpeed` |
| `captions` | talking-head segment with word-synced text | `media`, `style` |
| `outro` | end card | `title`, `cta`, `logo` |

**3D geometry available** (`three` → `objects[].geometry`):
`box`, `roundedBox`, `sphere`, `torus`, `torusKnot`, `cylinder`, `cone`,
`plane`, `ring`, `icosahedron`, `card`, `phone`, `coins`, `grid`, `particles`.

Motion is procedural and deterministic:
`spin`, `floatAmp`, `floatSpeed`, `bob`, `popIn`, plus per-object `material`
(`metalness`, `roughness`, `emissive`, `wireframe`).

**Transitions** (`shot.transition`):
`none`, `fade`, `slideLeft`, `slideUp`, `wipeRight`, `iris`, `zoomBlur`, `whip`, `flash`.

---

## 4. Commands

All paths are relative to `engine/`.

```bash
npm install                      # once, offline-safe

# 1. Validate / normalise a draft an agent wrote
npm run build-props -- ../projects/<slug>/film.draft.json --out public/api/film.json

# 2. Look at one frame before spending minutes on a render
npm run render -- --spec public/api/film.json --still 150 --out out/check.png

# 3. Draft render (fast, half res)
npm run render -- --spec public/api/film.json --scale 0.5 --crf 28 --out out/draft.mp4

# 4. Delivery render
npm run render -- --spec public/api/film.json --crf 18 --out ../projects/<slug>/render/output/final.mp4

# 5. Interactive timeline (only when a display exists)
npm run studio

npm run typecheck                # must be clean before any handoff
```

**Exit codes are meaningful** — non-zero means invalid spec or failed render.
An agent must not report success on a non-zero exit.

---

## 5. Where each phase plugs in (one agent — `SKILL.md`)

| Phase | Engine responsibility | Command |
|---|---|---|
| 1 Cut | the cut plan can render inside the film (`video` shot with `segments[]`) | `cut_engine.py to-film` |
| 2 Style | writes `design` tokens from the style kit; font/palette test cards | `--still` per card |
| 3 Scenes | one-scene draft specs → preview image per scene, back and forth | `build-props` + `--still` |
| 4 Music | evaluates loudness of `music`/`audio` tracks; muxes into spec | ffmpeg LUFS |
| 5 SFX | mixes voice/music/SFX; `audio[]` references the mix | ffmpeg LUFS |
| 6 Preview | validates the full spec, opens the timeline | `build-props` + `npm run studio` |
| 7 Render | delivery render, only on the user's final yes | `npm run render` |

**Hard rule:** never write raw HTML for the main path. If a style genuinely needs
something the engine cannot do, extend the schema (add a scene type) instead of
forking a renderer.

---

## 6. Fonts and assets

- Fonts live in `engine/public/fonts/` (all SIL OFL, already used elsewhere in this repo).
  Add a font by dropping the `.woff2` there and registering it in `engine/src/lib/fonts.ts`.
- Media referenced by `image`/`video`/`audio` is resolved with `staticFile()`, so put
  files in `engine/public/media/` **or** use an absolute `http(s)` URL.
- No network calls happen at render time. Nothing is fetched from Google Fonts,
  jsDelivr or a CDN.

---

## 7. Render environment (why it "just works" offline)

`engine/scripts/browser.ts` resolves a browser in this order:

1. `RENDER_BROWSER` env var
2. system Chrome / Chromium / Edge
3. **bundled Chromium from `@sparticuz/chromium`**, plus its NSS/NSPR shared
   libraries extracted from the same package's `al2023.tar.br`

ffmpeg comes from `@ffmpeg-installer/ffmpeg` (bundled, cross-platform) with the
system ffmpeg as a fallback. Nothing is downloaded from `remotion.media`,
`storage.googleapis.com` or `cdn.playwright.dev`.

WebGL in a container uses ANGLE + SwiftShader (`enable-unsafe-swiftshader`),
which is deterministic — good for frame-exact output.

---

## 8. Verification checklist (run before you say "done")

```bash
cd engine
npm run typecheck                                  # 0 errors
npm run render -- --spec public/api/film.json --still 60 --out out/a.png
npm run render -- --spec public/api/film.json --scale 0.5 --crf 30 --out out/b.mp4
cat out/b.render.json                               # receipt exists, bytes > 0
```

Then confirm:

- [ ] `film.json` validated with no gap/overlap warnings you didn't intend
- [ ] every `src` path resolves (no blank image/video scenes in stills)
- [ ] captions fall inside safe zones for the target aspect
- [ ] receipt `durationSeconds` matches the brief
- [ ] no scene type used that isn't in §3
