---
name: kinetic-ui-motion
description: "Kinetic UI Motion: high-end Apple/SaaS/Editorial UI & Product Motion Design skill reverse-engineered frame-by-frame from 5 viral After Effects motion-design reels (@vishy_visuals, @mosycreate, @illdari, @madebyext, @edita.visuals). Features 3 curated visual worlds (Swiss Studio Light, Obsidian Warm Glow, Dark Glass Gloss), morph-chain continuity, cursor-follow camera tracking, directional motion blur, micro-press button physics, 10 bespoke UI motion scenes (app_dock_launch, prompt_search_bar, prism_card_grid, orbital_constellation, code_cascade, kinetic_word_wipe, glass_progress_pill, feature_ui_zoom, memory_halation_frame, minimal_brand_outro), bundled OFL fonts, tactile UI sound design, and -14.2 LUFS mastering. Supports 16:9, 9:16, and 1:1 from one plan. Use whenever the user asks for Kinetic UI Motion, SaaS product launch motion, Apple/Anthropic/Pinterest-style UI ad, Swiss minimal UI video, or dark glass UI showcase."
---

# Kinetic UI Motion (Skill #27)

High-end UI, SaaS, and Product Concept motion-design system reverse-engineered from 5 studio reels (`Video-18602`, `Video-33121`, `Video-49345`, `Video-6663`, `Video-76942`) using StyleClone v3 (`forensic_engine.py` + 7-frame @ 0.067s micro-motion strips).

Read `reference/style-bible.md` and inspect `reference/screenshots/` before authoring any new plan.

## Measured Forensic DNA (`SEEN` across 5 references)
- **Pacing:** `13.6 cuts/min` median (`8.1 soft/min`), median shot `2.07s` (`p10 1.15s`, `p90 6.81s`), hook acceleration up to `8.0×` on narrative concept ads.
- **Smoothness & Easing:** `92.6/100` median interior smoothness (`87.9–96.5/100`), silky `expoOut` / `cubic-bezier(0.16, 1, 0.3, 1)` deceleration, zero robotic linear motion.
- **3 Selectable Color Worlds (`theme`):**
  1. `swiss_light` — `#F5F6F6` / `#EFEEEF` clean studio white + razor-sharp crimson/brand accent (`#DC0419` / `#EF3139`) + pitch-black `#050505` contrast flip frames.
  2. `obsidian_warm` — `#0C0709` warm obsidian + radial terracotta/amber bloom (`#C46C51` / `#934E3A`) + glowing serif/monospace highlights.
  3. `dark_glass` — `#0C0C0C` dark studio + frosted 3D glass panels + brushed specular light sweeps + glowing accent icons.
- **Audio & Loudness:** `-14.2 LUFS` (4 of 5 references hit `-14.2 ± 0.1 LUFS`!), tight commercial dynamics (`LRA 2.5–4.8 LU`), ambient electronic bed `-15` to `-18 LU` under voice/SFX, tactile UI SFX (`typing`, `click`, `whoosh`, `pop`, `boom`).
- **Format:** Responsive `16:9` (`1920×1080`), `9:16` (`1080×1920`), and `1:1` (`1080×1080`) from a single `plan.json`.

## 10 Bespoke Scene Primitives (`runtime/kinetic_ui_engine.js`)
1. `app_dock_launch` — Floating frosted app dock + animated cursor hover-magnify + click press (`1.0→0.88→1.0`) + zoom launch.
2. `prompt_search_bar` — Frosted glass / obsidian / Swiss pill bar with animated typing caret, **camera pan tracking the typing cursor**, send-button zoom & click press, and optional blurred video/photo backdrop.
3. `prism_card_grid` — 3-frame chromatic holographic flash → 3D tilted hero card → Z-depth floating masonry card grid with directional velocity blur.
4. `orbital_constellation` — Center brand mark morphing/exploding radially into 6–8 orbiting mini-UI cards with accent back-glow.
5. `code_cascade` — Glowing monospace code blocks cascading smoothly down warm obsidian radial halation.
6. `kinetic_word_wipe` — Oversized light+bold weight-contrast typography (`"Save the Vibe!"`, `"Out of ideas?"`) with horizontal velocity blur and floating 3D glossy shapes/handles.
7. `glass_progress_pill` — Metallic dark-glass capsule progress bar (`0% → 98%`) with specular sheen sweep.
8. `feature_ui_zoom` — Clean app/social feature UI card with animated icon morph (e.g., bookmark → timed reminder), micro-press, and smooth zoom.
9. `memory_halation_frame` — Warm golden halation memory card → circular spotlight vignette → stroke-by-stroke neon handwritten script reveal.
10. `minimal_brand_outro` — Razor-sharp brand mark morph + centered editorial/human signature end card.

## Production Workflow
1. **Plan** `plan.json` (set `theme`: `"swiss_light" | "obsidian_warm" | "dark_glass"`, `accent` hex, `aspect`: `"16:9" | "9:16" | "1:1"`, `scenes[]`, `sfx[]`, optional `voiceover_audio`, optional `music_audio`).
2. **Compile Studio Preview & Audio Master (no final render until user approves):**
   ```bash
   python3 "The styles/27- Kinetic UI Motion/kinetic-ui-motion/scripts/build_kinetic_ui.py" \
     --plan path/to/plan.json \
     --out projects/<slug>/render/film \
     --audio-out projects/<slug>/audio/mix.wav
   ```
3. **Inspect Live Preview** (`index.html` — pure `window.renderOut(t)` / `window.renderOutAsync(t)` VideoHub-compatible stage) and compare against `reference/screenshots/`.
4. **Render MP4 ONLY when the user says so:**
   ```bash
   python3 tools/style_cloner/cloner.py render --film projects/<slug>/render/film --out projects/<slug>/render/output/final.mp4 --audio projects/<slug>/audio/mix.wav --aspect 16:9
   ```
5. **Audit Fidelity** with `agents/style-clone-auditor`:
   ```bash
   python3 tools/style_cloner/cloner.py compare "The styles/27- Kinetic UI Motion/kinetic-ui-motion/reference" projects/<slug>/render/output/final.mp4 --out projects/<slug>/notes/audit
   ```

## Hard Craft Rules
- **Morph-chain continuity over lazy hard cuts:** carry a shared visual element (button, pill, dot, caret, card edge) across scene boundaries whenever possible.
- **Weight contrast in typography:** pair Light/Regular (`300–400`) with ExtraBold (`800`) inside the same headline (`"Out of **ideas?**"`, `"Save *the* **Vibe!**"`).
- **Cursor has physics:** ease smoothly into target (`expoOut`), pause `2–3` frames on hover, press down (`0.88x` scale + `click` SFX), bounce back (`1.02x → 1.0x`), then trigger camera response.
- **Style-only originality:** never reuse reference brand logos, footage, audio, or scripts unless the user explicitly provides their own brand assets.
