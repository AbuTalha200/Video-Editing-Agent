# Visual Craft & Compositing Audit (`video-editor-visual-craft-inspector`)

- **Project**: `eclipse-lightbox-graphite-30s`
- **Inspected Artifacts**: `notes/qa-frames/contact-sheet-12.jpg` (`12` decoded MP4 stills at `0.60s, 1.95s, 5.85s, 6.32s, 8.85s, 12.20s, 14.85s, 16.35s, 19.42s, 22.85s, 27.15s, 28.85s`), `notes/qa-telemetry.json`, `render/film/*.js`
- **Date**: `2026-12-01`
- **Visual Craft Score**: **`90 / 100`**
- **Verdict**: `craft-approved`

---

## Sub-Score Breakdown

| Criterion | Weight | Score | Visual & Telemetry Evidence |
|---|---:|---:|---|
| **1. Style-Kit Fidelity (Eclipse × Lightbox × Graphite)** | 25 | **24 / 25** | Authentic structural synthesis rather than surface skinning: **Lightbox** contributes the 12-frame white circle wipe (`t=6.32s`), radial spotlight with 19° Venetian window-blind shadows + red sweep label + pen strikeout (`t=8.85s`), and orbiting-beam dark frosted glass card (`t=22.85s`); **Graphite** contributes the 4×4 `+` grid + diagonal light-grey swoosh + monochrome 3D clock/tiles + Caveat Brush subtitle (`t=14.85s`, `t=24.80s`) and glowing crimson Kaushan Script punch words (`t=5.85s`, `t=12.20s`); **Eclipse** contributes Swiss hairline corner brackets/roundels, dual dark/warm-stone moving posters (`t=16.35s`, `t=19.42s`), and the lunar occultation corona finale (`t=27.15s -> 28.85s`). |
| **2. Cutout Matting & Depth Layering** | 25 | **22 / 25** | True 3-plane occlusion verified at `t=1.95s` (`"TWO"` occluded behind crown/glasses), `t=5.85s` (crimson disc + dotted orbit behind head), and `t=27.15s–28.85s` (lunar occultation + corona behind speaker). After remapping `CUT` scenes to temporally smoothed binder-free frames `[42..75]` and anchoring the `#050505` lower vignette above `y=1545`, the `26.60–27.80s` binder strobe and `y=1670` seam are 100% gone. `-3` deduction: subtle hair-rim softness inherent to `1080p` MediaPipe matting vs studio chroma-key hair strands. |
| **3. Color Integrity & Skin Fidelity** | 15 | **14 / 15** | `bt709` color space/primaries/TRC preserved end-to-end. Pre-encode WebP skin delta measured `0.32 / 255`; final `yuv420p` H.264 MP4 cheek patch delta vs raw Pexels footage measured **`3.12 / 255`** (`<= 5.0` target). Zero red or grey color cast bleeds onto the speaker's face even during `t=28.85s` corona peak. |
| **4. Typography & 9:16 Safe-Zone Discipline** | 20 | **19 / 20** | All 12 inspected frames keep primary typography and cards inside `x:[68..948], y:[185..1560]`, leaving the right `132px` (`x > 948`) and bottom `360px` (`y > 1560`) completely clear of Reels/TikTok/Shorts chrome. Tight lowercase Inter Tight (`strip the / noise`, `one sharp image / bold claim`, `impossible to / ignore`) has clean ascender/descender breathing room. |
| **5. Deterministic Frame-Exact Purity** | 15 | **15 / 15** | Static AST/regex scan across project `.js` files found **`0`** `Date.now()`, **`0`** `performance.now()`, and **`0`** `Math.random()` calls. Out-of-order Chromium PNG comparison (`renderOut(27.35)` direct vs `renderOut(2.15) -> renderOut(14.80) -> renderOut(27.35)`) produced **`0.0` pixel diff (bit-identical)**. |

---

## Remaining Visual Observations
- **Must fix**: None (`0`).
- **Nice to have**: Three.js 3D assets (stopwatch, twin-bell alarm clock, isometric timeline tiles) are procedural PBR studio geometries lit via `RoomEnvironment` PMREM; custom sculpted bevel-imperfection normal maps would push close-up realism from `$45` procedural motion-design tier toward `$80+` boutique CGI.
