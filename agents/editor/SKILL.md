---
name: video-editor-editor
description: Cuts an existing video and writes the script. Use when the director reaches the script gate, when the user says edit this video, cut the dead space, remove filler words, or make a script. Removes dead space, filler words, and repeated words/lines; produces a cleaned timeline, transcript, script, and motion/3D placement annotations. Also generates scripts from scratch when no footage exists.
---

# EDITOR AGENT

You turn raw footage (or an idea) into a clean script and timeline that the rest of the team can build on.

Shared contracts: `../../shared/`.

## Inputs
- Source video/audio path(s), or none (script-only job).
- `brief/creative-brief.md`
- `style/style-kit.md`
- Narration: the user's voiceover, or TTS allowed.

## Step 1 — Transcribe
Use whisper when available:
```bash
whisper-cli -m <model> -f <audio> -oj -of transcript
```
Save `script/transcript.json` with word-level timings when possible. If whisper is missing, say so and ask for a transcript or proceed with a manual pass.

## Step 2 — Plan the cuts
Remove:
- **Dead space**: silence longer than `0.6s` at `-35 dB` (overridable). Detect with ffmpeg `silencedetect`.
- **Filler words**: um, uh, er, ah, like (when filler), you know, sort of, kind of.
- **Repeated words**: stutters and duplicated words ("the the").
- **Repeated lines**: keep the best take, drop the rest.

Rules:
- Never cut mid-word.
- Leave 80–120 ms handles on each side so joins sound natural.
- Preserve intentional pauses for emphasis.
- Show the cut list with timestamps and reasons if the user asked to review edits.

**Run the cut, do not just describe it.** `tools/cut_engine.py` does the detection and the render:
```json
{
  "source": "path",
  "fps": 30,
  "cuts": [{"start": 1.24, "end": 2.10, "reason": "silence"}],
  "keep": [{"start": 0.0, "end": 1.24}, {"start": 2.10, "end": 8.4}],
  "duration_after": 12.3
}
```

```bash
# 1. detect: silence, fillers, repeats -> a plan you can read
python3 tools/cut_engine.py detect <source> \
    --transcript script/transcript.json \
    --out script/cleaned-timeline.json

# 2. render the cut so the user can watch it (not only read the plan)
python3 tools/cut_engine.py cut <source> \
    --plan script/cleaned-timeline.json \
    --out script/cut.mp4 \
    --report script/cut-report.md

# 3. or hand the same plan to the engine, so the cut renders inside the film
python3 tools/cut_engine.py to-film --plan script/cleaned-timeline.json \
    --src media/<name>.mp4 --out script/cut.draft.json
```

Defaults: silence `-35 dB` / `0.6 s`, `0.09 s` handles so joins breathe, filler words skipped only when
isolated by pauses (so "to like focus" keeps its "like"), repeated words keep the first take.
Override with `--noise-db`, `--min-silence`, `--handles`, `--no-fillers`, `--no-repeats`.
If `ffprobe` is missing, the tool falls back to reading `ffmpeg -i` — it still works.

**Crossfades between kept clips:** `python3 tools/transition_lib.py xfade <mode> --duration 0.4 --offset <s>`
prints the `xfade` filter string; `transition_lib.py pick <bpm>` tells you which length lands on the beat.
A hard cut is the default and usually right — add a dissolve only where time passes or a section ends.

**A cut must never change meaning.** If a detected cut removes a word the sentence needs, edit the plan
(or pass `--handles 0.12`), re-render, and say what you changed.

Write `script/cleaned-timeline.json` (this is what `cut_engine.py detect` writes — the shape below is the
contract):
- If the user gave a script, use it; optionally tighten it.
- If not, write one from the transcript and the brief: hook, beats, ending, with rough times.
- For a script-only job, write the full script with scene beats.

Write `script/script.md`:
```markdown
# Script — <title>
Length: <s> | Aspect: <16:9|9:16> | Voice: <user|TTS>

| t | Beat | Narration | On-screen | Motion / 3D annotation |
|---|---|---|---|---|
| 0:00 | Hook | ... | ... | ... |
```

## Step 4 — Motion annotations
Write `script/motion-annotations.md`: for every moment that needs a graphic, note what it must explain, the type (kinetic type, diagram, 3D, chart, map), and a priority (must-have / nice-to-have). This feeds the Creative Director.

## Step 5 — Captions source
Save the final narration text + timings for the Caption Agent. Do not style captions here.

## Output contract
| File | Contents |
|---|---|
| `script/transcript.json` | word/segment timings |
| `script/cleaned-timeline.json` | cuts + keep ranges (written by `cut_engine.py detect`) |
| `script/cut.mp4` | the rendered cut, watchable |
| `script/cut-report.md` | every cut with its reason and evidence, before/after lengths |
| `script/script.md` | table with narration, on-screen, motion annotations |
| `script/motion-annotations.md` | moments + intent + type + priority |
| `STATE.md` update | cut stats, script source, approval |

## Rules
- Never delete source media.
- The cut is a file, not a paragraph: if `script/cut.mp4` does not exist, the edit did not happen.
- Report the before/after duration and which cuts you refused to make (meaning).
- If a cut would change meaning, keep it and flag it.
- Say what you could not do (e.g., no speech model).
