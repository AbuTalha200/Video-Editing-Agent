---
name: figma-ad-director
description: "Figma Ad Director: high-converting Direct-Response Agency Case-Study & Meta/TikTok Video Ad skill reverse-engineered frame-by-frame from @veronix.vfx × @shyamx.mov ('$11K in. $440K back' — 109K views, 93.4/100 smoothness, 32 cuts/min hook). Signature visual grammar: pervasive Figma 2px vector bounding boxes with 8 corner/edge anchor handles & directional blur-bloom entries, rotoscope depth-layered stat hooks behind presenter cutouts, Cobalt Blueprint grids with pixel ruler ticks, 4-color stacked process story cards (Script / Pattern Interrupt / Motion Graphics / Captions & SFX), 2x2 bento phone-ad showcase, animated ROI transformation cards (0x→40x), dry tactile clicks/pops synced to cuts, and broadcast-hot -14.1 LUFS / LRA 1.3 LU mastering. Use whenever the user asks for an agency case-study ad, Meta/TikTok direct-response reel, Veronix-style ad, Figma motion-graphics explainer, or client ROI breakdown video."
---

# Figma Ad Director (Skill #28)

High-converting **Direct-Response Agency Case-Study Ad** motion system reverse-engineered from `Video-18977.mp4` (`@veronix.vfx × @shyamx.mov` — `"$11K in. $440K back."`).

This genre is **structurally and visually distinct** from pure UI product motion (`kinetic-ui-motion`): it is speaker-driven, direct-response, proof-heavy, and anchored by a recurring **Figma vector selection-box motif** across 4 distinct visual worlds.

Read `reference/style-bible.md` and inspect `reference/screenshots/` before authoring any new ad plan.

## Measured Forensic DNA (`SEEN` in `Video-18977.mp4`)
- **Format:** Vertical `9:16` (`1080×1920`, also responsive in `16:9` / `1:1`).
- **Pacing:** `23.7 cuts/min` overall, **`32.0 cuts/min` in 0–15s hook (`1.55×` acceleration)**, median shot `2.4s` (`p10 0.72s`, `p90 4.88s`), `93.4/100` shot-interior smoothness.
- **4 Signature Visual Worlds:**
  1. **Sky Studio White (`#FAF7FB` / `#5999EA`)** — Giant condensed headlines layered behind speaker cutouts, brand badges, clean studio transition phrases.
  2. **Cobalt Blueprint Grid (`#15468A` → `#2D5283`)** — Technical drafting grid with top & left ruler ticks, white condensed type, and floating Figma-boxed UI/message cards.
  3. **Color-Coded Stacked Process Cards** — Warm Tan (`#D8B788`), Amber Orange (`#E2832E`), Cobalt Blue (`#2B73CF`), Coral Red (`#D94B43`) stacked top-rounded folder tabs that slide up into view one by one.
  4. **Proof & Conversion Stage** — 2×2 Bento Phone-Ad Grid + Dark Royal-Blue ROI Transformation Card (`0x → 40x` / `$0 → $440,000`) framed in live Figma handles.
- **Pervasive Signature Motif:** Every key UI card, headline block, phone ad, and stat panel wears a **2px `#38BDF8` / `#2563EB` Figma bounding box with 8 white-filled square anchor handles** and snaps into place with a brief **blur-bloom overshoot (`backOut` + soft glow)**.
- **Audio & Loudness:** Broadcast-hot **`-14.1 LUFS`**, ultra-tight **`LRA 1.3 LU`**, `-0.4 dBTP`, energetic music bed **`~9.2 LU` under voice**, **`dry_clicks_and_pops`** SFX (`55%` pause-aligned cut hit rate).

## 7 Bespoke Scene Primitives (`runtime/figma_ad_engine.js`)
1. `stat_hook_depth` — Giant condensed ROI headline (`"THIS SAN DIEGO ROOFER SPENT $11,000"`) behind foreground speaker/cutout + popping accent pill (`"AND MADE $440,000"`).
2. `person_intro_depth` — Giant blue condensed client/founder name behind portrait/cutout + crisp Figma-boxed brand badge card.
3. `studio_transition_type` — Clean white/sky studio canvas with crisp dark editorial transition line (`"Let me show you how we did it."`) framed in an animated Figma selection box.
4. `blueprint_grid_canvas` — Cobalt architectural grid + top/left millimeter ruler ticks + floating Figma-boxed social/UI cards or problem breakdowns.
5. `stacked_process_cards` — 4-tier color-coded stacked folder cards (`Script`, `Pattern Interrupt`, `Motion graphics`, `Captions & Sound design`) sliding up in sequence with crisp drop shadows.
6. `bento_ad_showcase` — 2×2 floating vertical phone-ad showcase grid over bright studio canvas with staggered `backOut` pop-ins and Figma selection highlight.
7. `roi_transform_card` — Dark sapphire glass card with animated counting multiplier (`0x → 40x`) and revenue counter (`$0 → $440,000`), glow badge, and Figma corner handles.

## Production Workflow
1. **Plan** `plan.json` (set `aspect`: `"9:16"`, `brand_blue`, `scenes[]`, `captions[]`, `sfx[]`, `voiceover_audio`, `music_audio`).
2. **Compile Studio Preview & Audio Master (no final MP4 render until user approves):**
   ```bash
   python3 "The styles/28- Figma Ad Director/figma-ad-director/scripts/build_figma_ad.py" \
     --plan path/to/plan.json \
     --out projects/<slug>/render/film \
     --audio-out projects/<slug>/audio/mix.wav
   ```
3. **Inspect Live Preview** (`index.html` — VideoHub-compatible pure `window.renderOut(t)`) and compare side-by-side against `reference/screenshots/`.
4. **Render MP4 ONLY when the user says so:**
   ```bash
   python3 tools/style_cloner/cloner.py render --film projects/<slug>/render/film --out projects/<slug>/render/output/final.mp4 --audio projects/<slug>/audio/mix.wav --aspect 9:16
   ```
5. **Audit Fidelity** with `agents/style-clone-auditor`:
   ```bash
   python3 tools/style_cloner/cloner.py compare "The styles/28- Figma Ad Director/figma-ad-director/reference" projects/<slug>/render/output/final.mp4 --out projects/<slug>/notes/audit
   ```

## Hard Craft Rules
- **First-second number hook:** put the exact `$In → $Out` (or `X → Y`) proof headline on screen within `0.15s`.
- **Keep the Figma motif disciplined:** 2px stroke (`#3B82F6` / `#38BDF8`) + 8 crisp `8×8px` white handles with 2px blue border; never clutter more than 1–2 active boxes per frame.
- **Pause-aligned dry SFX:** place short dry clicks, pops, and snaps on exact graphic pop-ins and card transitions (`~55%` of cuts).
- **Style-only originality:** never reuse Veronix's client footage, audio, or script — generate fresh client storyboards, metrics, and brand palettes.
