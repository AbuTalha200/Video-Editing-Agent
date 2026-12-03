# Kinetic UI Motion — Forensic Style Bible

Compiled from **5 real reference videos** analyzed with `tools/style_cloner/forensic_engine.py` (`styleclone/3.0`) + direct frame-by-frame inspection of 4-tier sheets (`sweep`, 7-frame @ 0.067s `edits`, `still`, `caption_crops`).

Every claim is tagged **`[SEEN]`**, **`[INFERRED]`**, or **`[UNKNOWN]`**.

---

## Reference Corpus Matrix `[SEEN]`

| Ref File | Creator | Aspect & Dur | Cuts/min | Median Shot | Smoothness | Loudness | Color Polarity & Signature |
|---|---|---|---|---|---|---|---|
| `Video-18602.mp4` | `@vishy_visuals` | 16:9 (1280×720), 22.02s | 13.6 (16.4 soft) | 3.35s | **96.5/100** | -22.3 LUFS | Light `#F5F6F6` + Red `#EF3139` + blurred nature search bar + 3D masonry |
| `Video-33121.mp4` | `@edita.visuals` | 9:16 (720×1280), 12.03s | 15.1 | 1.23s | **91.5/100** | **-14.2 LUFS** | Dark `#0C0C0C` + glossy 3D dark glass modals + metallic 98% pill bar |
| `Video-49345.mp4` | `@madebyext` | 16:9 (1276×718), 11.58s | 20.9 (15.7 soft) | 1.32s | **87.9/100** | **-14.2 LUFS** | Warm obsidian `#0C0709` + terracotta radial bloom `#C46C51` + code cascade |
| `Video-6663.mp4` | `@mosycreate` | 4:3/16:9 (960×720), 38.97s | 9.3 (hook 20.0, **8.0×**) | 2.07s | **94.5/100** | **-14.3 LUFS** | Dual-world `#040404` & `#F4F4F4` + LED dot matrix + warm golden halation + neon yellow script |
| `Video-76942.mp4` | `@illdari` | 1:1 (720×720), 29.65s | 8.1 (8.1 soft) | 5.03s | **92.6/100** | **-14.2 LUFS** | Swiss light `#EFEEEF` + crimson `#DC0419` + pitch-black flip + 8-node orbital ring |

---

## 10-Dimension Forensic Breakdown

### 1. Hook Architecture (0–4s)
- `[SEEN]` Opens immediately with a **single iconic UI anchor** on a distraction-free canvas: floating macOS dock (`Video-18602`), glowing terracotta asterisk (`Video-49345`), oversized sliding crimson/black question `"Out of ideas?"` (`Video-76942`), or rapid `20 cuts/min` tension burst (`Video-6663`).
- `[INFERRED]` Zero cluttered intros — the viewer's eye locks onto ONE focal point within `0.3s` and rides its morph chain into the full product story.

### 2. Cut Rhythm & Morph Continuity
- `[SEEN]` Batch median `13.6 cuts/min`, median shot `2.07s`, `p10 1.15s`, `p90 6.81s`.
- `[SEEN]` On 7-frame micro-motion edit strips (`illdari_swiss_edits_01.jpg` row 2): stacked UI cards collapse → red rectangle → vertical `|` caret → expanding search pill → liquid red fill inside button → black canvas flip → circular brand mark → 8-node radial constellation.
- `[INFERRED]` Perceived pacing feels faster than raw hard-cut count because continuous camera zooms, typing pans, and shape morphs act as soft edits (`8.1–16.4 soft/min`).

### 3. Smoothness, Motion Physics & Camera Choreography
- `[SEEN]` Shot-interior smoothness averages **`92.6 / 100`** (`87.9–96.5`).
- `[SEEN]` `ext_claude_edits_01.jpg` row 2 shows horizontal **velocity motion blur** while the camera glides rightward tracking the typing prompt cursor, followed by a `0.88x` press squash on the terracotta send button (`row 4`).
- `[SEEN]` `vishy_pinterest_edits_01.jpg` row 3–4 shows a 3-frame chromatic holographic prism flash transitioning from the search bar into a gently tilted 3D card before Z-depth masonry tiles fly in.
- `[INFERRED]` Easing curve matches `expoOut` (`cubic-bezier(0.16, 1, 0.3, 1)`) for entrances/camera pans and crisp `backOut`/`spring` for button clicks and radial node pops.

### 4. Three Curated Color Worlds
- `[SEEN]` **World 1 — Swiss Studio Light** (`Video-18602`, `Video-76942`): `#F5F6F6` / `#EFEEEF` off-white canvas, `#0F172A` crisp ink, `#DC0419` / `#EF3139` single razor-sharp accent, punctuated by `#050505` pitch-black invert beats for maximum contrast.
- `[SEEN]` **World 2 — Obsidian Warm Glow** (`Video-49345`, `Video-6663`): `#0C0709` near-black with soft radial warm terracotta/amber glow (`#C46C51` / `#934E3A`), frosted translucent borders (`rgba(255,255,255,0.12)`), golden memory halation (`#F59E0B`).
- `[SEEN]` **World 3 — Dark Glass Gloss** (`Video-33121`): `#0C0C0C` studio dark, translucent glass cards (`rgba(255,255,255,0.08)` + specular white top edge), metallic progress pills, glowing circular app tiles.

### 5. Typography System
- `[SEEN]` High weight contrast inside single phrases: Light/Regular + ExtraBold (`"Save the Vibe!"` in `vishy_pinterest_sweep.jpg`, `"Out of ideas?"` in `illdari_swiss_edits_01.jpg`, `"But, what if"` in `mosy_instagram_edits_01.jpg`).
- `[SEEN]` Editorial serif greeting (`"Good morning, Elon"` in `ext_claude_sweep.jpg`), crisp monospace code cascades (`ext_claude_edits_01.jpg` row 5), and neon hand-drawn glowing script (`"Forever?"` in `mosy_instagram_sweep.jpg`).
- `[UNKNOWN]` Exact licensed desktop font files inside creators' After Effects projects (reproduced with bundled SIL OFL `PlusJakartaSans`, `BarlowCondensed`, `KaushanScript`, `CaveatBrush`, `Georgia/serif`, and `ui-monospace`).

### 6. UI Components & Spatial Depth
- `[SEEN]` Floating glassmorphic search/prompt bars (`border-radius: 999px` or `18px`, `1px` specular edge, ambient drop shadow), interactive mouse pointer/hand cursors, 3D tilted perspective cards, radial orbiting thumbnail constellations, LED dot-matrix dark grids, and glossy 3D decorative shapes with Figma selection handles (`Save the Vibe!`).

### 7. Captions & Subtitle Grammar
- `[SEEN]` Minimalist, centered, small-to-medium editorial captions (`[ that photo of her? ]` in `mosy_instagram_sweep.jpg`) or integrated directly into kinetic UI typography rather than heavy loud TikTok captions.

### 8. Sound Design & Loudness
- `[SEEN]` Integrated loudness converges tightly at **`-14.2 LUFS`** across 4 of 5 references (`-14.2`, `-14.2`, `-14.3`, `-14.2`).
- `[SEEN]` Music bed sits `~15–18 LU` under primary audio (`16.0 LU` in `Video-18602`, `15.2 LU` in `Video-33121`, `18.3 LU` in `Video-6663`).
- `[INFERRED]` Sound palette is clean, tactile, and modern: crisp mechanical typing bursts synced to prompt text, single dry mouse clicks on button presses, smooth filtered air whooshes on horizontal whips/zooms, and controlled sub-thumps on black-flip reveals.

### 9. Storytelling Grammar (Product / Concept Arc)
- `[INFERRED]` **Hook Question / Icon → Interactive Prompt / Problem → Morph Reveal (Solution in Action) → Emotional or Visual Peak (3D Grid / Constellation / Halation Moment) → Minimalist Brand Mark Outro**.

### 10. Script-to-Visual Mapping Table
| Beat Type | Visual Primitive |
|---|---|
| Brand / App Intro | `app_dock_launch` or `kinetic_word_wipe` |
| Problem / Search / Prompt | `prompt_search_bar` (cursor-tracked typing + send press) |
| Discovery / Gallery / Proof | `prism_card_grid` or `orbital_constellation` |
| Technical / AI / Under-the-Hood | `code_cascade` or `glass_progress_pill` |
| Specific Feature Demo | `feature_ui_zoom` |
| Emotional Peak / Twist | `memory_halation_frame` |
| Brand Close / CTA | `minimal_brand_outro` |
