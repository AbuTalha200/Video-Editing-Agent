# STATE.md Template

Every project folder has a `STATE.md`. Keep it current so a new session can resume with zero context.

```markdown
# STATE — <project name>

updated: <ISO timestamp>
phase: <0-10 name>
status: <in-progress | waiting-on-user | blocked | done>
next_gate: <job-type | reference-research | style | script | direction-briefs | motion-selection | music | review | render | none>
blockers: <none | list>

## Brief
- goal:
- audience/platform:
- aspect: <16:9 | 9:16>
- fps: <30 | 60>
- length:
- narration: <user voiceover | TTS allowed | none>

## Decisions
| Date | Decision | By | Why |
|---|---|---|---|
|  |  |  |  |

## Phase log
| Phase | Agent | Started | Finished | Output |
|---|---|---|---|---|
|  |  |  |  |  |

## Style
- style skill:
- source: <new | reverse-engineered | existing>
- brand kit:

## Script
- source: <user | generated | edited>
- cuts: <dead space | fillers | repeats>
- approved: <yes | no>

## Scenes
| Scene | t0 | t1 | Direction brief approved | Variant picked |
|---|---|---|---|---|

## Music
- shortlist: `music/shortlist.md`
- selected:

## Audio
- voiceover:
- mix:

## Captions
- status:

## Review
- requested: <yes | no>
- findings:

## Render
- mode: <live preview | full | partial>
- version:
- path:
```

## Snapshot rule

Before each user gate, copy `STATE.md` and the phase outputs to `versions/snapshots/<YYYYMMDD-HHMMSS>/`. On resume, read the latest snapshot plus live files.
