THE GOLD — STYLE PACK INDEX
===========================

Last verified: 2026-12-03. This index replaces the old one, which listed packs
(01, 05) that do not exist in this repo and omitted everything from 06 onward.

Removed packs (no longer in this repo):
  06 - Roblox        — only an install prompt existed, no skill code
  23 - Eyeshine      — Blender/bpy pipeline (~3.5 GB setup, 8-15 h renders)
  27 - Kinetic UI Motion
  28 - Figma Ad Director

Style packs present (11)
------------------------

  #   Folder                        Status        Format    Engine
  --  ----------------------------  ------------  --------  --------------------------
  02  Editor V1                     extracted     16:9      HyperFrames + GSAP
  03  Editor V2                     extracted     16:9      ffmpeg pipeline
  04  Editor V3                     extracted     16:9      Higgsfield AI + ffmpeg
  07  Motion Graphic's V3           extracted     9:16/16:9 HyperFrames + Python
  08  Arcade MG                     zip only      9:16      HyperFrames
  15  Map short's                   zip only      9:16      HyperFrames + Python
  20  Paper cut                     extracted     9:16      HyperFrames + Python
  22  Skylight                      zip only      9:16      HyperFrames + GSAP
  24  Graphite                      extracted     9:16      HyperFrames + Three.js r186
  25  Eclipse                       zip only      9:16      HyperFrames + GSAP
  26  Lightbox                      zip only      9:16      HyperFrames + Three.js

What each one makes
-------------------

  02  Editor V1      Talking-head -> 16:9 documentary edit. The voice drives a fast
                     stream of real material found online; tile-flash reveals.

  03  Editor V2      Storytelling edit. 12.5-images-a-second montage hook, speaker
                     with real B-roll, huge red captions behind the speaker.

  04  Editor V3      Cinematic long-form. Speaker as a near-black silhouette on a
                     colour backdrop (one colour per chapter), film burns, charts.

  07  Motion Graphics V3  Editorial story graphics. Real people as B&W cut-outs,
                     real pages highlighted with an orange marker, mixed type on
                     every spoken onset. ("Steve Jobs / Edison" style.)

  08  Arcade MG      Narrated story told as a video game: pixel worlds drawn in
                     code, game HUD, fire-gradient pixel type. ("Mario style.")

  15  Map Shorts     90-second vertical map Shorts with a five-move script
                     framework; every camera move planned as a timeline.

  20  Paper Cut      Portfolio-reel edit. 16:9 talk inside a black 9:16 reel,
                     cutting to graph-paper cards that spell the line word by word.

  22  Skylight       Long podcast -> premium 9:16 clip. Transcribes the whole
                     podcast, maps camera angles, picks a 40-60 s clip.

  24  Graphite       AE "grey card" edit. Grow-in white captions with one red
                     brush-script word; cuts to grey cards with one 3D object.

  25  Eclipse        Minimalist posters in black, white and one red; giant discs,
                     switchboards, pocket watches behind a talking head.

  26  Lightbox       Premium 9:16 talking head. Two-word captions, one huge word
                     behind the head, four-layer full-screen scenes.

Engine note
-----------
Every pack above predates `engine/` (TypeScript + Remotion + Three.js), which is
now the shared render core for the whole agent system. The packs remain valid as
native HyperFrames pipelines and as design references. Porting a pack means
teaching its build script to emit a `FilmSpec` instead of HTML — see
`shared/engine-contract.md`.

Quick find
----------
  02 -> The styles/02 - Editor V1/NextPhase-EditorV1/skill/editor-v1
  03 -> The styles/03 - Editor V2/NextPhase-EditorV2/skill/editor-v2
  04 -> The styles/04 - Editor V3/NextPhase-EditorV3/skill/editor-v3
  07 -> The styles/07-Motion Graphic's V3/motion-graphics-v3
  20 -> The styles/20- Paper cut/papercut/skill/papercut
  24 -> The styles/24- Graphite/graphite
  zips: 08, 15, 22, 25, 26 (extract before use)
