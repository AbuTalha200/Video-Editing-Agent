# Reverse Engineer a Reference

Turn a finished video into a measured style kit. Evidence-first.

## Inputs
- 1 reference minimum; 2–5 by the same creator is better.
- Local files or links (download with yt-dlp only if allowed).

## Measure
Use ffmpeg/ffprobe and, when available, whisper:
- Duration, fps, resolution, aspect.
- Cuts: scene-change detection; shot length histogram; cuts per minute.
- Pacing: mean/median shot length; longest/shortest.
- Color: sample frames per scene; dominant palette; contrast.
- Type: read frame sheets by eye; note placement, size, weight, case.
- Transitions: hard cuts vs dissolves/wipes; frequency.
- Sound: music presence, ducking, SFX hit rate (listen or measure).
- Captions: presence, position, style.

## Evidence tags
- **SEEN** — measured from the file.
- **INFERRED** — reasoned, not directly measured (e.g., font name).
- **UNKNOWN** — not knowable (e.g., speech timing without whisper).

## Write style-kit.md
Include the numbers a rebuild needs, each tagged. Add a "how far to trust this" section.

## Emit installable skill
```
style-<creator>/
  SKILL.md
  assets/
    reference-stills/
    palette.png
```
Tell the user where it was saved.

## Rules
- Do not copy assets from the reference; only the measurable style.
- If speech tools are missing, say speech findings are UNKNOWN.
- Never present inference as measurement.
- Remind once: study the style, make your own video with your own material.
