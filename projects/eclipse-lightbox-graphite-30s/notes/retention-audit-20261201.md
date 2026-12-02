# Short-Form Retention & Pacing Audit (`video-editor-retention-pacing-critic`)

- **Project**: `eclipse-lightbox-graphite-30s`
- **Evaluated Cut**: `render/output/eclipse-lightbox-graphite-30s.mp4` (`30.000s`, all 6 scenes `v3`)
- **Date**: `2026-12-01`
- **Retention Score**: **`91 / 100`**
- **Verdict**: `high-retention-ready`

---

## Sub-Score Breakdown

| Criterion | Weight | Score | Timestamped Evidence |
|---|---:|---:|---|
| **1. 0–3s Scroll-Stop Hook** | 30 | **28 / 30** | `0.00–0.40s`: Real-color speaker opens immediately with stacked under-chin Instrument Serif Italic + Plus Jakarta Sans (`"Most great ideas / die in two seconds"`). `1.82s`: `300px` masked `"TWO"` rises from behind the speaker's crown (`z=20` behind `z=30` cutout) synced with sub-thump + dry click. |
| **2. Visual Reset Cadence (`2.5–4.5s`)** | 25 | **23 / 25** | 9 distinct visual resets in `30.00s` (`0.00s` hook -> `1.82s` `"TWO"` -> `2.83s` crimson sun disc -> `6.12s` 12-frame circle wipe into 3D stopwatch -> `9.60s` speaker reset -> `13.14s` 0-frame cut to Graphite 3D clock -> `15.56s` dark tungsten bulb poster -> `16.75s` warm 16mm reel poster -> `19.78s` Lightbox glass card -> `23.20s` Graphite 3D tiles -> `25.18s` warm eclipse -> `26.85–28.63s` totality). Longest uninterrupted state is `3.54s` (`9.60–13.14s`), inside the `4.5s` ceiling. |
| **3. Cognitive Load & Focal Clarity** | 20 | **18 / 20** | Strict single-focal-point discipline: 3D chrome stopwatch (`6.12–9.60s`), monochrome twin-bell clock (`13.14–15.56s`), glowing tungsten bulb (`15.56–16.75s`), 16mm cinema reel (`16.75–19.78s`), dark frosted glass 3-row card (`19.78–23.20s`), and 3D isometric tiles (`23.20–25.18s`). Minor `-2` deduction: Swiss micro corner metadata in Scene 04 moves quickly during the `1.19s` Poster A beat (`15.56–16.75s`), though primary `"strip the / noise"` copy reads effortlessly. |
| **4. Audio-Visual Kinetic Lock & Payoff** | 25 | **22 / 25** | Three signature Graphite music dropouts (`5.76s` `"loud"`, `14.67s` `"one anchor"`, `28.58s` `"ignore"`) pair cleanly with crimson script glow, 3D clock snap, and total lunar occultation. Camera throw out of Poster A (`UP` at `t^5`) matches Poster B's arrival (`UP` with `outExpo` settle). Minor `-3` deduction: Scene 04a (`1.19s`) is brisk compared to Scene 04b (`3.03s`), slightly compressing the tungsten filament flicker beat. |

---

## Retention Drop-Off Risk Assessment
- **Pass 1 Risk (`12.60–13.13s` & `26.60–27.80s`) — Eliminated**: Pass 1 exhibited a `0.53s` speaker clamp before the `13.14s` cut and a MediaPipe binder flicker in `26.60–27.80s`. Both are completely resolved in Pass 2 (`max_consecutive_frozen_sec = 0.100s`; zero cutout strobe in `26.60–27.80s`).
- **29.08–30.00s Loop Bridge**: Continuous `0.45%/s` camera push + breathing crimson corona (`3.4 rad/s` subtle pulse) prevents dead-frame abandonment at the tail and contrasts cleanly back into the `0.00s` natural studio frame on loop.
