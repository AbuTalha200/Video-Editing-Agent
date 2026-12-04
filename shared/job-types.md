# The editing job types — which gates a job actually needs

Not every job is a motion-graphics job. A plain "cut the dead space" should not be forced through six
reference films and a style distillation before it can start. This file decides the job type **in Phase 0**
and states which gates are mandatory, optional and skipped. It is read by the Orchestrator; `state` is
recorded in `STATE.md → job_type`.

## The job types

| Type | The user says | Mandatory gates | Skipped |
|---|---|---|---|
| **cut** | "edit this, cut the dead space, remove the pauses, tighten this" | tools, brief, script/cut, audio, captions, render | **reference research**, style, direction, motion |
| **re-cut** | "cut this and add graphics/chapters/text on top" | tools, brief, reference research (light), style (from existing), script, direction, asset hunt, motion, audio, captions, render | — |
| **motion** | "make a video about X, motion graphics, explainer, promo" | everything, including full reference research | — |
| **restyle** | "make it look like this creator / this reference" | everything, research replaced by forensic measurement of the references | broad web hunt |
| **fix** | "fix the sync, fix the captions, re-render with the new logo" | tools, the specific phase, render | everything else |

## Reference research: full vs light vs skipped

| Job | Research mode | What it means |
|---|---|---|
| `motion`, `restyle` | **full** | Phase 0c as written: 4 sources, 8 refs, 6 motion pieces, 5 techniques, `verdict: ready` |
| `re-cut` | **light** | 2 sources, 3 refs, 2 motion pieces, 3 techniques. Only covers the graphic moments, not the whole film |
| `cut`, `fix` | **skipped** | No research gate. Record `reference_research: skipped (job type: cut)` in `STATE.md` |

Skipping is not a loophole for a creative job: if the brief asks for a **new look** or **new motion
design**, the job is `motion` or `re-cut` no matter how it was phrased. If the user asks for graphics
mid-way through a `cut` job, the job type is upgraded and the research gate turns on before the first
direction brief.

## How the Orchestrator checks it

```
Phase 0  →  job_type: cut | re-cut | motion | restyle | fix
            research_mode: full | light | skipped
            if research_mode != skipped: Phase 0c must end with reference_research: ready
            if research_mode == skipped:  STATE.md must say why (job type), and the style gate is
                                          limited to "use existing style" or "fallback house style"
```

`STATE.md` block:

```markdown
## Job type
- type: cut                # cut | re-cut | motion | restyle | fix
- research_mode: skipped   # full | light | skipped
- reason: pure edit — no new look, no motion graphics
```

## What a `cut` job still gets

Skipping research does not mean skipping quality. A cut job still gets:

- the full cut engine (`tools/cut_engine.py detect` → `cut`), with silence, filler and repeat detection,
  handles, and a report;
- the audio master (music ducking, −14 LUFS) when there is a bed;
- captions and the render gate.

It also gets one **style check**, not a style design: if the source already has a look (its own captions,
its own grade), the agent confirms it will keep that look rather than inventing one.

## Deciding when the user was vague

- "make my video better" → ask once, in one message, with the four types as options and `cut` recommended
  when there is existing footage, `motion` when there is none.
- Anything mentioning graphics, animation, a new style, an intro, or a redesign → not `cut`.
- When in doubt between `cut` and `re-cut`, pick `re-cut` (light research costs a few searches, a wrong
  look costs a re-render).
