# Style Kit — Tri-Fusion (`Eclipse × Lightbox × Graphite`)

source: hybrid-existing (`The styles/24- Graphite`, `The styles/25-Eclipse`, `The styles/26-Lightbox`)

## Evidence Legend
- **SEEN** — directly measured/documented in the installed `Graphite`, `Eclipse`, and `Lightbox` style specifications and templates.
- **INFERRED** — harmonized bridge token uniting the three style packs without visual conflict.

## 1. Unified Color System
All three styles share an identical chromatic law: **monochrome environments + untouched real-color speaker + ONE crimson-red accent**.

| Token | Value | Origin & Evidence | Usage Rule |
|---|---|---|---|
| `speaker-color` | Raw `bt709` (`delta <= 3 RGB`) | **SEEN** (`Eclipse`, `Lightbox`, `Graphite`) | Never regrade, dim, or desaturate the speaker's skin |
| `accent-red` | `#E62620` | **INFERRED** bridge (`#D30D0F` Eclipse, `#F0352B` Lightbox, `#FF2A24` Graphite — **SEEN**) | Single chromatic accent across discs, sweep labels, pen strokes, and glowing script words |
| `accent-red-glow` | `rgba(255, 42, 36, 0.62)` | **SEEN** (`Graphite` `#ff2a24` bloom) | Used only on talking-shot brush-script accent word and finale Eclipse corona |
| `graphite-paper` | `#DDDDDD` → `#EFEFEF` radial | **SEEN** (`Graphite` `reference/style.md`) | Graph-paper card ground with 118° soft diagonal light bands |
| `graphite-grid` | `#5F5F5F` major / `#A6A6A6` minor & swoosh | **SEEN** (`Graphite`) | 4x4 major grid with 5 subdivisions, `+` edge crosses, center dots, fat curved swoosh |
| `graphite-ink` | `#4D4D4D` | **SEEN** (`Graphite`) | Card titles & subtitles (dark grey, never pure black on graph paper) |
| `lightbox-spot` | `#E7E6E4` center → `#BEBDBC` edge | **SEEN** (`Lightbox`) | Full-screen spotlight studio ground with Venetian window-blind shadow + subtle grain |
| `lightbox-glass` | `linear-gradient(135deg, rgba(18,19,21,0.92), rgba(44,46,50,0.86))` | **SEEN** (`Lightbox`) | Floating chest glass card with animated specular border beam |
| `eclipse-light` | `#FFFFFF` (50%,46%) → `#CBC6C8` → `#756C6C` | **SEEN** (`Eclipse` `reference/style.md`) | Warm stone radial poster ground |
| `eclipse-dark` | `#050505` / `#000000` | **SEEN** (`Eclipse`) | High-contrast dark poster ground & total eclipse end state |
| `text-on-dark` | `#FFFFFF` | **SEEN** (all three) | Primary talking-head captions & dark-poster headlines |
| `text-muted` | `#7A7E82` | **SEEN** (`Lightbox` `#6d7172`) | Inactive glass-card rows & pinned Swiss micro metadata |

## 2. Typography & Font Pairing (All SIL Open Font License)
Max 2 active font families visible in any single frame (`shared/fallback-style.md` clarity rule).

| Role | Font (`woff2`) | Weight / Case / Tracking | Size (`1080x1920`) | Evidence |
|---|---|---|---|---|
| **Poster Display (`Eclipse`)** | `Inter Tight` | `600–700`, lowercase, `-0.06em` tracking, overlapping line gap `0.65` | Small `82px`, Big `154px`; Behind-head giant `290–350px` | **SEEN** (`Eclipse`) |
| **Editorial Serif (`Lightbox`)** | `Instrument Serif Italic` | `400 Italic`, sentence case, `-0.01em` | `84–98px` over bold sans `108–124px` | **SEEN** (`Lightbox`) |
| **Talking Captions & Card Sans (`Graphite`)** | `Plus Jakarta Sans` | `800` captions / `700` card titles, `-0.03em` | Captions `88–96px` (`~5.0% H`); Card title `66–76px` | **SEEN** (`Graphite`) |
| **Red Glow Accent Word (`Graphite`)** | `Kaushan Script` | `400`, sentence/lowercase, overlapping baseline `-10px` | `112–122px` (`1.28x` caption sans) with crimson bloom | **SEEN** (`Graphite`) |
| **Card Handwritten Subtitle (`Graphite`)** | `Caveat Brush` | `400`, natural case, write-on mask | `64–72px` below 4x4 grid | **SEEN** (`Graphite`) |
| **Swiss Margin Metadata (`Eclipse`)** | `Inter` / `Inter Tight` | `500–600`, uppercase micro (`+0.12em`) or tight stack | `15–18px` pinned (`d = 0`) | **SEEN** (`Eclipse`) |

## 3. Layout, Framing & Shorts Safe Zones
- **Canvas**: `1080x1920` (`9:16`), `30 fps`, `8pt` grid (**SEEN**).
- **Safe Zone**: All essential copy and hero objects inside `x: [68, 956]` (keeps right `124px` clear for Shorts/Reels/TikTok action icons) and `y: [190, 1580]` (**SEEN** `Eclipse` 12%–75% rule + `qa-rubric.md` 90% safe zone).
- **Speaker Framing**: Head height `~39%` of frame (`~748px`), hair top at `~17.2%` (`y ≈ 330px`), chin at `~56%` (`y ≈ 1075px`), extended top studio wall, subtle bottom vignette over final `150px` only (**SEEN** `Eclipse` & `Lightbox`).
- **Captions Zone**: Centered on speaker's chest `y: 1230–1420px`, never touching mouth/chin (`y < 1120px` forbidden for captions) (**SEEN**).
- **Behind-the-Head Layering**: Elements with `z < 20` render behind the refined speaker alpha matte (`y: 160–680px`); `z >= 20` renders in front (**SEEN** `Eclipse` & `Lightbox`).

## 4. Motion Grammar & Transition Vocabulary
All animations are **pure deterministic functions of `t`** (`window.renderOut(t)`).
- **Curve — Entrance**: `cubic-bezier(0.16, 1, 0.30, 1)` (`outExpo`, `320–550 ms`) (**SEEN** `Eclipse` & `Lightbox`).
- **Curve — Camera Throw Out**: Power-5 ease-in (`t^5`) over `0.26–0.32 s` (`8–10 frames`), hard cut at peak speed; next poster arrives in the **same direction** over `0.55–0.70 s` (**SEEN** `Eclipse`).
- **Curve — Lightbox Circle Wipe**: `12 frames` (`0.40 s`) radial clip from `(540, 998)` with `easeInOutCubic`; exits via `8-frame` (`0.27 s`) Gaussian blur hand-back (`faceReturn`) (**SEEN** `Lightbox`).
- **Curve — Graphite Cut**: Instant `0-frame` hard cut on spoken word onset; card paper/grid/3D object present on frame 1, title words darken from `#B5B5B5` to `#4D4D4D` over `7 frames` (`0.23 s`), caption words pop from `0.62` scale + `8px` blur in `6 frames` (`0.20 s`) (**SEEN** `Graphite`).
- **Continuous Micro-Motion**: Nothing freezes (`> 0.5 s` static forbidden): 3D objects drift gently (`±3°` rotation, `±8px` float), dotted rings spin (`14°/s`), swooshes/labels draw on, glass-card border light orbits continuously (**SEEN**).

## 5. Sound Temperament
- **Loudness Target**: `-14.0 LUFS` integrated (`±1.0 LUFS`), true peak `<= -1.0 dBTP` (**SEEN** `qa-rubric.md`, `Eclipse`, `Lightbox`).
- **Voice Priority**: Clean upfront narration; music bed ducked `-18` to `-22 dB` beneath speech with brief punch dropouts on key turn words (**SEEN** `Graphite` & `Lightbox`).
- **Diegetic & Micro-SFX Vocabulary**:
  - `Graphite` beats: dry 3-click bursts (`70ms` spacing) on card titles, soft tonal pop on 3D object entrance, subtle high sine shimmer under glowing red script words.
  - `Lightbox` beats: low airy circle-wipe whoosh, crisp mechanical stopwatch click + `120ms` ticks, felt-pen paper stroke, subtle UI glass-row ticks.
  - `Eclipse` beats: directional panned poster-throw whoosh + warm low thump, vintage tungsten bulb hum/flicker, deep sub-bass corona bloom on final eclipse (`27.4s`), resolving cleanly.

## 6. Caption Rules
- Drawn **directly on the `<canvas>`** inside `window.renderOut(t)` (never DOM overlay outside canvas — `shared/qa-rubric.md` rule) AND exported as editable `captions/captions.srt` + `captions/captions.vtt` + `captions/transcript.txt`.
- Suppressed automatically during full-screen scenes (`Scene 02`, `Scene 03b`, `Scene 04`, `Scene 05b`) where on-card kinetic typography already spells the spoken words (**SEEN** `Lightbox` & `Graphite` rule: never double-caption a card!).
- Contrast `>= 7.2:1` (white `#FFFFFF` with soft dark chest drop-shadow `0 6px 24px rgba(0,0,0,0.65)`).
