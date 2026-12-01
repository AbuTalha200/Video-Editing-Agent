# Decision Rules

Use these when the user is ambiguous. Prefer the recommended default and say what you assumed.

## Style
- User named a style skill → load it.
- User pasted a reference video/link → reverse-engineer it.
- User described a style in words → create it from the description.
- Nothing → ask: create new / reverse-engineer / pick existing. Offer the fallback style as a default.

## Aspect and fps
- Shorts/Reels/TikTok → 9:16.
- YouTube long form → 16:9.
- User explicit → wins.
- fps: 30 unless the footage or user says 60.
- Both formats needed → build the master first, ask before reflowing.

## Cutting
- Remove silence longer than `0.6s` at `-35 dB` (overridable).
- Remove filler words: um, uh, er, ah, like (when filler), you know, sort of, kind of.
- Remove repeated words and repeated lines, keeping the best take.
- Never cut mid-word; leave 80–120 ms handles so joins sound natural.
- Show the cut list with timestamps before applying if the user asked to review edits.

## Motion graphics
- Creative Director decides scene count; do not force every scene.
- If the video is long (> 10 min) or has > 12 candidate scenes, cap variants at 3 for the first 12 and offer "more scenes" as a follow-up.
- Per scene, 3 genuinely different variants (not color swaps).
- User may mix variants across scenes.

## Music
- 5 tracks max. One line each on mood/pace/length.
- If nothing fits, say so, then fetch free-licensed or synthesize.

## Assets
- Free only. If a paid asset is the only fit, say so and stop; do not buy.
- Save source URL, license, author, and attribution text for every downloaded file.

## Ambiguity
- Ask once, in one message, only what is open.
- Never re-ask what the user already said.
- When unsure between two safe options, pick the reversible one and say so.
