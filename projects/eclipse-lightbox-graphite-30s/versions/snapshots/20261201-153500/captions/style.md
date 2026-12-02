# Caption Style Specification — Eclipse × Lightbox × Graphite

- **Mode**: Canvas-rendered kinetic chest captions on speaker scenes (`shared/qa-rubric.md`: drawn directly on `<canvas>`, never HTML overlay) + sidecar `captions.srt` / `captions.vtt` for platform accessibility.
- **Suppression Rule (`Lightbox` & `Graphite`)**: Automatically suppressed during full-screen kinetic typography cards (`Scene 02`, `Scene 03b`, `Scene 04`, `Scene 05b`) and `Scene 05a` glass-card checklist so on-screen words are never duplicated.
- **Primary Font**: `Plus Jakarta Sans` (`800`, `-0.03em` tracking, `88px` on `1080x1920`).
- **Accent Word Font**: `Kaushan Script` (`400`, `114px`, `#E62620` with soft crimson bloom `rgba(230,38,32,0.58)` — maximum 1 accent word per caption group).
- **Position & Safe Zone**: Chest zone `y = 1260..1430px`, `x = 80..948px` (strictly clear of speaker chin `y=1079px`, bottom scrubber, and right `124px` Shorts action rail).
- **Contrast**: `#FFFFFF` over shadowed dark blazer / lower vignette (`contrast ratio >= 11.4:1`, well above `4.5:1` accessibility minimum).
- **Line Rules**: Max `2` lines, max `32` chars/line on canvas (`<= 42` chars/line in SRT/VTT).
