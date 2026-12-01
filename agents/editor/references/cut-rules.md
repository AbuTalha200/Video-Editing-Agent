# Cut Rules

## Dead space
- Detect: `ffmpeg -i in.mp4 -af silencedetect=noise=-35dB:d=0.6 -f null -`
- Defaults: `-35 dB`, `0.6 s`. Overridable per project.
- Keep 80–120 ms handles on both sides of every kept segment.

## Filler words
Remove when they carry no meaning:
`um, uh, er, ah, hmm, like (filler), you know, sort of, kind of, I mean, basically (filler)`.

Keep when they are part of the sentence ("I like this", "kind of blue").

## Repeated words
- "the the" → "the".
- Stutters ("I-I-I") → one clean instance.

## Repeated lines
- Keep the best take: cleanest audio, fewest fillers, best energy.
- Drop the rest.

## Safety
- Never cut mid-word.
- Never cut a cut that changes meaning.
- Preserve deliberate pauses for emphasis.
- After cutting, listen/scan for clicks at joins; add a 5–10 ms crossfade if needed.

## Output
- `cleaned-timeline.json` with `cuts[]` (start, end, reason) and `keep[]`.
- A human-readable cut list in `script/script.md` when the user wants to review.
