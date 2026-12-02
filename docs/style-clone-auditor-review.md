# Adversarial Review Report — StyleClone v3 Blueprint

- **Reviewer Sub-Agent**: `agents/style-clone-auditor` (Mode A — Architecture Review)
- **Target Document**: `docs/style-cloner-blueprint.md`
- **Verdict**: **FIX-FIRST** (3 `BLOCKER`s, 5 `MAJOR`s, 1 `MINOR` must be resolved before implementation)

---

## Findings Summary

| ID | Severity | Area | Flaw |
|---|---|---|---|
| **B1** | `BLOCKER` | Deterministic Rendering | HTML `<video>` `currentTime` seeking inside synchronous `window.renderOut(t)` causes stale/jittery frames on H.264 B-frames and violates `shared/editor-contract.md` frame purity. |
| **B2** | `BLOCKER` | Dependency Fragility | Requiring `ffprobe`, `cv2`, `numpy`, `scipy`, `soundfile`, or `playwright` will crash on clean/minimal sandboxes and user machines without heavy native installs. |
| **B3** | `BLOCKER` | Motion & Smoothness Math | Averaging frame differences across cuts conflates hard cuts with motion velocity and makes fast-cut videos falsely score as "unsmooth". |
| **M1** | `MAJOR` | Short-Form Audio Analysis | 10-second fixed blocks + 10-cut minimum causes Reels/Shorts/TikToks (<60s) to return `UNKNOWN` for music bed and SFX hits, and offline runs without Whisper lose pause & bed metrics entirely. |
| **M2** | `MAJOR` | Captions & Dual Aspect | Uniform word-duration splitting breaks caption rhythm when Whisper is absent; 16:9 text layouts overflow or collide with platform UI/faces when switched to 9:16. |
| **M3** | `MAJOR` | Schema Drift | Separate schemas for single-video (`style-spec.json`) vs. multi-video (`batch-style-spec.json`) caused v2's compiler crash; blueprint must enforce ONE canonical schema across all agents. |
| **M4** | `MAJOR` | Color Polarity & Skin Tones | Hardcoded dark card surfaces break light-mode/dual-world styles (e.g., Graphite, Papercut); naive canvas filters distort talking-head skin tones. |
| **M5** | `MAJOR` | Audio Mix Quality | Repeated identical SFX files sound robotic; naive `amix` ignores target `lufs`, `true_peak_dbtp`, and smooth attack/release ducking envelopes. |
| **N1** | `MINOR` | Style-Only Guardrail | Need explicit verification in skill compilation and audit that zero reference footage, voice, music, or logos leak into compiled creator skills. |

---

## Detailed Critique & Required Fixes

### [BLOCKER B1] Deterministic `<video>` Frame Purity
- **Problem**: `window.renderOut(t)` in Chromium cannot synchronously seek an HTML5 `<video>` element. Calling `video.currentTime = t` followed immediately by `ctx.drawImage(video, ...)` paints the *previous* frame until `seeked` fires.
- **Required Fix**:
  1. Expose both `window.renderOut(t)` (synchronous pure-function draw for canvas/image-sequence/live scrub) AND `window.renderOutAsync(t)` (awaits all active `<video>` `seeked` events before drawing) for `render_mp4.js`.
  2. Support pre-extracted deterministic frame sequences (`--extract-frames`) so headless exports draw exact frame-indexed images with zero H.264 seek jitter.
  3. Keep every PRNG call seeded purely from `t` / scene index (zero `Math.random()`, zero `Date.now()`).

### [BLOCKER B2] Zero-Heavy-Dependency Portability
- **Problem**: v2 broke because `/usr/share/fonts/truetype/noto` didn't exist and `cv2`/`scipy`/`soundfile` weren't installed. Requiring `ffprobe` also fails in environments that only bundle `ffmpeg` (e.g., `imageio-ffmpeg`).
- **Required Fix**:
  1. `forensic_engine.py` and `audio_engine.py` MUST use **100% Python 3.8+ standard library** (`wave`, `array`, `struct`, `math`, `json`, `subprocess`, `zipfile`).
  2. Auto-discover `ffmpeg` via `PATH`, `FFMPEG_PATH`, or `imageio_ffmpeg`, and parse `ffmpeg -i` stderr automatically whenever `ffprobe` is unavailable.
  3. Bundle real OFL `.woff2` fonts (copied from the repo's existing licensed fonts) directly into every compiled composition and creator skill so typography renders identically on Windows, macOS, and Linux.

### [BLOCKER B3] Shot-Interior Motion & Smoothness Measurement
- **Problem**: Global frame-diff statistics include cut spikes (huge single-frame jumps), corrupting velocity and smoothness/jerk metrics.
- **Required Fix**:
  1. Exclude `±2` frames around every detected cut/flash/transition when calculating motion metrics.
  2. Compute 8×4 coarse block-motion displacement + global luminance/edge delta to separate **static**, **gentle_drift / ken_burns**, **punch_in**, **dynamic_camera**, and **kinetic_motion**.
  3. Compute `smoothness_index` (0–100) from interior acceleration variance (low jerk = silky eased motion; high jerk = snappy/choppy handheld or stepped animation), and generate **7-frame @ 0.067s** micro-motion edit strips around cuts.

### [MAJOR M1] Short-Form (<60s) & Offline Audio Resilience
- **Required Fix**:
  1. Adaptive music-bed block duration: `10s` for videos ≥60s, `4s` for 20–60s, `2s` for <20s (with explicit `confidence: high | medium | low`).
  2. Implement **waveform Voice Activity Detection (VAD)** via Otsu energy thresholding when `whisper-cli` is unavailable, so pause rhythm, talk share, music bed under voice, and 3-band SFX cut-hit rates STILL work offline!
  3. Lower SFX pause-cut threshold from 10 to 4 cuts (marking 4–9 as `low_confidence`, ≥10 as `high_confidence`).

### [MAJOR M2] Syllable-Weighted Caption Alignment & Safe Zones
- **Required Fix**:
  1. Support exact Whisper word timings `[word, start, end, style?]` first; when absent, align words by **syllable count + punctuation pause weights** (never flat equal division).
  2. Enforce greedy balanced line wrapping + auto-fit font clamping + vertical/horizontal safe zones (`9:16` clears top 12%, bottom 18%, right 14% platform UI; `16:9` clears bottom 10% and side 6%).

### [MAJOR M3] Single Canonical `style-dna.json` (`styleclone/3.0`)
- **Required Fix**: Both `measure` (1 video) and `batch` (2–10 videos) MUST emit the **exact same `style-dna.json` schema (`styleclone/3.0`)**. Add a schema validator inside `cloner.py` and `compile-skill` so missing/mismatched keys are impossible.

### [MAJOR M4] Full Polarity Token Ramp & Skin-Tone Protection
- **Required Fix**: Automatically derive complete surface palettes (`bg`, `bg_alt`, `card_bg`, `card_border`, `text_primary`, `text_muted`, `accent_primary`, `accent_secondary`, `shadow`) from measured CIELAB polarity (`dark`, `light`, `dual_world`). Apply selective B-roll grading while keeping `grading.protect_skin_tones: true` on talking-head layers by default.

### [MAJOR M5] Studio Audio Engineering
- **Required Fix**:
  1. Index real `.wav`/`.mp3` SFX from repo (`The styles/**/sfx/`, `assets/Sfx/`) with category synonyms and round-robin cycling (never repeating the same take consecutively).
  2. Smooth attack (40ms) / release (280ms) sidechain ducking envelope calibrated to measured `bed_lu_under_voice` dB + click-free 15ms fades on punch-word `drops`.
  3. Two-pass `ffmpeg loudnorm` mastering to exact target `lufs` and `true_peak_dbtp`, verified with post-mix `ebur128` measurement in `mix-report.md`.

### [MINOR N1] Originality & Provenance Guardrail
- **Required Fix**: `compile-skill` and `style-clone-auditor` must assert `originality_policy: "style-only"` and never bundle reference video frames or reference audio stems inside exported creator skill ZIPs (only `style-dna.json`, `style-bible.md`, OFL fonts, engine runtime, and scripts).

---

## Gate Decision
Resolve **B1–B3**, **M1–M5**, and **N1** in `docs/style-cloner-fixes.md`, then proceed to implementation and run `cloner.py selftest` + live verification.
