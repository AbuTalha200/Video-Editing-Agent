# Variant Playbook

Three variants per scene. Make the differences structural.

## Axis 1 — Clean / editorial
- Grid-led, generous whitespace.
- One typeface, 2 sizes.
- Slow, precise entrances (300–450 ms).
- Accent used for one element only.
- Good for: explanations, quotes, data with few numbers.

## Axis 2 — Bold / kinetic
- Large type, tight leading, high contrast.
- Fast beats, staggers, masks, wipes.
- Motion on the beat; 150–300 ms snaps.
- Good for: hooks, stats, lists, energy.

## Axis 3 — Dimensional / rich
- 3D, depth of field, camera move, or an isometric diagram.
- Layered parallax, shadows, light.
- 500–900 ms builds; one hero move.
- Good for: products, places, processes, abstract systems.

## Rules
- Each variant must stand alone.
- No variant may depend on another's files.
- Keep frames pure functions of `t`.
- Respect safe zones (90%) and caption space.
- Match brand colors/fonts; do not invent off-palette accents.

## Compare page
`preview.html` with three iframes:
```html
<iframe src="variants/v1/index.html"></iframe>
<iframe src="variants/v2/index.html"></iframe>
<iframe src="variants/v3/index.html"></iframe>
```
Add a label and a short "why" under each.

## Acceptance
A variant passes when it:
- Communicates the brief's single idea in under 3 seconds of viewing.
- Shows every must-show element.
- Avoids every must-avoid item.
- Matches the style/brand.
- Runs at the target fps without dropped frames.
