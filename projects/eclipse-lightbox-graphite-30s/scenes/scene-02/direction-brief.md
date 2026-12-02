# Scene 02 — Lightbox Circle Wipe & 3D Spotlight Stopwatch
range: `4.60s – 9.40s`
priority: `must-have`

## What it must explain
A stranger's brain grants exactly a two-second window before their thumb scrolls away.

## How it should look
- type: `3D` (`Lightbox` 4-layer full-screen spotlight scene)
- composition: Opens with a `12-frame` (`0.40s`) white circle wipe centered at `(540, 998)` onto a `#E7E6E4` radial spotlight studio ground cast with diagonal Venetian window-blind shadows and subtle radial measurement hairlines. Centered at `(540, 910)` sits a real procedural Three.js 3D chrome-and-matte-black stopwatch (`780px`) that depresses its crown button on `"gives"` and sweeps a crisp `#E62620` 120-degree sector wedge on `"two seconds"`. Above (`y = 310`): `Instrument Serif Italic` `"your brain gives"`. Below (`y = 1390`): `#E62620` red sweep label `"two seconds"` + italic `"before your thumb moves on"` crossed through by an animated crimson pen stroke. Exits via `8-frame` (`0.27s`) Gaussian blur hand-back to speaker.
- motion: `12f` circle wipe (`easeInOutCubic`), crown button press + smooth `120°` hand/wedge sweep, `10f` left-to-right red label wipe, `13f` pen strikeout, `8f` blur exit.
- color: `#E7E6E4` / `#BEBDBC` spotlight ground, chrome/black/white 3D stopwatch, `#141414` ink, `#E62620` crimson wedge, label & pen stroke.
- typography: `Instrument Serif Italic` (`94px`) + `Plus Jakarta Sans 800` (`92px` white inside red sweep label).

## Must show
- All 4 `Lightbox` layers: spotlight shadow ground, acting 3D stopwatch, serif+sans pairing, and single `#E62620` accent.
- Exact number `"two seconds"` matching narration (no invented numbers).

## Must avoid
- Underlying talking-head captions flashing through during the circle wipe or blur exit.
- Empty center (> `0.4s` without the stopwatch present).

## Brand constraints
- colors: `#E7E6E4`, `#BEBDBC`, `#141414`, `#FFFFFF`, `#E62620`
- fonts: `Instrument Serif Italic`, `Plus Jakarta Sans` (OFL)
- logo: none

## Reference keywords (for Asset Hunter)
- Pinterest: `minimalist chrome stopwatch studio shadow editorial`
- 21st.dev: `radial timer sweep indicator`
- Dribbble/Behance: `Braun Dieter Rams stopwatch 3D product render light grey`
- LottieFiles/Rive: `stopwatch crown click red sector sweep`

## Acceptance
- Circle wipe and blur hand-back are seamless, 3D stopwatch visibly clicks and sweeps in sync with `"two seconds"`, and zero bottom captions overlap the card.
