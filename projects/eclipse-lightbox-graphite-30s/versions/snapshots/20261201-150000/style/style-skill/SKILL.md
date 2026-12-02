---
name: style-tri-eclipse-lightbox-graphite
description: Reusable hybrid vertical short style fusing Eclipse (minimalist black/white/red moving posters, camera throws, behind-the-head cutouts, corona eclipse finale), Lightbox (white circle wipes, Venetian-shadow spotlight 3D scenes, italic serif + bold sans, edge-lit dark glass cards), and Graphite (monochrome graph-paper cards, Three.js greyscale 3D objects, word-by-word bold sans captions with glowing crimson brush-script accents).
---

# Style Skill — Eclipse × Lightbox × Graphite

Apply this skill when building high-retention `9:16` (`1080x1920`, `30 fps`) creator or product shorts that combine real-color talking-head presence with studio 3D cards, spotlight scenes, and minimalist poster throws.

## Core Rules
1. **Chromatic Discipline**: Monochrome worlds (`#050505`, `#DDDDDD`, `#E7E6E4`, `#FFFFFF`) + untouched speaker `bt709` color (`RGB delta <= 3`) + **one** crimson accent (`#E62620`).
2. **Cadence**: New visual beat every `1.2–2.2 s`; plain face hold never exceeds `3.5 s`; ~50% speaker presence, ~50% full-screen graphic worlds.
3. **Three Scene Archetypes**:
   - **Lightbox Spotlight**: `12-frame` circle wipe in → Venetian shadow spotlight + 1 acting 3D object + `Instrument Serif Italic` over bold sans + red sweep label / pen mark → `8-frame` blur hand-back.
   - **Graphite Card**: `0-frame` hard cut → `#DDDDDD` 4x4 `+` graph paper + 118° light bands + fat grey swoosh + `#4D4D4D` word-by-word title + 1 greyscale Three.js 3D object + `Caveat Brush` subtitle.
   - **Eclipse Poster & Finale**: Directional power-5 camera throw (`out` matches `in`) → `#050505` or warm-stone ground + 1 monochrome CC0 cutout + 1 crimson shape + pinned micro margin type + overlapping lowercase `Inter Tight`. Use the crimson corona eclipse **once**, on the final spoken word.
4. **Talking-Head Layering**: Place giant masked words or crimson discs behind the speaker matte (`z < 20`, `y: 160–680`). Place captions on the chest (`y: 1230–1420`), word-by-word in `Plus Jakarta Sans 800` with at most one glowing `#E62620` `Kaushan Script` accent word per phrase group. Never render captions simultaneously over full-screen typography cards.
5. **Determinism & Loudness**: Pure `window.renderOut(t)` (`no Date.now()`, `no unseeded Math.random()`). Master audio to `-14 LUFS`, true peak `<= -1 dBTP`, diegetic SFX tied strictly to motion events.
