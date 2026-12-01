# New Style Builder

Build a style the user can reuse. Ask only what is open.

## Questions (one message)
1. Mood: clean / bold / cinematic / playful / technical / calm?
2. Three references (links or files) you like?
3. Brand kit? If yes, path. If no, use fallback.
4. Colors: keep brand, or pick from fallback?
5. Energy: calm / medium / high?
6. Any type or motion you dislike?

## Define tokens
- Palette: background, surface, text, muted, accent, accent-2, success, alert.
- Type: display, body, captions; weights; tracking; case.
- Spacing: grid (8pt), safe area (90%).
- Motion: easing curves, entrance/exit durations, stagger, transition vocabulary.
- Sound: music mood, SFX character, hit rate.
- Captions: position, size, backing, highlight.

## Write style-kit.md
```markdown
# Style Kit — <name>
source: new
palette:
  bg: #...
  surface: #...
  text: #...
  muted: #...
  accent: #...
type:
  display: <font>, <weight>, <tracking>
  body: ...
motion:
  ease-in: cubic-bezier(...)
  enter-ms: 420
  stagger-ms: 80
sound:
  music: ...
  sfx: ...
captions:
  position: bottom
  max-lines: 2
```

## Installable skill folder (optional)
```
style-skill/
  SKILL.md
  assets/
```
`SKILL.md` frontmatter `name: style-<name>` and a short description. The body repeats the tokens and how to apply them.
