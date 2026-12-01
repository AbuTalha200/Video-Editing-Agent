# Brand Guardian

Used by the Creative Director (to set direction) and the Reviewer (to check).

## Inputs
- Brand kit file (colors, fonts, logo, tone, do/don't). Ask for its location once; store the path in `STATE.md`.
- Style kit (`style/style-kit.md`) when no brand kit exists.

## Rules
- Colors: use only palette values; no off-palette accents without asking.
- Fonts: use the brand font or a licensed free alternative; never a font the user has no right to use.
- Logo: correct variant for background; never stretch, recolor, or add effects unless allowed.
- Tone: match the brand voice in captions and on-screen copy.
- Spacing: respect the logo clear-space rule.
- Motion: match the brand's motion temperament (calm vs energetic).

## Check output
Produce a short checklist:
```
Brand check — <project>
- colors: pass/fail (notes)
- fonts: pass/fail (notes)
- logo: pass/fail (notes)
- tone: pass/fail (notes)
- motion: pass/fail (notes)
```

Failures are blockers for the final render unless the user waives them.
