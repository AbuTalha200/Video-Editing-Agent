# Figma Ad Director — Forensic Style Bible

Compiled from `Video-18977.mp4` (`@veronix.vfx × @shyamx.mov` — `"$11K in. $440K back."`, `720×1280` 9:16, `55.82s`, `30.0 fps`) using `tools/style_cloner/forensic_engine.py` (`styleclone/3.0`) + direct frame-by-frame inspection of `veronix_sweep_01.jpg`, `veronix_sweep_02.jpg`, 7-frame @ 0.067s `veronix_edits_01.jpg` & `veronix_edits_02.jpg`, and high-res stills.

Every claim is tagged **`[SEEN]`**, **`[INFERRED]`**, or **`[UNKNOWN]`**.

---

## 10-Dimension Forensic Breakdown

### 1. Hook Architecture (0–15s) `[SEEN]`
- **Cut velocity:** `32.0 cuts/min` in 0–15s (`1.55×` faster than the `20.6 cuts/min` body).
- **Frame 0.0s (`veronix_still_01.jpg`):** Immediate split-depth stat hook — giant all-caps condensed headline (`"THIS SAN DIEGO ROOFER SPENT $11,000"`) layered *behind* a rotoscoped foreground presenter cutout, paired with a high-contrast dark/blue popping pill (`"AND MADE $440,000"`) framed in Figma selection handles.
- **0–6s Beat Sequence:** Stat Hook → Client Intro (`"JASON"` behind speaker + brand logo card) → Agency Transition (`"Let me show you..."`) → Problem Setup on Cobalt Blueprint Grid.

### 2. Cut Rhythm & Pacing `[SEEN]`
- Overall `23.7 cuts/min` (`22` hard cuts + `21` soft cuts across `55.82s`).
- Shot duration distribution: `p10 0.72s`, median `2.4s`, `p90 4.88s`.
- Fast micro-inserts (`0.6–1.1s`) punctuate every key proof claim, preventing visual fatigue during a 55-second direct-response pitch.

### 3. Smoothness, Transitions & Motion Physics `[SEEN]`
- Measured shot-interior smoothness: **`93.4 / 100`**.
- **Directional Blur-Bloom Snap (`veronix_edits_01.jpg` rows 1–3):** UI cards, Figma boxes, and headlines enter with a 3-frame vertical/radial blur-bloom pop (`backOut` overshoot) and lock razor-sharp onto grid axes.
- **Stacked Card Slide-Up (`veronix_sweep_02.jpg`):** Four color-coded process tabs cascade vertically upward from bottom-to-top with staggered `0.14s` cadence and crisp ambient drop shadows.

### 4. Four Distinct Visual Worlds & Color Palette `[SEEN]`
- **Measured dominant palette:** `#FAF7FB` (clean sky/white studio), `#2D5283` (deep blueprint cobalt), `#5999EA` (electric sky/Figma blue), `#868E94` (studio neutral grey), `#C99D6E` (warm skin/tan card), `#3A434A` (charcoal slate).
- **World A — Sky Studio:** `#FAF7FB` bright backdrop, `#2D5283` & `#5999EA` condensed headlines behind subject cutouts, dark slate `#0F172A` editorial captions.
- **World B — Cobalt Blueprint Grid (`veronix_still_03.jpg`):** `#15468A`→`#2D5283` rich architectural blue with subtle translucent grid lines + millimeter ruler ticks along top and left borders + white condensed copy + Figma-selected floating cards.
- **World C — 4-Color Process Stack (`veronix_still_05.jpg`):**
  1. `Script` — Warm Tan `#D8B788`
  2. `Pattern Interrupt` — Burnt Orange `#E2832E`
  3. `Motion graphics` — Cobalt Blue `#2B73CF`
  4. `Captions & Sound design` — Coral Red `#D94B43`
- **World D — Proof & ROI Conversion (`veronix_still_07.jpg`, `veronix_still_08.jpg`):** Clean white 2×2 floating phone-ad bento grid + deep navy/sapphire rounded ROI transformation card (`0x → 40x`, `$0 → $440,000`).

### 5. Pervasive Figma Vector Motif `[SEEN]`
- Virtually every graphic object wears a crisp **`2px` `#3B82F6`/`#38BDF8` bounding box** with **8 white square anchor handles** (4 corners + 4 edge midpoints) and occasional tiny coordinate/dimension pill badges (`340 × 120`).
- `[INFERRED]` Subconsciously signals "hand-crafted agency design & editing precision" while visually framing every key proof point for mobile viewers.

### 6. Typography System `[SEEN]`
- **Hero Stat / Depth Headlines:** Tight-tracked, bold all-caps condensed sans (`BarlowCondensed` / Impact-class proportion) behind speaker cutouts.
- **Editorial / Transition / Process Labels:** Clean modern geometric sans (`PlusJakartaSans` Bold/ExtraBold) for `"Let me show you..."`, process tab headers, and ROI counters.
- **Micro Metadata / Ruler Labels:** Crisp tabular numerals for ruler ticks, Figma size tags, and live `$` / `x` counters.

### 7. Captions & Subtitle Grammar `[SEEN]`
- Short, centered 2–5 word direct-response phrases positioned cleanly in lower-middle safe zone (`y ≈ 72–78%`), crisp white/dark high-contrast fill with active emphasis on numbers and power verbs — never colliding with bottom TikTok/Reels UI overlays.

### 8. Audio Mix, Loudness & SFX `[SEEN]`
- **Integrated loudness:** `-14.1 LUFS` (commercial social-feed hot).
- **Dynamic range:** `LRA 1.3 LU` (heavily compressed, punchy spoken-word voiceover clarity throughout).
- **True peak:** `-0.4 dBTP`.
- **Music-under-voice ratio:** `9.2 LU` (energetic upbeat bed that keeps momentum high without stepping on speech).
- **SFX Profile:** `dry_clicks_and_pops` (`55%` pause-aligned cut hit rate) — short crisp mouse clicks, subtle UI pops on Figma box snaps, and tight card-slide whooshes.

### 9. Direct-Response Storytelling Arc `[INFERRED]`
1. **0–3s Proof Hook:** Hard `$Spent → $Returned` claim with rotoscope depth punch.
2. **3–8s Credibility Anchor:** Named client (`JASON`) + real business badge.
3. **8–20s Pain / Problem Framing:** Why normal ads fail (Cobalt Blueprint Grid + floating proof cards).
4. **20–36s Proprietary 4-Step Mechanism:** Color-coded stacked story cards (`Script` → `Pattern Interrupt` → `Motion Graphics` → `Captions & Sound Design`).
5. **36–48s Visual Proof Showcase:** 2×2 Bento grid of finished creative variations.
6. **48–56s ROI Payoff & CTA:** Animated `0x → 40x` / `$0 → $440,000` transformation card + direct agency CTA.

### 10. Script-to-Visual Mapping Table
| Ad Script Beat | Visual Primitive |
|---|---|
| `$In → $Out` Proof Hook | `stat_hook_depth` |
| Client / Brand Intro | `person_intro_depth` |
| Bridge / Pivot Line | `studio_transition_type` |
| Problem / Strategy Breakdown | `blueprint_grid_canvas` |
| 4-Step Agency Framework | `stacked_process_cards` |
| Creative Portfolio / Ad Proof | `bento_ad_showcase` |
| Final ROI Multiplier / CTA | `roi_transform_card` |
