# Scene 05 — Lightbox Edge-Lit Glass Card & Graphite 3D Precision Tiles Card
range: `19.40s – 25.00s`
priority: `must-have`

## What it must explain
Three actionable rules win short-form retention: hook fast, prove visually, and cut every wasted breath.

## How it should look
- type: `UI-demo` + `3D` (`Lightbox` dark glass chest card → `Graphite` 3D isometric tiles graph-paper card)
- composition:
  - Beat A (`19.40–22.60s`): Real-color speaker (`ROOM`) with a `Lightbox` dark glass card (`840x360`, `y = 1160`, `135°` charcoal gradient + continuous specular light beam orbiting its rounded perimeter). Header shows `"Retention System"` + `"3 rules"` pill. Rows reveal sequentially on spoken beats: `01 Hook fast` (`19.7s`), `02 Prove visually` (`20.8s`), `03 Cut wasted breath` (`21.9s`) — active row index glows `#E62620` in `Instrument Serif Italic` while prior indices settle to `#7A7E82`.
  - Beat B (`22.60–25.00s`): `0-frame` hard cut to `#DDDDDD` `Graphite` graph-paper card (`4x4` `+` grid + diagonal light + fat swoosh) featuring **three greyscale procedural Three.js 3D rounded app/timeline tiles** popping sequentially into isometric alignment (`grayscale(1)` + soft shadow), `#4D4D4D` word-by-word title (`"cut every"` / `"wasted breath"`), and `Caveat Brush` subtitle (`"three rules, zero filler"`).
- motion: Glass card blur+slide entrance (`24px`, `9px` blur), continuous `360°` border light sweep, sequential row staggered reveals, hard cut to `Graphite` 3-tile spring pop.
- color: Untouched speaker skin + dark glass (`#121315`–`#2C2E32`) + `#E62620` active number (Beat A); strictly monochrome `#DDDDDD` / `#4D4D4D` (Beat B).
- typography: `Instrument Serif Italic` + `Plus Jakarta Sans 700` (Beat A); `Plus Jakarta Sans 700` + `Caveat Brush` (Beat B).

## Must show
- Running specular light around the glass card border (`Lightbox` signature) and active-to-muted row number color shift.
- Clean 3-tile greyscale 3D pop on Beat B.

## Must avoid
- Glass card covering the speaker's mouth (`top >= 1130px`) or crossing `x = 956`.
- Bottom captions duplicating text already shown inside the glass card or `Graphite` card.

## Brand constraints
- colors: `#121315`, `#2C2E32`, `#7A7E82`, `#FFFFFF`, `#E62620`, `#DDDDDD`, `#4D4D4D`
- fonts: `Instrument Serif Italic`, `Plus Jakarta Sans`, `Caveat Brush` (OFL)
- logo: none

## Reference keywords (for Asset Hunter)
- Pinterest: `dark frosted glass UI card glowing border minimal`
- 21st.dev: `border beam card animated gradient`
- Dribbble/Behance: `3D isometric monochrome app tiles minimal render`
- LottieFiles/Rive: `staggered checklist dark card`

## Acceptance
- All 3 rules read clearly at phone size inside safe bounds, orbiting edge light animates smoothly as a pure function of `t`, and Beat B stays strictly monochrome.
