# STATE — <project name>

updated: <ISO timestamp>
phase: 0-intake            # 0-intake | 1-cut | 2-style | 3-scenes | 4-music | 5-sfx | 6-preview | 7-render
status: in-progress        # in-progress | waiting-user | done | blocked
next_gate: brief
blockers: none

## Brief
- mode: footage            # footage | from-scratch
- goal:
- audience/platform:
- aspect: 16:9
- fps: 30
- length:
- narration: user voiceover

## Cut
- source:
- before: 0.0 s
- after: 0.0 s
- cut.mp4: script/cut.mp4
- approved: no

## Style
- route: none              # A-named | B-reverse | C-pick
- style skill:             # The styles/<slug>/skill.md
- font pairing:            # emphasis / body
- palette:                 # bg / surface / text / accent / accent2
- captions:                # animation style
- approved: no

## Scenes (one gate per scene — words + preview image, back and forth)
| Scene | t0 | t1 | refs | plan approved | preview approved |
|---|---|---|---|---|---|

## Music
- shortlist: music/shortlist.md (5)
- selected:
- approved: no

## SFX
- cue-list: sfx/cue-list.md
- approved: no
- mix: audio/mix.wav
- loudness: — LUFS

## Preview
- studio opened: no
- fixes requested: none

## Render (only on the user's final yes)
- user said yes: no
- path: render/output/final.mp4
- receipt: film.render.json

## Decisions
| Date | Decision | By | Why |
|---|---|---|---|
